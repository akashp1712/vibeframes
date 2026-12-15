"use client";
import type {} from "@/lib/mac";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronRight,
  Copy,
  ImagePlus,
  LoaderCircle,
  Plus,
  Save,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandKitSchema, type StudioInfo } from "@/harness/brand/schema";
import { reviseClip } from "@/harness/composition/mutations";
import type { Composition } from "@/harness/composition/schema";
import {
  branded,
  Connection,
  editable,
  exampleInfo,
  heading,
  move,
  pad,
  pigments,
  providers,
  trim,
  type Model,
  type Project,
} from "@/harness/studio";
import { Still } from "./Stage";
import { prepareReference } from "./reference";

export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="vf-dialog"
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div>
        <header className="row">
          <h2>{title}</h2>
          <button type="button" className="icon" title="Close" onClick={close}>
            <X size={18} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function Models({ model, save }: { model?: Model; save: (m?: Model) => void }) {
  const [draft, setDraft] = useState<Model>(
    model ?? { provider: "OpenAI", key: "", model: "", fast: "" },
  );
  const [local] = useState(() =>
    ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname),
  );
  const [error, setError] = useState("");
  const [remember, setRemember] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let live = true;
    window.vibeMac
      ?.load()
      .then((saved) => {
        if (live && saved && saved.key === model?.key) setRemember(true);
      })
      .catch(() => {
        if (live)
          setError("Unlock your Mac login keychain or disconnect to remove saved settings.");
      });
    return () => {
      live = false;
    };
  }, [model]);
  async function commit(value?: Model) {
    setSaving(true);
    try {
      await window.vibeMac?.store(remember && value ? value : null);
      save(value);
    } catch {
      setSaving(false);
      setError("Could not update your saved key. Check Keychain access.");
    }
  }
  return (
    <form
      className="fields"
      onSubmit={(e) => {
        e.preventDefault();
        const m = Connection.safeParse(draft);
        if (!m.success)
          return setError("Enter the model ID exactly as shown in your provider account.");
        void commit(m.data);
      }}
    >
      <p>
        Local tools work without a key. For creative edits, the Mastra Director sends the brief,
        selected shots and references to your chosen provider through this computer.
      </p>
      <div className="selector">
        {providers.map((provider) => (
          <button
            type="button"
            key={provider}
            aria-pressed={provider === draft.provider}
            onClick={() => {
              if (provider !== draft.provider) setDraft({ provider, key: "", model: "", fast: "" });
            }}
          >
            {provider}
          </button>
        ))}
      </div>
      <label>
        Creative model
        <input
          required
          maxLength={100}
          autoComplete="off"
          placeholder="Model ID from your provider"
          value={draft.model}
          onChange={(e) => setDraft({ ...draft, model: e.target.value })}
        />
      </label>
      <label>
        Quick edits · optional
        <input
          maxLength={100}
          autoComplete="off"
          placeholder="A lighter model for single shots"
          value={draft.fast}
          onChange={(e) => setDraft({ ...draft, fast: e.target.value })}
        />
      </label>
      <label>
        API key
        <input
          disabled={!local}
          required={remember}
          maxLength={512}
          autoComplete="off"
          type="password"
          value={draft.key}
          onChange={(e) => setDraft({ ...draft, key: e.target.value })}
          placeholder="Leave blank to use a local environment key"
        />
      </label>
      {window.vibeMac && (
        <label className="vf-remember">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />{" "}
          Remember this key on this Mac
        </label>
      )}
      <p>
        {window.vibeMac && remember
          ? "VibeFrames encrypts the key with macOS Keychain protection. Disconnect to remove it. Provider charges may apply."
          : local
            ? "The key stays in this tab’s memory until reload or disconnect. Your provider may charge for requests. Use a model with tool support."
            : "Run Studio on localhost to connect a provider."}
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="row">
        <button type="button" className="sub" disabled={saving} onClick={() => void commit()}>
          {model ? "Disconnect" : "Use local tools"}
        </button>
        <button disabled={!local || saving} className="solid">
          Use model <ArrowRight size={15} />
        </button>
      </div>
    </form>
  );
}
export function Prompt({ text, refs, route }: { text: string; refs: number; route: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="fields">
      <p>
        {route} · {refs} reference{refs === 1 ? "" : "s"}. Edit your brief or direction to update
        this prompt.
      </p>
      <pre>{text}</pre>
      <button
        className="sub"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setDone(true);
          } catch {
            toast.error("Select the text above to copy it.");
          }
        }}
      >
        {done ? <CheckCheck size={15} /> : <Copy size={15} />}
        {done ? "Copied" : "Copy prompt"}
      </button>
    </div>
  );
}

export function Swatches({ color, set }: { color: string; set: (value: string) => void }) {
  return (
    <div className="swatches">
      {Object.entries(pigments).map(([name, hex]) => (
        <button
          type="button"
          key={hex}
          aria-label={name}
          aria-pressed={color === hex}
          style={{ background: hex }}
          title={name}
          onClick={() => set(hex)}
        >
          {hex === color && <Check size={13} />}
        </button>
      ))}
      <label className="custom-color">
        <Plus size={14} />
        <input
          type="color"
          aria-label="Custom color"
          value={color}
          onChange={(e) => set(e.target.value)}
        />
      </label>
    </div>
  );
}

type ProjectProps = { p: Project; change: (next: Project, group?: string) => void };
export function Brief({
  p,
  change,
  create,
  connected,
  connect,
}: { create: () => void; connected: boolean; connect: () => void } & ProjectProps) {
  const info = p.kit.studio;
  const update = (fields: Partial<StudioInfo>) =>
    change({ ...p, kit: { ...p.kit, studio: { ...info, ...fields } } }, Object.keys(fields).join());
  return (
    <div className="fields">
      <div className="row">
        <h2>Creative brief</h2>
        <button className="small-link" onClick={() => update(exampleInfo)}>
          Try Evercall <ArrowUpRight size={13} />
        </button>
      </div>
      <label>
        Project name
        <input
          maxLength={64}
          value={info.title}
          onChange={(e) => update({ title: e.target.value })}
        />
      </label>
      <label>
        What should the film say?
        <textarea
          rows={5}
          maxLength={1500}
          value={info.brief}
          onChange={(e) => update({ brief: e.target.value })}
          placeholder={"Give the Director a rough idea, or write one short title per line."}
        />
      </label>
      <label>
        Audience
        <input
          maxLength={200}
          value={info.audience}
          placeholder="Who is watching?"
          onChange={(e) => update({ audience: e.target.value })}
        />
      </label>
      <label>
        Call to action
        <input
          maxLength={120}
          value={info.cta}
          placeholder="What should they do next?"
          onChange={(e) => update({ cta: e.target.value })}
        />
      </label>
      <p>
        {connected
          ? "The creative model will propose four titles for a new 12-second Offset cut."
          : "For a local storyboard, write four lines of up to 24 characters each. The brief and brand also guide the Director."}
      </p>
      <button className="solid" disabled={!info.brief.trim()} onClick={create}>
        Preview storyboard <ArrowRight size={15} />
      </button>
      {!connected && (
        <button className="sub" onClick={connect}>
          Use a model for a freeform brief
        </button>
      )}
    </div>
  );
}

function readBrands() {
  try {
    const list = BrandKitSchema.array().parse(
      JSON.parse(localStorage.getItem("vf-brands") || "[]"),
    );
    return list.filter((k): k is Project["kit"] => !!k.studio);
  } catch {
    return [];
  }
}
export function Brand({ p, change, done }: ProjectProps & { done: () => void }) {
  const { kit } = p,
    info = kit.studio;
  const [over, setOver] = useState(false);
  async function addReference(file: File) {
    if (busy || kit.references.length >= 3) return;
    setBusy(true);
    try {
      const ref = await prepareReference(file);
      const next = { ...kit, references: [...kit.references, ref] };
      BrandKitSchema.parse(next);
      change({ ...p, kit: next });
    } catch {
      toast.error("Choose a smaller PNG, JPEG or WebP image under 12 MB.");
    } finally {
      setBusy(false);
    }
  }
  const [kits, setKits] = useState(readBrands);
  const [busy, setBusy] = useState(false);
  const update = (fields: Partial<StudioInfo>) =>
    change({ ...p, kit: { ...kit, studio: { ...info, ...fields } } }, Object.keys(fields).join());
  const canApply = p.cut.clips.some((s) => s.block === "Offset" || s.block === "OpticalStudy");
  return (
    <div className="fields">
      <div className="row">
        <h2>Brand kit</h2>
        <button
          className="small-link"
          disabled={!info.brand.trim()}
          onClick={() => {
            try {
              const preset = {
                ...kit,
                studio: { ...info, title: "", brief: "", audience: "", cta: "" },
              };
              const next = [preset, ...kits.filter((k) => k.studio.brand !== info.brand)];
              localStorage.setItem("vf-brands", JSON.stringify(next));
              setKits(next);
              toast.success("Brand saved in this browser.");
            } catch {
              toast.error("No room in browser storage. Try fewer images.");
            }
          }}
        >
          <Save size={13} />
          Save preset
        </button>
      </div>
      {!!kits.length && (
        <label>
          Saved on this device
          <select
            value=""
            onChange={(e) => {
              const k = kits[+e.target.value];
              if (k)
                change({
                  ...p,
                  kit: {
                    ...k,
                    studio: {
                      ...info,
                      brand: k.studio.brand,
                      color: k.studio.color,
                      voice: k.studio.voice,
                      avoid: k.studio.avoid,
                    },
                  },
                });
            }}
          >
            <option value="" disabled>
              Load a brand…
            </option>
            {kits.map((k, i) => (
              <option key={k.studio.brand} value={i}>
                {k.studio.brand}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Brand name
        <input
          value={info.brand}
          maxLength={24}
          placeholder="Your wordmark"
          onChange={(e) => update({ brand: e.target.value })}
        />
      </label>
      <div>
        <div className="row">
          <strong>Signature ink</strong>
          <code>{info.color.toUpperCase()}</code>
        </div>
        <Swatches color={info.color} set={(color) => update({ color })} />
      </div>
      <label>
        Voice
        <input
          value={info.voice}
          maxLength={160}
          placeholder="Calm, concise, confident"
          onChange={(e) => update({ voice: e.target.value })}
        />
      </label>
      <label>
        Art direction
        <textarea
          rows={2}
          value={kit.direction}
          maxLength={2400}
          placeholder="Type, texture, movement, composition…"
          onChange={(e) => change({ ...p, kit: { ...kit, direction: e.target.value } }, "art")}
        />
      </label>
      <label>
        Avoid
        <input
          maxLength={320}
          value={info.avoid}
          onChange={(e) => update({ avoid: e.target.value })}
          placeholder="Claims, words or styles to exclude"
        />
      </label>
      <div>
        <strong>Visual references · {kit.references.length}/3</strong>
        <div
          className="refs"
          data-over={over}
          onDragOver={(e) => {
            e.preventDefault();
            if (kit.references.length < 3) setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            const file = e.dataTransfer.files[0];
            if (file) void addReference(file);
          }}
        >
          {kit.references.map((ref, i) => (
            <button
              className="ref"
              style={{ backgroundImage: "url(" + ref.data + ")" }}
              key={i}
              title={"Remove " + ref.filename}
              onClick={() =>
                change({
                  ...p,
                  kit: { ...kit, references: kit.references.filter((_, n) => n !== i) },
                })
              }
            >
              <X size={16} />
            </button>
          ))}
          {kit.references.length < 3 && (
            <label className="ref">
              <ImagePlus size={17} />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label="Add visual reference"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void addReference(file);
                }}
              />
            </label>
          )}
        </div>
      </div>
      <p>
        Drop an image above to guide model requests.{" "}
        {canApply
          ? "Apply the name and color to the current cut."
          : "Shutter uses a fixed palette. Your kit will guide the next storyboard."}
      </p>
      {canApply && (
        <button
          className="solid"
          disabled={busy}
          onClick={() => {
            change({ ...p, cut: branded(p.cut, info) });
            done();
          }}
        >
          Apply to film <Check size={15} />
        </button>
      )}
    </div>
  );
}

export function Shot({
  index,
  cut,
  edit,
  back,
  select,
}: {
  index: number;
  cut: Composition;
  edit: (c: Composition, group?: string) => void;
  back: () => void;
  select: (n: number, next: Composition) => void;
}) {
  const s = cut.clips[index];
  const update = (props: Record<string, unknown>) =>
    edit(reviseClip(cut, s.id, props), s.id + Object.keys(props).join());
  const reorder = (to: number) => {
    const next = move(cut, index, to);
    edit(next);
    select(to, next);
  };
  const offset = s.block === "Offset",
    next = cut.clips[index + 1],
    min = Math.ceil(cut.fps / 2);
  return (
    <div className="fields">
      <div className="row">
        <button className="small-link" onClick={back}>
          <ArrowLeft size={14} /> Storyboard
        </button>
        <code>SHOT {pad(index + 1)}</code>
      </div>
      {editable(s) && (
        <label>
          Headline
          <input
            value={heading(s)}
            maxLength={offset ? 24 : 40}
            onChange={(e) => update({ heading: e.target.value })}
          />
        </label>
      )}
      {offset && (
        <>
          <label>
            Camera
            <select value={s.props.phase} onChange={(e) => update({ phase: e.target.value })}>
              {["fan", "detail", "orbit", "signature"].map((n) => (
                <option key={n} value={n}>
                  {n[0].toUpperCase() + n.slice(1)}
                </option>
              ))}
            </select>
          </label>
          {s.props.phase !== "detail" && (
            <label>
              Wordmark · {Math.round((s.props.brandScale ?? 1) * 100)}%
              <input
                type="range"
                min={65}
                max={150}
                step={5}
                value={Math.round((s.props.brandScale ?? 1) * 100)}
                onChange={(e) => update({ brandScale: +e.target.value / 100 })}
              />
            </label>
          )}
          <label>
            Type size · {Math.round((s.props.scale ?? 1) * 100)}%
            <input
              type="range"
              min={65}
              max={125}
              step={5}
              value={Math.round((s.props.scale ?? 1) * 100)}
              onChange={(e) => update({ scale: +e.target.value / 100 })}
            />
          </label>
        </>
      )}
      {(offset || s.block === "OpticalStudy") && (
        <div>
          <strong>Ink</strong>
          <Swatches
            color={s.props.accent ?? (offset ? pigments.Vermilion : "#da422a")}
            set={(accent) => update({ accent })}
          />
        </div>
      )}
      {index > 0 && s.block !== "Footage" && (
        <label>
          Incoming transition
          <select
            value={s.props.transition ?? "cut"}
            onChange={(e) => update({ transition: e.target.value })}
          >
            <option value="cut">Cut</option>
            <option value="push">Push</option>
            <option value="dissolve">Dissolve</option>
          </select>
        </label>
      )}
      {next && (
        <label>
          Cut point · {(s.durationInFrames / cut.fps).toFixed(2)}s in this shot
          <input
            type="range"
            min={s.from + min}
            max={next.from + next.durationInFrames - min}
            value={next.from}
            onChange={(e) => edit(trim(cut, index, +e.target.value), "trim" + index)}
          />
        </label>
      )}
      <div className="row">
        <button className="sub" disabled={!index} onClick={() => reorder(index - 1)}>
          <ArrowLeft size={14} /> Earlier
        </button>
        <button className="sub" disabled={!next} onClick={() => reorder(index + 1)}>
          Later <ArrowRight size={14} />
        </button>
      </div>
      <button className="solid" onClick={back}>
        Done <Check size={15} />
      </button>
    </div>
  );
}
export function Board({
  cut,
  index,
  select,
  inspect,
}: {
  cut: Composition;
  index: number;
  select: (i: number) => void;
  inspect: (i: number) => void;
}) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const node = list.current;
    if (!node || node.clientWidth >= node.scrollWidth) return;
    const item = node.children[index] as HTMLElement;
    if (!item) return;
    const offset = item.getBoundingClientRect().left - node.getBoundingClientRect().left;
    if (offset < 0 || offset + item.offsetWidth > node.clientWidth) node.scrollLeft += offset - 16;
  }, [index]);
  return (
    <ol className="board" ref={list}>
      {cut.clips.map((s, i) => (
        <li key={s.id} aria-current={index === i}>
          <button
            className="card-main"
            onClick={() => select(i)}
            onDoubleClick={() => inspect(i)}
            title={"Go to shot " + (i + 1)}
          >
            <Still s={s} cut={cut} />
            <span>
              <small>
                {pad(i + 1)} <span> / </span>{" "}
                {s.props.phase ?? s.props.shot ?? s.props.pattern ?? s.block}
              </small>
              <strong>{heading(s)}</strong>
            </span>
            <time>{+(s.durationInFrames / cut.fps).toFixed(1)}s</time>
          </button>
          <button className="icon" title={"Edit shot " + (i + 1)} onClick={() => inspect(i)}>
            <ChevronRight size={15} />
          </button>
        </li>
      ))}
    </ol>
  );
}
export function Busy() {
  return <LoaderCircle className="spin" size={15} />;
}
