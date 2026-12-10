import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

export type StoredObject = { body: Buffer; contentType?: string };

const LOCAL_ROOT = path.resolve(process.cwd(), ".data/uploads");

function localPath(key: string) {
  const p = path.resolve(LOCAL_ROOT, key);
  if (!p.startsWith(LOCAL_ROOT + path.sep)) throw new Error("Invalid storage key");
  return p;
}

let s3: S3Client | null = null;
function s3Client() {
  s3 ??= new S3Client({
    endpoint: process.env.S3_ENDPOINT || undefined,
    region: process.env.S3_REGION || "auto",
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
