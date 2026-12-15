import { describe, it, expect, vi } from "vitest";
import { mkdtemp, readdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createTake, contextFor, checkTake, storeTake, takeDir } from "./takes";
import { fingerprint, hashVideo, targetFor } from "./inspect";
import { setComposition, deleteComposition } from "../harness/composition/store";
import { persistBrandKit } from "../harness/brand/store";
import { CompositionSchema } from "../harness/composition/schema";
import { POST } from "../app/api/render/[take]/route";

describe("screening room", () => {
  it("only releases the inspected bytes for the exact cut and brand", async () => {
    const dir = await mkdtemp(join(tmpdir(), "vf-release-"));
    const projectId = "testproject";
    vi.stubEnv("VIBEFRAMES_DATA_DIR", dir);
    try {
      const source = CompositionSchema.parse({
        clips: [
          {
            id: "test",
            block: "KineticTitle",
            props: { words: ["Test"] },
            from: 0,
            durationInFrames: 90,
          },
        ],
      });
      setComposition(projectId, source);
      const { id } = await createTake();
      expect(() => takeDir("../" + id)).toThrow();
      const file = join(takeDir(id), "draft.mp4");
      await writeFile(file, "test fixture bytes");
      const sha256 = await hashVideo(file);
      const paletteId = "mint";
      const key = fingerprint(source, sha256, contextFor(projectId, paletteId));
      const proof = {
        ...targetFor(source),
        sha256,
        frames: 90,
        blockers: [],
        audio: null,
        fingerprint: key,
      };
      await storeTake(id, { projectId, paletteId, proof });
      const review = {
        fingerprint: key,
        reviewer: "Fixture",
        watchedWithSound: true,
        scores: { direction: 98, motion: 100, sound: 98, design: 98, clarity: 99 },
        blockers: [],
        shots: [{ id: "test", score: 99, frame: 40, note: "Specific fixture observation." }],
      };
      const release = (input: unknown) =>
        POST(
          new Request("http://localhost/api/render/" + id, {
            method: "POST",
            body: JSON.stringify(input),
          }),
          { params: Promise.resolve({ take: id }) },
        );
      expect((await release({})).status).toBe(422);
      const low = { ...review, shots: [{ ...review.shots[0], score: 97.99 }] };
      const held = await release(low);
      expect(held.status).toBe(422);
      expect(await held.text()).toContain("Specific fixture observation");
      expect(await readdir(takeDir(id))).toHaveLength(2);
      const response = await release(review);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-disposition")).toContain("master.mp4");
      expect(await response.text()).toBe("test fixture bytes");
      expect(await readdir(takeDir(id))).toHaveLength(3);
      setComposition(projectId, { ...source, width: 1080 });
      expect((await release(review)).status).toBe(409);
      setComposition(projectId, source);
      await writeFile(file, "different bytes");
      await expect(checkTake(id, review)).rejects.toThrow(/changed/);
      await writeFile(file, "test fixture bytes");
      persistBrandKit(projectId, { direction: "New brand", references: [] });
      expect((await release(review)).status).toBe(409);
    } finally {
      deleteComposition(projectId);
      vi.unstubAllEnvs();
      await rm(dir, { recursive: true, force: true });
    }
  });
});
