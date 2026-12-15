import { expect, it, vi } from "vitest";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { POST as director } from "../app/api/director/route";
import { POST as save } from "../app/api/studio/route";
import { getComposition } from "./composition/store";
import { exampleInfo, studies } from "./studio";

const host = "127.0.0.1:3188";
const request = (body: unknown, origin = "http://" + host) =>
  new Request("http://" + host + "/api/studio", {
    method: "POST",
    headers: { origin, host, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
it("refuses cross-origin model use and invalid settings", async () => {
  expect((await director(request({}, "https://example.com"))).status).toBe(403);
  expect((await director(request({}))).status).toBe(400);
});
it("saves a valid editable timeline and kit while dropping model settings", async () => {
  const dir = await mkdtemp(join(tmpdir(), "vf-autosave-"));
  vi.stubEnv("VIBEFRAMES_DATA_DIR", dir);
  try {
    const projectId = "editapproval";
    const input = {
      projectId,
      cut: studies.Offset,
      kit: { studio: { ...exampleInfo, key: "private-key" }, direction: "", references: [] },
      settings: { key: "private-key" },
    };
    expect((await save(request(input))).status).toBe(200);
    const saved = await readFile(join(dir, "brand", projectId + ".json"), "utf8");
    expect(saved).not.toContain("private-key");
    expect(JSON.parse(saved).studio).toEqual(exampleInfo);
    expect((await save(request({ ...input, projectId: "../outside" }))).status).toBe(400);
    expect(
      (
        await save(
          request({
            ...input,
            cut: { ...input.cut, narration: { audio: "../path.mp3", captions: [] } },
          }),
        )
      ).status,
    ).toBe(422);
    expect(getComposition(projectId)).toEqual(studies.Offset);
  } finally {
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  }
});
