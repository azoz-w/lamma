// Vercel build entry. Runs migrations only for production deploys; preview deploys must never touch
// the production database, so they just build.
import { spawnSync } from "node:child_process";

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

if (process.env.VERCEL_ENV === "production") {
  console.log("[vercel-build] production deploy: running prisma migrate deploy");
  run("pnpm", ["prisma", "migrate", "deploy"]);
} else {
  console.log(`[vercel-build] VERCEL_ENV=${process.env.VERCEL_ENV ?? "unset"}: skipping migrations`);
}
run("pnpm", ["next", "build"]);
