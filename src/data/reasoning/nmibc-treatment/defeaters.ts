import type { Defeater } from "@/lib/reasoning/argument";
import { checkedOn, guideline } from "./claims";
import { nm } from "./cohorts";

function open(id: string, issue: string, statement: string): Defeater {
  const claim = nm(id);
  return { id: claim + "-" + issue, target: { claim }, status: "open", statement,
    kind: issue === "no-control" ? "undermining" : "undercutting", basis: { result: claim } };
}

const limitations = {
  pembro: "There was no control group. Participants could not have bladder removal or had declined it.",
  nado: "There was no control group. The study excluded people with lymphovascular invasion or micropapillary disease.",
  quilt: "There was no control group for this estimate. The published group and the regulatory review used different efficacy populations.",
  bond: "There was no control group. The analysis required a follow-up assessment and allowed another induction course.",
  sequential: "There was no control group. Treatment selection and follow-up in this retrospective series may have affected the estimate.",
};

export const defeaters: Defeater[] = [
  ...Object.entries(limitations).map(([id, text]) => open(id, "no-control", text)),
  ...["pembro", "nado", "quilt", "bond"].map(id => open(id, "surrogate",
    "A complete response can be temporary. Assessment times differ across trials, so these results cannot rank treatments or establish survival compared with surgery.")),
  open("maintenance", "selection", "The main recurrence analysis included only people who were disease-free when randomised after induction."),
  open("maintenance", "surrogate", "Delaying recurrence does not establish an overall survival advantage."),
  open("duration", "subgroup", "The duration comparison concerns high-risk papillary tumours at full dose. It cannot establish the best duration for isolated carcinoma in situ."),
  open("potomac", "schedule", "The primary comparison included maintenance in both groups. It does not show that durvalumab can replace BCG maintenance."),
  open("potomac", "surrogate", "Disease-free survival does not establish an overall survival advantage."),
  open("sequential", "surrogate", "Recurrence-free survival in a single-arm retrospective series does not establish an overall survival advantage."),
  { id: nm("device-surrogate"), target: { claim: "p14-gu-sun-c2-cr-claim" }, status: "open", kind: "undercutting",
    basis: { result: "p14-gu-sun-c2-cr" },
    statement: "A complete response in a single-arm study does not establish an overall survival advantage over bladder removal." },
  open("crest", "endpoint", "An improvement in event-free survival does not establish that people lived longer."),
  ...["gem", "mmc"].map((id): Defeater => ({
    id: nm(id + "-perforation"), target: { claim: nm(id) }, status: "open", kind: "undercutting",
    statement: "An immediate dose should be avoided after extensive resection or if the surgeon suspects a hole in the bladder.",
    basis: { quote: { checkedOn, url: guideline, label: "Canadian Urological Association, single instillation safety",
      text: "SIC should not be administered after extensive resection or when bladder perforation is suspected (LE 3, strong recommendation)." } },
  })),
];
