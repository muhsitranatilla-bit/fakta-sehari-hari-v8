// Linux adaptation of templates/scripts/bridge-stills.mjs (mromidev/claude-animated-shorts, MIT).
// usage: node scripts/bridge-stills-linux.mjs <outPrefix> <frame,frame,...> [scale]
// (bundles once, GPU via ANGLE, jpeg)
// Differences vs the original (Windows):
// - No hardcoded C:/Program Files/Google/Chrome path. Uses Remotion's own headless
//   shell installed with `npx remotion browser install` (or $CHROME_EXECUTABLE if set).
// - REMOTION_TMP still controls the temp dir (each bundle copies public/ into it).
import fs from "node:fs";
// each bundle copies public/ into the temp dir; keep bundles on a big drive:
// Remotion bundles fill the temp folder (~1.3 GB each): set REMOTION_TMP to a folder on a big drive
if (process.env.REMOTION_TMP) { fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP; }
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [prefix, frames, scale = "0.5"] = process.argv.slice(2);
const browserExecutable = process.env.CHROME_EXECUTABLE || undefined;
// CPU WebGL via SwiftShader (Chrome 139+ needs --enable-unsafe-swiftshader to allow it);
// same flags the cartoon-audio-short skill documents for Playwright Chromium.
const chromiumOptions = { gl: "angle", flags: { "use-angle": "swiftshader", "enable-unsafe-swiftshader": true, "ignore-gpu-blocklist": true } };
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: "BridgeShort", ...(browserExecutable ? { browserExecutable } : {}), chromiumOptions });
const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 300)); };
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame: f, output: `${prefix}${f}.jpg`, imageFormat: "jpeg", jpegQuality: 88, scale: Number(scale),
    ...(browserExecutable ? { browserExecutable } : {}), chromiumOptions, timeoutInMilliseconds: 180000, onBrowserLog });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
