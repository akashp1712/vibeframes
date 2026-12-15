import { useState, useCallback, useEffect, useRef } from "react";
import { type Project } from "@/harness/studio";
export function useProject(projectId: string, initial: Project, seed: boolean) {
  const [history, setHistory] = useState<{ past: Project[]; now: Project; future: Project[] }>({
    past: [],
    now: initial,
    future: [],
  });
  const { now, past, future } = history;
  const last = useRef({ group: "", time: 0 });
  const change = useCallback((next: Project, group = "") => {
    const time = Date.now(),
      combine = group && group === last.current.group && time - last.current.time < 900;
    last.current = { time, group };
    setHistory((h) => ({
      past: combine ? h.past : [...h.past.slice(-49), h.now],
      now: next,
      future: [],
    }));
  }, []);
  const undo = useCallback(() => {
    last.current.group = "";
    setHistory((h) =>
      h.past.length
        ? { past: h.past.slice(0, -1), now: h.past.at(-1)!, future: [h.now, ...h.future] }
        : h,
    );
  }, []);
  const redo = useCallback(() => {
    last.current.group = "";
    setHistory((h) =>
      h.future.length
        ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) }
        : h,
    );
  }, []);
  const [stored, setStored] = useState(seed ? null : now);
  const [problem, setProblem] = useState("");
  const latest = useRef(now);
  const saved = useRef(seed ? null : now);
  const queue = useRef(Promise.resolve());
  const flush = useCallback(() => {
    const snapshot = latest.current;
    const op = queue.current.then(async () => {
      if (saved.current !== snapshot) {
        const res = await fetch("/api/studio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...snapshot, projectId }),
        });
        if (!res.ok) throw Error((await res.json()).error || "Could not save project.");
        saved.current = snapshot;
      }
      if (latest.current === snapshot) {
        setStored(snapshot);
        setProblem("");
        try {
          const prior = recentProjects().filter((r) => r.id !== projectId);
          localStorage.setItem(
            "vf-recent",
            JSON.stringify(
              [{ id: projectId, title: snapshot.kit.studio.title }, ...prior].slice(0, 10),
            ),
          );
        } catch {
          /* Browser storage is optional. */
        }
      }
    });
    queue.current = op.catch((err) => {
      setProblem(err.message);
    });
    return op;
  }, [projectId]);
  useEffect(() => {
    latest.current = now;
    const timer = setTimeout(() => void flush(), 260);
    const guard = (e: BeforeUnloadEvent) => {
      if (saved.current !== latest.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeunload", guard);
    };
  }, [now, flush]);
  return {
    now,
    change,
    undo,
    redo,
    hasUndo: !!past.length,
    hasRedo: !!future.length,
    status: problem ? "Retry save" : now !== stored ? "Saving…" : "Saved",
    flush,
    problem,
  };
}
export function recentProjects(): { id: string; title: string }[] {
  try {
    const list = JSON.parse(localStorage.getItem("vf-recent") || "[]");
    return Array.isArray(list)
      ? list.filter((x) => x && typeof x.title === "string" && /^[a-z0-9]{6,32}$/.test(x.id))
      : [];
  } catch {
    return [];
  }
}
