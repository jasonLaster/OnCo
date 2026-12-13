import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { firstLineMcc } from "./cutaneous-scc-merkel/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./vulvar-cancer/bindings";
import { advanced } from "./vulvar-cancer/situations";

// NCBI PMC efetch, 2026-12-12. Raw JATS SHA-256 before whitespace
// normalisation and table cell separation. No external supplements.
// PMC8330584  b6cdbc441aebf0c26946fe09c68a97e413da2a2bdf8b0d2c4a2b32707d5be923
// PMC9388376  09a6218ee09d12b3ea05346632ea8a64f5ac4204d4768b621026c7322d9799db
// PMC11585925  de3d80f8579d5ea2e2560fc3c13c8e845a7d30612b0374065b65cc71911137b0
// PMC12359524  b912d33f6c89178e4e1a2743e3fb0daf91459f98f5af7301d0c086abf3ac5ef4
// The correction to the glioma report (PMC12003165) replaces histology images.

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Reading = { assay?: string; applicability?: Line["applicability"]; inference?: Line["inference"] };
const os = "overall-survival";
const pfs = "progression-free-survival";
const orr = "objective-response";
const ae = "adverse-event";
const stop = "treatment-discontinuation";

function singleArm(
  tag: string, population: Situation, intervention: ResultBindingInput["intervention"],
  regimen: string, cohorts: SliceAddition["cohorts"] = [],
) {
  const slice: SliceAddition = { cohorts, bindings: [], claims: [], defeaters: [] };
  function record(key: string, endpoint: Endpoint, statement: string, reading: Reading = {}) {
    const result = `p06-rare-${tag}-${key}`;
    const safety = endpoint === ae || endpoint === stop;
    const { assay, applicability, inference = safety ? "rate-description" : "single-arm" } = reading;
    const treatment = { intervention, regimen, assay };
    slice.bindings.push({ result, population, endpoint, ...treatment, comparatorKind: "none" });
    slice.claims.push({
      id: result, statement, situation: population, ...treatment, outcome: { endpoint },
      kind: safety ? "safety" : "rate", evidence: [{ result, direction: "supports", inference, applicability }],
    });
    slice.defeaters.push({
      id: result + "-no-control", kind: "undercutting", status: "open", target: { claim: result }, basis: { result },
      statement: "There was no control group. The study cannot show how often this outcome would occur with another treatment.",
    });
    if (endpoint === pfs || endpoint === orr || endpoint === "complete-response" || endpoint === "clinical-complete-response") {
      slice.defeaters.push({
        id: result + "-survival-limit", kind: "undermining", status: "open", target: { claim: result }, basis: { result },
        statement: endpoint === pfs
          ? "Time without progression alone cannot establish that treatment extends life."
          : "Tumour response alone cannot establish that treatment extends life.",
      });
    }
  }
  return { slice, record };
}

const { slice: sarcoma, record: dart } = singleArm("dart", { cancer: "angiosarcoma" },
  ["ipilimumab", "nivolumab"], "Ipilimumab and nivolumab for metastatic or unresectable angiosarcoma", [
    { id: "p06-rare-dart", trial: "dart-s1609", n: 16, description: "DART cohort 51, eligible patients treated for angiosarcoma" },
    { id: "p06-rare-dart-face", trial: "dart-s1609", n: 5, containedIn: "p06-rare-dart", description: "Cutaneous primary on the scalp or face" },
  ]);
dart("orr", orr, "In advanced angiosarcoma, 4 of 16 patients had a confirmed response to ipilimumab and nivolumab. The analysis counted patients without scans as nonresponders.");
dart("face-orr", orr, "Among patients with angiosarcoma of the scalp or face, 3 of 5 had a confirmed response to ipilimumab and nivolumab.", {
  applicability: { subgroup: "The investigators did not plan this small subset analysis in advance. It cannot establish a difference by primary site." },
});
dart("pfs", pfs, "At 6 months after starting ipilimumab and nivolumab, an estimated 38% were alive without progression.");
dart("os", os, "Median overall survival from registration had not been reached. Median follow-up among those still alive was 12.1 months.");
dart("any", ae, "Investigators attributed an adverse event to ipilimumab and nivolumab in 12 of 16 patients.");
dart("severe", ae, "Grade 3 or 4 treatment-related adverse events affected 4 of 16 patients with angiosarcoma.");
dart("serious", ae, "Serious treatment-related adverse events affected 3 of 16 patients with angiosarcoma.");
dart("stop", stop, "Toxicity led 2 of 16 patients with angiosarcoma to stop treatment.");
dart("fatal", ae, "Investigators attributed no deaths among 16 patients with angiosarcoma to the study drugs.");
dart("immune", ae, "Immune-mediated adverse events affected 11 of 16 patients with angiosarcoma.");
dart("immune-severe", ae, "Grade 3 or 4 immune-mediated adverse events affected 2 of 16 patients with angiosarcoma.");

// Trial-era histology included tumours now classified as IDH-mutant astrocytoma.
// MGMT protein staining is a separate measurement from promoter methylation.
const { slice: brain, record: glioma } = singleArm("g47", { cancer: "glioblastoma" },
  [{ kind: "procedure", id: "intratumoral-g47-delta" }], "Intratumoral G47∆ for residual or recurrent glioblastoma after radiotherapy and temozolomide", [
    { id: "p06-rare-g47", n: 19, description: "UMIN000015995, full analysis set with residual or recurrent glioblastoma by trial-era histology" },
  ]);
glioma("os-year", os, "In this trial of residual or recurrent glioblastoma, 84.2% were alive a year after starting treatment. The trial stopped early.");
glioma("os", os, "Median overall survival was 20.2 months from the first injection into the tumour.");
glioma("pfs", pfs, "Median time from the first injection to progression or death was 4.7 months.");
glioma("surgery-os", os, "Median overall survival from initial surgery was 28.8 months among patients who later received the injections.", {
  applicability: { analysis: "This exploratory estimate includes time before study treatment. Participants had to live long enough to enter the study." },
});
const marker: Reading = {
  inference: "prognostic-association",
  applicability: { analysis: "The post hoc log-rank tests compared marker groups on the same regimen. They cannot test an interaction with treatment." },
};
const idh = { ...marker, assay: "IDH1 R132H immunohistochemistry, clone H09" };
const mgmt = { ...marker, assay: "MGMT protein immunohistochemistry, clone MT3.1" };
glioma("idh-os", os, "From the first injection, median survival was 20.9 months with wild-type IDH1 and 19.4 months with mutant IDH1. The comparison showed no clear difference.", idh);
glioma("idh-surgery-os", os, "From initial surgery, median survival was 28.8 months with wild-type IDH1 and 23.6 months with mutant IDH1. The comparison showed no clear difference.", idh);
glioma("mgmt-os", os, "From the first injection, median survival was 20.2 months with negative MGMT protein staining and 16.2 months with positive staining. The comparison showed no clear difference.", mgmt);
glioma("mgmt-surgery-os", os, "From initial surgery, median survival was 23.6 months with negative MGMT protein staining and 28.8 months with positive staining. The comparison showed no clear difference.", mgmt);
glioma("pr", orr, "Best response on imaging was a partial response in 1 of 19 patients and stable disease in 18.");
glioma("any", ae, "All 19 patients experienced an adverse event attributed to the injected treatment.");
glioma("lymphocytes", ae, "A grade 3 or higher fall in lymphocyte count affected 5 of 19 patients. All recovered without treatment.");
glioma("fever", ae, "A serious treatment-related fever prolonged the hospital stay of 1 of 19 patients.");
glioma("fatal", ae, "One of 19 patients died 15 months after the last injection in an event judged unrelated to treatment.");
brain.defeaters.push({
  id: "p06-rare-g47-size", kind: "undercutting", status: "residual", target: { claim: "p06-rare-g47-os" },
  statement: "Patients who lived longest had smaller tumours at baseline. Grouping patients by how long they lived cannot identify who benefited from treatment.",
  basis: { quote: {
    label: "Results, Efficacy, baseline tumour area by subsequent survival", checkedOn: "2026-12-12",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9388376/",
    text: "Three patients (no. 6, no. 14, no. 18) died within 1 yr of G47∆ therapy (<1-yr group), whereas five patients (no. 2, no. 9, no. 10, no. 11, no. 17) survived longer than 3 yr after G47∆ therapy (>3-yr group; Table 2). The mean tumor area (±s.d.) at the initiation of G47∆ therapy of the <1-yr group and that of the >3-yr group were 1,014.1 ± 714.4 mm2 and 238.3 ± 120.0 mm2, respectively, indicating that patients who survived >3 yr had significantly smaller initial tumor sizes than those who survived <1 yr (P = 0.036, Mann–Whitney U-test).",
  } },
});

const { slice: vulvar, record: gog } = singleArm("gog", advanced, arms.gemcitabineChemoradiation,
  "Weekly cisplatin and gemcitabine with intensity-modulated radiotherapy for locally advanced vulvar squamous cell carcinoma");
gog("ccr", "clinical-complete-response", "After chemoradiation, 37 of 52 patients had a complete clinical response. Clinical status was missing for six patients.");
gog("pfs", pfs, "At 12 months, an estimated 74% of patients were alive without progression after chemoradiation.");
gog("os", os, "At 24 months, an estimated 70% of patients were alive in the chemoradiation study.");
gog("median-pfs", pfs, "The estimated median time to progression or death had not been reached in the chemoradiation study.");
gog("median-os", os, "Median overall survival had not been reached in the chemoradiation study.");
gog("severe", ae, "In the chemoradiation study, 44 of 52 patients had a grade 3 to 5 adverse event. An exploratory analysis found no clear association with age.");
gog("stop", stop, "Toxicity led 6 of 52 patients to leave the chemoradiation trial early.");
gog("fatal", ae, "Among 52 patients, 1 died suddenly during treatment. Investigators considered a link to treatment unlikely.");
gog("anaemia", ae, "Grade 3 anaemia affected 20 of 52 patients in the chemoradiation study.");
gog("leukopenia", ae, "Grade 4 leukopenia affected 8 of 52 patients in the chemoradiation study.");
gog("neutropenia", ae, "Grade 4 neutropenia affected 6 of 52 patients in the chemoradiation study.");
gog("platelets", ae, "Grade 4 thrombocytopenia affected 7 of 52 patients in the chemoradiation study.");
gog("dermatitis", ae, "Grade 3 radiation dermatitis affected 18 of 52 patients in the chemoradiation study.");

// Retain the existing response, median PFS, three-year OS and immune toxicity rows.
// Only the body statement on median OS by TPS is used from the subgroup report.
const { slice: merkel, record: pod } = singleArm("pod", firstLineMcc, ["retifanlimab"],
  "First-line retifanlimab for recurrent locally advanced or metastatic Merkel cell carcinoma", [
    { id: "p06-rare-pod-tps-low", trial: "pod1um-201", n: 76, containedIn: "csccm-pod", description: "PD-L1 tumour proportion score below 1% at screening" },
    { id: "p06-rare-pod-tps-positive", trial: "pod1um-201", n: 19, containedIn: "csccm-pod", description: "PD-L1 tumour proportion score at least 1% at screening" },
  ]);
pod("cr", "complete-response", "Independent review found complete responses in 18 of 101 patients receiving retifanlimab.");
pod("pfs", pfs, "At 12 months, an estimated 54% of patients receiving retifanlimab were alive without progression.");
pod("os", os, "Median overall survival had not been reached after a median follow-up of 35.7 months in the retifanlimab study.");
pod("os-12", os, "At 12 months, an estimated 79% of patients in the retifanlimab study were alive.");
pod("os-24", os, "At 24 months, an estimated 67% of patients in the retifanlimab study were alive.");
pod("os-48", os, "At 48 months, an estimated 58% of patients in the retifanlimab study were alive.");
const tps: Reading = {
  assay: "Central PD-L1 IHC 22C3, tumour proportion score",
  applicability: { subgroup: "Prespecification was described for response. Unreached medians cannot establish similar survival between marker groups." },
};
pod("tps-low", os, "With a PD-L1 tumour proportion score below 1%, median overall survival on retifanlimab had not been reached.", tps);
pod("tps-positive", os, "With a PD-L1 tumour proportion score of at least 1%, median overall survival on retifanlimab had not been reached.", tps);
pod("severe", ae, "Grade 3 or higher treatment-emergent adverse events affected 32 of 101 patients receiving retifanlimab.");
pod("serious", ae, "Serious treatment-emergent adverse events affected 26 of 101 patients receiving retifanlimab.");
pod("stop", stop, "Treatment-emergent adverse events led 21 of 101 patients to stop retifanlimab.");
pod("fatal", ae, "Fatal treatment-emergent adverse events occurred in 4 of 101 patients. This count alone cannot establish whether retifanlimab caused the deaths.");
pod("immune", ae, "Immune-related adverse events affected 35 of 101 patients receiving retifanlimab.");
pod("immune-stop", stop, "Immune-related adverse events led 9 of 101 patients to stop retifanlimab.");
pod("infusion", ae, "Infusion-related reactions affected 5 of 101 patients receiving retifanlimab.");

export const pool06CnsRareBackfill: Record<string, SliceAddition> = {
  "soft-tissue-sarcoma": sarcoma,
  "glioblastoma-mgmt": brain,
  "vulvar-cancer": vulvar,
  "cutaneous-scc-merkel": merkel,
};
