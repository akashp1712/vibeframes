import type { Model } from "@/harness/studio";
export type MenuAction =
  | "Director"
  | "Brief"
  | "Brand"
  | "new"
  | "projects"
  | "models"
  | "save"
  | "render"
  | "help";
declare global {
  interface Window {
    vibeMac?: {
      load: () => Promise<Model | null>;
      store: (model: Model | null) => Promise<void>;
      onCommand: (handler: (action: MenuAction) => void) => () => void;
    };
  }
}
