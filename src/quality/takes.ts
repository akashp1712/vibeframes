import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { loadBrandKit } from "../harness/brand/store";
import { getComposition } from "../harness/composition/store";
import { PALETTES, DEFAULT_PALETTE } from "../remotion/palettes";
import { isValidProjectId } from "../lib/project-id";
import { decide, type Proof } from "./policy";
import { fingerprint, hashVideo } from "./inspect";

export function takeDir(id: string) {
  if (!/^[a-f0-9]{32}$/.test(id)) throw new Error("Invalid take.");
  return resolve(process.env.VIBEFRAMES_DATA_DIR?.trim() || ".data/compositions", "takes", id);
}
export async function createTake() {
  const id = randomUUID().replaceAll("-", "");
  const dir = takeDir(id);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  return { id, dir };
}
export function contextFor(projectId: string, paletteId: string) {
  return {
    palette: PALETTES.find((p) => p.id === paletteId) ?? DEFAULT_PALETTE,
    brand: loadBrandKit(projectId),
  };
}
export type Take = { projectId: string; paletteId: string; proof: Proof };
export async function storeTake(id: string, take: Take) {
  await writeFile(join(takeDir(id), "take.json"), JSON.stringify(take), { flag: "wx" });
}
export async function checkTake(id: string, review: unknown) {
  const dir = takeDir(id);
  const { projectId, paletteId, proof }: Take = JSON.parse(
    await readFile(join(dir, "take.json"), "utf8"),
  );
  if (!isValidProjectId(projectId)) throw new Error("Invalid project.");
  const verdict = decide(proof, review);
  const file = join(dir, "draft.mp4");
  if (!verdict.approved) return { verdict, file };
  const current = fingerprint(
    getComposition(projectId),
    await hashVideo(file),
    contextFor(projectId, paletteId),
  );
  if (current !== proof.fingerprint)
    throw new Error("The project or movie changed. Render a new take.");
  await writeFile(
    join(dir, "review-" + randomUUID() + ".json"),
    JSON.stringify({ review, verdict, proof }, null, 2),
  );
  return { verdict, file };
}
