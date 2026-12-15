import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { basename, dirname, extname, join, resolve } from "node:path";
import { constants } from "node:fs";
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { hashVideo, inspect } from "../src/quality/inspect";
import { decide, FLOOR, reviewForm, RUBRIC } from "../src/quality/policy";

const json = (data: unknown) => JSON.stringify(data, null, 2) + "\n";

async function main() {
  const [spec, media, review, ...extra] = process.argv.slice(2);
  if (!spec || !media || extra.length)
    throw new Error("Usage: pnpm evaluate <project.json> <draft.mp4> [review.json]");
  const source = JSON.parse(await readFile(resolve(spec), "utf8"));
  const file = resolve(media);
  const proof = await inspect(source, file);
  const prefix = basename(file, extname(file)) + "-" + proof.fingerprint.slice(0, 12);
  const folder = join(dirname(file), prefix);
  await mkdir(folder, { recursive: true });
  const input = review ? JSON.parse(await readFile(resolve(review), "utf8")) : undefined;
  const verdict = decide(proof, input);
  const sampleFrames = proof.shots.map(({ from, durationInFrames: d }) => [
    ...new Set([from, from + Math.floor(d * 0.28), from + Math.floor(d * 0.65), from + d - 1]),
  ]);
  const frames = sampleFrames.flat().filter((n) => n < proof.frames);
  const report = join(folder, "report.json");
  await writeFile(
    report,
    json({ floor: FLOOR, proof, verdict, rubric: RUBRIC, sampleFrames, review: input }),
  );
  const form = join(folder, "review.json");
  if (!review) {
    await writeFile(form, json(reviewForm(proof)), { flag: "wx" }).catch((err) => {
      if (err.code !== "EEXIST") throw err;
    });
  }
  if (frames.length) {
    // One decode per sheet, capped at eight shots so a long edit stays readable.
    for (let start = 0; start < frames.length; start += 32) {
      const selected = frames.slice(start, start + 32);
      const filter =
        "select='" +
        selected.map((n) => "eq(n," + n + ")").join("+") +
        "',scale=432:288:force_original_aspect_ratio=decrease,pad=432:288:(ow-iw)/2:(oh-ih)/2:color=0x191919,tile=4x" +
        Math.ceil(selected.length / 4) +
        ":padding=3:color=0x191919";
      await promisify(execFile)("ffmpeg", [
        "-v",
        "error",
        "-nostdin",
        "-y",
        "-i",
        file,
        "-vf",
        filter,
        "-frames:v",
        "1",
        "-q:v",
        "2",
        join(folder, "frames-" + (1 + start / 32) + ".jpg"),
      ]);
    }
  }
  console.log(report);
  if (!verdict.approved) {
    console.log(
      "HELD",
      verdict.score === null ? "Unscored" : verdict.score + "/100",
      ...verdict.blockers,
    );
    if (!review)
      console.log(
        "Watch the draft with sound. Complete",
        form,
        "and rerun with that file as the third argument.",
      );
    process.exitCode = proof.blockers.length || review ? 1 : 2;
    return;
  }
  const dest = join(folder, "master" + extname(file));
  await copyFile(file, dest, constants.COPYFILE_EXCL);
  if ((await hashVideo(dest)) !== proof.sha256) {
    await rm(dest);
    throw new Error("Draft changed before release.");
  }
  console.log("APPROVED", verdict.score + "/100", dest);
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
