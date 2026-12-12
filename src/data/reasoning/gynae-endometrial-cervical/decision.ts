import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import { arms } from "./evidence";
import { a18, deficient, firstYear, interlace, later, positive, proficient, ruby } from "./situations";

const reason = (id: string, summary: string) => ({ claim: "gyn-" + id, summary });
const chemo = "carboplatin and paclitaxel";
const firstLine = ["ruby", "gy018", "duo", "ola"] as const;

// Arguments attached to an option appear together. Separate the repair cohorts
// so a proficient tumour never inherits a deficient tumour's effect estimate.
function optionsForRepair(d: boolean): DecisionOptionInput[] {
  const select = d ? deficient : proficient;
  const band = d ? "d" : "p";
  const suffix = d ? "dMMR" : "pMMR";
  const id = (arm: typeof firstLine[number]) => "gyn-" + arm + "-" + band;
  return firstLine.map(arm => {
    const common = {
      id: id(arm), appliesTo: select(arm === "ruby" ? ruby : firstYear), intervention: arms[arm].intervention,
      conflictsWith: firstLine.filter(other => other !== arm).map(id), uncertainties: ["gyn-no-head-to-head"],
    };
    if (arm === "ruby") return {
      ...common, label: `Dostarlimab with ${chemo}, then dostarlimab (${suffix})`,
      argumentsFor: [
        reason("ruby-os", "Longer survival in the full trial."),
        ...(d ? [
          reason("ruby-d-pfs", "Longer time without progression with deficient repair."),
          reason("ruby-d-os", "Survival also favoured dostarlimab in this subgroup."),
        ] : [reason("ruby-pfs", "Progression-free survival improved overall. The full trial included both repair groups.")]),
      ],
      argumentsAgainst: d
        ? [reason("ruby-pfs", "Across RUBY, the delay in progression came with more severe and serious adverse events.")]
        : [reason("ruby-p-os", "The survival advantage in proficient repair disease remains uncertain."),
          reason("ruby-d-os", "The survival signal in deficient repair disease cannot establish benefit in proficient repair disease.")],
    };
    if (arm === "gy018") return {
      ...common, label: `Pembrolizumab with ${chemo}, then pembrolizumab (${suffix})`,
      argumentsFor: [reason("gy018-" + band + "-pfs", "Longer progression-free survival in this repair cohort.")],
    };
    const strategy = arm === "ola" ? "duo-ola" : "duo";
    return {
      ...common, label: `Durvalumab with ${chemo}, then durvalumab${arm === "ola" ? " and olaparib" : ""} (${suffix})`,
      argumentsFor: [reason(strategy + "-pfs", "Longer progression-free survival versus control overall."),
        reason(strategy + "-" + band + "-pfs", "The exploratory comparison against control also favoured this regimen in this repair subgroup.")],
    };
  });
}

export const decisions: DecisionModelInput[] = [
  {
    id: "gyn-endometrial-decision", situation: { cancer: "endometrial" },
    title: "Selected trial comparisons for advanced or recurrent endometrial cancer by treatment history and mismatch repair",
    options: [
      ...optionsForRepair(true), ...optionsForRepair(false),
      {
        id: "gyn-lenvatinib-pembrolizumab", label: "Lenvatinib with pembrolizumab after platinum in proficient repair disease",
        appliesTo: proficient(later), intervention: arms.k775.intervention,
        argumentsFor: [reason("k775-p-os", "Longer overall survival."), reason("k775-os", "The full trial including both repair groups also showed longer survival."), reason("k775-p-pfs", "Longer time without progression.")],
        argumentsAgainst: [reason("k775-safety", "Severe adverse events were more frequent in the full trial.")],
      },
    ],
  },
  {
    id: "gyn-cervical-decision", situation: { cancer: "cervical" },
    title: "Cervical cancer trials of definitive chemoradiotherapy and of first-line treatment when cure is no longer possible",
    options: [
      {
        id: "gyn-cervical-pembrolizumab", label: "Pembrolizumab with paclitaxel and platinum, with or without bevacizumab, for PD-L1 positive disease",
        appliesTo: positive, intervention: arms.k826.intervention,
        argumentsFor: [reason("k826-positive-os", "Longer survival with a positive test."), reason("k826-os", "Survival also improved in the full trial."), reason("k826-positive-pfs", "Longer time without progression."),
          reason("k826-with-bev-os", "Exploratory evidence with bevacizumab."), reason("k826-without-bev-os", "Exploratory evidence without bevacizumab.")],
        argumentsAgainst: [reason("k826-safety", "More severe adverse events in the full trial.")],
      },
      {
        id: "gyn-a18", label: "Pembrolizumab during and after cisplatin chemoradiotherapy for newly diagnosed high-risk disease",
        appliesTo: a18, intervention: arms.a18.intervention, conflictsWith: ["gyn-interlace"],
        argumentsFor: [reason("a18-pfs", "Longer time without progression."), reason("a18-os", "Longer survival at the second interim analysis.")],
        argumentsAgainst: [reason("a18-safety", "More severe adverse events.")],
      },
      {
        id: "gyn-interlace", label: "Weekly induction carboplatin and paclitaxel followed by cisplatin chemoradiotherapy",
        appliesTo: interlace, intervention: arms.interlace.intervention, conflictsWith: ["gyn-a18"],
        argumentsFor: [reason("interlace-pfs", "Longer time without progression."), reason("interlace-os", "Longer survival versus chemoradiotherapy alone.")],
        argumentsAgainst: [reason("interlace-safety", "More severe adverse events.")],
      },
    ],
  },
];
