/**
 * Composition store — persists the per-project Composition across process
 * restarts. Pluggable via env:
 *
 *   VIBEFRAMES_DATA_DIR   (default: "./.data/compositions")
 *
 * The store is read-through / write-through:
 *   - Disk reads reflect writes from other routes and workers.
 *   - `setComposition` updates the in-memory map AND synchronously persists
 *     to disk (small JSON blob — sub-ms cost, eliminates any read-after-write
 *     race for callers that read the file immediately).
 *
 * Tests / serverless can disable disk by passing `--ephemeral` (the
 * `CompositionPersistenceMode` env knob), making the store a plain Map.
 */

import { randomUUID } from "node:crypto";
import { renameSync, mkdirSync, readFileSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Composition } from "./schema";
import { createEmptyComposition } from "./mutations";

const DEFAULT_DATA_DIR = "./.data/compositions";
const persistenceMode = (): "disk" | "memory" => {
  const mode = process.env.VIBEFRAMES_PERSISTENCE?.trim().toLowerCase();
  if (mode === "memory" || mode === "ephemeral") return "memory";
  if (process.env.NODE_ENV === "test") return "memory";
  return "disk";
};

const dataDir = (): string => process.env.VIBEFRAMES_DATA_DIR?.trim() || DEFAULT_DATA_DIR;

const compositions = new Map<string, Composition>();

function pathFor(projectId: string): string {
  return join(dataDir(), `${encodeURIComponent(projectId)}.json`);
}

function hydrateFromDisk(projectId: string): Composition | null {
  if (persistenceMode() !== "disk") return null;
  const file = pathFor(projectId);
  if (!existsSync(file)) return null;
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as Composition;
    return parsed;
  } catch {
    return null;
  }
}

function persistToDisk(projectId: string, composition: Composition): void {
  if (persistenceMode() !== "disk") return;
  mkdirSync(dataDir(), { recursive: true });
  const file = pathFor(projectId);
  const temporary = file + "." + randomUUID();
  writeFileSync(temporary, JSON.stringify(composition, null, 2), { mode: 0o600 });
  renameSync(temporary, file);
}

export function getComposition(projectId: string): Composition {
  if (persistenceMode() === "disk") {
    const restored = hydrateFromDisk(projectId);
    if (restored) return restored;
  }

  const existing = compositions.get(projectId);
  if (existing) return existing;

  const fresh = createEmptyComposition();
  compositions.set(projectId, fresh);
  persistToDisk(projectId, fresh);
  return fresh;
}

export function setComposition(projectId: string, composition: Composition): void {
  compositions.set(projectId, composition);
  persistToDisk(projectId, composition);
}

export function deleteComposition(projectId: string): boolean {
  return compositions.delete(projectId);
}

/** Test helper — wipes the in-memory cache so tests don't bleed into each other. */
export function __resetCompositionStoreForTests(): void {
  compositions.clear();
}
