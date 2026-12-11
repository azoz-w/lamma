import type { Metadata } from "next";
import { connection } from "next/server";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { ar } from "@/lib/strings/ar";
import "./globals.css";

const plex = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${ar.app.name} — ${ar.app.tagline}`,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Render every page dynamically so Next can apply the per-request CSP nonce (src/proxy.ts).
  await connection();
  return (
    <html lang="ar" dir="rtl" className={plex.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
