"use client";

import { useState } from "react";
import { Check, Copy, Download, Terminal } from "lucide-react";
import type { Composition } from "@/harness/composition/schema";
import type { BrandKit } from "@/harness/brand/schema";

type Project = { id: string; composition: Composition; brand: BrandKit; note: string };

export function LocalDirector({ project }: { project?: Project }) {
  const [agent, setAgent] = useState<"claude" | "codex">("claude");
  const [copied, setCopied] = useState("");
  const file = project ? `vibeframes-${project.id}.json` : "";
  const command = ["pnpm direct", agent, file].filter(Boolean).join(" ");
  const name = agent === "claude" ? "Claude Code" : "Codex";
  function download() {
    if (!project) return;
    const body = JSON.stringify(
      {
        format: "vibeframes/director-v1",
        composition: project.composition,
        brand: project.brand,
        note: project.note,
      },
      null,
      2,
    );
    const url = URL.createObjectURL(new Blob([body], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="vf-local">
      <div className="vf-agent-tabs" aria-label="Local coding agent">
        {(["claude", "codex"] as const).map((id) => (
          <button key={id} type="button" aria-pressed={agent === id} onClick={() => setAgent(id)}>
            {id === "claude" ? "Claude Code" : "Codex"}
          </button>
        ))}
      </div>
      <p>
        {project
          ? "Save this cut and brief in your VibeFrames checkout, then run the command there."
          : "In your VibeFrames checkout, run this command after installing dependencies."}
      </p>
      {project && (
        <button type="button" className="vf-download" onClick={download}>
          <Download size={15} /> Save director file
        </button>
      )}
      <div className="vf-command">
        <Terminal size={16} />
        <code>{command}</code>
        <button
          type="button"
          aria-label="Copy launch command"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(command);
              setCopied(command);
            } catch {
              setCopied("select");
            }
          }}
        >
          {copied === command ? <Check size={16} /> : <Copy size={16} />}
        </button>
      </div>
      <small aria-live="polite">
        {copied === "select"
          ? "Select the command to copy it."
          : copied === command
            ? "Command copied."
            : `Sign in inside ${name} with your eligible ${agent === "claude" ? "Claude" : "ChatGPT"} plan.`}
      </small>
      {project && <small>Keep imported footage and custom audio in the same checkout.</small>}
    </div>
  );
}
