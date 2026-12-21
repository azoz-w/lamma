import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/i/", "/w/", "/admin", "/api/", "/feedback", "/me"] }],
    host: appUrl().origin,
  };
}
