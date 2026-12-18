import type { ClaimInput, InterventionItem } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { id } from "./cohorts";
import * as s from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Extra = { key: string; note?: Record<string, string> };

/** A claim on its first result; every further line shares patients with it, and says what it adds. */
function claim(key: string, statement: string, options: {
  result: string; inference?: Line["inference"]; note?: Record<string, string>; more?: Extra[];
}): ClaimInput {
  const { result, inference = "randomized-comparison", note, more = [] } = options;
  const binding = bindings.find(b => b.result === id(result));
  if (!binding) throw new Error("Missing uveal melanoma binding for " + result);
  const { population, intervention, comparator, endpoint } = binding;
  const kind = endpoint === "adverse-event" || endpoint === "late-normal-tissue-effect" ? "safety"
    : inference === "single-arm" ? "rate" : "effect";
  const evidence: Line[] = [{ result: id(result), direction: "supports", inference, ...(note ? { applicability: note } : {}) }];
  for (const extra of more) evidence.push({
    result: id(extra.key), direction: "supports", inference, ...(extra.note ? { applicability: extra.note } : {}),
    overlapNote: "Another measure, or an earlier look, at the same participants. It is not independent confirmation.",
  });
  return { id: id(key), kind, statement, situation: population, intervention, comparator, outcome: { endpoint }, evidence };
}

const pubmed = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
function quoted(key: string, statement: string, situation: ClaimInput["situation"], intervention: InterventionItem[],
  label: string, pmid: string, text: string, inference: Line["inference"] = "rate-description"): ClaimInput {
  return {
    id: id(key), kind: "safety", statement, situation, intervention, outcome: { endpoint: "adverse-event" },
    evidence: [{ quote: { label, url: pubmed(pmid), text, checkedOn: "2026-12-12" }, direction: "supports", inference }],
  };
}

const imprecise = { imprecise: "The interval includes no difference. This does not prove that the two treatments are identical." };
const earlierCut = { superseded: "An earlier look, kept to show how the estimate changed with follow-up. The latest estimate is cited beside it." };

export const claims: ClaimInput[] = [
  claim("coms-5y-os", "In COMS, five-year survival was 82% with iodine-125 plaque brachytherapy and 81% with removal of the eye. The adjusted risk ratio for death was 0.99 (95% confidence interval 0.80 to 1.22).",
    { result: "coms-5y-rate", more: [{ key: "coms-5y-rr", note: imprecise }] }),
  claim("coms-12y-os", "By 12 years, 43% of the brachytherapy group and 41% of the group whose eye was removed had died of any cause.",
    { result: "coms-12y-mortality" }),
  claim("coms-12y-melanoma-death", "At 12 years, death with confirmed spread of the melanoma had occurred in 21% after brachytherapy and 17% after removal of the eye.",
    { result: "coms-12y-melanoma-death" }),
  claim("coms-vision", "By three years after brachytherapy, an estimated 43% of eyes that started with vision better than 20/200 had 20/200 or worse, and 49% of treated eyes had lost six or more lines of vision.",
    { result: "coms-vision-20-200", inference: "rate-description", more: [{ key: "coms-vision-six-lines" }] }),
  {
    id: id("local-choice"), kind: "translation", situation: s.localMedium,
    premises: ["coms-5y-os", "coms-12y-os", "coms-12y-melanoma-death", "coms-vision"].map(id),
    statement: "For a medium-sized choroidal melanoma suited to either treatment, a radiation plaque keeps the eye without a demonstrated survival cost, though vision is often lost.",
    regimen: "radiation-plaque-versus-removal-of-the-eye",
    assumptions: [{
      id: "iodine-plaque-stands-for-a-radiation-plaque", kind: "exposure-equivalence",
      statement: "The COMS results for an iodine-125 plaque are read for a radiation plaque in general. COMS compared one kind of plaque with removal of the eye in medium-sized tumours. It did not test small or large tumours or proton beam treatment.",
      from: ["coms-5y-os", "coms-12y-os", "coms-12y-melanoma-death", "coms-vision"].map(id),
      bridges: ["regimen"], carries: "direction-only", failsTo: "source-does-not-apply",
    }],
  },
  claim("202-os", "In the Piperno-Neumann et al. and Nathan et al. trial, tebentafusp prolonged overall survival compared with investigator's choice: the hazard ratio was 0.51 (95% CI 0.37 to 0.71, P < 0.001; 1-year survival 73% versus 59%) at the primary analysis, 0.68 (95% CI 0.54 to 0.87) after at least 36 months, and 0.67 (95% CI 0.54 to 0.85) after at least 5 years, when median survival was 21.6 versus 16.9 months and 5-year survival was 16% versus 8%.",
    { result: "202-os-hr-5y", more: [
      { key: "202-os-median-5y" }, { key: "202-os-5y" }, { key: "202-os-hr-3y", note: earlierCut },
      { key: "202-os-hr-primary", note: earlierCut }, { key: "202-os-1y" },
    ] }),
  claim("202-pfs", "In the Nathan et al. trial, tebentafusp prolonged progression-free survival compared with investigator's choice (hazard ratio 0.73, 95% CI 0.58 to 0.94, P = 0.01; 6-month progression-free survival 31% versus 19%).",
    { result: "202-pfs-hr", more: [{ key: "202-pfs-6m" }] }),
  {
    ...claim("202-safety", "With tebentafusp, treatment-related rash occurred in 83%, fever in 76% and low blood pressure in 38% of people. At the three-year analysis, 2% stopped because of side effects with tebentafusp compared with 5% in the control group.",
      { result: "202-rash", inference: "rate-description", more: [
        { key: "202-fever" }, { key: "202-hypotension" },
        { key: "202-stopped", note: { endpoint: "This line counts stopping treatment because of side effects.", comparator: "Only discontinuation is reported here for both tebentafusp and investigator’s choice." } },
      ] }),
  },
  {
    id: id("later-tebentafusp"), kind: "translation", situation: s.a02Later, premises: [id("202-os")], intervention: ["tebentafusp"],
    statement: "For uveal melanoma with the tissue type tebentafusp needs, and already treated after spreading, tebentafusp is an option to discuss, on evidence carried over from untreated people.",
    assumptions: [
      {
        id: "untreated-effect-holds-after-prior-therapy",
        kind: "effect-homogeneity",
        statement: "Tebentafusp's relative survival advantage over investigator's choice in previously untreated metastatic uveal melanoma (IMCgp100-202) carries over to previously treated people, where no direct randomized comparison against a later-line comparator is cited.",
        from: [id("202-os")],
        bridges: ["umPriorTherapy", "comparator"],
        carries: "relative-effect",
        failsTo: "no-effect",
      },
    ],
  },
  claim("scandium-orr", "In SCANDIUM, tumours responded in 40% with isolated hepatic perfusion and 4.5% with best alternative care.",
    { result: "scandium-orr" }),
  claim("scandium-pfs", "Median time alive without progression was 7.4 months with isolated hepatic perfusion and 3.3 months with best alternative care (hazard ratio 0.21).",
    { result: "scandium-pfs-hr", more: [{ key: "scandium-pfs-median" }] }),
  claim("scandium-os", "SCANDIUM missed its primary endpoint: 46.5% of the perfusion group and 29.5% of the control group were alive at 24 months (P = 0.12). Median survival was 21.7 and 17.6 months (hazard ratio 0.64, 95% confidence interval 0.37 to 1.10).",
    { result: "scandium-os-hr", note: imprecise, more: [{ key: "scandium-os-24m" }, { key: "scandium-os-median" }] }),
  quoted("scandium-safety", "SCANDIUM reported 11 treatment-related serious adverse events with isolated hepatic perfusion and seven in the control group, and one treatment-related death after perfusion.",
    s.liverOnlyFirst, ["melphalan", { kind: "procedure", id: "isolated-hepatic-perfusion" }], "SCANDIUM safety", "36940407",
    "There were 11 treatment-related serious adverse events in the IHP group compared with seven in the control group. There was one treatment-related death in the IHP group."),
  claim("focus-orr", "In FOCUS, a study without a comparison group, 36.3% of 91 treated people had their tumours shrink after melphalan by percutaneous hepatic perfusion, and responses lasted a median of 14 months.",
    { result: "focus-orr", inference: "single-arm", more: [{ key: "focus-dor" }] }),
  claim("focus-safety", "In FOCUS, serious thrombocytopenia (low platelets) occurred in 15.8% and serious neutropenia (low white cells) in 10.5%. The abstract does not specify how many people were included in the safety analysis.",
    { result: "focus-thrombocytopenia", inference: "single-arm", more: [{ key: "focus-neutropenia" }] }),
  claim("chopin-pfs", "One-year survival without progression was 54.7% with ipilimumab and nivolumab added to percutaneous hepatic perfusion and 15.8% with perfusion alone (hazard ratio 0.34).",
    { result: "chopin-pfs-hr", more: [{ key: "chopin-pfs-1y" }] }),
  claim("chopin-safety", "Grade 3 to 4 treatment-related side effects occurred in 82% with the combination and 41% with perfusion alone. One person in the combination group died from treatment-related triple M syndrome.",
    { result: "chopin-g34" }),
  claim("gem-os", "In GEM-1402, a study without a comparison group, 51.9% of people given first-line nivolumab and ipilimumab were alive at 12 months and median survival was 12.7 months.",
    { result: "gem-os-12m", inference: "single-arm", more: [{ key: "gem-os-median" }] }),
  claim("gem-pfs", "In GEM-1402, median time alive without progression was 3.0 months.",
    { result: "gem-pfs-median", inference: "single-arm" }),
  quoted("nivo-ipi-safety", "In a separate study without a comparison group, forty percent of people had a grade 3 or 4 treatment-related side effect on nivolumab and ipilimumab.",
    s.anyMetastatic, ["nivolumab", "ipilimumab"], "Pelster nivolumab and ipilimumab safety", "33125309",
    "Forty percent of patients experienced a grade 3-4 treatment-related adverse event."),
];
