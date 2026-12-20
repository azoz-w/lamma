import { describe, expect, it } from "vitest";
import { adminPhones, isAdminPhone } from "./admin";
import { appUrl, supportWhatsappUrl } from "./site";

describe("admin access", () => {
  const env = { ADMIN_PHONES: "0500000001, +966511111111 ,bad" };
  it("normalises the list and drops invalid entries", () => {
    expect(adminPhones(env)).toEqual(["+966500000001", "+966511111111"]);
  });
  it("allows only listed phones", () => {
    expect(isAdminPhone("+966500000001", env)).toBe(true);
    expect(isAdminPhone("0511111111", env)).toBe(true);
    expect(isAdminPhone("+966522222222", env)).toBe(false);
    expect(isAdminPhone(null, env)).toBe(false);
  });
  it("denies everyone when unset", () => {
    expect(isAdminPhone("+966500000001", {})).toBe(false);
  });
});

describe("site helpers", () => {
  it("prefers NEXT_PUBLIC_APP_URL then Vercel domain", () => {
    expect(appUrl({ NEXT_PUBLIC_APP_URL: "https://a.example", VERCEL_PROJECT_PRODUCTION_URL: "b.example" }).origin).toBe("https://a.example");
    expect(appUrl({ VERCEL_PROJECT_PRODUCTION_URL: "b.example" }).origin).toBe("https://b.example");
  });
  it("builds a wa.me link only when configured", () => {
    expect(supportWhatsappUrl("hi", { SUPPORT_WHATSAPP: "+966 50 000 0001" })).toBe("https://wa.me/966500000001?text=hi");
    expect(supportWhatsappUrl("hi", {})).toBeNull();
  });
});
