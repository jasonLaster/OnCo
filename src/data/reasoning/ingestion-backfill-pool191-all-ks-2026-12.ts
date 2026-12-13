import batch from "../paper-results-fulltext-pool191-all-ks-2026-12.json";
import { relapsed } from "./all-treatment/situations";
import { hiv, ks } from "./kaposi-sarcoma-treatment/situations";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";

// SHA-256 of the article XML used for the digest.
// PMC11613962 5f904a22c1640e2fa8b202cb3231fd123848a54c80a7a0ed3f3077a792729fa8
// PMC8898289  1dd98c05af8edb4462aa1f5935076b65e9e7db933d22ab1ffd0975d1a6e8b34a

const zuma: PoolDesign = {
  slice: "all-treatment", population: relapsed, intervention: ["brexucabtagene-autoleucel"],
  comparator: [], comparatorKind: "none",
};
const pom: PoolDesign = {
  slice: "kaposi-sarcoma-treatment", population: ks, intervention: ["pomalidomide"],
  comparator: [], comparatorKind: "none",
};
const designs = { zuma, pom, pomHiv: { ...pom, population: hiv } };

const limits = {
  enrolled: "This count starts at enrolment and includes people who never received their cells.",
  infused: "Only people who received the infusion entered this analysis. Some died before the first assessment.",
  blood: "This separates remissions according to blood count recovery. The primary outcome combined both groups.",
  investigator: "The treating teams judged response here. Independent reviewers assessed the primary outcome.",
  subgroup: "These small groups can overlap. The study could not test whether treatment benefit differed across them.",
  mrd: "The test can miss small amounts of leukaemia. A negative result cannot establish a cure.",
  responders: "Only people who reached remission entered this count. One person had no sample available.",
  sct: "Doctors chose who went on to transplant. These data cannot show whether a transplant helped.",
  ongoing: "This count separates people still in remission from those who went on to transplant or another treatment.",
  relapse: "The study counted anyone who did not reach remission as having an event on the infusion date.",
  survival: "This estimate covers the treated group in the second phase. Later follow-up combined both phases.",
  pooled: "This group includes people in the second phase. The two reports cannot be counted as independent evidence.",
  safety: "The study counted events after infusion. The illness and other treatments could also contribute.",
  late: "This includes low counts present on or after that day, even if they began earlier.",
  fatal: "Investigators judged which deaths were related to the infusion. Other deaths had different causes.",
  complete: "One person had residual pigmentation and no biopsy to confirm the clinical assessment.",
  response: "The study recorded each person's best response. This count does not show how long it lasted.",
  hiv: "The groups were small and everyone took pomalidomide. This cannot show that HIV status changes the benefit.",
  clinical: "Residual pigmentation remained and there was no biopsy to confirm a complete response.",
  time: "The clock began at study entry. Only people who eventually responded contributed to the median.",
  grade: "The table counts people separately for each grade. A person can appear under more than one grade.",
  neutropenia: "The report describes one episode during retreatment and another that doctors judged unrelated to the drug.",
  vasculitis: "This counts one specific reason for stopping. Other people stopped for different reasons.",
  later: "The investigators counted later chemotherapy during follow-up. Follow-up time can differ between people.",
};

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["infused", "zuma", "treatment-received", "enrolled",
    "Of 71 adults enrolled for brexucabtagene autoleucel, 55 received the infusion."],
  ["pre-infusion-stop", "zuma", "treatment-discontinuation", "enrolled",
    "Adverse events led 8 of 71 enrolled adults to stop before infusion."],
  ["enrolled-cr", "zuma", "complete-response", "enrolled",
    "Independent reviewers found complete remission with or without full blood count recovery in 39 of 71 enrolled adults."],
  ["cr", "zuma", "complete-response", "blood",
    "After infusion, 31 of 55 adults reached complete remission with full blood count recovery."],
  ["cri", "zuma", "complete-response", "blood",
    "After infusion, 8 of 55 adults reached complete remission with incomplete blood count recovery."],
  ["investigator-cr", "zuma", "complete-response", "investigator",
    "Treating teams recorded complete remission with or without full blood count recovery in 40 of 55 treated adults."],
  ["older", "zuma", "complete-response", "subgroup",
    "All 8 treated adults aged 65 or older reached complete remission with or without full blood count recovery."],
  ["one-line", "zuma", "complete-response", "subgroup",
    "After one prior line of therapy, 9 of 10 treated adults reached complete remission with or without full blood count recovery."],
  ["blina", "zuma", "complete-response", "subgroup",
    "Among adults previously given blinatumomab, 15 of 25 reached complete remission with or without full blood count recovery after infusion."],
  ["ino", "zuma", "complete-response", "subgroup",
    "Among adults previously given inotuzumab ozogamicin, 8 of 12 reached complete remission with or without full blood count recovery after infusion."],
  ["transplant", "zuma", "complete-response", "subgroup",
    "Among adults who had previously received a donor stem cell transplant, 16 of 23 reached complete remission with or without full blood count recovery after infusion."],
  ["mrd", "zuma", "mrd-negativity", "mrd",
    "After infusion, tests found no measurable residual leukaemia in 42 of 55 treated adults."],
  ["mrd-remission", "zuma", "mrd-negativity", "responders",
    "Tests found no measurable residual leukaemia in 38 of the 39 adults who reached remission."],
  ["sct", "zuma", "treatment-received", "sct",
    "After infusion, 10 of 55 treated adults went on to a donor stem cell transplant."],
  ["ongoing", "zuma", "complete-response", "ongoing",
    "At the data cutoff, the researchers counted 12 of 39 responders as still in remission."],
  ["rfs", "zuma", "recurrence-free-survival", "relapse",
    "Median relapse-free survival was 11.6 months from infusion among all treated adults."],
  ["rfs-6", "zuma", "recurrence-free-survival", "relapse",
    "At 6 months after infusion, an estimated 57% of treated adults were alive without relapse."],
  ["os-12", "zuma", "overall-survival", "survival",
    "An estimated 71% of treated adults were alive 12 months after infusion."],
  ["pooled-cr", "zuma", "complete-response", "pooled",
    "Across both phases at the pivotal dose, investigators recorded complete remission with or without full blood count recovery in 58 of 78 adults."],
  ["anaemia", "zuma", "adverse-event", "safety", "Grade 3 or higher anaemia affected 27 of 55 treated adults."],
  ["fever", "zuma", "adverse-event", "safety", "Grade 3 or higher fever affected 20 of 55 treated adults."],
  ["cytopenia", "zuma", "adverse-event", "safety", "Low blood cell counts of grade 3 or higher affected 42 of 55 treated adults."],
  ["late-cytopenia", "zuma", "adverse-event", "late", "On or after day 30 following infusion, 20 of 55 adults had low blood cell counts of grade 3 or higher."],
  ["serious", "zuma", "adverse-event", "safety", "Serious adverse events affected 41 of 55 treated adults."],
  ["infections", "zuma", "adverse-event", "safety", "Grade 3 or higher infections affected 14 of 55 treated adults."],
  ["fatal", "zuma", "adverse-event", "fatal", "Investigators attributed two deaths among 55 treated adults to brexucabtagene autoleucel."],

  ["pom-complete", "pom", "complete-response", "complete",
    "With the first course of pomalidomide, 4 of 28 people had a complete or clinical complete response."],
  ["pom-partial", "pom", "objective-response", "response", "A partial response was the best response to pomalidomide for 16 of 28 people."],
  ["pom-stable", "pom", "objective-response", "response", "Stable disease was the best response to pomalidomide for 5 of 28 people."],
  ["pom-progressive", "pom", "clinical-progression", "response", "For 3 of 28 people, the best response recorded during the first course of pomalidomide was progressive disease."],
  ["pom-hiv", "pomHiv", "complete-response", "hiv", "Among people with HIV taking pomalidomide, 3 of 18 had a complete response."],
  ["pom-hivneg", "pom", "clinical-complete-response", "clinical", "Among people without HIV taking pomalidomide, 1 of 10 had a clinical complete response."],
  ["pom-time", "pom", "objective-response", "time", "Among people who responded to the first course of pomalidomide, the median time to response was 2.5 months."],
  ["pom-neutropenia", "pom", "adverse-event", "neutropenia", "Grade 4 neutropenia, a very low count of a type of white blood cell, affected 3 of 28 people on pomalidomide."],
  ["pom-febrile", "pom", "adverse-event", "grade", "Grade 3 fever with a low neutrophil count affected 1 of 28 people on pomalidomide."],
  ["pom-leukopenia", "pom", "adverse-event", "grade", "A low white blood cell count of grade 3 affected 1 of 28 people on pomalidomide."],
  ["pom-vasculitis", "pom", "treatment-discontinuation", "vasculitis", "One of 28 people stopped pomalidomide after developing inflammation of small blood vessels."],
  ["pom-chemo", "pom", "treatment-received", "later", "During follow-up, 11 of 28 people received additional chemotherapy for worsening Kaposi sarcoma."],
];

export const pool191 = definePool({
  pool: 191, results: batch, prefix: "p191-", complete: true, designs, limits, readings,
  additions: {
    "all-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [
      { id: "p191-enrolled", trial: "zuma-3", n: 71, description: "All adults enrolled in the second phase, including those who did not receive cells." },
      { id: "p191-remission", trial: "zuma-3", containedIn: "all-zuma3", n: 39, description: "Treated adults in complete remission with or without full blood count recovery." },
      { id: "p191-older", trial: "zuma-3", containedIn: "all-zuma3", n: 8, description: "Treated adults aged 65 years or older." },
      { id: "p191-one-line", trial: "zuma-3", containedIn: "all-zuma3", n: 10, description: "Treated adults who had one prior line of therapy." },
      { id: "p191-blina", trial: "zuma-3", containedIn: "all-zuma3", n: 25, description: "Treated adults previously given blinatumomab." },
      { id: "p191-ino", trial: "zuma-3", containedIn: "all-zuma3", n: 12, description: "Treated adults previously given inotuzumab ozogamicin." },
      { id: "p191-transplant", trial: "zuma-3", containedIn: "all-zuma3", n: 23, description: "Treated adults with a prior donor stem cell transplant." },
    ] },
    "kaposi-sarcoma-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [
      { id: "p191-pom-responders", trial: "nci-pomalidomide-kaposi", containedIn: "ks-pom-full", n: 20, description: "Participants who responded to the first course of pomalidomide." },
    ] },
  },
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: () => "single-arm",
    uncontrolled: { when: () => true, note: "The study had no comparison group. " },
  },
});
