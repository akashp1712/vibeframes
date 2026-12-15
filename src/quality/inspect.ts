import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { resolve } from "node:path";
import { DIMENSIONS, FilmSchema, timeline } from "../features/films/schema";
import { CompositionSchema } from "../harness/composition/schema";
import { PLATFORMS } from "../harness/postprod";
import { preflight, timelineIssues, type Target, type Proof } from "./policy";

const exec = promisify(execFile);
export function targetFor(source: unknown): Target {
  const film = FilmSchema.safeParse(source);
  if (film.success) {
    if (!film.data.reviewed) throw new Error("Review workflow source and copy first.");
    const shots = timeline(film.data.story).map(({ id, from, duration }) => ({
      id,
      from,
      durationInFrames: duration,
    }));
    const issues = timelineIssues(shots);
    if (issues.length) throw new Error(issues.join(" "));
    return { ...DIMENSIONS[film.data.frame], fps: 30, shots, requiresAudio: false };
  }
  const c = CompositionSchema.parse(source);
  const issues = preflight(c);
  if (
    c.delivery &&
    c.clips.reduce((n, s) => n + s.durationInFrames, 0) >
      c.fps * PLATFORMS[c.delivery.platform].maxSeconds
  )
    issues.push("The cut exceeds the platform duration limit.");
  if (issues.length) throw new Error(issues.join(" "));
  return {
    width: c.width,
    height: c.height,
    fps: c.fps,
    shots: c.clips.map(({ id, from, durationInFrames }) => ({ id, from, durationInFrames })),
    requiresAudio: !!c.narration || c.clips.some((s) => s.block === "Footage" && !s.props.muted),
  };
}

export async function hashVideo(file: string) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}
export function fingerprint(source: unknown, sha256: string, context?: unknown) {
  return createHash("sha256")
    .update(JSON.stringify(["vf-review-v1", source, sha256, context]))
    .digest("hex");
}

// Decode each frame at a low spatial resolution. Compare with a fixed anchor to
// distinguish a slow move from a freeze. Never store an entire movie in memory.
async function scan(file: string, target: Target, blockers: string[]) {
  const decoder = spawn(
    "ffmpeg",
    [
      "-v",
      "error",
      "-xerror",
      "-nostdin",
      "-i",
      file,
      "-map",
      "0:v:0",
      "-vf",
      "scale=96:54:flags=area,format=gray",
      "-vsync",
      "0",
      "-f",
      "rawvideo",
      "-",
    ],
    { timeout: 300000 },
  );
  const done = new Promise<number | null>((resolve, reject) => {
    decoder.on("error", reject);
    decoder.on("close", resolve);
  });
  let stderr = "";
  decoder.stderr.on("data", (b) => {
    stderr = (stderr + b).slice(-1000);
  });
  let remaining: Buffer = Buffer.alloc(0),
    frame = 0,
    shot = 0,
    blank = 0,
    still = 0;
  let anchor: Buffer | undefined;
  const size = 96 * 54;
  const read = async () => {
    for await (const chunk of decoder.stdout) {
      const bytes = Buffer.concat([remaining, chunk]);
      let i = 0;
      for (; i + size <= bytes.length; i += size, frame++) {
        const image = bytes.subarray(i, i + size);
        if (target.shots[shot + 1]?.from === frame) {
          shot++;
          anchor = undefined;
          still = 0;
        }
        const label = target.shots[shot].id;
        let low = 255,
          high = 0,
          change = 0;
        for (let j = 0; j < size; j++) {
          const pixel = image[j];
          if (pixel < low) low = pixel;
          if (pixel > high) high = pixel;
          if (anchor) change += Math.abs(pixel - anchor[j]);
        }
        blank = high - low < 6 ? blank + 1 : 0;
        if (blank === Math.ceil(target.fps * 0.2))
          blockers.push(label + " has blank frames from " + (frame - blank + 1) + ".");
        if (!anchor || change / size > 0.45) {
          anchor = image;
          still = 1;
        } else still++;
        const current = target.shots[shot];
        const wholeShot =
          frame === current.from + current.durationInFrames - 1 &&
          still === current.durationInFrames &&
          still >= Math.ceil(target.fps * 0.5) &&
          still <= Math.ceil(2 * target.fps);
        if (wholeShot || still === Math.ceil(2 * target.fps) + 1)
          blockers.push(label + " appears frozen from frame " + (frame - still + 1) + ".");
      }
      remaining = bytes.subarray(i);
    }
  };
  const [status] = await Promise.all([done, read()]);
  if (status !== 0 || remaining.length) throw new Error("Video could not be decoded. " + stderr);
  return frame;
}
async function measureAudio(file: string) {
  const { stderr } = await exec(
    "ffmpeg",
    [
      "-nostdin",
      "-hide_banner",
      "-nostats",
      "-i",
      file,
      "-map",
      "0:a:0",
      "-af",
      "ebur128=peak=true:framelog=verbose",
      "-f",
      "null",
      "-",
    ],
    { timeout: 180000 },
  );
  const summary = stderr.split("Summary:").at(-1) ?? "";
  const lufs = Number(/I:\s+([-\d.]+) LUFS/.exec(summary)?.[1]);
  const peak = Number(/Peak:\s+([-\d.]+) dBFS/.exec(summary)?.[1]);
  return { lufs: Number.isFinite(lufs) ? lufs : null, peak: Number.isFinite(peak) ? peak : null };
}
export async function inspect(source: unknown, path: string, context?: unknown): Promise<Proof> {
  const target = targetFor(source);
  const file = resolve(path);
  const { stdout } = await exec("ffprobe", ["-v", "error", "-show_streams", "-of", "json", file], {
    timeout: 30000,
  });
  const streams: {
    codec_type: string;
    width: number;
    height: number;
    avg_frame_rate: string;
    duration?: string;
  }[] = JSON.parse(stdout).streams;
  const video = streams.find((s) => s.codec_type === "video");
  if (!video) throw new Error("No video track.");
  const { width, height } = video;
  const [num, den] = video.avg_frame_rate.split("/").map(Number);
  const fps = num / den;
  const blockers: string[] = [];
  const expected = target.shots.reduce((n, s) => n + s.durationInFrames, 0);
  if (width !== target.width || height !== target.height)
    blockers.push("Render at " + target.width + " × " + target.height + ".");
  if (!Number.isFinite(fps) || Math.abs(fps - target.fps) > 0.001)
    blockers.push("Use " + target.fps + " fps.");
  const audioStream = streams.find((s) => s.codec_type === "audio");
  const sha256 = await hashVideo(file);
  const frames = await scan(file, target, blockers);
  if (frames !== expected)
    blockers.push("Decoded " + frames + " frames, expected " + expected + ".");
  const audio = audioStream ? await measureAudio(file) : null;
  if (!audio && target.requiresAudio) blockers.push("The expected soundtrack is missing.");
  if (audio) {
    if (audio.lufs === null || audio.lufs < -30 || audio.lufs > -9)
      blockers.push("Check for silence or extreme loudness in the mix.");
    if (audio.peak === null || audio.peak > -1)
      blockers.push("Leave at least 1 dB of true peak headroom.");
    if (
      audioStream?.duration &&
      Math.abs(Number(audioStream.duration) - expected / target.fps) > 0.15
    )
      blockers.push("Align the audio and picture duration.");
  }
  if ((await hashVideo(file)) !== sha256)
    throw new Error("Render changed during inspection. Screen it again.");
  return {
    sha256,
    fingerprint: fingerprint(source, sha256, context),
    frames,
    width,
    height,
    fps,
    shots: target.shots,
    audio,
    blockers,
  };
}
