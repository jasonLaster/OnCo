import { convexEdition } from "@/lib/convex-edition";
import type { EntityInput } from "@/lib/schema";

function loadInputs(): EntityInput[] {
  const edition = convexEdition();
  if (!edition) {
    throw new Error("Convex edition is unavailable. Run: bun run convex:materialize");
  }
  return edition.entities as EntityInput[];
}

export const ALL_INPUTS: EntityInput[] = loadInputs();
