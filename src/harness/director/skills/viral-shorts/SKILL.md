---
name: viral-shorts
description: Use when the video is for YouTube Shorts, Instagram Reels or TikTok — vertical frame rules, hook, pacing and what post-production will do.
---

# Viral shorts (vertical, 1080x1920)

Call `set-delivery` first. The frame becomes vertical. Then build scenes with `add-clip`.

For an optical experiment, use OpticalStudy throughout. Show the interference on frame zero, switch geometry or ink for the explanation, then return to the opening registration. Use short headings and one observation per shot.

## Rules for other shorts
- **Hook in the first scene (frame 0), 8 words or fewer.** Name the audience or the problem. Use KineticTitle.
- **Total length 15-45 s** (450-1350 frames at 30 fps). Scenes 60-100 frames; no scene over 120.
- **Keep text short for the narrow frame.** KineticTitle: at most 3 words. BulletReveal: 2-3 bullets, 4 words each. FlowDiagram: 3 nodes max. All 14 blocks have a vertical layout at 1080x1920 (`scripts/vertical-stills.mjs` renders a still of each). Keep a clear band at the bottom (about 10%) for captions.
- **One idea per scene.** Open with the hook, 3-5 content scenes, close with LogoOutro (brand + one CTA line).
- Facts and numbers must come from the user's request; never invent stats.

## What happens after export
Post-production (ffmpeg-skill) fits 1080x1920, normalises loudness to -14 LUFS and checks the platform's rules. Captions and a voice-over come from the narrated-Short route (`scripts/make-narrated-short.mjs`), not from the web export.
