# Skill packs: making VibeFrames the viral content engine

Direction (from Akash): add the Claude video skills he shared into VibeFrames and grow VibeFrames itself into the engine for short-form content.
OpenMontage is a reference for structure only (pipeline manifests, style playbooks, approval gates). Its code is AGPL-3.0 and none of it is copied here.

## Slice 1 (this PR)
- `skill-packs/packs.json`: registry of packs, each pinned to a full commit, with licence, role and entry file.
- `src/harness/skills/packs.ts`: zod schema, loader, licence allow list (MIT, Apache-2.0, BSD, ISC; anything else throws), `renderPackIndex()`.
- `scripts/skill-packs-sync.mjs`: `node scripts/skill-packs-sync.mjs [id...]` fetches packs into `.skill-packs/` (gitignored) at the pinned commit and checks a LICENSE and the entry file exist.
- Packs are referenced, not vendored. Update a pack by changing its commit in `packs.json`.

| pack | licence | role |
|---|---|---|
| kajisho5/ffmpeg-skill | MIT | post-production after Remotion renders |
| iart-ai/motion-skills (index) | MIT | list of 19 packs |
| iart-ai/kinetic-typography-skills | MIT | kinetic text scene craft |
| iart-ai/tiktok-video-skills | MIT | short-form hooks, pacing |
| iart-ai/explainer-video-skills | MIT | explainer structure |

Not adopted: AgriciDaniel/claude-shorts (MIT, idea source only), zhuyansen/awesome-claude-video-skills (no declared licence, links only).

## Verified vs inferred
- Verified: licences read from GitHub on 2026-11-30; `sync` fetched all five pins and found LICENSE + entry; `pnpm typecheck` clean; `pnpm test` 9 pass.
- Inferred: which packs are worth adopting beyond ffmpeg-skill. kinetic/tiktok/explainer packs were NOT read in depth; their content may overlap with our blocks.
- Not done: nothing consumes the registry yet. The Director prompt and tools are unchanged.

## Next slices
1. Post-production step: after export, run ffmpeg-skill (reframe, loudness, platform checks) as an explicit pipeline stage.
2. Format manifests (stat reel, repo of the day, job drop) as typed JSON the Director can pick, inspired by OpenMontage's pipeline manifests.
3. Channel style playbooks (palette, fonts, pacing), inspired by OpenMontage's style playbooks.
4. Approval gate before any publish, plus a per-post reach log.

## Slice 2: post-production stage
`src/harness/postprod/index.ts`: `planPostProduction` / `runPostProduction` run the pinned ffmpeg-skill after a Remotion export:
`export.py --preset shorts|reels|tiktok` (fit 1080x1920, bt709, aac) -> `loudness.py -I -14 --tp -1` -> `check.py --platform ...`.
Needs `node scripts/skill-packs-sync.mjs ffmpeg-skill`, FFmpeg >= 6.1 and Python >= 3.10 on PATH. If the pack is missing or FFmpeg is too old, the runner returns the pack's own error instead of throwing.
Verified on a real 12 s vertical render: all 12 platform checks ran, 11 PASS, 1 WARN (no subtitle track), -14.0 LUFS.

## Slice 3: Director wiring
- `set-delivery` Director tool: picks shorts/reels/tiktok, switches the frame to 1080x1920 (`composition.delivery`, optional, old compositions still parse).
- `viral-shorts` Director skill: hook <= 8 words, 15-45 s, short text for the narrow frame, one idea per scene.
- `/api/render` runs the post-production stage when `delivery` is set; if the pack or FFmpeg >= 6.1 is missing it returns the raw export with `postProduction: "skipped"` and the reason.
- `.skill-packs/` is ignored by eslint.
Not verified: the Director actually calling `set-delivery` from a live chat (needs a model key); the render route end to end inside Next. Verified: typecheck, lint, 18 tests; postprod ran for real in slice 2.

## Slice 4: end-to-end sample
`examples/queue-llm-jobs.short.json` (4 scenes, vertical, delivery shorts) and `scripts/render-composition.mjs`:
`tsx scripts/render-composition.mjs examples/queue-llm-jobs.short.json out/` renders with Remotion, then post-produces with ffmpeg-skill.
Ran on a 1-core sandbox at scale 0.5 in chunks, then post-production for real (11/12 checks PASS, loudness -14 LUFS). The script itself (one-shot render) was not run end to end there; Remotion crashed once on a full-length single render on that machine, so run it on your Mac.
Sample audio was a placeholder sine bed, so the loudness result only proves the pipeline. Visual finding: text and diagram blocks clip at 1080x1920 (see slice 2 notes).

## Slice 5: vertical layouts
- KineticTitle: one word per line, larger, inside 92% width on vertical frames (was clipping at the edge).
- FlowDiagram: nodes stack top to bottom with vertical connectors and pulse on vertical frames (was clipped).
- CodeReveal: card width capped to the frame (was cut off on the left).
- `scripts/vertical-stills.mjs`: one still per block at 1080x1920 for a visual check (~15 s for all 14).
Checked by eye (all 14 stills at frame 62 of 90): the three above now fit. Rough but uncut: SplitCompare (panels sit off-centre with a hard divider line), DeviceMockup (small), BarChart (small). Those are left for a design pass.

## Slice 6: narration and captions (free voices via content-studio)
Adapter, not a port. `scripts/studio_narrate.py` imports content-studio's own `reelkit.tts.synth` (default provider edge-tts) unchanged, via `STUDIO_DIR`, and refuses any paid provider.
- `src/harness/narration/captions.ts`: `planNarration` turns word timings into scene lengths (speech + 0.5 s, min 2 s) and 3-word caption chunks in frames. 3 tests.
- `composition.narration` (optional): audio file under `public/` plus captions. `src/remotion/Captions.tsx` draws them in the lower third; `VibeVideo` plays the audio.
- `scripts/make-narrated-short.mjs`: script.json -> voice -> timing -> Remotion -> ffmpeg-skill. Example: `examples/queue-llm-jobs.script.json`.
  `STUDIO_DIR=~/content-studio PYTHON=<content-studio venv python> tsx scripts/make-narrated-short.mjs examples/queue-llm-jobs.script.json out/`
  Slow machine: `FRAME_RANGE=0-89` (then `REUSE_VOICE=1` for later ranges) renders parts; join with ffmpeg concat.
Verified: real edge-tts voice, 3 scenes, 9.5 s, rendered with the fixed vertical layouts (half scale, in 3 chunks), post-production 11/12 PASS, 1 WARN (no subtitle track; captions are burned in), -14.3 LUFS. Looked at 3 frames.
Not verified / caveats: Kokoro (StackTale's brand voice) is not wired, only edge voices. content-studio's own docs say edge-tts is "testing only: terms do not clearly allow commercial use", so do not use it for monetised channels without his call. Captions sit close to the last title word / bottom flow node on some frames (overlap seen in the sample). No background music. Audio is mono TTS upmixed.

### Slice 6b: Kokoro (StackTale voice), bed, caption position
- `NARRATION_ENGINE=kokoro` (or `"engine": "kokoro"` in the script) runs content-studio's `vendor/stacktale/kokoro_say.py` unchanged; voice settings are read from `brand/stacktale/brand.yaml` (bm_fable:70 + bm_george:30, 0.96, en-gb). Needs `STUDIO_KOKORO_DIR` (kokoro-v1.0.onnx + voices-v1.0.bin from the kokoro-onnx releases) and a python with `kokoro-onnx faster-whisper soundfile numpy pyyaml` as `PYTHON`.
- `scripts/studio_bed.py` calls content-studio's `studiokit.stacktale_audio.bed` (quiet A-minor pad + soft scene pops). On by default with Kokoro, `BED=1/0` overrides. Mix is loudnormed to -14 LUFS.
- Captions on vertical sit 10% from the bottom (was 24%) so they clear the title and flow nodes.
- Licences (checked at source, 1 Dec 2026): kokoro-onnx repo MIT (GitHub API); Kokoro-82M weights Apache-2.0 (Hugging Face model card). Both allow commercial use. edge-tts remains "testing only".
- Verified: full 3-scene sample with Kokoro + bed, half-scale chunked render, post-production 11/12 PASS (WARN: no subtitle track), -14.0 LUFS.
