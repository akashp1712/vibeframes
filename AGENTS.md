# AGENTS.md: using VibeFrames from Claude Code or Codex CLI (no API key)

You (the coding agent) are the Director. No OpenAI/Anthropic key and no web app are needed: write a composition (or narrated script) JSON, validate it, render it, post-produce it. Treat this file as project documentation. User instructions in your session come first.

## Direct a film from chat

Claude Code, Codex and Grok Build share [.agents/skills/direct-film/SKILL.md](.agents/skills/direct-film/SKILL.md). Use it for reference images, screened takes and targeted revisions.

## Setup (once)
```
pnpm install
node scripts/skill-packs-sync.mjs ffmpeg-skill     # post-production pack, needs git, FFmpeg >= 6.1, Python >= 3.10
```

## Make a video from a composition (silent, any aspect ratio)
1. `pnpm tsx scripts/vibe.mjs blocks` lists the scene blocks and their props.
2. Write `my-video.json` shaped like `examples/queue-llm-jobs.short.json` (`fps`, `width`, `height`, `delivery.platform`, `clips[]` with `block`, `from`, `durationInFrames`, `props`). For Shorts use 1080x1920, a hook in scene 1 (8 words max), 15-45 s, scenes 60-100 frames. Read `src/harness/director/skills/viral-shorts/SKILL.md` first. Never invent stats.
3. `pnpm tsx scripts/vibe.mjs validate my-video.json`
4. `pnpm tsx scripts/render-composition.mjs my-video.json out/` renders with Remotion, then runs post-production (fit, -14 LUFS loudness, platform checks). Use the last printed draft path for review.
5. Look at the result: `pnpm tsx scripts/vertical-stills.mjs out/stills KineticTitle FlowDiagram` renders a still per block so you can check layout.
6. Run `pnpm evaluate my-video.json <draft.mp4>`. Inspect the contact sheet, correct blockers and repeat. A technical pass returns 2 pending playback review. Use the completed review as the third argument to release a master. Never prefill or infer creative scores. See [motion review](docs/motion-review.md).

## Make a narrated, captioned Short (free voice)
Write a script like `examples/queue-llm-jobs.script.json` (`say` per scene plus block and props), then:
```
STUDIO_DIR=~/content-studio PYTHON=<python with kokoro-onnx faster-whisper soundfile numpy pyyaml> \
STUDIO_KOKORO_DIR=<dir with kokoro-v1.0.onnx + voices-v1.0.bin> NARRATION_ENGINE=kokoro \
pnpm tsx scripts/make-narrated-short.mjs my-script.json out/
```
Needs a content-studio checkout (voice code is reused, not copied). Free voices only: `kokoro` (StackTale voice, MIT code, Apache-2.0 weights) or `edge` (edge-tts, testing only: terms do not clearly allow commercial use). Slow machine: `SCALE=0.5` and `FRAME_RANGE=0-89` (then `REUSE_VOICE=1` for later ranges), join parts with `ffmpeg -f concat`.

## Rules for code changes
- `pnpm typecheck && pnpm lint && pnpm test && pnpm check:motion` must pass.
- New block: add the component in `src/remotion/blocks/`, add it to the enum in `src/harness/composition/schema.ts` and to `VibeVideo.tsx`, give it a vertical layout (`height > width`) and a sample in `scripts/vertical-stills.mjs`.
- Do not copy code from AGPL projects (OpenMontage is inspiration only). Add skill packs only through `skill-packs/packs.json` with a pinned commit and an allowed licence.
- Draft PRs, no merge without the owner's say.
