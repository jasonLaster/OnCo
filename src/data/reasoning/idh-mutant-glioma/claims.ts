import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms } from "./bindings";
import { idhgId } from "./cohorts";
import * as s from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];

const line = (result: string, inference: Line["inference"], applicability: Record<string, string> = {}, overlapNote?: string): Line =>
  ({ result: idhgId(result), direction: "supports", inference, applicability, ...(overlapNote && { overlapNote }) });

function claim(kind: NonNullable<ClaimInput["kind"]>, id: string, situation: ClaimInput["situation"], arm: keyof typeof arms,
  endpoint: NonNullable<ClaimInput["outcome"]>["endpoint"], statement: string, evidence: Line[]): ClaimInput {
  const { intervention, comparator, regimen } = arms[arm];
  return { id: idhgId(id), kind, situation, intervention, comparator, ...(regimen && { regimen }), outcome: { endpoint }, statement, evidence };
}

const same = "Both results come from the same randomised patients, so together they count once.";
const pooled = { cancer: "The figure pools astrocytoma and oligodendroglioma; it is not a figure for this tumour type alone." };
const primaryCut = { ...pooled, superseded: "The main analysis is shown alongside the update with six more months of follow-up." };
const interim = { immature: "These estimates come from the second interim analysis." };
const posthoc = {
  analysis: "Exploratory or after the fact, not the trial's primary analysis.",
  subgroup: "A molecular group defined from stored tumour tissue after the trial.",
};

/** INDIGO pooled both tumour types, so each type's claim cites the same results and says so. */
const indigo = s.SUBTYPES.flatMap(({ key, cancer, name }) => [
  claim("effect", `indigo-pfs-${key}`, s.canWait(cancer), "indigo", "progression-free-survival",
    `In INDIGO, which pooled astrocytoma and oligodendroglioma, vorasidenib delayed tumour growth compared with placebo in grade 2 IDH-mutant glioma, including ${name}: median progression-free survival was 27.7 against 11.1 months at the main analysis.`,
    [line("indigo-pfs-hr", "randomized-comparison", primaryCut), line("indigo-pfs-median", "randomized-comparison", pooled, same),
      line("indigo-update-pfs-hr", "randomized-comparison", pooled, same)]),
  claim("effect", `indigo-ttni-${key}`, s.canWait(cancer), "indigo", "treatment-received",
    `Vorasidenib delayed the next anticancer treatment compared with placebo in grade 2 IDH-mutant glioma, including ${name}, in a pooled trial.`,
    [line("indigo-ttni-hr", "randomized-comparison", primaryCut), line("indigo-update-ttni-hr", "randomized-comparison", pooled, same)]),
  claim("safety", `indigo-adverse-events-${key}`, s.canWait(cancer), "indigo", "adverse-event",
    `In INDIGO, serious (grade 3 or higher) side effects occurred in 22.8% with vorasidenib and 13.5% with placebo. A marked rise in the liver enzyme ALT occurred in 9.6% with vorasidenib. The trial pooled astrocytoma and oligodendroglioma, including ${name}.`,
    [line("indigo-ae-grade3", "rate-description", pooled), line("indigo-alt-grade3", "rate-description", pooled, same)]),
]);

const r9802 = s.SUBTYPES.map(({ key, cancer, name }) =>
  claim("effect", `r9802-os-${key}`, s.highRisk(cancer), "r9802", "overall-survival",
    key === "astrocytoma"
      ? "In high-risk grade 2 IDH-mutant astrocytoma, radiotherapy followed by PCV was associated with longer overall survival than radiotherapy alone (hazard ratio 0.38) in a later molecular analysis of RTOG 9802."
      : `In high-risk grade 2 ${name}, radiotherapy followed by PCV was associated with longer overall survival than radiotherapy alone (hazard ratio 0.21) in a later molecular analysis of RTOG 9802.`,
    [line(key === "astrocytoma" ? "r9802-os-noncodel" : "r9802-os-codel", "randomized-subgroup", posthoc),
      line("r9802-os-hr", "randomized-comparison", pooled, "The molecular group is part of this whole trial population, so together they count once. The whole-trial figure also includes other tumour types."),
      line("r9802-os-median", "randomized-comparison", pooled, same)]));

export const claims: ClaimInput[] = [
  ...indigo,
  ...r9802,
  claim("effect", "e22033-pfs-astrocytoma", s.grade2Now("idh-mutant-astrocytoma"), "e22033Rt", "progression-free-survival",
    "In grade 2 IDH-mutant astrocytoma, radiotherapy delayed progression longer than temozolomide alone in an exploratory molecular analysis of the EORTC low-grade glioma trial.",
    [line("e22033-pfs-noncodel-hr", "randomized-subgroup", posthoc)]),
  claim("effect", "e22033-pfs-oligodendroglioma", s.grade2Now("oligodendroglioma"), "e22033", "progression-free-survival",
    "In EORTC 22033 (Baumert and colleagues, 477 randomised patients, 48 months median follow-up), temozolomide alone did not significantly differ in progression-free survival from radiotherapy alone across high-risk grade 2 glioma: median 39 months (95% CI 35 to 44) versus 46 months (95% CI 40 to 56), unadjusted hazard ratio 1.16 (95% CI 0.9 to 1.5, P = 0.22). That does not show equivalence.",
    [line("e22033-pfs-hr", "randomized-comparison", { ...pooled, imprecise: "The interval includes no difference, which is what the claim says." })]),

  claim("effect", "catnon-adjuvant-os", s.grade3("idh-mutant-astrocytoma"), "catnonAdjuvant", "overall-survival",
    "At the second interim analysis, median survival across non-codeleted gliomas was 82.3 months with temozolomide after radiotherapy and 46.9 months without it (hazard ratio 0.64).",
    [line("catnon-adj-os-hr", "randomized-comparison", interim), line("catnon-adj-os-median", "randomized-comparison", {}, same),
      line("catnon-adj-five", "randomized-comparison", interim, same)]),
  claim("effect", "catnon-concurrent-os", s.grade3("idh-mutant-astrocytoma"), "catnonConcurrent", "overall-survival",
    "At the second interim analysis, the trial found no clear survival benefit from adding temozolomide during radiotherapy across non-codeleted gliomas (hazard ratio 0.97).",
    [line("catnon-concurrent-os-hr", "randomized-comparison", {
      ...interim, imprecise: "The interval includes no difference, which is what the claim says.",
    })]),
  claim("safety", "catnon-adjuvant-toxicity", s.grade3("idh-mutant-astrocytoma"), "catnonAdjuvant", "adverse-event",
    "Grade 3 or 4 blood-count side effects occurred in 55 of 368 people (15%) in the two CATNON groups given temozolomide after radiotherapy.",
    [line("catnon-adj-haem-tox", "rate-description")]),

  claim("effect", "pcv-codeleted-os", s.grade3("oligodendroglioma"), "pcvAnaplastic", "overall-survival",
    "In codeleted grade 3 oligodendroglioma, adding PCV to radiotherapy was followed by longer survival: median 13.2 against 7.3 years in RTOG 9402 and 14.2 against 9.3 years in EORTC 26951.",
    [line("r9402-codel-os-final", "randomized-subgroup", { subgroup: posthoc.subgroup }), line("r9402-codel-os-median", "randomized-subgroup", { subgroup: posthoc.subgroup }, same),
      line("e26951-codel-os-final", "randomized-subgroup", { subgroup: posthoc.subgroup, imprecise: "The EORTC 26951 interval on its own includes no difference." }),
      line("e26951-codel-os-median", "randomized-subgroup", { subgroup: posthoc.subgroup }, same)]),
  claim("effect", "codel-tmz-alone-pfs", s.grade3("oligodendroglioma"), "codel", "progression-free-survival",
    "In codeleted grade 3 oligodendroglioma, temozolomide alone gave shorter progression-free survival than treatment that included radiotherapy.",
    [line("codel-tmz-pfs-hr", "randomized-comparison")]),
];
