import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

/** Set E2E_SKIP_DB_RESET=1 to keep existing data (tests use unique phone numbers, so this is safe on a migrated DB). */
/** Resets the database (migrate reset also runs the seed). Refuses to touch anything but a local DB. */
export default async function globalSetup() {
  const url = process.env.DATABASE_URL ?? "";
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    // fall through to the refusal below
  }
  if (host !== "localhost" && host !== "127.0.0.1") {
    throw new Error(`e2e refuses to reset a non-local database (host: "${host || "unset"}")`);
  }
  if (process.env.E2E_SKIP_DB_RESET === "1") {
    // Keep data, but clear login rate-limit hits so repeated runs don't trip the per-IP limit.
    const prisma = new PrismaClient();
    await prisma.rateLimitHit.deleteMany();
    await prisma.$disconnect();
    return;
  }
  execSync(`"${process.execPath}" "${require.resolve("prisma/build/index.js")}" migrate reset --force`, { stdio: "inherit" });
}
