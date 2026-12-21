import { PrismaClient } from "@prisma/client";
import { test, expect } from "@playwright/test";
import { guests as g, feedback as fb } from "../src/lib/strings/guests";
import { newSignedInContext, signIn, uniquePhone } from "./helpers";

test.describe.configure({ mode: "serial" });

const prisma = new PrismaClient();
test.afterAll(() => prisma.$disconnect());

const phoneOf = (p: string) => `+966${p}`;

test("bride manages guests; a removed guest loses the album; her dashboard is her home", async ({ browser }) => {
  const bride = await newSignedInContext(browser, uniquePhone(), "عروس الاختبار", "/me");
  const guestPhone = uniquePhone();
  const guest = await newSignedInContext(browser, guestPhone, "ضيفة الاختبار", "/me");
  // A signed-in user with no weddings or invitations lands on /me from "/".
  await guest.page.goto("/");
  await expect(guest.page).toHaveURL(/\/me$/);

  const brideUser = await prisma.user.findFirstOrThrow({ where: { name: "عروس الاختبار" }, orderBy: { createdAt: "desc" } });
  const guestUser = await prisma.user.findUniqueOrThrow({ where: { phone: phoneOf(guestPhone) } });
  const slug = `e2e${Date.now().toString(36)}`;
  const wedding = await prisma.wedding.create({
    data: {
      slug,
      brideId: brideUser.id,
      brideName: "ريم",
      date: new Date(Date.now() + 30 * 86_400_000),
      albumExpiresAt: new Date(Date.now() + 60 * 86_400_000),
      storageUsedBytes: 1500,
      groups: { create: [{ name: "الأولى", inviteCode: `ea${slug}`.slice(0, 10), sortOrder: 0 }, { name: "الثانية", inviteCode: `eb${slug}`.slice(0, 10), sortOrder: 1 }] },
    },
    include: { groups: { orderBy: { sortOrder: "asc" } } },
  });
  const [g1, g2] = wedding.groups;
  await prisma.membership.create({ data: { weddingId: wedding.id, userId: brideUser.id, groupId: g1.id, role: "BRIDE" } });
  const gm = await prisma.membership.create({ data: { weddingId: wedding.id, userId: guestUser.id, groupId: g1.id, role: "GUEST" } });
  const photoData = { weddingId: wedding.id, uploaderId: guestUser.id, category: "PARTY", contentType: "image/jpeg", width: 10, height: 10 } as const;
  const approved = await prisma.photo.create({
    data: { ...photoData, status: "APPROVED", storageKey: "e2e/none-a", bytes: 500, shares: { create: { groupId: g1.id } } },
  });
  const pending = await prisma.photo.create({ data: { ...photoData, status: "PENDING", storageKey: "e2e/none-b", bytes: 1000 } });

  // Before removal the guest's album lists the shared photo.
  const before = await guest.context.request.get(`/i/${g1.inviteCode}/album`);
  expect(await before.text()).toContain(`/api/photos/${approved.id}`);

  const p = bride.page;
  // A bride with exactly one wedding goes straight to its dashboard from "/".
  await p.goto("/");
  await expect(p).toHaveURL(new RegExp(`/w/${slug}$`));
  await p.getByRole("link", { name: g.open }).click();
  await expect(p).toHaveURL(new RegExp(`/w/${slug}/guests$`));
  const rows = p.getByTestId("guest-row");
  await expect(rows).toHaveCount(1); // the bride's own membership is never listed
  await expect(rows.first()).toContainText("ضيفة الاختبار");
  await expect(rows.first()).toContainText("•••");

  // Filter chips.
  await p.getByRole("link", { name: "الثانية", exact: true }).click();
  await expect(rows).toHaveCount(0);
  await p.getByRole("link", { name: g.all, exact: true }).click();
  await expect(rows).toHaveCount(1);

  // Move to the second group.
  await rows.first().getByLabel(g.groupLabel).selectOption({ label: "الثانية" });
  await rows.first().getByRole("button", { name: g.move }).click();
  await expect(p.getByText(g.moved)).toBeVisible();
  expect((await prisma.membership.findUniqueOrThrow({ where: { id: gm.id } })).groupId).toBe(g2.id);

  // Remove, with confirmation.
  await rows.first().getByRole("button", { name: g.remove }).click();
  await rows.first().getByRole("button", { name: g.removeYes }).click();
  await expect(rows).toHaveCount(0);
  expect(await prisma.membership.count({ where: { id: gm.id } })).toBe(0);
  expect(await prisma.photo.count({ where: { id: pending.id } })).toBe(0); // pending photo deleted
  expect(await prisma.photo.count({ where: { id: approved.id } })).toBe(1); // approved photo stays with the bride
  expect(Number((await prisma.wedding.findUniqueOrThrow({ where: { id: wedding.id } })).storageUsedBytes)).toBe(500);
  expect(await prisma.membership.count({ where: { weddingId: wedding.id, role: "BRIDE" } })).toBe(1);

  // The removed guest no longer gets the album (redirect, as in journey d) or the photo API.
  const album = await guest.context.request.get(`/i/${g2.inviteCode}/album`, { maxRedirects: 0 });
  const body = await album.text();
  expect(body).not.toContain("/api/photos/");
  if (album.status() === 200) expect(body).toContain("NEXT_REDIRECT");
  else expect(album.status()).toBeGreaterThanOrEqual(300);
  expect((await guest.context.request.get(`/api/photos/${approved.id}/view`)).status()).toBe(404);
  const home = await guest.context.request.get(`/api/photos/${approved.id}/view?size=thumb`);
  expect(home.status()).toBe(404);

  await Promise.all([bride.context.close(), guest.context.close()]);
});

test("feedback from a signed-in user and from a visitor is stored", async ({ browser }) => {
  const u = await newSignedInContext(browser, uniquePhone(), "مرسلة الملاحظة", "/me");
  const p = u.page;
  await p.goto("/me");
  await p.getByRole("link", { name: fb.link }).click();
  await expect(p).toHaveURL(/\/feedback\?from=%2Fme$/);
  await p.getByLabel(fb.label).fill("ملاحظة e2e من مستخدمة");
  await p.getByRole("button", { name: fb.send }).click();
  await expect(p.getByTestId("feedback-thanks")).toBeVisible();
  const row = await prisma.feedback.findFirstOrThrow({ where: { text: "ملاحظة e2e من مستخدمة" }, include: { user: true } });
  expect(row.path).toBe("/me");
  expect(row.user?.name).toBe("مرسلة الملاحظة");
  await u.context.close();

  const ctx = await browser.newContext();
  const v = await ctx.newPage();
  await v.goto("/feedback?from=https%3A%2F%2Fevil.example");
  await v.getByLabel(fb.label).fill("ملاحظة e2e من زائرة");
  await v.getByRole("button", { name: fb.send }).click();
  await expect(v.getByTestId("feedback-thanks")).toBeVisible();
  const anon = await prisma.feedback.findFirstOrThrow({ where: { text: "ملاحظة e2e من زائرة" } });
  expect(anon.userId).toBeNull();
  expect(anon.path).toBe("/"); // unsafe `from` is not kept
  await ctx.close();
});

test("login without next lands on /me", async ({ page }) => {
  await signIn(page, uniquePhone(), "داخلة", "/me");
  await expect(page).toHaveURL(/\/me$/);
});