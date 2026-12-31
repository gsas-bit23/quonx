import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, "dist");

await mkdir(distDir, { recursive: true });

const common = {
  bundle: true,
  sourcemap: false,
  minify: true,
  target: ["chrome120"],
  logLevel: "info",
};

await Promise.all([
  // Service worker (ES module per manifest.json)
  esbuild.build({
    ...common,
    entryPoints: [path.join(__dirname, "src/background.ts")],
    outfile: path.join(distDir, "background.js"),
    format: "esm",
  }),
  // Content script (IIFE for MV3 content_scripts)
  esbuild.build({
    ...common,
    entryPoints: [path.join(__dirname, "src/content.ts")],
    outfile: path.join(distDir, "content.js"),
    format: "iife",
  }),
  // Inpage MAIN-world interceptor (IIFE so document.currentScript works synchronously)
  esbuild.build({
    ...common,
    entryPoints: [path.join(__dirname, "src/inpage.ts")],
    outfile: path.join(distDir, "inpage.js"),
    format: "iife",
  }),
  // Popup React UI
  esbuild.build({
    ...common,
    entryPoints: [path.join(__dirname, "src/popup.tsx")],
    outfile: path.join(distDir, "popup.js"),
    format: "esm",
  }),
]);

await Promise.all([
  copyFile(path.join(__dirname, "manifest.json"), path.join(distDir, "manifest.json")),
  copyFile(path.join(__dirname, "popup.html"), path.join(distDir, "popup.html")),
]);

console.log("QuantumShield MV3 extension built cleanly into extension/dist/");
