import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { later } from "./metastatic-colorectal/situations";
import { NEOADJUVANT } from "./hr-positive-cdk46/situations";
import { uro } from "./urothelial-treatment/situations";

// SHA-256 of the Europe PMC fullTextXML responses before whitespace normalisation.
// PMC12541864  cfc8b8c65196c18b1901dd38bfbbd7748106d11176a4039fd59fe9bf20af4bec
// PMC11405281  6650eb1501c014acc96c09f7fe8b7506070571e1d446e6e89e5963c78a2733a7
// PMC10278525  8f5231e484e92071df622697507626ddd6b5045c44712a4fef3596e47c61ec82
// PMC11835712  8ee09d8085b459174c058121b5f618ffdd718159c3566e58afceabf6e2a39437

const slice = (cohorts: SliceAddition["cohorts"]): SliceAddition => ({ cohorts, bindings: [], claims: [], defeaters: [] });
const lung = slice([
  { id: "p21-unr-glory-treated", trial: "nct04270591", n: 84, description: "GLORY, all patients who received gumarontinib" },
  { id: "p21-unr-glory-eff", trial: "nct04270591", n: 79, containedIn: "p21-unr-glory-treated", description: "Centrally confirmed MET exon skipping with a valid baseline tumour assessment" },
  { id: "p21-unr-glory-naive", trial: "nct04270591", n: 44, containedIn: "p21-unr-glory-eff", description: "No prior systemic therapy" },
  { id: "p21-unr-glory-prior", trial: "nct04270591", n: 35, containedIn: "p21-unr-glory-eff", description: "Previously treated" },
]);
const bowel = slice([
  { id: "p21-unr-bot-treated", n: 148, description: "C-800-01, all treated patients with microsatellite-stable metastatic colorectal cancer receiving the combination" },
  { id: "p21-unr-bot-eff", n: 101, containedIn: "p21-unr-bot-treated", description: "Response-evaluable at the cutoff with at least six months of follow-up" },
  { id: "p21-unr-bot-lm", n: 24, containedIn: "p21-unr-bot-eff", description: "Active liver metastases" },
  { id: "p21-unr-bot-nlm", n: 77, containedIn: "p21-unr-bot-eff", description: "No active liver metastases, including previously treated liver metastases" },
]);
const bladder = slice([
  { id: "p21-unr-kam-treated", n: 13, description: "KAMELEON, treated HER2-positive urothelial bladder cancer cohort only" },
]);
const breast = slice([
  { id: "p21-unr-kn-eff", trial: "nct03725059", n: 1278, description: "KEYNOTE-756, all randomised patients" },
  { id: "p21-unr-kn-treated", trial: "nct03725059", containedIn: "p21-unr-kn-eff", description: "Safety set, received trial drug or underwent surgery or both" },
  { id: "p21-unr-kn-neg", trial: "nct03725059", containedIn: "p21-unr-kn-eff", n: 307, description: "PD-L1 CPS below 1" },
  { id: "p21-unr-kn-pos", trial: "nct03725059", containedIn: "p21-unr-kn-eff", n: 971, description: "PD-L1 CPS at least 1" },
  { id: "p21-unr-kn-high", trial: "nct03725059", containedIn: "p21-unr-kn-pos", n: 512, description: "PD-L1 CPS at least 10" },
  { id: "p21-unr-kn-very-high", trial: "nct03725059", containedIn: "p21-unr-kn-high", n: 254, description: "PD-L1 CPS at least 20, post hoc" },
  { id: "p21-unr-kn-er-low", trial: "nct03725059", containedIn: "p21-unr-kn-eff", description: "ER positivity below 10%" },
  { id: "p21-unr-kn-er-high", trial: "nct03725059", containedIn: "p21-unr-kn-eff", description: "ER positivity at least 10%" },
]);

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;
function report(data: SliceAddition, tag: string, population: Situation, contrast: Contrast, limitation: string) {
  const { intervention, comparator, regimen, assay, comparatorKind } = contrast;
  return (key: string, endpoint: Endpoint, statement: string, reading?: "subset" | "exploratory" | "exploratory-subset" | "planned" | "post-hoc") => {
    const result = `p21-unr-${tag}-${key}`;
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    const single = comparatorKind === "none";
    const effect = data === breast && !safety;
    const applicability = {
      ...(reading === "post-hoc" && { analysis: "The investigators examined this threshold after the fact." }),
      ...(reading?.startsWith("exploratory") && { analysis: "These exploratory data do not establish a treatment effect." }),
      ...((reading?.endsWith("subset") || reading === "post-hoc") && { subgroup: "The report does not establish this subgroup as prespecified." }),
    };
    data.bindings.push({ result, population, endpoint, ...contrast });
    data.claims.push({
      id: result, statement, situation: population, intervention, comparator, regimen, assay, outcome: { endpoint },
      kind: safety ? "safety" : effect ? "effect" : "rate",
      evidence: [{ result, direction: "supports", applicability,
        inference: single ? "single-arm" : !effect ? "rate-description" : reading ? "randomized-subgroup" : "randomized-comparison" }],
    });
    data.defeaters.push({
      id: result + (single ? "-no-control" : "-limit"), target: { claim: result }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual", statement: limitation,
    });
    if (!safety && endpoint !== "overall-survival") data.defeaters.push({
      id: result + "-surrogate", target: { claim: result }, basis: { result }, kind: "undermining", status: "open",
      statement: "This measure alone cannot establish whether treatment helps people live longer.",
    });
  };
}

const glory = report(lung, "glory", { cancer: "nsclc", driverAlteration: ["met-exon14-skipping"] },
  { intervention: ["glumetinib"], comparatorKind: "none", regimen: "Gumarontinib in locally advanced or metastatic NSCLC with MET exon skipping" },
  "GLORY had no control arm. Patients with and without prior treatment were not randomly assigned to those groups.");

const bot = report(bowel, "bot", { ...later, mismatchRepair: ["proficient"] },
  { intervention: ["botensilimab", "balstilimab"], comparatorKind: "none" },
  "The combination had no control arm. Efficacy required sufficient follow-up, and recruitment later focused on patients without active liver metastases.");

const kam = report(bladder, "kam", uro, {
  intervention: ["trastuzumab-emtansine"], comparatorKind: "none", assay: "Central HER2 IHC, Ventana PATHWAY 4B5, 3+ in ≥30% of tumour cells",
  regimen: "Trastuzumab emtansine in advanced HER2-positive urothelial bladder cancer",
}, "Recruitment stopped early. This small bladder cancer cohort had no control arm.");

const chemotherapy = [{ kind: "strategy" as const, id: "neoadjuvant-taxane-anthracycline-cyclophosphamide" }];
const regimen: Contrast = {
  intervention: ["pembrolizumab", ...chemotherapy], comparator: chemotherapy, comparatorKind: "active",
  regimen: "Pembrolizumab or placebo with the same neoadjuvant chemotherapy in high-risk early ER-positive, HER2-negative breast cancer",
};
const kn = report(breast, "kn", NEOADJUVANT, regimen,
  "The analysis covers treatment before surgery. It cannot resolve later outcomes or toxicities during adjuvant treatment.");
const cps = report(breast, "kn", NEOADJUVANT, { ...regimen, assay: "PD-L1 IHC 22C3 pharmDx, combined positive score" },
  "The score thresholds overlap. The intervals were not adjusted for multiple comparisons and no reported interaction test establishes a difference across score groups.");
const er = report(breast, "kn", NEOADJUVANT, regimen,
  "These subgroup estimates cannot establish that the effect varies with oestrogen receptor staining.");

glory("orr", "objective-response", "In GLORY, independent reviewers reported a response rate of 65.8% overall with gumarontinib.");
glory("pfs", "progression-free-survival", "In GLORY, median time to progression or death was 7.7 months overall on independent review.");
glory("os", "overall-survival", "In GLORY, median overall survival was 19.4 months overall with gumarontinib.");
glory("orr-naive", "objective-response", "In GLORY, independent reviewers reported a response rate of 70.5% in patients without prior treatment with gumarontinib.", "subset");
glory("pfs-naive", "progression-free-survival", "In GLORY, median time to progression or death was 9.7 months in patients without prior treatment on independent review.", "subset");
glory("os-naive", "overall-survival", "In GLORY, median overall survival was 25.4 months in patients without prior treatment with gumarontinib.", "subset");
glory("orr-prior", "objective-response", "In GLORY, independent reviewers reported a response rate of 60% in previously treated patients with gumarontinib.", "subset");
glory("pfs-prior", "progression-free-survival", "In GLORY, median time to progression or death was 7.6 months in previously treated patients on independent review.", "subset");
glory("os-prior", "overall-survival", "In GLORY, median overall survival was 16.3 months in previously treated patients with gumarontinib.", "subset");
glory("orr-local", "objective-response", "Investigators recorded a response in 41 of 79 evaluable patients in GLORY.");
glory("any", "adverse-event", "In GLORY, 84 of 84 patients treated with gumarontinib had an adverse event during treatment.");
glory("related", "adverse-event", "In GLORY, 82 of 84 patients treated with gumarontinib had an event considered treatment related.");
glory("severe", "adverse-event", "In GLORY, 54 of 84 patients treated with gumarontinib had an adverse event of grade 3 or higher.");
glory("related-severe", "adverse-event", "In GLORY, 45 of 84 patients treated with gumarontinib had a treatment-related event of grade 3 or higher.");
glory("serious", "adverse-event", "In GLORY, 37 of 84 patients treated with gumarontinib had a serious adverse event.");
glory("related-serious", "adverse-event", "In GLORY, 19 of 84 patients treated with gumarontinib had a serious event attributed to treatment.");
glory("hold", "adverse-event", "In GLORY, 30 of 84 patients treated with gumarontinib had a treatment interruption due to a side effect.");
glory("reduce", "adverse-event", "In GLORY, 31 of 84 patients treated with gumarontinib had a dose reduction due to a side effect.");
glory("stop", "treatment-discontinuation", "In GLORY, 7 of 84 patients treated with gumarontinib had treatment stopped because of a side effect.");
glory("fatal", "adverse-event", "In GLORY, 8 of 84 patients treated with gumarontinib had a fatal adverse event.");
glory("related-fatal", "adverse-event", "In GLORY, 3 of 84 treated patients died of unknown causes that investigators considered drug related.");
glory("oedema", "adverse-event", "In GLORY, 67 of 84 patients treated with gumarontinib developed treatment-related swelling.");
glory("oedema-severe", "adverse-event", "In GLORY, 18 of 84 patients had treatment-related swelling of grade 3 or higher.");

bot("orr", "objective-response", "17 of 101 evaluable patients responded to botensilimab plus balstilimab at the data cutoff.");
bot("pfs", "progression-free-survival", "Median time to progression or death was 3.5 months among evaluable patients on botensilimab plus balstilimab.");
bot("os", "overall-survival", "Median overall survival was 20.9 months among evaluable patients on botensilimab plus balstilimab.", "exploratory");
bot("os-year", "overall-survival", "Estimated overall survival at 12 months was 60% among evaluable patients on botensilimab plus balstilimab.", "exploratory");
bot("orr-nlm", "objective-response", "17 of 77 patients without active liver metastases responded to botensilimab plus balstilimab at the data cutoff.", "exploratory-subset");
bot("pfs-nlm", "progression-free-survival", "Median time to progression or death was 4.1 months in patients without active liver metastases on botensilimab plus balstilimab.", "exploratory-subset");
bot("os-nlm", "overall-survival", "Median overall survival was 20.9 months in patients without active liver metastases on botensilimab plus balstilimab.", "exploratory-subset");
bot("os-year-nlm", "overall-survival", "Estimated overall survival at 12 months was 69% in patients without active liver metastases on botensilimab plus balstilimab.", "exploratory-subset");
bot("orr-lm", "objective-response", "0 of 24 patients with active liver metastases responded to botensilimab plus balstilimab at the data cutoff.", "exploratory-subset");
bot("pfs-lm", "progression-free-survival", "Median time to progression or death was 1.4 months in patients with active liver metastases on botensilimab plus balstilimab.", "exploratory-subset");
bot("os-lm", "overall-survival", "Median overall survival was 7.4 months in patients with active liver metastases on botensilimab plus balstilimab.", "exploratory-subset");
bot("os-year-lm", "overall-survival", "Estimated overall survival at 12 months was 30% in patients with active liver metastases on botensilimab plus balstilimab.", "exploratory-subset");
bot("related", "adverse-event", "131 of 148 patients receiving botensilimab plus balstilimab had a treatment-related adverse event.");
bot("fatigue", "adverse-event", "52 of 148 patients receiving botensilimab plus balstilimab had fatigue attributed to treatment.");
bot("diarrhea", "adverse-event", "47 of 148 patients receiving botensilimab plus balstilimab had diarrhea attributed to treatment.");
bot("pyrexia", "adverse-event", "36 of 148 patients receiving botensilimab plus balstilimab had pyrexia attributed to treatment.");
bot("decreased-appetite", "adverse-event", "33 of 148 patients receiving botensilimab plus balstilimab had decreased appetite attributed to treatment.");
bot("chills", "adverse-event", "30 of 148 patients receiving botensilimab plus balstilimab had chills attributed to treatment.");
bot("itching", "adverse-event", "28 of 148 patients receiving botensilimab plus balstilimab had itching attributed to treatment.");
bot("nausea", "adverse-event", "27 of 148 patients receiving botensilimab plus balstilimab had nausea attributed to treatment.");
bot("colitis", "adverse-event", "26 of 148 patients receiving botensilimab plus balstilimab had colitis attributed to treatment.");
bot("maculopapular-rash", "adverse-event", "25 of 148 patients receiving botensilimab plus balstilimab had maculopapular rash attributed to treatment.");
bot("arthralgia", "adverse-event", "21 of 148 patients receiving botensilimab plus balstilimab had arthralgia attributed to treatment.");
bot("increased-alanine-aminotransferase", "adverse-event", "19 of 148 patients receiving botensilimab plus balstilimab had increased alanine aminotransferase attributed to treatment.");
bot("anemia", "adverse-event", "16 of 148 patients receiving botensilimab plus balstilimab had anemia attributed to treatment.");
bot("hold", "adverse-event", "Side effects led to an interruption of treatment in 47 of 148 patients receiving botensilimab plus balstilimab.");
bot("stop-any", "treatment-discontinuation", "Side effects led to discontinuation of at least one drug in 42 of 148 patients receiving botensilimab plus balstilimab.");
bot("stop-both", "treatment-discontinuation", "Side effects led to discontinuation of both drugs in 18 of 148 patients receiving botensilimab plus balstilimab.");
bot("grade-3", "adverse-event", "46 of 148 patients receiving botensilimab plus balstilimab had a grade 3 treatment-related event.");
bot("grade-4", "adverse-event", "2 of 148 patients receiving botensilimab plus balstilimab had a grade 4 treatment-related event.");

kam("orr", "objective-response", "In KAMELEON, the confirmed response rate among 13 patients with urothelial bladder cancer was 38.5%. All responses were partial.");
kam("cr", "complete-response", "None of the 13 patients with bladder cancer had a complete response to trastuzumab emtansine in KAMELEON.");
kam("pfs", "progression-free-survival", "In the KAMELEON bladder cancer cohort, median time to progression or death was 2.2 months from starting treatment.");
kam("os", "overall-survival", "In the KAMELEON bladder cancer cohort, median overall survival was 7.03 months from starting treatment.");
kam("any", "adverse-event", "In the KAMELEON bladder cancer cohort, 11 of 13 patients had an adverse event.");
kam("fever", "adverse-event", "In the KAMELEON bladder cancer cohort, 5 of 13 patients had fever.");
kam("weakness", "adverse-event", "In the KAMELEON bladder cancer cohort, 4 of 13 patients had weakness.");
kam("severe", "adverse-event", "In the KAMELEON bladder cancer cohort, 7 of 13 patients had an adverse event of grade 3 or higher.");
kam("serious", "adverse-event", "In the KAMELEON bladder cancer cohort, 6 of 13 patients had a serious adverse event.");
kam("related", "adverse-event", "In the KAMELEON bladder cancer cohort, 11 of 13 patients had an event attributed to treatment.");
kam("stop", "treatment-discontinuation", "In the KAMELEON bladder cancer cohort, 3 of 13 patients had an adverse event that led to stopping treatment.");
kam("fatal", "adverse-event", "In the KAMELEON bladder cancer cohort, 3 of 13 patients had a fatal adverse event. Investigators considered these deaths unrelated to treatment.");

kn("pcr", "pathologic-complete-response", "Pathological complete response occurred in 154 of 635 patients assigned pembrolizumab plus chemotherapy and 100 of 643 assigned placebo plus chemotherapy. The estimated difference was 8.5 percentage points.");
kn("pcr-strict", "pathologic-complete-response", "Using the stricter breast and node definition, pathological complete response was 21.3% with pembrolizumab plus chemotherapy and 12.8% with placebo plus chemotherapy.");
kn("pcr-breast", "pathologic-complete-response", "Using the breast-only definition, pathological complete response was 29.4% with pembrolizumab plus chemotherapy and 18.2% with placebo plus chemotherapy.");
cps("neg", "pathologic-complete-response", "With a PD-L1 combined positive score below 1, the estimated difference in pathological complete response was 4.5 percentage points in favour of adding pembrolizumab. The interval included no difference.", "planned");
cps("pos", "pathologic-complete-response", "With a PD-L1 combined positive score of at least 1, the estimated difference in pathological complete response was 9.8 percentage points in favour of adding pembrolizumab.", "planned");
cps("high", "pathologic-complete-response", "With a PD-L1 combined positive score of at least 10, the estimated difference in pathological complete response was 13.2 percentage points in favour of adding pembrolizumab.", "planned");
cps("very-high", "pathologic-complete-response", "With a PD-L1 combined positive score of at least 20, the estimated difference in pathological complete response was 17.4 percentage points in favour of adding pembrolizumab. This analysis was post hoc.", "post-hoc");
er("er-low", "pathologic-complete-response", "With oestrogen receptor staining below 10%, pathological complete response occurred in 19 of 34 patients with pembrolizumab plus chemotherapy and 13 of 43 with placebo plus chemotherapy.", "subset");
er("er-high", "pathologic-complete-response", "With oestrogen receptor staining of at least 10%, pathological complete response occurred in 135 of 601 patients with pembrolizumab plus chemotherapy and 87 of 600 with placebo plus chemotherapy.", "subset");
kn("any", "adverse-event", "Before surgery, 634 of 634 patients on pembrolizumab plus chemotherapy and 638 of 642 on placebo plus chemotherapy experienced an adverse event.");
kn("related", "adverse-event", "Before surgery, 624 of 634 patients on pembrolizumab plus chemotherapy and 633 of 642 on placebo plus chemotherapy experienced a treatment-related adverse event.");
kn("alopecia", "adverse-event", "Before surgery, 406 of 634 patients on pembrolizumab plus chemotherapy and 391 of 642 on placebo plus chemotherapy experienced hair loss.");
kn("nausea", "adverse-event", "Before surgery, 306 of 634 patients on pembrolizumab plus chemotherapy and 321 of 642 on placebo plus chemotherapy experienced nausea.");
kn("anaemia", "adverse-event", "Before surgery, 205 of 634 patients on pembrolizumab plus chemotherapy and 164 of 642 on placebo plus chemotherapy experienced anaemia.");
kn("fatigue", "adverse-event", "Before surgery, 190 of 634 patients on pembrolizumab plus chemotherapy and 180 of 642 on placebo plus chemotherapy experienced fatigue.");
kn("diarrhoea", "adverse-event", "Before surgery, 172 of 634 patients on pembrolizumab plus chemotherapy and 130 of 642 on placebo plus chemotherapy experienced diarrhoea.");
kn("neutropenia", "adverse-event", "Before surgery, 146 of 634 patients on pembrolizumab plus chemotherapy and 158 of 642 on placebo plus chemotherapy experienced neutropenia.");
kn("neuropathy", "adverse-event", "Before surgery, 111 of 634 patients on pembrolizumab plus chemotherapy and 130 of 642 on placebo plus chemotherapy experienced peripheral neuropathy.");
kn("immune", "adverse-event", "Before surgery, 208 of 634 patients on pembrolizumab plus chemotherapy and 45 of 642 on placebo plus chemotherapy experienced an immune-mediated event.");
kn("hypothyroidism", "adverse-event", "Before surgery, 111 of 634 patients on pembrolizumab plus chemotherapy and 11 of 642 on placebo plus chemotherapy experienced hypothyroidism.");
kn("hyperthyroidism", "adverse-event", "Before surgery, 57 of 634 patients on pembrolizumab plus chemotherapy and 3 of 642 on placebo plus chemotherapy experienced hyperthyroidism.");
kn("pneumonitis", "adverse-event", "Before surgery, 18 of 634 patients on pembrolizumab plus chemotherapy and 9 of 642 on placebo plus chemotherapy experienced pneumonitis.");
kn("adrenal", "adverse-event", "Before surgery, 16 of 634 patients on pembrolizumab plus chemotherapy and 0 of 642 on placebo plus chemotherapy experienced adrenal insufficiency.");
kn("skin", "adverse-event", "Before surgery, 14 of 634 patients on pembrolizumab plus chemotherapy and 3 of 642 on placebo plus chemotherapy experienced a severe skin reaction.");
kn("hypophysitis", "adverse-event", "Before surgery, 12 of 634 patients on pembrolizumab plus chemotherapy and 1 of 642 on placebo plus chemotherapy experienced hypophysitis.");
kn("hepatitis", "adverse-event", "Before surgery, 8 of 634 patients on pembrolizumab plus chemotherapy and 3 of 642 on placebo plus chemotherapy experienced hepatitis.");
kn("colitis", "adverse-event", "Before surgery, 6 of 634 patients on pembrolizumab plus chemotherapy and 5 of 642 on placebo plus chemotherapy experienced colitis.");
kn("severe", "adverse-event", "Before surgery, 333 of 634 patients on pembrolizumab plus chemotherapy and 298 of 642 on placebo plus chemotherapy had a treatment-related event of grade 3 or higher.");
kn("severe-immune", "adverse-event", "Before surgery, 45 of 634 patients on pembrolizumab plus chemotherapy and 8 of 642 on placebo plus chemotherapy had an immune-mediated event of grade 3 or 4.");
kn("stop", "treatment-discontinuation", "Before surgery, 121 of 634 patients on pembrolizumab plus chemotherapy and 65 of 642 on placebo plus chemotherapy had a side effect that led to stopping at least one study treatment.");

export const pool21UnreadBackfill: Record<string, SliceAddition> = {
  "metastatic-nsclc": lung,
  "metastatic-colorectal": bowel,
  "urothelial-treatment": bladder,
  "hr-positive-cdk46": breast,
};
