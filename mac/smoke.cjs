/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
// Run against the packaged runtime using a disposable project.
async function check(port, token) {
  const origin = "http://127.0.0.1:" + port;
  const projectId = randomBytes(6).toString("hex");
  const headers = { origin, "x-vf-window": token, "Content-Type": "application/json" };
  const post = (path, body) =>
    fetch(origin + path, { headers, method: "POST", body: JSON.stringify(body) });
  const page = "/studio/" + projectId;
  assert.equal((await fetch(origin + page)).status, 403);
  assert.equal((await fetch(origin + page, { headers })).status, 200);
  for (const asset of ["/", "/films/offset/poster.webp", "/fonts/geist-latin.woff2"]) {
    assert.equal((await fetch(origin + asset, { headers })).status, 200);
  }
  const cut = {
    fps: 30,
    width: 640,
    height: 360,
    clips: [
      {
        id: "studio",
        from: 0,
        durationInFrames: 36,
        block: "Offset",
        props: { heading: "Studio", phase: "fan" },
      },
    ],
  };
  assert.equal(
    (await post("/api/studio", { projectId, cut, kit: { direction: "", references: [] } })).status,
    200,
  );
  const result = await post("/api/render", { projectId, paletteId: "ember" });
  const take = await result.json();
  assert.equal(result.status, 200, JSON.stringify(take));
  assert.equal(take.proof.frames, 36);
  assert.deepEqual(take.proof.blockers, []);
  assert.equal((await post("/api/render/" + take.id, {})).status, 422);
  console.log("VibeFrames runtime passed. Decoded 36 frames. Unreviewed master blocked.");
}
module.exports = { check };
if (require.main === module) {
  const { mkdtempSync, rmSync } = require("node:fs");
  const { join } = require("node:path");
  const { tmpdir } = require("node:os");
  const home = mkdtempSync(join(tmpdir(), "vf-check-"));
  const token = randomBytes(32).toString("hex");
  const { serve } = require("./runtime.cjs");
  (async () => {
    const server = await serve({ token, port: 0, home });
    try {
      await check(server.port, token);
    } finally {
      await server.close();
      rmSync(home, { recursive: true, force: true });
    }
  })().then(
    () => process.exit(0),
    (e) => {
      console.error(e);
      process.exit(1);
    },
  );
}
