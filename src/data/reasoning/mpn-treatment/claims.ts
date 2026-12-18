import type { ClaimInput, Endpoint, InterventionItem } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms, ae, complete, efs, os, phlebotomy, response35, stop, symptoms } from "./bindings";
import { absenceClaims } from "./claims-absence";
import {
  afterHydroxyurea, comfort1, comfort2, dependent, fedratinibLabel, jakarta, jakarta2, manifest, momelotinibLabel, momentum,
  mpn, pacritinibLabel, persist2, proud, pv, pvLowRisk, response, response2, ruxLabel, simplify1, verify,
} from "./situations";

const checkedOn = "2026-12-12";
const dailymed = (setid: string) => `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setid}`;
const jakafi = { label: "US prescribing information for ruxolitinib (Jakafi)", url: dailymed("f1c82580-87ae-11e0-bc84-0002a5d5c51b"), checkedOn };
const ojjaara = { label: "US prescribing information for momelotinib (Ojjaara)", url: dailymed("4a672fd1-eb7b-4aa9-9b23-845e4b5dc400"), checkedOn };
const vonjo = { label: "US prescribing information for pacritinib (Vonjo)", url: dailymed("4b5ab444-0e1a-4984-99db-76ad11a298ee"), checkedOn };
const inrebic = { label: "US prescribing information for fedratinib (Inrebic)", url: dailymed("f0f55a2a-4e0c-4cba-8571-03e1424486d7"), checkedOn };
const besremi = { label: "US prescribing information for ropeginterferon alfa-2b (Besremi)", url: dailymed("9583405d-53a0-49dc-88eb-5e6384ebabcb"), checkedOn };
const mimrylo = { label: "US prescribing information for rusfertide (Mimrylo)", url: dailymed("101aff01-31ed-4841-a8b6-0a5a8503189b"), checkedOn };
const eln = { label: "European LeukemiaNet 2021 recommendations, Lancet Haematology 2022", url: "https://pubmed.ncbi.nlm.nih.gov/35358444/", checkedOn };

type Line = NonNullable<ClaimInput["evidence"]>[number];
function line(id: string, applicability: Record<string, string> = {}, overlapNote?: string, inference: Line["inference"] = "randomized-comparison"): Line {
  return { result: "mpn-" + id, direction: "supports", inference, applicability, ...(overlapNote ? { overlapNote } : {}) };
}

type Arm = keyof typeof arms;
function claim(id: string, kind: "effect" | "safety" | "rate", [arm, situation]: [Arm, Situation], endpoint: Endpoint, statement: string, evidence: Line[]): ClaimInput {
  return { id: "mpn-" + id, kind, situation, ...arms[arm], outcome: { endpoint }, statement, evidence };
}

function quoted(id: string, kind: "safety" | "practice", situation: Situation, intervention: InterventionItem[], endpoint: Endpoint, statement: string,
  quote: typeof jakafi, text: string, inference: Line["inference"] = "regulatory"): ClaimInput {
  return {
    id: "mpn-" + id, kind, situation, intervention, comparator: [], outcome: { endpoint }, statement,
    evidence: [{ direction: "supports", inference, applicability: {}, quote: { ...quote, text } }],
  };
}

const singleArm = "single-arm" as const;

export const claims: ClaimInput[] = [
  // Ruxolitinib in myelofibrosis
  claim("comfort-spleen", "effect", ["comfort1", comfort1], response35,
    "Ruxolitinib shrank the spleen by at least 35% at week 24 in 41.9% of people, against 0.7% on placebo.",
    [line("comfort1-svr35-24w")]),
  claim("comfort-symptoms", "effect", ["comfort1", comfort1], symptoms,
    "Symptom scores at least halved at week 24 in 45.9% of people on ruxolitinib, against 5.3% on placebo.",
    [line("comfort1-tss50-24w")]),
  claim("comfort2-spleen", "effect", ["comfort2", comfort2], response35,
    "Against the best available therapy, ruxolitinib shrank the spleen by at least 35% at week 48 in 28% of people, against 0%.",
    [line("comfort2-svr35-48w")]),
  claim("comfort-survival", "effect", ["comfort1", comfort1], os,
    "People first given ruxolitinib lived longer than people first given placebo, hazard ratio 0.69, although the placebo group could later take it.",
    [
      line("comfort1-os-5y"),
      line("comfort-pooled-os", {
        comparator: "The pooled control groups had placebo in one trial and best available therapy in the other.",
        analysis: "An exploratory pooled analysis, not the planned test of either trial.",
      },
        "The pooled analysis includes the same COMFORT-I patients and adds those of COMFORT-II."),
    ]),
  claim("comfort2-survival", "effect", ["comfort2", comfort2], os,
    "Against best available therapy, the five-year survival hazard ratio was 0.67, with a range of uncertainty that included no difference.",
    [line("comfort2-os-5y", { imprecise: "The range of uncertainty includes no difference, so the statement claims none." })]),
  claim("comfort-discontinuation", "safety", ["comfort1", comfort1], stop,
    "Stopping for side effects was about as common with ruxolitinib as with placebo: 11.0% and 10.6%.",
    [line("comfort1-ae-discontinuation")]),
  quoted("rux-label-dose", "practice", ruxLabel, ["ruxolitinib"], response35,
    "The US label covers intermediate or high-risk myelofibrosis and lowers the starting dose as the platelet count falls, to 5 mg twice daily between 50 and 100.",
    jakafi, "50 x 10 9 /L to less than 100 x 10 9 /L: JAKAFI 5 mg given orally twice daily"),
  quoted("rux-cytopenias", "safety", ruxLabel, ["ruxolitinib"], ae,
    "Ruxolitinib can cause low platelets, anaemia and low white cells, managed by changing the dose or by transfusion.",
    jakafi, "Thrombocytopenia, Anemia, and Neutropenia: Manage by dose reduction or interruption, or transfusion."),

  {
    id: "mpn-comfort1-zoster", kind: "safety", situation: comfort1, ...arms.comfort1, outcome: { endpoint: ae },
    statement: "In the five-year follow-up, shingles occurred at 3.5 per 100 patient-years in people first given ruxolitinib and 1.0 on placebo.",
    evidence: [
      { direction: "supports", inference: "rate-description", applicability: {}, quote: { label: "COMFORT-I five-year report, full text", url: "https://pubmed.ncbi.nlm.nih.gov/28228106/", checkedOn, text: "Herpes zoster infections occurred at higher rates in patients treated with ruxolitinib compared with placebo (Table 3). All herpes zoster events in the ruxolitinib-randomized group were grade 1 or 2, occurring in three or four patients each year." } },
      line("comfort1-zoster-5y", { analysis: "Rates are per year of exposure; people stayed on ruxolitinib far longer than on placebo." }, undefined, "rate-description"),
    ],
  },

  // Momelotinib against ruxolitinib as the first JAK inhibitor
  claim("simplify1-spleen", "effect", ["simplify1", simplify1], response35,
    "As a first JAK inhibitor, momelotinib passed the trial's test of being no worse than ruxolitinib at shrinking the spleen: by at least 35% at week 24 in 26.5% against 29.0%.",
    [line("simplify1-svr35-24w")]),
  claim("simplify1-symptoms", "effect", ["simplify1", simplify1], symptoms,
    "Momelotinib did not pass the test of being no worse than ruxolitinib for symptoms: symptom scores at least halved in 28.4% against 42.2%.",
    [line("simplify1-tss50-24w")]),
  claim("simplify1-transfusion", "effect", ["simplify1", simplify1], phlebotomy,
    "At week 24, 66.5% on momelotinib and 49.3% on ruxolitinib were free of red cell transfusions.",
    [line("simplify1-transfusion-independence-24w")]),
  claim("simplify1-cytopenias", "safety", ["simplify1", simplify1], ae,
    "In SIMPLIFY-1 for JAK inhibitor-naive myelofibrosis, grade 3 or 4 anaemia occurred in 5.6% with momelotinib versus 23.1% with ruxolitinib, and grade 3 or 4 thrombocytopenia in 7.0% versus 4.6%.",
    [line("simplify1-anaemia-grade3"), line("simplify1-thrombocytopenia-grade3", {}, "A second blood count in the same patients.")]),
  claim("simplify1-neuropathy", "safety", ["simplify1", simplify1], ae,
    "In SIMPLIFY-1 for JAK inhibitor-naive myelofibrosis, peripheral neuropathy occurred in 10.3% (22 patients) with momelotinib versus 4.6% (10 patients) with ruxolitinib.",
    [line("simplify1-neuropathy-24w")]),
  claim("simplify1-discontinuation", "safety", ["simplify1", simplify1], stop,
    "Stopping for side effects was more frequent with momelotinib than with ruxolitinib: 13.1% against 5.6%.",
    [line("simplify1-ae-discontinuation")]),

  // Pelabresib with ruxolitinib
  claim("manifest-spleen", "effect", ["manifest", manifest], response35,
    "Adding pelabresib to ruxolitinib shrank the spleen by at least 35% at week 24 in 65.9% of people, against 35.2% with ruxolitinib and placebo.",
    [line("manifest2-svr35-24w")]),
  claim("manifest-symptoms", "effect", ["manifest", manifest], symptoms,
    "The extra symptom gain from pelabresib was not statistically clear: symptoms halved in 52.3% against 46.3%.",
    [line("manifest2-tss50-24w"), line("manifest2-tss-change-24w", {}, "The same patients measured as the average change in score rather than the share who halved it.")]),
  claim("manifest-thrombocytopenia", "safety", ["manifest", manifest], ae,
    "Severe low platelets were more frequent with pelabresib added: 13.2% against 6.1%.",
    [line("manifest2-thrombocytopenia-grade3")]),
  claim("manifest-anaemia", "safety", ["manifest", manifest], ae,
    "Severe anaemia was less frequent with pelabresib added: 23.1% against 36.5%.",
    [line("manifest2-anaemia-grade3")]),

  // Momelotinib
  claim("momentum-symptoms", "effect", ["momentum", momentum], symptoms,
    "In MOMENTUM for symptomatic anaemic myelofibrosis after a prior JAK inhibitor, total symptom score fell by at least 50% in 25% (32 of 130) with momelotinib versus 9% (6 of 65) with danazol (difference 16%, 95% CI 6 to 26, P = 0.0095).",
    [line("momentum-tss50-24w")]),
  quoted("momentum-transfusion", "practice", momelotinibLabel, ["momelotinib"], ae,
    "The US label reports that 30% on momelotinib and 20% on danazol were free of transfusions at week 24.",
    ojjaara, "Patients with Transfusion Independence (no transfusion or Hb <8 g/dL between Weeks 12 and 24), n (%) 39 (30%) 13 (20%) 0.023"),
  claim("momentum-anaemia", "safety", ["momentum", momentum], ae,
    "Severe anaemia on blood tests was less frequent with momelotinib than with danazol: 61% against 75%.",
    [line("momentum-anaemia-grade3")]),
  claim("momentum-platelets", "safety", ["momentum", momentum], ae,
    "In MOMENTUM for anaemic myelofibrosis after a prior JAK inhibitor, grade 3 or higher thrombocytopenia by laboratory values occurred in 28% (36 of 130) with momelotinib versus 26% (17 of 65) with danazol.",
    [line("momentum-thrombocytopenia-grade3")]),
  claim("momentum-fatal-events", "rate", ["momentumOpen", momentum], ae,
    "In MOMENTUM through week 48, fatal treatment-emergent adverse events occurred in 18% (30 of 171) of patients given momelotinib, two of them considered possibly treatment-related.",
    [line("momentum-fatal-teae-48w", {}, undefined, "rate-description")]),

  // Pacritinib
  claim("persist2-spleen", "effect", ["persist2", persist2], response35,
    "With platelets of 100 or less, pacritinib shrank the spleen by at least 35% in 18% of people, against 3% on best available therapy.",
    [line("persist2-svr35-24w"), line("persist2-bid-svr35-24w", {}, "The twice-daily arm is part of the combined pacritinib group.")]),
  claim("persist2-symptoms", "effect", ["persist2", persist2], symptoms,
    "Across both pacritinib doses the symptom gain was not statistically significant, 25% against 14%; the twice-daily arm alone reached 32% against 14%.",
    [line("persist2-tss50-24w"), line("persist2-bid-tss50-24w", {}, "The twice-daily arm is part of the combined pacritinib group.")]),
  claim("persist2-thrombocytopenia", "safety", ["persist2", persist2], ae,
    "Severe low platelets occurred in 31% and 32% on the two pacritinib doses, against 18% on best available therapy.",
    [line("persist2-thrombocytopenia-grade3")]),
  claim("persist2-discontinuation", "safety", ["persist2", persist2], stop,
    "Stopping for side effects was more frequent with pacritinib, 14% and 9% on the two doses, against 4%.",
    [line("persist2-ae-discontinuation")]),
  quoted("pacritinib-label", "practice", pacritinibLabel, ["pacritinib"], response35,
    "The US label approves pacritinib for platelets below 50, on an accelerated basis from spleen shrinkage, pending proof of clinical benefit.",
    vonjo, "indicated for the treatment of adults with intermediate or high-risk primary or secondary (post-polycythemia vera or post-essential thrombocythemia) myelofibrosis (MF) with a platelet count below 50 × 10 9 /L. This indication is approved under accelerated approval based on spleen volume reduction"),
  quoted("pacritinib-bleeding", "safety", pacritinibLabel, ["pacritinib"], ae,
    "With platelets below 50, serious bleeding occurred in 13% and fatal bleeding in 2% of people treated with pacritinib.",
    vonjo, "Serious (13%) and fatal (2%) hemorrhages have occurred in VONJO-treated patients with platelet counts <50 x 10 9 /L."),

  // Fedratinib
  claim("jakarta-spleen", "effect", ["jakarta", jakarta], response35,
    "Fedratinib shrank the spleen by at least 35% in 36% of people on 400 mg and 40% on 500 mg, against 1% on placebo.",
    [line("jakarta-svr35-24w")]),
  claim("jakarta-symptoms", "effect", ["jakarta", jakarta], symptoms,
    "Symptom scores at least halved in 36% on 400 mg of fedratinib and 34% on 500 mg, against 7% on placebo.",
    [line("jakarta-tss50-24w")]),
  claim("jakarta2-spleen", "rate", ["jakarta2", jakarta2], response35,
    "In single-arm JAKARTA2 for ruxolitinib-resistant or intolerant myelofibrosis, fedratinib achieved at least 35% spleen volume reduction at end of cycle 6 in 31% of the ITT population (30% in the stringent cohort).",
    [line("jakarta2-svr35-itt", {}, undefined, singleArm)]),
  claim("jakarta2-symptoms", "rate", ["jakarta2", jakarta2], symptoms,
    "In single-arm JAKARTA2 for ruxolitinib-resistant or intolerant myelofibrosis, fedratinib reduced total symptom score by at least 50% in 27% of patients.",
    [line("jakarta2-tss50-itt", {}, undefined, singleArm)]),
  claim("jakarta2-cytopenias", "safety", ["jakarta2", jakarta2], ae,
    "In single-arm JAKARTA2 for ruxolitinib-resistant or intolerant myelofibrosis, grade 3 or 4 anaemia occurred in 38% and grade 3 or 4 thrombocytopenia in 22% with fedratinib.",
    [
      line("jakarta2-anaemia-grade3", {}, undefined, singleArm),
      line("jakarta2-thrombocytopenia-grade3", {}, "A second blood count measured in the same patients.", singleArm),
    ]),
  quoted("fedratinib-encephalopathy", "safety", fedratinibLabel, ["fedratinib"], ae,
    "Fedratinib carries a boxed warning for serious and fatal brain disease, including Wernicke encephalopathy; thiamine must be checked before it is started.",
    inrebic, "Serious and fatal encephalopathy, including Wernicke's, has occurred in patients treated with INREBIC. Wernicke's encephalopathy is a neurologic emergency. Assess thiamine levels in all patients prior to starting INREBIC. Do not start INREBIC in patients with thiamine deficiency; replete thiamine prior to treatment initiation."),

  claim("jakarta-encephalopathy", "safety", ["jakartaSafety", jakarta], ae,
    "In the placebo-controlled trial, 4 women taking 500 mg of fedratinib a day had brain disease; scans supported Wernicke encephalopathy in 3 and doctors suspected it in 1.",
    [line("jakarta-encephalopathy", {}, undefined, "rate-description")]),

  // Polycythaemia vera: haematocrit target
  claim("cytopv-target", "effect", ["cytoLow", pv], efs,
    "Keeping the haematocrit below 45% led to fewer cardiovascular deaths and major clots than a target of 45% to 50%: 2.7% against 9.8%.",
    [line("cytopv-primary-rate")]),
  claim("cytopv-looser", "effect", ["cytoHigh", pv], efs,
    "With a haematocrit target of 45% to 50%, the hazard of cardiovascular death or major clot was 3.91 times that with a target below 45%.",
    [line("cytopv-primary-hr"), line("cytopv-superficial-hr", {}, "The same patients with superficial vein clots added to the outcome.")]),

  // Ropeginterferon and hydroxyurea
  claim("proud-12m", "effect", ["proud", proud], complete,
    "At 12 months, ropeginterferon was not shown to be as good as hydroxyurea: complete response with a normal spleen was 21% against 28%.",
    [line("proud-chr-spleen-12m"), line("proud-chr-12m", {}, "The same patients scored without the spleen criterion.")]),
  claim("proud-36m", "effect", ["proud", proud], complete,
    "By 36 months, complete response with less disease burden was 53% with ropeginterferon and 38% with hydroxyurea.",
    [line("continuation-chr-burden-36m"), line("continuation-chr-36m", {}, "The same patients scored without the disease burden criterion.")]),
  claim("proud-60m-counts", "effect", ["proud", proud], complete,
    "At five years, the difference in complete blood count response was not statistically clear: 55.8% against 44.0%.",
    [line("continuation-chr-60m")]),
  claim("proud-60m-molecular", "effect", ["proud", proud], response35,
    "At five years, the JAK2 mutation had fallen enough to count as a molecular response in 69.1% on ropeginterferon and 21.6% on control treatment.",
    [line("continuation-molecular-60m")]),
  quoted("ropeginterferon-boxed", "safety", pv, ["ropeginterferon-alfa-2b"], ae,
    "Ropeginterferon carries the interferon boxed warning for serious neuropsychiatric, autoimmune, ischaemic and infectious disorders.",
    besremi, "Interferon alfa products may cause or aggravate fatal or life-threatening neuropsychiatric, autoimmune, ischemic, and infectious disorders."),
  {
    id: "mpn-eln-interferon", kind: "practice", situation: pv, intervention: ["ropeginterferon-alfa-2b"], comparator: [], outcome: { endpoint: complete },
    statement: "European LeukemiaNet experts recommend an interferon when younger people without an earlier clot need a blood-lowering medicine.",
    evidence: [
      { direction: "supports", inference: "guideline", applicability: {}, quote: { ...eln, text: "The expert panel recommended that patients with polycythaemia vera who are younger than 60 years and have not had previous thrombotic events should start cytoreductive drug therapy if at least one of the following criteria are fulfilled" } },
      { direction: "supports", inference: "guideline", applicability: {}, quote: { ...eln, text: "Recombinant interferon alfa, either in the form of ropeginterferon alfa-2b or pegylated interferon alfa-2a, is the recommended cytoreductive treatment for these patients." } },
    ],
  },

  {
    id: "mpn-eln-low-risk", kind: "practice", situation: pvLowRisk, intervention: [{ kind: "strategy", id: "cytoreductive-drug-therapy" }], comparator: [], outcome: { endpoint: complete },
    statement: "European LeukemiaNet experts advise a blood-lowering medicine for people under 60 with no earlier clot only when particular problems are present.",
    evidence: [{ direction: "supports", inference: "guideline", applicability: {}, quote: { ...eln, text: "The expert panel recommended that patients with polycythaemia vera who are younger than 60 years and have not had previous thrombotic events should start cytoreductive drug therapy if at least one of the following criteria are fulfilled" } }],
  },

  // Ruxolitinib in polycythaemia vera
  claim("response-composite", "effect", ["response", response], response35,
    "With an enlarged spleen after hydroxyurea, 21% on ruxolitinib and 1% on best available therapy had both haematocrit and spleen control.",
    [line("response-composite-32w")]),
  claim("response-haematocrit", "effect", ["response", response], response35,
    "Haematocrit control at week 32 was reached by 60% on ruxolitinib and 20% on best available therapy.",
    [line("response-hct-32w"), line("response-svr35-32w", {}, "Spleen shrinkage in the same patients.")]),
  claim("response-symptoms", "effect", ["response", response], symptoms,
    "Symptom scores at least halved in 49% on ruxolitinib and 5% on best available therapy.",
    [line("response-tss50-32w")]),
  claim("response-remission", "effect", ["response", response], complete,
    "Complete blood count remission at week 32 was reached by 24% on ruxolitinib and 9% on best available therapy.",
    [line("response-chr-32w")]),
  claim("response-zoster", "safety", ["response", response], ae,
    "Shingles occurred in 6% on ruxolitinib and 0% on best available therapy.",
    [line("response-zoster-32w")]),
  // Both trials in one claim: an option arguing from either one's spleen or haematocrit result cites survival measured
  // in people like those. Two claims would set each trial's survival beside the other trial's surrogate.
  claim("response-survival", "effect", ["response", dependent], os,
    "Neither trial showed a clear five-year survival difference: 91.9% with ruxolitinib and 91.0% with best available therapy with an enlarged spleen, and 96% and 91% without, after most of the comparison groups had switched.",
    [line("response-os-5y"), line("response2-os-5y", {}, "A second trial, in people without an enlarged spleen.")]),
  claim("response2-haematocrit", "effect", ["response", response2], response35,
    "Without an enlarged spleen, haematocrit control at week 28 was reached by 62% on ruxolitinib and 19% on best available therapy.",
    [line("response2-hct-28w")]),
  claim("majic-complete-response", "effect", ["response", afterHydroxyurea], complete,
    "Complete response within a year was reached by 43% on ruxolitinib and 26% on best available therapy.",
    [line("majic-cr-1y"), line("majic-cr-duration", {}, "How long the response lasted in the same patients.")]),
  claim("majic-event-free", "effect", ["response", afterHydroxyurea], efs,
    "Time free of major clots, bleeding, transformation or death was better with ruxolitinib than with best available therapy, hazard ratio 0.58.",
    [line("majic-efs")]),
  quoted("rux-skin-cancer", "safety", mpn, ["ruxolitinib"], ae,
    "Skin cancers other than melanoma have occurred on ruxolitinib, and the US label asks for regular skin checks.",
    jakafi, "Non-melanoma skin cancers including basal cell, squamous cell, and Merkel cell carcinoma have occurred in patients treated with JAKAFI/JAKAFI XR. Perform periodic skin examinations."),

  // Rusfertide
  claim("verify-response", "effect", ["verify", verify], response35,
    "In weeks 20 to 32, 77% on rusfertide and 33% on placebo no longer qualified for phlebotomy.",
    [line("verify-response-20-32w"), line("verify-hct-below45-32w", {}, "Haematocrit held below 45% in the same patients.")]),
  claim("verify-phlebotomies", "effect", ["verify", verify], phlebotomy,
    "Over 32 weeks, people needed 0.5 phlebotomies on average with rusfertide and 1.8 with placebo.",
    [line("verify-phlebotomies-32w")]),
  quoted("rusfertide-platelets", "safety", verify, ["rusfertide"], ae,
    "Rusfertide can raise the platelet count, so blood counts are checked after it is started and when the dose changes.",
    mimrylo, "New or Worsening Thrombocytosis: MIMRYLO may increase platelet counts in patients with PV."),

  ...absenceClaims,
];
