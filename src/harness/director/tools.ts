/**
 * Director tool registry — dead simple for v1.
 * The agent has exactly two tools: build a clip, and inspect what it built.
 */
import { createReviseClipTool } from "../tools/revise-clip";
import { createAddClipTool } from "../tools/add-clip";
import { createGetCompositionTool } from "../tools/get-composition";
import { createSetDeliveryTool } from "../tools/set-delivery";
import { createClearCompositionTool } from "../tools/clear-composition";

export function createDirectorTools() {
  return {
    "set-delivery": createSetDeliveryTool(),
    "revise-clip": createReviseClipTool(),
    "add-clip": createAddClipTool(),
    "get-composition": createGetCompositionTool(),
    "clear-composition": createClearCompositionTool(),
  };
}
