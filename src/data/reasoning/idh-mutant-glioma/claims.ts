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
const surrogate = { surrogate: "A delay in tumour growth or in further treatment is not a measure of how long people live." };
const pooled = { cancer: "The figure pools astrocytoma and oligodendroglioma; it is not a figure for this tumour type alone." };
/** CATNON's survival lines come from its two interim analyses. */
const interim = { immature: "An interim analysis; the trial had not reported its final survival figures in these abstracts." };
const posthoc = {
  analysis: "Exploratory or after the fact, not the trial's primary analysis.",
  subgroup: "A molecular group defined from stored tumour tissue after the trial.",
  "interaction-untested": "The abstract reports results within molecular groups and no test that the effect differs between them.",
};

/** INDIGO pooled both tumour types, so each type's claim cites the same results and says so. */
const indigo = s.SUBTYPES.flatMap(({ key, cancer, name }) => [
  claim("effect", `indigo-pfs-${key}`, s.canWait(cancer), "indigo", "progression-free-survival",
    `In INDIGO, which pooled astrocytoma and oligodendroglioma, vorasidenib delayed tumour growth compared with placebo in grade 2 IDH-mutant glioma, including ${name}: median progression-free survival was 27.7 against 11.1 months at the main analysis.`,
    [line("indigo-pfs-hr", "randomized-comparison", { ...pooled, ...surrogate }), line("indigo-pfs-median", "randomized-comparison", { ...pooled, ...surrogate }, same),
      line("indigo-update-pfs-hr", "randomized-comparison", { ...pooled, ...surrogate }, same)]),
  claim("effect", `indigo-ttni-${key}`, s.canWait(cancer), "indigo", "treatment-received",
    `Vorasidenib delayed the next anticancer treatment compared with placebo in grade 2 IDH-mutant glioma, including ${name}, in a pooled trial.`,
    [line("indigo-ttni-hr", "randomized-comparison", pooled), line("indigo-update-ttni-hr", "randomized-comparison", pooled, same)]),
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
    [line("e22033-pfs-noncodel-hr", "randomized-subgroup", { ...posthoc, ...surrogate })]),
  claim("effect", "e22033-pfs-oligodendroglioma", s.grade2Now("oligodendroglioma"), "e22033", "progression-free-survival",
    "The EORTC low-grade glioma trial found no significant difference in progression-free survival between temozolomide alone and radiotherapy alone, overall or in the codeleted group. That does not show the two are equivalent.",
    [line("e22033-pfs-hr", "randomized-comparison", { ...pooled, ...surrogate, imprecise: "The interval includes no difference, which is what the claim says." })]),

  claim("effect", "catnon-adjuvant-os", s.grade3("idh-mutant-astrocytoma"), "catnonAdjuvant", "overall-survival",
    "In grade 3 glioma without the chromosome codeletion, temozolomide after radiotherapy lengthened overall survival: median 82.3 against 46.9 months (hazard ratio 0.64). CATNON reports that the benefit depended on IDH mutation.",
    [line("catnon-adj-os-hr", "randomized-comparison", interim), line("catnon-adj-os-median", "randomized-comparison", {}, same),
      line("catnon-interim-adj-hr", "randomized-comparison", interim, same),
      line("catnon-interim-adj-5y", "randomized-comparison", {}, same)]),
  claim("effect", "catnon-concurrent-os", s.grade3("idh-mutant-astrocytoma"), "catnonConcurrent", "overall-survival",
    "In grade 3 glioma without the chromosome codeletion, adding temozolomide during radiotherapy did not lengthen overall survival (hazard ratio 0.97), and the trial declared it futile.",
    [line("catnon-concurrent-os-hr", "randomized-comparison", {
      ...interim, imprecise: "The interval includes no difference, which is what the claim says.",
    })]),
  claim("safety", "catnon-adjuvant-toxicity", s.grade3("idh-mutant-astrocytoma"), "catnonAdjuvant", "adverse-event",
    "Grade 3 or 4 blood-count side effects occurred in 55 of 368 people (15%) in the two CATNON groups given temozolomide after radiotherapy.",
    [line("catnon-adj-haem-tox", "rate-description")]),

  claim("effect", "pcv-codeleted-os", s.grade3("oligodendroglioma"), "pcvAnaplastic", "overall-survival",
    "In codeleted grade 3 oligodendroglioma, adding PCV to radiotherapy was followed by longer survival: median 13.2 against 7.3 years in RTOG 9402 and 14.2 against 9.3 years in EORTC 26951.",
    [line("r9402-codel-os-final", "randomized-subgroup", posthoc), line("r9402-codel-os-median", "randomized-subgroup", posthoc, same),
      line("e26951-codel-os-final", "randomized-subgroup", { ...posthoc, imprecise: "The EORTC 26951 interval on its own includes no difference." }),
      line("e26951-codel-os-median", "randomized-subgroup", posthoc, same)]),
  claim("effect", "codel-tmz-alone-pfs", s.grade3("oligodendroglioma"), "codel", "progression-free-survival",
    "In codeleted grade 3 oligodendroglioma, temozolomide alone gave shorter progression-free survival than treatment that included radiotherapy.",
    [line("codel-tmz-pfs-hr", "randomized-comparison", surrogate)]),
];
