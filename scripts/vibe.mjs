#!/usr/bin/env node
// Local helper for Claude Code / Codex CLI (no API key, no web app): list blocks, validate a composition.
// Usage: tsx scripts/vibe.mjs blocks | tsx scripts/vibe.mjs validate examples/queue-llm-jobs.short.json
import { preflight } from "../src/quality/policy.ts";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { BrandKitSchema } from "../src/harness/brand/schema.ts";
import { ClipSchema, CompositionSchema } from "../src/harness/composition/schema.ts";

const SAMPLE_PROPS = {
  Offset: '{ phase: fan|detail|orbit|signature, heading?, accent? }',
  Footage: '{ asset: imported filename, heading?, muted? }',
  ShutterStudy: '{ shot: camera|mechanism|drag|freeze|contact, heading }',
  OpticalStudy: '{ heading, label, eyebrow, pattern: rings|lines|dots, ink: vermilion|cobalt|lichen }',
  KineticTitle: '{ eyebrow, words: string[] }',
  BulletReveal: '{ heading, bullets: string[] }',
  StatReveal: '{ value: number, suffix, label }',
  BarChart: '{ heading, bars: {label, value}[] }',
  CodeReveal: '{ filename, lines: string[] }',
  FlowDiagram: '{ heading, nodes: string[] }',
  SplitCompare: '{ leftLabel, leftValue, rightLabel, rightValue }',
  BigQuote: '{ quote, author }',
  DeviceMockup: '{ url, screenTitle, screenSub }',
  AudioPulse: '{ title }',
  LogoOutro: '{ title, tagline }',
  LowerThird: '{ title, label }',
  WipeReveal: '{ heading, label }',
  ProgressTrack: '{ heading, value: 0-100, label }',
};
const [, , cmd, file, brandFile] = process.argv;
if (cmd === "blocks") {
  console.log("Optional incoming props.transition = cut (default), dissolve or push. Footage always cuts.");
  for (const b of ClipSchema.shape.block.options) console.log(`${b.padEnd(14)} props ${SAMPLE_PROPS[b] ?? "{}"}`);
} else if ((cmd === "validate" || cmd === "studio") && file) {
  const r = CompositionSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!r.success) { console.error("INVALID:\n" + r.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n")); process.exit(1); }
  const c = r.data; const end = Math.max(...c.clips.map((k) => k.from + k.durationInFrames));
  const issues = preflight(c); if (issues.length) throw new Error(issues.join(" "));
  if (cmd === "studio") {
    // A fresh project for each take keeps both versions available for review.
    const id = randomUUID().replaceAll("-", "");
    const dir = process.env.VIBEFRAMES_DATA_DIR?.trim() || ".data/compositions";
    mkdirSync(dir, { recursive: true });
    if (brandFile) {
      const kit = BrandKitSchema.parse(JSON.parse(readFileSync(brandFile, "utf8")));
      mkdirSync(join(dir, "brand"), {recursive:true});
      writeFileSync(join(dir, "brand", id + ".json"), JSON.stringify(kit), {flag:"wx", mode:0o600});
    }
    writeFileSync(join(dir, id + ".json"), JSON.stringify(c), { flag: "wx" });
    console.log("Open /studio/" + id + " on your local VibeFrames server.");
  }
  console.log(`OK: ${c.clips.length} clips, ${c.width}x${c.height}@${c.fps}, ${(end / c.fps).toFixed(1)} s`);
} else { console.error("usage: vibe.mjs blocks | vibe.mjs validate|studio <composition.json>"); process.exit(2); }
