import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { id } from "./cohorts";
import * as s from "./situations";

const arg = (key: string, summary: string) => ({ claim: id(key), summary });

export const decisions: DecisionModelInput[] = [{
  id: "anal-scc-decision", title: "Anal squamous cell carcinoma treatment and prevention after a diagnosis of anal HSIL",
  situation: { cancer: "anal" },
  options: [
    {
      id: id("mitomycin-crt"), label: "Preferred definitive radiotherapy with mitomycin and fluorouracil",
      appliesTo: s.local, intervention: arms.act.intervention,
      argumentsFor: [
        arg("local-choice", "Discuss this combination when both drugs can be given with radiation."),
        arg("act-local", "Adding chemotherapy reduced local treatment failure."),
        arg("act-relapse", "The difference in local and regional control persisted in longer follow-up."),
        arg("act-cancer-death-claim", "ACT I found fewer deaths from anal cancer with combined treatment."),
        arg("rtog-colostomy", "The original US trial report found fewer colostomies than with the cisplatin induction strategy."),
        arg("rtog-dfs", "More people remained free of disease than with cisplatin before and during radiation."),
        arg("rtog-os", "Longer follow-up also favoured mitomycin over the strategy that delayed radiation."),
        arg("act-ii-cr", "Substituting cisplatin during radiation did not improve complete response."),
        arg("act-ii-maintenance", "Extra cisplatin and fluorouracil afterwards did not clearly improve control of the cancer."),
      ],
      argumentsAgainst: [
        arg("act-early", "Early side effects were more common than with radiotherapy alone."),
        arg("act-fatal-5y-claim", "ACT I recorded treatment-related deaths in both groups."),
        arg("act-os-hr-claim", "ACT I did not establish that adding chemotherapy prolonged overall survival."),
        arg("act-ii-blood", "Severe blood side effects were more common than with concurrent cisplatin."),
      ],
    },
    {
      id: id("cisplatin-crt"), label: "Radiotherapy with concurrent cisplatin and fluorouracil",
      appliesTo: s.local, intervention: arms.actII.comparator,
      argumentsFor: [arg("act-ii-blood", "Severe blood side effects were less common in ACT II.")],
      argumentsAgainst: [arg("act-ii-cr", "Changing mitomycin to cisplatin did not improve complete response in ACT II.")],
    },
    {
      id: id("rt-alone"), label: "Radiotherapy alone as the ACT I comparison",
      appliesTo: s.local, intervention: arms.act.comparator,
      argumentsFor: [arg("act-early", "There were fewer early side effects without chemotherapy.")],
      argumentsAgainst: [
        arg("act-local", "Local failure was more frequent."),
        arg("act-relapse", "More people had a local or regional relapse."),
        arg("act-cancer-death-claim", "More participants died from anal cancer with radiotherapy alone."),
        arg("act-os-hr-claim", "The overall survival comparison could not establish that the treatments were equivalent."),
      ],
    },
    {
      id: id("retifanlimab-cp"), label: "First-line retifanlimab with carboplatin and paclitaxel",
      appliesTo: s.combination, intervention: arms.podium.intervention,
      argumentsFor: [arg("first-choice", "Discuss this combination for inoperable local recurrence or metastatic disease."),
        arg("podium-pfs", "Adding retifanlimab delayed progression or death compared with the same chemotherapy alone.")],
      argumentsAgainst: [arg("podium-sae", "Serious adverse events were more frequent with retifanlimab.")],
    },
    {
      id: id("carboplatin-paclitaxel"), label: "First-line carboplatin and paclitaxel without immunotherapy",
      appliesTo: s.first, intervention: arms.interaact.intervention,
      argumentsFor: [
        arg("interaact-sae", "Serious adverse events were less frequent than with cisplatin and fluorouracil."),
        arg("interaact-os", "The secondary survival comparison favoured carboplatin and paclitaxel."),
        arg("interaact-orr", "Response rates were similar with the two chemotherapy pairs."),
        arg("podium-sae", "Serious adverse events were less frequent without added retifanlimab."),
      ],
      argumentsAgainst: [arg("podium-pfs", "In people eligible for the combination trial, adding retifanlimab improved disease control.")],
    },
    {
      id: id("cisplatin-fu"), label: "First-line cisplatin and fluorouracil as the InterAACT comparison",
      appliesTo: s.first, intervention: arms.interaact.comparator,
      argumentsFor: [arg("interaact-orr", "Response rates were similar with the two chemotherapy pairs.")],
      argumentsAgainst: [arg("interaact-sae", "Serious adverse events were more common."),
        arg("interaact-os", "The secondary survival comparison favoured carboplatin and paclitaxel.")],
    },
    {
      id: id("nivolumab"), label: "Discuss nivolumab for refractory metastatic disease without prior PD-1 therapy",
      appliesTo: s.metastatic, intervention: arms.nci.intervention,
      argumentsFor: [arg("nci-orr", "Some participants responded to nivolumab in a study without a comparison group.")],
    },
    {
      id: id("pembrolizumab"), label: "Discuss pembrolizumab after standard treatment fails without prior PD-1 therapy",
      appliesTo: s.refractory, intervention: arms.keynote.intervention,
      argumentsFor: [arg("keynote-orr", "Some participants responded in a separate cohort without a comparison group.")],
      argumentsAgainst: [arg("keynote-sae", "Some participants had serious treatment-related side effects.")],
    },
    {
      id: id("treat-hsil"), label: "Treat precancerous anal HSIL, for example with ablation, and continue surveillance",
      appliesTo: s.precursor, intervention: arms.anchor.intervention,
      argumentsFor: [arg("anchor-incidence", "In people living with HIV aged 35 or older with biopsy-confirmed lesions, fewer developed anal cancer with treatment than with monitoring alone.")],
    },
  ],
}];
