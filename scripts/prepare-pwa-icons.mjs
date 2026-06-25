import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const source = path.join(root, "src", "recursos", "app-logo.jpg");
const iconsDir = path.join(root, "public", "icons");

fs.mkdirSync(iconsDir, { recursive: true });

async function writeIcon(name, size, fit = "cover") {
  const target = path.join(iconsDir, name);
  await sharp(source)
    .resize(size, size, { fit, background: { r: 249, g: 247, b: 244, alpha: 1 } })
    .jpeg({ quality: 92, mozjpeg: true })
    .toFile(target);
}

if (!fs.existsSync(source)) {
  console.warn("app-logo.jpg not found; add icons to public/icons manually");
  process.exit(0);
}

await writeIcon("icon-192.jpg", 192);
await writeIcon("icon-512.jpg", 512);
await writeIcon("icon-maskable-512.jpg", 512, "contain");
await sharp(source)
  .resize(180, 180, { fit: "cover", background: { r: 249, g: 247, b: 244, alpha: 1 } })
  .jpeg({ quality: 92, mozjpeg: true })
  .toFile(path.join(root, "public", "apple-touch-icon.jpg"));

console.log("PWA icons generated from app-logo.jpg");
