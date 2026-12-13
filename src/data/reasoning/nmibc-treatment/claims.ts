import type { ClaimInput, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms, bindings } from "./bindings";
import { nm } from "./cohorts";
import * as s from "./situations";

export const checkedOn = "2026-12-12";
export const guideline = "https://pmc.ncbi.nlm.nih.gov/articles/PMC8418246/";

function measured(id: string, statement: string, inference: EvidenceLine["inference"] = "randomized-comparison"): ClaimInput {
  const result = nm(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing NMIBC binding for " + result);
  const { population, intervention, comparator, endpoint, regimen } = binding;
  return {
    id: result, kind: endpoint === "adverse-event" ? "safety" : binding.comparatorKind === "none" ? "rate" : "effect",
    situation: population, intervention, comparator, regimen, statement, outcome: { endpoint },
    evidence: [{ result, direction: "supports", inference,
      ...(id === "duration" && { applicability: { subgroup: "The abstract does not say whether the high-risk subgroup was prespecified." } }) }],
  };
}

function practice(id: string, situation: Situation, arm: keyof typeof arms, statement: string, ...quotes: string[]): ClaimInput {
  return {
    id: nm(id), kind: "practice", situation, intervention: arms[arm], statement,
    evidence: quotes.map((text): EvidenceLine => ({ direction: "supports", inference: "guideline", applicability: {},
      quote: { label: "Canadian Urological Association guideline on non-muscle-invasive bladder cancer", url: guideline, text, checkedOn } })),
  };
}

const immediateDose = "SIC (with mitomycin-C, epirubicin, doxorubicin, pirarubicin, or gemcitabine) should be offered to all patients with presumed low-risk NMIBC at TURBT and should be administered within 24 hours after endoscopic resection (LE 1, strong recommendation).";
const agentsDuringShortage = "When BCG is unavailable, single-agent chemotherapy (e.g., mitomycin-C, gemcitabine) or sequential combination of intravesical chemotherapy (e.g., gemcitabine/docetaxel) is recommended with induction followed by monthly maintenance for up to one year (LE 3, weak recommendation).";
const induction = "Patients with intermediate-risk NMIBC should be considered for adjuvant induction intravesical chemotherapy (LE 1, strong recommendation) with subsequent maintenance for up to one year (LE 3, weak recommendation), or induction BCG with maintenance therapy (refer to statement #30).";

export const claims: ClaimInput[] = [
  practice("resection", s.all, "resection", "Removal through the urethra helps establish the stage and grade of the tumour.",
    "Patients presenting with a bladder tumor should undergo initial TURBT for diagnostic confirmation and pathological evaluation (LE 2, strong recommendation)."),
  practice("restage", s.all, "resection", "Discuss repeat resection for T1 disease or an incomplete first operation unless proceeding directly to bladder removal.",
    "A re-staging TURBT should be performed in patients with T1 NMIBC, or when a complete resection was not achieved with the first TURBT (LE 2, strong recommendation). Re-staging TURBT is not required in patients who will proceed to radical cystectomy (RC) based on the findings of the first TURBT."),
  practice("follow", s.all, "resection", "After resection, arrange a first follow-up bladder examination at three months.",
    "The first surveillance cystoscopy is recommended for all patients at three months after TURBT (LE 2, strong recommendation)."),
  practice("gem", s.immediate, "gem", "For presumed low-risk disease, a single immediate dose of gemcitabine is an option after resection.", immediateDose),
  practice("mmc", s.immediate, "mmc", "Mitomycin C is another option for a single immediate dose after low-risk resection.", immediateDose),
  measured("immediate", "With suspected low-grade disease, estimated recurrence at 4 years was 35% with immediate gemcitabine and 47% with saline."),
  practice("course-gem", s.intermediate, "gem", "For intermediate risk, discuss a course of bladder chemotherapy and possible maintenance.", induction, agentsDuringShortage),
  practice("course-mmc", s.intermediate, "mmc", "For intermediate risk, discuss induction chemotherapy in the bladder and whether to continue it.", induction, agentsDuringShortage),
  practice("short", s.intermediate, "bcg", "For intermediate risk, BCG induction can be followed by one year of maintenance.",
    "When BCG is administered for intermediate-risk NMIBC, induction (weekly instillations for six weeks) followed by one-year maintenance (weekly instillations for three weeks at three, six, and 12 months) is recommended (LE 1, strong recommendation)."),
  practice("long", s.high, "bcg", "For high risk, standard BCG involves a six-week induction course followed by three years of maintenance.",
    "In patients with high-risk NMIBC, BCG therapy with induction (weekly instillations for six weeks) followed by three-year maintenance (weekly instillations for three weeks at three, six, 12, 18, 24, 30, and 36 months) is the standard of care for reducing disease recurrence and progression rates (LE 1, strong recommendation)."),
  measured("maintenance", "Among people disease-free after induction, median recurrence-free survival was 76.8 months with BCG maintenance and 35.7 months without it."),
  measured("duration", "In the high-risk papillary subgroup on full-dose BCG, longer maintenance reduced recurrences. The study found no difference in progression or survival.", "randomized-subgroup"),
  measured("potomac", "Adding durvalumab to BCG induction and maintenance improved disease-free survival. The hazard ratio for high-risk recurrence or death was 0.68."),
  measured("toxicity", "Grade 3 or 4 treatment-related side effects occurred in 71 of 336 people with durvalumab plus BCG induction and maintenance and 13 of 339 with BCG induction and maintenance alone.", "rate-description"),
  measured("crest", "Estimated event-free survival at 36 months was 82.1% with sasanlimab plus induction and maintenance BCG and 74.8% with induction and maintenance BCG alone."),
  practice("early", s.adverse, "surgery", "High-grade T1 with adverse features or persistent high-grade T1 at repeat resection warrants an early discussion of bladder removal.",
    "Upfront RC should be offered to patients with HG T1 disease with additional adverse tumor pathological features, including: variant histology (e.g., micropapillary, plasmacytoid, sarcomatoid), extensive invasion of the lamina propria or invasion into or beyond the muscularis mucosa (T1b/c), presence of LVI, concomitant CIS in the bladder or prostatic urethra, multiple and large (≥3 cm) tumors, or persistent HG T1 upon re-staging TURBT (LE 3, strong recommendation)."),
  practice("standard", s.unresponsive, "surgery", "For BCG-unresponsive disease, radical cystectomy with pelvic lymph node removal is standard if surgery is feasible.",
    "RC with pelvic lymph node dissection is the standard of care for BCG-unresponsive bladder cancer in surgically fit patients (LE 3, strong recommendation). For patients with BCG-unresponsive CIS or HG Ta, a second-line bladder-preserving therapy can be considered before RC (LE 3, weak recommendation)."),
  measured("pembro", "With pembrolizumab, 39 of 96 people with BCG-unresponsive carcinoma in situ had a complete response at 3 months.", "single-arm"),
  measured("nado", "With nadofaragene firadenovec, 55 of 103 people with carcinoma in situ had a complete response within 3 months.", "single-arm"),
  measured("quilt", "In the published carcinoma in situ cohort, 58 of 82 people had a complete response with nogapendekin alfa inbakicept and BCG.", "single-arm"),
  measured("bond", "In the evaluable carcinoma in situ group, 83 of 110 people had a complete response at some point with cretostimogene.", "single-arm"),
  measured("sequential", "In a retrospective series after BCG, estimated freedom from high-grade recurrence at 12 months was 65% with sequential gemcitabine and docetaxel.", "observational-rate"),
];
