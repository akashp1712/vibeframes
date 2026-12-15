#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CompositionSchema } from "../src/harness/composition/schema.ts";
import { BrandKitSchema, emptyKit } from "../src/harness/brand/schema.ts";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const [provider, input, ...extra] = process.argv.slice(2);
const usage = "Usage: pnpm direct <claude|codex> [composition-or-director-file.json]";
if (provider === "--help") {
  console.log(usage);
  process.exit(0);
}
if (!["claude", "codex"].includes(provider) || extra.length) {
  console.error(usage);
  process.exit(2);
}
try {
  const executable = spawnSync(provider, ["--version"], { encoding: "utf8" });
  if (executable.error || executable.status !== 0)
    throw new Error(
      `Install the official ${provider} CLI and confirm ${provider} --version works in this terminal.`,
    );
  const source = JSON.parse(
    readFileSync(input ? resolve(input) : join(root, "examples/shutter.json"), "utf8"),
  );
  const handoff = source.format === "vibeframes/director-v1";
  if (source.format && !handoff)
    throw new Error("This director file needs a different VibeFrames version.");
  const cut = CompositionSchema.parse(handoff ? source.composition : source);
  const kit = BrandKitSchema.parse(handoff ? source.brand : emptyKit);
  const note = handoff && typeof source.note === "string" ? source.note : "";
  const assets = cut.clips
    .filter((c) => c.block === "Footage")
    .map((c) => {
      if (!/^[a-f0-9]{64}\.mp4$/.test(c.props.asset))
        throw new Error("Invalid footage filename in the cut.");
      return join("imports", c.props.asset);
    });
  if (cut.narration) assets.push(cut.narration.audio);
  for (const asset of assets) {
    if (asset.split(/[\\/]/).includes("..") || !existsSync(join(root, "public", asset)))
      throw new Error(
        `Restore the referenced media in public/ before directing this cut: ${asset}`,
      );
  }
  const out = join(root, "out");
  mkdirSync(out, { recursive: true });
  const take = mkdtempSync(join(out, "take-"));
  writeFileSync(join(take, "cut.json"), JSON.stringify(cut, null, 2));
  writeFileSync(join(take, "brand.json"), JSON.stringify(kit));
  const references = kit.references.map((ref, index) => {
    const name = `reference-${index + 1}.jpg`;
    writeFileSync(join(take, name), Buffer.from(ref.data.split(",")[1], "base64"));
    return { file: name, originalName: ref.filename };
  });
  writeFileSync(
    join(take, "brief.json"),
    JSON.stringify({ note, direction: kit.direction, references }, null, 2),
  );
  const path = relative(root, take);
  const prompt = `Use the repository's direct-film skill. Your private working take is ${path}/cut.json. Read ${path}/brief.json and inspect its local image references. If the brief has an edit note, apply it to the working take. Otherwise ask what the director wants to change. Validate the result with node scripts/vibe.mjs validate, then run node scripts/vibe.mjs studio ${path}/cut.json ${path}/brand.json to create a preview project with its brand kit. On request render the MP4 into the take directory. Preserve the source project. Read docs/motion-review.md. After rendering, run pnpm evaluate on the working cut and draft. Fix blockers, preserve successful shots and repeat. Leave creative grading to a playback reviewer.`;
  console.log(`Take ready in ${path}. Opening ${provider} in the repository.\n`);
  const child = spawnSync(provider, [prompt], { cwd: root, stdio: "inherit" });
  if (child.error) throw child.error;
  process.exitCode = child.status ?? 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
