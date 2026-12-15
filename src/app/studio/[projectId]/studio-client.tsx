"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  CloudCheck,
  ChevronDown,
  Clapperboard,
  Download,
  FileText,
  FolderOpen,
  SlidersHorizontal,
  Palette,
  Plus,
  Redo2,
  Undo2,
  Terminal,
  ScanEye,
  PanelsTopLeft,
  Settings2,
  Cpu,
  Layers,
  Focus,
  Film,
  Command,
  ChevronRight,
  CircleAlert,
} from "lucide-react";
import { toast } from "sonner";
import type { PlayerRef } from "@remotion/player";
import { totalFrames } from "@/harness/composition/mutations";
import type { Composition } from "@/harness/composition/schema";
import type { BrandKit } from "@/harness/brand/schema";
import { useExport, type ReviewTake } from "@/harness/react/use-export";
import {
  applyProposal,
  compilePrompt,
  project,
  modelFor,
  localEdit,
  pad,
  storyboard,
  studies,
  freshBoard,
  heading,
  type Model,
  type Project,
} from "@/harness/studio";
import { useProject, recentProjects } from "@/components/studio/use-project";
import { Session } from "@/components/studio/Session";
import { Stage, Still } from "@/components/studio/Stage";
import {
  Brief,
  Brand,
  Shot,
  Board,
  Models,
  Modal,
  Prompt,
  Busy,
} from "@/components/studio/Editors";
import { LocalDirector } from "@/components/local/LocalDirector";
import { Screening } from "@/components/studio/Screening";
import { DEFAULT_PALETTE } from "@/remotion/palettes";
import { preflight } from "@/quality/policy";
import { FLOOR } from "@/quality/policy";

const tabs = { Director: Clapperboard, Brief: FileText, Brand: Palette };
type Tab = keyof typeof tabs | "Shot";
type Dialog = "session" | "models" | "prompt" | "projects" | "cli" | "help";
type Pending = { next: Project; reason: string; source: string };
const err = (e: unknown) => toast.error(e instanceof Error ? e.message : "Please retry.");
function sameShot(a: Composition, b: Composition, i: number) {
  return JSON.stringify(a.clips[i]) === JSON.stringify(b.clips[i]);
}
function mark(cut: Composition, i: number) {
  const shot = cut.clips[i] ?? cut.clips[0];
  return shot.from + Math.floor(shot.durationInFrames * 0.55);
}
function Logo() {
  return (
    <svg width="24" height="24" viewBox="0 0 26 26" fill="currentColor" aria-hidden>
      <path d="M0 4h6.4l6.4 18H6.4zM8.2 4h6.4l2.25 6.4-3.15 9zm8.6 0H26l-8 18h-3.2l4.35-12z" />
    </svg>
  );
}
function Projects({
  open,
  cli,
  close,
  projectId,
  session,
}: {
  session: () => void;
  open: (title: keyof typeof studies) => void;
  cli: () => void;
  close: () => void;
  projectId: string;
}) {
  const [list] = useState(recentProjects);
  return (
    <Modal title="Your films" close={close}>
      <div className="fields">
        <Link prefetch={false} href="/studio" className="solid">
          <Plus size={15} /> New project
        </Link>
        {list.length > 0 && (
          <div>
            <strong>Recent projects</strong>
            {list.map((x) => (
              <a key={x.id} href={"/studio/" + x.id} className="recent">
                <Film size={15} />
                {x.title || "Untitled film"}
                <span className="grow" />
                {x.id === projectId ? "Current" : <ChevronRight size={14} />}
              </a>
            ))}
          </div>
        )}
        <div>
          <strong>Try a study in this project</strong>
          <div className="studies">
            {(Object.keys(studies) as (keyof typeof studies)[]).map((name) => (
              <button key={name} onClick={() => open(name)}>
                <Still cut={studies[name]} s={studies[name].clips[0]} />
                {name}
              </button>
            ))}
          </div>
        </div>
        <button className="sub" onClick={session}>
          <Clapperboard size={15} /> Full Director session
        </button>
        <button className="sub" onClick={cli}>
          <Terminal size={15} /> Continue with a coding agent
        </button>
      </div>
    </Modal>
  );
}
export function StudioClient({
  projectId,
  initialComposition,
  initialKit,
}: {
  projectId: string;
  initialComposition: Composition;
  initialKit: BrandKit;
}) {
  const [initial] = useState(() => project(initialComposition, initialKit));
  const {
    now: p,
    change,
    undo,
    redo,
    hasUndo,
    hasRedo,
    status,
    flush,
    problem,
  } = useProject(projectId, initial, !initialComposition.clips.length || !initialKit.studio);
  const [tab, setTab] = useState<Tab>("Director"),
    [modal, setModal] = useState<Dialog>();
  const [index, setIndex] = useState(0),
    [single, setSingle] = useState(false);
  const [pending, setPending] = useState<Pending>(),
    [before, setBefore] = useState(false);
  const [input, setInput] = useState(""),
    [model, setModel] = useState<Model>();
  useEffect(() => {
    let live = true;
    window.vibeMac
      ?.load()
      .then((saved) => {
        if (live && saved) setModel(saved);
      })
      .catch(() => toast.error("Unlock your Mac login keychain to restore your model."));
    return () => {
      live = false;
    };
  }, []);
  const [running, setRunning] = useState(false),
    [usage, setUsage] = useState({ requests: 0, tokens: 0 });
  const [screen, setScreen] = useState(false);
  const [take, setTake] = useState<{ value: ReviewTake; project: Project }>();
  const { run, exporting } = useExport(projectId);
  const player = useRef<PlayerRef>(null);
  const inputBox = useRef<HTMLTextAreaElement>(null);
  const current = take?.project === p ? take.value : undefined;
  const cut = pending && !before ? pending.next.cut : p.cut,
    info = p.kit.studio;
  const active = Math.min(index, cut.clips.length - 1);
  const selected = cut.clips[active];
  const id = single ? p.cut.clips[active]?.id : undefined;
  const busy = running || exporting,
    locked = busy || !!pending;
  const edit = (cut: Composition, group?: string) => change({ ...p, cut }, group);
  const go = (i: number, next = cut) => {
    const at = mark(next, i);
    player.current?.pause();
    if (totalFrames(next) !== totalFrames(cut))
      requestAnimationFrame(() => player.current?.seekTo(at));
    else player.current?.seekTo(at);
    setIndex(i);
  };
  const inspect = (i: number) => {
    go(i);
    setTab("Shot");
  };
  const open = (name: Dialog) => {
    player.current?.pause();
    setModal(name);
  };
  const close = () => setModal(undefined);
  const director = () => setTab("Director");
  const setPrompt = (note: string) => {
    setInput(note);
    setTimeout(() => inputBox.current?.focus(), 10);
  };
  function propose(next: Project, reason: string, source: string) {
    if (JSON.stringify(next) === JSON.stringify(p))
      return toast.info("The cut already matches this direction.");
    player.current?.pause();
    setBefore(false);
    setPending({ next, reason, source });
    director();
    close();
    const changed = next.cut.clips.findIndex((_, i) => !sameShot(p.cut, next.cut, i));
    go(Math.max(0, changed), next.cut);
  }
  function finish(accept: boolean) {
    const destination = accept && pending ? pending.next.cut : p.cut;
    if (destination !== cut) go(Math.min(active, destination.clips.length - 1), destination);
    if (accept && pending) {
      change(pending.next);
      setInput("");
      toast.success("Applied to your cut.", { duration: 1500 });
    }
    setPending(undefined);
    setBefore(false);
    player.current?.pause();
  }
  async function direct(mode: "edit" | "board" | "review" = "edit", text = input) {
    if (locked) return;
    const newBoard = mode === "board",
      review = mode === "review";
    const note = review
      ? "Inspect the supplied frame or frames against the brand, legibility and brief. Propose one evidence-based improvement."
      : newBoard
        ? "Write a cohesive four-shot film from the brief. Replace the heading in every shot. End with the brand or call to action."
        : text.trim();
    if (!note) return;
    try {
      if (mode === "edit") {
        const result = localEdit(p.cut, note, id);
        if (result) return propose({ ...p, cut: result }, note, "Local tools");
      }
      if (!model) {
        if (newBoard)
          return propose(
            { ...p, cut: storyboard(p.cut, info) },
            "Four lines, timed to the Offset score.",
            "Local storyboard",
          );
        open("models");
        return;
      }
      setRunning(true);
      player.current?.pause();
      await flush();
      const scope = newBoard ? undefined : id;
      const res = await fetch("/api/director", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          settings: model,
          note,
          id: scope,
          newBoard,
          take: review ? current?.id : undefined,
        }),
      });
      const data = await res.json();
      setUsage((u) => ({ requests: u.requests + 1, tokens: u.tokens + (data.tokens ?? 0) }));
      if (!res.ok) throw Error(data.error);
      const result = applyProposal(newBoard ? freshBoard(p) : p.cut, data.proposal, scope);
      if (
        newBoard &&
        (data.proposal.changes.length !== 4 ||
          !data.proposal.changes.every((c: { heading?: string }) => c.heading))
      )
        throw Error("The model returned an incomplete storyboard. Try a more specific brief.");
      propose({ ...p, cut: result }, data.proposal.reason, data.model);
    } catch (e) {
      err(e);
    } finally {
      setRunning(false);
    }
  }
  const render = async () => {
    player.current?.pause();
    if (current) {
      setScreen(true);
      return;
    }
    try {
      const issue = preflight(p.cut)[0];
      if (issue) throw Error(issue);
      setRunning(true);
      await flush();
      const value = await run(DEFAULT_PALETTE.id);
      setTake({ value, project: p });
      setScreen(true);
    } catch (e) {
      err(e);
    } finally {
      setRunning(false);
    }
  };
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        modal ||
        screen ||
        locked ||
        (e.target instanceof HTMLElement &&
          e.target.closest("input,textarea,select,[contenteditable]"))
      )
        return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        player.current?.toggle();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        const p = player.current;
        if (!p) return;
        p.pause();
        p.seekTo(
          Math.min(
            totalFrames(cut) - 1,
            Math.max(
              0,
              p.getCurrentFrame() + (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 10 : 1),
            ),
          ),
        );
      } else if (e.key === "?" && !e.metaKey) {
        player.current?.pause();
        setModal("help");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [modal, screen, locked, undo, redo, cut]);
  useEffect(() =>
    window.vibeMac?.onCommand((action) => {
      if (action === "save") {
        void flush()
          .then(() => toast.success("Saved on this Mac."))
          .catch(err);
        return;
      }
      if (locked || modal || screen) return;
      if (action === "new") {
        void flush()
          .then(() => location.assign("/studio"))
          .catch(err);
        return;
      }
      if (action === "render") {
        void render();
        return;
      }
      if (action === "Brief" || action === "Brand" || action === "Director") setTab(action);
      else open(action);
    }),
  );
  const route = model ? modelFor(model, id) : "Local tools";
  const canInk = cut.clips.every((c) => c.block === "Offset" || c.block === "OpticalStudy");
  const suggestion = selected.props.accent === "#264fe5" ? "Use vermilion" : "Use cobalt";
  return (
    <>
      {current && (
        <Screening
          key={current.id}
          take={current}
          open={screen}
          onClose={() => setScreen(false)}
          onRevise={(note) => {
            setScreen(false);
            director();
            setSingle(false);
            setPrompt(note.slice(0, 1600));
          }}
        />
      )}
      <div className="desk">
        <header className="top">
          <Link
            onClick={(e) => {
              if (busy || status === "Saving…" || problem) {
                e.preventDefault();
                void flush();
                toast.info("Finish saving your changes before leaving.");
              }
            }}
            className="identity"
            href="/"
            aria-label="VibeFrames home"
          >
            <Logo />
            <span>VibeFrames</span>
          </Link>
          <i className="slash">/</i>
          <button
            className="project-name"
            title="Projects and studies"
            disabled={locked}
            onClick={() => {
              void flush()
                .then(() => open("projects"))
                .catch(err);
            }}
          >
            <span>{info.title || "Untitled film"}</span>
            <ChevronDown size={13} />
          </button>
          <button
            className={"saved " + (problem ? "failed" : "")}
            title={problem || "Project status"}
            disabled={!problem}
            onClick={() => void flush()}
          >
            {problem ? <CircleAlert size={14} /> : <CloudCheck size={15} />} {status}
          </button>
          <div className="grow" />
          <div className="history">
            <button className="icon" disabled={locked || !hasUndo} onClick={undo} title="Undo">
              <Undo2 size={16} />
            </button>
            <button className="icon" disabled={locked || !hasRedo} onClick={redo} title="Redo">
              <Redo2 size={16} />
            </button>
          </div>
          <div className="split" />
          <button title="Shortcuts and tools" className="icon help" onClick={() => open("help")}>
            <Command size={16} />
          </button>
          <button
            className="settings"
            disabled={busy}
            title="Model settings"
            onClick={() => open("models")}
          >
            <Settings2 size={16} />
            <span>{model ? model.provider : "Connect model"}</span>
          </button>
          <button
            className="solid render"
            title={"Render and review · " + FLOOR + " minimum"}
            disabled={locked}
            onClick={render}
          >
            {exporting ? <Busy /> : current ? <ScanEye size={15} /> : <Download size={15} />}{" "}
            {exporting ? "Rendering…" : current ? "Review" : "Render"}
            <span>{!exporting && !current ? " for review" : ""}</span>
          </button>
        </header>
        <Stage
          player={player}
          initialFrame={mark(initial.cut, 0)}
          cut={cut}
          locked={locked}
          onSelect={setIndex}
          onEdit={edit}
          inspect={(i) => {
            if (!locked) inspect(i);
          }}
        />
        <aside className="rail">
          <nav className="panes" aria-label="Studio panels">
            {(Object.keys(tabs) as (keyof typeof tabs)[]).map((name) => {
              const Icon = tabs[name];
              return (
                <button
                  key={name}
                  disabled={locked}
                  aria-pressed={name === tab || (tab === "Shot" && name === "Director")}
                  onClick={() => setTab(name)}
                >
                  <Icon size={15} />
                  {name}
                </button>
              );
            })}
          </nav>
          {pending ? (
            <div className="proposal">
              <div className="rail-body">
                <div className="row">
                  <h2>Review changes</h2>
                  <small>{pending.source}</small>
                </div>
                <p>{pending.reason}</p>
                <div className="selector">
                  <button
                    aria-pressed={before}
                    onClick={() => {
                      go(Math.min(active, p.cut.clips.length - 1), p.cut);
                      setBefore(true);
                    }}
                  >
                    Before
                  </button>
                  <button
                    aria-pressed={!before}
                    onClick={() => {
                      go(Math.min(active, pending.next.cut.clips.length - 1), pending.next.cut);
                      setBefore(false);
                    }}
                  >
                    After
                  </button>
                </div>
                {pending.next.cut.clips.map((shot, i) => {
                  const prev = p.cut.clips[i];
                  return sameShot(p.cut, pending.next.cut, i) ? null : (
                    <button
                      className="diff"
                      key={shot.id}
                      disabled={before && !prev}
                      onClick={() => go(i)}
                    >
                      <Still s={shot} cut={pending.next.cut} />
                      <span>
                        <small>SHOT {pad(i + 1)}</small>
                        <strong>{heading(shot)}</strong>
                        {prev && heading(prev) !== heading(shot) && <del>{heading(prev)}</del>}
                        {Object.entries(shot.props).map(([k, v]) =>
                          k !== "heading" && v !== prev?.props[k] ? (
                            <em key={k}>
                              {k} · {String(v)}
                            </em>
                          ) : null,
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="row decisions">
                <button className="sub" onClick={() => finish(false)}>
                  Discard
                </button>
                <button className="solid" onClick={() => finish(true)}>
                  Apply changes <Check size={14} />
                </button>
              </div>
            </div>
          ) : (
            <>
              <fieldset disabled={busy} className="rail-body" key={tab}>
                {tab === "Director" && (
                  <>
                    <div className="row story-head">
                      <h2>Storyboard</h2>
                      <button
                        className="small-link"
                        onClick={() => {
                          void flush()
                            .then(() => open("projects"))
                            .catch(err);
                        }}
                      >
                        <FolderOpen size={14} /> Studies
                      </button>
                    </div>
                    <Board cut={cut} index={active} select={(i) => go(i)} inspect={inspect} />
                    <button className="edit-line" onClick={() => inspect(active)}>
                      <SlidersHorizontal size={14} /> Edit shot {pad(active + 1)}
                      <ChevronRight size={13} />
                    </button>
                    {!current && (
                      <button className="context-link" onClick={() => setTab("Brief")}>
                        {info.brand ? (
                          <i style={{ background: info.color }}>{info.brand.slice(0, 1)}</i>
                        ) : (
                          <FileText size={16} />
                        )}
                        <span>
                          <strong>{info.brand || "Start with a brief"}</strong>
                          <small>{info.audience || "Turn your idea into a storyboard"}</small>
                        </span>
                        <ArrowUp size={14} />
                      </button>
                    )}
                    {current && (
                      <button className="edit-line" onClick={() => direct("review")}>
                        <ScanEye size={14} /> Send{" "}
                        {single ? "this frame" : cut.clips.length + " frames"} for visual feedback
                        <ChevronRight size={13} />
                      </button>
                    )}
                  </>
                )}
                {tab === "Shot" && (
                  <Shot index={active} cut={cut} edit={edit} back={director} select={go} />
                )}
                {tab === "Brand" && <Brand p={p} change={change} done={director} />}
                {tab === "Brief" && (
                  <Brief
                    p={p}
                    change={change}
                    connected={!!model}
                    connect={() => open("models")}
                    create={() => direct("board")}
                  />
                )}
              </fieldset>
              {busy && (
                <div className="working" role="status">
                  <Busy />
                  {exporting ? "Rendering and checking every frame…" : "Preparing your cut…"}
                </div>
              )}
              {tab === "Director" && (
                <fieldset className="ask" disabled={busy}>
                  <div className="ideas">
                    {canInk && (
                      <button onClick={() => direct("edit", suggestion)}>
                        <i
                          style={{
                            background: suggestion.endsWith("cobalt") ? "#264fe5" : "#ff4316",
                          }}
                        />
                        {suggestion}
                      </button>
                    )}
                    <button
                      onClick={() => direct("edit", "Use dissolves")}
                      disabled={single && !active}
                    >
                      <Layers size={13} /> Use dissolves
                    </button>
                  </div>
                  <div className="composer">
                    <div className="row">
                      <button
                        className="target"
                        aria-pressed={single}
                        title="Toggle edit scope"
                        onClick={() => {
                          player.current?.pause();
                          setSingle(!single);
                        }}
                      >
                        {single ? <Focus size={13} /> : <PanelsTopLeft size={13} />}
                        {single ? "Shot " + pad(active + 1) : "All shots"}
                        <ChevronDown size={12} />
                      </button>
                      <button
                        className="small-link"
                        title="Inspect generated prompt"
                        onClick={() => open("prompt")}
                      >
                        <FileText size={13} /> Prompt
                      </button>
                    </div>
                    <textarea
                      ref={inputBox}
                      value={input}
                      aria-label="Direction"
                      rows={2}
                      placeholder="What should change?"
                      maxLength={1600}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          void direct();
                        }
                      }}
                    />
                    <div className="row">
                      <button
                        title="Choose your model"
                        className="model-select"
                        onClick={() => open("models")}
                      >
                        <Cpu size={14} />
                        <span>{route}</span>
                        <ChevronDown size={13} />
                      </button>
                      <button
                        className="icon send"
                        title="Preview edit"
                        disabled={!input.trim() || busy}
                        onClick={() => direct()}
                      >
                        <ArrowUp size={17} />
                      </button>
                    </div>
                  </div>
                  {usage.requests > 0 && (
                    <div className="usage">
                      {usage.requests} Director request{usage.requests === 1 ? "" : "s"} ·{" "}
                      {usage.tokens.toLocaleString()} reported tokens
                    </div>
                  )}
                </fieldset>
              )}
            </>
          )}
        </aside>
      </div>
      {modal === "models" && (
        <Modal close={close} title="Choose your model">
          <Models
            model={model}
            save={(value) => {
              setModel(value);
              close();
            }}
          />
        </Modal>
      )}
      {modal === "prompt" && (
        <Modal close={close} title="Generated prompt">
          <Prompt
            text={compilePrompt(p, input || "Add a direction to finish this prompt.", id)}
            refs={p.kit.references.length}
            route={route}
          />
        </Modal>
      )}
      {modal === "projects" && (
        <Projects
          session={() => open("session")}
          close={close}
          projectId={projectId}
          cli={() => open("cli")}
          open={(name) =>
            propose(
              { ...p, cut: studies[name], kit: { ...p.kit, studio: { ...info, title: name } } },
              "Replace this timeline and soundtrack with " +
                name +
                ". Your brief stays in the project.",
              "Study",
            )
          }
        />
      )}
      {modal === "session" && (
        <Modal title="Full Director session" close={close}>
          <Session
            p={p}
            preview={(next) =>
              propose(next, "Review this sequence before replacing your cut.", "Mastra")
            }
          />
        </Modal>
      )}
      {modal === "cli" && (
        <Modal close={close} title="Local session">
          <LocalDirector
            project={{
              id: projectId,
              composition: p.cut,
              brand: p.kit,
              note: compilePrompt(p, input, id),
            }}
          />
        </Modal>
      )}
      {modal === "help" && (
        <Modal close={close} title="Studio shortcuts">
          <div className="fields">
            <p>
              Press Space to play or pause. Step by one frame with the arrow keys, or hold Shift for
              ten frames. Undo with ⌘/Ctrl Z and redo with Shift.
            </p>
            <p>
              Drag shots to reorder them. Drag the edge between two shots to trim. Double-click a
              shot to edit its title, motion and transition.
            </p>
            <p>
              Local commands include “Use #264fe5”, “Make the title smaller” and “Use dissolves”.
              For a single shot, try “Change title to &quot;Evercall&quot;”.
            </p>
            <p>
              Render a draft, watch with sound and score each shot. Every shot and review category
              must reach {FLOOR} before master export.
            </p>
            <button className="sub" onClick={() => open("cli")}>
              <Terminal size={15} /> Open coding agent tools
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
