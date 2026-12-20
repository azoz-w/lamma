// Generates PWA icons, favicon and the OG image from a hand-drawn SVG (paths only, no fonts).
// Run: node scripts/gen-icons.mjs
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const PLUM = "#5B2A55";
const CREAM = "#FBF7F2";
const GOLD = "#A8844F";

// Mark: three overlapping circles (a gathering) with a gold spark in the middle. 100x100 box.
const mark = `
  <g fill="${PLUM}" fill-opacity="0.92">
    <circle cx="50" cy="32" r="20"/>
    <circle cx="33" cy="62" r="20"/>
    <circle cx="67" cy="62" r="20"/>
  </g>
  <path d="M50 44c2 5 4 7 9 9-5 2-7 4-9 9-2-5-4-7-9-9 5-2 7-4 9-9z" fill="${CREAM}"/>
  <circle cx="50" cy="53" r="2.2" fill="${GOLD}"/>`;

const icon = (size, scale, rounded) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" ${rounded ? 'rx="22"' : ""} fill="${CREAM}"/>
  <g transform="translate(${50 - 50 * scale} ${50 - 52 * scale}) scale(${scale})">${mark}</g>
</svg>`;

const png = (svg, out) => sharp(Buffer.from(svg)).png().toFile(out);

await mkdir("public/icons", { recursive: true });
await png(icon(512, 0.8, false), "public/icons/icon-512.png");
await png(icon(192, 0.8, false), "public/icons/icon-192.png");
await png(icon(512, 0.58, false), "public/icons/maskable-512.png"); // inside the 80% safe zone
await png(icon(180, 0.72, false), "src/app/apple-icon.png");
await png(icon(64, 0.9, true), "src/app/icon.png");

const og = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${CREAM}"/>
  <rect x="24" y="24" width="1152" height="582" rx="28" fill="none" stroke="#EADFD3" stroke-width="3"/>
  <g transform="translate(450 105) scale(3)">${mark}</g>
  <path d="M430 520h120M650 520h120" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>
  <circle cx="600" cy="520" r="7" fill="${GOLD}"/>
</svg>`;
await png(og, "public/og.png");
console.log("icons written");
