import { randomBytes } from "node:crypto";
import { prisma, hash, logger } from "../../app.js";
import { env } from "../../config.js";

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

const verificationError = (message: string, status: number, code: string) =>
  Object.assign(Error(message), { status, code });

export function brevoConfigured() {
  return Boolean(env.BREVO_API_KEY && env.BREVO_SENDER_EMAIL);
}

export async function createEmailVerificationToken(userId: string) {
  const value = randomBytes(32).toString("base64url");
  const now = new Date();
  await prisma.$transaction([
    prisma.emailVerificationToken.deleteMany({
      where: { userId, usedAt: null },
    }),
    prisma.emailVerificationToken.create({
      data: {
        userId,
        tokenHash: hash(value),
        expiresAt: new Date(now.getTime() + TOKEN_TTL_MS),
      },
    }),
  ]);
  return value;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}

export async function sendVerificationEmail(
  email: string,
  displayName: string,
  token: string,
) {
  if (!brevoConfigured()) return false;

  const url = new URL("/verify-email", env.FRONTEND_URL);
  url.searchParams.set("token", token);
  const safeName = escapeHtml(displayName);
  const verificationUrl = escapeHtml(url.toString());
  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": env.BREVO_API_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: {
          email: env.BREVO_SENDER_EMAIL,
          name: env.BREVO_SENDER_NAME,
        },
        to: [{ email, name: displayName }],
        subject: "Verifikasi email Skill Coach",
        htmlContent: `<html><body><p>Halo ${safeName},</p><p>Verifikasi alamat email untuk mengaktifkan akun Skill Coach.</p><p><a href="${verificationUrl}">Verifikasi email</a></p><p>Tautan berlaku 24 jam dan hanya dapat digunakan sekali. Jika kamu tidak membuat akun ini, abaikan email ini.</p></body></html>`,
        textContent: `Halo ${displayName},\n\nVerifikasi alamat email untuk mengaktifkan akun Skill Coach:\n${url.toString()}\n\nTautan berlaku 24 jam dan hanya dapat digunakan sekali. Jika kamu tidak membuat akun ini, abaikan email ini.`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (response.ok) return true;
    logger.warn({ status: response.status }, "Brevo verification email was rejected");
    return false;
  } catch (error) {
    logger.warn({ err: error }, "Brevo verification email request failed");
    return false;
  }
}

export async function resendEmailVerification(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await prisma.user.findFirst({
    where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    select: { id: true, email: true, displayName: true, emailVerifiedAt: true, passwordHash: true },
  });

  if (!user || user.emailVerifiedAt || !user.passwordHash || !brevoConfigured()) {
    return { requestAccepted: true as const };
  }

  const recentToken = await prisma.emailVerificationToken.findFirst({
    where: {
      userId: user.id,
      usedAt: null,
      createdAt: { gt: new Date(Date.now() - RESEND_COOLDOWN_MS) },
    },
    select: { id: true },
  });
  if (recentToken) return { requestAccepted: true as const };

  const token = await createEmailVerificationToken(user.id);
  await sendVerificationEmail(user.email, user.displayName, token);
  return { requestAccepted: true as const };
}

export async function verifyEmailAddress(token: string) {
  const tokenHash = hash(token);
  return prisma.$transaction(async (tx) => {
    const verification = await tx.emailVerificationToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });
    if (!verification) {
      throw verificationError("Tautan verifikasi tidak valid atau kedaluwarsa.", 400, "INVALID_VERIFICATION_TOKEN");
    }

    const user = await tx.user.findUnique({
      where: { id: verification.userId },
      select: { emailVerifiedAt: true },
    });
    if (user?.emailVerifiedAt) return { verified: true as const };
    if (verification.usedAt || verification.expiresAt <= new Date()) {
      throw verificationError("Tautan verifikasi tidak valid atau kedaluwarsa.", 400, "INVALID_VERIFICATION_TOKEN");
    }

    const now = new Date();
    const claimed = await tx.emailVerificationToken.updateMany({
      where: { id: verification.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (!claimed.count) {
      const alreadyVerified = await tx.user.findUnique({
        where: { id: verification.userId },
        select: { emailVerifiedAt: true },
      });
      if (alreadyVerified?.emailVerifiedAt) return { verified: true as const };
      throw verificationError("Tautan verifikasi tidak valid atau kedaluwarsa.", 400, "INVALID_VERIFICATION_TOKEN");
    }

    await tx.user.update({
      where: { id: verification.userId },
      data: { emailVerifiedAt: now },
    });
    await tx.emailVerificationToken.updateMany({
      where: { userId: verification.userId, usedAt: null },
      data: { usedAt: now },
    });
    return { verified: true as const };
  });
}
