"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  FileJson,
  Film as FilmIcon,
  Layers3,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import type { PlayerRef } from "@remotion/player";
import {
  BLOCKS,
  BriefSchema,
  DEMO_FILM,
  DIMENSIONS,
  FilmSchema,
  THEMES,
  filmDuration,
  makeStory,
  timeline,
  type Film,
  type Brief,
} from "@/features/films/schema";
import { compareRuns, makeDeliveryRecord } from "@/features/films/delivery";
import { importTrace, SAMPLE_TRACE } from "@/features/films/trace";
import { downloadFile, loadDraft, saveDraft } from "@/features/films/storage";
import { FeatureFilm } from "@/features/films/FeatureFilm";
const FilmPlayer = dynamic(() => import("./FilmPlayer").then((m) => m.FilmPlayer), { ssr: false });

type Tab = "brief" | "source" | "scenes";
export function FilmStudio() {
  const [film, setFilm] = useState<Film>(DEMO_FILM);
  const [tab, setTab] = useState<Tab>("source");
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState("Opening draft…");
  const [sourceText, setSourceText] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [quality, setQuality] = useState<"balanced" | "quality">("balanced");
  const [ai, setAi] = useState(false);
  const [selected, setSelected] = useState(0);
  const baselineInput = useRef<HTMLInputElement>(null);
  const player = useRef<PlayerRef>(null);
  const abort = useRef<AbortController | null>(null);
  const sourceInput = useRef<HTMLInputElement>(null);
  const projectInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let active = true;
    loadDraft()
      .then((d) => {
        if (active && d) setFilm(d);
      })
      .catch(() => {
        if (active)
          setMessage("Browser storage is unavailable. Download your project to keep a copy.");
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    fetch("/api/films/direct")
      .then((r) => r.json())
      .then((d) => {
        if (active) setAi(d.available);
      })
      .catch(() => {});
    return () => {
      active = false;
      abort.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => {
      setSaved("Saving…");
      saveDraft(film)
        .then(() => setSaved("Saved on this device"))
        .catch(() => setSaved("Not saved · download a project copy"));
    }, 500);
    return () => clearTimeout(timer);
  }, [film, loaded]);
  function updateBrief(key: keyof Brief, value: string) {
    setFilm((f) => ({ ...f, reviewed: false, brief: { ...f.brief, [key]: value } }));
  }
  function compose() {
    const valid = BriefSchema.safeParse(film.brief);
    if (!valid.success) {
      setMessage(valid.error.issues[0].message + ": " + valid.error.issues[0].path.join("."));
      return;
    }
    setFilm((f) => ({ ...f, story: makeStory(valid.data), reviewed: false }));
    setTab("scenes");
    setMessage(
      "Your six-scene cut is ready. Edit the copy and review the source before exporting.",
    );
    player.current?.seekTo(0);
  }
  async function direct() {
    if (!film.reviewed) {
      setTab("source");
      setMessage("Review the source and check the confirmation before sending it to OpenAI.");
      return;
    }
    setBusy(true);
    setMessage("");
    const controller = new AbortController();
    abort.current = controller;
    try {
      const res = await fetch("/api/films/direct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief: film.brief, trace: film.trace, quality, reviewed: true }),
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFilm((f) => FilmSchema.parse({ ...f, story: data.story, reviewed: false }));
      setTab("scenes");
      setMessage(`Directed with ${data.model}. Review the new wording before export.`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Direction failed. Your draft is safe.");
    } finally {
      setBusy(false);
    }
  }
  async function readJson(file: File | undefined, project = false) {
    if (!file) return;
    if (file.size > (project ? 10000000 : 30000)) {
      setMessage("This file is too large.");
      return;
    }
    try {
      const data = JSON.parse(await file.text());
      if (project) {
        setFilm({ ...FilmSchema.parse(data), reviewed: false });
        setMessage("Project restored. Review its source before exporting.");
      } else {
        const trace = importTrace(data);
        setFilm((f) => ({ ...f, trace, reviewed: false }));
        setMessage(
          "Source imported. Common email and key patterns were removed. Review all remaining fields.",
        );
      }
    } catch (e) {
      setMessage(
        e instanceof Error && e.name === "ZodError"
          ? "This file does not match the VibeFrames schema. Download the sample JSON for the expected format."
          : "Could not read this JSON file.",
      );
    }
  }
  async function readBaseline(file: File | undefined) {
    if (!file) return;
    if (file.size > 30000) {
      setMessage("Choose a previous source under 30 KB.");
      return;
    }
    try {
      const previousTrace = importTrace(JSON.parse(await file.text()));
      setFilm((f) => ({
        ...f,
        previousTrace,
        reviewed: false,
        story: {
          ...f.story,
          scenes: f.story.scenes.map((s, i) =>
            i === 3 ? { ...s, block: "changes", duration: 180 } : s,
          ),
        },
      }));
      setMessage(
        "Previous source added. Scene 4 now shows recorded differences. IDs must refer to the same events across both runs.",
      );
    } catch {
      setMessage(
        "Could not import this previous run. Use the same normalized JSON format as the current source.",
      );
    }
  }
  async function deliveryRecord() {
    try {
      const record = await makeDeliveryRecord(film);
      downloadFile(
        new Blob([JSON.stringify(record, null, 2)], { type: "application/json" }),
        "vibeframes-delivery-record.json",
      );
      setMessage(
        "Delivery record downloaded. Fingerprints identify the source and film configuration, not independently verified outcomes.",
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not create delivery record.");
    }
  }
  async function addImage(file: File | undefined) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 8000000) {
      setMessage("Choose a PNG, JPEG, or WebP under 8 MB.");
      return;
    }
    try {
      const image = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();
      const src = canvas.toDataURL("image/jpeg", 0.86);
      setFilm((f) =>
        FilmSchema.parse({ ...f, images: [...f.images, src].slice(-3), reviewed: false }),
      );
      setMessage("Screenshot added. Choose Product stage or Focus lens in a scene to use it.");
    } catch {
      setMessage("That image could not be opened.");
    }
  }
  async function exportVideo() {
    if (!film.reviewed) {
      setTab("source");
      setMessage("Review the source and scene copy before export.");
      return;
    }
    const parsed = FilmSchema.safeParse(film);
    if (!parsed.success) {
      setMessage("Check the scene copy lengths and brief before exporting.");
      return;
    }
    const controller = new AbortController();
    abort.current = controller;
    setProgress(0);
    setMessage("");
    player.current?.pause();
    try {
      const { renderMediaOnWeb, canRenderMediaOnWeb } = await import("@remotion/web-renderer");
      const composition = {
        id: "WorkflowFilm",
        component: FeatureFilm,
        durationInFrames: filmDuration(film),
        fps: 30,
        ...DIMENSIONS[film.frame],
        defaultProps: { film },
      };
      const size = DIMENSIONS[film.frame];
      const mp4 = await canRenderMediaOnWeb({
        ...size,
        muted: true,
        container: "mp4",
        videoCodec: "h264",
      });
      const container = mp4.canRender ? ("mp4" as const) : ("webm" as const);
      const videoCodec = mp4.canRender ? ("h264" as const) : ("vp8" as const);
      if (!mp4.canRender) {
        const fallback = await canRenderMediaOnWeb({ ...size, muted: true, container, videoCodec });
        if (!fallback.canRender) {
          setProgress(-1);
          setMessage(
            "Browser rendering is unavailable. Trying this installation’s native MP4 renderer…",
          );
          const response = await fetch("/api/films/render", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(film),
            signal: controller.signal,
          });
          if (!response.ok) {
            const error = await response.json();
            throw new Error(
              typeof error.error === "string"
                ? error.error
                : "The render server could not finish. Please retry or use the project CLI renderer.",
            );
          }
          downloadFile(await response.blob(), "workflow-film-draft.mp4");
          setMessage("Draft saved. Run pnpm evaluate with your reviewed project and draft before release.");
          return;
        }
        setMessage("This browser exports WebM. For MP4, use the project CLI renderer.");
      }
      const result = await renderMediaOnWeb({
        composition,
        inputProps: { film },
        container,
        videoCodec,
        videoBitrate: "high",
        signal: controller.signal,
        onProgress: (p) => setProgress(Math.round(p.progress * 100)),
      });
      downloadFile(
        await result.getBlob(),
        `${film.brief.product.replace(/[^a-z0-9]/gi, "-")}-workflow-${film.frame}-draft.${container}`,
      );
      setMessage(`${container.toUpperCase()} draft saved. Run pnpm evaluate with the reviewed project and draft before release.`);
    } catch (e) {
      setMessage(
        controller.signal.aborted
          ? "Export cancelled. Your draft is safe."
          : e instanceof Error
            ? e.message
            : "Export failed. Please retry.",
      );
    } finally {
      setProgress(null);
    }
  }
  const current = film.story.scenes[selected];
  return (
    <div className="vf-app">
      <header className="vf-app-header">
        <Link href="/" className="vf-wordmark">
          <span className="vf-symbol">◒</span> vibeframes
          <span className="vf-edition">/ studio</span>
        </Link>
        <span className="vf-save">
          <span />
          {saved}
        </span>
        <div className="vf-header-actions">
          <button
            className="vf-quiet"
            onClick={() =>
              downloadFile(
                new Blob([JSON.stringify(film, null, 2)], { type: "application/json" }),
                "vibeframes-project.json",
              )
            }
          >
            <FileJson size={15} /> Project
          </button>
          <button
            className="vf-button vf-small"
            onClick={exportVideo}
            disabled={progress !== null || busy}
          >
            <Download size={15} />{" "}
            {progress === null ? "Render draft" : progress < 0 ? "Rendering…" : `${progress}%`}
          </button>
        </div>
      </header>
      <div className="vf-studio-grid">
        <aside className="vf-panel">
          <div className="vf-panel-title">
            <span className="vf-kicker">THE DIRECTOR’S DESK</span>
            <h1>Make the work visible.</h1>
            <p>One run. A story your client can follow.</p>
          </div>
          <div className="vf-tabs" role="tablist" aria-label="Film editor">
            {(["source", "brief", "scenes"] as Tab[]).map((t, i) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
                {`0${i + 1}`} {t}
              </button>
            ))}
          </div>
          <div className="vf-panel-body">
            {tab === "source" && (
              <>
                <div className="vf-section-label">
                  THE MATERIAL{" "}
                  <button onClick={() => sourceInput.current?.click()}>
                    <Upload size={14} /> Import JSON
                  </button>
                </div>
                <input
                  ref={sourceInput}
                  type="file"
                  accept="application/json,.json"
                  hidden
                  onChange={(e) => {
                    readJson(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <div className="vf-source-intro">
                  <span className="vf-pill">
                    {film.trace.isDemo ? "Illustrative sample" : "Imported source"}
                  </span>
                  <h2>{film.trace.title}</h2>
                  <p>{film.trace.source}</p>
                </div>
                <div className="vf-events">
                  {film.trace.steps.map((s) => (
                    <details key={s.id} className="vf-event">
                      <summary>
                        <span className={`vf-event-dot ${s.status}`}>
                          {s.status === "success" ? <Check size={12} /> : "!"}
                        </span>
                        <span>
                          {s.label}
                          <small>
                            {s.kind} · {s.durationMs.toLocaleString()} ms
                          </small>
                        </span>
                        <ChevronRight size={14} />
                      </summary>
                      <p>{s.detail}</p>
                      <code>{s.evidence || "No evidence reference"}</code>
                      <p>Source reports: {s.status}</p>
                    </details>
                  ))}
                </div>
                <button
                  className="vf-text-link"
                  onClick={() =>
                    downloadFile(
                      new Blob([JSON.stringify(SAMPLE_TRACE, null, 2)], {
                        type: "application/json",
                      }),
                      "vibeframes-trace-example.json",
                    )
                  }
                >
                  Download the import format <ArrowUpRight size={14} />
                </button>
                <details className="vf-paste">
                  <summary>Paste a workflow JSON</summary>
                  <label className="vf-field">
                    Normalized events
                    <textarea
                      rows={7}
                      value={sourceText}
                      maxLength={30000}
                      onChange={(e) => setSourceText(e.target.value)}
                      placeholder="Paste JSON using the sample format"
                    />
                  </label>
                  <button
                    className="vf-button vf-secondary vf-full"
                    disabled={!sourceText.trim()}
                    onClick={() => {
                      try {
                        const trace = importTrace(JSON.parse(sourceText));
                        setFilm((f) => ({ ...f, trace, reviewed: false }));
                        setSourceText("");
                        setMessage("Source applied. Review the events and scene copy.");
                      } catch {
                        setMessage(
                          "Invalid source. Use the sample JSON format with 2–8 events and unique IDs.",
                        );
                      }
                    }}
                  >
                    Apply source
                  </button>
                </details>
                <div className="vf-baseline">
                  <div className="vf-section-label">WHAT CHANGED?</div>
                  <p className="vf-help">Compare two supplied runs using stable event IDs.</p>
                  <input
                    ref={baselineInput}
                    type="file"
                    accept=".json"
                    hidden
                    onChange={(e) => {
                      readBaseline(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  <button
                    className="vf-button vf-secondary vf-full"
                    onClick={() => baselineInput.current?.click()}
                  >
                    Import previous run
                  </button>
                  {film.previousTrace && (
                    <>
                      <p className="vf-help">
                        {film.previousTrace.title} ·{" "}
                        {compareRuns(film.previousTrace, film.trace).length} event differences
                      </p>
                      <button
                        className="vf-text-link"
                        onClick={() =>
                          setFilm((f) => ({ ...f, previousTrace: null, reviewed: false }))
                        }
                      >
                        Remove previous run
                      </button>
                    </>
                  )}
                </div>
                <div className="vf-review">
                  <label>
                    <input
                      type="checkbox"
                      checked={film.reviewed}
                      onChange={(e) => setFilm((f) => ({ ...f, reviewed: e.target.checked }))}
                    />
                    <span>
                      I reviewed the events and scene copy, and removed private information.
                    </span>
                  </label>
                  <p>
                    Sources report outcomes; VibeFrames does not independently verify them. Review
                    again after edits.
                  </p>
                </div>
                <button className="vf-text-link" onClick={deliveryRecord}>
                  <FileJson size={14} /> Download delivery record
                </button>
                <p className="vf-help">
                  Reviewed project, source fingerprints, and scene bindings.
                </p>
                <div className="vf-section-label">
                  SCREENSHOTS <span>Optional · up to 3</span>
                </div>
                <input
                  ref={imageInput}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={(e) => {
                    addImage(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <div className="vf-assets">
                  {film.images.map((src, i) => (
                    <div key={i}>
                      <Image
                        src={src}
                        alt={`Screenshot ${i + 1}`}
                        width={96}
                        height={72}
                        unoptimized
                      />
                      <button
                        aria-label={`Remove screenshot ${i + 1}`}
                        onClick={() =>
                          setFilm((f) => ({
                            ...f,
                            reviewed: false,
                            images: f.images.filter((_, j) => i !== j),
                          }))
                        }
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  {film.images.length < 3 && (
                    <button onClick={() => imageInput.current?.click()} aria-label="Add screenshot">
                      <Plus size={20} />
                    </button>
                  )}
                </div>
              </>
            )}
            {tab === "brief" && (
              <>
                <div className="vf-section-label">GIVE THE RUN CONTEXT</div>
                {(
                  [
                    ["product", "Brand or agency", 32],
                    ["feature", "What should the client understand?", 64],
                    ["audience", "Who is watching?", 100],
                    ["before", "Opening hook", 64],
                    ["after", "Main takeaway", 64],
                    ["cta", "Closing invitation", 40],
                    ["url", "Display URL (optional)", 100],
                  ] as const
                ).map(([key, label, max]) => (
                  <label className="vf-field" key={key}>
                    {label}
                    <input
                      value={film.brief[key]}
                      maxLength={max}
                      onChange={(e) => updateBrief(key, e.target.value)}
                    />
                  </label>
                ))}
                <label className="vf-field">
                  Context and boundaries
                  <textarea
                    value={film.brief.details}
                    maxLength={1600}
                    rows={4}
                    onChange={(e) => updateBrief("details", e.target.value)}
                  />
                </label>
                <button className="vf-button vf-full" onClick={compose}>
                  <FilmIcon size={16} /> Compose film <ArrowUpRight size={16} />
                </button>
                <p className="vf-help">Uses your words and our choreography. No model call.</p>
                <div className="vf-ai-box">
                  <div>
                    <Sparkles size={16} />
                    <b>Give it an editorial pass</b>
                  </div>
                  <p>
                    OpenAI shapes the story from your reviewed source. Screenshots stay in your
                    browser.
                  </p>
                  <select
                    aria-label="OpenAI model quality"
                    value={quality}
                    onChange={(e) => setQuality(e.target.value as typeof quality)}
                  >
                    <option value="balanced">GPT-6.1 Sol · balanced</option>
                    <option value="quality">GPT-6 Astra · highest quality</option>
                  </select>
                  <button
                    className="vf-button vf-secondary vf-full"
                    disabled={!ai || busy}
                    onClick={direct}
                  >
                    {busy ? <Loader2 className="vf-spin" size={16} /> : <Sparkles size={16} />}
                    {busy ? "Directing…" : ai ? "Direct with OpenAI" : "OpenAI not connected"}
                  </button>
                </div>
              </>
            )}
            {tab === "scenes" && (
              <>
                <div className="vf-section-label">
                  OPENING ANGLE <span>3 cuts, one source</span>
                </div>
                <div className="vf-hooks">
                  {film.story.hooks.map((hook, i) => (
                    <button
                      key={i}
                      className={film.hook === i ? "active" : ""}
                      onClick={() => {
                        setFilm((f) => ({ ...f, hook: i, reviewed: false }));
                        player.current?.seekTo(0);
                      }}
                    >
                      <span>0{i + 1}</span>
                      {hook}
                      {film.hook === i && <Check size={14} />}
                    </button>
                  ))}
                </div>
                <label className="vf-field">
                  Selected opening
                  <input
                    maxLength={64}
                    value={film.story.hooks[film.hook]}
                    onChange={(e) =>
                      setFilm((f) => ({
                        ...f,
                        reviewed: false,
                        story: {
                          ...f.story,
                          hooks: f.story.hooks.map((h, i) => (i === f.hook ? e.target.value : h)),
                        },
                      }))
                    }
                  />
                </label>
                <div className="vf-section-label">
                  SCENE {selected + 1} <span>{BLOCKS[current.block].name}</span>
                </div>
                <label className="vf-field">
                  Motion block
                  <select
                    value={current.block}
                    onChange={(e) =>
                      setFilm((f) => ({
                        ...f,
                        reviewed: false,
                        story: {
                          ...f.story,
                          scenes: f.story.scenes.map((s, i) =>
                            i === selected ? { ...s, block: e.target.value as typeof s.block } : s,
                          ),
                        },
                      }))
                    }
                  >
                    {Object.entries(BLOCKS).map(([id, block]) => (
                      <option key={id} value={id}>
                        {block.name}
                      </option>
                    ))}
                  </select>
                </label>
                {current.block !== "trace" &&
                  current.block !== "evidence" &&
                  current.block !== "changes" &&
                  (
                    [
                      ["eyebrow", 40],
                      ["headline", 64],
                      ["body", 120],
                    ] as const
                  ).map(([key, max]) => (
                    <label className="vf-field" key={key}>
                      {key}
                      <textarea
                        rows={2}
                        maxLength={max}
                        value={current[key]}
                        onChange={(e) =>
                          setFilm((f) => ({
                            ...f,
                            reviewed: false,
                            story: {
                              ...f.story,
                              scenes: f.story.scenes.map((s, i) =>
                                i === selected ? { ...s, [key]: e.target.value } : s,
                              ),
                            },
                          }))
                        }
                      />
                    </label>
                  ))}
                <label className="vf-field">
                  Scene length · {(current.duration / 30).toFixed(1)}s
                  <input
                    type="range"
                    min={60}
                    max={180}
                    step={15}
                    value={current.duration}
                    onChange={(e) =>
                      setFilm((f) => ({
                        ...f,
                        story: {
                          ...f.story,
                          scenes: f.story.scenes.map((s, i) =>
                            i === selected ? { ...s, duration: +e.target.value } : s,
                          ),
                        },
                      }))
                    }
                  />
                </label>
                <p className="vf-help">
                  Action trail and outcome receipt use the imported events directly. Their wording
                  cannot be invented by the director.
                </p>
              </>
            )}
          </div>
          <div className="vf-panel-foot">
            <button onClick={() => projectInput.current?.click()}>
              <Upload size={14} /> Open project
            </button>
            <input
              type="file"
              accept=".json"
              hidden
              ref={projectInput}
              onChange={(e) => {
                readJson(e.target.files?.[0], true);
                e.target.value = "";
              }}
            />
            <button
              onClick={() => {
                if (
                  window.confirm(
                    "Replace this draft with the sample? Download your project first if you want to keep it.",
                  )
                ) {
                  setFilm(DEMO_FILM);
                  setMessage("");
                }
              }}
            >
              <RotateCcw size={14} /> Reset sample
            </button>
          </div>
        </aside>
        <main className="vf-workspace">
          <div className="vf-workspace-top">
            <div>
              <span className="vf-kicker">WORKFLOW FILM</span>
              <h2>
                {film.brief.product} <span>/</span> {film.trace.title}
              </h2>
            </div>
            <span className="vf-pill">
              {film.trace.isDemo ? "Sample source" : `${film.trace.steps.length} source events`}
            </span>
          </div>
          <div className="vf-canvas">
            <div className={`vf-player-wrap ${film.frame}`}>
              <FilmPlayer film={film} playerRef={player} />
            </div>
          </div>
          <div className="vf-toolbar">
            <div className="vf-format" aria-label="Video format">
              {(
                [
                  ["landscape", "16:9"],
                  ["portrait", "9:16"],
                  ["square", "1:1"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  className={film.frame === key ? "active" : ""}
                  onClick={() => setFilm((f) => ({ ...f, frame: key }))}
                >
                  {label}
                </button>
              ))}
            </div>
            <span>
              {(filmDuration(film) / 30).toFixed(1)}s <span className="vf-dim">/</span> 30 fps{" "}
              <span className="vf-dim">/</span> {DIMENSIONS[film.frame].width} ×{" "}
              {DIMENSIONS[film.frame].height}
            </span>
            <div className="vf-swatches">
              {Object.entries(THEMES).map(([id, t]) => (
                <button
                  key={id}
                  title={t.name}
                  aria-label={`${t.name} theme`}
                  aria-pressed={film.style === id}
                  onClick={() => setFilm((f) => ({ ...f, style: id as Film["style"] }))}
                  style={{
                    background: t.bg,
                    borderColor: film.style === id ? t.ink : "transparent",
                    color: t.ink,
                  }}
                >
                  {film.style === id && <Check size={12} />}
                </button>
              ))}
            </div>
          </div>
          <div className="vf-timeline-heading">
            <span>
              <Layers3 size={14} /> YOUR STORY, SCENE BY SCENE
            </span>
            <span>Click a scene to edit</span>
          </div>
          <div className="vf-timeline">
            {timeline(film.story).map((scene, i) => (
              <button
                key={i}
                className={selected === i ? "active" : ""}
                onClick={() => {
                  setSelected(i);
                  setTab("scenes");
                  player.current?.pause();
                  player.current?.seekTo(scene.from + 20);
                }}
              >
                <div className={`vf-scene-art art-${scene.block}`}>
                  <span>{["Aa", "↳", "▤", "⇄", "≡", "↗"][i]}</span>
                  <small>0{i + 1}</small>
                </div>
                <b>{BLOCKS[scene.block].name}</b>
                <span>{(scene.duration / 30).toFixed(1)}s</span>
              </button>
            ))}
          </div>
          {progress !== null && (
            <div className="vf-export-status" role="status">
              <Loader2 size={18} className="vf-spin" />
              <div>
                <b>Rendering your film{progress >= 0 ? ` · ${progress}%` : ""}</b>
                <p>Keep this tab open while your video renders.</p>
              </div>
              <button onClick={() => abort.current?.abort()}>Cancel</button>
              <progress value={progress < 0 ? undefined : progress} max={100} />
            </div>
          )}
          {message && (
            <div className="vf-notice" role="status">
              <span>{message}</span>
              <button onClick={() => setMessage("")} aria-label="Dismiss message">
                <X size={16} />
              </button>
            </div>
          )}
          <div className="vf-workspace-note">
            <CheckCircle2 size={14} />
            <span>Source-bound blocks. Editable story. No invented tool calls.</span>
            <Link href="/">
              About VibeFrames <ArrowUpRight size={13} />
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
