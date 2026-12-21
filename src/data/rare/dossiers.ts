/**
 * Thin Convex-backed facade for hand-authored rare-disease dossiers (/rare/<id>/).
 * Reads materialized rows from `.convex-edition/site/` via `siteRareDossiers()`.
 */
import { siteRareDossiers } from "@/lib/convex-site";

export type Src = { label: string; url: string };
export type Dossier = {
  facts: Array<{ value: string; label: string; src: string }>;
  urgent: Array<{ sign: string; why: string; src: string }>;
  ages: Array<{ age: string; title: string; text: string; src: string; ref?: string }>;
  body: Array<{ part: string; items: Array<{ name: string; text: string; pct?: number; of?: string; src: string; ref?: string }> }>;
  diagnosis: { intro: string; groups: Array<{ title: string; items: string[] }>; note: string; src: string };
  treatments: Array<{ name: string; use: string; shows: string; watch: string; standing: "Approved" | "In use" | "In trials" | "Stopped"; src: string; ref?: string }>;
  results: Array<{ title: string; what: string; unit: "%"; rows: Array<{ name: string; value: number; control?: boolean }>; src: string }>;
  disputes: Array<{ q: string; a: string; b: string; now: string; srcs: string[] }>;
  ask: Array<{ when: string; qs: string[] }>;
  help: Array<{ name: string; what: string; where: string; url: string }>;
  /** The cause, as a chain of short steps. */
  how: { steps: string[]; src: string };
  family: Array<{ q: string; a: string; src: string }>;
  living: Array<{ title: string; text: string; src: string }>;
  alike: Array<{ name: string; tell: string; src: string }>;
  history: Array<{ year: string; text: string; src: string }>;
  clinics?: { title: string; note: string; src: string; rows: Array<{ place: string; country: string; sees: string }> };
  unknowns: string[];
  sources: Record<string, Src>;
};

type HandDossierPayload = { dossier: Dossier };

function loadHandDossiers(): Record<string, Dossier> {
  const out: Record<string, Dossier> = {};
  for (const row of siteRareDossiers()) {
    if (row.sourceKind !== "hand") continue;
    out[row.slug] = (row.payload as HandDossierPayload).dossier;
  }
  return out;
}

/** Hand-built rare-disease dossiers replace what the pipeline wrote for the same disease. */
export const DOSSIERS: Record<string, Dossier> = loadHandDossiers();
