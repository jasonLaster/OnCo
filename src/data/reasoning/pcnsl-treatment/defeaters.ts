import type { Defeater } from "@/lib/reasoning/argument";

function limit(key: string, reason: string, statement: string, source = key): Defeater {
  const claim = "pcnsl-" + key;
  return {
    id: claim + "-" + reason, target: { claim }, kind: "undercutting", status: "open",
    basis: { result: "pcnsl-" + source }, statement,
  };
}

export const defeaters: Defeater[] = [
  limit("cytarabine-cr", "surrogate", "More complete remissions after induction do not establish an overall survival benefit."),
  limit("hovon-efs", "surrogate", "The study did not establish an event-free or overall survival benefit from adding rituximab to MBVP. It did not test removing rituximab from MATRix."),
  limit("ielsg32-pfs", "surrogate", "The absence of a significant progression difference proves neither equivalence nor an overall survival advantage."),
  limit("g-final-os", "noninferiority", "The trial failed to establish non-inferiority. The survival estimates remain compatible with benefit or harm from omitting radiation."),
  limit("precis-pfs", "surrogate", "The trial tested each arm against a target. Longer follow-up did not establish an overall survival difference.", "precis-os"),
  limit("alliance-pfs", "surrogate", "More people assigned to consolidation without transplant progressed or died before consolidation. The comparison cannot isolate its effect or show an overall survival benefit.", "alliance-landmark"),
  limit("alliance-landmark", "surrogate", "Restricting analysis to those who completed consolidation loses the protection of randomisation and cannot establish equivalent overall survival."),
  limit("rtog-pfs", "surrogate", "Improved disease control with low-dose radiation did not establish an overall survival benefit.", "rtog-os"),
  limit("anocef-pfs", "surrogate", "This non-comparative trial in older adults did not establish equivalence or an overall survival advantage. Enrolment did not require transplant ineligibility."),
  limit("marta-pfs", "no-control", "This single-arm study missed its primary efficacy threshold. It cannot show an overall survival advantage or determine the effect of transplant alone."),
  limit("marta-deaths", "no-control", "Without a control group these deaths cannot establish how much risk intensive therapy adds."),
  limit("iloc-cr", "no-control", "The single-arm study pooled primary CNS and vitreoretinal lymphoma. It cannot establish comparative efficacy or an overall survival advantage."),
  limit("iloc-infection", "no-control", "Without a control group the study cannot estimate excess infection risk from ibrutinib.", "iloc-cr"),
];
