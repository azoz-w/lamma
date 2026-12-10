import "dotenv/config";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { PrismaClient, type PhotoCategory, type PhotoStatus } from "@prisma/client";
import * as storage from "../src/lib/storage";

const db = new PrismaClient();
const code = () => randomBytes(5).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "x");

async function photo(
  weddingId: string,
  uploaderId: string,
  category: PhotoCategory,
  status: PhotoStatus,
  color: string,
  shareWith: string[] = [],
) {
  const buf = await sharp({ create: { width: 1200, height: 800, channels: 3, background: color } })
    .jpeg({ quality: 85 })
    .toBuffer();
  const id = randomBytes(8).toString("hex");
  const key = `${weddingId}/${id}.jpg`;
  await storage.put(key, buf, "image/jpeg");
  return db.photo.create({
    data: {
      weddingId, uploaderId, category, status, storageKey: key, contentType: "image/jpeg",
      bytes: buf.length, width: 1200, height: 800,
      shares: { create: shareWith.map((groupId) => ({ groupId })) },
    },
  });
}

async function main() {
  const existing = await db.wedding.findUnique({ where: { slug: "demo" } });
  if (existing) {
    console.log("Demo wedding already exists (slug: demo). Delete it to reseed.");
    return;
  }
  const bride = await db.user.upsert({
    where: { phone: "+966500000001" }, update: { name: "نورة" }, create: { phone: "+966500000001", name: "نورة" },
  });
  const date = new Date("2027-02-18T00:00:00Z");
  const wedding = await db.wedding.create({
    data: {
      slug: "demo", brideId: bride.id, brideName: "نورة", date, time: "20:00",
      venue: "قاعة الجوهرة", city: "الرياض", style: "classic", color: "plum",
      albumExpiresAt: new Date(date.getTime() + 30 * 86_400_000),
      groups: {
        create: ["العائلة", "الصديقات المقرّبات", "كل الضيفات"].map((name, i) => ({
          name, sortOrder: i, inviteCode: code(),
        })),
      },
    },
    include: { groups: { orderBy: { sortOrder: "asc" } } },
  });
  const [family, friends] = wedding.groups;
  await db.membership.create({
    data: { weddingId: wedding.id, userId: bride.id, groupId: family.id, role: "BRIDE", rsvp: "YES" },
  });
  const sara = await db.user.upsert({
    where: { phone: "+966500000002" }, update: {}, create: { phone: "+966500000002", name: "سارة" },
  });
  const huda = await db.user.upsert({
    where: { phone: "+966500000003" }, update: {}, create: { phone: "+966500000003", name: "هدى" },
  });
  await db.membership.createMany({
    data: [
      { weddingId: wedding.id, userId: sara.id, groupId: friends.id, rsvp: "YES" },
      { weddingId: wedding.id, userId: huda.id, groupId: family.id, rsvp: "PENDING" },
    ],
  });
  await photo(wedding.id, sara.id, "PREP", "PENDING", "#c9a0a0");
  await photo(wedding.id, sara.id, "PARTY", "PENDING", "#a0b4c9");
  await photo(wedding.id, huda.id, "PARTY", "APPROVED", "#b9c9a0");
  await photo(wedding.id, huda.id, "PARTY", "APPROVED", "#d9c27a", [friends.id]);
  await photo(wedding.id, sara.id, "PREP", "APPROVED", "#9c7aa8", [family.id, friends.id]);
  console.log(`Seeded demo wedding. bride phone +966500000001 · /w/demo · invite /i/${family.inviteCode} (family), /i/${friends.inviteCode} (friends)`);
}

main().finally(() => db.$disconnect());
