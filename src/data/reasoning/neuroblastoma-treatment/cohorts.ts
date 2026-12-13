import type { Cohort } from "@/lib/reasoning/argument";

export const nbl = (id: string) => "nbl-" + id;

export const cohorts: Cohort[] = [
  { id: nbl("infants"), trial: "anbl00p2", n: 87, description: "Eligible infants in the published observation study" },
  { id: nbl("observed"), trial: "anbl00p2", n: 83, containedIn: nbl("infants"), description: "Families who chose initial observation" },
  { id: nbl("p9641"), trial: "p9641", n: 915, description: "All eligible children in the P9641 report" },
  { id: nbl("anbl0531"), trial: "anbl0531", n: 404, description: "Evaluable children in the intermediate-risk study" },
  { id: nbl("eligible"), trial: "anbl0532", n: 652, description: "Eligible participants in the transplant study" },
  { id: nbl("randomised"), trial: "anbl0532", n: 355, containedIn: nbl("eligible"), description: "Participants randomised before consolidation" },
  { id: nbl("anbl0032"), trial: "anbl0032", n: 226, description: "Eligible participants randomised after transplant in ANBL0032" },
  { id: nbl("antibody-safety"), trial: "anbl0032", n: 137, overlapsWith: [nbl("anbl0032")],
    description: "Immunotherapy safety group in Table 2, including children assigned without randomisation" },
  { id: nbl("matched"), trial: "nmtrc003", n: 360,
    description: "FDA comparison of 90 eflornithine recipients and 270 matched external controls from ANBL0032" },
  { id: nbl("expanded"), trial: "anbl1221", n: 53, overlapsWith: ["p40-anbl-din"],
    description: "The original 17 children assigned to dinutuximab and 36 more in the expansion" },
  { id: nbl("relapse-safety"), trial: "anbl1221", n: 51, containedIn: nbl("expanded"),
    description: "Children who received protocol treatment and contributed toxicity data" },
];
