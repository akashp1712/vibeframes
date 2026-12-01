#!/usr/bin/env node
// Usage: node scripts/import-footage.mjs recording.mov out/take.json [start-seconds] [end-seconds]
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const [input, target, startArg = "0", endArg] = process.argv.slice(2);
if (!input || !target)
  throw new Error("Usage: import-footage.mjs recording.mov out/take.json [start] [end]");
function probe(path) {
  return JSON.parse(
    execFileSync("ffprobe", ["-v", "error", "-show_format", "-show_streams", "-of", "json", path], {
      encoding: "utf8",
    }),
  );
}
const source = probe(resolve(input));
const track = source.streams.find((s) => s.codec_type === "video" && !s.disposition?.attached_pic);
if (!track) throw new Error("Choose a recording with a video track.");
const duration = Number(track.duration ?? source.format.duration);
const start = Number(startArg),
  end = endArg === undefined ? duration : Number(endArg);
if (![duration, start, end].every(Number.isFinite) || start < 0 || end > duration || end <= start) {
  throw new Error("Choose a nonempty range within the source duration.");
}
const imports = resolve("public/imports");
await mkdir(imports, { recursive: true });
const temporary = await mkdtemp(join(imports, ".ingest-"));
try {
  const media = join(temporary, "cut.mp4");
  execFileSync(
    "ffmpeg",
    [
      "-nostdin",
      "-loglevel",
      "error",
      "-ss",
      String(start),
      "-i",
      resolve(input),
      "-t",
      String(end - start),
      "-map",
      `0:${track.index}`,
      "-map",
      "0:a:0?",
      "-vf",
      "fps=30,pad=ceil(iw/2)*2:ceil(ih/2)*2,setsar=1",
      "-c:v",
      "libx264",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-movflags",
      "+faststart",
      media,
    ],
    { stdio: "inherit" },
  );
  const encoded = probe(media).streams.find((s) => s.codec_type === "video");
  const frames = Number(encoded?.nb_frames);
  if (!Number.isSafeInteger(frames) || frames < 1)
    throw new Error("Selected range contains no complete frames.");
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(media)) hash.update(chunk);
  const file = hash.digest("hex") + ".mp4";
  await rename(media, join(imports, file));
  const composition = {
    fps: 30,
    width: encoded.width,
    height: encoded.height,
    clips: [
      {
        id: "footage-1",
        block: "Footage",
        from: 0,
        durationInFrames: frames,
        props: { asset: file },
      },
    ],
  };
  await mkdir(dirname(resolve(target)), { recursive: true });
  await writeFile(target, JSON.stringify(composition, null, 2) + "\n", { flag: "wx" });
  console.log(`Imported ${frames} frames → ${target}`);
} finally {
  await rm(temporary, { recursive: true, force: true });
}
