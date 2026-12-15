# Releasing a motion film

**98 is the minimum for each shot and each discipline.** A 97.99 anywhere holds the cut. A technical failure, open issue, missing observation or missing playback attestation also holds it. The score is the minimum mark, with no averaging or rounding. A clean automated inspection leaves the film unscored until a reviewer watches it.

## Try it in Studio

Use Node 22.18 or later, pnpm, Chrome or Remotion's browser, FFmpeg and ffprobe on the rendering machine. Set `CHROME_PATH` if Chrome lives outside Remotion's normal location. Studio rendering requires a persistent writable filesystem. The built-in sample needs no model key.

1. Run `pnpm install` and `pnpm dev`. Open the home page, pick Offset and play it from the beginning with sound.
2. Select a shot. Edit the heading, ink or frame shape, then choose **Open this cut**. The first palette swatch restores your chosen ink.
3. Choose **Full film** above the canvas to loop one shot or the join between two shots. Use 0.25× or 0.5× to inspect the join, then return to 1×. The preview controls leave the export untouched. Set an incoming push or dissolve in the shot editor and choose a transition pace. The duration is limited by both shots.
4. Select **Render for review**. Play the rendered draft at normal speed. Use the shot buttons to inspect the midpoint of a shot. Recheck the in and out frames and read every line at delivery size.
5. Scrub or step one frame at a time with the arrows beneath the movie. **Note frame** pauses the film and opens the matching shot’s observation with its frame number filled in. You can also open **Review in Studio** directly. Score every shot, select a frame within it and record a specific observation. Include any unresolved issues, even if you rated everything highly. Alternatively exchange the draft and blank review form with another reviewer and load the completed JSON in this same screening.
6. **Send notes to Director** fills the edit note. Review the text before handing it to a local agent or the web Director. Fix the named shots, preserve successful ones and screen the new take. **Download master** rechecks the submitted review and the actual file on the server.

Save the draft and evidence before leaving. Closing and reopening the dialog retains your entries for this cut during the session. Refreshing the page or changing the cut clears the active screening. Files under `.data/compositions/takes/<id>` (or `VIBEFRAMES_DATA_DIR/takes/<id>`) persist until you remove them.

## Run the same policy locally

```sh
node scripts/vibe.mjs validate examples/offset.json
node --import tsx scripts/render-composition.mjs examples/offset.json out/
pnpm evaluate examples/offset.json out/offset.mp4
```

The last command writes a report, a blank review form and contact sheets next to the movie in a directory named after the movie and its fingerprint. The sheets show the first frame, 28%, 65% and the last frame of each shot. Frame numbers are zero-based. Inspect motion and sound in the original movie. Fill in the printed form and run the command again with the completed JSON as the third argument.

```sh
pnpm evaluate examples/offset.json out/offset.mp4 path/to/completed-review.json
```

| Exit | Meaning |
| --- | --- |
| 0 | Approved. A byte-verified master was written alongside the evidence. |
| 1 | Held or failed. Read the blockers or command error. Existing masters are never overwritten. |
| 2 | Technical inspection passed. A playback review is still required. |

For a vertical delivery use the post-processed file. For a workflow film use its saved, reviewed project JSON and the draft from `/create` or `pnpm render:film`. Workflow source approval checks the facts and copy before rendering. The playback review follows. Keep the source and movie paired. A matching duration alone cannot establish which project produced an arbitrary CLI file.

## Review guide

Compare the cut to its brief and references with the sound on, then watch it again on mute. Record the most consequential frame in each shot. An actionable note might read “At frame 135 the white caption disappears against the lit edge. Darken the lower third.” A score of 98–100 means you would publish the exact cut as it stands. Use 90–97 for a clear, correctable flaw. Use a lower score if it needs a new approach. Record open problems separately.

| Discipline | Evidence to check |
| --- | --- |
| Direction | The first image establishes the subject and each edit advances it. The closing image delivers the intended point. |
| Design | Typography, light, composition, contrast and material detail hold up at delivery size. |
| Clarity | The audience has time to read the copy. Product details remain visible and accurate. |
| Motion | Paths, pacing, acceleration, continuity and settling serve the story. Watch for clipping, judder and one-frame pops. |
| Sound | Check sync, balance and transitions on speakers and headphones. Confirm silence is deliberate for a silent piece. |

## What the software enforces

- The timeline must start at zero, use distinct IDs and cover every frame once. Captions stay inside the edit. Use even dimensions and the required delivery size. Offset supports four phases, headings up to 24 characters and a six-digit accent.
- Edits default to a cut. Set the incoming shot's `props.transition` to `dissolve` or `push` for a motivated transition. The outgoing image holds during the overlap. The incoming shot starts on its declared frame. Footage always cuts. Older projects that relied on alternating automatic slides will render differently.
- FFmpeg decodes every frame at 96 × 54 grayscale for detection. The inspector checks dimensions, average frame rate, exact frame count, nearly uniform frames for 0.2 seconds, near-static holds over two seconds and whole static shots of at least half a second. Flat fades and intentional long holds can trigger a review blocker. Subtle artifacts still need eyes.
- A narration track or unmuted footage requires audio. For intentionally silent footage set `muted: true`. When present, audio must measure between −30 and −9 LUFS integrated, peak at or below −1 dBTP and track the picture within 150 ms when duration metadata is available.
- The review fingerprint includes the project and SHA-256 of the movie. Web screenings also include palette and brand context. Keep web and CLI review forms with their originating screening. A new render or a changed source can invalidate earlier evidence.
- This is a trusted local review workflow. The reviewer self-attests playback and scores. The system does not authenticate artistic judgment or prevent someone from renaming a draft. Treat take URLs as private. Add authentication and retention controls before exposing a shared rendering service.

## Regression checks

The original render endpoint put the movie under public exports, and its filename could collide when two edits had the same length. The new route stores each take separately and returns its inspection. The master endpoint checks the review against the stored take on every release.

Run `pnpm typecheck && pnpm lint && pnpm test && pnpm check:motion`. Tests cover thresholds, missing evidence, altered files, project edits, brand changes and short transitions. The decoder check synthesizes moving, blank and frozen media and deliberately mismatches a timeline, resolution, frame rate and soundtrack. Add a failing fixture when you discover a new repeatable defect. Keep the policy in `src/quality/policy.ts` shared between Studio and the CLI.
