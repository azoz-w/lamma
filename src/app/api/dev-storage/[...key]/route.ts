import fs from "node:fs/promises";
import path from "node:path";
import { contentDisposition, localPath } from "@/lib/storage";
import { MAX_UPLOAD_BYTES } from "@/lib/upload-validate";
import { verifyStorageToken, type StorageTokenClaims } from "@/lib/storage-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Dev-only stand-in for presigned R2 URLs (local storage driver). 404 everywhere else.
const enabled = () => process.env.NODE_ENV !== "production" && process.env.STORAGE_DRIVER !== "s3";
const notFound = () => new Response("Not found", { status: 404 });

type Ctx = { params: Promise<{ key: string[] }> };

function claimsFrom(req: Request, method: "PUT" | "GET", key: string): { claims: StorageTokenClaims; token: string } | null {
  const q = new URL(req.url).searchParams;
  const token = q.get("token");
  const exp = Number(q.get("exp"));
  if (!token || !Number.isFinite(exp)) return null;
  const claims: StorageTokenClaims =
    method === "PUT"
      ? { method, key, exp, contentType: q.get("type") ?? undefined, contentLength: Number(q.get("len")) }
      : { method, key, exp, downloadName: q.get("name") ?? undefined };
  return verifyStorageToken(claims, token) ? { claims, token } : null;
}

export async function PUT(req: Request, { params }: Ctx) {
  if (!enabled()) return notFound();
  const key = (await params).key.join("/");
  let p: string;
  try {
    p = localPath(key);
  } catch {
    return notFound();
  }
  const auth = claimsFrom(req, "PUT", key);
  if (!auth) return new Response("Forbidden", { status: 403 });
  const { contentType, contentLength } = auth.claims;
  if (req.headers.get("content-type") !== contentType) return new Response("Bad content type", { status: 403 });
  const body = Buffer.from(await req.arrayBuffer());
  if (body.length !== contentLength || body.length > MAX_UPLOAD_BYTES) return new Response("Bad length", { status: 403 });
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, body);
  await fs.writeFile(p + ".type", contentType ?? "");
  return new Response(null, { status: 200, headers: { ETag: '"dev"' } });
}

export async function GET(req: Request, { params }: Ctx) {
  if (!enabled()) return notFound();
  const key = (await params).key.join("/");
  let p: string;
  try {
    p = localPath(key);
  } catch {
    return notFound();
  }
  const auth = claimsFrom(req, "GET", key);
  if (!auth) return new Response("Forbidden", { status: 403 });
  const body = await fs.readFile(p).catch(() => null);
  if (!body) return notFound();
  const type = (await fs.readFile(p + ".type", "utf8").catch(() => "")) || "application/octet-stream";
  const name = auth.claims.downloadName;
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": type,
      "Content-Length": String(body.length),
      "Cache-Control": "private, no-store",
      ...(name ? { "Content-Disposition": contentDisposition(name) } : {}),
    },
  });
}
