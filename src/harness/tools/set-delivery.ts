import { createTool } from "@mastra/core/tools";
import { getComposition, setComposition } from "../composition/store";
import { setDelivery } from "../composition/mutations";
import { DeliverySchema } from "../composition/schema";

/** Declare where the video will be published. Switches the frame to vertical 1080x1920. Call before add-clip. */
export function createSetDeliveryTool() {
  return createTool({
    id: "set-delivery",
    description:
      "Declare the publishing target (shorts, reels or tiktok) BEFORE building scenes. Sets the frame to vertical " +
      "1080x1920 and turns on post-production (fit, loudness, platform check) at export. Skip for landscape videos.",
    inputSchema: DeliverySchema,
    execute: async (args, context) => {
      const projectId = context?.requestContext?.get("projectId") as string | undefined;
      if (!projectId) throw new Error("Missing projectId in request context");
      const next = setDelivery(getComposition(projectId), args);
      setComposition(projectId, next);
      return { ok: true, composition: next };
    },
  });
}
