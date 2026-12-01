/**
 * Post-production stage: after Remotion exports an MP4, run the pinned ffmpeg-skill pack
 * to fit the platform frame, normalise loudness and check delivery rules.
 * Pure planner (testable) plus a small runner. The pack is fetched by scripts/skill-packs-sync.mjs.
 */
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { promisify } from "node:util";

export const PLATFORMS = {
  shorts: { preset: "shorts", check: "shorts", maxSeconds: 180 },
  reels: { preset: "reels", check: "reels", maxSeconds: 90 },
  tiktok: { preset: "tiktok", check: "tiktok", maxSeconds: 600 },
} as const;
export type Platform = keyof typeof PLATFORMS;

export interface PostProdOptions {
  input: string;
  outDir: string;
  platform: Platform;
  /** Directory holding the fetched ffmpeg-skill pack (default .skill-packs/ffmpeg-skill). */
  packDir?: string;
  targetLufs?: number;
  truePeakDb?: number;
}

export interface Step {
  id: "export" | "loudness" | "check";
  args: string[]; // run as: python3 ...args
  output?: string;
}

export function scriptsDir(packDir = ".skill-packs/ffmpeg-skill"): string {
  return join(packDir, "scripts");
}

export function planPostProduction(o: PostProdOptions): Step[] {
  const p = PLATFORMS[o.platform];
  const sd = scriptsDir(o.packDir);
  // Name outputs after the input so two projects exporting to one folder never collide.
  const stem = basename(o.input, extname(o.input));
  const fitted = join(o.outDir, `${stem}-fitted-${o.platform}.mp4`);
  const final = join(o.outDir, `${stem}-${o.platform}.mp4`);
  return [
    { id: "export", output: fitted, args: [join(sd, "export.py"), o.input, "--preset", p.preset, "-o", fitted, "--overwrite", "--json-brief"] },
    {
      id: "loudness",
      output: final,
      args: [join(sd, "loudness.py"), fitted, "-I", String(o.targetLufs ?? -14), "--tp", String(o.truePeakDb ?? -1), "-o", final, "--overwrite", "--json-brief"],
    },
    { id: "check", args: [join(sd, "check.py"), final, "--platform", p.check, "--json-brief"] },
  ];
}

export interface StepResult {
  id: Step["id"];
  ok: boolean;
  stdout: string;
  stderr: string;
}
export type Exec = (cmd: string, args: string[]) => Promise<{ stdout: string; stderr: string }>;

const defaultExec: Exec = (cmd, args) => promisify(execFile)(cmd, args, { maxBuffer: 16 * 1024 * 1024, timeout: 30 * 60 * 1000 });

export interface PostProdResult {
  ok: boolean;
  finalPath?: string;
  steps: StepResult[];
  note?: string;
}

/** The pack prints a JSON document with error.message on failure; surface its first line. */
export function packError(stdout?: string): string | undefined {
  try {
    const msg = JSON.parse(stdout ?? "").error?.message;
    return typeof msg === "string" ? msg.split("\n")[0] : undefined;
  } catch {
    return undefined;
  }
}

export async function runPostProduction(o: PostProdOptions, exec: Exec = defaultExec, exists: (p: string) => boolean = existsSync): Promise<PostProdResult> {
  if (!exists(scriptsDir(o.packDir))) {
    return { ok: false, steps: [], note: "ffmpeg-skill pack not found. Run: node scripts/skill-packs-sync.mjs ffmpeg-skill" };
  }
  const steps: StepResult[] = [];
  const plan = planPostProduction(o);
  for (const s of plan) {
    try {
      const { stdout, stderr } = await exec("python3", s.args);
      steps.push({ id: s.id, ok: true, stdout, stderr });
    } catch (e) {
      const err = e as { stdout?: string; stderr?: string; message?: string };
      steps.push({ id: s.id, ok: false, stdout: err.stdout ?? "", stderr: err.stderr ?? err.message ?? "" });
      return { ok: false, steps, note: `step ${s.id} failed: ${packError(err.stdout) ?? err.stderr?.split("\n")[0] ?? err.message ?? "unknown"}` };
    }
  }
  return { ok: true, finalPath: plan[1].output, steps };
}
