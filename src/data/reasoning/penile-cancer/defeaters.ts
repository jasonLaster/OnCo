import type { Defeater } from "@/lib/reasoning/argument";
import { checkedOn, claims, management } from "./claims";
import { pscc } from "./cohorts";

function open(claim: string, issue: string, statement: string, basis: Defeater["basis"]): Defeater {
  return { id: claim + "-" + issue, target: { claim }, status: "open",
    kind: issue === "no-control" ? "undermining" : "undercutting", statement, basis };
}

// The review and retrospective comparison have comparison groups, but no randomised control.
const measured = claims.filter(c => c.kind !== "practice");
export const defeaters: Defeater[] = [
  ...measured.map(c => {
    const line = c.evidence![0];
    const statement = c.comparator?.length
      ? "There was no randomised control group. Tumour extent and the reasons for choosing each operation could explain the differences."
      : "There was no control group. The study cannot tell how the same people would have done with another treatment.";
    return open(c.id, "no-control", statement, line.result ? { result: line.result } : { quote: line.quote! });
  }),
  ...measured.filter(c => ["objective-response", "pathologic-complete-response", "progression-free-survival"].includes(c.outcome!.endpoint))
    .map(c => open(c.id, "surrogate", "This measure alone cannot show whether treatment helps people live longer.",
      c.evidence![0].result ? { result: c.evidence![0].result! } : { quote: c.evidence![0].quote! })),
  open(pscc("local"), "centre", "The referral centres combined several procedures. Their recurrence rates may differ from those for the operation offered locally.",
    { quote: { label: "Leijte and colleagues, limitations", url: "https://pubmed.ncbi.nlm.nih.gov/18440124/", checkedOn,
      text: "Although the number of analysed patients is substantial, the results do not necessarily reflect those of other centres using different techniques for the management of penile carcinoma." } }),
  open(pscc("tip-os"), "selection", "The study included people well enough for intensive treatment. Its survival estimate may not apply to someone more limited by illness.",
    { quote: { label: "Pagliaro and colleagues, eligibility", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2940402/", checkedOn,
      text: "Patients were also required to have a Zubrod performance status of 0 to 2." } }),
  open(pscc("hercules-os"), "selection", "Participants needed good organ function and had little limitation in daily activities. Other people may have a different outlook.",
    { quote: { label: "HERCULES, eligibility", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12447286/", checkedOn,
      text: "Patients were required to have measurable disease by the Response Evaluation Criteria in Solid Tumors (RECIST), version 1.1; an Eastern Cooperative Oncology Group performance status score of 0 to 1; life expectancy of 12 weeks or longer; and normal organ function." } }),
  open(pscc("tip-response"), "regional-only", "The study excluded distant spread. Its response rate cannot be carried over to distant metastases.",
    { quote: { label: "Pagliaro and colleagues, eligibility", url: "https://pubmed.ncbi.nlm.nih.gov/20625118/", checkedOn,
      text: "Eligible patients had stage N2 or N3 (stage III or stage IV) penile cancer without distant metastases." } }),
  open(pscc("palliative-tip"), "fitness", "Kidney impairment or existing nerve damage can make this combination unsuitable.",
    { quote: { label: "EAU–ASCO, systemic treatment", url: management, checkedOn,
      text: "Both TPF and TIP combine two neurotoxic drugs and are not appropriate for patients with pre-existing neuropathy or low GFR." } }),
  open(pscc("hercules-response"), "denominator", "The response analysis excluded some people who started treatment. Safety used everyone treated.",
    { quote: { label: "HERCULES, analysis groups", url: "https://pubmed.ncbi.nlm.nih.gov/40965911/", checkedOn,
      text: "Overall, 37 patients were enrolled in 11 Brazilian centers and 33 patients were eligible for efficacy analysis." } }),
  open(pscc("pericles-response"), "selection", "The team selected who also received radiation. The pooled result cannot separate its effect.",
    { quote: { label: "PERICLES, treatment selection", url: "https://pubmed.ncbi.nlm.nih.gov/37487169/", checkedOn,
      text: "Twenty patients, who were expected to benefit from RT for locoregional disease control, received additional irradiation." } }),
];
