import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./bindings";
import { absenceClaims } from "./claims-absence";
import { regulatoryClaims } from "./claims-regulatory";
import { belowOne, claudin, cpsFive, cpsOne, cpsTen, deficient, doublePositive, matterhorn, negative, overlap, peri, positive, toga } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Record<string, string>;
const line = (id: string, inference: Line["inference"] = "randomized-comparison", applicability: Notes = {}, overlapNote?: string): Line =>
  ({ result: "gge-" + id, direction: "supports", inference, applicability, overlapNote });
const sub = (id: string, notes: Notes = {}) => line(id, "randomized-subgroup", notes);
const interim = { immature: "The analysis preceded the planned final survival analysis." };
const imprecise = { imprecise: "The confidence interval includes no difference and allows both benefit and harm." };
const exploratory = {
  analysis: "The FDA review describes these biomarker comparisons as exploratory.",
  subgroup: "The trial tested survival in the full population. The subgroup alone cannot establish a difference between score bands.",
};
const prior = (id: string, later: string, subgroup = false, notes: Notes = {}) =>
  line(id, subgroup ? "randomized-subgroup" : "randomized-comparison", { ...notes, superseded: later },
    "This earlier analysis follows the same randomised patients.");
const os = "overall-survival";
const pfs = "progression-free-survival";
const efs = "event-free-survival";
const pcr = "pathologic-complete-response";
const ae = "adverse-event";
function claim(trial: keyof typeof arms, situation: Situation, endpoint: Endpoint, id: string, statement: string, ...evidence: Line[]): ClaimInput {
  const single = trial === "neo" || trial === "inf";
  const fourYearSubgroup = id === "cm-one-os";
  return {
    id: "gge-" + id, situation, statement, ...arms[trial],
    kind: single || fourYearSubgroup ? "rate" : endpoint === ae ? "safety" : "effect",
    outcome: endpoint === pcr || endpoint === ae ? { endpoint }
      : { endpoint, timeOrigin: fourYearSubgroup ? "not-stated" : "randomization" },
    evidence: evidence.length ? evidence : [line(id, single ? "single-arm" : endpoint === ae ? "rate-description" : "randomized-comparison")],
  };
}
const finalOs = "Final overall survival follow-up replaces this interim estimate.";
const longTerm = "Longer follow-up updates the estimate in the same score population.";
const cmUpdate = (id: string) => [sub(id), prior(id + "-three", longTerm, true), prior(id + "-primary", longTerm, true)];
const k859Update = (id: string) => [sub(id), prior(id + "-initial", longTerm, true, interim)];

export const claims: ClaimInput[] = [
  claim("flot", peri, os, "flot-os",
    "In locally advanced resectable disease, perioperative FLOT improved median survival to 50 months versus 35 with ECF or ECX (hazard ratio 0.77)."),
  claim("mh", matterhorn, efs, "mh-efs",
    "Adding durvalumab to perioperative FLOT improved event-free survival (hazard ratio 0.71)."),
  claim("mh", matterhorn, os, "mh-os",
    "In the final analysis, durvalumab with FLOT followed by durvalumab improved overall survival versus placebo with FLOT (hazard ratio 0.78)."),
  claim("mh", matterhorn, pcr, "mh-pcr",
    "Complete response at surgery occurred in 19.2% with durvalumab plus FLOT versus 7.2% with placebo plus FLOT."),
  claim("mh", matterhorn, ae, "mh-ae",
    "Adverse events with a maximum grade of 3 or 4 occurred in 71.6% with durvalumab and 71.2% with placebo alongside FLOT."),
  claim("k585", peri, pcr, "k585-pcr",
    "In the main cohort receiving a cisplatin doublet, pembrolizumab increased complete response at surgery to 12.9% versus 2.0% with placebo."),
  claim("k585", peri, efs, "k585-efs",
    "The main cohort missed its planned event-free survival threshold (p=0.0198 against 0.0178). The updated hazard ratio of 0.81 describes a trend.",
    line("k585-efs"), prior("k585-efs-test", "The update refines the interval but does not replace the prespecified significance test.")),
  claim("k585", peri, os, "k585-os",
    "Adding perioperative pembrolizumab to a cisplatin doublet did not establish a survival benefit at final analysis (hazard ratio 0.86, 95% CI 0.71 to 1.06).",
    line("k585-os", "randomized-comparison", imprecise), prior("k585-os-interim", finalOs, false, { ...imprecise, ...interim })),
  claim("msi", deficient, os, "msi-os",
    "In resectable MSI-high gastric cancer the pooled survival estimate for chemotherapy plus surgery versus surgery alone was uncertain (hazard ratio 1.50, 95% CI 0.55 to 4.12).",
    line("msi-os", "systematic-review", { ...imprecise, subgroup: "This biomarker analysis pools a subset of older trials with available tumour testing." })),
  claim("neo", deficient, pcr, "neo-pcr",
    "In single-arm NEONIPIGA, 17 of 29 patients who had surgery after nivolumab and ipilimumab had a complete pathological response (58.6%)."),
  claim("inf", deficient, pcr, "inf-pcr",
    "In the neoadjuvant INFINITY cohort, 60% of the 15 evaluable patients had a complete pathological response after tremelimumab and durvalumab."),

  claim("cm", cpsFive, os, "cm-os",
    "At five years in the primary population with PD-L1 CPS ≥5, survival was 16% with nivolumab plus chemotherapy versus 6% with chemotherapy (hazard ratio 0.71).", ...cmUpdate("cm-os")),
  claim("cm", cpsFive, pfs, "cm-pfs",
    "Nivolumab plus chemotherapy prolonged progression-free survival at five years in the primary population with PD-L1 CPS ≥5 (hazard ratio 0.71).", ...cmUpdate("cm-pfs")),
  claim("cm", cpsOne, os, "cm-one-os",
    "In the broader PD-L1 CPS ≥1 group the four-year survival analysis favoured nivolumab plus chemotherapy (hazard ratio 0.75).", {
      result: "40632415-one-os", direction: "supports", inference: "randomized-subgroup",
      applicability: {
        subgroup: "The post hoc Q-TWiST report includes overlapping score groups. The estimate does not isolate people with scores below five.",
      },
    }),
  claim("cm", negative, os, "cm-all-os",
    "Across all patients randomised between nivolumab plus chemotherapy and chemotherapy, the initial survival hazard ratio was 0.80, including oesophageal adenocarcinoma.",
    line("cm-os-initial", "randomized-comparison", interim)),
  claim("cm", negative, ae, "cm-ae",
    "Grade 3 or 4 treatment-related events occurred in 60% with nivolumab plus chemotherapy and 45% with chemotherapy alone."),
  claim("k859", negative, os, "k859-os",
    "Across all randomised patients, median survival was 12.9 months with pembrolizumab plus chemotherapy and 11.5 with placebo plus chemotherapy (updated hazard ratio 0.78).",
    line("k859-os"), prior("k859-os-initial", longTerm, false, interim)),
  claim("k859", cpsOne, os, "k859-one-os",
    "With a PD-L1 combined positive score of at least 1, pembrolizumab plus chemotherapy improved survival (updated hazard ratio 0.74).", ...k859Update("k859-one-os")),
  claim("k859", cpsTen, os, "k859-high-os",
    "With a PD-L1 combined positive score of at least 10, median survival was 15.8 versus 11.8 months with pembrolizumab versus placebo alongside chemotherapy (updated hazard ratio 0.64).", ...k859Update("k859-high-os")),
  claim("k859", negative, ae, "k859-ae",
    "Grade 3 or 4 treatment-related events occurred in 58.3% with pembrolizumab and chemotherapy versus 49.3% with placebo and chemotherapy."),

  claim("spot", claudin, pfs, "spot-pfs",
    "In SPOTLIGHT for CLDN18.2-positive, HER2-negative gastric or gastro-oesophageal junction adenocarcinoma, adding zolbetuximab to mFOLFOX6 prolonged progression-free survival over placebo (hazard ratio 0.75, 95% CI 0.60 to 0.94, P = 0.0066)."),
  claim("spot", claudin, os, "spot-os",
    "In SPOTLIGHT for CLDN18.2-positive, HER2-negative gastric or gastro-oesophageal junction adenocarcinoma, adding zolbetuximab to mFOLFOX6 prolonged overall survival over placebo (final hazard ratio 0.784, 95% CI 0.644 to 0.954; interim hazard ratio 0.75, P = 0.0053).",
    line("spot-os"), prior("spot-os-interim", finalOs, false, interim)),
  claim("glow", claudin, pfs, "glow-pfs",
    "In GLOW for CLDN18.2-positive, HER2-negative gastric or gastro-oesophageal junction adenocarcinoma, adding zolbetuximab to CAPOX prolonged progression-free survival over placebo (median 8.21 versus 6.80 months; hazard ratio 0.687, 95% CI 0.544 to 0.866, P = 0.0007)."),
  claim("glow", claudin, os, "glow-os",
    "In GLOW for CLDN18.2-positive, HER2-negative gastric or gastro-oesophageal junction adenocarcinoma, adding zolbetuximab to CAPOX prolonged overall survival over placebo (final hazard ratio 0.763, 95% CI 0.622 to 0.936; interim median 14.39 versus 12.16 months, hazard ratio 0.771, P = 0.0118).",
    line("glow-os"), prior("glow-os-interim", finalOs, false, interim)),
  claim("zol", claudin, os, "zol-os",
    "Across SPOTLIGHT and GLOW combined, median survival was 16.4 months with zolbetuximab plus chemotherapy versus 13.7 months with placebo plus chemotherapy (hazard ratio 0.77)."),
  claim("zol", claudin, ae, "zol-ae",
    "Nausea occurred in 76.0% versus 56.2% and vomiting in 66.8% versus 34.2% with zolbetuximab versus placebo alongside chemotherapy.",
    line("zol-nausea", "rate-description"), line("zol-vomiting", "rate-description", {}, "Both symptoms were assessed in the same pooled safety population.")),

  claim("toga", toga, os, "toga-os",
    "In the broad ToGA analysis population, median survival was 13.8 months with trastuzumab plus chemotherapy versus 11.1 with chemotherapy alone (hazard ratio 0.74)."),
  claim("toga", positive, os, "toga-high-os",
    "In the higher-expression group, a post hoc comparison favoured trastuzumab plus chemotherapy (survival hazard ratio 0.65).",
    sub("toga-high-os", { analysis: "The analysis was post hoc.", subgroup: "The trial also enrolled people with amplification and low protein expression." })),
  claim("k811", positive, pfs, "k811-pfs",
    "Adding pembrolizumab to trastuzumab and chemotherapy prolonged progression-free survival in the global cohort (updated hazard ratio 0.73).",
    line("k811-pfs"), prior("k811-pfs-interim", longTerm, false, interim)),
  claim("k811", positive, os, "k811-os",
    "In the global cohort the final analysis showed longer survival with pembrolizumab added to trastuzumab and chemotherapy (20.0 versus 16.8 months, hazard ratio 0.80).",
    line("k811-os"), prior("k811-os-interim", finalOs, false, { ...imprecise, ...interim }),
    // The score below 1 stratum of the same trial, cited against the all-patient claim so the page shows where benefit was not seen.
    { ...sub("k811-low-os", exploratory), direction: "disputes", overlapNote: "An exploratory subgroup of the same randomised participants. Its interval includes no difference." }),
  claim("k811", doublePositive, pfs, "k811-one-pfs",
    "In tumours with PD-L1 CPS ≥1, adding pembrolizumab to trastuzumab and chemotherapy delayed progression or death (hazard ratio 0.72).",
    sub("k811-one-pfs", { analysis: "This is a subgroup estimate from the survival update.", subgroup: exploratory.subgroup })),
  claim("k811", doublePositive, os, "k811-one-os",
    "With a PD-L1 combined positive score of at least 1, the exploratory survival estimate favoured adding pembrolizumab to trastuzumab and chemotherapy (hazard ratio 0.79).", sub("k811-one-os", exploratory)),
  claim("k811", belowOne, os, "k811-low-os",
    "With a PD-L1 combined positive score below 1, adding pembrolizumab to trastuzumab and chemotherapy showed no clear survival benefit (hazard ratio 1.10, 95% CI 0.72 to 1.68).",
    sub("k811-low-os", { ...exploratory, ...imprecise })),
  claim("k811", positive, ae, "k811-ae",
    "Grade 3 or worse treatment-related events occurred in 58% with pembrolizumab versus 51% with placebo alongside trastuzumab and chemotherapy."),
  ...absenceClaims,
  ...regulatoryClaims,
  {
    id: "gge-overlap", kind: "translation", situation: overlap,
    statement: "When both markers are positive, separate trials against chemotherapy cannot establish which added antibody extends life more.",
    premises: ["gge-cm-one-os", "gge-k859-one-os", "gge-zol-os", ...absenceClaims.map(c => c.id)],
    assumptions: [
      {
        id: "nivolumab-with-claudin-expression",
        kind: "effect-homogeneity",
        statement: "The survival benefit seen with nivolumab in PD-L1 positive disease may also apply when the tumour is CLDN18.2 positive.",
        from: ["gge-cm-one-os"],
        bridges: ["cldn182"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: "gge-no-zol-vs-cm",
      },
      {
        id: "pembrolizumab-with-claudin-expression",
        kind: "effect-homogeneity",
        statement: "The survival benefit seen with pembrolizumab in PD-L1 positive disease may also apply when the tumour is CLDN18.2 positive.",
        from: ["gge-k859-one-os"],
        bridges: ["cldn182"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: "gge-no-zol-vs-k859",
      },
      {
        id: "zolbetuximab-with-pd-l1-expression",
        kind: "effect-homogeneity",
        statement: "Applying the zolbetuximab estimate to people positive for both markers assumes its survival benefit carries to PD-L1 positive disease despite different selection criteria and chemotherapy backbones.",
        from: ["gge-zol-os"],
        bridges: ["gastricCps"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
      },
    ],
  },
];
