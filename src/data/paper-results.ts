import { convexEdition } from "@/lib/convex-edition";
import type { PaperResult } from "@/lib/paper-result";

function loadPaperResults(): Record<string, PaperResult[]> {
  const edition = convexEdition();
  if (!edition) {
    throw new Error("Convex edition is unavailable. Run: bun run convex:materialize");
  }
  return edition.paperResults;
}

export const paperResults: Record<string, PaperResult[]> = loadPaperResults();
