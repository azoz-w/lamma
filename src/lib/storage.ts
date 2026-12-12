import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { signStorageToken } from "@/lib/storage-token";

export type PresignedPut = { url: string; headers: Record<string, string> };

export type StoredObject = { body: Buffer; contentType?: string };

const LOCAL_ROOT = path.resolve(process.cwd(), ".data/uploads");

export function localPath(key: string) {
  const p = path.resolve(LOCAL_ROOT, key);
  if (!p.startsWith(LOCAL_ROOT + path.sep)) throw new Error("Invalid storage key");
  return p;
}

let s3: S3Client | null = null;
function s3Client() {
  s3 ??= new S3Client({
    endpoint: process.env.S3_ENDPOINT || undefined,
    region: process.env.S3_REGION || "auto",
    // R2 rejects the SDK's default CRC32 checksum params on presigned URLs.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    forcePathStyle: !!process.env.S3_ENDPOINT,
    credentials: process.env.S3_ACCESS_KEY_ID
      ? {
          accessKeyId: process.env.S3_ACCESS_KEY_ID,
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
        }
      : undefined,
  });
  return s3;
}
const bucket = () => process.env.S3_BUCKET ?? "";
const isS3 = () => process.env.STORAGE_DRIVER === "s3";

async function toBuffer(data: Buffer | Readable): Promise<Buffer> {
  if (Buffer.isBuffer(data)) return data;
  const chunks: Buffer[] = [];
  for await (const c of data) chunks.push(Buffer.from(c));
  return Buffer.concat(chunks);
}

export async function put(key: string, data: Buffer | Readable, contentType: string): Promise<void> {
  const body = await toBuffer(data);
  if (isS3()) {
    await s3Client().send(
      new PutObjectCommand({ Bucket: bucket(), Key: key, Body: body, ContentType: contentType }),
    );
    return;
  }
  const p = localPath(key);
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, body);
  await fs.writeFile(p + ".type", contentType);
}

export async function get(key: string): Promise<StoredObject> {
  if (isS3()) {
    const res = await s3Client().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
    const bytes = await res.Body!.transformToByteArray();
    return { body: Buffer.from(bytes), contentType: res.ContentType };
  }
  const p = localPath(key);
  const body = await fs.readFile(p);
  const contentType = await fs.readFile(p + ".type", "utf8").catch(() => undefined);
  return { body, contentType };
}

async function del(key: string): Promise<void> {
  if (isS3()) {
    await s3Client().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
    return;
  }
  const p = localPath(key);
  await fs.rm(p, { force: true });
  await fs.rm(p + ".type", { force: true });
}
export { del as delete };

/** Size in bytes of a stored object, or null if it does not exist. */
export async function size(key: string): Promise<number | null> {
  if (isS3()) {
    try {
      const r = await s3Client().send(new HeadObjectCommand({ Bucket: bucket(), Key: key }));
      return r.ContentLength ?? 0;
    } catch (e) {
      const status = (e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
      if (status === 404 || (e as Error).name === "NotFound") return null;
      throw e;
    }
  }
  const st = await fs.stat(localPath(key)).catch(() => null);
  return st ? st.size : null;
}

const DEV_ROUTE = "/api/dev-storage/";

function devUrl(key: string, token: string, exp: number, extra: Record<string, string | number> = {}) {
  localPath(key); // path-traversal guard
  const q = new URLSearchParams({ exp: String(exp), ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, String(v)])), token });
  return `${DEV_ROUTE}${key.split("/").map(encodeURIComponent).join("/")}?${q}`;
}

/**
 * URL the browser PUTs the bytes to. ContentType and ContentLength are signed, so the storage
 * service itself refuses a different type or size.
 */
export async function presignPut(
  key: string,
  contentType: string,
  contentLength: number,
  expiresSec = 600,
): Promise<PresignedPut> {
  if (isS3()) {
    const url = await getSignedUrl(
      s3Client(),
      new PutObjectCommand({ Bucket: bucket(), Key: key, ContentType: contentType, ContentLength: contentLength }),
      { expiresIn: expiresSec, signableHeaders: new Set(["content-type", "content-length"]) },
    );
    return { url, headers: { "Content-Type": contentType } };
  }
  const exp = Math.floor(Date.now() / 1000) + expiresSec;
  const token = signStorageToken({ method: "PUT", key, exp, contentType, contentLength });
  return { url: devUrl(key, token, exp, { type: contentType, len: contentLength }), headers: { "Content-Type": contentType } };
}

export async function presignGet(
  key: string,
  opts: { downloadName?: string; expiresSec?: number } = {},
): Promise<string> {
  const expiresSec = opts.expiresSec ?? 300;
  if (isS3()) {
    return getSignedUrl(
      s3Client(),
      new GetObjectCommand({
        Bucket: bucket(),
        Key: key,
        ResponseContentDisposition: opts.downloadName ? contentDisposition(opts.downloadName) : undefined,
      }),
      { expiresIn: expiresSec },
    );
  }
  const exp = Math.floor(Date.now() / 1000) + expiresSec;
  const token = signStorageToken({ method: "GET", key, exp, downloadName: opts.downloadName });
  return devUrl(key, token, exp, opts.downloadName ? { name: opts.downloadName } : {});
}

/** `attachment` header value with an ASCII fallback and an RFC 5987 UTF-8 name. */
export function contentDisposition(name: string): string {
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}
