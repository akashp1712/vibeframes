# Shutter

An 18.8-second photography short. The first sound after “Listen” is a mechanical click. The viewer then sees the mechanism, a street stretched into streaks by a long exposure, and a single drop suspended by a short one. The final contact sheet places the two views together. The illustrative street photographs were generated for this film. The displayed exposure values are teaching examples, not camera metadata.

## What shaped the edit

| Reference sampled | Observation | Decision in this cut |
| --- | --- | --- |
| [Miskinho, original and remake](https://skillry.dev/ai-videos/opus-5-5/miskinho-956105) | A single prominent card becomes variations, spreads across a schedule and ends as a result. Both versions leave room for the eye to follow the object. | Establish one lens in silhouette before entering its mechanism. Return to the same photographs in the contact sheet. |
| [HO_BA](https://skillry.dev/ai-videos/opus-5-5/ho-ba-761062) | The serif wordmark and spare field give the small animated marks room to register. | Pair a large sans title with a quiet italic line. Put exposure labels at the edge of the picture. |
| [HowDevelop](https://skillry.dev/ai-videos/opus-5-5/howdevelop-733090) | A small luminous element reads clearly against the dark developer-film stage. | Cut from the light cover to a dark, oversized lens before the street fills the screen. |
| [Felipemoller](https://skillry.dev/ai-videos/opus-5-5/felipemoller-936736) and [MiaAI](https://skillry.dev/ai-videos/opus-5-5/miaai-lab-774895) | An isolated object on a light field and an immersive luminous environment offer two distinct scales of attention. | Move from a legible physical object to a full-bleed environment, then into a macro detail. |

## Narration and mix

The master uses local Kokoro v1.0 ONNX inference. The voice job records the exact British English StackTale blend, speed, six spoken lines and start times. To regenerate the dry takes using the content-studio checkout and model setup described in the main README, run its vendor/stacktale/kokoro_say.py with voice-job.json as the argument. The checked-in master includes the original synthesized score, shutter transients and narration ducking. Playback and rendering use the master directly.

## Edit or render

Change a shot heading in examples/shutter.json or ask the Director to revise it. Each shot owns its camera movement. The 30 fps hard cuts coincide with the shutter cues. To retime the edit, update the voice and music cues as well. Render the composition from the repository root with `node scripts/render-composition.mjs examples/shutter.json out/`.
