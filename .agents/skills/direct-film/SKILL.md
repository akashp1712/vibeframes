---
name: direct-film
description: Direct, revise, screen and render a VibeFrames short from a chat brief, brand notes or image references.
---

Work from the repo root with Node 22.18+ and installed dependencies. Use the signed-in coding agent as director. Read AGENTS.md and the compose playbook in src/harness/director/skills/.

1. Inspect the actual supplied images with your image input. Identify one framing rule, one palette decision and one motion cue grounded in the reference. If images are inaccessible, say which one. Use the user's assets and claims. For current information use your host's search, record URLs in the response and omit unsupported claims.
2. Pick a subject the viewer can see change, an opening question and a visible payoff. Run `node scripts/vibe.mjs blocks`. The optical-study family suits interference, print registration and repeating patterns. For product films, combine a real supplied metric or product detail with the appropriate existing blocks.
3. Author a named composition JSON in out/. Use examples/registration.json for an art-directed cut with a score. Give shots stable IDs and contiguous frame ranges. Only reuse the sample audio for a compatible 16-second cut. For a revision, open the previous JSON, copy to a new take, and change the requested shot in place.
4. Run `node scripts/vibe.mjs validate <cut.json>`. Run `node scripts/vibe.mjs studio <cut.json>` to open that take in the regular local studio (start the Next dev server if necessary). Each take gets its own URL.
5. Render with `node scripts/render-composition.mjs <cut.json> out/`. An optional CHROME_PATH selects a locally installed Chrome. For platform post-production, follow AGENTS.md. Inspect a frame from each shot in the actual MP4, then check duration, dimensions and audio with ffprobe. Return the playable render and the editable take.
