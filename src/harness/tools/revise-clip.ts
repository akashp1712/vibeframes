import { z } from "zod";
import { createTool } from "@mastra/core/tools";
import { getComposition, setComposition } from "../composition/store";
import { reviseClip } from "../composition/mutations";
import { ClipPropsSchema } from "./clip-props";

export function createReviseClipTool() {
  return createTool({
    id: "revise-clip",
    description:
      "Edit a single shot's wording or art direction. Inspect get-composition for its ID. Supply only changed props.",
    inputSchema: z.object({ id: z.string(), props: ClipPropsSchema }),
    execute: async ({ id, props }, context) => {
      const projectId = context?.requestContext?.get("projectId") as string | undefined;
      if (!projectId) throw new Error("Missing projectId in request context");
      const next = reviseClip(getComposition(projectId), id, props);
      setComposition(projectId, next);
      return { ok: true, composition: next };
    },
  });
}
