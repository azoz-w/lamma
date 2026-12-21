import { PrismaClient } from "@prisma/client";

/**
 * Tests use unique phone numbers and create their own weddings, so the database is not reset.
 * Only login rate-limit hits are cleared, so repeated runs don't trip the per-IP limit.
 * Refuses to touch anything but a local database.
 */
export default async function globalSetup() {
  const url = process.env.DATABASE_URL ?? "";
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    // fall through to the refusal below
  }
  if (host !== "localhost" && host !== "127.0.0.1") {
    throw new Error(`e2e refuses to run against a non-local database (host: "${host || "unset"}")`);
  }
  const prisma = new PrismaClient();
  await prisma.rateLimitHit.deleteMany();
  await prisma.$disconnect();
}
