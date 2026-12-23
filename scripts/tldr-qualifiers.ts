/**
 * A shortened TL;DR must keep the words that say who a finding applies to. The 22 December 2026 audit of
 * correction bundle ci-d36c23961 found shortened paper TL;DRs that dropped "non-small-cell", "squamous",
 * "metastatic", "RAS wild-type" or "grade 3 or higher" and so read as applying to more people.
 *
 * Usage: tsx scripts/tldr-qualifiers.ts <bundle.json> <edition entities.json>
 * Exit 1 lists every dropped qualifier. It is a floor, not a meaning check: a clean run still needs a reader.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const QUALIFIERS: [string, RegExp, RegExp?][] = [
  ["metastatic", /\bmetasta/i, /\bmetasta|\bspread\b|\bstage (IV|4)\b/i],
  ["advanced", /\badvanced\b/i, /\badvanced\b|\bmetasta|\bspread\b|\bstage (III|IV|3|4)\b/i],
  ["early-stage", /\bearly[- ](stage|breast|triple)/i, /\bearly\b|\bstage\b/i],
  ["non-small-cell", /\bnon[- ]small[- ]cell\b|\bNSCLC\b/i],
  ["squamous", /\bsquamous\b/i],
  ["HER2-negative", /\bHER2[- ]negative\b|\bHER2[-−]\B/i],
  ["hormone receptor", /\bhormone[- ]receptor|\bER[- ]positive\b|\bHR\+/i, /\bhormone|\bER[- ]positive\b|\bHR\+/i],
  ["wild-type", /\bwild[- ]type\b/i],
  ["castration-resistant", /\bcastration[- ]resistant\b|\bm?CRPC\b/i],
  ["postmenopausal", /\bpost[- ]?menopausal\b/i],
  ["grade 3 or higher", /\bgrade (3|three)\b/i, /\bgrade (3|three)\b|\bserious\b|\bsevere\b/i],
];

export function droppedQualifiers(before: string, after: string): string[] {
  return QUALIFIERS.filter(([, had, keeps]) => had.test(before) && !(keeps ?? had).test(after)).map(([name]) => name);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [bundlePath, editionPath] = process.argv.slice(2);
  type Record = { id: string; tldr?: string };
  const before = new Map((JSON.parse(readFileSync(editionPath, "utf8")) as Record[]).map((e) => [e.id, e.tldr ?? ""]));
  const failures = (JSON.parse(readFileSync(bundlePath, "utf8")).entities as Record[]).flatMap((e) => {
    const old = before.get(e.id);
    const dropped = old && e.tldr !== old ? droppedQualifiers(old, e.tldr ?? "") : [];
    return dropped.length ? [`${e.id}: ${dropped.join(", ")}`] : [];
  });
  console.log(failures.length ? failures.join("\n") : "no dropped qualifiers");
  process.exitCode = failures.length ? 1 : 0;
}
