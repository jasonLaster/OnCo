import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import { arms, bindings } from "./bindings";

type Line = NonNullable<ClaimInput["evidence"]>[number];
function claim(key: string, statement: string, descriptive = false): ClaimInput {
  const id = "pcnsl-" + key;
  const binding = bindings.find(b => b.result === id);
  if (!binding) throw new Error("Missing primary CNS lymphoma binding for " + key);
  const { population, intervention, comparator, endpoint } = binding;
  const single = !comparator.length;
  const safety = endpoint === "adverse-event";
  const inference = single ? "single-arm" : safety || descriptive ? "rate-description" : "randomized-comparison";
  const evidence: Line[] = [{ result: id, direction: "supports", inference }];
  if (key === "g-final-os") evidence.push({
    result: "pcnsl-g-os", direction: "supports", inference: "randomized-comparison",
    overlapNote: "The earlier per-protocol report describes the same trial before longer follow-up changed the analysis count.",
  });
  return {
    id, statement, situation: population, intervention, comparator, outcome: { endpoint }, evidence,
    kind: safety ? "safety" : single || descriptive ? "rate" : "effect",
  };
}

// Keep qualitative findings separate from the numeric rows. In particular, the IELSG43 abstract gives no survival ratio.
function finding(key: string, arm: keyof typeof arms, endpoint: Endpoint, statement: string, pmid: string, text: string): ClaimInput {
  const { population, intervention, comparator } = arms[arm];
  const safety = endpoint === "adverse-event";
  return {
    id: "pcnsl-" + key, statement, situation: population, intervention, comparator, outcome: { endpoint },
    kind: safety ? "safety" : "effect",
    evidence: [{ direction: "supports", inference: !comparator.length ? "single-arm" : safety ? "rate-description" : "randomized-comparison",
      quote: { label: "Primary CNS lymphoma trial report", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, checkedOn: "2026-12-12", text } }],
  };
}

export const claims: ClaimInput[] = [
  claim("cytarabine-cr", "Complete remission after induction occurred in 46% with cytarabine and methotrexate and 18% with methotrexate alone."),
  claim("cytarabine-toxicity", "Severe blood cell toxicity occurred in 92% with both medicines and 15% with methotrexate alone."),
  claim("matrix-doublet", "Complete remission occurred in 49% with MATRix and 23% with methotrexate and cytarabine."),
  claim("matrix-triplet", "Complete remission occurred in 49% with MATRix and 30% with the same drugs without thiotepa."),
  claim("matrix-doublet-os", "Seven-year survival was 56% with MATRix and 21% with methotrexate and cytarabine."),
  claim("matrix-triplet-os", "Seven-year survival was 56% with MATRix and 37% with the same drugs without thiotepa."),
  finding("matrix-toxicity", "triplet", "adverse-event", "Severe blood cell toxicity was more frequent with MATRix.", "27132696",
    "Grade 4 haematological toxicity was more frequent in patients treated with methotrexate-cytarabine plus rituximab and thiotepa, but infective complications were similar in the three groups."),
  claim("hovon-efs", "Adding rituximab to MBVP showed no clear event-free survival advantage. At one year the rates were 52% with rituximab and 49% without it."),
  claim("ielsg32-pfs", "Two-year progression-free survival was 69% with transplant and 80% with radiation. The difference was not statistically significant."),
  finding("ielsg32-cognition", "ielsg32", "adverse-event", "Attention and executive function declined after radiation and improved after transplant.", "35562406",
    "Patients who received WBRT experienced impairment in attentiveness and executive functions, whereas patients undergoing ASCT experienced improvement in these functions as well as in memory and quality of life."),
  claim("ielsg43-pfs", "After response to MATRix, three-year progression-free survival was 78% with transplant and 51% with R-DeVIC."),
  finding("ielsg43-os", "ielsg43", "overall-survival", "After response to MATRix, transplant improved overall survival compared with R-DeVIC.", "42486133",
    "In the largest randomised trial in untreated PCNSL to date, HCT-ASCT significantly improved progression-free and overall survival compared with non-myeloablative consolidation in patients who had completed induction treatment, establishing it as the preferred consolidation strategy in fit patients."),
  finding("ielsg43-harm", "ielsg43", "adverse-event", "Fatal serious events after consolidation occurred in five people after transplant and two after R-DeVIC.", "42486133",
    "Fatal serious adverse events following consolidation treatment occurred in two patients in the R-DeVIC group (both acute myeloid leukaemia) and in five patients in the HCT-ASCT group (infections and infestations [n=4], pulmonary embolism [n=1]); all of these events apart from the pulmonary embolism were judged to be possibly related to treatment."),
  claim("g-final-os", "In the final per-protocol analysis, median survival was 35.6 months with radiation and 37.1 months without it. No significant difference was found."),
  finding("g-toxicity", "german", "adverse-event", "Among people in sustained complete remission, neurological toxicity was more common after radiation.", "20970380",
    "Treatment-related neurotoxicity in patients with sustained complete response was more common in patients receiving whole brain radiotherapy (22/45, 49% by clinical assessment; 35/49, 71% by neuroradiology) than in those who did not (9/34, 26%; 16/35, 46%)."),
  claim("precis-pfs", "Two-year progression-free survival was 87% in the transplant arm and 63% in the radiation arm. The trial assessed each arm separately.", true),
  claim("precis-os", "Among those receiving consolidation, eight-year survival was 69% with transplant and 65% with radiation. The difference was not significant.", true),
  claim("precis-cognition", "Thinking skills declined in 64% after whole-brain radiotherapy and 13% after transplant."),
  claim("precis-deaths", "Treatment side effects caused the death of 5 of 44 people treated with the transplant plan and 4 of 53 treated with whole-brain radiotherapy."),
  claim("alliance-pfs", "From assignment before induction, two-year progression-free survival was 73% with planned transplant and 51% with planned etoposide and cytarabine."),
  claim("alliance-landmark", "Among people who completed consolidation, two-year progression-free survival from its start was 86% with transplant and 71% without it. The difference was not significant.", true),
  claim("rtog-pfs", "Two-year progression-free survival was 78.7% with low-dose radiation and 54% without it."),
  claim("rtog-os", "The hazard ratio for death with low-dose radiation was 0.71. The study did not establish longer survival."),
  claim("anocef-pfs", "At one year, 36% in each group were alive without progression. The trial assessed the two regimens separately.", true),
  claim("marta-pfs", "In selected older adults starting intensive treatment, 58.8% were alive without progression at twelve months."),
  claim("marta-deaths", "Infections accounted for all three treatment-related deaths among 54 people starting induction."),
  claim("iloc-cr", "With ibrutinib alone, 19% had a complete response at two months. The 62% disease control rate also included partial responses and stable disease."),
  finding("iloc-infection", "iloc", "adverse-event", "Two people developed a fungal lung infection and one died.", "31279304",
    "Two patients experienced pulmonary aspergillosis with a favourable (n = 1) or fatal outcome (n = 1)."),
];
