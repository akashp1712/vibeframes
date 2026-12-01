---
name: viral-shorts
description: Use when the video is for YouTube Shorts, Instagram Reels or TikTok — vertical frame rules, hook, pacing and what post-production will do.
---

# Viral shorts (vertical, 1080x1920)

Call `set-delivery` first. The frame becomes vertical. Then build scenes with `add-clip`.

## Rules
- **Hook in the first scene (frame 0), 8 words or fewer.** Name the audience or the problem. Use KineticTitle.
- **Total length 15-45 s** (450-1350 frames at 30 fps). Scenes 60-100 frames; no scene over 120.
- **Keep text short for the narrow frame.** KineticTitle: at most 3 words. BulletReveal: 2-3 bullets, 4 words each. FlowDiagram: 3 nodes max. KineticTitle stacks one word per line and FlowDiagram stacks nodes top to bottom on the vertical frame; the other blocks were checked at 1080x1920 (`scripts/vertical-stills.mjs`) but still use their landscape layout.
- **One idea per scene.** Open with the hook, 3-5 content scenes, close with LogoOutro (brand + one CTA line).
- Facts and numbers must come from the user's request; never invent stats.

## What happens after export
Post-production (ffmpeg-skill) fits 1080x1920, normalises loudness to -14 LUFS and checks the platform's rules. It does not add captions or music.
