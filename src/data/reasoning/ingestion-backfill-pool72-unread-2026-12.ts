import type { Endpoint, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 of each response before parsing.
// PMC9161119 6c79e205ab5dbab04443ac8c5af13d7637a2c26a9a4e84cd14b662655356b6c1
// PMC9177850 213bdf2cc379924fec6cdad1c3df8ec8db51222bad6f302dbe51d163baaebfda
// PMC9638025 4cbd92ee74a34a48eeca3dc3e25d513ca401bfd962de9e02484dce8538ae0a12
// PMC5357737 d575b13d6413d33c9315f74c516b6f65a2663aa745e947f22711e3f4fd7697d3
// Each table citation names its row and column. Where both arms occupy separate
// cells, the second cell is preserved verbatim in context.

const limits = {
  pathway: "The trial compared care pathways at specialist centres. Follow-up could include further dermoscopy or confocal imaging in either arm.",
  rounding: "The abstract and results section disagree on the percentage reduction. The claim follows the results section.",
  selected: "The decision to excise differed between groups. These proportions describe the excised specimens and cannot establish sensitivity.",
  timing: "Clinicians chose the interval according to their uncertainty about the lesion. Timing was not randomised.",
  delay: "Some patients declined surgery or were lost to follow-up. The trial could have missed additional melanomas.",
  test: "The investigators selected the split partly on NCCN discrimination. Some slides came from after treatment. Ranking risk does not establish treatment benefit.",
  pre: "The investigators restricted the validation sample to men with only pretreatment slides. Discrimination in this subset does not show that using the model changes outcomes.",
  deaths: "The modelling study included men with usable digitised tissue. These crude death counts pool treatments over different lengths of follow-up.",
  costa: "The Costa Rican participants were older, with no age overlap for adjustment. An antibody response cannot establish cancer prevention.",
  historical: "Age and vaccine formulation differed between the Tanzanian and Indian cohorts. This historical comparison measures antibodies without establishing clinical protection.",
  adjust: "Adjustment for age leaves differences in setting and vaccine formulation. The antibody ratio cannot establish comparative protection.",
  young: "Investigators restricted this comparison to younger girls after the fact. They compared different vaccine formulations across countries.",
  interrupt: "Vaccination stopped during the trial. The authors analysed actual schedules as observational cohorts. The antibody assay cannot establish protection against cancer.",
  sample: "Cervical sampling covered a subset of vaccinated participants. Timing varied by schedule and a first detection need not persist.",
  persistent: "Only participants with repeat cervical samples could contribute. Follow-up was limited and few infections occurred.",
  reactions: "Investigators counted reactions across doses. Participants could contribute several doses, so the count cannot estimate the risk per person.",
};

const schedules = {
  rcm: ["adjunctive-confocal-imaging", "standard-dermoscopy"],
  timing: ["short-interval-digital-follow-up", "long-interval-digital-follow-up"],
  monitor: ["digital-follow-up-after-confocal-imaging"],
  both: ["both-melanoma-diagnostic-pathways"],
  model: ["multimodal-prostate-risk-model", "nccn-prostate-risk-groups"],
  histology: ["radiotherapy-trials-with-digitised-tissue"],
  cvt: ["doris-bivalent-single-dose", "costa-rica-bivalent-single-dose"],
  india: ["doris-nonavalent-single-dose", "india-quadrivalent-single-dose"],
  planned: ["quadrivalent-hpv-two-doses-six-months-apart", "quadrivalent-hpv-three-doses"],
  short: ["quadrivalent-hpv-two-doses-two-months-apart", "quadrivalent-hpv-three-doses"],
  one: ["quadrivalent-hpv-single-dose", "quadrivalent-hpv-three-doses"],
  tripleOnly: ["quadrivalent-hpv-three-doses"],
  plannedOnly: ["quadrivalent-hpv-two-doses-six-months-apart"],
  shortOnly: ["quadrivalent-hpv-two-doses-two-months-apart"],
  singleOnly: ["quadrivalent-hpv-single-dose"],
  pooled: ["quadrivalent-hpv-all-schedules"],
};

const additions: Record<string, SliceAddition> = {};

export function appendPool72(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    cohorts: [...slice.cohorts, ...extra.cohorts],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

function study(name: string, situation: Situation, cohorts: SliceAddition["cohorts"]) {
  const data: SliceAddition = additions[name] ??= { claims: [], bindings: [], cohorts: [], defeaters: [] };
  data.cohorts.push(...cohorts);
  return (id: string, endpoint: Endpoint, arm: keyof typeof schedules, inference: EvidenceLine["inference"],
    limit: keyof typeof limits, statement: string, notes: ("subgroup" | "analysis")[] = []) => {
    const [first, second] = schedules[arm];
    const item = (key: string) => ({ kind: "strategy" as const, id: key });
    const safety = endpoint === "adverse-event" || (arm === "monitor" && limit === "delay");
    // In these prevention cohorts the measured response is an antibody assay.
    // Infection is the event of interest. No cancer treatment was evaluated.
    const measure = endpoint === "objective-response" ? "HPV antibody response after vaccination" :
      endpoint === "event-free-survival" ? "HPV infection during follow-up" :
      arm === "model" ? "Discrimination of predicted risk" : "Observed outcomes";
    const contrast = {
      intervention: [item(first)], comparator: second ? [item(second)] : [],
      regimen: measure + " with " + schedules[arm].map(key => key.replaceAll("-", " ")).join(" versus "),
    };
    data.bindings.push({ result: id, population: situation, endpoint, ...contrast, comparatorKind: second ? "active" : "none" });
    data.claims.push({
      id, situation, statement, outcome: { endpoint }, ...contrast,
      kind: safety ? "safety" : arm === "model" ? "prognosis" : "rate",
      evidence: [{ result: id, direction: "supports", inference,
        applicability: Object.fromEntries(notes.map(key => [key, limits[limit]])) }],
    });
    const single = !second || inference === "cross-trial";
    data.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result: id },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: (single ? "This estimate has no concurrent control. " : "") + limits[limit],
    });
  };
}

// PMID 35648432
const melanoma = study("melanoma-io", { cancer: "melanoma" }, [
  { id: "p72-rcm", n: 3165,
    description: "Italian melanoma diagnostic trial, equivocal skin lesions at three referral centres (NCT04789421)" },
  { id: "p72-rcm-path", n: 2392, containedIn: "p72-rcm",
    description: "Lesions excised at baseline or during follow-up in either diagnostic arm" },
  { id: "p72-rcm-monitor", n: 853, containedIn: "p72-rcm", overlapsWith: ["p72-rcm-path"],
    description: "Lesions referred for digital follow-up in the confocal microscopy arm" },
  { id: "p72-rcm-late", n: 15, containedIn: "p72-rcm-monitor", overlapsWith: ["p72-rcm-path"],
    description: "Melanomas diagnosed by excision during digital follow-up" },
]);
melanoma("p72-rcm-nne", "treatment-received", "rcm", "rate-description", "pathway",
  "In the Italian trial, clinicians excised 3.0 lesions per melanoma with confocal imaging and 5.3 with standard care alone.");
melanoma("p72-rcm-reduction", "treatment-received", "rcm", "rate-description", "rounding",
  "The results section reports a 43.2% reduction in excisions per melanoma with adjunctive confocal microscopy.");
melanoma("p72-rcm-immediate", "treatment-received", "rcm", "rate-description", "pathway",
  "With adjunctive confocal imaging, 45.5% of lesions had a histological diagnosis at baseline compared with 98.4% with standard care alone.");
melanoma("p72-rcm-deferred", "treatment-received", "rcm", "rate-description", "pathway",
  "With adjunctive confocal imaging, 53.9% of lesions were referred for digital follow-up compared with 0.2% with standard care alone.");
melanoma("p72-rcm-refusal", "treatment-received", "rcm", "rate-description", "pathway",
  "With adjunctive confocal imaging, 0.6% of lesions remained undiagnosed because the patient declined excision compared with 1.5% with standard care alone.");
melanoma("p72-rcm-baseline-mel", "treatment-received", "rcm", "rate-description", "pathway",
  "At baseline, among all randomised lesions, 16.6% in the confocal arm and 18.6% in standard care had histology showing melanoma.");
melanoma("p72-rcm-baseline-other-cancer", "treatment-received", "rcm", "rate-description", "pathway",
  "At baseline, among all randomised lesions, 0.9% in the confocal arm and 2.3% in standard care had histology showing non-melanocytic malignancy.");
melanoma("p72-rcm-baseline-naevus", "treatment-received", "rcm", "rate-description", "pathway",
  "At baseline, among all randomised lesions, 26.2% in the confocal arm and 71.7% in standard care had histology showing a benign melanocytic lesion.");
melanoma("p72-rcm-baseline-other-benign", "treatment-received", "rcm", "rate-description", "pathway",
  "At baseline, among all randomised lesions, 0.9% in the confocal arm and 2.7% in standard care had histology showing a benign non-melanocytic lesion.");
melanoma("p72-rcm-baseline-inflammation", "treatment-received", "rcm", "rate-description", "pathway",
  "At baseline, among all randomised lesions, 0.9% in the confocal arm and 3.1% in standard care had histology showing a benign inflammatory lesion.");
melanoma("p72-rcm-excised", "treatment-received", "rcm", "rate-description", "pathway",
  "With adjunctive confocal imaging, 52.8% of lesions underwent excision by the end of follow-up compared with 98.4% with standard care alone.");
melanoma("p72-rcm-all-mel", "treatment-received", "rcm", "rate-description", "selected",
  "Among excised lesions, 33.2% in the confocal arm and 18.9% in standard care had histology showing melanoma.", ["subgroup"]);
melanoma("p72-rcm-all-other-cancer", "treatment-received", "rcm", "rate-description", "selected",
  "Among excised lesions, 1.9% in the confocal arm and 2.4% in standard care had histology showing non-melanocytic malignancy.", ["subgroup"]);
melanoma("p72-rcm-all-naevus", "treatment-received", "rcm", "rate-description", "selected",
  "Among excised lesions, 60.9% in the confocal arm and 72.9% in standard care had histology showing a benign melanocytic lesion.", ["subgroup"]);
melanoma("p72-rcm-all-other-benign", "treatment-received", "rcm", "rate-description", "selected",
  "Among excised lesions, 2% in the confocal arm and 2.7% in standard care had histology showing a benign non-melanocytic lesion.", ["subgroup"]);
melanoma("p72-rcm-all-inflammation", "treatment-received", "rcm", "rate-description", "selected",
  "Among excised lesions, 1.9% in the confocal arm and 3.1% in standard care had histology showing a benign inflammatory lesion.", ["subgroup"]);
melanoma("p72-rcm-timing", "treatment-received", "timing", "rate-description", "timing",
  "Clinicians referred 101 of 564 short-interval lesions and 21 of 289 long-interval lesions for excision after confocal imaging.", ["subgroup"]);
melanoma("p72-rcm-delayed", "treatment-received", "monitor", "single-arm", "delay",
  "After confocal assessment, follow-up identified melanoma in 15 of 853 lesions initially assigned to surveillance.", ["subgroup"]);
melanoma("p72-rcm-declined", "treatment-received", "both", "single-arm", "delay",
  "Across both diagnostic arms, 39 of 3165 participants declined excision.");
melanoma("p72-rcm-late-thick", "treatment-received", "monitor", "single-arm", "delay",
  "None of the 15 melanomas found on delayed excision after confocal imaging was thicker than 0.5 mm.", ["subgroup"]);

// PMID 35676445
const prostate = study("prostate-localised", { cancer: "prostate" }, [
  { id: "p72-nrg", n: 5654,
    description: "Men with localised prostate cancer and usable digitised slides from five NRG/RTOG radiotherapy trials" },
  { id: "p72-nrg-test", containedIn: "p72-nrg",
    description: "Held-out validation set from five NRG/RTOG radiotherapy trials, including men with post-treatment tissue" },
  { id: "p72-nrg-pre", n: 931, containedIn: "p72-nrg-test",
    description: "Validation subset with pretreatment prostate slides only" },
  { id: "p72-nrg-rtog-9202", n: 1180, containedIn: "p72-nrg", trial: "rtog-9202", overlapsWith: ["p72-nrg-test"],
    description: "RTOG-9202 participants with usable histopathology in the pooled prostate modelling study" },
  { id: "p72-nrg-rtog-9408", n: 1719, containedIn: "p72-nrg", trial: "rtog-9408", overlapsWith: ["p72-nrg-test"],
    description: "RTOG-9408 participants with usable histopathology in the pooled prostate modelling study" },
  { id: "p72-nrg-rtog-9413", n: 695, containedIn: "p72-nrg", overlapsWith: ["p72-nrg-test"],
    description: "RTOG-9413 participants with usable histopathology in the pooled prostate modelling study" },
  { id: "p72-nrg-rtog-9910", n: 976, containedIn: "p72-nrg", overlapsWith: ["p72-nrg-test"],
    description: "RTOG-9910 participants with usable histopathology in the pooled prostate modelling study" },
  { id: "p72-nrg-rtog-0126", n: 1084, containedIn: "p72-nrg", overlapsWith: ["p72-nrg-test"],
    description: "RTOG-0126 participants with usable histopathology in the pooled prostate modelling study" },
]);
prostate("p72-nrg-test-dm5", "distant-metastasis", "model", "prognostic-association", "test",
  "In the full validation set, the AUC for five-year distant metastasis was 0.84 with the multimodal model and 0.74 with NCCN risk groups.");
prostate("p72-nrg-pre-dm5", "distant-metastasis", "model", "prognostic-association", "pre",
  "With pretreatment slides only, the AUC for five-year distant metastasis was 0.83 with the multimodal model and 0.72 with NCCN risk groups.", ["subgroup"]);
prostate("p72-nrg-pre-dm10", "distant-metastasis", "model", "prognostic-association", "pre",
  "With pretreatment slides only, the AUC for ten-year distant metastasis was 0.78 with the multimodal model and 0.69 with NCCN risk groups.", ["subgroup"]);
prostate("p72-nrg-test-bf5", "biochemical-or-clinical-failure", "model", "prognostic-association", "test",
  "In the full validation set, the AUC for five-year biochemical failure was 0.67 with the multimodal model and 0.59 with NCCN risk groups.");
prostate("p72-nrg-pre-bf5", "biochemical-or-clinical-failure", "model", "prognostic-association", "pre",
  "With pretreatment slides only, the AUC for five-year biochemical failure was 0.69 with the multimodal model and 0.61 with NCCN risk groups.", ["subgroup"]);
prostate("p72-nrg-pre-bf10", "biochemical-or-clinical-failure", "model", "prognostic-association", "pre",
  "With pretreatment slides only, the AUC for ten-year biochemical failure was 0.68 with the multimodal model and 0.62 with NCCN risk groups.", ["subgroup"]);
prostate("p72-nrg-test-pcss", "disease-specific-survival", "model", "prognostic-association", "test",
  "In the full validation set, the AUC for ten-year prostate cancer-specific survival was 0.77 with the multimodal model and 0.68 with NCCN risk groups.");
prostate("p72-nrg-pre-pcss", "disease-specific-survival", "model", "prognostic-association", "pre",
  "With pretreatment slides only, the AUC for ten-year prostate cancer-specific survival was 0.77 with the multimodal model and 0.67 with NCCN risk groups.", ["subgroup"]);
prostate("p72-nrg-test-os", "overall-survival", "model", "prognostic-association", "test",
  "In the full validation set, the AUC for ten-year overall survival was 0.65 with the multimodal model and 0.59 with NCCN risk groups.");
prostate("p72-nrg-pre-os", "overall-survival", "model", "prognostic-association", "pre",
  "With pretreatment slides only, the AUC for ten-year overall survival was 0.65 with the multimodal model and 0.57 with NCCN risk groups.", ["subgroup"]);
prostate("p72-nrg-rtog-9202-deaths", "overall-survival", "histology", "single-arm", "deaths",
  "In the RTOG-9202 subset, 944 of 1180 men with digitised tissue died during follow-up.", ["subgroup"]);
prostate("p72-nrg-rtog-9408-deaths", "overall-survival", "histology", "single-arm", "deaths",
  "In the RTOG-9408 subset, 1154 of 1719 men with digitised tissue died during follow-up.", ["subgroup"]);
prostate("p72-nrg-rtog-9413-deaths", "overall-survival", "histology", "single-arm", "deaths",
  "In the RTOG-9413 subset, 504 of 695 men with digitised tissue died during follow-up.", ["subgroup"]);
prostate("p72-nrg-rtog-9910-deaths", "overall-survival", "histology", "single-arm", "deaths",
  "In the RTOG-9910 subset, 297 of 976 men with digitised tissue died during follow-up.", ["subgroup"]);
prostate("p72-nrg-rtog-0126-deaths", "overall-survival", "histology", "single-arm", "deaths",
  "In the RTOG-0126 subset, 505 of 1084 men with digitised tissue died during follow-up.", ["subgroup"]);
prostate("p72-nrg-deaths", "overall-survival", "histology", "single-arm", "deaths",
  "Across the five trials, 3404 of 5654 men with digitised tissue died during follow-up.");

// PMID 36113532
const doris = study("gynae-endometrial-cervical", { cancer: "cervical" }, [
  { id: "p72-doris",
    description: "DoRIS (NCT02834637) one-dose immunobridging analysis in Tanzanian girls and historical one-dose recipients from Costa Rica and India" },
  { id: "p72-doris-cvt-hpv16", n: 245, containedIn: "p72-doris",
    description: "DoRIS bivalent versus Costa Rica bivalent at 24 months, HPV16 per-protocol population" },
  { id: "p72-doris-india-hpv16", n: 276, containedIn: "p72-doris", overlapsWith: ["p72-india-one"],
    description: "DoRIS nonavalent versus IARC India quadrivalent at 24 months, HPV16 per-protocol population" },
  { id: "p72-doris-young-hpv16", n: 213, containedIn: "p72-doris-india-hpv16", overlapsWith: ["p72-india-one"],
    description: "DoRIS nonavalent versus IARC India quadrivalent at 24 months, HPV16 per-protocol population, girls younger than 15 only" },
  { id: "p72-doris-cvt-hpv18", n: 238, containedIn: "p72-doris", overlapsWith: ["p72-doris-cvt-hpv16"],
    description: "DoRIS bivalent versus Costa Rica bivalent at 24 months, HPV18 per-protocol population" },
  { id: "p72-doris-india-hpv18", n: 265, containedIn: "p72-doris", overlapsWith: ["p72-doris-india-hpv16", "p72-india-one"],
    description: "DoRIS nonavalent versus IARC India quadrivalent at 24 months, HPV18 per-protocol population" },
  { id: "p72-doris-young-hpv18", n: 205, containedIn: "p72-doris-india-hpv18", overlapsWith: ["p72-doris-young-hpv16", "p72-india-one"],
    description: "DoRIS nonavalent versus IARC India quadrivalent at 24 months, HPV18 per-protocol population, girls younger than 15 only" },
]);
doris("p72-doris-cvt-hpv16-gmc", "objective-response", "cvt", "cross-trial", "costa",
  "After one dose, the geometric mean HPV16 antibody concentration was 22.9 IU/mL in DoRIS and 17.7 IU/mL in Costa Rica.");
doris("p72-doris-cvt-hpv16-ratio", "objective-response", "cvt", "cross-trial", "costa",
  "After one dose, the HPV16 antibody concentration ratio for DoRIS versus Costa Rica was 1.3 (95% CI 1 to 1.68).");
doris("p72-doris-cvt-hpv16-sero", "objective-response", "cvt", "cross-trial", "costa",
  "After one dose, 147 of 148 DoRIS participants and 96 of 97 in Costa Rica developed detectable HPV16 antibodies.");
doris("p72-doris-india-hpv16-gmc", "objective-response", "india", "cross-trial", "historical",
  "After one dose, the geometric mean HPV16 antibody concentration was 13.7 IU/mL in DoRIS and 6.7 IU/mL in India.");
doris("p72-doris-india-hpv16-ratio", "objective-response", "india", "cross-trial", "historical",
  "After one dose, the HPV16 antibody concentration ratio for DoRIS versus India was 2.05 (95% CI 1.61 to 2.61).");
doris("p72-doris-india-hpv16-adjusted", "objective-response", "india", "cross-trial", "adjust",
  "After one dose, the age-adjusted HPV16 antibody concentration ratio for DoRIS versus India was 1.29 (95% CI 0.91 to 1.82).");
doris("p72-doris-india-hpv16-sero", "objective-response", "india", "cross-trial", "historical",
  "After one dose, 144 of 145 DoRIS participants and 121 of 131 in India developed detectable HPV16 antibodies.");
doris("p72-doris-young-hpv16-gmc", "objective-response", "india", "cross-trial", "young",
  "In the post hoc comparison restricted to girls younger than fifteen, the geometric mean HPV16 antibody concentration was 13.7 IU/mL in DoRIS and 9.7 IU/mL in India.", ["subgroup", "analysis"]);
doris("p72-doris-young-hpv16-ratio", "objective-response", "india", "cross-trial", "young",
  "In the post hoc comparison restricted to girls younger than fifteen, the HPV16 antibody concentration ratio for DoRIS versus India was 1.42 (95% CI 1.1 to 1.83).", ["subgroup", "analysis"]);
doris("p72-doris-young-hpv16-adjusted", "objective-response", "india", "cross-trial", "young",
  "In the post hoc comparison restricted to girls younger than fifteen, the age-adjusted HPV16 antibody concentration ratio for DoRIS versus India was 1.29 (95% CI 0.94 to 1.76).", ["subgroup", "analysis"]);
doris("p72-doris-young-hpv16-sero", "objective-response", "india", "cross-trial", "young",
  "In the post hoc comparison of girls younger than fifteen, the difference in HPV16 seroconversion rates (DoRIS minus India) was −0.7 percentage points.", ["subgroup", "analysis"]);
doris("p72-doris-cvt-hpv18-gmc", "objective-response", "cvt", "cross-trial", "costa",
  "After one dose, the geometric mean HPV18 antibody concentration was 9.9 IU/mL in DoRIS and 8 IU/mL in Costa Rica.");
doris("p72-doris-cvt-hpv18-ratio", "objective-response", "cvt", "cross-trial", "costa",
  "After one dose, the HPV18 antibody concentration ratio for DoRIS versus Costa Rica was 1.23 (95% CI 0.95 to 1.6).");
doris("p72-doris-cvt-hpv18-sero", "objective-response", "cvt", "cross-trial", "costa",
  "After one dose, 139 of 141 DoRIS participants and 96 of 97 in Costa Rica developed detectable HPV18 antibodies.");
doris("p72-doris-india-hpv18-gmc", "objective-response", "india", "cross-trial", "historical",
  "After one dose, the geometric mean HPV18 antibody concentration was 5.7 IU/mL in DoRIS and 2.2 IU/mL in India.");
doris("p72-doris-india-hpv18-ratio", "objective-response", "india", "cross-trial", "historical",
  "After one dose, the HPV18 antibody concentration ratio for DoRIS versus India was 2.57 (95% CI 2.02 to 3.27).");
doris("p72-doris-india-hpv18-adjusted", "objective-response", "india", "cross-trial", "adjust",
  "After one dose, the age-adjusted HPV18 antibody concentration ratio for DoRIS versus India was 1.75 (95% CI 1.22 to 2.5).");
doris("p72-doris-india-hpv18-sero", "objective-response", "india", "cross-trial", "historical",
  "After one dose, 133 of 136 DoRIS participants and 99 of 129 in India developed detectable HPV18 antibodies.");
doris("p72-doris-young-hpv18-gmc", "objective-response", "india", "cross-trial", "young",
  "In the post hoc comparison restricted to girls younger than fifteen, the geometric mean HPV18 antibody concentration was 5.7 IU/mL in DoRIS and 2.7 IU/mL in India.", ["subgroup", "analysis"]);
doris("p72-doris-young-hpv18-ratio", "objective-response", "india", "cross-trial", "young",
  "In the post hoc comparison restricted to girls younger than fifteen, the HPV18 antibody concentration ratio for DoRIS versus India was 2.12 (95% CI 1.59 to 2.83).", ["subgroup", "analysis"]);
doris("p72-doris-young-hpv18-adjusted", "objective-response", "india", "cross-trial", "young",
  "In the post hoc comparison restricted to girls younger than fifteen, the age-adjusted HPV18 antibody concentration ratio for DoRIS versus India was 1.75 (95% CI 1.23 to 2.49).", ["subgroup", "analysis"]);
doris("p72-doris-young-hpv18-sero", "objective-response", "india", "cross-trial", "young",
  "In the post hoc comparison restricted to girls younger than fifteen, the HPV18 seroconversion rate in DoRIS was 15.2 percentage points higher than in India.", ["subgroup", "analysis"]);

// PMID 26652797
const india = study("gynae-endometrial-cervical", { cancer: "cervical" }, [
  { id: "p72-india", n: 17729, trial: "iarc-india-hpv-dose-study",
    description: "IARC India, girls aged 10 to 18 vaccinated before the suspension of recruitment (NCT00923702)" },
  { id: "p72-india-one", n: 4950, containedIn: "p72-india", trial: "iarc-india-hpv-dose-study",
    description: "Girls who received only one dose before the interruption in India" },
  { id: "p72-india-immune", containedIn: "p72-india", trial: "iarc-india-hpv-dose-study", overlapsWith: ["p72-india-one"],
    description: "IARC India, participants sampled for antibody analyses by actual vaccination schedule" },
  { id: "p72-india-swab", n: 2649, containedIn: "p72-india", trial: "iarc-india-hpv-dose-study", overlapsWith: ["p72-india-one"],
    description: "IARC India, participants with at least one cervical sample" },
  { id: "p72-india-repeat", n: 838, containedIn: "p72-india-swab", trial: "iarc-india-hpv-dose-study",
    description: "IARC India, participants with at least two cervical samples" },
  { id: "p72-india-swab-three", n: 536, containedIn: "p72-india-swab", trial: "iarc-india-hpv-dose-study", overlapsWith: ["p72-india-repeat"],
    description: "IARC India, women providing cervical samples after three doses" },
  { id: "p72-india-swab-planned", n: 526, containedIn: "p72-india-swab", trial: "iarc-india-hpv-dose-study", overlapsWith: ["p72-india-repeat"],
    description: "IARC India, women providing cervical samples after two doses at least six months apart" },
  { id: "p72-india-swab-short", n: 717, containedIn: "p72-india-swab", trial: "iarc-india-hpv-dose-study", overlapsWith: ["p72-india-repeat"],
    description: "IARC India, women providing cervical samples after two doses about two months apart" },
  { id: "p72-india-swab-one", n: 870, containedIn: ["p72-india-swab", "p72-india-one"], trial: "iarc-india-hpv-dose-study", overlapsWith: ["p72-india-repeat"],
    description: "IARC India, women providing cervical samples after one dose only" },
]);
india("p72-india-planned-7-hpv16", "objective-response", "planned", "observational-comparison", "interrupt",
  "At month 7, the HPV16 binding antibody ratio for two doses at least six months apart versus three doses was 1.12 (95% CI 1.02 to 1.23).");
india("p72-india-planned-7-hpv18", "objective-response", "planned", "observational-comparison", "interrupt",
  "At month 7, the HPV18 binding antibody ratio for two doses at least six months apart versus three doses was 1.04 (95% CI 0.92 to 1.19).");
india("p72-india-planned-7-hpv6", "objective-response", "planned", "observational-comparison", "interrupt",
  "At month 7, the HPV6 binding antibody ratio for two doses at least six months apart versus three doses was 1.04 (95% CI 0.97 to 1.13).");
india("p72-india-planned-7-hpv11", "objective-response", "planned", "observational-comparison", "interrupt",
  "At month 7, the HPV11 binding antibody ratio for two doses at least six months apart versus three doses was 1.12 (95% CI 1.06 to 1.19).");
india("p72-india-short-18-hpv16", "objective-response", "short", "observational-comparison", "interrupt",
  "At month 18, the HPV16 binding antibody ratio for two doses about two months apart versus three doses was 0.33 (95% CI 0.29 to 0.38).");
india("p72-india-short-18-hpv18", "objective-response", "short", "observational-comparison", "interrupt",
  "At month 18, the HPV18 binding antibody ratio for two doses about two months apart versus three doses was 0.51 (95% CI 0.43 to 0.59).");
india("p72-india-short-18-hpv6", "objective-response", "short", "observational-comparison", "interrupt",
  "At month 18, the HPV6 binding antibody ratio for two doses about two months apart versus three doses was 0.48 (95% CI 0.42 to 0.55).");
india("p72-india-short-18-hpv11", "objective-response", "short", "observational-comparison", "interrupt",
  "At month 18, the HPV11 binding antibody ratio for two doses about two months apart versus three doses was 0.4 (95% CI 0.35 to 0.45).");
india("p72-india-one-18-hpv16", "objective-response", "one", "observational-comparison", "interrupt",
  "At month 18, the HPV16 binding antibody ratio for one dose only versus three doses was 0.09 (95% CI 0.08 to 0.11).");
india("p72-india-one-18-hpv18", "objective-response", "one", "observational-comparison", "interrupt",
  "At month 18, the HPV18 binding antibody ratio for one dose only versus three doses was 0.12 (95% CI 0.1 to 0.14).");
india("p72-india-one-18-hpv6", "objective-response", "one", "observational-comparison", "interrupt",
  "At month 18, the HPV6 binding antibody ratio for one dose only versus three doses was 0.17 (95% CI 0.15 to 0.2).");
india("p72-india-one-18-hpv11", "objective-response", "one", "observational-comparison", "interrupt",
  "At month 18, the HPV11 binding antibody ratio for one dose only versus three doses was 0.12 (95% CI 0.11 to 0.14).");
india("p72-india-short-36-hpv16", "objective-response", "short", "observational-comparison", "interrupt",
  "At month 36, the HPV16 binding antibody ratio for two doses about two months apart versus three doses was 0.62 (95% CI 0.54 to 0.71).");
india("p72-india-short-36-hpv18", "objective-response", "short", "observational-comparison", "interrupt",
  "At month 36, the HPV18 binding antibody ratio for two doses about two months apart versus three doses was 0.55 (95% CI 0.47 to 0.64).");
india("p72-india-short-36-hpv6", "objective-response", "short", "observational-comparison", "interrupt",
  "At month 36, the HPV6 binding antibody ratio for two doses about two months apart versus three doses was 0.46 (95% CI 0.4 to 0.53).");
india("p72-india-short-36-hpv11", "objective-response", "short", "observational-comparison", "interrupt",
  "At month 36, the HPV11 binding antibody ratio for two doses about two months apart versus three doses was 0.39 (95% CI 0.34 to 0.45).");
india("p72-india-one-36-hpv16", "objective-response", "one", "observational-comparison", "interrupt",
  "At month 36, the HPV16 binding antibody ratio for one dose only versus three doses was 0.33 (95% CI 0.28 to 0.37).");
india("p72-india-one-36-hpv18", "objective-response", "one", "observational-comparison", "interrupt",
  "At month 36, the HPV18 binding antibody ratio for one dose only versus three doses was 0.25 (95% CI 0.21 to 0.29).");
india("p72-india-one-36-hpv6", "objective-response", "one", "observational-comparison", "interrupt",
  "At month 36, the HPV6 binding antibody ratio for one dose only versus three doses was 0.21 (95% CI 0.18 to 0.24).");
india("p72-india-one-36-hpv11", "objective-response", "one", "observational-comparison", "interrupt",
  "At month 36, the HPV11 binding antibody ratio for one dose only versus three doses was 0.18 (95% CI 0.16 to 0.21).");
india("p72-india-planned-gmt-hpv16", "objective-response", "planned", "observational-comparison", "interrupt",
  "At month 18, the HPV16 neutralising antibody titre ratio for two doses at least six months apart versus three doses was 1 (95% CI 0.69 to 1.45).");
india("p72-india-planned-gmt-hpv18", "objective-response", "planned", "observational-comparison", "interrupt",
  "At month 18, the HPV18 neutralising antibody titre ratio for two doses at least six months apart versus three doses was 0.42 (95% CI 0.27 to 0.65).");
india("p72-india-short-gmt-hpv16", "objective-response", "short", "observational-comparison", "interrupt",
  "At month 18, the HPV16 neutralising antibody titre ratio for two doses about two months apart versus three doses was 0.23 (95% CI 0.16 to 0.34).");
india("p72-india-one-avidity-hpv16", "objective-response", "one", "observational-comparison", "interrupt",
  "At month 18, the HPV16 antibody avidity ratio for one dose only versus three doses was 1.1 (95% CI 1.01 to 1.19).");
india("p72-india-swab-three-high", "event-free-survival", "tripleOnly", "single-arm", "sample",
  "After three doses, 0.4% of 536 participants tested in India had a new infection with HPV16 or HPV18.", ["subgroup"]);
india("p72-india-swab-three-hpv16", "event-free-survival", "tripleOnly", "single-arm", "sample",
  "After three doses, 0.4% of 536 participants tested in India had a new infection with HPV16.", ["subgroup"]);
india("p72-india-swab-three-hpv18", "event-free-survival", "tripleOnly", "single-arm", "sample",
  "After three doses, 0% of 536 participants tested in India had a new infection with HPV18.", ["subgroup"]);
india("p72-india-swab-three-low", "event-free-survival", "tripleOnly", "single-arm", "sample",
  "After three doses, 0.2% of 536 participants tested in India had a new infection with HPV6 or HPV11.", ["subgroup"]);
india("p72-india-swab-three-vaccine", "event-free-survival", "tripleOnly", "single-arm", "sample",
  "After three doses, 0.6% of 536 participants tested in India had a new infection with any vaccine HPV type.", ["subgroup"]);
india("p72-india-swab-three-cross", "event-free-survival", "tripleOnly", "single-arm", "sample",
  "After three doses, 6% of 536 participants tested in India had a new infection with HPV31, HPV33 or HPV45.", ["subgroup"]);
india("p72-india-swab-three-other", "event-free-survival", "tripleOnly", "single-arm", "sample",
  "After three doses, 13.8% of 536 participants tested in India had a new infection with other non-vaccine HPV types, excluding HPV31, HPV33 and HPV45.", ["subgroup"]);
india("p72-india-swab-planned-high", "event-free-survival", "plannedOnly", "single-arm", "sample",
  "After two doses at least six months apart, 0.8% of 526 participants tested in India had a new infection with HPV16 or HPV18.", ["subgroup"]);
india("p72-india-swab-planned-hpv16", "event-free-survival", "plannedOnly", "single-arm", "sample",
  "After two doses at least six months apart, 0.6% of 526 participants tested in India had a new infection with HPV16.", ["subgroup"]);
india("p72-india-swab-planned-hpv18", "event-free-survival", "plannedOnly", "single-arm", "sample",
  "After two doses at least six months apart, 0.2% of 526 participants tested in India had a new infection with HPV18.", ["subgroup"]);
india("p72-india-swab-planned-low", "event-free-survival", "plannedOnly", "single-arm", "sample",
  "After two doses at least six months apart, 0.2% of 526 participants tested in India had a new infection with HPV6 or HPV11.", ["subgroup"]);
india("p72-india-swab-planned-vaccine", "event-free-survival", "plannedOnly", "single-arm", "sample",
  "After two doses at least six months apart, 1% of 526 participants tested in India had a new infection with any vaccine HPV type.", ["subgroup"]);
india("p72-india-swab-planned-cross", "event-free-survival", "plannedOnly", "single-arm", "sample",
  "After two doses at least six months apart, 4.9% of 526 participants tested in India had a new infection with HPV31, HPV33 or HPV45.", ["subgroup"]);
india("p72-india-swab-planned-other", "event-free-survival", "plannedOnly", "single-arm", "sample",
  "After two doses at least six months apart, 9.1% of 526 participants tested in India had a new infection with other non-vaccine HPV types, excluding HPV31, HPV33 and HPV45.", ["subgroup"]);
india("p72-india-swab-short-high", "event-free-survival", "shortOnly", "single-arm", "sample",
  "After two doses about two months apart, 1.3% of 717 participants tested in India had a new infection with HPV16 or HPV18.", ["subgroup"]);
india("p72-india-swab-short-hpv16", "event-free-survival", "shortOnly", "single-arm", "sample",
  "After two doses about two months apart, 1.1% of 717 participants tested in India had a new infection with HPV16.", ["subgroup"]);
india("p72-india-swab-short-hpv18", "event-free-survival", "shortOnly", "single-arm", "sample",
  "After two doses about two months apart, 0.1% of 717 participants tested in India had a new infection with HPV18.", ["subgroup"]);
india("p72-india-swab-short-low", "event-free-survival", "shortOnly", "single-arm", "sample",
  "After two doses about two months apart, 0.7% of 717 participants tested in India had a new infection with HPV6 or HPV11.", ["subgroup"]);
india("p72-india-swab-short-vaccine", "event-free-survival", "shortOnly", "single-arm", "sample",
  "After two doses about two months apart, 2% of 717 participants tested in India had a new infection with any vaccine HPV type.", ["subgroup"]);
india("p72-india-swab-short-cross", "event-free-survival", "shortOnly", "single-arm", "sample",
  "After two doses about two months apart, 4.6% of 717 participants tested in India had a new infection with HPV31, HPV33 or HPV45.", ["subgroup"]);
india("p72-india-swab-short-other", "event-free-survival", "shortOnly", "single-arm", "sample",
  "After two doses about two months apart, 9.5% of 717 participants tested in India had a new infection with other non-vaccine HPV types, excluding HPV31, HPV33 and HPV45.", ["subgroup"]);
india("p72-india-swab-one-high", "event-free-survival", "singleOnly", "single-arm", "sample",
  "After one dose only, 1.1% of 870 participants tested in India had a new infection with HPV16 or HPV18.", ["subgroup"]);
india("p72-india-swab-one-hpv16", "event-free-survival", "singleOnly", "single-arm", "sample",
  "After one dose only, 1% of 870 participants tested in India had a new infection with HPV16.", ["subgroup"]);
india("p72-india-swab-one-hpv18", "event-free-survival", "singleOnly", "single-arm", "sample",
  "After one dose only, 0.1% of 870 participants tested in India had a new infection with HPV18.", ["subgroup"]);
india("p72-india-swab-one-low", "event-free-survival", "singleOnly", "single-arm", "sample",
  "After one dose only, 0.5% of 870 participants tested in India had a new infection with HPV6 or HPV11.", ["subgroup"]);
india("p72-india-swab-one-vaccine", "event-free-survival", "singleOnly", "single-arm", "sample",
  "After one dose only, 1.6% of 870 participants tested in India had a new infection with any vaccine HPV type.", ["subgroup"]);
india("p72-india-swab-one-cross", "event-free-survival", "singleOnly", "single-arm", "sample",
  "After one dose only, 8.9% of 870 participants tested in India had a new infection with HPV31, HPV33 or HPV45.", ["subgroup"]);
india("p72-india-swab-one-other", "event-free-survival", "singleOnly", "single-arm", "sample",
  "After one dose only, 13.6% of 870 participants tested in India had a new infection with other non-vaccine HPV types, excluding HPV31, HPV33 and HPV45.", ["subgroup"]);
india("p72-india-persistent", "event-free-survival", "pooled", "single-arm", "persistent",
  "The Indian study found no persistent HPV16 or HPV18 infections among 838 participants with repeat samples.");
india("p72-india-pain", "adverse-event", "pooled", "single-arm", "reactions",
  "In India, investigators recorded 1092 episodes of injection-site pain within 15 days of vaccination across all schedules.");
india("p72-india-fever", "adverse-event", "pooled", "single-arm", "reactions",
  "In India, investigators recorded 293 episodes of low-grade fever within 15 days of vaccination across all schedules.");
india("p72-india-swelling", "adverse-event", "pooled", "single-arm", "reactions",
  "In India, investigators recorded 124 episodes of injection-site swelling within 15 days of vaccination across all schedules.");
india("p72-india-dizziness", "adverse-event", "pooled", "single-arm", "reactions",
  "In India, investigators recorded 64 episodes of dizziness within 15 days of vaccination across all schedules.");
india("p72-india-headache", "adverse-event", "pooled", "single-arm", "reactions",
  "In India, investigators recorded 49 episodes of headache within 15 days of vaccination across all schedules.");
india("p72-india-nausea", "adverse-event", "pooled", "single-arm", "reactions",
  "In India, investigators recorded 30 episodes of nausea within 15 days of vaccination across all schedules.");
india("p72-india-rash", "adverse-event", "pooled", "single-arm", "reactions",
  "In India, investigators recorded 15 episodes of skin rash within 15 days of vaccination across all schedules.");
india("p72-india-diarrhoea", "adverse-event", "pooled", "single-arm", "reactions",
  "In India, investigators recorded 13 episodes of diarrhoea within 15 days of vaccination across all schedules.");
india("p72-india-cramps", "adverse-event", "pooled", "single-arm", "reactions",
  "In India, investigators recorded 13 episodes of abdominal cramps within 15 days of vaccination across all schedules.");
india("p72-india-fainting", "adverse-event", "pooled", "single-arm", "reactions",
  "In India, investigators recorded 10 episodes of fainting within 15 days of vaccination across all schedules.");
