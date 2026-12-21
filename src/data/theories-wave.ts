export const THEORY_HUB_ID = "theories-of-cancer";

/** Order in which the theories are listed on /mechanics/ and drawn in the hub; the mainstream trunk first, then the challengers, then the newest proposals. */
export const THEORY_IDS = [
  "somatic-mutation-theory", "driver-passenger-model", "clonal-evolution-theory", "hallmarks-synthesis",
  "cancer-stem-cell-theory", "epigenetic-progenitor-theory", "aneuploidy-theory-of-cancer", "metabolic-theory-of-cancer",
  "tissue-organisation-field-theory", "microenvironment-inflammation-theory", "seed-and-soil-hypothesis", "immune-surveillance-immunoediting",
  "ageing-tissue-field-theory", "atavistic-theory-of-cancer", "mechanical-theory-of-cancer", "bioelectric-theory-of-cancer",
] as const;

/** Icon per theory for the /mechanics/ listing (ids from src/components/FrontIcon.tsx). */
export const THEORY_ICONS: Record<string, string> = {
  "somatic-mutation-theory": "targeted-therapy", "driver-passenger-model": "diagnostics", "clonal-evolution-theory": "ai-computation", "hallmarks-synthesis": "drug-discovery",
  "cancer-stem-cell-theory": "cell-therapy", "epigenetic-progenitor-theory": "epigenetics", "aneuploidy-theory-of-cancer": "imaging", "metabolic-theory-of-cancer": "nutrition-lifestyle",
  "tissue-organisation-field-theory": "surgery", "microenvironment-inflammation-theory": "supportive-care", "seed-and-soil-hypothesis": "prevention", "immune-surveillance-immunoediting": "immunotherapy",
  "ageing-tissue-field-theory": "early-detection", "atavistic-theory-of-cancer": "radiopharma", "mechanical-theory-of-cancer": "devices", "bioelectric-theory-of-cancer": "radiation",
};

/** Status word from the closing paragraph of a theory's summary ("Status: partly confirmed. ..."). */
export function theoryStatus(summary: string): string | undefined {
  const m = /Status:\s*(established|partly confirmed|contested|superseded)/i.exec(summary.split("\n\n").at(-1) ?? "");
  return m?.[1].trim();
}
