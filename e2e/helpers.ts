import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { ar } from "../src/lib/strings/ar";

let counter = 0;
/** Unique Saudi mobile number (+9665XXXXXXXX) per call, stable within a run. */
export function uniquePhone(): string {
  const n = String((Date.now() % 1_000_000) * 10 + (counter++ % 10)).padStart(7, "0");
  return `5${Math.floor(Math.random() * 10)}${n}`;
}

/** Signs in through the real login form (dev code 000000) and lands on `next`. */
export async function signIn(page: Page, phone: string, name: string, next = "/") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel(ar.login.phoneLabel).fill(phone);
  await page.getByRole("button", { name: ar.login.send }).click();
  await page.getByLabel(ar.login.codeLabel).fill("000000");
  await page.getByLabel(ar.login.nameLabel).fill(name);
  await page.getByRole("checkbox", { name: new RegExp(ar.login.consentLink) }).check();
  await page.getByRole("button", { name: ar.login.confirm }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

export async function newSignedInContext(browser: Browser, phone: string, name: string, next = "/") {
  const context: BrowserContext = await browser.newContext();
  const page = await context.newPage();
  await signIn(page, phone, name, next);
  return { context, page };
}

export { expect };
