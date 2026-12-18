import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms, bindings } from "./bindings";
import { tet } from "./cohorts";
import { laterT } from "./situations";

export const checkedOn = "2026-12-12";

function claim(id: string, statement: string): ClaimInput {
  const result = tet(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing thymic tumour result binding for " + result);
  const { intervention, comparator, endpoint, population } = binding;
  const safety = endpoint === "adverse-event";
  const registry = endpoint === "overall-survival";
  return {
    id: result, situation: population, intervention, comparator, statement,
    kind: registry ? "effect" : safety ? "safety" : "rate",
    outcome: { endpoint, ...(registry && { timeOrigin: "surgery" as const }) },
    evidence: [{ result, direction: "supports",
      inference: registry ? "observational-comparison" : safety ? "rate-description" : id === "adoc-response" ? "observational-rate" : "single-arm",
      ...(registry && { applicability: { confounded: "Treatment depended on clinical decisions. The groups differed in age and stage." } }),
    }],
  };
}

/** A side effect the trial report states in words. The situation and regimen are those of the same study's response row. */
function report(id: string, arm: "cap" | "octreotide", statement: string, pmid: string, label: string, text: string): ClaimInput {
  const binding = bindings.find(b => b.result === tet(arm === "cap" ? "cap-response" : "octreotide-cr"))!;
  return {
    id: tet(id), kind: "safety", situation: binding.population, intervention: arms[arm], statement, outcome: { endpoint: "adverse-event" },
    evidence: [{ direction: "supports", inference: "rate-description",
      quote: { label, checkedOn, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, text } }],
  };
}

export const claims: ClaimInput[] = [
  claim("cap-response", "In the single-arm trial by Loehrer and colleagues (29 thymomas and 1 thymic carcinoma), CAP chemotherapy achieved an objective response rate of 50% (3 complete and 12 partial responses; 95% CI 31.3% to 68.7%)."),
  claim("adoc-response", "In an older series of invasive thymoma, 91.8% had a clinical response to ADOC."),
  claim("lemma-t-response", "In ECOG E1C99 (Lemma and colleagues; 21 patients with thymoma excluding type B3), carboplatin plus paclitaxel achieved an objective response rate of 42.9% (3 complete and 6 partial responses; 90% CI 24.5% to 62.8%)."),
  claim("lemma-c-response", "In ECOG E1C99 (Lemma and colleagues; 23 patients in the historical thymic carcinoma cohort including type B3 thymoma), carboplatin plus paclitaxel achieved an objective response rate of 21.7% (5 partial responses; 90% CI 9.0% to 40.4%)."),
  claim("lemma-neutropenia", "Across the study, 24.4% had a grade 4 drop in infection-fighting white blood cells."),
  claim("remora-response", "In REMORA, 16 of 42 people with thymic carcinoma had a partial response to lenvatinib."),
  claim("remora-hypertension", "In REMORA, 64% had grade 3 high blood pressure."),
  claim("thomas-c-response", "With sunitinib, 26% of those assessed with thymic carcinoma had a partial response."),
  claim("thomas-t-response", "With sunitinib, only one of 16 people with thymoma had a partial response."),
  claim("thomas-heart", "Across the sunitinib study, 13% had a fall in the heart's pumping ability."),
  claim("giaccone-response", "In Giaccone's study of previously treated thymic carcinoma, 22.5% responded to pembrolizumab."),
  claim("giaccone-immune", "Severe immune reactions occurred in 15% despite excluding people with a history of autoimmune disease."),
  claim("giaccone-heart", "In the single-arm phase 2 pembrolizumab trial by Giaccone and colleagues for recurrent thymic carcinoma, 2 patients developed concurrent polymyositis and myocarditis after 2 cycles and required pacemakers."),
  claim("cho-c-response", "In Cho's study, 19.2% of people with thymic carcinoma had a partial response to pembrolizumab."),
  claim("cho-c-immune", "In Cho's study, 4 of 26 people with carcinoma had grade 3 or worse immune reactions."),
  claim("cho-t-immune", "In Cho's study, 5 of 7 people with thymoma had grade 3 or worse immune reactions. The combined list of reactions included myocarditis and myasthenia gravis."),
  claim("zucali-t-pfs", "After cisplatin, median time without progression on everolimus was 16.6 months in thymoma."),
  claim("zucali-c-pfs", "After cisplatin, median time without progression on everolimus was 5.6 months in thymic carcinoma."),
  claim("zucali-pneumonitis", "In the single-arm everolimus trial by Zucali and colleagues for thymoma and thymic carcinoma after cisplatin, 3 patients died of pneumonitis during the study."),
  claim("octreotide-cr", "Among people with a positive octreotide scan, 5.3% had a complete response. All responses were in pure thymoma."),
  report("cap-toxicity", "cap", "In the CAP study the side effects were mainly on blood counts. The authors called them mild, and one person had a fever with low white cells.",
    "8201378", "Loehrer and colleagues, CAP intergroup trial", "Toxicity, which was primarily hematologic, was mild, with only one patient developing a fever associated with neutropenia."),
  report("octreotide-toxicity", "octreotide", "In the octreotide study, adding prednisone raised the response rate but came with more side effects.",
    "14722038", "Loehrer and colleagues, octreotide with or without prednisone", "Prednisone improves the overall response rate but is associated with increased toxicity."),
  claim("port-os", "After complete removal of thymoma, estimated survival at 10 years was 86% with radiotherapy and 79% with surgery alone. The registry cannot tell us why."),
  {
    id: tet("immune-overlap"), kind: "safety", situation: laterT, intervention: arms.pembrolizumab,
    statement: "Myositis, myocarditis and myasthenia gravis can occur together after checkpoint treatment. This combination can be fatal.",
    evidence: [{ direction: "supports", inference: "observational-rate", quote: {
      label: "Komatsu and colleagues, case report of overlapping immune reactions", checkedOn, url: "https://pubmed.ncbi.nlm.nih.gov/43051912/",
      text: "Myositis-myocarditis-myasthenia gravis (MMM) overlap syndrome is a rare, potentially fatal complication of immune checkpoint inhibitor (ICI) therapy. We report a 74-year-old man with pre-existing thymoma and anti-acetylcholine receptor antibody positivity who developed pembrolizumab-induced MMM complicated by gastrointestinal pseudo-obstruction (GIPO).",
    } }],
  },
];
