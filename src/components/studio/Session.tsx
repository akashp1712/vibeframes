"use client";
import { useState } from "react";
import { toast } from "sonner";
import { generateProjectId } from "@/lib/project-id";
import { useHarnessChat } from "@/harness/react/use-harness-chat";
import { useComposition } from "@/harness/react/use-composition";
import { type Project } from "@/harness/studio";
import { preflight } from "@/quality/policy";
import { Feed } from "./Feed";
import { Composer } from "./Composer";

// The long-running skill and search session has its own project and memory.
// Its mutating tools cannot change the current timeline before approval.
export function Session({ p, preview }: { p: Project; preview: (project: Project) => void }) {
  const [projectId] = useState(() => generateProjectId());
  const [starting, setStarting] = useState(false);
  const { input, setInput, submit, messages, status, error, isLoading } = useHarnessChat(projectId);
  const cut = useComposition(messages);
  const busy = starting || isLoading;
  async function send() {
    if (busy) return;
    try {
      if (!messages.length) {
        setStarting(true);
        const { studio } = p.kit;
        const direction = [
          studio.brief,
          studio.brand,
          studio.color,
          studio.audience,
          studio.voice,
          studio.cta,
          studio.avoid ? "Avoid " + studio.avoid : "",
          p.kit.direction,
        ]
          .filter(Boolean)
          .join("\n")
          .slice(0, 2400);
        const res = await fetch("/api/studio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ projectId, cut: p.cut, kit: { ...p.kit, direction } }),
        });
        if (!res.ok) throw Error("Save a valid timeline first.");
      }
      await submit();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Session failed.");
    } finally {
      setStarting(false);
    }
  }
  const issue = cut.clips.length ? preflight(cut)[0] : undefined;
  return (
    <div className="fields">
      <p>
        This session uses the server’s model, tools and saved memory. It can build custom sequences
        on a copy of your project and make multiple paid requests. Your tab key stays separate.
      </p>
      <Feed messages={messages} status={status} expert />
      {error && <p role="alert">Check the server’s model credentials and try again.</p>}
      <Composer
        value={input}
        onChange={setInput}
        onSubmit={send}
        busy={busy}
        showSuggestions={!messages.length}
      />
      {issue && !busy && <p role="alert">{issue}</p>}
      {!!cut.clips.length && (
        <button disabled={busy || !!issue} className="solid" onClick={() => preview({ ...p, cut })}>
          Review {cut.clips.length} shots
        </button>
      )}
    </div>
  );
}
