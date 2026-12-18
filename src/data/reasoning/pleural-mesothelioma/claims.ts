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
  claim("cm-os", "In CheckMate 743 at 66.8 months median follow-up for untreated unresectable pleural mesothelioma, nivolumab plus ipilimumab improved overall survival over platinum plus pemetrexed (5-year overall survival 14% versus 6%; hazard ratio 0.74, 95% CI 0.62 to 0.88).",
    "randomized-comparison", undefined, "cm-five-rate"),
  claim("cm-three-rate", "More people were alive at three years with dual immunotherapy than with chemotherapy."),
  claim("cm-histology", "In the five-year CheckMate 743 analysis for untreated unresectable pleural mesothelioma, nivolumab plus ipilimumab versus platinum plus pemetrexed showed a larger survival benefit in non-epithelioid than in epithelioid disease."),
  claim("cm-non", "In CheckMate 743 for untreated unresectable non-epithelioid pleural mesothelioma, 5-year overall survival was 12% with nivolumab plus ipilimumab versus 1% with platinum plus pemetrexed (hazard ratio 0.48, 95% CI 0.33 to 0.68).",
    "randomized-subgroup", histology),
  claim("cm-epi", "In CheckMate 743 for untreated unresectable epithelioid pleural mesothelioma, 5-year overall survival was 14% with nivolumab plus ipilimumab versus 8% with platinum plus pemetrexed (hazard ratio 0.85, 95% CI 0.69 to 1.03).",
    "randomized-subgroup", { ...histology, ...imprecise }),
  claim("cm-pfs", "The overall progression-free survival hazard ratio left a difference uncertain at long follow-up.", "randomized-comparison", imprecise),
  claim("cm-response", "The proportion whose tumour shrank was numerically lower with dual immunotherapy than with chemotherapy."),
  safety("cm-ae", "In CheckMate 743 for untreated unresectable pleural mesothelioma, grade 3 or 4 treatment-related adverse events occurred in 30% (91 of 300) with nivolumab plus ipilimumab versus 32% (91 of 284) with platinum plus pemetrexed."),
  claim("cm-stop", "In CheckMate 743 for untreated unresectable pleural mesothelioma, 23% of patients permanently discontinued both nivolumab and ipilimumab due to adverse reactions, and 52% had at least one dose withheld.", "single-arm"),
  claim("kn-os", "In KEYNOTE-483 (IND.227) at 16.2 months median follow-up for untreated advanced pleural mesothelioma, adding pembrolizumab to platinum plus pemetrexed improved overall survival over chemotherapy alone (median 17.3 versus 16.1 months; hazard ratio 0.79, 95% CI 0.64 to 0.98; P = 0.0324).",
    "randomized-comparison", undefined, "kn-median"),
  claim("kn-non", "In the prespecified exploratory non-epithelioid subgroup of KEYNOTE-483 (95 patients), adding pembrolizumab to platinum plus pemetrexed improved overall survival over chemotherapy alone (median 12.3 versus 8.2 months; hazard ratio 0.57, 95% CI 0.36 to 0.89).", "randomized-subgroup", exploratory),
  claim("kn-epi", "In the prespecified exploratory epithelioid subgroup of KEYNOTE-483 (345 patients), adding pembrolizumab to platinum plus pemetrexed gave median overall survival of 19.8 versus 18.2 months (hazard ratio 0.89, 95% CI 0.70 to 1.13).",
    "randomized-subgroup", { ...exploratory, ...imprecise }),
  safety("kn-ae", "In KEYNOTE-483 (IND.227) for untreated advanced pleural mesothelioma, grade 3 or 4 treatment-related adverse events occurred in 27% (60 of 222) with pembrolizumab plus platinum and pemetrexed versus 15% (32 of 211) with chemotherapy alone."),
  safety("kn-admit", "In KEYNOTE-483 (IND.227), hospital admissions for serious drug-related adverse events occurred in 18% (40 of 222) with pembrolizumab plus chemotherapy versus 6% (12 of 211) with chemotherapy alone."),
  claim("maps-os", "In MAPS for untreated unresectable pleural mesothelioma meeting eligibility criteria, adding bevacizumab to cisplatin plus pemetrexed prolonged overall survival over cisplatin plus pemetrexed alone (median 18.8 versus 16.1 months; hazard ratio 0.77, 95% CI 0.62 to 0.95; P = 0.0167).",
    "randomized-comparison", undefined, "maps-median"),
  safety("maps-ae", "Severe adverse events were more frequent with added bevacizumab."),
  safety("maps-bp", "In MAPS, grade 3 or higher hypertension occurred in 23% (51 of 222) with bevacizumab plus cisplatin and pemetrexed versus 0% (0 of 224) with cisplatin and pemetrexed alone."),
  safety("maps-clot", "In MAPS, thrombotic events occurred in 6% (13 of 222) with bevacizumab plus cisplatin and pemetrexed versus 1% (2 of 224) with cisplatin and pemetrexed alone."),
  claim("mars-os", "Among surgical candidates, adding pleurectomy decortication shortened survival through two years and raised the hazard of death in the first 42 months.",
    "randomized-comparison", undefined, "mars-median", "mars-landmark"),
  claim("mars-interaction", "In MARS-2 for resectable pleural mesothelioma after induction chemotherapy, the survival effect of extended pleurectomy decortication plus chemotherapy versus chemotherapy alone differed by histology (pure epithelioid hazard ratio 1.12, 95% CI 0.86 to 1.47, versus all other subtypes 2.66, 95% CI 1.22 to 5.81; interaction P = 0.049)."),
  safety("mars-events", "In MARS-2, grade 3 or higher serious adverse events were more frequent with surgery plus chemotherapy than with chemotherapy alone (318 versus 169 events; incidence rate ratio 3.6, 95% CI 2.3 to 5.5; P < 0.0001)."),
  claim("mars-qol", "In MARS-2, patients assigned to surgery plus chemotherapy reported worse EORTC QLQ-C30 global health status than those assigned to chemotherapy alone (mean difference -5.51, 95% CI -9.73 to -1.89)."),
  claim("mars-early", "In MARS-2 among patients who underwent surgery, 90-day mortality was 9% (14 of 157).", "single-arm"),
  claim("beat-os", "In BEAT-meso at 35 months median follow-up for untreated advanced pleural mesothelioma, adding atezolizumab to bevacizumab, carboplatin and pemetrexed did not establish longer overall survival overall (median 20.5 versus 18.1 months; hazard ratio 0.84, 95% CI 0.66 to 1.06; P = 0.14).",
    "randomized-comparison", imprecise),
  claim("beat-interaction", "In BEAT-meso for untreated advanced pleural mesothelioma, the overall survival effect of adding atezolizumab to bevacizumab plus chemotherapy differed significantly by histology (non-epithelioid hazard ratio 0.51, 95% CI 0.32 to 0.80, versus epithelioid 1.01, 95% CI 0.77 to 1.32; interaction P = 0.012)."),
  claim("beat-non", "In the prespecified non-epithelioid subgroup of BEAT-meso, adding atezolizumab to bevacizumab, carboplatin and pemetrexed improved overall survival (hazard ratio 0.51, 95% CI 0.32 to 0.80; interaction P = 0.012).", "randomized-subgroup"),
  claim("beat-epi", "In the prespecified epithelioid subgroup of BEAT-meso, adding atezolizumab to bevacizumab, carboplatin and pemetrexed showed no overall survival benefit (hazard ratio 1.01, 95% CI 0.77 to 1.32).", "randomized-subgroup", imprecise),
  claim("beat-pfs", "In BEAT-meso for untreated advanced pleural mesothelioma, adding atezolizumab to bevacizumab, carboplatin and pemetrexed prolonged progression-free survival over bevacizumab plus chemotherapy alone (median 9.2 versus 7.6 months; hazard ratio 0.72, 95% CI 0.59 to 0.89; P = 0.0021)."),
  safety("beat-ae", "In BEAT-meso for untreated advanced pleural mesothelioma, grade 3 or higher treatment-related adverse events occurred in 55% with atezolizumab plus bevacizumab and chemotherapy versus 47% with bevacizumab and chemotherapy alone."),
  claim("confirm-pfs", "In CONFIRM for relapsed mesothelioma after platinum chemotherapy, nivolumab prolonged investigator-assessed progression-free survival over placebo (median 2.89 versus 1.64 months; unadjusted hazard ratio 0.65, 95% CI 0.51 to 0.82)."),
  claim("confirm-os", "In CONFIRM at 37.2 months median follow-up for relapsed mesothelioma, nivolumab did not confirm a statistically significant overall survival gain over placebo (median 9.49 versus 6.77 months; adjusted hazard ratio 0.81, 95% CI 0.64 to 1.04; P = 0.096).",
    "randomized-comparison", imprecise),
  safety("confirm-ae", "In CONFIRM for relapsed mesothelioma, grade 3 or higher treatment-related adverse events occurred in 20.4% with nivolumab versus 7.2% with placebo."),
  safety("confirm-stop", "In CONFIRM for relapsed mesothelioma, adverse events leading to treatment discontinuation occurred in 14% (30 of 217) with nivolumab versus 3% (3 of 110) with placebo."),
  claim("pre-os", "Median survival was 20.4 months in the single group receiving durvalumab with platinum and pemetrexed.", "single-arm"),
  claim("pre-ae", "In PrE0505 for untreated unresectable pleural mesothelioma, grade 3 or higher treatment-emergent adverse events occurred in 65.5% of patients receiving durvalumab plus platinum and pemetrexed.", "single-arm"),
  claim("vog-os", "In the phase 3 trial by Vogelzang and colleagues in chemotherapy-naive unresectable pleural mesothelioma, adding pemetrexed to cisplatin improved overall survival over cisplatin alone (median 12.1 versus 9.3 months; hazard ratio 0.77, two-sided log-rank P = 0.020).", "randomized-comparison", undefined, "vog-median"),
  claim("vog-ttp", "In the phase 3 trial by Vogelzang and colleagues in chemotherapy-naive unresectable pleural mesothelioma, cisplatin plus pemetrexed prolonged time to progression over cisplatin alone (median 5.7 versus 3.9 months; P = 0.001)."),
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
