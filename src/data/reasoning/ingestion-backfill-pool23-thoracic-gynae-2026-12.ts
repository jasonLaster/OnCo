import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { later } from "./sclc-treatment/situations";

const gyn: SliceAddition = { cohorts: [], bindings: [], claims: [], defeaters: [] };
const lung: SliceAddition = { cohorts: [], bindings: [], claims: [], defeaters: [] };
const small: SliceAddition = { cohorts: [], bindings: [], claims: [], defeaters: [] };
export const pool23ThoracicGynaeBackfill: Record<string, SliceAddition> = {
  "gynae-endometrial-cervical": gyn,
  "metastatic-nsclc": lung,
  "sclc-treatment": small,
};

const prefix = "p23-tg-";
const orr = "objective-response", pfs = "progression-free-survival", os = "overall-survival";
const ae = "adverse-event", stop = "treatment-discontinuation";
type Line = NonNullable<ClaimInput["evidence"]>[number];

function arm(slice: SliceAddition, situation: Situation, intervention: string[], clock: "registration" | "not-stated" = "not-stated") {
  return (endpoint: Endpoint, keys: string[], statement: string, limit: string, applicability: Line["applicability"] = {}) => {
    const id = prefix + keys[0] + "-claim";
    const evidence: Line[] = keys.map((key, i) => {
      const result = prefix + key;
      slice.bindings.push({ result, population: situation, endpoint, intervention, comparator: [], comparatorKind: "none" });
      slice.defeaters.push({
        id: result + "-no-control", target: { claim: id }, basis: { result }, kind: "undercutting", status: "open",
        statement: "There was no control group. This observation cannot establish how outcomes would differ with another treatment.",
      });
      return {
        result, direction: "supports", inference: "single-arm", applicability,
        ...(i ? { overlapNote: "These estimates come from the same trial cohort and do not provide independent confirmation." } : {}),
      };
    });
    slice.claims.push({
      id, statement, situation, intervention, comparator: [], evidence,
      kind: endpoint === ae || endpoint === stop ? "safety" : "rate",
      outcome: endpoint === os || endpoint === pfs ? { endpoint, timeOrigin: clock } : { endpoint },
    });
    slice.defeaters.push({
      id: id + "-limit", target: { claim: id }, basis: { result: prefix + keys[0] },
      kind: "undercutting", status: "residual", statement: limit,
    });
  };
}

// PHAEDRA. Central pathology review changed a cohort assignment. Table 3 counts only treated patients.
gyn.cohorts.push(
  { id: "p23-tg-ph", n: 71, description: "PHAEDRA analysis population after pathology review" },
  { id: "p23-tg-ph-d", n: 36, containedIn: "p23-tg-ph", description: "PHAEDRA, deficient mismatch repair" },
  { id: "p23-tg-ph-p", n: 35, containedIn: "p23-tg-ph", description: "PHAEDRA, proficient mismatch repair" },
  { id: "p23-tg-ph-d-treated", n: 35, containedIn: "p23-tg-ph-d", description: "Treated participants with deficient mismatch repair" },
  { id: "p23-tg-ph-p-treated", n: 34, containedIn: "p23-tg-ph-p", description: "Treated participants with proficient mismatch repair" },
);
for (const repair of ["deficient", "proficient"] as const) {
  const deficient = repair === "deficient";
  const tag = deficient ? "ph-d-" : "ph-p-";
  const add = arm(gyn, { cancer: "advanced-recurrent-endometrial-cancer", mismatchRepair: [repair] }, ["durvalumab"], "registration");
  const group = "advanced endometrial cancer with " + repair + " mismatch repair";
  add(orr, [tag + "orr"], deficient
    ? "In PHAEDRA, nearly half the women with " + group + " had a confirmed response to durvalumab."
    : "Confirmed response to durvalumab was uncommon in women with " + group + " in PHAEDRA.",
  "Prior chemotherapy and tumour types differed between the groups. The study cannot show whether mismatch repair predicts a treatment effect.");
  add(pfs, [tag + "pfs", tag + "pfs-six"],
    "PHAEDRA measured time without progression on durvalumab in women with " + group + ".",
    "The investigators counted from registration and assessed progression using immune response criteria.");
  add(os, [tag + "os", tag + "os-year"], deficient
    ? "Median overall survival had not been reached in the durvalumab cohort with deficient mismatch repair."
    : "About half the women in the durvalumab cohort with proficient mismatch repair were alive a year after registration.",
  "These estimates describe follow-up from registration in a small cohort.");
  add(ae, deficient ? [tag + "irae"] : [tag + "irae", tag + "severe"],
    "Women treated with durvalumab for " + group + " reported immune-related side effects.",
    "Only women who started durvalumab contributed to the safety counts.");
}

// CHRYSALIS. Keep cohort E separate from the pooled safety data across dose levels and lines of treatment.
lung.cohorts.push(
  { id: "p23-tg-ch-all", trial: "chrysalis", n: 91, description: "CHRYSALIS participants given amivantamab and lazertinib" },
  { id: "p23-tg-ch", trial: "chrysalis", n: 45, containedIn: "p23-tg-ch-all", description: "Cohort E after relapse on osimertinib" },
  { id: "p23-tg-ch-del", trial: "chrysalis", n: 30, containedIn: "p23-tg-ch", description: "Exon 19 deletion response analysis" },
  { id: "p23-tg-ch-l858r", trial: "chrysalis", n: 14, containedIn: "p23-tg-ch", description: "L858R response analysis" },
  { id: "p23-tg-ch-res", trial: "chrysalis", n: 17, containedIn: "p23-tg-ch", description: "EGFR or MET resistance mechanism identified" },
  { id: "p23-tg-ch-other", trial: "chrysalis", n: 28, containedIn: "p23-tg-ch", description: "No EGFR or MET resistance mechanism identified" },
);
const advanced: Situation = { cancer: "nsclc", phase: ["metastatic-later-line"] };
const ch = arm(lung, { ...advanced, driverAlteration: ["egfr-sensitizing"] }, ["amivantamab", "lazertinib"]);
const early = "Enrolment stopped early. The investigators did not perform the planned hypothesis test.";
ch(orr, ["ch-orr"], "Some lung cancers shrank on amivantamab plus lazertinib after relapse on osimertinib.", early);
ch(pfs, ["ch-pfs"], "CHRYSALIS estimated time without progression after relapse on osimertinib.", early);
ch(os, ["ch-os"], "The investigators could not estimate median overall survival in the osimertinib relapse cohort.", early);
const safety = "These figures apply to the osimertinib relapse cohort. The pooled safety analysis also included people with different treatment histories.";
ch(ae, ["ch-rash", "ch-rash-severe", "ch-infusion"], "Rash and infusion reactions were common with amivantamab plus lazertinib.", safety);
ch(ae, ["ch-severe", "ch-related", "ch-serious"], "More than half the cohort had severe events. Investigators attributed a smaller share to treatment.", safety);
ch(stop, ["ch-stop"], "Some participants stopped a study drug because of treatment-related side effects.", safety);
const subgroup = "These small groups cannot establish whether the treatment works better for a particular mutation.";
ch(orr, ["ch-del-orr", "ch-l858r-orr"], "Responses occurred in both EGFR mutation groups after relapse on osimertinib.", subgroup, { subgroup });
const resistance = "The exploratory analysis grouped unknown causes of resistance with other mechanisms. It cannot identify who benefits from treatment.";
const notes = { subgroup: resistance, analysis: resistance };
ch(orr, ["ch-res-orr", "ch-other-orr"], "Responses occurred both with and without an identified EGFR or MET resistance mechanism.", resistance, notes);
ch(pfs, ["ch-res-pfs", "ch-other-pfs"], "The investigators also reported time without progression by resistance mechanism.", resistance, notes);

// TROPION-Lung05. The EGFR subset includes mutations beyond the sensitising variants.
lung.cohorts.push(
  { id: "p23-tg-tr", trial: "tropion-lung05", n: 137, description: "TROPION-Lung05, all treated participants" },
  { id: "p23-tg-tr-egfr", trial: "tropion-lung05", n: 78, containedIn: "p23-tg-tr", description: "Any EGFR mutation" },
  { id: "p23-tg-tr-alk", trial: "tropion-lung05", n: 34, containedIn: "p23-tg-tr", description: "ALK rearrangement" },
);
const dato = ["datopotamab-deruxtecan"];
const tr = arm(lung, advanced, dato);
for (const key of ["tr", "tr-egfr", "tr-alk"]) {
  const add = key === "tr-alk" ? arm(lung, { ...advanced, driverAlteration: ["alk-rearranged"] }, dato) : tr;
  const population = key === "tr" ? "lung cancer with actionable genetic changes"
    : key === "tr-egfr" ? "EGFR-mutated lung cancer" : "ALK-rearranged lung cancer";
  const limit = key === "tr" ? "Participants had already received targeted therapy and platinum chemotherapy."
    : "The planned subgroup analysis describes outcomes within this group. It cannot establish a difference in treatment effect across groups.";
  add(orr, [key + "-orr"], "Central review confirmed responses to datopotamab deruxtecan in previously treated " + population + ".", limit);
  add(pfs, [key + "-pfs"], "The trial measured time without progression on datopotamab deruxtecan in " + population + ".", limit);
  add(os, [key + "-os"], "The trial estimated overall survival for participants with " + population + " given datopotamab deruxtecan.", limit);
}
const treated = "These rates describe everyone who started datopotamab deruxtecan. Investigators assessed the link to treatment.";
tr(ae, ["tr-any", "tr-severe", "tr-serious"], "Most participants had treatment-related side effects, some severe or serious.", treated);
tr(stop, ["tr-stop"], "Some participants stopped datopotamab deruxtecan because of treatment-related side effects.", treated);
tr(ae, ["tr-stomatitis", "tr-stomatitis-severe"], "Mouth inflammation was common and sometimes severe.",
  "This count uses the specific term for stomatitis. The study also reports a broader category of mouth problems.");
tr(ae, ["tr-ild", "tr-fatal"], "An independent review identified treatment-related lung inflammation, including a fatal case.",
  "The review committee assessed lung events separately from the investigators’ general side effect assessment.");

// DeLLphi-301. Reuse the existing safety cohort. Grade distributions use only people with the event.
small.cohorts.push(
  { id: "p23-tg-de-crs", trial: "nct05060016", n: 70, containedIn: "sclc-dellphi301-safety", description: "Participants with cytokine release syndrome" },
  { id: "p23-tg-de-icans", trial: "nct05060016", n: 13, containedIn: "sclc-dellphi301-safety", description: "Participants with ICANS or associated neurologic events" },
);
const de = arm(small, later, ["tarlatamab"]);
const lowerDose = "The safety group included participants in the monitoring substudy. These events occurred during treatment and may have other causes.";
de(ae, ["de-crs", "de-first", "de-second", "de-recurrent"],
  "Cytokine release syndrome was common early in tarlatamab treatment and could recur.",
  "A participant could have symptoms after more than one dose. The counts by dose overlap.");
de(ae, ["de-hypotension", "de-crs-severe"], "Some people with cytokine release syndrome had low blood pressure. Severe cases were uncommon.",
  "These percentages use only participants who developed cytokine release syndrome.");
de(ae, ["de-icans-mild", "de-icans-moderate"], "Reported neurological events were mild or moderate in this tarlatamab cohort.",
  "The authors counted related neurological symptoms alongside ICANS. The percentages refer only to people with these events.");
de(ae, ["de-neutropenia", "de-infections", "de-anaemia"], "The trial recorded low neutrophil counts, severe infections and anaemia during tarlatamab treatment.", lowerDose);
de(ae, ["de-alt", "de-alt-severe", "de-ast"], "Blood tests showed raised liver enzymes in some people taking tarlatamab.", lowerDose);
de(ae, ["de-taste", "de-appetite", "de-fatigue"], "People taking tarlatamab reported changes in taste, reduced appetite and fatigue.", lowerDose);
