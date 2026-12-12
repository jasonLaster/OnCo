import type { DecisionModelInput } from "@/lib/reasoning/decision";
import type { Situation } from "@/lib/reasoning/situation";
import { HIGH, INTERMEDIATE, PROSTATE, WATCHFUL_WAITING, cpg } from "./situations";

const radical = (s: Situation): Situation => ({ ...s, radicalTreatment: ["considering", "prefer-avoid"] });
const arg = (claim: string, summary: string) => ({ claim: "prostate-" + claim, summary });
const externalBeam = { kind: "radiotherapy", id: "radiotherapy", qualifier: "external-beam" } as const;
const hormoneTherapy = (qualifier: string) => ({ kind: "strategy" as const, id: "adt", qualifier });
const radiation = arg("schedule", "Discuss the shorter external beam schedule first if suitable.");
const bowel = arg("leakage", "More bowel leakage by year twelve in ProtecT. Radiation there included hormones.");
const low = arg("cpg1", "Consider radical treatment if surveillance is unsuitable or unacceptable.");
const intermediate = arg("cpg2", "Offer a choice of all three strategies if radical treatment is suitable.");
const higher = arg("cpg3", "Offer surgery or radiotherapy first in CPG 3.");
const high = arg("high", "Offer radical treatment when long-term control looks likely.");
const adt = arg("adt", "NICE offers six months of hormone therapy with external beam treatment.");

// Conflicts apply to initial choices only. Progression or preference can prompt later treatment.
const ids = ["surveillance", "surgery", "ebrt", "ebrt-adt", "ebrt-high", "ebrt-extended", "waiting"];
const option = (name: string) => ({
  id: "opt-prostate-" + name,
  conflictsWith: ids.filter(id => id !== name).map(id => "opt-prostate-" + id),
});

export const decisions: DecisionModelInput[] = [{
  id: "prostate-localised-decision",
  title: "Initial management of localised prostate cancer by Cambridge Prognostic Group",
  situation: PROSTATE,
  options: [
    {
      ...option("surveillance"), label: "Active surveillance with curative treatment still possible",
      intervention: [{ kind: "observation", id: "active-surveillance" }],
      appliesTo: [radical(cpg("1", "2")), { ...cpg("3"), radicalTreatment: ["prefer-avoid"] }],
      argumentsFor: [
        arg("cpg1", "Offer first in CPG 1."), intermediate,
        arg("cpg3", "Consider in CPG 3 if immediate radical treatment is declined."),
        arg("protect-deaths", "ProtecT found no clear difference in prostate cancer deaths."),
        arg("switch", "Treatment remains possible if the disease progresses or preferences change."),
      ],
      argumentsAgainst: [
        arg("protect-spread", "More metastases with ProtecT monitoring."),
        arg("protect-progression", "More clinical progression with monitoring."),
        arg("surveillance", "Repeated tests and potential repeat biopsy."),
      ],
    },
    {
      ...option("surgery"), label: "Radical prostatectomy", appliesTo: radical(cpg("1", "2", "3", "4", "5")),
      intervention: [{ kind: "procedure", id: "prostatectomy" }],
      argumentsFor: [low, intermediate, higher, high,
        arg("protect-spread", "Less spread than with monitoring in the pooled trial."),
        arg("spcg4", "Lower prostate cancer mortality against watchful waiting in clinically detected disease."),
        arg("pivot-os", "Possible small survival gain with longer follow-up against observation.")],
      argumentsAgainst: [
        arg("pivot-specific", "No clear difference in deaths attributed to disease or treatment in PIVOT."),
        arg("late-pads", "Leakage requiring pads can persist."), arg("erections", "Largest early decline in erectile function.")],
    },
    {
      ...option("ebrt"), label: "External beam radiotherapy without routine hormone treatment",
      intervention: [externalBeam],
      appliesTo: radical(cpg("1")), argumentsFor: [low, radiation],
      argumentsAgainst: [bowel, arg("counselling", "Discuss urinary, sexual and fertility effects before treatment.")],
    },
    {
      ...option("ebrt-adt"), label: "External beam radiotherapy with six months of androgen deprivation",
      intervention: [externalBeam, hormoneTherapy("six-months")],
      appliesTo: radical(INTERMEDIATE),
      argumentsFor: [intermediate, higher, radiation, adt, arg("short-adt-spread", "Fewer distant metastases in intermediate-risk disease.")],
      argumentsAgainst: [bowel, arg("short-adt-harms", "More severe early side effects with added hormone treatment."),
        arg("short-adt-os", "No clear survival gain in the intermediate-risk trial.")],
      uncertainties: ["prostate-guidance-pending"],
    },
    {
      ...option("ebrt-high"), label: "External beam radiotherapy with the initial six months of androgen deprivation in high-risk disease",
      intervention: [externalBeam, hormoneTherapy("six-months")],
      appliesTo: radical(HIGH),
      argumentsFor: [high, radiation, adt],
      argumentsAgainst: [bowel, arg("long-adt", "Stopping at six months was inferior in locally advanced disease.")],
    },
    {
      ...option("ebrt-extended"), label: "External beam radiotherapy with androgen deprivation extended up to three years",
      intervention: [externalBeam, hormoneTherapy("up-to-three-years")],
      appliesTo: radical(HIGH),
      argumentsFor: [high, radiation, arg("extension", "Discuss extension in CPG 4 and 5."), arg("duration-bridge", "Survival benefit in locally advanced disease informs this discussion.")],
      argumentsAgainst: [bowel, arg("counselling", "Discuss urinary, sexual and fertility effects before treatment.")],
      uncertainties: ["prostate-predict-rt-pending"],
    },
    {
      ...option("waiting"), label: "Watchful waiting without curative intent", appliesTo: WATCHFUL_WAITING,
      intervention: [{ kind: "observation", id: "watchful-waiting" }],
      argumentsFor: [arg("waiting", "When curative treatment is unsuitable or unwanted, follow symptoms and PSA.")],
      argumentsAgainst: [arg("spcg4", "In clinically detected disease, watchful waiting carried higher prostate cancer mortality than surgery in SPCG-4.")],
    },
  ],
}];
