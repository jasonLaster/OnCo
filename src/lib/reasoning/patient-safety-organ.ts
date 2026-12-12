import { agents } from "@/data/interactions";
import { graph } from "@/lib/graph";
import {
  makeOrganScreen, type OrganRules, type RenalRule, type LiverRule, type CountRule,
} from "@/components/ReasoningWorkbenchSafetyOrgan";

// Compile only the named label instructions. A formula, toxicity rate or monitoring
// reminder alone is not a threshold. Leave dose selection to the treating team.
function renalRule(text: string): RenalRule | undefined {
  const cut = /\b(below\s+)?(CrCl|eGFR)\s+(below\s+)?(\d+)(?:[-–](\d+))?\b/i.exec(text);
  if (!cut) return /\bsevere renal impairment\b/i.test(text) ? { kind: "severe" } : undefined;
  const kind = cut[2].toLowerCase() === "egfr" ? "egfr" : "crcl";
  if (cut[1] || cut[3]) return { kind, below: Number(cut[4]) };
  if (cut[5]) return { kind, through: Number(cut[5]) };
  if (/\bor lower\b/i.test(text.slice(cut.index))) return { kind, through: Number(cut[4]) };
}

function liverRule(text: string): LiverRule | undefined {
  const affected = text.replace(/no adjustment for [^;.]+/gi, "");
  if (/\bbilirubin above ULN\b/i.test(affected)) return { kind: "above-uln" };
  if (/\bbilirubin doubles\b/i.test(affected)) return { kind: "doubled" };
  if (/\bbilirubin\b.*µmol\/L/i.test(affected)) {
    const ranges = Array.from(affected.matchAll(/(\d+)[-–](\d+)\s*µmol\/L/g), m => [Number(m[1]), Number(m[2])] as const);
    if (ranges.length) return { kind: "umol", ranges };
  }
  const grades = ["mild", "moderate", "severe"].flatMap((tier, i) => {
    const grade = "ABC"[i];
    return new RegExp(`\\b(?:${tier}|Child-Pugh ${grade}|any hepatic impairment)\\b`, "i").test(affected) ? [grade] : [];
  }).join("");
  if (grades) return { kind: "grades", grades, avoidSevere: /\b(?:avoid|not recommended) in severe\b/i.test(affected) };
}

function countRules(): Record<string, CountRule> {
  const counts: Record<string, CountRule> = {};
  for (const { id, dosing } of graph().kind("drug")) {
    if (!dosing?.source) continue;
    for (const instruction of [dosing.schedule, dosing.modifications, dosing.monitoring]) {
      if (!instruction) continue;
      for (const m of instruction.matchAll(/\b(neutrophils?|ANC|platelets?)\s*(?:below|<)\s*(\d[\d,]*(?:\.\d+)?)(?:\s*×\s*10\^9\/L)?/gi)) {
        const dimension = /^platelet/i.test(m[1]) ? "platelets" : "anc";
        const floor = Number(m[2].replaceAll(",", "")) * (m[0].includes("×") ? 1000 : 1);
        const row: CountRule = counts[id] ??= {};
        row[dimension] = { floor, hold: /\b(?:withhold|hold|delay)\b/i.test(instruction) };
      }
    }
  }
  return counts;
}

const renal: OrganRules["renal"] = {};
const liver: OrganRules["liver"] = {};
for (const { id, renal: kidney, hepatic, source } of agents) {
  if (!source) continue;
  if (kidney) {
    // In the shared fluoropyrimidine row only capecitabine has this instruction.
    const product = /^([\w-]+):/.exec(kidney)?.[1].toLowerCase() ?? id;
    const rule = renalRule(kidney);
    if (rule) renal[product] = rule;
  }
  if (hepatic) {
    const rule = liverRule(hepatic);
    if (rule) liver[id] = rule;
  }
}

// The graph imports the reasoning modules. Read it lazily, only for a count screen.
let counts: OrganRules["counts"] | undefined;
export const organRules: OrganRules = { renal, liver, get counts() { return counts ??= countRules(); } };
export const organScreen = makeOrganScreen(organRules);
