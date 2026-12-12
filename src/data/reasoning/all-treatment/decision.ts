import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import { all } from "./cohorts";
import * as s from "./situations";

const reason = (id: string, summary: string) => ({ claim: all(id), summary });
const antibodies = [all("no-blina-ino"), all("no-cart-antibody")];
const cellTherapy = [all("no-cart-antibody")];
const phNoDirect = [all("no-dasatinib-ponatinib")];

// E1910 (ClinicalTrials.gov NCT02003222, Detailed Description, CONSOLIDATION THERAPY).
// Across the four cycles, pegaspargase maps to the corpus asparaginase record. Rituximab was optional for CD20+ disease.
const consolidation = ["cytarabine", "etoposide", "methotrexate", "asparaginase", "daunorubicin", "vincristine",
  "dexamethasone", "cyclophosphamide", "mercaptopurine"];
const e1910Backbones = [consolidation, [...consolidation, "rituximab"]];
// PhALLCON (ClinicalTrials.gov NCT03589326, cohorts A and B). Induction, consolidation and maintenance
// are successive phases of the same course, with the same chemotherapy in both arms.
const phallconBackbone = [["vincristine", "dexamethasone", "cytarabine", "methotrexate", "prednisone"]];

// AALL0434 (ClinicalTrials.gov NCT00408005, Group I arms I–IV). From randomisation after induction
// through maintenance, both methotrexate schedules use the same chemotherapy drugs. High-dose MTX adds leucovorin rescue.
const postInduction = ["methotrexate", "cyclophosphamide", "cytarabine", "mercaptopurine", "vincristine", "asparaginase",
  "dexamethasone", "doxorubicin", "thioguanine", "prednisone"];
const aall0434Backbones = [postInduction, [...postInduction, "leucovorin"]];

// TOWER (NCT02013167, control arm) allowed FLAG with or without an anthracycline,
// high-dose cytarabine, methotrexate combinations and clofarabine. The optional partners
// varied by centre. Keep the named examples separate. INO-VATE (NCT01564784) also
// allowed FLAG, high-dose cytarabine or cytarabine with mitoxantrone.
const salvageBackbones = [
  ["fludarabine", "cytarabine"], ["fludarabine", "cytarabine", "idarubicin"],
  ["cytarabine"], ["cytarabine", "mitoxantrone"], ["cytarabine", "asparaginase"], ["cytarabine", "etoposide"],
  ["methotrexate", "asparaginase"], ["methotrexate", "etoposide"], ["clofarabine"],
];
// UKALL14 (NCT01085617, T2): nelarabine followed both induction phases.
// Those continuing to consolidation and maintenance also received etoposide and prednisolone
// (the active metabolite listed on the prednisone record). Pegaspargase maps to asparaginase.
const ukallInduction = ["daunorubicin", "vincristine", "dexamethasone", "asparaginase", "methotrexate",
  "cyclophosphamide", "cytarabine", "mercaptopurine"];
const ukallBackbones = [ukallInduction, [...ukallInduction, "etoposide", "prednisone"]];

export const decisions: DecisionModelInput[] = [{
  id: "all-treatment-decision", title: "Treatment evidence for acute lymphoblastic leukaemia", situation: s.leukaemia,
  options: [
    {
      id: "all-blina-consolidation", label: "Blinatumomab added to consolidation chemotherapy",
      appliesTo: s.e1910, intervention: arms.e1910.intervention,
      coAdministered: e1910Backbones,
      argumentsFor: [
        reason("e1910-os", "Longer survival than with chemotherapy alone, even with no detectable disease."),
        reason("e1910-rfs", "Fewer relapses or deaths."),
      ],
      argumentsAgainst: [reason("e1910-neuro", "More serious effects on the brain or mood.")],
    },
    {
      id: "all-chemo-consolidation", label: "Consolidation chemotherapy without blinatumomab",
      appliesTo: s.e1910, intervention: arms.e1910.comparator,
      coAdministered: e1910Backbones,
      argumentsAgainst: [reason("e1910-os", "Survival was shorter than when blinatumomab was added.")],
    },
    {
      id: "all-ponatinib-chemo", label: "Ponatinib with reduced-intensity chemotherapy",
      appliesTo: s.phFirst, intervention: arms.phallcon.intervention, uncertainties: phNoDirect,
      coAdministered: phallconBackbone,
      argumentsFor: [reason("phallcon-mrdcr", "More remissions with no measurable disease than with imatinib.")],
      argumentsAgainst: [reason("phallcon-os", "The trial did not establish an overall survival advantage over imatinib."),
        reason("phallcon-aoe", "Blocked arteries are a known caution. They were infrequent in a trial without people who had serious heart disease.")],
    },
    {
      id: "all-imatinib-chemo", label: "Imatinib with reduced-intensity chemotherapy",
      appliesTo: s.phFirst, intervention: arms.phallcon.comparator,
      coAdministered: phallconBackbone,
      argumentsAgainst: [reason("phallcon-mrdcr", "Fewer remissions with no measurable disease than with ponatinib.")],
    },
    {
      id: "all-ponatinib-blina", label: "Ponatinib with blinatumomab",
      appliesTo: s.phFirstB, intervention: arms.a2820.intervention, uncertainties: phNoDirect,
      argumentsFor: [
        reason("a2820-efs", "Longer event-free survival than imatinib with chemotherapy."),
        reason("a2820-mrdfree", "More people stayed free of measurable disease."),
      ],
    },
    {
      id: "all-dasatinib-blina", label: "Dasatinib followed by blinatumomab",
      appliesTo: s.phFirstB, intervention: arms.dalba.intervention, uncertainties: phNoDirect,
      argumentsFor: [
        reason("dalba-molresp", "Many people reached a deep response without intensive chemotherapy."),
        reason("dalba-os", "Most people were alive at longer follow-up, in a study with no comparison group."),
        reason("dalba-dfs", "Most people remained free of disease, again with no comparison group."),
      ],
    },
    {
      id: "all-blina-relapse", label: "Blinatumomab for relapsed or refractory disease",
      appliesTo: s.relapsedPhNegative, intervention: arms.tower.intervention, uncertainties: antibodies,
      argumentsFor: [
        reason("tower-os", "Longer survival than with chemotherapy."),
        reason("tower-cr", "More complete remissions."),
      ],
      argumentsAgainst: [reason("tower-crs", "A serious immune reaction can occur.")],
    },
    {
      id: "all-chemo-relapse", label: "Intensive salvage chemotherapy for relapsed or refractory disease",
      appliesTo: s.relapsedPhNegative, intervention: arms.tower.comparator,
      coAdministered: salvageBackbones,
      argumentsAgainst: [
        reason("tower-os", "Survival was shorter than with blinatumomab."),
        reason("inovate-cr", "Fewer complete remissions than with inotuzumab ozogamicin."),
      ],
    },
    {
      id: "all-inotuzumab", label: "Inotuzumab ozogamicin for relapsed or refractory disease",
      appliesTo: s.relapsed, intervention: arms.inovate.intervention, uncertainties: antibodies,
      argumentsFor: [
        reason("inovate-cr", "Far more complete remissions than with chemotherapy."),
        reason("inovate-mrd", "Remissions were more often free of measurable disease."),
        reason("inovate-hsct", "More people reached a stem-cell transplant."),
        reason("inovate-os", "More people were alive at two years."),
      ],
      argumentsAgainst: [
        reason("inovate-vod", "Serious liver injury was more frequent."),
        reason("inovate-vod-hsct", "Liver injury was a particular risk around a transplant and could be fatal."),
      ],
    },
    {
      id: "all-brexu", label: "Brexucabtagene autoleucel CAR T-cell therapy",
      appliesTo: s.relapsed, intervention: arms.zuma3.intervention, uncertainties: cellTherapy,
      argumentsFor: [
        reason("zuma3-cr", "Many treated adults reached remission."),
        reason("zuma3-os", "Treated adults lived for a median of well over a year."),
        reason("zuma3-os-5y", "Some people were alive five years later."),
      ],
      argumentsAgainst: [reason("zuma3-crs", "Serious immune and nervous system reactions were common.")],
    },
    {
      id: "all-tisa", label: "Tisagenlecleucel CAR T-cell therapy",
      appliesTo: s.eliana, intervention: arms.eliana.intervention, uncertainties: cellTherapy,
      argumentsFor: [
        reason("eliana-orr", "Most infused children and young adults reached remission."),
        reason("eliana-os-12m", "Most were alive at a year."),
        reason("eliana-os-5y", "Many were still alive at five years."),
      ],
      argumentsAgainst: [
        reason("eliana-crs", "An immune reaction was very common."),
        reason("eliana-neuro", "Effects on the nervous system were common."),
      ],
    },
    {
      id: "all-nelarabine-young", label: "Nelarabine added to frontline therapy in children and young adults",
      appliesTo: s.tYoung, intervention: arms.aall0434.intervention,
      coAdministered: aall0434Backbones,
      argumentsFor: [
        reason("aall0434-dfs", "More people were free of disease at five years."),
        reason("aall0434-cns", "Fewer relapses in the brain and spinal fluid."),
        reason("aall0434-toxicity", "Side effects were similar with and without it."),
      ],
    },
    {
      id: "all-no-nelarabine-young", label: "Frontline therapy without nelarabine in children and young adults",
      appliesTo: s.tYoung, intervention: arms.aall0434.comparator,
      coAdministered: aall0434Backbones,
      argumentsAgainst: [
        reason("aall0434-dfs", "Disease control was worse than with nelarabine."),
        reason("aall0434-cns", "More relapses involved the central nervous system."),
      ],
    },
    {
      id: "all-nelarabine-adult", label: "One course of nelarabine after induction chemotherapy in adults with T-cell ALL",
      appliesTo: s.tAdult, intervention: arms.ukall14.intervention,
      coAdministered: ukallBackbones,
      argumentsAgainst: [
        reason("ukall14-efs", "No significant gain in event-free survival was shown."),
        reason("ukall14-os", "The trial also found no clear overall survival difference."),
      ],
    },
  ],
}];
