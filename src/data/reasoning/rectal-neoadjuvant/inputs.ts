import type { ModelInputInput } from "@/lib/reasoning/argument";

// Resolve only the three placeholders already registered by the colon slice. Preserve their card ids,
// labels and values, including the quoted durations on the card that explains the exclusion.
export function resolveRectalCard(input: ModelInputInput): ModelInputInput {
  if (input.basis !== "unsourced") return input;
  switch (input.id) {
    case "crc-card-rectal-stage3-ng151-durations":
      return { ...input, basis: "claim", claim: "rectal-adjuvant-offer", note: "NG151 1.3.15 after short-course radiotherapy or no preoperative treatment." };
    case "crc-card-rectal-after-crt-ng151-durations":
      return { ...input, basis: "claim", claim: "rectal-after-crt-boundary", note: "Quoted to show the scope of 1.3.15. These durations do not apply by that recommendation after long-course chemoradiotherapy." };
    case "crc-card-stage1-rectal-operations":
      return { ...input, basis: "claim", claim: "rectal-early-options", note: "NG151 1.3.3 and Table 1.",
        derivation: "Count the treatment columns in Table 1. Transanal excision, endoscopic submucosal dissection and total mesorectal excision each occupy one column." };
    default:
      return input;
  }
}

const plan = (claim: string, label: string, values: number[]): ModelInputInput =>
  ({ id: `${claim}-input`, use: "rectal-neoadjuvant-planning", label, values, basis: "claim", claim });

export const inputs: ModelInputInput[] = [
  plan("rectal-rapido-failure", "Five-year disease-related failure (%), short course then chemotherapy versus standard", [27.8, 34]),
  plan("rectal-rapido-lrf", "Locoregional failures and eligible patients by arm at median 5.6 years", [54, 460, 36, 446]),
  plan("rectal-rapido-recurrence", "Pelvic recurrences and analysis denominators by arm", [44, 431, 26, 428]),
  plan("rectal-rapido-safety", "Severe preoperative diarrhoea and denominators by arm", [81, 460, 41, 441]),
  plan("rectal-prodige-safety", "Serious adverse events during treatment and denominators by arm", [63, 231, 50, 230]),
  plan("rectal-prodige-dfs", "Seven-year disease-free survival (%), induction versus standard", [67.6, 62.5]),
  plan("rectal-prodige-os", "Seven-year overall survival (%), induction versus standard", [81.9, 76.1]),
  plan("rectal-opra-preservation", "Five-year TME-free survival (%), induction versus consolidation", [39, 54]),
  plan("rectal-opra-dfs", "Five-year disease-free survival (%), induction versus consolidation", [71, 69]),
  plan("rectal-opra-regrowth", "Regrowths within two years of restaging among all regrowths", [76, 81]),
  plan("rectal-prospect-dfs", "Per-protocol DFS hazard ratio, two-sided 90.2% interval and noninferiority margin", [0.92, 0.74, 1.14, 1.29]),
  plan("rectal-prospect-radiation", "Chemoradiotherapy before surgery and ever, among FOLFOX starters", [53, 61, 585]),
  plan("rectal-dmmr-response", "Rectal cohort completing dostarlimab and choosing nonoperative management after complete response", [49]),
  plan("rectal-dmmr-sustained", "Documented sustained clinical responses at twelve months, count only", [37]),
];
