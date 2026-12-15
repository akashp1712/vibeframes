#!/usr/bin/env node
// End-to-end sample without the web app: composition JSON -> Remotion render -> ffmpeg-skill post-production.
// Usage: pnpm dlx tsx scripts/render-composition.mjs examples/queue-llm-jobs.short.json out/
// Needs: node scripts/skill-packs-sync.mjs ffmpeg-skill, FFmpeg >= 6.1, Python >= 3.10.
import { preflight } from "../src/quality/policy.ts";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { runPostProduction } from "../src/harness/postprod/index.ts";
import { PALETTES, DEFAULT_PALETTE } from "../src/remotion/palettes.ts";

const [, , specPath, outDir = "out"] = process.argv;
if (!specPath) throw new Error("usage: render-composition.mjs <composition.json> [outDir]");
import { CompositionSchema } from "../src/harness/composition/schema.ts";
const composition = CompositionSchema.parse(JSON.parse(readFileSync(specPath, "utf8")));
const issues = preflight(composition);
if (issues.length) throw new Error(issues.join(" "));
mkdirSync(outDir, { recursive: true });
const stem = path.basename(specPath, ".json");
const raw = path.resolve(outDir, `${stem}.mp4`);

const serveUrl = await bundle({ entryPoint: path.resolve("src/remotion/index.ts") });
const inputProps = { composition, palette: PALETTES.find((p) => p.id === process.env.PALETTE) ?? DEFAULT_PALETTE };
const browserExecutable = process.env.CHROME_PATH;
const comp = await selectComposition({ browserExecutable, serveUrl, id: "VibeFrames", inputProps });
await renderMedia({ browserExecutable, composition: comp, serveUrl, codec: "h264", crf: 15, imageFormat: "png", concurrency: 3, outputLocation: raw, inputProps, scale: Number(process.env.SCALE ?? 1) });
console.log("Review draft", raw, "· Run pnpm evaluate with the project and rendered video before release.");

if (composition.delivery) {
  const post = await runPostProduction({ input: raw, outDir: path.resolve(outDir), platform: composition.delivery.platform });
  console.log(post.ok ? `Review draft ${post.finalPath}` : `post-production skipped: ${post.note}`);
  process.exit(post.ok ? 0 : 1);
}
