import {
  DeleteObjectsCommand,
  ListObjectsV2Command,
  S3Client,
} from "@aws-sdk/client-s3";
import { env } from "../config.js";

export function storageConfigured() {
  return Boolean(env.STORAGE_ENDPOINT && env.STORAGE_ACCESS_KEY && env.STORAGE_SECRET_KEY);
}

function storageClient() {
  if (!storageConfigured()) {
    throw Object.assign(Error("Storage belum dikonfigurasi."), {
      status: 503,
      code: "STORAGE_UNAVAILABLE",
    });
  }
  return new S3Client({
    region: "auto",
    endpoint: env.STORAGE_ENDPOINT,
    credentials: {
      accessKeyId: env.STORAGE_ACCESS_KEY,
      secretAccessKey: env.STORAGE_SECRET_KEY,
    },
  });
}

export async function deleteStorageObjects(keys: string[]) {
  if (!keys.length) return;
  const client = storageClient();
  for (let offset = 0; offset < keys.length; offset += 1000) {
    const result = await client.send(new DeleteObjectsCommand({
      Bucket: env.STORAGE_BUCKET,
      Delete: { Objects: keys.slice(offset, offset + 1000).map((Key) => ({ Key })), Quiet: false },
    }));
    if (result.Errors?.length) {
      throw Object.assign(Error("Sebagian file gagal dihapus dari penyimpanan."), {
        status: 502,
        code: "STORAGE_DELETE_FAILED",
      });
    }
  }
}

export async function deleteStoragePrefix(prefix: string) {
  const client = storageClient();
  let continuationToken: string | undefined;
  const keys: string[] = [];
  do {
    const page = await client.send(new ListObjectsV2Command({
      Bucket: env.STORAGE_BUCKET,
      Prefix: prefix,
      ContinuationToken: continuationToken,
    }));
    keys.push(...(page.Contents ?? []).flatMap((item) => item.Key ? [item.Key] : []));
    continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (continuationToken);
  await deleteStorageObjects(keys);
}
