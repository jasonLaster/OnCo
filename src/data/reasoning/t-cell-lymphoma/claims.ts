import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms, bindings } from "./bindings";
import { id } from "./cohorts";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const exploratory = { analysis: "Exploratory follow-up of the same randomised population." };
const imprecise = { imprecise: "The interval includes no effect. The comparison does not establish equivalence." };

function claim(key: string, statement: string, first = key, second?: string, note?: Line["applicability"]): ClaimInput {
  const binding = bindings.find(b => b.result === id(first));
  if (!binding) throw new Error("Missing T-cell lymphoma result binding for " + first);
  const { population, intervention, comparator, endpoint } = binding;
  const inference = comparator.length ? "randomized-comparison" : "single-arm";
  const evidence: Line[] = [{ result: id(first), direction: "supports", inference, applicability: note }];
  if (second) evidence.push({
    result: id(second), direction: "supports", inference, applicability: note?.analysis ? note : undefined,
    overlapNote: "The absolute estimate and hazard ratio describe the same participants.",
  });
  // The primary report targeted 75% sALCL. Its Results give the observed case mix for both analyses.
  if (key === "echelon-pfs" || key === "echelon-os") {
    statement += " Systemic anaplastic large cell lymphoma accounted for 316 of 452 participants (70%). The overall estimate may differ for other types, including follicular helper T-cell lymphoma.";
    for (const text of ["A total of 452 subjects across 17 countries were recruited and randomised", "most subjects (316 subjects [70%]) had sALCL"]) evidence.push({
      direction: "supports", inference: "rate-description",
      quote: { label: "ECHELON-2, primary report, Results (PMID 30522922)", checkedOn: "2026-12-12",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6436818/",
        text },
    });
  }
  return {
    id: id(key), statement, situation: population, intervention, comparator, outcome: { endpoint }, evidence,
    kind: endpoint === "adverse-event" ? "safety" : comparator.length ? "effect" : "rate",
  };
}

export const claims: ClaimInput[] = [
  claim("echelon-pfs", "In untreated CD30-positive peripheral T-cell lymphoma, median time to progression or death was 48.2 months with brentuximab vedotin plus CHP and 20.8 months with CHOP (hazard ratio 0.71).",
    "echelon-pfs-hr", "echelon-pfs-median"),
  claim("echelon-os", "In the exploratory follow-up, estimated five-year survival was 70.1% with brentuximab vedotin plus CHP and 61.0% with CHOP. The hazard ratio for death was 0.72 (95% confidence interval 0.53 to 0.99).",
    "echelon-os-hr", "echelon-os", exploratory),
  claim("ro-pfs", "Adding romidepsin to CHOP did not clearly delay progression or death. Median times were 12.0 and 10.2 months (hazard ratio 0.81, P = 0.096).",
    "ro-pfs-hr", "ro-pfs-median"),
  claim("ro-platelets", "In Ro-CHOP (Bachy and colleagues) for previously untreated peripheral T-cell lymphoma, grade 3 or 4 thrombocytopenia occurred in 50% with romidepsin plus CHOP versus 10% with CHOP alone."),
  claim("act-efs", "In ACT-2 for older adults with peripheral T-cell lymphoma, 3-year event-free survival was 27% (CI 15% to 39%) with alemtuzumab plus CHOP versus 24% (CI 12% to 35%) with CHOP alone, with no significant difference."),
  claim("act-os", "In ACT-2 for older adults with peripheral T-cell lymphoma, 3-year overall survival was 37% (CI 23% to 50%) with alemtuzumab plus CHOP versus 56% (CI 44% to 69%) with CHOP alone, with no significant difference."),
  claim("act-infection", "In ACT-2 for older adults with peripheral T-cell lymphoma, grade 3 or higher infections occurred in 40% with alemtuzumab plus CHOP versus 21% with CHOP alone (4 versus 1 infection-related deaths)."),
  claim("aatt-os", "In the AATT trial (Tournilhac and colleagues) for younger adults with peripheral T-cell lymphoma, 7-year overall survival was 55% (95% CI 41 to 69) with allogeneic stem cell transplant versus 61% (95% CI 47 to 74) with autologous transplant."),
  {
    id: id("aatt-harm"), kind: "safety", situation: arms.aatt.population, intervention: arms.aatt.intervention,
    comparator: arms.aatt.comparator, outcome: { endpoint: "adverse-event" },
    statement: "Among people who received a transplant, mortality without relapse was 31% with donor cells and 3% with their own cells.",
    evidence: [{ direction: "supports", inference: "observational-comparison", quote: {
      label: "AATT transplant recipients", url: "https://pubmed.ncbi.nlm.nih.gov/39270145/", checkedOn: "2026-12-12",
      text: "Nonrelapse mortality (NRM) was 31% (95% CI, 13 to 49) and 3% (95% CI, 0 to 8) after alloSCT and autoSCT, respectively.",
    } }],
  },
  claim("nlg-os", "Five-year survival was 51% in the single-arm study of induction followed by autologous transplant for responders."),
  claim("lumiere-orr", "Central review found responses in 33% with alisertib and 45% with the investigator's choice."),
  claim("lumiere-pfs", "In LUMIERE for relapsed or refractory peripheral T-cell lymphoma, alisertib did not show superiority over investigator's choice (median progression-free survival 115 versus 104 days; hazard ratio 0.87, 95% CI 0.637 to 1.178).",
    "lumiere-pfs-hr", "lumiere-pfs-median", imprecise),
  claim("oracle-pfs", "Oral azacitidine missed the prespecified primary endpoint despite a median time to progression or death of 5.6 versus 2.8 months (hazard ratio 0.63, 95% confidence interval 0.38 to 1.07).",
    "oracle-pfs-hr", "oracle-pfs-median", imprecise),
  claim("propel-orr", "In PROPEL for relapsed or refractory peripheral T-cell lymphoma, pralatrexate produced an objective response in 29% (32 of 109 evaluable patients, including 12 complete responses, 11%; median duration 10.1 months)."),
  claim("romidepsin-orr", "In the single-arm phase 2 trial by Coiffier and colleagues for relapsed or refractory peripheral T-cell lymphoma, romidepsin produced an objective response in 25% (33 of 130 patients, including 15%, 19 of 130, complete responses)."),
  claim("belief-orr", "In BELIEF for relapsed or refractory peripheral T-cell lymphoma, belinostat produced an objective response in 25.8% (31 of 120 evaluable patients, including 13 complete responses, 10.8%)."),
  claim("alcanza-orr4", "A global response lasting at least four months occurred in 56.3% with brentuximab vedotin and 12.5% with methotrexate or bexarotene."),
  claim("alcanza-neuropathy", "In ALCANZA for previously treated CD30-positive cutaneous T-cell lymphoma, peripheral neuropathy occurred in 67% (44 of 66) with brentuximab vedotin versus 6% (4 of 62) with physician's choice."),
  claim("mavoric-pfs", "In MAVORIC for relapsed or refractory mycosis fungoides or Sézary syndrome, mogamulizumab prolonged investigator-assessed progression-free survival over vorinostat (median 7.7 versus 3.1 months; hazard ratio 0.53, 95% CI 0.41 to 0.69, P < 0.0001).",
    "mavoric-pfs-hr", "mavoric-pfs-median"),
  claim("vorinostat-orr", "Skin disease responded in 29.7% of participants in the single-arm study of vorinostat."),
];
