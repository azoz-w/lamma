// Runs once when the server starts. In production this fails fast, with a readable message, when
// required environment variables are missing, instead of failing on the first request.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // Skip while `next build` collects page data (Vercel provides the variables at build too, but
  // a local build should not need production secrets).
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { validateEnv } = await import("@/lib/env");
  validateEnv();
}
