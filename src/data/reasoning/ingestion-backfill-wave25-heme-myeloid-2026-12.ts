import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms as aml } from "./aml-mds-treatment/bindings";
import { unfit } from "./aml-mds-treatment/situations";
import { first } from "./cml-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { limitationBasis, type Limitation } from "./ingestion-limitations";
import { arms as mpn } from "./mpn-treatment/bindings";
import { comfort2 } from "./mpn-treatment/situations";
import { cep } from "./myeloma-treatment/bindings";

function addition(...cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { bindings: [], claims: [], defeaters: [], cohorts };
}

const all = addition({
  id: "all-r3-analysis", trial: "ukallr3", n: 212,
  description: "ALL R3 analysed 103 children assigned mitoxantrone and 109 assigned idarubicin after early closure of randomisation.",
});
const myeloid = addition(
  { id: "mds-1102-registered", trial: "bmt-ctn-1102", n: 384, description: "All registered candidates, grouped by identification of a matched donor within 90 days." },
  { id: "mds-1102-transplanted", trial: "bmt-ctn-1102", n: 216, containedIn: "mds-1102-registered",
    description: "Donor-arm participants transplanted within six months of assignment." },
  { id: "aml-viale-c-safety", trial: "viale-c", n: 210, containedIn: "aml-viale-c",
    description: "VIALE-C participants given at least one dose, 142 on venetoclax and 68 on placebo." },
);
const cml = addition(...["low", "intermediate", "high"].map(risk => ({
  id: "cml-enestnd-" + risk, trial: "cml-enestnd", containedIn: "cml-enestnd",
  description: "ENESTnd participants with " + risk + " Sokal risk at diagnosis across all three arms.",
})));
const fibrosis = addition({
  id: "mpn-comfort2-exposed", trial: "comfort-ii", n: 191, containedIn: "mpn-comfort-2-itt",
  description: "Everyone who received ruxolitinib in COMFORT-II, including 45 people who switched from best available therapy.",
});
const myeloma = addition();

export const wave25HemeMyeloidBackfill: Record<string, SliceAddition> = {
  "mpn-treatment": fibrosis,
  "all-treatment": all,
  "cml-treatment": cml,
  "aml-mds-treatment": myeloid,
  "myeloma-treatment": myeloma,
};

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
type Line = NonNullable<ClaimInput["evidence"]>[number];
const os = "overall-survival";
const pfs = "progression-free-survival";
const lfs = "event-free-survival"; // Death or transformation to AML, not relapse after a remission.
const ae = "adverse-event";
const stop = "treatment-discontinuation";

function report(slice: SliceAddition, prefix: string, population: Situation, arms: Arms) {
  return (key: string, endpoint: Endpoint, statement: string, limitation?: Limitation,
    inference: Line["inference"] = arms.comparatorKind === "none" ? "single-arm" : "rate-description",
    applicability?: Line["applicability"]) => {
    const id = prefix + key;
    slice.bindings.push({ result: id, population, endpoint, comparatorKind: "active", ...arms });
    slice.claims.push({
      id, statement, situation: population, outcome: { endpoint },
      intervention: arms.intervention, comparator: arms.comparator, regimen: arms.regimen,
      kind: endpoint === ae || endpoint === stop ? "safety" : inference.startsWith("randomized") ? "effect" : "rate",
      evidence: [{ result: id, direction: "supports", inference, applicability }],
    });
    if (limitation) slice.defeaters.push({
      id: id + "-limit", kind: "undercutting", status: "open",
      target: { claim: id }, ...limitationBasis(id, limitation),
    });
  };
}

const relapse = report(all, "all-r3-", {
  cancer: "all-paediatric-relapsed",
}, { intervention: ["mitoxantrone"], comparator: ["idarubicin"], regimen: "ALL R3 induction at first relapse, ages 1–18" });
const early = "Randomisation closed early. The investigators did not adjust the final analysis for earlier looks at the data.";
relapse("pfs-adjusted", pfs, "In children at first relapse, mitoxantrone improved progression-free survival compared with idarubicin after adjustment for baseline risks.", early, "randomized-comparison");
relapse("os-adjusted", os, "In children at first relapse, overall survival was longer with mitoxantrone than with idarubicin after adjustment for baseline risks.", early, "randomized-comparison");
const exploratory = { analysis: "This exploratory analysis separated causes of the first event." };
relapse("disease-events", pfs, "Mitoxantrone reduced first events related to leukaemia compared with idarubicin.", undefined, "randomized-comparison", exploratory);
relapse("treatment-events", ae, "The trial found no clear difference in the combined risk of treatment-related death or a second cancer as the first event.",
  "There were few events and the interval includes no difference.", "randomized-comparison", exploratory);
relapse("treatment-death", ae, "Treatment-related death was the first event in 10 of 103 children on mitoxantrone and 18 of 109 on idarubicin.",
  "Deaths following relapse do not enter this count.", "rate-description", exploratory);
relapse("severe-rate", ae, "Children assigned mitoxantrone had fewer grade 3 or higher toxic effects per patient across the trial.",
  "The pattern varied by phase. Toxic effects were worse on mitoxantrone in later chemotherapy phases.", "randomized-comparison");

// Donor availability determined assignment. Some patients with donors did not undergo transplant and vice versa.
const mds = { cancer: "mds-higher-risk" };
const donor = report(myeloid, "mds-1102-", mds, {
  intervention: [{ kind: "observation", id: "matched-donor-identified" }],
  comparator: [{ kind: "observation", id: "no-matched-donor-identified" }],
});
const selection = {
  statement: "The study grouped transplant candidates aged 50 to 75 by donor availability. Selection and deaths during the search could influence the comparison.",
  basis: { quote: { label: "BMT CTN 1102, Subjects and Treatment", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8791814/",
    text: "Eligible subjects were between 50 and 75 years of age and were considered to be candidates for RIC HCT", checkedOn: "2026-12-12" } },
};
donor("os", os, "Adjusted three-year survival was 47.9% with a matched donor and 26.6% without one.", selection,
  "observational-comparison", { immature: "The monitoring board released the results after the second interim analysis." });
donor("lfs", lfs, "At three years, 35.8% with a matched donor and 20.6% without one were alive without progression to acute myeloid leukaemia.", selection, "observational-comparison");
const interaction = "The prespecified interaction test cannot rule out smaller differences between groups. Donor availability was not randomised.";
donor("os-age", os, "The association between donor availability and three-year survival did not clearly vary by age (interaction P = 0.73).", interaction, "observational-comparison");
donor("os-hma", os, "Response to hypomethylating therapy did not clearly modify the association between donor availability and three-year survival (interaction P = 0.33).", interaction, "observational-comparison");
donor("lfs-age", lfs, "For three-year leukaemia-free survival, the donor comparison showed no clear interaction with age (P = 0.90).", interaction, "observational-comparison");
donor("lfs-hma", lfs, "For three-year leukaemia-free survival, the donor comparison showed no clear interaction with response to hypomethylating therapy (P = 0.99).", interaction, "observational-comparison");
const transplant = report(myeloid, "mds-1102-", mds, { intervention: [{ kind: "procedure", id: "stem-cell-transplant" }], comparator: [], comparatorKind: "none" });
const recipients = "Only donor-arm patients who underwent transplantation within six months contributed. Their follow-up began at transplant.";
transplant("gvhd", ae, "Among transplant recipients, 17.1% developed grade III or IV acute graft-versus-host disease by day 100.", recipients);
transplant("trm", ae, "Estimated treatment-related mortality reached 20.6% by 27 months after transplant.", recipients);

// Both dose comparisons share the imatinib arm. The trial did not directly compare the two doses.
for (const dose of [300, 400]) {
  const lower = dose === 300;
  const enest = report(cml, "cml-enestnd-" + dose + "-", first, {
    intervention: [{ kind: "drug", id: "nilotinib", qualifier: dose + "-mg-twice-daily" }], comparator: ["imatinib"],
  });
  const drug = "nilotinib " + dose + " mg twice daily";
  enest("os-5y", os, lower
    ? "At the five-year analysis, survival did not clearly differ between nilotinib 300 mg twice daily and imatinib."
    : "At the five-year analysis, the nominal overall survival comparison favoured nilotinib 400 mg twice daily over imatinib.",
    "The authors treated these tests as descriptive without adjustment for multiple comparisons. Longer follow-up is available.",
    "randomized-comparison", lower ? { imprecise: "The interval includes both benefit and harm." } : undefined);
  enest("severe-5y", ae, `Grade 3 or 4 adverse events affected ${lower ? "169 of 279" : "198 of 277"} on ${drug} and 165 of 280 on imatinib.`);
  enest("serious-5y", ae, `Serious adverse events affected ${lower ? "72 of 279" : "91 of 277"} on ${drug} and 71 of 280 on imatinib.`);
  enest("stop-5y", stop, `Adverse events led ${lower ? "34 of 279" : "55 of 277"} on ${drug} and 39 of 280 on imatinib to stop study treatment.`);
  for (const [risk, a, b] of [["low", lower ? 97 : 99, 100], ["intermediate", lower ? 93.8 : 96.9, 88.5], ["high", lower ? 88.8 : 91.5, 84.2]]) {
    enest(risk + "-os-5y", os, `With ${risk} Sokal risk, estimated five-year survival was ${a}% on ${drug} and ${b}% on imatinib.`,
      "The reported rates do not establish a difference in treatment effect by Sokal risk.", "rate-description",
      { subgroup: "Randomisation was stratified by Sokal risk. The report does not state whether these survival comparisons were prespecified." });
  }
}

const comfort = report(fibrosis, "mpn-comfort2-", comfort2, mpn.comfort2);
comfort("survival-5y", os, "Five-year survival was estimated at 56% with ruxolitinib and 44% with best available therapy.",
  "Many people assigned best available therapy later received ruxolitinib. The original comparison did not establish a survival benefit.");
comfort("rpsft-5y", os, "In the five-year COMFORT-II analysis of myelofibrosis, the crossover-adjusted RPSFT overall survival hazard ratio for ruxolitinib versus best available therapy was 0.44 (95% CI 0.18 to 1.04; 32 recensored deaths and 2.7-year median survival in the best available therapy group), still allowing no difference.",
  "The model assumes that starting ruxolitinib after crossover multiplies remaining survival by a common factor. The trial cannot verify that assumption.",
  "randomized-comparison", { imprecise: "The confidence interval includes no effect." });
const exposure = "The trial counted events per 100 patient-years during randomised treatment. These rates exclude later crossover and extension periods.";
comfort("severe", ae, "Grade 3 or 4 events occurred at rates of 41.7 per 100 patient-years on ruxolitinib and 35.8 on best available therapy.", exposure);
comfort("anaemia", ae, "Grade 3 or 4 anaemia occurred at rates of 12.3 per 100 patient-years on ruxolitinib and 7.5 on best available therapy.", exposure);
comfort("platelets", ae, "Grade 3 or 4 low platelet counts occurred at rates of 8.2 per 100 patient-years on ruxolitinib and 6.0 on best available therapy.", exposure);
comfort("pneumonia", ae, "Grade 3 or 4 pneumonia occurred at rates of 1.2 per 100 patient-years on ruxolitinib and 6.0 on best available therapy.", exposure);
comfort("stop", stop, "An adverse event was the main reason for stopping in 35 of 146 assigned ruxolitinib and 5 of 73 assigned best available therapy.",
  "Time on treatment differed substantially. The trial counted discontinuations after crossover separately.");
const exposed = report(fibrosis, "mpn-comfort2-", comfort2, { intervention: ["ruxolitinib"], comparator: [], comparatorKind: "none" });
const switched = "This group includes patients who crossed over from best available therapy.";
exposed("deaths", ae, "Of 191 people who received ruxolitinib, 21 died on treatment or within 28 days of stopping.", "Timing alone cannot establish that ruxolitinib caused a death.");
exposed("anaemia-exposed", ae, "Among people who received ruxolitinib, 22.5% experienced grade 3 or 4 anaemia.", switched);
exposed("platelets-exposed", ae, "Among people who received ruxolitinib, 15.2% experienced grade 3 or 4 low platelet counts.", switched);
exposed("pneumonia-exposed", ae, "Among people who received ruxolitinib, 5.8% experienced grade 3 or 4 pneumonia.", switched);

const viale = report(myeloid, "aml-viale-c-", unfit, { ...aml.vialeC, regimen: "Venetoclax or placebo with low-dose cytarabine" });
const windowNote = "The safety analysis counted events from the first dose through 30 days after the last dose. Exposure was longer on venetoclax.";
viale("severe-2021", ae, "Grade 3 or higher adverse events affected 138 of 142 on venetoclax and 65 of 68 on placebo, both with low-dose cytarabine.", windowNote);
viale("serious-2021", ae, "Serious adverse events affected 95 of 142 on venetoclax and 42 of 68 on placebo.", windowNote);
viale("neutropenia-2021", ae, "Grade 3 or higher neutropenia affected 69 of 142 on venetoclax and 12 of 68 on placebo.");
viale("platelets-2021", ae, "Grade 3 or higher low platelet counts affected 65 of 142 on venetoclax and 26 of 68 on placebo.");
viale("febrile-2021", ae, "Grade 3 or higher neutropenia with fever affected 46 of 142 on venetoclax and 20 of 68 on placebo.");
viale("fatal-2021", ae, "Fatal adverse events occurred in 23% on venetoclax and 21% on placebo.", "The report counts fatal events regardless of whether the study drug caused them.");
viale("infection-deaths-2021", ae, "Fatal infections occurred in 15% on venetoclax and 10% on placebo.");
viale("mortality-30d-2021", ae, "Within 30 days of starting treatment, 13% on venetoclax and 16% on placebo died.", "These are deaths from any cause during the first month.");
viale("stop-2021", stop, "By the later analysis, 117 of 143 assigned venetoclax and 63 of 68 assigned placebo had stopped the study drug.",
  "These figures include disease progression, relapse and treatment failure. They cannot measure toxicity alone.");
viale("os-risk-2021", os, "In the 6-month follow-up of VIALE-C for untreated AML ineligible for intensive chemotherapy (153 deaths: 99 [69.2%] with venetoclax plus low-dose cytarabine versus 54 [79.4%] with placebo plus low-dose cytarabine), subgroup analyses showed a consistent survival direction favouring venetoclax across intermediate and poor cytogenetic risk groups (stratum estimates shown only in the figure, without an interaction test).",
  "The planned primary analysis missed its endpoint. The additional follow-up report gives no interaction test for this comparison.", "randomized-subgroup");

const { situation, ...regimen } = cep;
const cepheus = report(myeloma, "mm-cepheus-", situation, regimen);
cepheus("os", os, "In CEPHEUS, immature overall survival remained uncertain with daratumumab plus VRd versus VRd alone (51 versus 60 deaths; hazard ratio 0.85, 95% CI 0.58 to 1.24).",
  "The pandemic affected deaths in both groups. Analyses excluding COVID deaths answer a different question.",
  "randomized-comparison", { imprecise: "The confidence interval includes benefit and harm.", immature: "Follow-up for survival was ongoing." });
const safety = {
  statement: "The trial recorded events through 30 days after the last dose of any component. Time on treatment differed between groups.",
  basis: { quote: { label: "CEPHEUS, Methods", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12003169/",
    text: "TEAEs were reported until 30\u2009d after the last dose of any component of the treatment regimen.", checkedOn: "2026-12-12" } },
};
cepheus("platelets", ae, "Grade 3 or 4 low platelet counts affected 56 of 197 on D-VRd and 39 of 195 on VRd.", safety);
cepheus("infection", ae, "Grade 3 or 4 infections affected 79 of 197 on D-VRd and 62 of 195 on VRd.", safety);
cepheus("pneumonia", ae, "Grade 3 or 4 pneumonia affected 28 of 197 on D-VRd and 25 of 195 on VRd.", safety);
cepheus("serious", ae, "Serious adverse events occurred in 72.1% on D-VRd and 67.2% on VRd.", safety);
cepheus("stop", stop, "Adverse events led 7.6% on D-VRd and 15.9% on VRd to stop treatment.", safety);
const fatal = "These events arose during the safety reporting period. The authors reported similar overall fatal event rates after adjustment for treatment exposure.";
cepheus("fatal-covid", ae, "Fatal COVID-related adverse events occurred in 6.1% on D-VRd and 3.1% on VRd.", fatal);
cepheus("fatal-other", ae, "Fatal adverse events unrelated to COVID occurred in 10.7% on D-VRd and 7.7% on VRd.", fatal);
