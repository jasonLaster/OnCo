import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { mclPostBtk } from "./indolent-mantle-lymphoma/situations";
import { eligible } from "./myeloma-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// NCBI PMC efetch JATS, SHA-256 per single-article XML response.
// PMC11864901 421bb80d859a4aa57e981c18f12a912e14ad1080dfd3106d55753b8eafe27e6d
// PMC9945772 d8b82bde398e789910e197f69d86b3b4f6414a07d61a77a3040713e077bccb05
// PMC6201242 21c393510e7943583095e46dc7b32e96bd117cc6a475ab763b24fe2e8c41d58c
// PMC13242663 0f552ef16c1997c7f8340de34d6e8a8c849a04291678dd9c8464dc7b829028fd

const all: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p08-heme-aall1731-itt", trial: "aall1731", n: 1440, description: "Randomised children in the first interim efficacy analysis" },
    { id: "p08-heme-aall1731-avg", trial: "aall1731", n: 835, containedIn: "p08-heme-aall1731-itt", description: "Average relapse risk within standard-risk B-cell ALL" },
    { id: "p08-heme-aall1731-high", trial: "aall1731", n: 605, containedIn: "p08-heme-aall1731-itt", description: "Higher relapse risk within standard-risk B-cell ALL" },
    { id: "p08-heme-aall1731-avg-safety", trial: "aall1731", containedIn: "p08-heme-aall1731-avg", description: "Average risk with treatment and toxicity data after consolidation, 351 and 376 children" },
    { id: "p08-heme-aall1731-high-safety", trial: "aall1731", containedIn: "p08-heme-aall1731-high", description: "Higher risk with treatment and toxicity data after consolidation, 273 and 277 children" },
  ],
};
const hodgkin: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p08-heme-ahod1331-itt", trial: "ahod1331", n: 587, description: "Eligible randomised patients, also the denominator for key adverse events" },
    { id: "p08-heme-ahod1331-pet", trial: "ahod1331", n: 577, containedIn: "p08-heme-ahod1331-itt", description: "Evaluable for interim PET response" },
    { id: "p08-heme-ahod1331-slow", trial: "ahod1331", containedIn: "p08-heme-ahod1331-pet", description: "Slow response on interim PET" },
    { id: "p08-heme-ahod1331-rapid", trial: "ahod1331", containedIn: "p08-heme-ahod1331-pet", description: "Rapid response on interim PET" },
    { id: "p08-heme-ahod1331-mass", trial: "ahod1331", containedIn: "p08-heme-ahod1331-rapid", description: "Rapid response with a large mediastinal mass" },
    { id: "p08-heme-ahod1331-end", trial: "ahod1331", containedIn: "p08-heme-ahod1331-itt",
      overlapsWith: ["p08-heme-ahod1331-pet"], description: "Evaluable for metabolic response at the end of chemotherapy" },
    { id: "p08-heme-ahod1331-incomplete", trial: "ahod1331", containedIn: "p08-heme-ahod1331-end", description: "Incomplete metabolic response after chemotherapy" },
  ],
};
const myeloma: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p08-heme-ifm2009-itt", trial: "ifm-2009", n: 700, description: "Randomised patients, including those who did not complete consolidation" },
    { id: "p08-heme-ifm2009-marrow", trial: "ifm-2009", containedIn: "p08-heme-ifm2009-itt",
      description: "Complete or very good partial responders with marrow assessed for residual disease" },
    { id: "p08-heme-ifm2009-transplant", trial: "ifm-2009", n: 350, containedIn: "p08-heme-ifm2009-itt",
      overlapsWith: ["p08-heme-ifm2009-marrow"], description: "Assigned to early transplant, irrespective of receipt" },
  ],
};
const mantle: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    // Reuse iml-zuma2-treated for the pivotal group. Neither of these groups is part of it.
    { id: "p08-heme-zuma2-low", trial: "zuma-2", n: 14, description: "Lower-dose brexu-cel recipients in cohort 2" },
    { id: "p08-heme-zuma2-axi", trial: "zuma-2", n: 10, description: "Axi-cel recipients enrolled before the pivotal brexu-cel group" },
  ],
};

export const pool08HemeBackfill: Record<string, SliceAddition> = {
  "all-treatment": all,
  "hodgkin-lymphoma": hodgkin,
  "myeloma-treatment": myeloma,
  "indolent-mantle-lymphoma": mantle,
};

const os = "overall-survival", dfs = "disease-free-survival", efs = "event-free-survival", pfs = "progression-free-survival";
const ae = "adverse-event", cr = "complete-response";
const subgroup = "randomized-subgroup", rate = "rate-description", single = "single-arm", prognosis = "prognostic-association";
type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
type Inference = NonNullable<ClaimInput["evidence"]>[number]["inference"];

function report(slice: SliceAddition, trial: string, situation: Situation, arms: Arms) {
  return (key: string, endpoint: Endpoint, statement: string, limit: string,
    inference: Inference = "randomized-comparison", applicability?: Record<string, string>) => {
    const id = "p08-heme-" + trial + "-" + key;
    const uncontrolled = slice === mantle;
    const safety = endpoint === ae || endpoint === "treatment-discontinuation";
    slice.bindings.push({ result: id, population: situation, endpoint, ...arms });
    slice.claims.push({
      id, statement, situation, outcome: { endpoint },
      kind: safety ? "safety" : inference === prognosis ? "prognosis" : inference.startsWith("randomized") ? "effect" : "rate",
      intervention: arms.intervention, comparator: arms.comparator, regimen: arms.regimen,
      evidence: [{ result: id, inference, direction: "supports", applicability }],
    });
    slice.defeaters.push({
      id: id + (uncontrolled ? "-no-control" : "-limit"), kind: "undercutting", status: "open",
      target: { claim: id }, basis: { result: id },
      statement: uncontrolled ? "There was no concurrent control group. " + limit : limit,
    });
  };
}

const chemo = { kind: "strategy", id: "risk-adapted-all-chemotherapy" } as const;
const blin = report(all, "aall1731", { cancer: "all-paediatric-standard-risk" }, {
  intervention: ["blinatumomab", chemo], comparator: [chemo], comparatorKind: "active",
});
const interim = { immature: "Randomisation stopped at the first interim efficacy analysis." };
const exploratory = { analysis: "This was an exploratory outcome without adjustment for multiple comparisons." };
blin("dfs", dfs, "At three years, 96% with added blinatumomab and 87.9% with chemotherapy alone remained free of relapse, a second cancer or death.",
  "Early stopping limits assessment of late relapses. This combined outcome cannot establish an effect on mortality alone.", "randomized-comparison", interim);
blin("os", os, "Three-year survival was 98.4% with added blinatumomab and 97.1% with chemotherapy alone.",
  "Follow-up was short and the study was designed around disease control.", "randomized-comparison", { ...interim, ...exploratory });

// The risk groups are typed on the results as planned and formed before randomisation, so the lines carry no
// subgroup note. What the old note said about power is in each limit.
const power = "Comparisons within each risk group had limited power.";
const strata = `The two risk groups received different chemotherapy backbones. ${power} Separate estimates cannot establish a difference in treatment effect.`;
for (const [key, label, diseaseFree, control, alive, controlAlive] of [
  ["avg", "average", 97.5, 90.2, 100, 98.4], ["high", "higher", 94.1, 84.8, 96.1, 95.3],
] as const) {
  blin(key + "-dfs", dfs, `Among children at ${label} risk of relapse, ${diseaseFree}% with added blinatumomab and ${control}% with chemotherapy alone remained disease-free at three years.`,
    strata + " Disease control alone cannot establish a mortality benefit.", subgroup, { analysis: "This was a post hoc subgroup analysis." });
  blin(key + "-os", os, `Among children at ${label} risk of relapse, three-year survival was ${alive}% with added blinatumomab and ${controlAlive}% with chemotherapy alone.`,
    strata, subgroup, exploratory);
}
const reporting = `Only children with reported treatment after consolidation contributed. These events cover the full protocol, including chemotherapy outside blinatumomab cycles. ${power}`;
for (const [key, event, avg, avgControl, high, highControl] of [
  ["seizure", "seizures", 4, 7, 10, 7], ["febrile", "febrile neutropenia", 165, 149, 156, 140],
  ["infection", "sepsis or catheter-related infection", 52, 19, 57, 47],
  ["allergy", "allergic reactions", 10, 27, 11, 15], ["crs", "cytokine release syndrome", 1, 0, 1, 0],
] as const) {
  blin("avg-" + key, ae, `At average relapse risk, ${avg} of 351 children with added blinatumomab and ${avgControl} of 376 with chemotherapy alone had ${event} of grade 3 or higher.`, reporting, subgroup);
  blin("high-" + key, ae, `At higher relapse risk, ${high} of 273 children with added blinatumomab and ${highControl} of 277 with chemotherapy alone had ${event} of grade 3 or higher.`, reporting, subgroup);
}

const backbone = ["doxorubicin", "vincristine", "etoposide", "prednisone", "cyclophosphamide"];
const ahod = report(hodgkin, "ahod1331", { cancer: "hodgkin-lymphoma", clinicalStage: ["II", "III", "IV"] }, {
  intervention: ["brentuximab-vedotin", ...backbone], comparator: ["bleomycin", ...backbone], comparatorKind: "active",
});
const composite = "This combines progression, relapse, a second cancer or death. It cannot show the effect on death alone.";
ahod("efs", efs, "At three years, 92.1% on the brentuximab regimen and 82.5% on standard treatment remained free of a first event.", composite);
ahod("efs-hr", efs, "The hazard ratio for a first event or death with the brentuximab regimen versus standard care was 0.41.", composite);
ahod("os", os, "Three-year survival was 99.3% on the brentuximab regimen and 98.5% with standard care.",
  "Few deaths occurred. The trial was designed to assess a combined outcome.", "randomized-comparison", exploratory);
ahod("metabolic", cr, "PET showed a complete metabolic response after chemotherapy in 89.7% with brentuximab and 86.7% with standard care.",
  "An end-of-treatment scan cannot show how long a response lasts.", rate);
const selected = {
  analysis: "The comparison within response groups was post hoc.",
  "post-randomization": "Treatment itself can influence which response group a person enters.",
};
// The mediastinal mass group was not planned, so it alone keeps a subgroup note.
const unplanned = { ...selected, subgroup: "The trial specified response categories in advance but did not randomise within them." };
const petLimit = "Response was measured after randomisation. These selected groups cannot establish a treatment interaction or a mortality benefit.";
for (const [key, label, ratio] of [
  ["slow", "a slow interim PET response", 0.28], ["rapid", "a rapid interim PET response", 0.48],
  ["mass", "a large mediastinal mass and a rapid interim PET response", 0.34],
  ["incomplete", "an incomplete metabolic response after chemotherapy", 0.19],
] as const) {
  ahod(key + "-hr", efs, `Among patients with ${label}, the hazard ratio for a first event or death with brentuximab versus standard care was ${ratio}.`,
    petLimit, subgroup, key === "mass" ? unplanned : selected);
}
for (const [key, label, bv, standard] of [
  ["slow", "a slow interim PET response", 90.7, 68.3], ["rapid", "a rapid interim PET response", 92.3, 85.7],
  ["incomplete", "an incomplete metabolic response after chemotherapy", 92.6, 63.8],
] as const) {
  ahod(key + "-efs", efs, `Among patients with ${label}, ${bv}% with brentuximab and ${standard}% with standard care remained event-free at three years.`,
    petLimit, subgroup, selected);
}
for (const [key, event, bv, standard] of [
  ["severe", "an adverse event", 219, 197], ["febrile", "febrile neutropenia", 92, 94],
  ["sepsis", "sepsis", 8, 12], ["oral", "mucositis or another oral adverse event", 31, 21],
  ["neuropathy", "peripheral neuropathy", 20, 16],
] as const) {
  ahod(key, ae, `With brentuximab, ${bv} of 298 patients had ${event} of grade 3 or higher, compared with ${standard} of 289 on standard care.`,
    "The trial described toxicities during combination therapy. It did not establish equal safety.", rate);
}

const rvd = ["lenalidomide", "bortezomib", "dexamethasone"];
const transplant: Arms = {
  intervention: [...rvd, "melphalan", { kind: "procedure", id: "autologous-stem-cell-transplant" }],
  comparator: rvd, comparatorKind: "active", regimen: "RVD with or without upfront transplant, then lenalidomide maintenance",
};
const ifm = report(myeloma, "ifm2009", eligible, transplant);
const progression = "The trial released its results after an interim review. Delayed progression alone cannot establish a mortality benefit.";
ifm("pfs", pfs, "Median time to progression or death was 50 months with upfront transplant and 36 months with RVD alone.", progression);
ifm("pfs-hr", pfs, "The hazard ratio for progression or death with upfront transplant versus RVD alone was 0.65.", progression);
ifm("pfs-rate", pfs, "At four years, 50% with upfront transplant and 35% with RVD alone remained free of progression or death.", progression);
const salvage = "Many patients assigned to RVD alone received a transplant after progression. This compares treatment timing strategies.";
ifm("os", os, "Four-year survival was 81% with upfront transplant and 82% with RVD alone.", salvage);
ifm("os-median", os, "Neither group had reached median overall survival at the reported follow-up.", salvage);
ifm("cr", cr, "Complete response occurred in 59% with upfront transplant and 48% with RVD alone.",
  "A complete response does not show how long disease control will last.");
ifm("subgroups", pfs, "The authors found no clear variation in the effect of upfront transplant on progression or death by age, sex, protein type, stage or cytogenetics.",
  "A lack of detected variation does not establish identical effects across groups. The text gives no individual interaction probabilities.", subgroup);
ifm("mrd", "mrd-negativity", "Among patients assessed after a deep response, marrow testing found no residual disease in 220 of 278 with upfront transplant and 171 of 265 with RVD alone.",
  "Only complete or very good partial responders had marrow assessed. A negative test cannot establish a cure.", rate);
const marker = report(myeloma, "ifm2009", eligible, { intervention: [], comparator: [], comparatorKind: "none" });
const measured = "Residual disease was measured after treatment in selected responders. The groups can differ in other ways that affect prognosis.";
marker("mrd-pfs", pfs, "The hazard ratio for progression or death was 0.33 for patients with undetectable versus detectable residual disease.", measured, prognosis);
marker("mrd-os", os, "The hazard ratio for death was 0.37 for patients with undetectable versus detectable residual disease.", measured, prognosis);
marker("interaction", pfs, "The association between residual disease and progression or death did not clearly differ by treatment group (interaction P = 0.941).",
  "Residual disease was measured after treatment. This test cannot guide the initial choice of transplant.", prognosis);
for (const [key, event, early, control] of [
  ["severe", "an adverse event", 340, 292], ["blood", "a blood or lymphatic disorder", 332, 223],
  ["neutropenia", "neutropenia", 322, 166], ["febrile", "febrile neutropenia", 52, 12],
  ["platelets", "thrombocytopenia", 291, 50], ["gi", "a gastrointestinal disorder", 97, 24],
  ["infection", "an infection", 71, 31], ["sepsis", "sepsis", 18, 6], ["neuropathy", "peripheral neuropathy", 45, 42],
] as const) {
  ifm(key, ae, `With upfront transplant, ${early} of 350 patients had ${event} of grade 3 or 4, compared with ${control} of 350 on RVD alone.`,
    "The safety table covers the entire treatment strategy, including chemotherapy and maintenance.", rate);
}
ifm("stop", "treatment-discontinuation", "Adverse events led 39 of 350 patients assigned to upfront transplant and 32 of 350 assigned to RVD alone to stop treatment.",
  "Stopping treatment captures only part of the burden of adverse events.", rate);
const assigned = report(myeloma, "ifm2009", eligible, { intervention: transplant.intervention, comparator: [], comparatorKind: "none" });
assigned("fatal", ae, "Investigators reported 4 transplant-related deaths among 350 patients assigned to upfront transplant.",
  "The denominator is the assigned arm. Some patients did not undergo transplant.", rate);

const brexu = ["brexucabtagene-autoleucel"];
function infused(intervention: string[], regimen: string) {
  return report(mantle, "zuma2", mclPostBtk, { intervention, regimen, comparator: [], comparatorKind: "none" });
}
const pivotal = infused(brexu, "Pivotal brexu-cel dose");
const lowDose = infused(brexu, "Lower brexu-cel dose");
const axi = infused(["axicabtagene-ciloleucel"], "Axi-cel before the pivotal cohort");
const observed = "Only infused patients contributed. Time without progression does not establish an effect on mortality.";
pivotal("pfs", pfs, "Median time to progression or death was 25.3 months at the pivotal brexu-cel dose.", observed, single);
pivotal("pfs-rate", pfs, "At 54 months, an estimated 32% remained free of progression or death at the pivotal brexu-cel dose.",
  "The printed upper confidence limit is malformed. The point estimate alone cannot show a mortality benefit.", single);
pivotal("os", os, "Estimated survival at 60 months was 38% in the pivotal brexu-cel group.",
  "This estimate excludes patients who enrolled but never received an infusion.", single);
pivotal("os-response", os, "Median survival was 60.2 months in complete responders, 16.3 months in partial responders and 8.5 months in those without a response.",
  "Response groups were defined after infusion. People had to remain alive long enough to respond, so these differences cannot establish causation.", prognosis);
for (const [key, exposure, yes, no] of [
  ["len", "lenalidomide", 16, 47], ["benda", "bendamustine", 28, 48],
  ["sct", "a stem cell transplant", 52, 29], ["bridge", "bridging therapy", 20, 49],
] as const) {
  pivotal("os-" + key, os, `At 60 months, estimated survival after pivotal-dose brexu-cel was ${yes}% with prior exposure to ${exposure} and ${no}% without it.`,
    "Prior treatment may reflect disease severity. The authors performed no formal test of subgroup differences.", prognosis);
}
pivotal("product", pfs, "The association between the proportion of naive or juvenile cells in the product and time to progression or death was inconclusive (P = 0.096).",
  "This exploratory comparison cannot establish a useful threshold for selecting treatment.", prognosis,
  { analysis: "The comparison was post hoc." });
const small = "The lower-dose group stopped enrolment early. Its size and differences at baseline preclude a dose comparison.";
const activity = small + " A response alone cannot establish longer disease control.";
const descriptive = { analysis: "The authors described this small cohort without formal hypothesis tests." };
lowDose("low-orr", "objective-response", "Independent review found an objective response in 13 of 14 lower-dose brexu-cel recipients.", activity, single, descriptive);
lowDose("low-cr", cr, "Independent review found a complete response in 9 of 14 lower-dose brexu-cel recipients.", activity, single, descriptive);
lowDose("low-pfs", pfs, "Median time to progression or death was 29.5 months with lower-dose brexu-cel.", observed, single, descriptive);
lowDose("low-pfs-rate", pfs, "At 54 months, an estimated 46% remained free of progression or death with lower-dose brexu-cel.", observed, single, descriptive);
lowDose("low-os", os, "Median survival was not reached in the lower-dose brexu-cel group.", small, single, descriptive);
lowDose("low-os-rate", os, "Estimated survival at 60 months was 54% in the lower-dose brexu-cel group.", small, single, descriptive);
const monitoring = "Monitoring narrowed to selected events during follow-up. The groups differed at baseline and cannot establish comparative safety.";
for (const [key, event, main, lower, earlier] of [
  ["severe", "a treatment-emergent adverse event of grade 3 or higher", 67, 13, 10],
  ["serious", "a serious adverse event", 49, 9, 9],
  ["crs", "cytokine release syndrome of grade 3 or higher", 10, 2, 2],
  ["neuro", "a neurologic event of grade 3 or higher", 21, 6, 5],
  ["infection", "an infection of grade 3 or higher", 26, 3, 2],
] as const) {
  pivotal(key, ae, `At the pivotal brexu-cel dose, ${main} of 68 patients had ${event}.`, monitoring, single);
  lowDose("low-" + key, ae, `At the lower brexu-cel dose, ${lower} of 14 patients had ${event}.`, monitoring, single);
  axi("axi-" + key, ae, `Among axi-cel recipients, ${earlier} of 10 patients had ${event}.`, monitoring, single);
}
