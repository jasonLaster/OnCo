import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

const card = (card: string, ...claims: string[]) => ({
  tool: "prostate-localised", card, claims: claims.map(id => "prostate-" + id),
});

export const prostateLocalised = {
  bindings, claims, cohorts, decisions, defeaters, inputs,
  consumers: [
    card("risk-unknown", "risk"),
    card("cpg1-active-surveillance", "cpg1", "switch"),
    card("cpg2-three-way-choice", "cpg2", "box"),
    card("cpg3-radical-first", "cpg2", "cpg3", "switch"),
    card("cpg4-5-no-surveillance", "high", "box"),
    card("not-suitable-watchful-waiting", "waiting", "spcg4", "pivot-specific", "pivot-os"),
    card("protect-survival", "box-survival", "box-progression", "protect-deaths", "protect-spread", "protect-progression"),
    card("protect-urinary", "box-urinary", "pads", "late-pads"),
    card("protect-sexual", "box-sexual", "erections", "counselling"),
    card("protect-bowel", "box-bowel", "leakage", "counselling"),
    card("radiotherapy-schedule", "schedule", "chhip", "boost"),
    card("adt-with-radiotherapy", "adt", "extension", "short-adt-os", "short-adt-harms", "guidance-bridge", "duration-bridge"),
    card("surveillance-protocol", "surveillance", "switch"),
    card("docetaxel-high-risk", "docetaxel", "docetaxel-box", "docetaxel-harms"),
    card("warned-before-treatment", "counselling"),
    card("hifu-cryotherapy", "focal"),
    card("continence-services", "continence"),
    card("sexual-services", "sexual"),
    card("progression-and-follow-up", "follow-up", "relapse"),
    card("decision-aid-and-nomograms", "aid"),
  ],
};
