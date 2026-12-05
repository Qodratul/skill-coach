import argon2 from "argon2";
import { randomUUID } from "node:crypto";
import { createRemoteJWKSet, errors as joseErrors, jwtVerify } from "jose";
import { prisma, hash, token, refreshKey } from "../../app.js";
import { env } from "../../config.js";
import { PRIVACY_NOTICE_VERSION, TERMS_VERSION } from "./auth.constants.js";
import { createEmailVerificationToken, sendVerificationEmail } from "./email-verification.service.js";

const googleJwks = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);

export async function registerAccount(data: {
  email: string;
  username: string;
  password: string;
  displayName: string;
  termsVersion: typeof TERMS_VERSION;
  privacyNoticeVersion: typeof PRIVACY_NOTICE_VERSION;
  adultConfirmed: true;
}) {
  const { password, termsVersion, privacyNoticeVersion, adultConfirmed: _adultConfirmed, ...userData } = data;
  const acceptedAt = new Date();
  const passwordHash = await argon2.hash(password);
  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        ...userData,
        passwordHash,
        termsVersion,
        termsAcceptedAt: acceptedAt,
        privacyNoticeVersion,
        privacyNoticeAcceptedAt: acceptedAt,
        adultConfirmedAt: acceptedAt,
        quotas: { create: {
          periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          limitCount: env.MONTHLY_REVIEW_LIMIT,
        } },
      },
      select: { id: true, email: true, username: true, displayName: true },
    });
    return created;
  });
  const verificationToken = await createEmailVerificationToken(user.id);
  const emailSent = await sendVerificationEmail(user.email, user.displayName, verificationToken);
  return {
    verificationRequired: true as const,
    emailSent,
  };
}

export async function loginAccount(email: string, password: string) {
  const user = await prisma.user.findFirst({
    where: { email: { equals: email.trim(), mode: "insensitive" } },
  });
  if (!user?.passwordHash || !(await argon2.verify(user.passwordHash, password))) return null;
  if (!user.emailVerifiedAt) {
    throw authError("Verifikasi email terlebih dahulu. Kamu dapat meminta tautan baru dari halaman masuk.", 403, "EMAIL_NOT_VERIFIED");
  }
  const refreshToken = await token(user.id, true);
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hash(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 864e5),
    },
  });
  return {
    accessToken: await token(user.id),
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
    },
  };
}

const authError = (message: string, status: number, code: string) =>
  Object.assign(Error(message), { status, code });

async function issueGoogleSession(
  user: { id: string; email: string; username: string; displayName: string },
  isNewUser: boolean,
) {
  const refreshToken = await token(user.id, true);
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hash(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 864e5),
    },
  });
  return { accessToken: await token(user.id), refreshToken, user, isNewUser };
}

export async function verifyGoogleCredential(credential: string) {
  if (!env.GOOGLE_CLIENT_ID) {
    throw authError("Google Sign-In belum dikonfigurasi di server.", 503, "GOOGLE_AUTH_UNAVAILABLE");
  }
  try {
    const { payload } = await jwtVerify(credential, googleJwks, {
      audience: env.GOOGLE_CLIENT_ID,
      issuer: ["accounts.google.com", "https://accounts.google.com"],
      maxTokenAge: "5m",
    });
    const sub = typeof payload.sub === "string" ? payload.sub : "";
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    const emailVerified = payload.email_verified === true || payload.email_verified === "true";
    if (!sub || !email || !emailVerified) return null;
    return { sub, email, name: typeof payload.name === "string" ? payload.name : "" };
  } catch (error) {
    if (error instanceof Error && error.name.startsWith("JWK")) {
      throw authError("Verifikasi Google sedang tidak tersedia. Coba lagi nanti.", 503, "GOOGLE_KEY_UNAVAILABLE");
    }
    return null;
  }
}

export async function linkGoogleAccount(userId: string, credential: string) {
  const verified = await verifyGoogleCredential(credential);
  if (!verified) {
    throw authError("Verifikasi akun Google gagal. Silakan coba lagi.", 401, "INVALID_GOOGLE_CREDENTIAL");
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { googleSub: true, email: true } });
  if (!user) throw authError("Akun tidak ditemukan.", 404, "NOT_FOUND");
  if (user.googleSub && user.googleSub !== verified.sub) {
    throw authError("Akun ini sudah terhubung ke akun Google lain.", 409, "GOOGLE_ACCOUNT_MISMATCH");
  }
  const existingOwner = await prisma.user.findUnique({ where: { googleSub: verified.sub }, select: { id: true } });
  if (existingOwner && existingOwner.id !== userId) {
    throw authError("Akun Google ini sudah terhubung ke akun lain.", 409, "GOOGLE_ACCOUNT_LINKED");
  }

  try {
    await prisma.user.update({ where: { id: userId }, data: {
      googleSub: verified.sub,
      ...(verified.email === user.email.toLowerCase() ? { emailVerifiedAt: new Date() } : {}),
    } });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw authError("Akun Google ini sudah terhubung ke akun lain.", 409, "GOOGLE_ACCOUNT_LINKED");
    }
    throw error;
  }
  return { linked: true as const };
}

export async function googleAuthAccount(input: {
  credential: string;
  termsVersion?: typeof TERMS_VERSION;
  privacyNoticeVersion?: typeof PRIVACY_NOTICE_VERSION;
  adultConfirmed?: true;
}) {
  const verified = await verifyGoogleCredential(input.credential);
  if (!verified) return null;
  const { sub: googleSub, email } = verified;

  const select = { id: true, email: true, username: true, displayName: true, googleSub: true } as const;
  let user = await prisma.user.findUnique({ where: { googleSub }, select });
  if (!user) {
    user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select,
    });
  }

  if (user) {
    if (user.googleSub !== googleSub) {
      throw authError(
        "Akun dengan email ini sudah ada. Masuk dengan kata sandi lalu hubungkan Google dari Pengaturan.",
        409,
        "GOOGLE_LINK_REQUIRED",
      );
    }
    const { googleSub: _googleSub, ...sessionUser } = user;
    return issueGoogleSession(sessionUser, false);
  }

  if (
    input.termsVersion !== TERMS_VERSION ||
    input.privacyNoticeVersion !== PRIVACY_NOTICE_VERSION ||
    input.adultConfirmed !== true
  ) {
    throw authError(
      "Untuk membuat akun baru, setujui Ketentuan, Pemberitahuan Privasi, dan konfirmasi usia 18+ di halaman Daftar.",
      422,
      "GOOGLE_REGISTRATION_REQUIRES_CONSENT",
    );
  }
  if (!env.OPERATOR_NAME || !env.PRIVACY_EMAIL) {
    throw authError("Pendaftaran sementara belum tersedia. Kontak operator belum dikonfigurasi.", 503, "LEGAL_CONTACT_UNCONFIGURED");
  }

  const acceptedAt = new Date();
  const localPart = email.split("@")[0] || "user";
  const username = `${localPart.replace(/[^a-zA-Z0-9_]/g, "").slice(0, 30) || "user"}_${randomUUID().replaceAll("-", "").slice(0, 8)}`;
  const displayName = verified.name.trim()
    ? verified.name.trim().slice(0, 100)
    : localPart.slice(0, 100);

  try {
    const newUser = await prisma.user.create({
      data: {
        email,
        username,
        displayName,
        googleSub,
        emailVerifiedAt: acceptedAt,
        termsVersion: TERMS_VERSION,
        termsAcceptedAt: acceptedAt,
        privacyNoticeVersion: PRIVACY_NOTICE_VERSION,
        privacyNoticeAcceptedAt: acceptedAt,
        adultConfirmedAt: acceptedAt,
        quotas: {
          create: {
            periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
            limitCount: env.MONTHLY_REVIEW_LIMIT,
          },
        },
      },
      select: { id: true, email: true, username: true, displayName: true },
    });
    return issueGoogleSession(newUser, true);
  } catch (error) {
    if ((error as { code?: string }).code !== "P2002") throw error;
    const existing = await prisma.user.findUnique({ where: { googleSub }, select });
    if (existing) return issueGoogleSession(existing, false);
    const matchingEmail = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select,
    });
    if (!matchingEmail) throw error;
    throw authError(
      "Akun dengan email ini sudah ada. Masuk dengan kata sandi lalu hubungkan Google dari Pengaturan.",
      409,
      "GOOGLE_LINK_REQUIRED",
    );
  }
}

export async function rotateRefreshToken(refreshToken: string) {
  let payload;
  try {
    ({ payload } = await jwtVerify(refreshToken, refreshKey));
  } catch (error) {
    if (error instanceof joseErrors.JOSEError) return null;
    throw error;
  }
  if (payload.type !== "refresh" || !payload.sub) return null;

  const next = await token(payload.sub, true);
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.refreshToken.updateMany({
      where: {
        tokenHash: hash(refreshToken),
        userId: payload.sub,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { revokedAt: new Date() },
    });
    if (!claimed.count) return null;
    await tx.refreshToken.create({
      data: {
        userId: payload.sub!,
        tokenHash: hash(next),
        expiresAt: new Date(Date.now() + 7 * 864e5),
      },
    });
    return { accessToken: await token(payload.sub!), refreshToken: next };
  });
}

export async function revokeRefreshToken(refreshToken?: string) {
  if (!refreshToken) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hash(refreshToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
