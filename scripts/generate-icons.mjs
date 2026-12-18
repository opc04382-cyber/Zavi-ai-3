import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import pngToIco from "png-to-ico";

const projectRoot = process.cwd();
const sourceLogoPath = path.join(
  projectRoot,
  "public",
  "assets",
  "aistudio",
  "1000264380_2__470eae9e.webp",
);
const buildDir = path.join(projectRoot, "build");
const publicDir = path.join(projectRoot, "public");

if (!fs.existsSync(sourceLogoPath)) {
  throw new Error(`Official Faizan Service logo not found at ${sourceLogoPath}`);
}

fs.mkdirSync(buildDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });

const icoSizes = [16, 24, 32, 48, 64, 128, 256];
const icoBuffers = [];

for (const size of icoSizes) {
  const buf = await sharp(sourceLogoPath)
    .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 1 } })
    .png({ compressionLevel: 9 })
    .toBuffer();

  icoBuffers.push(buf);

  if (size === 16) {
    fs.writeFileSync(path.join(publicDir, "favicon-16x16.png"), buf);
  }
  if (size === 32) {
    fs.writeFileSync(path.join(publicDir, "favicon-32x32.png"), buf);
  }
}

const icon512Buffer = await sharp(sourceLogoPath)
  .resize(512, 512, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 1 } })
  .png({ compressionLevel: 9 })
  .toBuffer();

const appleTouchBuffer = await sharp(sourceLogoPath)
  .resize(180, 180, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 1 } })
  .png({ compressionLevel: 9 })
  .toBuffer();

const logoWebPngBuffer = await sharp(sourceLogoPath)
  .resize(256, 256, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 1 } })
  .png({ compressionLevel: 9 })
  .toBuffer();

const icoBuffer = await pngToIco(icoBuffers);

fs.writeFileSync(path.join(buildDir, "icon.png"), icon512Buffer);
fs.writeFileSync(path.join(buildDir, "icon.ico"), icoBuffer);
fs.writeFileSync(path.join(publicDir, "favicon.ico"), icoBuffer);
fs.writeFileSync(path.join(publicDir, "apple-touch-icon.png"), appleTouchBuffer);
fs.writeFileSync(path.join(publicDir, "logo-fs.png"), logoWebPngBuffer);

console.log(
  `Generated official Faizan Service icons from ${path.basename(sourceLogoPath)} -> build/icon.ico, build/icon.png, public/favicon.ico, public/favicon-16x16.png, public/favicon-32x32.png, public/apple-touch-icon.png, public/logo-fs.png`,
);
