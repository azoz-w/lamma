import { NextResponse, type NextRequest } from "next/server";

// Per-request CSP with a nonce (see node_modules/next/dist/docs/app/guides/content-security-policy.md).
// Pages must render dynamically for the nonce to reach Next's inline scripts; the root layout
// opts in with `connection()`.
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  const storage = process.env.NEXT_PUBLIC_STORAGE_ORIGIN?.trim();
  const csp = [
    `default-src 'self'`,
    // 'wasm-unsafe-eval' only for the lazily loaded HEIC decoder (heic-to); no general eval.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
    // Google Fonts stylesheet allowed; inline style attributes (theme colours) via style-src-attr.
    // Dev injects inline <style> elements without a nonce; a nonce would void 'unsafe-inline'.
    isDev
      ? `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`
      : `style-src 'self' 'nonce-${nonce}' https://fonts.googleapis.com`,
    `style-src-attr 'unsafe-inline'`,
    `img-src 'self' blob: data:`,
    `font-src 'self' https://fonts.gstatic.com`,
    `connect-src 'self'${storage ? ` ${storage}` : ""}`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    ...(isDev ? [] : [`upgrade-insecure-requests`]),
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // api/dev-storage is excluded: the proxy buffers request bodies (10 MB cap), which would truncate dev PUTs.
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico|fonts/|api/dev-storage/).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
