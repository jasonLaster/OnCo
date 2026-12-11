import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

const card = (card: string, ...claims: string[]) => ({ tool: "pancreatic-first-treatment", card, claims });

export const pancreaticFirst = {
  bindings, claims, cohorts, decisions, defeaters, inputs,
  consumers: [
    card("surgery-first", "panc-nice-surgery", "panc-norpact", "panc-preopanc", "panc-preopanc-harm", "panc-await-sequence", "panc-adjuvant-time", "panc-adjuvant-os"),
    card("resectable-jaundice-no-drain", "panc-no-drain"),
    card("resectable-jaundice-stent", "panc-drain-wait", "panc-drain-time"),
    card("borderline-chemo-first", "panc-nice-borderline", "panc-espac5", "panc-borderline-modified", "panc-surgery-interval", "panc-preopanc", "panc-preopanc-harm", "panc-adjuvant-os"),
    card("jaundice-before-chemo-stent", "panc-drain-preop", "panc-drain-time"),
    card("not-fit-for-surgery", "panc-fitness"),
    card("after-surgery-chemo", "panc-nice-adjuvant", "panc-nice-adjuvant-single", "panc-adjuvant-time", "panc-adjuvant-os", "panc-adjuvant-dfs", "panc-adjuvant-harm", "panc-gemcap-os", "panc-gemcap-harm"),
    card("bypass-if-unresectable-at-surgery", "panc-bypass"),
    card("locally-advanced-chemo", "panc-nice-local", "panc-local-radiation", "panc-fields", "panc-fields-skin", "panc-fields-access"),
    card("la-not-fit", "panc-nice-local-single", "panc-palliative"),
    card("metastatic-fit", "panc-nice-met", "panc-folfirinox-os", "panc-folfirinox-fever", "panc-nalirifox-os", "panc-nalirifox-harm", "panc-nalirifox-access", "panc-no-triplet-comparison", "panc-mpact-os", "panc-triplet-choice", "panc-maintenance", "panc-maintenance-pfs", "panc-maintenance-harm", "panc-nrg-sequence", "panc-await-ras"),
    card("metastatic-less-fit", "panc-nice-less-fit", "panc-mpact-os", "panc-mpact-less-fit", "panc-neuropathy"),
    card("metastatic-not-fit", "panc-nice-single", "panc-palliative"),
    card("unresectable-jaundice-stent", "panc-drain-advanced", "panc-drain-time"),
    card("second-line", "panc-second-line", "panc-await-ras"),
    card("supportive-throughout", "panc-support"),
    card("team", "panc-team", "panc-contact"),
  ],
};
