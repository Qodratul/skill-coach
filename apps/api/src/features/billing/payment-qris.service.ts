import { randomUUID } from "node:crypto";
import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../../config.js";
import { storageConfigured } from "../../utils/storage.js";

const MAX_QRIS_BYTES = 2 * 1024 * 1024;
const QRIS_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

const storageError = (message: string, status: number, code: string) =>
  Object.assign(Error(message), { status, code });

function storageClient() {
  if (!storageConfigured()) {
    throw storageError(
      "Penyimpanan QRIS belum dikonfigurasi.",
      503,
      "STORAGE_UNAVAILABLE",
    );
  }
  return new S3Client({
    region: "auto",
    endpoint: env.STORAGE_ENDPOINT,
    requestChecksumCalculation: "WHEN_REQUIRED",
    credentials: {
      accessKeyId: env.STORAGE_ACCESS_KEY,
      secretAccessKey: env.STORAGE_SECRET_KEY,
    },
  });
}

export async function createQrisUploadUrl(contentType: string, size: number) {
  if (!QRIS_TYPES.has(contentType) || size < 1 || size > MAX_QRIS_BYTES) {
    throw storageError(
      "QRIS harus berupa PNG, JPG, atau WEBP dengan ukuran maksimal 2 MB.",
      422,
      "INVALID_QRIS_FILE",
    );
  }
  const key = `payment-qris/${randomUUID()}`;
  const uploadUrl = await getSignedUrl(
    storageClient(),
    new PutObjectCommand({
      Bucket: env.STORAGE_BUCKET,
      Key: key,
      ContentType: contentType,
      ContentLength: size,
    }),
    { expiresIn: 300, signableHeaders: new Set(["content-type"]) },
  );
  return {
    uploadUrl,
    fileKey: key,
    method: "PUT" as const,
    headers: { "Content-Type": contentType },
    expiresIn: 300,
  };
}

export async function validateQrisFile(fileKey: string) {
  if (!/^payment-qris\/[0-9a-f-]{36}$/i.test(fileKey)) {
    throw storageError("Berkas QRIS tidak valid.", 422, "INVALID_QRIS_FILE");
  }
  const result = await storageClient().send(
    new HeadObjectCommand({ Bucket: env.STORAGE_BUCKET, Key: fileKey }),
  );
  if (
    !QRIS_TYPES.has(result.ContentType ?? "") ||
    !result.ContentLength ||
    result.ContentLength > MAX_QRIS_BYTES
  ) {
    throw storageError(
      "Berkas QRIS tidak valid atau ukurannya melebihi 2 MB.",
      422,
      "INVALID_QRIS_FILE",
    );
  }
}

export async function createQrisViewUrl(fileKey: string) {
  await validateQrisFile(fileKey);
  const url = await getSignedUrl(
    storageClient(),
    new GetObjectCommand({
      Bucket: env.STORAGE_BUCKET,
      Key: fileKey,
      ResponseCacheControl: "private, no-store, max-age=0",
      ResponseContentDisposition: "inline",
    }),
    { expiresIn: 60 },
  );
  return { url, expiresIn: 60 };
}
