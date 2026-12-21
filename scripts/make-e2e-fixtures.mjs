// Regenerates e2e/fixtures/photo.jpg and photo.png. photo.heic is produced separately (see e2e/fixtures/README.md).
import sharp from "sharp";

const raw = Buffer.alloc(320 * 240 * 3);
for (let y = 0; y < 240; y++)
  for (let x = 0; x < 320; x++) {
    const i = (y * 320 + x) * 3;
    raw[i] = (x * 255) / 320;
    raw[i + 1] = (y * 255) / 240;
    raw[i + 2] = 140;
  }
const img = () => sharp(raw, { raw: { width: 320, height: 240, channels: 3 } });
await img().jpeg({ quality: 70 }).toFile("e2e/fixtures/photo.jpg");
await img().png({ compressionLevel: 9, palette: true }).toFile("e2e/fixtures/photo.png");
