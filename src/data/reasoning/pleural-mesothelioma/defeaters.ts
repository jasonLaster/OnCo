import type { Defeater } from "@/lib/reasoning/argument";
import { checkedOn } from "./claims-absence";
import { meso } from "./cohorts";

function limit(id: string, claim: string, basis: Defeater["basis"], statement: string, status: Defeater["status"] = "residual"): Defeater {
  return { id: meso(id), kind: "undercutting", status, target: { claim: meso(claim) }, statement, basis };
}

const result = (id: string) => ({ result: meso(id) });
const quote = (label: string, url: string, text: string) => ({ quote: { label, url, text, checkedOn } });
const ct = (nct: string) => "https://clinicaltrials.gov/study/" + nct;

export const defeaters: Defeater[] = [
  limit("cm-switch", "cm-os", quote("CheckMate 743 follow-up", "https://pubmed.ncbi.nlm.nih.gov/41734361/",
    "24% of patients in the chemotherapy arm who received subsequent immunotherapy"),
  "Some people assigned to chemotherapy later received immunotherapy. The randomised result includes those subsequent treatments."),
  limit("cm-subgroups", "cm-histology", quote("CheckMate 743 five-year discussion",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC13001902/", "worse OS with chemotherapy in patients with nonepithelioid PM."),
  "Poorer survival on chemotherapy in non-epithelioid disease may contribute to the larger difference. These estimates alone cannot establish greater sensitivity to immunotherapy."),
  limit("cm-uncertain", "cm-epi", result("cm-epi"),
    "The epithelioid estimate is compatible with benefit and with no difference. The trial was designed to assess survival overall.", "open"),
  limit("kn-uncertain", "kn-epi", result("kn-epi"),
    "The exploratory epithelioid result leaves the size of any benefit uncertain.", "open"),
  limit("kn-exploratory", "kn-non", result("kn-non"),
    "This smaller subgroup cannot establish that pembrolizumab with chemotherapy is better or worse than dual immunotherapy."),
  limit("maps-selection", "maps-os", quote("MAPS eligibility", "https://pubmed.ncbi.nlm.nih.gov/26719230/",
    "patients aged 18-75 years with unresectable malignant pleural mesothelioma who had not received previous chemotherapy, had an Eastern Cooperative Oncology Group performance status of 0-2, had no substantial cardiovascular comorbidity"),
  "MAPS selected patients by age and cardiovascular health and excluded certain antiplatelet medicines and therapeutic anticoagulants."),
  limit("maps-bleeding", "maps-os", quote("MedlinePlus bevacizumab precautions",
    "https://medlineplus.gov/druginfo/meds/a607001.html",
    "if you have or have ever had bleeding problems, diabetes, high blood pressure, heart failure"),
  "Review bleeding risk, medicines that affect clotting and blood pressure with the team before considering bevacizumab.", "open"),
  limit("mars-horizon", "mars-os", result("mars-os"),
    "The survival curves crossed. Few patients remained in follow-up beyond the crossing, so the early excess risk cannot be projected indefinitely."),
  limit("mars-selection", "mars-os", quote("MARS 2 eligibility", "https://pubmed.ncbi.nlm.nih.gov/38740044/",
    "participants in the surgery and chemotherapy group received pleurectomy decortication or extended pleurectomy decortication, followed by two to four further cycles of chemotherapy."),
  "The trial addressed radical surgery after initial chemotherapy. It did not test procedures to relieve fluid build-up."),
  limit("mars-strata", "mars-interaction", result("mars-interaction"),
    "The smaller stratum grouped all other subtypes together. The estimate for pure epithelioid disease also left a survival benefit from surgery unproven."),
  limit("mars-denominator", "mars-early", result("mars-early"),
    "This postoperative rate counts people who underwent surgery. It cannot measure the excess over the chemotherapy group."),
  limit("beat-primary", "beat-non", result("beat-os"),
    "The subgroup finding comes from a trial that missed its main survival endpoint. It needs confirmation before guiding routine treatment.", "open"),
  limit("beat-control", "beat-interaction", result("beat-interaction"),
    "Both groups received bevacizumab with chemotherapy. The interaction describes adding atezolizumab to that combination only."),
  limit("beat-selection", "beat-os", quote("BEAT-meso exclusions", ct("NCT03762018"), "Evidence of bleeding diathesis or coagulopathy"),
    "The trial excluded people with bleeding disorders or inadequately controlled high blood pressure."),
  limit("confirm-prior", "confirm-pfs", quote("CONFIRM exclusions", ct("NCT03063450"),
    "Patients who have received prior therapy with anti-PD-1, anti-PD-L1, anti-PD-L2, anti- CD137, or anti-CTLA-4 antibody"),
  "CONFIRM excluded prior checkpoint therapy. It leaves nivolumab after first-line checkpoint inhibitors unanswered.", "open"),
  limit("confirm-imaging", "confirm-pfs", quote("CONFIRM assessment", "https://pmc.ncbi.nlm.nih.gov/articles/PMC8560642/",
    "A key limitation of the study was the absence of centrally reviewed radiology"),
  "The investigators assessing scans were masked to treatment, but the scans had no independent central review."),
  limit("confirm-sites", "confirm-os", quote("CONFIRM baseline characteristics", "https://pmc.ncbi.nlm.nih.gov/articles/PMC8560642/",
    "316 (95%) patients had pleural mesothelioma"),
  "The trial pooled pleural and peritoneal disease and included several lines of treatment. The estimate applies to that mixed group."),
  limit("confirm-switch", "confirm-os", quote("CONFIRM updated results", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12280041/",
    "In the placebo group, 20/110 (18.1%) went on to receive immunotherapy following unblinding."),
  "Some people allocated placebo received immunotherapy later. This complicates interpretation of survival."),
  limit("pre-historical", "pre-os", quote("PrE0505 design", "https://pubmed.ncbi.nlm.nih.gov/34750557/",
    "The primary endpoint was overall survival compared to historical control with cisplatin and pemetrexed chemotherapy"),
  "The historical comparison cannot establish how much durvalumab added to chemotherapy."),
  limit("dream-status", "pre-os", quote("DREAM3R posted survival results, immunotherapy control cohort",
    ct("NCT04334759") + "?tab=results", "Median and 95% confidence intervals are not reached due to the small number of events."),
  "DREAM3R is complete with results posted for separate chemotherapy and dual immunotherapy control cohorts. The dual immunotherapy control median was not reached."),
  limit("vog-fitness", "vog-os", {
    quote: { label: "ALIMTA prescribing information, Study JMCH", checkedOn: "2026-12-12",
      url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f5a860f3-37ec-429c-ae04-9c88d7c55c08",
      text: "Study JMCH excluded patients with Karnofsky Performance Scale (KPS) of less than 70" },
  }, "The trial required a Karnofsky score of at least 70. An ECOG score of 2 alone cannot confirm that someone met this threshold."),
  limit("vog-vitamins", "vog-os", quote("Vogelzang trial abstract", "https://pubmed.ncbi.nlm.nih.gov/12860938/",
    "After 117 patients had enrolled, folic acid and vitamin B12 were added to reduce toxicity"),
  "Supplementation changed during the study and reduced toxicity. The control was cisplatin alone."),
  limit("vog-ttp-fitness", "vog-ttp", {
    quote: { label: "ALIMTA prescribing information, Study JMCH", checkedOn: "2026-12-12",
      url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f5a860f3-37ec-429c-ae04-9c88d7c55c08",
      text: "Study JMCH excluded patients with Karnofsky Performance Scale (KPS) of less than 70" },
  }, "The trial required a Karnofsky score of at least 70. An ECOG score of 2 alone cannot confirm that someone met this threshold."),
  limit("vog-ttp-vitamins", "vog-ttp", quote("Vogelzang trial abstract", "https://pubmed.ncbi.nlm.nih.gov/12860938/",
    "After 117 patients had enrolled, folic acid and vitamin B12 were added to reduce toxicity"),
  "Supplementation changed during the study and reduced toxicity. The control was cisplatin alone."),
];
