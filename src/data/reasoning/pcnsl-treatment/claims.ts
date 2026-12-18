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
  claim("cytarabine-cr", "In IELSG20 for newly diagnosed primary CNS lymphoma, complete remission after induction occurred in 46% (95% CI 31 to 61) with high-dose methotrexate plus cytarabine versus 18% (95% CI 6 to 30) with high-dose methotrexate alone (P = 0.006)."),
  claim("cytarabine-toxicity", "In IELSG20, grade 3 or 4 haematological toxicity occurred in 92% (36 patients) with high-dose methotrexate plus cytarabine versus 15% (6 patients) with high-dose methotrexate alone."),
  claim("matrix-doublet", "In IELSG32 first randomisation for primary CNS lymphoma, complete remission after induction occurred in 49% (95% CI 38 to 60) with MATRix versus 23% (95% CI 14 to 31) with methotrexate plus cytarabine (hazard ratio 0.46, 95% CI 0.28 to 0.74)."),
  claim("matrix-triplet", "In IELSG32 first randomisation for primary CNS lymphoma, complete remission after induction occurred in 49% (95% CI 38 to 60) with MATRix versus 30% (95% CI 21 to 42) with rituximab, methotrexate and cytarabine without thiotepa (hazard ratio 0.61, 95% CI 0.40 to 0.94)."),
  claim("matrix-doublet-os", "In IELSG32 7-year follow-up for primary CNS lymphoma, 7-year overall survival was 56% with MATRix versus 21% with methotrexate plus cytarabine."),
  claim("matrix-triplet-os", "In IELSG32 7-year follow-up for primary CNS lymphoma, 7-year overall survival was 56% with MATRix versus 37% with rituximab, methotrexate and cytarabine without thiotepa."),
  finding("matrix-toxicity", "triplet", "adverse-event", "Severe blood cell toxicity was more frequent with MATRix.", "27132696",
    "Grade 4 haematological toxicity was more frequent in patients treated with methotrexate-cytarabine plus rituximab and thiotepa, but infective complications were similar in the three groups."),
  claim("hovon-efs", "Adding rituximab to MBVP showed no clear event-free survival advantage. At one year the rates were 52% with rituximab and 49% without it."),
  claim("ielsg32-pfs", "In IELSG32 second randomisation for primary CNS lymphoma, 2-year progression-free survival was 69% (95% CI 59 to 79) with autologous transplant versus 80% (95% CI 70 to 90) with whole-brain radiotherapy (hazard ratio 1.50, 95% CI 0.83 to 2.71, P = 0.17)."),
  finding("ielsg32-cognition", "ielsg32", "adverse-event", "Attention and executive function declined after radiation and improved after transplant.", "35562406",
    "Patients who received WBRT experienced impairment in attentiveness and executive functions, whereas patients undergoing ASCT experienced improvement in these functions as well as in memory and quality of life."),
  claim("ielsg43-pfs", "After response to MATRix, three-year progression-free survival was 78% with transplant and 51% with R-DeVIC."),
  finding("ielsg43-os", "ielsg43", "overall-survival", "After response to MATRix, transplant improved overall survival compared with R-DeVIC.", "42486133",
    "In the largest randomised trial in untreated PCNSL to date, HCT-ASCT significantly improved progression-free and overall survival compared with non-myeloablative consolidation in patients who had completed induction treatment, establishing it as the preferred consolidation strategy in fit patients."),
  finding("ielsg43-harm", "ielsg43", "adverse-event", "Fatal serious events after consolidation occurred in five people after transplant and two after R-DeVIC.", "42486133",
    "Fatal serious adverse events following consolidation treatment occurred in two patients in the R-DeVIC group (both acute myeloid leukaemia) and in five patients in the HCT-ASCT group (infections and infestations [n=4], pulmonary embolism [n=1]); all of these events apart from the pulmonary embolism were judged to be possibly related to treatment."),
  claim("g-final-os", "In the final per-protocol analysis of G-PCNSL-SG-1 (320 patients), median overall survival was 35.6 months with whole-brain radiotherapy versus 37.1 months without it (hazard ratio 1.03, 95% CI 0.79 to 1.35, P = 0.82)."),
  finding("g-toxicity", "german", "adverse-event", "Among people in sustained complete remission, neurological toxicity was more common after radiation.", "20970380",
    "Treatment-related neurotoxicity in patients with sustained complete response was more common in patients receiving whole brain radiotherapy (22/45, 49% by clinical assessment; 35/49, 71% by neuroradiology) than in those who did not (9/34, 26%; 16/35, 46%)."),
  claim("precis-pfs", "In PRECIS for younger adults with primary CNS lymphoma, 2-year progression-free survival was 87% (95% CI 77 to 98) in the autologous transplant arm and 63% (95% CI 49 to 81) in the whole-brain radiotherapy arm, assessed separately.", true),
  claim("precis-os", "In PRECIS long-term follow-up among patients who received consolidation, 8-year overall survival was 69% with autologous transplant versus 65% with whole-brain radiotherapy (not significant).", true),
  claim("precis-cognition", "Thinking skills declined in 64% after whole-brain radiotherapy and 13% after transplant."),
  claim("precis-deaths", "Treatment side effects caused the death of 5 of 44 people treated with the transplant plan and 4 of 53 treated with whole-brain radiotherapy."),
  claim("alliance-pfs", "In Alliance-51101 (Batchelor and colleagues) from randomisation before induction, 2-year progression-free survival was 73% (95% CI 58 to 83) with planned autologous transplant versus 51% (95% CI 36 to 63) with planned etoposide and cytarabine (P = 0.02)."),
  claim("alliance-landmark", "In Alliance-51101 (Batchelor and colleagues) among 70 patients completing consolidation, 2-year progression-free survival from consolidation start was 86% (95% CI 69 to 94) with transplant versus 71% (95% CI 52 to 83) with etoposide and cytarabine (hazard ratio 0.58, 95% CI 0.25 to 1.36, P = 0.21).", true),
  claim("rtog-pfs", "In RTOG 1114 for first-line primary CNS lymphoma at 4.6 years median follow-up, 2-year progression-free survival was 78.7% with R-MPV-A plus low-dose radiation versus 54% with R-MPV-A alone (hazard ratio 0.47, 95% CI 0.26 to 0.87, P = 0.007)."),
  claim("rtog-os", "In RTOG 1114 for first-line primary CNS lymphoma, overall survival did not differ significantly with low-dose radiation added to R-MPV-A versus R-MPV-A alone (hazard ratio 0.71, P = 0.33)."),
  claim("anocef-pfs", "In ANOCEF-GOELAMS for older adults with primary CNS lymphoma, 1-year progression-free survival was 36% (95% CI 22 to 50) with MPV-A and 36% (95% CI 22 to 50) with methotrexate plus temozolomide, assessed separately.", true),
  claim("marta-pfs", "In selected older adults starting intensive treatment, 58.8% were alive without progression at twelve months."),
  claim("marta-deaths", "In MARTA for selected older adults starting induction with planned transplant, treatment-related deaths occurred in 6% (3 of 54 patients), all from infectious complications."),
  claim("iloc-cr", "With ibrutinib alone, 19% had a complete response at two months. The 62% disease control rate also included partial responses and stable disease."),
  finding("iloc-infection", "iloc", "adverse-event", "Two people developed a fungal lung infection and one died.", "31279304",
    "Two patients experienced pulmonary aspergillosis with a favourable (n = 1) or fatal outcome (n = 1)."),
];
