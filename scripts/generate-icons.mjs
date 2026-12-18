import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import pngToIco from "png-to-ico";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const svgPath = path.join(projectRoot, "src", "assets", "faizan-service-logo.svg");
const buildDir = path.join(projectRoot, "build");
fs.mkdirSync(buildDir, { recursive: true });

const svgContent = fs.readFileSync(svgPath, "utf-8");

function renderPng(size) {
  const resvg = new Resvg(svgContent, {
    fitTo: {
      mode: "width",
      value: size,
    },
  });
  return resvg.render().asPng();
}

const icon512 = renderPng(512);
fs.writeFileSync(path.join(buildDir, "icon.png"), icon512);

const icoSizes = [16, 24, 32, 48, 64, 128, 256];
const icoPngBuffers = icoSizes.map((size) => renderPng(size));
const icoBuffer = await pngToIco(icoPngBuffers);
fs.writeFileSync(path.join(buildDir, "icon.ico"), icoBuffer);

console.log(
  `Generated build/icon.png (${icon512.length} bytes) and build/icon.ico (${icoBuffer.length} bytes).`,
);
