import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { ar } from "@/lib/strings/ar";
import { appUrl } from "@/lib/site";
import "./globals.css";

const plex = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: appUrl(),
  title: `${ar.app.name} — ${ar.app.tagline}`,
  description: ar.app.tagline,
  applicationName: ar.app.name,
  appleWebApp: { capable: true, title: ar.app.name, statusBarStyle: "default" },
  openGraph: {
    siteName: ar.app.name,
    locale: "ar_SA",
    type: "website",
    title: ar.app.name,
    description: ar.app.tagline,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: ar.app.name }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#5B2A55" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Render every page dynamically so Next can apply the per-request CSP nonce (src/proxy.ts).
  await connection();
  return (
    <html lang="ar" dir="rtl" className={plex.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
