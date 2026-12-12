import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { comparisons as arms } from "./bindings";
import * as s from "./situations";

const reason = (id: string, summary: string) => ({ claim: "mcrc-" + id, summary });
const ioGap = reason("io-choice", "The trials cannot tell us which checkpoint approach works better.");
const side = reason("side-interaction", "The pooled trials also found that the survival effect varied by tumour side.");
const pembro = "mcrc-pembrolizumab", dual = "mcrc-nivo-ipi";
const pan = "mcrc-panitumumab", bev = "mcrc-bevacizumab", triplet = "mcrc-triplet";

export const decisions: DecisionModelInput[] = [{
  id: "metastatic-colorectal-decision", situation: s.crc,
  title: "First and later treatment of metastatic colorectal cancer by tumour markers, primary location and prior therapy",
  options: [
    {
      id: pembro, label: "First-line pembrolizumab", appliesTo: s.io, intervention: arms.kn.intervention,
      conflictsWith: [dual], uncertainties: ["mcrc-no-direct-io"],
      argumentsFor: [reason("kn-pfs", "More time alive without progression than with chemotherapy."),
        reason("kn-safety", "Fewer severe treatment-related events.")],
      argumentsAgainst: [reason("kn-os", "The planned survival test missed its threshold."),
        reason("kn-switch", "Many people assigned chemotherapy later had immunotherapy."),
        reason("kn-stop", "Treatment-related events led some people to stop."), ioGap],
    },
    {
      id: dual, label: "First-line nivolumab with ipilimumab", appliesTo: s.io, intervention: arms.cm.intervention,
      conflictsWith: [pembro], uncertainties: ["mcrc-no-direct-io"],
      argumentsFor: [reason("cm-first-pfs", "Longer progression-free survival than with chemotherapy."),
        reason("cm-first-safety", "Fewer severe treatment-related events than with chemotherapy."),
        reason("cm-all-pfs", "The comparison with nivolumab alone also favoured dual therapy across treatment lines.")],
      argumentsAgainst: [reason("cm-all-safety", "More severe treatment-related events than with nivolumab alone across treatment lines."), ioGap],
    },
    {
      id: "mcrc-nivo-ipi-later", label: "Nivolumab with ipilimumab after chemotherapy if new to checkpoint therapy",
      appliesTo: { ...s.allLines, ...s.later }, intervention: arms.mono.intervention,
      argumentsFor: [reason("cm-all-pfs", "Across lines, dual treatment delayed progression compared with nivolumab alone in people new to immunotherapy.")],
      argumentsAgainst: [reason("cm-all-safety", "Severe treatment-related events were more common. This comparison cannot establish benefit after prior immunotherapy.")],
    },
    {
      id: "mcrc-doublet-bev", label: "First-line FOLFOX or FOLFIRI with bevacizumab for RAS-mutant disease",
      appliesTo: { ...s.wild, rasStatus: ["other-mutant", "kras-g12c"] },
      intervention: [{ kind: "strategy", id: "folfox-or-folfiri" }, "bevacizumab"], conflictsWith: [triplet],
      // The option offers either doublet. TRIBE2 (NCT02339116, control arm) spells out each regimen.
      coAdministered: [["fluorouracil", "leucovorin", "oxaliplatin"], ["fluorouracil", "leucovorin", "irinotecan"]],
      argumentsFor: [reason("first-doublet", "ASCO recommends offering doublet chemotherapy for initially unresectable disease."),
        reason("us-label-bevacizumab", "Bevacizumab can accompany fluorouracil-based chemotherapy.")],
      argumentsAgainst: [reason("bev-bleeding", "Bevacizumab can cause serious bleeding.")],
    },
    {
      id: "mcrc-post-raf-chemo", label: "Second-line chemotherapy with bevacizumab after targeted therapy",
      appliesTo: { ...s.later, priorCrcLines: ["one"], brafStatus: ["v600e"], priorRafMekEgfr: ["given"] },
      intervention: [{ kind: "strategy", id: "fluorouracil-based-chemotherapy" }, "bevacizumab"],
      // Avastin label section 14.1 (E3200 and ML18147): cytotoxics in IV fluorouracil doublets.
      // The backbone depends on prior therapy. Neither study tested this post-RAF sequence specifically.
      coAdministered: [["fluorouracil", "oxaliplatin"], ["fluorouracil", "irinotecan"]],
      argumentsFor: [reason("us-label-bevacizumab", "The label covers second-line treatment. The team checks which chemotherapy was already used and whether another targeted treatment is suitable.")],
      argumentsAgainst: [reason("bev-bleeding", "Serious bleeding can occur. The label does not measure benefit specifically after encorafenib.")],
    },
    {
      id: pan, label: "Panitumumab with modified FOLFOX for a left-sided primary", appliesTo: { ...s.wild, primarySide: ["left"] },
      intervention: arms.left.intervention, conflictsWith: [triplet],
      argumentsFor: [reason("left-os", "Longer survival than with bevacizumab on the same chemotherapy."), side],
      argumentsAgainst: [reason("left-pfs", "No clear difference in progression-free survival."),
        reason("paradigm-safety", "Severe adverse events were more frequent across the whole trial.")],
    },
    {
      id: bev, label: "Bevacizumab with modified FOLFOX for a right-sided primary", appliesTo: { ...s.wild, primarySide: ["right"] },
      intervention: arms.right.comparator, conflictsWith: [triplet],
      argumentsFor: [reason("right-pfs", "The exploratory comparison favoured bevacizumab over panitumumab for progression-free survival."), side],
      argumentsAgainst: [reason("right-os", "The survival difference remains uncertain.")],
    },
    {
      id: triplet, label: "FOLFOXIRI with bevacizumab and planned reintroduction",
      appliesTo: { ...s.tribe, mismatchRepair: ["proficient"], brafStatus: ["wild-type"], rasStatus: ["wild-type", "other-mutant", "kras-g12c"] },
      intervention: arms.tribe.intervention, conflictsWith: [pan, bev, "mcrc-doublet-bev"],
      argumentsFor: [reason("tribe-pfs", "Longer time to progression on subsequent therapy or death than with sequential doublets.")],
      argumentsAgainst: [reason("tribe-safety", "More severe diarrhoea during initial treatment.")],
    },
    {
      id: "mcrc-breakwater", label: "First-line encorafenib and cetuximab with modified FOLFOX",
      appliesTo: s.breakwaterEligible, intervention: arms.breakwater.intervention,
      argumentsFor: [reason("breakwater-pfs", "Longer progression-free survival than with standard care."), reason("breakwater-os", "Longer survival at interim analysis.")],
      argumentsAgainst: [reason("breakwater-safety", "More severe adverse events.")],
    },
    {
      id: "mcrc-raise", label: "Second-line ramucirumab with FOLFIRI", appliesTo: s.raise, intervention: arms.raise.intervention,
      argumentsFor: [reason("raise-os", "Longer survival after progression on bevacizumab, oxaliplatin and a fluoropyrimidine.")],
      argumentsAgainst: [reason("raise-safety", "Severe neutropenia was more frequent with ramucirumab.")],
    },
    {
      id: "mcrc-beacon", label: "Encorafenib and cetuximab after progression", appliesTo: s.beacon, intervention: arms.beacon.intervention,
      argumentsFor: [reason("beacon-os", "Longer survival than with irinotecan-based chemotherapy plus cetuximab."), reason("beacon-pfs", "Longer time alive without progression.")],
      argumentsAgainst: [reason("beacon-safety", "Severe adverse events remained common.")],
    },
    {
      id: "mcrc-sotorasib", label: "Higher-dose sotorasib with panitumumab", appliesTo: s.code, intervention: arms.code.intervention,
      argumentsFor: [reason("code-pfs", "Longer progression-free survival than with trifluridine-tipiracil or regorafenib.")],
      argumentsAgainst: [reason("code-os", "The survival result remains uncertain."), reason("code-safety", "Severe treatment-related events occurred with both approaches.")],
    },
    {
      id: "mcrc-tucatinib", label: "Tucatinib with trastuzumab after chemotherapy", appliesTo: s.mount, intervention: arms.mount.intervention,
      uncertainties: ["mcrc-no-first-line-her2-result"],
      argumentsFor: [reason("mount-orr", "Some tumours shrank in the pooled combination cohorts.")],
      argumentsAgainst: [reason("mount-os", "The single-arm analysis cannot prove a survival gain."), reason("mount-safety", "Severe hypertension occurred."),
        reason("mount-stop", "Some people stopped tucatinib because of adverse events.")],
    },
    {
      id: "mcrc-sunlight", label: "Trifluridine-tipiracil with bevacizumab", appliesTo: s.sunlight, intervention: arms.sunlight.intervention,
      argumentsFor: [reason("sunlight-os", "Longer survival than with trifluridine-tipiracil alone."), reason("sunlight-pfs", "Longer time alive without progression.")],
      argumentsAgainst: [reason("sunlight-neutropenia", "Severe falls in infection-fighting white blood cells occurred in 43.1% with the combination and 32.1% with trifluridine-tipiracil alone.")],
    },
    {
      id: "mcrc-fruquintinib", label: "Fruquintinib after trifluridine-tipiracil or regorafenib", appliesTo: s.fresco, intervention: arms.fresco.intervention,
      argumentsFor: [reason("fresco-os", "Longer survival than with placebo alongside supportive care.")],
      argumentsAgainst: [reason("fresco-safety", "Severe events were more common than with placebo.")],
    },
  ],
}];
