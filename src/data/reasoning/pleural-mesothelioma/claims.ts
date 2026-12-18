import type { ClaimInput } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { comparisonGap } from "./claims-absence";
import { meso } from "./cohorts";
import { first, untreated } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const imprecise = { imprecise: "The confidence interval includes no difference." };
const histology = { subgroup: "The five-year report gives separate estimates by histology. Its subgroup estimates are descriptive." };
const exploratory = { analysis: "The prescribing information describes this planned subgroup analysis as exploratory." };

function claim(id: string, statement: string, inference: Line["inference"] = "randomized-comparison",
  applicability?: Record<string, string>, ...companions: string[]): ClaimInput {
  const result = meso(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing mesothelioma binding for " + result);
  const { intervention, comparator, endpoint, population } = binding;
  const kind = endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety"
    : inference === "single-arm" ? "rate" : "effect";
  const evidence: Line[] = [{ result, direction: "supports", inference, applicability }];
  for (const companion of companions) evidence.push({ result: meso(companion), direction: "supports", inference,
    overlapNote: "The absolute survival estimate describes the same randomised groups as the hazard ratio." });
  return { id: result, kind, situation: population, intervention, comparator, outcome: { endpoint }, statement, evidence };
}

const safety = (id: string, statement: string) => claim(id, statement, "rate-description");

export const claims: ClaimInput[] = [
  claim("cm-os", "Nivolumab plus ipilimumab improved overall survival compared with platinum and pemetrexed through five years of follow-up.",
    "randomized-comparison", undefined, "cm-five-rate"),
  claim("cm-three-rate", "More people were alive at three years with dual immunotherapy than with chemotherapy."),
  claim("cm-histology", "The five-year CheckMate analysis described a larger survival benefit relative to chemotherapy in non-epithelioid than in epithelioid disease."),
  claim("cm-non", "In non-epithelioid disease the estimated hazard of death was substantially lower with dual immunotherapy than with chemotherapy.",
    "randomized-subgroup", histology),
  claim("cm-epi", "In epithelioid disease the estimated advantage over chemotherapy was smaller and the interval included no difference.",
    "randomized-subgroup", { ...histology, ...imprecise }),
  claim("cm-pfs", "The overall progression-free survival hazard ratio left a difference uncertain at long follow-up.", "randomized-comparison", imprecise),
  claim("cm-response", "The proportion whose tumour shrank was numerically lower with dual immunotherapy than with chemotherapy."),
  safety("cm-ae", "Severe treatment-related side effects occurred with both dual immunotherapy and chemotherapy."),
  claim("cm-stop", "Some people permanently stopped both immunotherapies because of side effects.", "single-arm"),
  claim("kn-os", "Adding pembrolizumab to platinum and pemetrexed improved overall survival in the full trial population.",
    "randomized-comparison", undefined, "kn-median"),
  claim("kn-non", "The exploratory non-epithelioid analysis favoured adding pembrolizumab to chemotherapy for survival.", "randomized-subgroup", exploratory),
  claim("kn-epi", "In the exploratory epithelioid analysis the survival interval included no difference with added pembrolizumab.",
    "randomized-subgroup", { ...exploratory, ...imprecise }),
  safety("kn-ae", "Severe treatment-related side effects were more frequent with pembrolizumab added to chemotherapy."),
  safety("kn-admit", "Hospital admissions for serious drug-related side effects were more frequent with added pembrolizumab."),
  claim("maps-os", "Adding bevacizumab to cisplatin and pemetrexed prolonged survival among people meeting the trial criteria.",
    "randomized-comparison", undefined, "maps-median"),
  safety("maps-ae", "Severe adverse events were more frequent with added bevacizumab."),
  safety("maps-bp", "Severe high blood pressure was more frequent with added bevacizumab."),
  safety("maps-clot", "Blood clots were more frequent with added bevacizumab."),
  claim("mars-os", "Among surgical candidates, adding pleurectomy decortication shortened survival through two years and raised the hazard of death in the first 42 months.",
    "randomized-comparison", undefined, "mars-median", "mars-landmark"),
  claim("mars-interaction", "The prespecified analysis found a larger excess hazard of death with surgery in the group outside pure epithelioid histology."),
  safety("mars-events", "The rate of serious adverse events was higher with surgery and chemotherapy than with chemotherapy alone."),
  claim("mars-qol", "Patients assigned to surgery reported worse global health and quality of life than those assigned to chemotherapy alone."),
  claim("mars-early", "Among people who underwent surgery, 9% died within 90 days.", "single-arm"),
  claim("beat-os", "Adding atezolizumab to bevacizumab, carboplatin and pemetrexed did not establish longer survival overall.",
    "randomized-comparison", imprecise),
  claim("beat-interaction", "The planned analysis found that the survival effect of adding atezolizumab differed by histology."),
  claim("beat-non", "The planned non-epithelioid subgroup analysis favoured adding atezolizumab for survival.", "randomized-subgroup"),
  claim("beat-epi", "The epithelioid subgroup showed no clear survival advantage from adding atezolizumab.", "randomized-subgroup", imprecise),
  claim("beat-pfs", "Adding atezolizumab delayed progression or death compared with bevacizumab and chemotherapy alone."),
  safety("beat-ae", "Severe treatment-related side effects were more common with added atezolizumab."),
  claim("confirm-pfs", "After progression on platinum chemotherapy, nivolumab delayed further progression or death versus placebo."),
  claim("confirm-os", "Longer follow-up did not confirm the earlier overall survival advantage for nivolumab versus placebo.",
    "randomized-comparison", imprecise),
  safety("confirm-ae", "Severe treatment-related side effects occurred more often with nivolumab than with placebo."),
  safety("confirm-stop", "More people stopped treatment because of side effects with nivolumab than with placebo."),
  claim("pre-os", "Median survival was 20.4 months in the single group receiving durvalumab with platinum and pemetrexed.", "single-arm"),
  claim("pre-ae", "Severe adverse events occurred during treatment with durvalumab and chemotherapy.", "single-arm"),
  claim("vog-os", "Adding pemetrexed to cisplatin improved survival compared with cisplatin alone.", "randomized-comparison", undefined, "vog-median"),
  claim("vog-ttp", "Time to progression was longer with cisplatin and pemetrexed than with cisplatin alone."),
  claim("vog-response", "More tumours responded with cisplatin and pemetrexed than with cisplatin alone."),
  {
    id: meso("carboplatin-substitution"), kind: "practice", situation: untreated,
    intervention: ["carboplatin", "pemetrexed"],
    statement: "ASCO allows carboplatin in place of cisplatin with pemetrexed when someone may be unable to tolerate cisplatin.",
    evidence: [{
      direction: "supports", inference: "guideline",
      quote: { label: "ASCO pleural mesothelioma guideline, recommendation 4.0", checkedOn: "2026-12-12",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8058628/",
        text: "In patients who may not be able to tolerate cisplatin, carboplatin may be offered as a substitute for cisplatin" },
    }],
  },
  comparisonGap,
  {
    id: meso("first-line-choice"), kind: "translation", situation: first,
    premises: [meso("cm-os"), meso("kn-os"), meso("cm-histology"), meso("kn-ae"), comparisonGap.id],
    statement: "Both combinations improved survival against their own chemotherapy controls. Discuss cell type, side effects and whether to include chemotherapy without ranking the combinations by separate trials.",
    regimen: "nivolumab-ipilimumab-versus-pembrolizumab-with-platinum-and-pemetrexed",
    assumptions: [{
      id: "separate-trials-read-side-by-side", kind: "baseline-exchangeability",
      statement: "Each combination's results against its own chemotherapy control are read side by side for one first-line choice. Neither trial randomly assigned patients between the two immunotherapy strategies.",
      from: [meso("cm-os"), meso("kn-os"), meso("cm-histology"), meso("kn-ae")],
      bridges: ["regimen"], carries: "direction-only", failsTo: "unknown-direction",
      untestedPer: comparisonGap.id,
    }],
  },
];
