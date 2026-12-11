import type { DecisionModelInput } from "@/lib/reasoning/decision";
import type { Situation } from "@/lib/reasoning/situation";
import { DISCHARGE, GB, GONE, GROWTH, LARGE, REACHED, RISK, SYMPTOMS, WATCH_MID, WATCH_SMALL } from "./situations";

// Discussion options, not a recommendation engine. A vanished lesion has no current size.
// A growth review comes before a fresh decision to monitor or discharge.
const surgery = (s: Situation): Situation => ({
  ...s, polypSurgery: ["fit-and-accepts"],
  polypGrowth: s.polypGrowth ?? ["first", "stable-before-two-years", "stable-at-two-years", "grew-2mm-in-two-years", "reached-10"],
});
const routine = (s: Situation): Situation => ({
  ...s, polypSymptoms: ["absent-or-explained"], polypGrowth: ["first", "stable-before-two-years"],
});
const surveillance = [WATCH_MID, WATCH_SMALL];
const arg = (claim: string, summary: string) => ({ claim: `gbpolyp-${claim}`, summary });

export const decisions: DecisionModelInput[] = [{
  id: "gallbladder-polyp-decision", title: "Gallbladder polyp management under the joint European guideline", situation: GB,
  options: [
    {
      id: "ultrasound", label: "Check the ultrasound finding and largest measurement", appliesTo: GB,
      argumentsFor: [arg("ultrasound", "The panel uses abdominal ultrasound first."), arg("largest", "Confirm that the finding fits the polyp pathway.")],
      argumentsAgainst: [arg("scope", "Check the guideline version and local policy before using its thresholds.")],
    },
    {
      id: "cholecystectomy", label: "Discuss gallbladder removal for size, risk or unexplained symptoms",
      appliesTo: [surgery(LARGE), surgery(RISK), surgery({ ...SYMPTOMS, polypSizeBand: ["le5", "6to9", "ge10"] })],
      argumentsFor: [arg("operate", "Size alone can meet the threshold."), arg("operate-risk", "A risk factor lowers the size threshold."),
        arg("symptoms", "Unexplained biliary symptoms are a separate reason to discuss surgery.")],
      argumentsAgainst: [arg("pathology", "Size discriminates imperfectly."), arg("pain", "Symptoms can persist after surgery.")],
      uncertainties: ["gbpolyp-no-trial"], conflictsWith: ["surveillance", "discharge"],
    },
    {
      id: "reached", label: "Reassess surgery on newly reaching the size threshold", appliesTo: surgery(REACHED),
      argumentsFor: [arg("reached", "The panel advises surgery at this point.")],
      argumentsAgainst: [arg("after-growth", "The cohort observed no subsequent cancers in this selected group.")],
      conflictsWith: ["surveillance", "discharge"],
    },
    {
      id: "review-growth", label: "Review current size and risk factors after growth", appliesTo: GROWTH,
      argumentsFor: [arg("review", "A team discussion can help choose between monitoring and surgery."), arg("growth", "Growth was common with time.")],
    },
    {
      id: "surveillance", label: "Plan ultrasound surveillance if surgery remains possible",
      appliesTo: surveillance.map((s): Situation => ({ ...routine(s), polypSurgery: ["fit-and-accepts", "fit-undecided"] })),
      argumentsFor: [arg("watch-mid", "Intermediate size without risk factors qualifies."), arg("watch-small", "A small polyp with a risk factor also qualifies."), arg("fit", "Monitoring assumes potential surgical fitness.")],
      argumentsAgainst: [arg("yield", "The estimated imaging burden was large in a broader population."), arg("bridge", "A direct estimate of benefit is missing.")],
      uncertainties: ["gbpolyp-no-trial"], conflictsWith: ["cholecystectomy", "reached", "discharge"],
    },
    {
      id: "discharge", label: "Omit routine surveillance or end it after stability or disappearance",
      appliesTo: [{ ...routine(DISCHARGE), polypGrowth: ["first", "stable-before-two-years", "stable-at-two-years"] }, GONE, ...surveillance.map((s): Situation => ({
        ...s, polypGrowth: ["stable-at-two-years"], polypSymptoms: ["absent-or-explained"],
      }))],
      argumentsFor: [arg("discharge", "Small polyps without risk factors need no scheduled scans."), arg("gone", "Monitoring can end after disappearance."),
        arg("watch-mid", "End intermediate-size surveillance after the full stable interval."), arg("watch-small", "The same stopping rule applies to small monitored polyps.")],
      conflictsWith: ["cholecystectomy", "reached", "surveillance"],
    },
  ],
}];
