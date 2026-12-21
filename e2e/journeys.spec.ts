import { readFileSync } from "node:fs";
import path from "node:path";
import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import { bride as t } from "../src/lib/strings/bride";
import { ar } from "../src/lib/strings/ar";
import { sg } from "../src/lib/strings/setup-guest";
import { newSignedInContext, signIn, uniquePhone } from "./helpers";

const fx = (f: string) => path.join(__dirname, "fixtures", f);

// Journeys a–e share one wedding and run in order.
test.describe.configure({ mode: "serial" });

const state = { slug: "", code: "", ids: [] as string[] };
const bridePhone = uniquePhone();
const guestPhone = uniquePhone();
const strangerPhone = uniquePhone();
let brideCtx: BrowserContext, guestCtx: BrowserContext, strangerCtx: BrowserContext;
let bridePage: Page, guestPage: Page, strangerPage: Page;

test.afterAll(async () => {
  await Promise.all([brideCtx, guestCtx, strangerCtx].map((c) => c?.close()));
});

test("a. bride creates a wedding and reaches the dashboard with the invite link", async ({ browser }) => {
  ({ context: brideCtx, page: bridePage } = await newSignedInContext(browser, bridePhone, "نورة", "/new"));
  const p = bridePage;
  await expect(p).toHaveURL(/\/new$/);
  await p.getByLabel(sg.create.brideName).fill("ريم");
  await p.getByLabel(sg.create.date).fill("2027-06-15");
  await p.getByLabel(sg.create.venue).fill("قاعة الورود، الرياض");
  await p.getByRole("button", { name: sg.create.nextDesign }).click();

  await expect(p).toHaveURL(/\/new\/design\?w=/);
  state.slug = new URL(p.url()).searchParams.get("w")!;
  await p.getByRole("button", { name: sg.design.styles.modern }).click();
  await p.getByRole("button", { name: sg.design.colors.gold }).click();
  await p.getByRole("button", { name: sg.design.nextGuests }).click();

  await expect(p).toHaveURL(/\/new\/groups\?w=/);
  await expect(p.getByText("العائلة", { exact: true })).toBeVisible();
  await p.getByRole("link", { name: sg.groups.finish }).click();

  await expect(p).toHaveURL(new RegExp(`/w/${state.slug}$`));
  // The nav's invite tab opens the group list, which shows each group's invite link.
  await p.getByRole("link", { name: t.nav.invite }).click();
  await expect(p).toHaveURL(new RegExp(`/w/${state.slug}/groups$`));
  const url = (await p.getByTestId("group-url").first().textContent())!.trim();
  expect(url).toMatch(/\/i\/[\w-]+$/);
  state.code = url.split("/").pop()!;
});

test("b. guest signs in, consents, uploads three photos and deletes one pending", async ({ browser }) => {
  guestCtx = await browser.newContext();
  guestPage = await guestCtx.newPage();
  const p = guestPage;
  await p.goto(`/i/${state.code}`);
  await expect(p.getByRole("heading", { name: "ريم" })).toBeVisible();
  // Signing in from the invitation returns to it, and opening it signed-in joins the group.
  await signIn(p, guestPhone, "سارة", `/i/${state.code}`);
  await p.getByRole("link", { name: sg.invite.upload }).click();

  await expect(p).toHaveURL(new RegExp(`/i/${state.code}/upload`));
  await p.getByRole("button", { name: sg.upload.categories.PARTY, exact: true }).click();
  await p.locator('input[type="file"]').setInputFiles([fx("photo.jpg"), fx("photo.png"), fx("photo.heic")]);
  await expect(p.getByText(sg.upload.count(3))).toBeVisible();
  await p.getByRole("button", { name: sg.upload.send }).click();
  await expect(p.getByText(sg.upload.successTitle)).toBeVisible({ timeout: 45_000 });
  await expect(p.getByText(/وتعذّر رفع/)).toHaveCount(0); // no partial-failure notice

  // Pending list shows all three; delete one.
  const deleteButtons = p.getByRole("button", { name: sg.upload.mineDelete });
  await expect(deleteButtons).toHaveCount(3);
  p.once("dialog", (d) => d.accept());
  await deleteButtons.first().click();
  await expect(deleteButtons).toHaveCount(2);
});

test("c. bride approves and shares; guest sees thumbs; view API is no-store JPEG", async () => {
  const p = bridePage;
  await p.goto(`/w/${state.slug}/review`);
  await expect(p.getByRole("button", { name: /^صورة / })).toHaveCount(2);
  await p.getByRole("button", { name: t.review.selectAll }).click();
  await p.getByRole("button", { name: t.review.approve(2) }).click();
  await expect(p.getByText(t.review.approved(2))).toBeVisible();

  await p.goto(`/w/${state.slug}/share`);
  await p.getByRole("button", { name: /العائلة/ }).click();
  await p.getByRole("button", { name: t.share.submit }).click();
  await expect(p.getByText(/تمت مشاركة/)).toBeVisible();

  const g = guestPage;
  await g.goto(`/i/${state.code}/album`);
  const imgs = g.locator('img[src*="/view?size=thumb"]');
  await expect(imgs).toHaveCount(2);
  await expect
    .poll(() => imgs.evaluateAll((els) => els.every((e) => (e as HTMLImageElement).naturalWidth > 0)))
    .toBe(true);
  const srcs = await imgs.evaluateAll((els) => els.map((e) => (e as HTMLImageElement).getAttribute("src")!));
  state.ids = srcs.map((s) => s.split("/")[3]);

  const res = await g.request.get(`/api/photos/${state.ids[0]}/view`);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/jpeg");
  expect(res.headers()["cache-control"]).toContain("no-store");
});

test("d. a stranger gets 404 for the wedding and photo endpoints and no album", async ({ browser }) => {
  ({ context: strangerCtx, page: strangerPage } = await newSignedInContext(browser, strangerPhone, "منال"));
  const r = strangerCtx.request;
  expect((await strangerPage.goto(`/w/${state.slug}`))?.status()).toBe(404);
  expect((await r.get(`/api/photos/${state.ids[0]}/view`)).status()).toBe(404);
  expect((await r.get(`/api/photos/${state.ids[0]}/original`, { maxRedirects: 0 })).status()).toBe(404);
  // Not a member: the album redirects to the invitation (never followed here, since opening it signed in joins the group).
  // The album has a loading.tsx, so Next may stream a 200 carrying the redirect instead of sending a 3xx.
  const album = await r.get(`/i/${state.code}/album`, { maxRedirects: 0 });
  const body = await album.text();
  expect(body).not.toContain("/api/photos/");
  if (album.status() === 200) {
    expect(body).toContain("NEXT_REDIRECT");
  } else {
    expect(album.status()).toBeGreaterThanOrEqual(300);
    expect(album.status()).toBeLessThan(400);
  }
});

test("e. bride downloads the zip from keep (no file-picker fallback)", async () => {
  const p = bridePage;
  await p.addInitScript(() => {
    delete (window as unknown as { showSaveFilePicker?: unknown }).showSaveFilePicker;
  });
  await p.goto(`/w/${state.slug}/keep`);
  const downloadPromise = p.waitForEvent("download");
  await p.getByRole("button", { name: /^تنزيل الكل/ }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(`lamma-${state.slug}.zip`);
  const zip = readFileSync(await download.path());

  // End-of-central-directory record: signature 0x06054b50, total entries at +10, directory offset at +16.
  const eocd = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  expect(eocd).toBeGreaterThan(-1);
  expect(zip.readUInt16LE(eocd + 10)).toBe(2);
  const names: string[] = [];
  let off = zip.readUInt32LE(eocd + 16);
  for (let i = 0; i < 2; i++) {
    expect(zip.readUInt32LE(off)).toBe(0x02014b50);
    const nameLen = zip.readUInt16LE(off + 28);
    const extraLen = zip.readUInt16LE(off + 30);
    const commentLen = zip.readUInt16LE(off + 32);
    names.push(zip.subarray(off + 46, off + 46 + nameLen).toString("utf8"));
    off += 46 + nameLen + extraLen + commentLen;
  }
  expect(names.every((n) => /\/\d{4}\.\w+$/.test(n))).toBe(true);
});

test("f. the 4th login-code request for one phone shows the wait message", async ({ page }) => {
  const phone = uniquePhone();
  await page.goto("/login");
  for (let i = 0; i < 3; i++) {
    await page.getByLabel(ar.login.phoneLabel).fill(phone);
    await page.getByRole("button", { name: ar.login.send }).click();
    await expect(page.getByLabel(ar.login.codeLabel)).toBeVisible();
    await page.getByRole("button", { name: ar.login.changePhone }).click();
  }
  await page.getByLabel(ar.login.phoneLabel).fill(phone);
  await page.getByRole("button", { name: ar.login.send }).click();
  await expect(page.locator("p[role=alert]")).toContainText("تجاوزتِ عدد المحاولات المسموح");
});
