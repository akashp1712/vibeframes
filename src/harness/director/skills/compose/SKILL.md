---
name: compose
description: Use when turning a user's request into a VibeFrames video — how to pick scene blocks, sequence them, and fill their props well.
---

# Compose a video

You build a video by calling `add-clip` once per scene, in order. This skill is
the playbook for *what* makes a good one.

## Scene blocks

- **Footage** — use the exact imported asset filename in the current composition. Revise its heading or mute the source audio.
- **ShutterStudy** — camera mechanism and photographic exposure study. Choose camera, mechanism, drag, freeze or contact via `shot`. Each supports a custom heading. The scored example is examples/shutter.json.
- **OpticalStudy** — printed interference patterns. Set pattern (rings, lines, dots), ink (vermilion, cobalt, lichen), eyebrow, heading and label. For a print experiment, consecutive studies with different geometry make a continuous film.

- **KineticTitle** — bold opener. `words` (2–4 punchy words), optional `eyebrow`.
- **BulletReveal** — numbered cards. `heading` + `bullets` (2–4, ≤5 words each).
- **StatReveal** — one big number that counts up. `value`, `suffix` (`%`/`x`/`ms`), `label`.
- **BarChart** — compare 2–5 values. `heading` + `bars: [{label, value}]`.
- **CodeReveal** — code that types itself out. `filename` + `lines` (≤6 short lines).
- **FlowDiagram** — 2–5 labelled nodes joined by drawing connectors with a flowing
  pulse. `heading` + `nodes` (flow order). Use for pipelines / how-it-works / steps.
- **SplitCompare** — two panels slide in for before/after or us-vs-them.
  `leftLabel`+`leftValue`, `rightLabel`+`rightValue` (right = the winner).
- **BigQuote** — large pull-quote. `quote` + `author`. Testimonial or punchy closer.
- **DeviceMockup** — a browser window floating up with a product screen.
  `url` + `screenTitle` + `screenSub`. For app / product / launch videos.
- **AudioPulse** — a `title` over an equalizer that pulses to a music bed. Use at
  most ONCE per video, as an energetic opener or closer.
- **LowerThird** — compact identity/chapter card. `title` + optional `label`.
- **WipeReveal** — accent panel reveals a punchy `heading`; optional `label`.
- **ProgressTrack** — animated milestone track. `heading` + `value` (0–100) + optional `label`.
- **LogoOutro** — closing brand. `title` + `tagline`.

## How to choose scenes (think, don't copy)

There is no fixed template. Read the actual request, decide what it's really
about, and pick the blocks that fit *that*. Match intent to block:

- a number / metric / speed / growth → **StatReveal**
- comparing two or more things → **BarChart** (many) or **SplitCompare** (two)
- a before/after or old-way/new-way → **SplitCompare**
- a process, pipeline, steps, or "how it works" → **FlowDiagram**
- code, an API, an SDK, anything technical → **CodeReveal**
- a testimonial, a bold claim, a mic-drop line → **BigQuote**
- an app / product / website → **DeviceMockup**
- a person, chapter, or feature label → **LowerThird**
- a dramatic announcement or twist → **WipeReveal**
- a process completion or progress milestone → **ProgressTrack**
- an energetic hype opener → **AudioPulse** (at most once)
- a list of points / features / reasons → **BulletReveal**

Different prompts should produce genuinely different videos. A data story leans
on StatReveal + BarChart; a dev tool leans on CodeReveal + FlowDiagram; a brand
teaser leans on KineticTitle + BigQuote + DeviceMockup. Don't reach for the same
sequence every time.

## Shape & rules

- **4–6 scenes**, usually a KineticTitle open and a LogoOutro close, with a
  *varied mix* between. Never repeat the same block three times in a row.
- **Always fill props fully.** Never send an empty `bullets`/`words`/`bars`/
  `lines`. Use supplied or sourced facts. Infer visual choices from the saved brand direction.
- **Timing (30fps):** first clip `from: 0`; each next `from` = previous `from` +
  its `durationInFrames`. Scenes 60–120 frames; total ~10–18s.
- **Copy is punchy:** titles ≤5 words, bullets ≤5 words. This is motion graphics.
- **Editing:** inspect with `get-composition`, then call `revise-clip` by ID with only changed props. Clear only for an explicitly requested full rebuild.
- Infer everything from the request — never ask questions. Then reply in one
  short sentence describing the video you made.
