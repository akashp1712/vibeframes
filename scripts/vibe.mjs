#!/usr/bin/env node
// Local helper for Claude Code / Codex CLI (no API key, no web app): list blocks, validate a composition.
// Usage: tsx scripts/vibe.mjs blocks | tsx scripts/vibe.mjs validate examples/queue-llm-jobs.short.json
import { readFileSync } from "node:fs";
import { ClipSchema, CompositionSchema } from "../src/harness/composition/schema.ts";

const SAMPLE_PROPS = {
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
const [, , cmd, file] = process.argv;
if (cmd === "blocks") {
  for (const b of ClipSchema.shape.block.options) console.log(`${b.padEnd(14)} props ${SAMPLE_PROPS[b] ?? "{}"}`);
} else if (cmd === "validate" && file) {
  const r = CompositionSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));
  if (!r.success) { console.error("INVALID:\n" + r.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n")); process.exit(1); }
  const c = r.data; const end = Math.max(...c.clips.map((k) => k.from + k.durationInFrames));
  console.log(`OK: ${c.clips.length} clips, ${c.width}x${c.height}@${c.fps}, ${(end / c.fps).toFixed(1)} s`);
} else { console.error("usage: vibe.mjs blocks | vibe.mjs validate <composition.json>"); process.exit(2); }
