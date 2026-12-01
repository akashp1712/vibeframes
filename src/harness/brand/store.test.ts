import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BrandKitSchema, directedMessage, emptyKit } from "./schema";
import { loadBrandKit, persistBrandKit } from "./store";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "vf-brand-"));
  vi.stubEnv("VIBEFRAMES_DATA_DIR", dir);
});
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(dir, { recursive: true, force: true });
});

it("keeps direction and image parts scoped to one project across turns", () => {
  const ref = { filename: "ink.jpg", data: "data:image/jpeg;base64,/9j/AAAA" };
  const kit = { direction: "Use charcoal ink", references: [ref] };
  persistBrandKit("studio01", kit);
  expect(loadBrandKit("studio02")).toEqual(emptyKit);
  expect(directedMessage("Revise the hook", loadBrandKit("studio01"))).toEqual({
    content: "Project art direction:\nUse charcoal ink\n\nCurrent direction:\nRevise the hook",
    files: [{ ...ref, mediaType: "image/jpeg" }],
  });
  persistBrandKit("studio01", emptyKit);
  expect(loadBrandKit("studio01")).toEqual(emptyKit);
});
it("rejects arbitrary URLs and traversal", () => {
  expect(
    BrandKitSchema.safeParse({
      direction: "",
      references: [{ filename: "x", data: "https://invalid.example" }],
    }).success,
  ).toBe(false);
  expect(() => persistBrandKit("../other", emptyKit)).toThrow();
});
