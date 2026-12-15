"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useHarnessChat } from "@/harness/react/use-harness-chat";
import type { Composition } from "@/harness/composition/schema";
import { useComposition, totalFrames } from "@/harness/react/use-composition";
import { Screening } from "@/components/studio/Screening";
import { useExport, type ReviewTake } from "@/harness/react/use-export";
import { Topbar } from "@/components/studio/Topbar";
import { BrandDirection } from "@/components/studio/BrandDirection";
import type { BrandKit } from "@/harness/brand/schema";
import { Stage } from "@/components/studio/Stage";
import { Timeline } from "@/components/studio/Timeline";
import { Feed } from "@/components/studio/Feed";
import { LocalDirector } from "@/components/local/LocalDirector";
import { Composer } from "@/components/studio/Composer";
import { PalettePicker } from "@/components/studio/PalettePicker";
import { DEFAULT_PALETTE, type Palette } from "@/remotion/palettes";

/**
 * Keep the current screening attached to the specific cut and art direction.
 */
export function StudioClient({
  projectId,
  initialComposition,
  initialKit,
}: {
  initialKit: BrandKit;
  projectId: string;
  initialComposition: Composition;
}) {
  const { messages, input, setInput, submit, isLoading, status, error } = useHarnessChat(projectId);
  const composition = useComposition(messages, initialComposition);
  const [palette, setPalette] = useState<Palette>(DEFAULT_PALETTE);
  const { run: runExport, exporting } = useExport(projectId);
  const [expert, setExpert] = useState(false);
  const [local, setLocal] = useState(true);
  const [brand, setBrand] = useState(initialKit);
  const [take, setTake] = useState<{ value: ReviewTake; key: string }>();
  const [screening, setScreening] = useState(false);
  const key = JSON.stringify([composition, palette.id, brand]);
  const current = take?.key === key ? take.value : undefined;
  const busy = isLoading || exporting;

  useEffect(() => {
    if (error) toast.error(error.message || "Something went wrong");
  }, [error]);

  const handleExport = async () => {
    try {
      if (current) {
        setScreening(true);
        return;
      }
      const value = await toast
        .promise(runExport(palette.id), {
          loading: "Rendering and checking the cut…",
          success: "Draft ready for review.",
          error: (e) => (e instanceof Error ? e.message : "Render failed"),
        })
        .unwrap();
      setTake({ value, key });
      setScreening(true);
    } catch {
      /* toast already surfaced it */
    }
  };

  return (
    <>
      {current && (
        <Screening
          key={current.id}
          open={screening}
          take={current}
          onClose={() => setScreening(false)}
          onRevise={(note) => {
            setInput(note);
            setScreening(false);
          }}
        />
      )}
      <div className="studio-atmosphere" />
      <div className="studio-grain" />

      <div className="studio-shell">
        <Topbar
          expert={expert}
          onToggleExpert={() => setExpert(!expert)}
          status={status}
          canExport={composition.clips.length > 0 && !isLoading}
          exporting={exporting}
          ready={!!current}
          onExport={handleExport}
        />

        <aside className="studio-rail">
          <div className="studio-rail-head">Director</div>
          {messages.length === 0 && local && (
            <div className="studio-guide">
              <strong>{composition.clips.length ? "Direct the next take" : "Begin a cut"}</strong>
              <p>
                {composition.clips.length
                  ? "Select a shot to inspect it. Add an edit note for your local session or render this cut for review."
                  : "Start with a study, or describe your film in the edit note below."}
              </p>
            </div>
          )}
          <Feed messages={messages} status={status} expert={expert} />
          <BrandDirection projectId={projectId} initial={initialKit} onSaved={setBrand} />
          {composition.clips.length > 0 && (
            <div className="studio-palette-bar">
              <span className="studio-palette-label">Palette</span>
              <PalettePicker
                originalInk={
                  composition.clips[0]?.block === "Offset"
                    ? composition.clips[0].props.accent
                    : undefined
                }
                value={palette}
                onChange={setPalette}
              />
            </div>
          )}
          <div className="vf-mode" aria-label="Director mode">
            <button disabled={busy} aria-pressed={local} onClick={() => setLocal(true)}>
              Local session
            </button>
            <button disabled={busy} aria-pressed={!local} onClick={() => setLocal(false)}>
              Web API
            </button>
          </div>
          {local ? (
            <div className="vf-handoff">
              <label>
                Edit note
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="What should change in this take?"
                  rows={2}
                />
              </label>
              <LocalDirector project={{ id: projectId, composition, brand, note: input }} />
            </div>
          ) : (
            <Composer
              value={input}
              onChange={setInput}
              onSubmit={submit}
              busy={busy}
              showSuggestions={!composition.clips.length && messages.length === 0}
            />
          )}
        </aside>

        <main className="studio-stage">
          <Stage
            composition={composition}
            frames={totalFrames(composition)}
            busy={busy}
            palette={palette}
          />
          {expert && <Timeline composition={composition} />}
        </main>
      </div>
    </>
  );
}
