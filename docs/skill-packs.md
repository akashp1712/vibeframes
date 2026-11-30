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
