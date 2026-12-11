/**
 * Refreshes src/data/rare/studies.json: the open studies listed on the rare-disease pages, as ClinicalTrials.gov states
 * them (status, ages, countries, recruiting hospitals). Which studies, and the plain line about each, are chosen by hand
 * in src/data/rare/studies.ts. Contacts are never fetched into the file.
 *
 *   npx tsx scripts/rare-studies.ts
 */
import { writeFileSync } from "node:fs";
import { STUDY_LINES } from "../src/data/rare/studies";

type Loc = { facility?: string; city?: string; country?: string; status?: string };
async function main() {
  const out: Record<string, unknown> = {};
  for (const nct of Object.keys(STUDY_LINES).sort()) {
    const res = await fetch(`https://clinicaltrials.gov/api/v2/studies/${nct}`);
    if (!res.ok) throw new Error(`${nct}: ${res.status}`);
    const p = (await res.json()).protocolSection;
    const locs: Loc[] = p.contactsLocationsModule?.locations ?? [];
    out[nct] = {
      title: p.identificationModule.briefTitle, status: p.statusModule.overallStatus, updated: p.statusModule.lastUpdatePostDateStruct?.date,
      phase: p.designModule?.phases?.join("/") ?? p.designModule?.studyType ?? "", enrolled: p.designModule?.enrollmentInfo?.count ?? null,
      min: p.eligibilityModule?.minimumAge ?? null, max: p.eligibilityModule?.maximumAge ?? null,
      countries: [...new Set(locs.map((l) => l.country).filter(Boolean))].sort(),
      // A nationwide registry lists its coordinator, sometimes by name, where a trial lists a hospital.
      sites: nct === "NCT06065852" ? [] : locs.filter((l) => l.status === "RECRUITING" && l.facility !== "TSC Alliance").map((l) => ({ name: l.facility, city: l.city, country: l.country })),
    };
  }
  writeFileSync("src/data/rare/studies.json", JSON.stringify(out, null, 1) + "\n");
  console.log(`${Object.keys(out).length} studies`);
}
main();
