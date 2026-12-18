/** Four single-arm gastrointestinal trial reports. Keep the mixed-site cohorts pooled. */
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

const additions: Record<string, SliceAddition> = {};
const ae = "adverse-event";
const stop = "treatment-discontinuation";
const orr = "objective-response";
const pfs = "progression-free-survival";
const os = "overall-survival";

function study(
  slice: string, prefix: string, cohorts: SliceAddition["cohorts"], situation: Situation,
  intervention: ResultBindingInput["intervention"], noControl: string,
  pooled?: { other: Situation; note: string },
) {
  const data: SliceAddition = { cohorts, bindings: [], claims: [], defeaters: [] };
  additions[slice] = data;
  const population = pooled ? [situation, pooled.other] : situation;
  return (keys: string[], endpoint: Endpoint, statement: string, limit: string, exploratory = false) => {
    const results = keys.map(key => prefix + key);
    const id = results[0] + "-claim";
    const applicability: Record<string, string> = {};
    if (pooled) applicability.cancer = pooled.note;
    if (exploratory) applicability.analysis = limit;
    for (const result of results) {
      data.bindings.push({ result, population, intervention, comparatorKind: "none", comparator: [], endpoint });
    }
    data.claims.push({
      id, statement, situation, intervention, outcome: { endpoint },
      kind: endpoint === ae || endpoint === stop ? "safety" : "rate",
      evidence: results.map((result, i) => ({
        result, direction: "supports", inference: "single-arm", applicability: result === "p55-sgn-duration" ? {} : applicability,
        ...(i > 0 && { overlapNote: "These observations come from the same study and do not independently confirm one another." }),
      })),
    });
    const target = { claim: id };
    const basis = { result: results[0] };
    data.defeaters.push(
      { id: id + "-no-control", kind: "undercutting", status: "open", target, basis, statement: noControl },
      { id: id + "-limit", kind: "undercutting", status: "residual", target, basis, statement: limit },
    );
  };
}

const sgn = study("biliary-tract-treatment", "p55-sgn-", [
  { id: "p55-sgn-all", trial: "nct04579380", n: 30, description: "SGNTUC-019, treated metastatic biliary tract cancer cohort with HER2 overexpression or amplification by local testing and no previous HER2 therapy." },
  { id: "p55-sgn-responders", trial: "nct04579380", n: 14, containedIn: "p55-sgn-all", description: "Patients with a confirmed response by investigator assessment." },
  { id: "p55-sgn-ihc", trial: "nct04579380", n: 21, containedIn: "p55-sgn-all", description: "HER2 positivity confirmed by central IHC or FISH." },
  { id: "p55-sgn-fish", trial: "nct04579380", n: 21, containedIn: "p55-sgn-all", overlapsWith: ["p55-sgn-ihc"], description: "HER2 positivity confirmed by central FISH." },
  { id: "p55-sgn-ngs", trial: "nct04579380", n: 22, containedIn: "p55-sgn-all", overlapsWith: ["p55-sgn-ihc", "p55-sgn-fish"], description: "HER2 positivity confirmed by central blood-based sequencing." },
  { id: "p55-sgn-off", trial: "nct04579380", n: 27, containedIn: "p55-sgn-all", description: "Patients off study treatment at cutoff." },
  { id: "p55-sgn-diarrhoea", trial: "nct04579380", n: 12, containedIn: "p55-sgn-all", description: "Patients who experienced diarrhoea during treatment." },
], { cancer: "biliary-tract-cancer", phase: ["metastatic-later-line"], resectability: ["metastatic"], priorHer2Targeted: ["none"], performanceStatus: ["0-1"] },
["tucatinib", "trastuzumab"],
"The biliary cohort had no control arm. It cannot separate the effects of the two medicines or compare them with other treatment.");
sgn(["orr", "dcr", "shrink"], orr,
  "With tucatinib and trastuzumab, 14 of 30 patients had a confirmed response, 76.7% had disease control and 70% had some tumour shrinkage.",
  "Investigators assessed response. Disease control includes stable disease and a small decrease in size may fall short of a response.");
sgn(["first", "duration"], orr,
  "In biliary cancer responders, median time to first response was 2.1 months and median response duration was 6 months.",
  "Time to first response was exploratory. These times describe only people who responded.", true);
sgn(["ihc", "fish", "ngs"], orr,
  "Confirmed response rates were 57.1% with central HER2 confirmation by IHC or FISH, 57.1% by FISH and 63.6% by blood sequencing.",
  "The exploratory test groups overlap. The trial selected patients by local testing and cannot compare the accuracy of these tests.", true);
sgn(["pfs", "pfs-six", "pfs-year"], pfs,
  "With tucatinib and trastuzumab, median progression-free survival was 5.5 months and the estimates at 6 and 12 months were 49.8% and 16.1%.",
  "The small cohort leaves considerable uncertainty around the later estimate. Progression-free survival cannot establish longer life.");
sgn(["os", "os-six", "os-year"], os,
  "With tucatinib and trastuzumab, median overall survival was 15.5 months and estimated survival was 73% at 6 months and 53.6% at 12 months.",
  "Follow-up was shorter than the estimated median survival. Later treatment could also affect survival.");
sgn(["deaths"], os,
  "Investigators attributed all 15 deaths in the biliary cohort at cutoff to disease progression.",
  "The count reflects follow-up available at the cutoff and cannot rule out uncommon fatal toxicity.");
sgn(["off"], stop,
  "At cutoff, 27 of 30 patients in the biliary cohort were off study treatment.",
  "This includes stopping because of progression as well as adverse events and patient choice.");
sgn(["next", "next-her"], "treatment-received",
  "Among 27 patients off treatment, 7 received subsequent anticancer therapy, including 3 who received further HER2 treatment.",
  "The choice of later treatment was outside the initial study assignment.");
sgn(["fever", "diarrhoea"], ae,
  "During tucatinib and trastuzumab treatment, 13 patients had fever and 12 had diarrhoea.",
  "Both symptoms were recorded regardless of cause.");
sgn(["creatinine", "infusion", "alt"], ae,
  "In the biliary cohort, increased creatinine, infusion reactions and increased alanine aminotransferase each occurred in 8 patients.",
  "These counts include all grades and may overlap.");
sgn(["diarrhoea-severe"], ae,
  "Of 12 patients with diarrhoea during tucatinib and trastuzumab treatment, 2 had grade 3 symptoms.",
  "The denominator is restricted to people who developed diarrhoea.");
sgn(["severe", "nausea", "appetite", "cholangitis"], ae,
  "In the biliary cohort, 18 patients had events of grade 3 or higher, including nausea, decreased appetite and cholangitis in 3 patients each.",
  "Investigators judged most events of this severity unrelated to treatment.");
sgn(["tuc-related", "trast-related"], ae,
  "Investigators linked events of grade 3 or higher to tucatinib in 7 patients and to trastuzumab in 3.",
  "Both drugs were given together and investigators could attribute events to either drug.");
sgn(["serious", "tuc-serious", "trast-serious"], ae,
  "In the biliary cohort, 13 patients had serious events, with events attributed to tucatinib in 3 patients and trastuzumab in 2.",
  "Serious events can have causes other than the study drugs. Attributions may overlap.");
sgn(["stop-tuc", "stop-trast"], stop,
  "Adverse events led 3 patients to stop tucatinib and 1 to stop trastuzumab.",
  "Stopping a component and stopping the combination are different outcomes. These counts cannot be added.");
sgn(["reduce"], ae,
  "Adverse events led to a lower tucatinib dose in 6 patients in the biliary cohort.",
  "The count measures changes in dosing and does not indicate permanent withdrawal.");

// The corpus drug ELI-002 7P is a different vaccine. This report studied the two-peptide strategy.
const amp = study("pancreatic-first", "p55-amp-", [
  { id: "p55-amp-all", n: 25, description: "AMPLIFY-201 (NCT04853017), 20 pancreatic and 5 colorectal cancers after surgery and chemotherapy, with KRAS G12D or G12R and residual disease by blood tests." },
  { id: "p55-amp-ctdna", n: 13, containedIn: "p55-amp-all", description: "Patients assessed for biomarker decline by circulating tumour DNA." },
], { cancer: "pancreatic" }, [{ kind: "strategy", id: "eli-002-2p-vaccination" }],
"AMPLIFY-201 had no control arm. The study cannot determine what would have happened without vaccination.", {
  other: { cancer: "colorectal" },
  note: "The vaccine study pooled pancreatic and colorectal cancers. These estimates cannot be assigned to either cancer alone.",
});
amp(["related"], ae,
  "In the pooled pancreatic and colorectal vaccine trial, 12 of 25 patients had vaccine-related events, all grade 1 or 2.",
  "The trial combined several dose levels and had limited ability to detect uncommon serious reactions.");
amp(["fatigue", "site", "myalgia"], ae,
  "After vaccination, investigators attributed fatigue in 6 patients, injection site reactions in 4 and muscle pain in 3 to the vaccine.",
  "Patients could report more than one symptom. Rates pool the dose cohorts.");
amp(["anaemia", "headache", "flush", "nasal", "nausea"], ae,
  "Vaccine-related anaemia, headache, hot flushes, nasal congestion and nausea each affected 2 patients.",
  "These events were uncommon in a small group. Their frequencies are imprecise.");
amp(["serious"], ae,
  "The vaccine trial recorded 1 serious event, a grade 3 abdominal wall haematoma after a biopsy.",
  "Investigators attributed this event to the biopsy performed to confirm progression.");
amp(["mild", "moderate", "severe"], ae,
  "In vaccine diaries, 23 patients reported mild symptoms, 14 reported moderate symptoms and 3 reported severe symptoms.",
  "Patients could report several levels of symptoms. Diary severity differs from investigator grading of adverse events.");
amp(["stop"], stop,
  "In the pooled vaccine study, 13 of 25 patients stopped treatment early because their cancer progressed.",
  "Progression can shorten exposure and the time available to observe adverse events.");
amp(["ctdna"], "ctdna-detection",
  "Among 13 vaccine recipients assessed for a decline in circulating tumour DNA, 12 had a decrease.",
  "Any decline counted, even if the level later rose. This measure does not require clearance.");
amp(["clear"], "ctdna-detection",
  "In the pooled vaccine study, 6 of 25 patients had complete biomarker clearance by circulating tumour DNA.",
  "Repeat testing confirmed five clearances. Undetectable circulating DNA cannot establish that the cancer has gone.");
amp(["rfs"], "recurrence-free-survival",
  "Median relapse-free survival from first vaccination was 16.33 months in the combined pancreatic and colorectal cohort.",
  "This exploratory estimate comes from a small group with short follow-up and residual disease detected by blood tests.", true);
amp(["os"], os,
  "The vaccine study reported median overall survival of 16.33 months from first vaccination across both cancers.",
  "Overall survival was exploratory and follow-up was short. Subsequent anticancer therapy could affect this estimate.", true);

export function appendPool55(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
