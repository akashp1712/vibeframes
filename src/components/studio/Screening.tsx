"use client";
import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Download,
  X,
  ArrowUpRight,
  CircleAlert,
} from "lucide-react";
import type { ReviewTake } from "@/harness/react/use-export";
import { FLOOR, RUBRIC, decide, reviewForm } from "@/quality/policy";
import { ReviewForm } from "./ReviewForm";
import "./screening.css";

function save(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function Screening({
  take,
  open,
  onClose,
  onRevise,
}: {
  take: ReviewTake;
  open: boolean;
  onClose: () => void;
  onRevise: (note: string) => void;
}) {
  const { proof } = take;
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [frame, setFrame] = useState(0);
  const [src, setSrc] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [review, setReview] = useState<unknown>();
  const result = decide(proof, review);
  const url = "/api/render/" + take.id;
  useEffect(() => {
    const el = dialog.current!;
    if (open) el.showModal();
    else {
      player.current?.pause();
      el.close();
    }
    return () => el.close();
  }, [open]);
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl = "";
    fetch(url, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load the screening copy.");
        const blob = await res.blob();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);
  const currentFrame = () =>
    Math.max(
      0,
      Math.min(proof.frames - 1, Math.floor((player.current?.currentTime ?? 0) * proof.fps)),
    );
  function seek(at: number) {
    if (!player.current || !player.current.readyState) return;
    player.current.pause();
    const n = Math.min(proof.frames - 1, Math.max(0, at));
    // Mid-frame seeks avoid rounding into the previous image on a cut.
    player.current.currentTime = (n + 0.5) / proof.fps;
    setFrame(n);
  }
  const shot = proof.shots.findIndex((s) => frame >= s.from && frame < s.from + s.durationInFrames);
  function pinFrame() {
    const at = currentFrame();
    seek(at);
    const i = proof.shots.findIndex((s) => at >= s.from && at < s.from + s.durationInFrames);
    const editor = dialog.current?.querySelector<HTMLDetailsElement>(".review-editor");
    const field = editor?.querySelector<HTMLInputElement>('input[name="frame' + i + '"]');
    const note = editor?.querySelector<HTMLTextAreaElement>('textarea[name="note' + i + '"]');
    if (!editor || !field || !note) return;
    editor.open = true;
    field.value = String(at);
    setReview(undefined);
    note.focus({ preventScroll: true });
    field.closest("fieldset")?.scrollIntoView({ block: "center" });
  }
  async function release() {
    setSending(true);
    setError("");
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(review),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      save(await res.blob(), "VibeFrames-master.mp4");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not release this cut.");
    } finally {
      setSending(false);
    }
  }
  function json(data: unknown, name: string) {
    save(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), name);
  }
  return (
    <dialog
      className="screening"
      ref={dialog}
      onCancel={onClose}
      aria-label="Review the rendered film"
    >
      <header>
        <strong>Screening room</strong>
        <button type="button" onClick={onClose} aria-label="Close screening">
          <X size={18} />
        </button>
      </header>
      <div className="screen-grid">
        <section>
          <video
            ref={player}
            controls
            playsInline
            src={src || undefined}
            onTimeUpdate={() => setFrame(currentFrame())}
            onPause={() => setFrame(currentFrame())}
            onSeeked={() => setFrame(currentFrame())}
            onError={() =>
              setError(
                "This browser could not decode the screening copy. Save the draft to watch it locally.",
              )
            }
            aria-label="Rendered review copy"
          />
          <div className="proof-controls">
            <button
              aria-label="Previous frame"
              disabled={!src || frame <= 0}
              onClick={() => seek(currentFrame() - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <span>Frame {frame}</span>
            <button
              aria-label="Next frame"
              disabled={!src || frame >= proof.frames - 1}
              onClick={() => seek(currentFrame() + 1)}
            >
              <ChevronRight size={16} />
            </button>
            <input
              type="range"
              aria-label="Review playhead"
              min={0}
              max={proof.frames - 1}
              disabled={!src}
              value={frame}
              onChange={(e) => seek(e.target.valueAsNumber)}
            />
            {!proof.blockers.length && (
              <button className="pin" disabled={!src || shot < 0} onClick={pinFrame}>
                <Crosshair size={15} />
                Note frame
              </button>
            )}
          </div>
          <div className="screen-shots">
            {proof.shots.map((s, i) => (
              <button
                key={s.id}
                aria-current={shot === i}
                onClick={() => seek(s.from + Math.floor(s.durationInFrames / 2))}
              >
                {String(i + 1).padStart(2, "0")} · {s.id}
              </button>
            ))}
          </div>
          <p>
            {proof.width} × {proof.height}　{proof.fps} fps　{proof.frames} frames　
            {proof.audio ? proof.audio.lufs + " LUFS · " + proof.audio.peak + " dBTP" : "Silent"}
          </p>
          <div className="screen-actions">
            {src && (
              <a href={src} download="VibeFrames-draft.mp4">
                Save draft
              </a>
            )}
            <button
              onClick={() => json({ proof, result, review, rubric: RUBRIC }, "evaluation.json")}
            >
              Save evidence
            </button>
            {review !== undefined && (
              <button onClick={() => json(review, "review.json")}>Save review</button>
            )}
          </div>
        </section>
        <aside>
          <small>
            {result.approved ? "APPROVED" : "ON HOLD"}　/　{FLOOR} MINIMUM
          </small>
          <h2>{result.score === null ? "Unscored" : result.score + " / 100"}</h2>
          <div aria-live="polite">
            {result.blockers.map((note, i) => (
              <p key={i}>{note}</p>
            ))}
            {error && <p role="alert">{error}</p>}
          </div>
          {!proof.blockers.length && (
            <>
              <ReviewForm
                proof={proof}
                onReview={(value) => {
                  setReview(value);
                  setError("");
                }}
                seek={seek}
              />
              <details>
                <summary>Exchange a review file</summary>
                <p>
                  Send the draft and blank form to a reviewer. Watch the whole cut with sound. Score
                  each shot and discipline from 0 to 100. Record one frame and a specific
                  observation for every shot. The lowest score counts.
                </p>
                {Object.entries(RUBRIC).map(([key, value]) => (
                  <p key={key}>
                    <b>{key}</b>　{value}
                  </p>
                ))}
                <button onClick={() => json(reviewForm(proof), "review.json")}>
                  <Download size={15} /> Blank review form
                </button>
                <label>
                  Load completed review
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={async (e) => {
                      const file = e.currentTarget.files?.[0];
                      e.currentTarget.value = "";
                      if (!file) return;
                      setReview(undefined);
                      setError("");
                      try {
                        setReview(JSON.parse(await file.text()));
                      } catch {
                        setError("Choose a valid review JSON file.");
                      }
                    }}
                  />
                </label>
              </details>
            </>
          )}
          <button
            className="master"
            disabled={!src || !result.approved || sending}
            onClick={release}
          >
            <Download size={16} />
            {sending ? "Verifying…" : "Download master"}
          </button>
          {!result.approved && (review !== undefined || proof.blockers.length > 0) && (
            <button onClick={() => onRevise(result.blockers.join("\n"))}>
              <CircleAlert size={15} /> Send notes to Director <ArrowUpRight size={14} />
            </button>
          )}
        </aside>
      </div>
    </dialog>
  );
}
