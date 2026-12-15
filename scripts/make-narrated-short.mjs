#!/usr/bin/env node
// script.json -> free voice (content-studio) -> scene timing + captions -> Remotion -> ffmpeg-skill post-production.
// STUDIO_DIR=/path/to/content-studio tsx scripts/make-narrated-short.mjs examples/queue-llm-jobs.script.json out/
// Env: PYTHON (python with content-studio deps, default python3), SCALE (render scale, default 1).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { planNarration, NarrationJsonSchema } from "../src/harness/narration/captions.ts";
import { runPostProduction } from "../src/harness/postprod/index.ts";
import { DEFAULT_PALETTE } from "../src/remotion/palettes.ts";

const [, , scriptPath, outDir = "out"] = process.argv;
const spec = JSON.parse(readFileSync(scriptPath, "utf8"));
const work = path.resolve(outDir, spec.name);
mkdirSync(work, { recursive: true });
mkdirSync("public/narration", { recursive: true });
const FPS = 30;
const REUSE = process.env.REUSE_VOICE === "1"; // reuse narration.json from a previous run (chunked renders)

// 1. voice (free edge-tts via content-studio's own code)
if (!REUSE) execFileSync(process.env.PYTHON ?? "python3", ["scripts/studio_narrate.py", "--voice", spec.voice ?? "andrew", "--engine", process.env.NARRATION_ENGINE ?? spec.engine ?? "edge", "--out", work], {
  input: JSON.stringify(spec.scenes.map((s) => s.say)),
  env: process.env,
  stdio: ["pipe", "inherit", "inherit"],
});
const narr = NarrationJsonSchema.parse(JSON.parse(readFileSync(path.join(work, "narration.json"), "utf8")));

// 2. timing + captions
const plan = planNarration(narr.lines, FPS);

// 3. one audio file: each line placed at its scene start
const inputs = narr.lines.flatMap((l) => ["-i", l.wav]);
const delays = plan.starts.map((st, i) => `[${i}:a]adelay=${Math.round((st / FPS) * 1000)}:all=1[a${i}]`).join(";");
const mixIn = plan.starts.map((_, i) => `[a${i}]`).join("");
const audioRel = `narration/${spec.name}.wav`;
const voiceWav = path.join(work, "voice-mix.wav");
execFileSync("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", `${delays};${mixIn}amix=inputs=${plan.starts.length}:normalize=0[a]`, "-map", "[a]", "-ar", "48000", voiceWav]);
// StackTale bed (pad + scene pops) from content-studio, on for the kokoro engine or BED=1; BED=0 turns it off. Then loudnorm to -14 LUFS.
const engine = process.env.NARRATION_ENGINE ?? spec.engine ?? "edge";
if ((process.env.BED ?? (engine === "kokoro" ? "1" : "0")) === "1") {
  const bedWav = path.join(work, "bed.wav");
  execFileSync(process.env.PYTHON ?? "python3", ["scripts/studio_bed.py", "--total", String(plan.totalFrames / FPS), "--starts", plan.starts.map((f) => f / FPS).join(","), "--out", bedWav], { env: process.env, stdio: "inherit" });
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", voiceWav, "-i", bedWav, "-filter_complex", "[0:a][1:a]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=7[a]", "-map", "[a]", "-ar", "48000", path.join("public", audioRel)]);
} else execFileSync("ffmpeg", ["-v", "error", "-y", "-i", voiceWav, "-c", "copy", path.join("public", audioRel)]);

// 4. composition
const composition = {
  fps: FPS, width: 1080, height: 1920,
  delivery: { platform: spec.platform ?? "shorts" },
  narration: { audio: audioRel, captions: plan.captions },
  clips: spec.scenes.map((s, i) => ({ id: `s${i}`, block: s.block, from: plan.starts[i], durationInFrames: plan.durations[i], props: s.props })),
};
writeFileSync(path.join(work, "composition.json"), JSON.stringify(composition, null, 2));

// 5. render + post-production
const serveUrl = await bundle({ entryPoint: path.resolve("src/remotion/index.ts") });
const inputProps = { composition, palette: DEFAULT_PALETTE };
const comp = await selectComposition({ serveUrl, id: "VibeFrames", inputProps });
const raw = path.join(work, `${spec.name}.mp4`);
// FRAME_RANGE=a-b renders only that range to <name>.part-a-b.mp4 and stops (for slow machines; join parts with ffmpeg concat).
const range = process.env.FRAME_RANGE?.split("-").map(Number);
const target = range ? path.join(work, `${spec.name}.part-${range[0]}-${range[1]}.mp4`) : raw;
await renderMedia({ composition: comp, serveUrl, codec: "h264", outputLocation: target, inputProps, scale: Number(process.env.SCALE ?? 1), ...(range ? { frameRange: range } : {}) });
if (range) { console.log("part", target); process.exit(0); }
const post = await runPostProduction({ input: raw, outDir: work, platform: composition.delivery.platform });
console.log(post.ok ? `Review draft ${post.finalPath}` : `post-production skipped: ${post.note}`);
