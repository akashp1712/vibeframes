#!/usr/bin/env node
// Dev check: render one still per block at 1080x1920 (mid-clip) so clipping/overflow is visible.
// Usage: tsx scripts/vertical-stills.mjs [outDir] [Block ...]
import { mkdirSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { DEFAULT_PALETTE } from "../src/remotion/palettes.ts";

const SAMPLES = {
  ...(process.env.FOOTAGE_SAMPLE ? { Footage: { asset: process.env.FOOTAGE_SAMPLE, heading: "Imported recording" } } : {}),
  Offset: { phase: "orbit", heading: "In motion." },
  ShutterStudy: { shot: "camera", heading: "Shutter." },
  OpticalStudy: { heading: "The third pattern.", pattern: "rings", ink: "vermilion" },
  KineticTitle: { eyebrow: "STACKTALE", words: ["Queue", "your", "LLM", "jobs"] },
  BulletReveal: { heading: "Why queue jobs", bullets: ["Retries stay cheap", "Timeouts stop hurting", "Cost stays visible"] },
  StatReveal: { value: 3, suffix: "x", label: "fewer timeouts" },
  BarChart: { heading: "p95 latency", bars: [{ label: "Sync", value: 40 }, { label: "Queue", value: 12 }] },
  CodeReveal: { filename: "worker.ts", lines: ["const job = await q.pop()", "await run(job)", "await ack(job)"] },
  FlowDiagram: { heading: "The flow", nodes: ["Request", "Queue", "Worker", "Result"] },
  SplitCompare: { leftLabel: "Before", leftValue: "9 s", rightLabel: "After", rightValue: "2 s" },
  BigQuote: { quote: "Make the slow thing async.", author: "Every backend dev" },
  DeviceMockup: { url: "stacktale.dev", screenTitle: "Queue dashboard", screenSub: "Jobs, retries, cost" },
  AudioPulse: { title: "Listen up" },
  LogoOutro: { title: "StackTale", tagline: "Follow for more" },
  LowerThird: { title: "Akash", label: "Backend" },
  WipeReveal: { heading: "Retry budgets", label: "Rule 2" },
  ProgressTrack: { heading: "Rollout", value: 70, label: "70% done" },
};
const [, , outDir = "out/stills", ...only] = process.argv;
mkdirSync(outDir, { recursive: true });
if (only.includes("Footage") && !process.env.FOOTAGE_SAMPLE) throw new Error("Set FOOTAGE_SAMPLE to an imported MP4 filename.");
const names = only.length ? only : Object.keys(SAMPLES);
const D = 90;
const clips = names.map((block, i) => ({ id: `c${i}`, block, from: i * D, durationInFrames: D, props: SAMPLES[block] }));
const composition = { fps: 30, width: 1080, height: 1920, clips };
const serveUrl = await bundle({ entryPoint: path.resolve("src/remotion/index.ts") });
const inputProps = { composition, palette: DEFAULT_PALETTE };
const browserExecutable = process.env.CHROME_PATH;
const comp = await selectComposition({ browserExecutable, serveUrl, id: "VibeFrames", inputProps });
for (let i = 0; i < names.length; i++) {
  const output = path.resolve(outDir, `${names[i]}.png`);
  await renderStill({ browserExecutable, composition: comp, serveUrl, output, inputProps, frame: i * D + 62 });
  console.log("still", names[i]);
}
