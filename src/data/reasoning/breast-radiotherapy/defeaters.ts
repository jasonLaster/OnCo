import type { Defeater } from "@/lib/reasoning/argument";

function limit(id: string, statement: string): Defeater {
  return {
    id: "brt-limit-" + id, kind: "undercutting", status: "residual", statement,
    target: { claim: "brt-" + id }, basis: { result: "brt-" + id },
  };
}

export const defeaters: Defeater[] = [
  limit("boost-20y", "The trial used five weeks of whole-breast irradiation. Its absolute benefit cannot be assumed after a five-fraction course."),
  limit("import", "Both schedules included a boost. The non-inferiority finding for 48 Gy does not extend to the 53 Gy group."),
  limit("fast-10y", "The main trial treated the whole breast or chest wall. The separate, smaller axillary substudy had shorter follow-up and less precise estimates."),
  limit("fast-late", "The late effects percentages use only those assessed at ten years. The recurrence analysis included more participants."),
  limit("start", "START excluded immediate reconstruction. Use the separate reconstruction studies when discussing that setting."),
  limit("hypog", "The primary comparison concerned arm swelling after nodal treatment. It cannot establish tumour control with a five-fraction nodal course."),
  limit("pmrt", "The high-risk trial required T3–4 disease or at least four positive nodes. Margin involvement alone cannot establish a match."),
  limit("charm", "The reconstruction trial tested 16 fractions. Its composite complication rate cannot be assumed for shorter schedules."),
  limit("heart", "Historical heart exposure and baseline coronary risk vary. The relative increase per gray is not a percentage-point estimate of personal risk."),
  limit("prime-local", "PRIME II required age at least 65, hormone receptor-positive, node-negative disease up to 3 cm, clear margins and endocrine therapy. This evidence does not support omission in triple-negative breast cancer or younger high-risk disease."),
  limit("prime-os", "Similar overall survival does not remove the additional local recurrences after omission."),
  limit("calgb", "CALGB required age at least 70 and ER-positive stage I disease treated with tamoxifen. It cannot justify omission for TNBC."),
  limit("lumina", "Entry required age at least 55, ER positivity of at least 1%, progesterone receptor positivity above 20%, HER2 negativity and central Ki67 at most 13.25%. Without a radiation arm the study cannot estimate the effect of omission."),
  {
    id: "brt-lumina-selection", target: { claim: "brt-lumina" }, kind: "undermining", status: "residual",
    statement: "Selection for low tumour proliferation and endocrine treatment favours a low recurrence rate. Without a concurrent comparison, the study cannot separate that selection from the effect of omitting radiotherapy.",
    basis: { result: "brt-lumina" },
  },
  limit("europa", "The interim report compares single treatments in older women with luminal A-like disease. Quality of life cannot establish equal breast recurrence rates."),
  limit("pembro", "Treatment selection was retrospective and median follow-up was 16 months. Radiotherapy alone is not a randomized sequential pembrolizumab arm."),
  {
    id: "brt-timing-scope", target: { claim: "brt-no-randomized-timing-olaparib" }, kind: "undercutting", status: "residual",
    statement: "A trial of adding olaparib to radiotherapy can identify toxicity even though it cannot compare two schedules of olaparib. A search gap does not establish that overlap is safe.",
    basis: { claim: "olaparib-with-radiotherapy-skin" },
  },
  {
    id: "brt-pembrolizumab-timing-retrospective-series", target: { claim: "brt-pembrolizumab-timing", assumption: "radiotherapy-alone-stands-in-for-sequential" }, kind: "undercutting", status: "open",
    statement: "Evidence rests on a single retrospective 89-patient Institut Curie series comparing concurrent pembrolizumab against radiotherapy alone rather than a randomized sequential pembrolizumab schedule, with 16 months median follow-up.",
    basis: { claim: "brt-pembro" },
  },
  {
    id: "brt-capecitabine-timing-no-io-cohort", target: { claim: "brt-capecitabine-timing", assumption: "cohort-toxicity-carries-after-immunotherapy" }, kind: "undercutting", status: "open",
    statement: "Neither the Turkish TROD cohort nor the Korean KROG cohort established skin toxicity or survival after neoadjuvant pembrolizumab, and treatment timing was non-randomized.",
    basis: { claim: "capecitabine-with-radiotherapy" },
  },
  {
    id: "brt-olaparib-timing-subadjuvant-dose", target: { claim: "brt-olaparib-timing", assumption: "subadjuvant-dose-toxicity-carries-to-standard-dose" }, kind: "undercutting", status: "open",
    statement: "RadioPARP tested 50 to 200 mg twice daily and SWOG S1706 tested a lower dose still, both below the standard dose of adjuvant olaparib on its own; RadioPARP also carries a toxicity reporting conflict between its Key Points/Findings summary (no grade 3 or higher toxicity) and its Results body (acute grade 3 radiodermatitis in 2 of 24 patients, distinct from the abstract's statement on late toxicity).",
    basis: { quote: {
      label: "RadioPARP, abstract, Interventions", url: "https://pubmed.ncbi.nlm.nih.gov/36301572/", checkedOn: "2026-12-18",
      text: "Olaparib was administered orally in the form of tablets and given at increasing doses (50 mg, 100 mg, 150 mg, or 200 mg twice daily).",
    } },
  },
];
