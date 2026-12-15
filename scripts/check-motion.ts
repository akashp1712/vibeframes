// Exercise the real decoder and policy on known moving and broken clips in CI.
import { execFileSync, spawnSync } from "node:child_process";
import { strict as assert } from "node:assert";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hashVideo, inspect } from "../src/quality/inspect";
import { decide } from "../src/quality/policy";

async function main() {
  const offset = JSON.parse(await readFile("examples/offset.json", "utf8"));
  for (const [movie, width, height] of [
    ["film.mp4", 1920, 1080],
    ["mobile.mp4", 1280, 720],
  ] as const) {
    const file = join("public", "films", "offset", movie);
    const proof = await inspect({ ...offset, width, height }, file);
    assert.deepEqual(proof.blockers, [], file + " failed technical inspection");
    assert.ok(proof.audio, file + " is missing its score");
    console.log(file, proof.frames, "frames", proof.audio.lufs, "LUFS");
  }
  const dir = await mkdtemp(join(tmpdir(), "vf-smoke-"));
  try {
    const source = {
      width: 320,
      height: 180,
      fps: 30,
      clips: [{ block: "Offset", from: 0, durationInFrames: 90, id: "shot" }],
    };
    const file = join(dir, "proof.mp4");
    for (const filter of ["testsrc2", "color=black", "smptebars"]) {
      const input = filter + (filter.includes("=") ? ":" : "=") + "size=320x180:rate=30:duration=3";
      execFileSync("ffmpeg", ["-loglevel", "error", "-f", "lavfi", "-i", input, "-y", file]);
      const proof = await inspect(source, file);
      assert.equal(proof.frames, 90);
      assert.equal(decide(proof).approved, false);
      if (filter === "testsrc2") {
        assert.deepEqual(proof.blockers, []);
        const spec = join(dir, "source.json");
        await writeFile(spec, JSON.stringify(source));
        const folder = join(dir, "proof-" + proof.fingerprint.slice(0, 12));
        const form = join(folder, "review.json");
        function evaluate(expected: number, ...args: string[]) {
          const run = spawnSync(
            process.execPath,
            ["--import", "tsx", "scripts/evaluate.ts", spec, file, ...args],
            { encoding: "utf8", timeout: 30000 },
          );
          assert.equal(run.status, expected, run.stderr + run.stdout);
        }
        evaluate(2);
        const fixture = JSON.parse(await readFile(form, "utf8"));
        fixture.reviewer = "Synthetic testsrc2 fixture";
        fixture.watchedWithSound = true;
        for (const key of Object.keys(fixture.scores)) fixture.scores[key] = 99;
        fixture.shots[0].note = "FFmpeg test pattern for CLI assertions only.";
        fixture.shots[0].score = 97.99;
        await writeFile(form, JSON.stringify(fixture));
        evaluate(1, form);
        assert.equal((await readdir(folder)).includes("master.mp4"), false);
        fixture.shots[0].score = 98;
        await writeFile(form, JSON.stringify(fixture));
        evaluate(0, form);
        assert.equal(await hashVideo(join(folder, "master.mp4")), proof.sha256);
        console.log("CLI held unscored and 97.99, verified approved fixture bytes at 98.");
        const bad = await inspect(
          {
            ...source,
            width: 640,
            fps: 24,
            narration: { audio: "missing.mp3", captions: [] },
            clips: [{ ...source.clips[0], durationInFrames: 91 }],
          },
          file,
        );
        assert.equal(bad.blockers.length, 4);
      } else {
        if (filter === "smptebars") {
          const short = await inspect(
            {
              ...source,
              clips: [0, 30, 60].map((from) => ({
                ...source.clips[0],
                from,
                id: "f" + from,
                durationInFrames: 30,
              })),
            },
            file,
          );
          assert.equal(short.blockers.length, 3);
        }
        assert.match(proof.blockers.join(" "), filter === "smptebars" ? /frozen/ : /blank/);
      }
      console.log(filter, proof.frames, proof.blockers);
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
