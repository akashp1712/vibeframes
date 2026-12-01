/**
 * Narration timing: turn per-line TTS output (word times in seconds) into scene durations and caption chunks in frames.
 * Pure functions; the audio itself comes from content-studio via scripts/studio_narrate.py.
 */
import { z } from "zod";

export const WordSchema = z.object({ w: z.string(), s: z.number(), e: z.number() });
export const NarrationLineSchema = z.object({ wav: z.string(), duration: z.number(), words: z.array(WordSchema) });
export const NarrationJsonSchema = z.object({ lines: z.array(NarrationLineSchema) });
export type NarrationLine = z.infer<typeof NarrationLineSchema>;

export interface Caption {
  text: string;
  from: number; // frame
  to: number; // frame, exclusive
}

export interface Plan {
  /** Frame where each line starts. */
  starts: number[];
  /** Scene length per line: speech + pad, so a scene never ends mid-sentence. */
  durations: number[];
  captions: Caption[];
  totalFrames: number;
}

const f = (sec: number, fps: number) => Math.round(sec * fps);

/** Break words into chunks of at most `maxWords` words, also breaking after sentence punctuation. */
export function chunkWords(words: NarrationLine["words"], maxWords = 3): NarrationLine["words"][] {
  const chunks: NarrationLine["words"][] = [];
  let cur: NarrationLine["words"] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= maxWords || /[.!?,;:]$/.test(w.w)) {
      chunks.push(cur);
      cur = [];
    }
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

export function planNarration(lines: NarrationLine[], fps = 30, opts: { padSeconds?: number; minSceneSeconds?: number; maxWords?: number } = {}): Plan {
  const pad = opts.padSeconds ?? 0.5;
  const min = opts.minSceneSeconds ?? 2;
  const starts: number[] = [];
  const durations: number[] = [];
  const captions: Caption[] = [];
  let cursor = 0;
  for (const line of lines) {
    const dur = Math.max(f(line.duration + pad, fps), f(min, fps));
    starts.push(cursor);
    durations.push(dur);
    const chunks = chunkWords(line.words, opts.maxWords ?? 3);
    chunks.forEach((c, i) => {
      const from = cursor + f(c[0].s, fps);
      const nextStart = i + 1 < chunks.length ? cursor + f(chunks[i + 1][0].s, fps) : cursor + f(c[c.length - 1].e, fps) + 3;
      captions.push({ text: c.map((w) => w.w).join(" "), from, to: Math.max(from + 1, nextStart) });
    });
    cursor += dur;
  }
  return { starts, durations, captions, totalFrames: cursor };
}
