"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Player } from "@remotion/player";
import { ArrowRight, Play } from "lucide-react";
import { VibeVideo } from "@/remotion/VibeVideo";
import { CompositionSchema } from "@/harness/composition/schema";
import { reviseClip, totalFrames } from "@/harness/composition/mutations";
import { remixShutter } from "@/app/studio/[projectId]/actions";
import shutter from "../../../examples/shutter.json";

const film = CompositionSchema.parse(shutter);

function OpenTake() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="inline-flex items-center gap-3 rounded-full bg-stone-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
    >
      {pending ? "Opening studio…" : "Open my cut"} <ArrowRight size={15} />
    </button>
  );
}

export function Hero({embedded=false}:{embedded?:boolean}) {
  const [playing, setPlaying] = useState(false);
  const [chapter, setChapter] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("Shutter.");
  const cut = reviseClip(film, "shutter-camera", { heading: title.trim() || "Shutter." });
  return (
    <section className={embedded?"w-full":"mx-auto w-full max-w-6xl px-5 pb-14 pt-10 sm:px-8 sm:pt-14"}>
      {!embedded&&<div className="mb-8 grid items-end gap-4 md:grid-cols-[3fr_2fr]">
        <h1 className="text-balance font-serif text-6xl leading-[.91] tracking-[-.06em] text-stone-950 sm:text-8xl">
          A film studio
          <br />
          <em>you can direct.</em>
        </h1>
        <div>
          <p className="max-w-sm pb-1 text-base leading-relaxed text-stone-600">
            Turn footage and a creative brief into a motion film. Direct it with Claude Code or
            Codex, then render it on your machine.
          </p>
          <a
            href="#local"
            className="mt-3 inline-block text-sm font-semibold underline underline-offset-4"
          >
            Start locally ↓
          </a>
        </div>
      </div>}
      <div className="relative aspect-video overflow-hidden rounded-lg bg-stone-950 text-white">
        {playing || editing || chapter !== null ? (
          <Player
            key={editing ? "edit" : "watch-" + chapter}
            initialFrame={editing ? 0 : (chapter ?? 0)}
            component={VibeVideo}
            inputProps={{ composition: cut }}
            durationInFrames={totalFrames(cut)}
            fps={cut.fps}
            compositionWidth={cut.width}
            compositionHeight={cut.height}
            controls
            autoPlay={playing && !editing}
            clickToPlay
            doubleClickToFullscreen
            style={{ width: "100%", height: "100%" }}
          />
        ) : (
          <button
            type="button"
            aria-label="Play Shutter with sound"
            onClick={() => setPlaying(true)}
            className="absolute inset-0 flex h-full w-full items-end bg-cover bg-center text-left"
            style={{
              backgroundImage:
                "linear-gradient(0deg,rgba(4,6,8,.77),transparent 64%),url('/films/shutter/street.webp')",
            }}
          >
            <span className="flex w-full items-end justify-between p-5 md:p-10">
              <span>
                <span className="block text-xs font-semibold uppercase tracking-[.17em]">
                  Featured film
                </span>
                <span className="block font-serif text-5xl tracking-tight md:text-8xl">
                  Shutter.
                </span>
              </span>
              <span className="flex items-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-medium text-black">
                <Play size={15} fill="currentColor" /> Play film
              </span>
            </span>
          </button>
        )}
      </div>
      {!editing && (
        <nav aria-label="Film chapters" className="vf-chapters">
          {film.clips.map((clip, i) => (
            <button
              type="button"
              key={clip.id}
              onClick={() => {
                setChapter(clip.from);
                setPlaying(false);
              }}
            >
              <span>
                {["Camera", "Mechanism", "Long exposure", "Freeze frame", "Contact sheet"][i]}
              </span>
              <time>
                {Math.floor(clip.from / film.fps / 60)}:
                {String(Math.floor(clip.from / film.fps) % 60).padStart(2, "0")}
              </time>
            </button>
          ))}
        </nav>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-stone-300 pb-5">
        <div>
          <strong className="text-base">Shutter</strong>
          <p className="text-sm text-stone-600">19 seconds · Five shots · Local Kokoro narration</p>
        </div>
        <button
          type="button"
          aria-expanded={editing}
          onClick={() => {
            setChapter(null);
            setEditing(!editing);
            setPlaying(false);
          }}
          className="rounded-full border border-stone-400 px-5 py-2.5 text-sm font-medium"
        >
          {editing ? "Close remix" : "Remix this film"}
        </button>
      </div>
      {editing && (
        <form action={remixShutter} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="grid min-w-48 flex-1 gap-1 text-sm font-medium">
            Opening title
            <input
              name="heading"
              required
              maxLength={40}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-md border border-stone-400 bg-white px-3 py-2.5"
            />
          </label>
          <OpenTake />
        </form>
      )}
    </section>
  );
}
