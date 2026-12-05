import { randomUUID } from "node:crypto";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { prisma } from "../../app.js";
import { env } from "../../config.js";
import argon2 from "argon2";
import { deleteStoragePrefix, storageConfigured } from "../../utils/storage.js";
import { isAdminEmail } from "../admin/admin-access.js";
import { verifyGoogleCredential } from "../auth/auth.service.js";

type DeleteAccountConfirmation =
  | { method: "password"; password: string }
  | { method: "google"; credential: string };

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      skillField: true,
      level: true,
      critiqueTone: true,
      createdAt: true,
      googleSub: true,
      passwordHash: true,
    },
  });
  if (!user) return null;
  const { googleSub, passwordHash, ...profile } = user;
  return {
    ...profile,
    hasGoogleLogin: Boolean(googleSub),
    hasPassword: Boolean(passwordHash),
    isAdmin: isAdminEmail(user.email),
  };
}

export async function updateProfile(userId: string, data: Record<string, unknown>) {
  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      skillField: true,
      level: true,
      critiqueTone: true,
      googleSub: true,
      passwordHash: true,
    },
  });
  const { googleSub, passwordHash, ...profile } = user;
  return {
    ...profile,
    hasGoogleLogin: Boolean(googleSub),
    hasPassword: Boolean(passwordHash),
    isAdmin: isAdminEmail(user.email),
  };
}

export async function createUploadUrl(
  userId: string,
  contentType: string,
  requestedSize: number,
) {
  if (!env.STORAGE_ENDPOINT || !env.STORAGE_ACCESS_KEY || !env.STORAGE_SECRET_KEY)
    throw Object.assign(Error("Storage belum dikonfigurasi."), {
      status: 503,
      code: "STORAGE_UNAVAILABLE",
    });
  const client = new S3Client({
    region: "auto",
    endpoint: env.STORAGE_ENDPOINT,
    requestChecksumCalculation: "WHEN_REQUIRED",
    credentials: {
      accessKeyId: env.STORAGE_ACCESS_KEY,
      secretAccessKey: env.STORAGE_SECRET_KEY,
    },
  });
  const key = `${userId}/${randomUUID()}`;
  const url = await getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: env.STORAGE_BUCKET,
      Key: key,
      ContentType: contentType,
      ContentLength: requestedSize,
    }),
    { expiresIn: 300, signableHeaders: new Set(["content-length"]) },
  );
  return {
    uploadUrl: url,
    method: "PUT" as const,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(requestedSize),
    },
    fileKey: key,
    expiresIn: 300,
    maxBytes: 5 * 1024 * 1024,
  };
}

const accountError = (message: string, status: number, code: string) =>
  Object.assign(Error(message), { status, code });

export async function exportAccountData(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true, email: true, username: true, displayName: true, skillField: true,
      level: true, critiqueTone: true, createdAt: true, googleSub: true,
      projects: {
        orderBy: { createdAt: "asc" },
        include: { versions: { orderBy: { versionNumber: "asc" }, include: { review: true } } },
      },
      quotas: { orderBy: { periodStart: "asc" } },
      manualPurchases: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          orderNumber: true,
          packageCode: true,
          packageName: true,
          reviewCredits: true,
          amountIdr: true,
          status: true,
          bankNameSnapshot: true,
          accountNameSnapshot: true,
          accountNumberSnapshot: true,
          instructionsSnapshot: true,
          payerName: true,
          transferReference: true,
          submittedAt: true,
          adminNote: true,
          confirmedBy: true,
          confirmedAt: true,
          createdAt: true,
        },
      },
      feedbacks: true,
    },
  });
  if (!user) throw accountError("Akun tidak ditemukan.", 404, "NOT_FOUND");
  if (!storageConfigured() && user.projects.some((project) => project.versions.some((version) => version.fileKey))) {
    throw accountError("Storage belum siap untuk mengekspor file akun.", 503, "STORAGE_UNAVAILABLE");
  }

  const storage = storageConfigured()
    ? new S3Client({
        region: "auto",
        endpoint: env.STORAGE_ENDPOINT,
        credentials: { accessKeyId: env.STORAGE_ACCESS_KEY, secretAccessKey: env.STORAGE_SECRET_KEY },
      })
    : null;
  const projects = await Promise.all(user.projects.map(async (project) => ({
    ...project,
    versions: await Promise.all(project.versions.map(async ({ fileKey, ...version }) => ({
      ...version,
      fileDownloadUrl: fileKey?.startsWith(`${user.id}/`) && storage
        ? await getSignedUrl(storage, new GetObjectCommand({ Bucket: env.STORAGE_BUCKET, Key: fileKey }), { expiresIn: 300 })
        : null,
    }))),
  })));
  return {
    exportedAt: new Date().toISOString(),
    profile: { id: user.id, email: user.email, username: user.username, displayName: user.displayName,
      skillField: user.skillField, level: user.level, critiqueTone: user.critiqueTone, createdAt: user.createdAt,
      googleLoginLinked: Boolean(user.googleSub) },
    projects,
    quotas: user.quotas,
    purchases: user.manualPurchases,
    feedback: user.feedbacks,
    fileLinksExpireInSeconds: 300,
  };
}

export async function deleteAccount(
  userId: string,
  confirmation: DeleteAccountConfirmation,
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      passwordHash: true,
      googleSub: true,
      projects: { select: { versions: { select: { status: true, fileKey: true } } } },
    },
  });
  if (!user) throw accountError("Akun tidak ditemukan.", 404, "NOT_FOUND");

  let confirmed = false;
  if (confirmation.method === "password") {
    confirmed = Boolean(
      user.passwordHash &&
        (await argon2.verify(user.passwordHash, confirmation.password)),
    );
  } else if (user.googleSub) {
    const googleUser = await verifyGoogleCredential(confirmation.credential);
    confirmed = googleUser?.sub === user.googleSub;
  }
  if (!confirmed) {
    throw accountError("Konfirmasi identitas tidak sesuai.", 401, "INVALID_CREDENTIALS");
  }
  const versions = user.projects.flatMap((project) => project.versions);
  if (versions.some(({ status }) => status === "QUEUED" || status === "PROCESSING")) {
    throw accountError("Tunggu sampai semua review selesai sebelum menghapus akun.", 409, "REVIEW_IN_PROGRESS");
  }
  if (versions.some(({ fileKey }) => fileKey && !fileKey.startsWith(`${userId}/`))) {
    throw accountError("Referensi file akun tidak valid; hubungi dukungan.", 409, "INVALID_FILE_REFERENCE");
  }
  if (versions.some(({ fileKey }) => Boolean(fileKey)) && !storageConfigured()) {
    throw accountError("Storage belum siap untuk menghapus berkas akun.", 503, "STORAGE_UNAVAILABLE");
  }
  if (storageConfigured()) await deleteStoragePrefix(`${userId}/`);
  await prisma.user.delete({ where: { id: userId } });
  return { deleted: true as const };
}
