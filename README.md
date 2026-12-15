# VibeFrames

Direct motion films in a local studio. Start from an editable study or use the Director to assemble a cut. Render a draft, inspect the frames and mix, then grade the exact movie before releasing a master.

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Framework: Next.js 16](https://img.shields.io/badge/Framework-Next.js%2016-black.svg?style=flat&logo=next.js)](https://nextjs.org)
[![Engine: Remotion](https://img.shields.io/badge/Engine-Remotion-0b84f3.svg)](https://remotion.dev)
[![Agent: Mastra](https://img.shields.io/badge/Agent-Mastra%20AgentController-cyan.svg)](https://mastra.ai)

</div>

---

## Screen your first cut

Install Node 22.18+, pnpm, FFmpeg and ffprobe. Run `pnpm install` and `pnpm dev`, then open [the studio home page](http://localhost:3000). Drag the sculpture or use the arrow keys to turn it. Pick an ink, then choose **Edit this film** to carry your color into Offset. Press **Play film** for the original with sound. Select a shot, edit its title or frame size and choose **Open this cut**. **Open Studio** starts a fresh project. **Watch original** replays the film while keeping your edits. You can preview and render this study without a model key.

Choose **Render for review** to screen the actual MP4. Every shot and each of direction, design, clarity, motion and sound must score at least **98/100** with no open issues. The automated checks leave the creative score blank for the playback reviewer. See [review and CLI instructions](docs/motion-review.md) for the grading rubric, evidence and release rules.

## Open the Studio app

After installing dependencies, run `pnpm desktop`. The launcher builds the app on first use, binds Next.js to 127.0.0.1 and opens a dedicated Chromium app window. Set `CHROME_PATH` to your browser executable if needed. Use `pnpm desktop --rebuild` after pulling changes, or `pnpm desktop --server-only` for a normal browser window. The default port is 3188. Set `VIBEFRAMES_PORT` to change it. This is a source launcher. Keep it on a trusted local machine.

1. Open **Brief**, choose **Try Evercall**, then **Preview storyboard**. Scrub the proposal, compare **Before** and **After**, and apply or discard. Without a key, write four short lines to build a scored 12-second Offset cut. With a model, write a freeform brief for the four titles.
2. Open **Brand** to set a wordmark, ink, voice, creative direction, exclusions and up to three images. **Save preset** stores the kit in this browser, excluding the brief. **Apply to film** changes the supported visual properties. References and writing constraints inform model requests.
3. Click a shot to seek or double-click to edit. Drag shots to reorder them. Drag a shared edge to trim without moving the score. Space toggles playback. Arrow keys step frames. Ctrl or Cmd + Z undoes changes, with Shift to redo. Project files autosave locally. Open the project menu to return to recent projects or try another study.
4. In **Director**, choose **All shots** or the current shot. Try `Use cobalt`, `Make the logo smaller`, `Use dissolves` or a single-shot `Change title to "Evercall"`. These use local tools. **Prompt** shows how the brief, brand and scoped shot data are assembled.
5. For creative revisions choose **Connect model**. Enter a model ID with tool support for OpenAI, Anthropic, Gemini or Grok. You can also set a lighter model for single-shot edits. Studio sends your key via the loopback server to the chosen provider. The key is held in tab memory and discarded on disconnect or reload. Leave it blank to use `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY` or `XAI_API_KEY` from the server environment. Saving these settings does not verify credentials. Provider charges may apply.
6. After rendering, **Send frames for visual feedback** shares actual midpoints from the current take with a vision-capable creative model. Review up to eight shots or select a single shot. The model can propose a revision. Timing, motion, audio and final scores still need playback review.

Studio's bounded Director uses one Mastra generation step per model request. It can stage changes to Offset, Shutter and Registration. The **Full Director session** under the project menu supports custom block sequences, server model configuration and multi-step tools on a copy of the project. Its memory is separate from the single-request editor. **Continue with a coding agent** exports a local session for the CLI.

## Direct with your local subscription

Use Node 22.18+, pnpm, and an installed Claude Code or Codex CLI. Sign in inside the official CLI with a plan that includes it. Check the active account in Claude Code with `/status` or in Codex with `codex login status`. The local launch command inherits your CLI configuration, including any API-key settings. Model inference runs through that provider. Your cut, preview and export live on your machine.

```sh
pnpm install
pnpm direct claude
# Or choose Codex
pnpm direct codex
```

The first session starts from a private copy of *Shutter*. Try “Change the first shot to After dark. Keep the soundtrack. Screen the revised cut.” Run `pnpm dev` in a second terminal for local previews.

To continue an existing project, choose **Local session** in Studio, enter an edit note, and save the director file into your checkout. Run the command shown there. The file includes the cut, saved brand direction and reference images. Source footage and custom audio stay in `public/` in that checkout. Each launch writes a fresh working directory under `out/`. On a shared machine the director file contains your project references.

[Claude Code sign-in](https://code.claude.com/docs/en/quickstart) · [Codex authentication](https://developers.openai.com/codex/auth/)

## Bring your own footage

With FFmpeg and ffprobe installed, import seconds 2 through 8 of a local recording into a new take. Omit the times to use the whole recording.

```sh
node scripts/import-footage.mjs recording.mov out/my-cut.json 2 8
node scripts/vibe.mjs studio out/my-cut.json
node scripts/render-composition.mjs out/my-cut.json out/
```

The importer keeps the source audio, prepares a local 30 fps MP4 in `public/imports/`, and writes a new composition. Files in that folder are served by your local studio. A footage shot accepts a heading and a mute setting. Keep its media with the project when moving a cut to another machine.

## Direct a film from chat

Open this repository in Claude Code, Codex or Grok Build and ask:

> Use direct-film. Screen Shutter, the narrated exposure short. Keep the click and the local voice. Change the last shot’s headline to “One rainy night.” Render a new take.

[Shutter](examples/shutter.json) has five editable shots, an original score, and local Kokoro narration. Open **Studies**, select **Shutter** and preview the cut. [Production notes and voice cues](examples/shutter/README.md). With dependencies installed and Node 22.18+:

```sh
node scripts/render-composition.mjs examples/shutter.json out/
node scripts/vibe.mjs studio examples/shutter.json
```

Open the printed project path on your local dev server for playback and export. Each imported take gets its own project. In the web Director, save a brand direction and up to three reference images. The Director receives them again on follow-up edits. Ask to change a single shot by description. The full session shows tool activity.

Set `VIBEFRAMES_WEB_SEARCH=1` with a search-capable OpenAI or Anthropic model and its provider key to enable provider-hosted web search in the Mastra Director. Local coding-agent chats use their host's own search and image capabilities. [Research and design decisions](docs/directing-research.md)

## 🎥 VibeFrames as a viral content engine

VibeFrames now makes vertical Shorts/Reels/TikTok videos end to end: a Director (the web app, or your own Claude Code / Codex CLI) writes a typed composition, Remotion renders it, an optional free voice-over with burned-in captions is added, and an ffmpeg post-production step fits the frame, sets loudness to -14 LUFS and checks the platform rules.

![All 14 blocks at 1080x1920](docs/screenshots/all-blocks-vertical.png)

*All 14 scene blocks rendered at 1080x1920 (real stills from `scripts/vertical-stills.mjs`).*

![Narrated Short frames](docs/screenshots/narrated-short-frames.png)

*Five frames of the narrated sample: kinetic title, flow diagram, stat, with captions in the bottom band.*

### Install
```
pnpm install
node scripts/skill-packs-sync.mjs ffmpeg-skill   # post-production pack (git, FFmpeg >= 6.1, Python >= 3.10)
```

### Use it
| You want | Run |
| :--- | :--- |
| The full Director session (needs a server key) | `pnpm desktop`, open **Studies → Full Director session**. The Director calls `set-delivery` (platform, e.g. shorts) then `add-clip` per scene; export runs post-production. |
| Claude Code or Codex CLI, no API key | Open this repo in the CLI. It reads `CLAUDE.md` / `AGENTS.md`. Slash commands: `/make-short <brief>`, `/narrate <brief>`, `/check-blocks`. Helpers: `pnpm tsx scripts/vibe.mjs blocks`, `pnpm tsx scripts/vibe.mjs validate <file>`. |
| Render a composition JSON | `pnpm tsx scripts/render-composition.mjs examples/queue-llm-jobs.short.json out/` |
| Narrated, captioned Short | `STUDIO_DIR=~/content-studio STUDIO_KOKORO_DIR=<model dir> PYTHON=<venv python> NARRATION_ENGINE=kokoro pnpm tsx scripts/make-narrated-short.mjs examples/queue-llm-jobs.script.json out/` |
| Check the layout of every block | `pnpm tsx scripts/vertical-stills.mjs out/stills` |

Narration reuses the voice code of a separate [content-studio](https://github.com/akashp1712/content-studio) checkout (an adapter, nothing copied). Setup details, caveats and licences: [`docs/skill-packs.md`](docs/skill-packs.md).

### What is in it
- **14 blocks**, all with a vertical layout (`KineticTitle`, `BulletReveal`, `StatReveal`, `BarChart`, `CodeReveal`, `FlowDiagram`, `SplitCompare`, `BigQuote`, `DeviceMockup`, `AudioPulse`, `LogoOutro`, `LowerThird`, `WipeReveal`, `ProgressTrack`).
- **Skill packs** (pinned, licence-checked): kajisho5/ffmpeg-skill, iart-ai/motion-skills and three iart-ai video skills, all MIT. Sync with `scripts/skill-packs-sync.mjs`.
- **Post-production**: fit 1080x1920, loudness -14 LUFS, 12 platform checks (the only WARN on the sample is "no subtitle track", because captions are burned in).
- **Voice**: Kokoro (StackTale brand voice, free and local) or edge-tts (testing only). No paid provider is wired.

### Licences
VibeFrames is MIT. Skill packs: MIT. Kokoro: kokoro-onnx code MIT, Kokoro-82M weights Apache-2.0 (checked at source on 1 Dec 2026). edge-tts: content-studio's own notes say its terms do not clearly allow commercial use, so use it for tests only. OpenMontage (AGPL) was an inspiration for structure only; no code was copied.

### Known limits
- In the block grid, AudioPulse (bars sit in the bottom-left corner) and CodeReveal (small text) still look weak on vertical; they fit the frame but need a design pass.
- Verified on a 3-scene demo (12 s). Long videos, more than 2 bars, long labels and many-node diagrams are not tested.
- The sample in the screenshots was rendered at half scale on a 1-core machine; a real render is sharper.
- Nobody has listened to the Kokoro sample yet; loudness was measured (-14.0 LUFS), not judged by ear.
- The no-API-key route was checked for the helper scripts and renders; it was not run inside a live Claude Code or Codex session.
- No background music beyond the StackTale pad, no stock footage, no paid voices.

---

## How it works

1. **Choose the edit.** The timeline and local tools update typed compositions directly. The bounded model path compiles just the relevant shot data plus creative context. It limits proposals to a validated set of fields on in-scope shot IDs.
2. **Review the proposal.** Studio can play both cuts using the same Remotion component. Applying changes creates an undo point and autosaves the revised project. The optional full session can build a sequence from scratch with the skill workspace and composition tools.
3. **Watch the cut.** The timeline derives thumbnails from the actual shots and a waveform from the soundtrack.
4. **Render for review** sends the cut to `/api/render`. Remotion renders the movie and FFmpeg inspects it. Studio returns a take ID and a report.
5. **Download master** posts the completed review to `/api/render/[take]`. The server checks the score, source and movie again before returning the approved bytes.

---

## 🧱 Architecture

### 1. Harness & AgentController Structure

The full Director session uses a Mastra `AgentController` with SQLite memory. The bounded editor uses a request-scoped controller with no persistent key or message history.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          MASTRA AGENTCONTROLLER                             │
│                                                                             │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                     Project Session (isolated state)                  │  │
│  │                                                                       │  │
│  │   Memory (LibSQL) ◄───────►  [ Agent Mode ]  ◄─────► System Prompt    │  │
│  │   (Threads & Messages)        (Director)         (instructions +      │  │
│  │                                   ▲               compose skill)      │  │
│  │                                   │                                   │  │
│  │                                   ▼                                   │  │
│  │                             [ Workspace ]                             │  │
│  │                         ┌─────────┴─────────┐                         │  │
│  │                         ▼                   ▼                         │  │
│  │                 Skills Registry     Local Filesystem                  │  │
│  │                 (compose.md)        (director/skills/)                │  │
│  │                                                                       │  │
│  └───────────────────────────────────┬───────────────────────────────────┘  │
│                                      │                                      │
│                                      ▼ (Registered System Tools)            │
│                            ┌───────────────────┐                            │
│                            │    Agent Tools    │                            │
│                            ├───────────────────┤                            │
│                            │ add-clip          │                            │
│                            │ clear-composition │                            │
│                            │ get-composition   │                            │
│                            └───────────────────┘                            │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2. Data Flow: Composition to Render Output

The journey from a user's natural language request to progressive browser rendering, and finally to a compiled MP4 video:

```
┌─────────────────┐             1. Send Prompt            ┌──────────────────┐
│                 │ ────────────────────────────────────► │                  │
│                 │                                       │   /api/chat      │
│                 │ ◄──────────────────────────────────── │                  │
│                 │       3. Progressive SSE Stream       └────────┬─────────┘
│  Studio Client  │        (tool_start, tool_end, etc.)            │
│  (Next.js App)  │                                                │ 2. Agent runs
│                 │ ◄──────────────────────┐                       │    tool loop
│                 │                        │                       ▼
│                 │    5. stable state     │              ┌──────────────────┐
│                 │       derivation       │              │ Harness Director │
│                 │                        │              │ (Mastra Session) │
└────────┬────────┘                        │              └────────┬─────────┘
         │                                 │                       │
         │ 4. Read inputProps              │                       │ writes to
         ▼                                 │                       ▼
┌─────────────────┐                        │              ┌──────────────────┐
│ Remotion Player │ ───────────────────────┘              │   Composition    │
│    (Browser)    │                                       │   Store (Disk)   │
└─────────────────┘                                       └────────┬─────────┘
                                                                   │
┌─────────────────┐                 6. Read JSON                   │
│   /api/render   │ ◄──────────────────────────────────────────────┘
│  (Remotion SSR) │
└────────┬────────┘
         │
         │ 7. bundle + renderMedia (deterministic)
         ▼
┌─────────────────┐
│   Draft + QC    │
│  Private take   │
└─────────────────┘
```

### The seam: one typed composition

The agent and the renderer meet at exactly one place — the composition JSON
(`src/harness/composition/schema.ts`):

```ts
type Composition = {
  fps: number; width: number; height: number;
  clips: {
    id: string;
    block: "KineticTitle" | "BulletReveal" | "StatReveal" | "LogoOutro";
    from: number;              // start frame (30fps)
    durationInFrames: number;
    props: Record<string, unknown>;   // block-specific
  }[];
};
```

The agent **writes** it (via `add-clip`); Remotion **reads** it (via `VibeVideo`).
Neither knows the other's internals.

### The agent (Mastra AgentController + Session)

- **`src/harness/index.ts`** — creates one `AgentController` per project and a live
  `Session` to drive it. Cached so LibSQL + memory aren't rebuilt per request.
- **`src/harness/director/`** — the single agent: `agent.ts` (Mastra wiring),
  `prompt.ts` (a ~16-line system prompt — the block-picking guidance lives in the
  tool schema, not the prompt).
- **`src/harness/tools/`** — `add-clip` (append a scene) and `get-composition`
  (inspect). The `projectId` is injected server-side via `RequestContext`, so the
  agent never has to pass it.
- **State is deliberately tiny** (`state.ts`): just the project handle. The
  composition itself lives in a disk-backed store (`composition/store.ts`).

### The renderer (Remotion)

- **`src/remotion/blocks/`** — each block is a React component that's a pure
  function of `useCurrentFrame()` (spring/interpolate animation). Add a block here
  + to the schema enum to teach the agent a new scene type.
- **`src/remotion/VibeVideo.tsx`** — maps the composition JSON onto blocks with
  `<Sequence>`, over an always-on `Backdrop` (drifting glows + grain).
- **`src/remotion/Root.tsx`** — the SSR entry; `calculateMetadata` sizes each render
  to the actual composition.

### Transport & UI

- **`src/app/api/chat/route.ts`** — SSE: subscribes to the session's event bus,
  filters noise, streams `tool_start`/`tool_end`/`text_delta`/`run.*` to the client.
- **`src/app/api/render/route.ts`** — Remotion SSR → MP4 (input-validated against
  path traversal).
- **`src/components/studio/`** — the Director's console: `Topbar`, `Feed` (meaningful
  agent activity — "Added a stat — 40x"), `Composer` (prompt + starter templates),
  `Stage` (`<Player>`), `Timeline`. Light editorial theme, consistent with the
  marketing site.

---

## 🛠️ Tech stack

| Layer | Technology | Why |
| :--- | :--- | :--- |
| **Agent runtime** | [Mastra](https://mastra.ai) 1.50 `AgentController` + `Session` | Session-oriented host: one agent, typed state, streamed events. |
| **Video engine** | [Remotion](https://remotion.dev) | React → deterministic video. Same components preview *and* render. |
| **Model** | OpenAI `gpt-4o` by default; Claude Opus 5.5 (`claude-opus-5-5`) optional via [AI SDK](https://sdk.vercel.ai) | Set `VIBEFRAMES_MODEL=claude-opus-5-5` and `ANTHROPIC_API_KEY` to opt in. |
| **Framework** | Next.js 16 (App Router), React 19 | SSE routes, per-project `/studio/[projectId]`. |
| **Storage** | LibSQL (file-backed) | Threads, messages, composition snapshots. |
| **UI** | Tailwind v4 + MagicUI | Warm editorial light theme, subtle motion. |

---

## 🏃 Run it locally

```bash
pnpm install
echo "OPENAI_API_KEY=sk-..." > .env.local     # required for the Director
pnpm dev                                        # http://localhost:3000
```

- **`/`** — switch between the Offset and Shutter studies.
- **`/studio`** — mints a project and opens the console. Pick a template or
  describe a video, watch it build, then **Render for review**.

To run the Director with Claude Opus 5.5, set `VIBEFRAMES_MODEL=claude-opus-5-5`
and `ANTHROPIC_API_KEY` in `.env.local`. OpenAI remains the default; do not
change the model ID without configuring its matching provider key.

Useful env: `VIBEFRAMES_MODEL` (agent model), `VIBEFRAMES_DATA_DIR` (composition
store), `VIBEFRAMES_WORKSPACE` (scratch workspace dir).

---

## Quality checks

Run `pnpm typecheck && pnpm lint && pnpm test && pnpm check:motion` to test the release rules and exercise the real video decoder on good and broken fixtures.

## 📄 License

MIT.

### Workflow films

Open [/workflows](/workflows) to see the workflow-film example or [/create](/create) to turn reviewed events into a client handoff. [Workflow film setup and export](docs/workflow-films.md) covers source import, previous-run comparison, local drafts and delivery records.
