import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const pmcid = "PMC9051597";
const pmcUrl = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
const doi = "10.2967/jnumed.121.262468";
const pmid = "34385340";

export const papersWave90Pool698: PaperInput[] = [
  {
    id: "paper-ferdinandus-90y-fapi-46-rlt-solid-tumors-jnm-2022",
    kind: "paper",
    paperType: "observational",
    name: "Initial Clinical Experience with 90Y-FAPI-46 Radioligand Therapy for Advanced-Stage Solid Tumors: A Case Series of 9 Patients",
    authors: "Ferdinandus J, Costa PF, Kessler L, et al.",
    journal: "Journal of Nuclear Medicine",
    year: 2022,
    asOf,
    pmid,
    doi,
    studyRole: "primary-report",
    participants: 9,
    cancers: ["sarcoma", "pancreatic"],
    targets: ["fap"],
    technologies: ["fapi-pet", "radioligand-therapy"],
    reading: { version: "published", source: "PubMed Central", pmcid, url: pmcUrl, accessed: asOf },
    links: [
      { label: "Journal of Nuclear Medicine", url: `https://doi.org/${doi}` },
      { label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      { label: "Full text", url: pmcUrl },
    ],
    tldr: "In a retrospective compassionate-access series of 9 extensively pretreated patients with FAP-positive metastatic sarcoma (n = 6) or pancreatic cancer (n = 3), 90Y-FAPI-46 radioligand therapy caused no immediate infusion reactions and delivered low kidney and bone marrow doses, with new grade 3 thrombocytopenia in 4 of 9 patients (44%), no RECIST v1.1 objective responses (0 of 8), and RECIST disease control in 4 of 8 evaluable patients (50%).",
    summary:
      "Ferdinandus and colleagues reported a monocentric retrospective compassionate-access case series of 9 extensively pretreated patients with progressive, advanced-stage fibroblast activation protein (FAP)-positive solid tumours (6 with metastatic soft-tissue or bone sarcoma and 3 with pancreatic ductal adenocarcinoma) treated with yttrium-90-labelled FAPI-46 (90Y-FAPI-46) radioligand therapy between June 2020 and March 2021. Eligibility required exhaustion of approved therapies and high baseline FAP expression on 68Ga-FAPI-46 PET (SUVmax 10 or higher in more than 50% of lesions). Patients had received a median of 6 prior systemic lines (IQR 2 to 6.5) and 6 of 9 (67%) had baseline ECOG performance status 2 or higher.\n\nPatients received a median first-cycle activity of 3.8 GBq (IQR 3.25 to 5.40 GBq), and 3 patients received 2 to 3 cycles (median subsequent-cycle activity 7.4 GBq, IQR 7.3 to 7.5 GBq; maximum cumulative activity 18.3 GBq). Posttreatment bremsstrahlung scintigraphy showed sufficient focal tumour uptake in 7 of 9 patients (78%). Median absorbed doses were 0.52 Gy/GBq (IQR 0.41 to 0.65 Gy/GBq; n = 4) in the kidney, 0.04 Gy/GBq (IQR 0.03 to 0.06 Gy/GBq; n = 5) in bone marrow, at most 0.26 Gy/GBq in liver and lung, and 1.28 Gy/GBq (IQR 0.83 to 1.71 Gy/GBq) in target tumour lesions after cycle 1 (9 lesions in 6 patients).\n\nOver a median follow-up of 44 days (IQR 36 to 83.5 days), no acute or allergic infusion reactions occurred. Four of 9 patients (44%) developed new grade 3 or 4 laboratory adverse events, including new grade 3 thrombocytopenia in 4 patients (44%) possibly related to 90Y-FAPI-46 and occurring alongside progression or concomitant systemic therapy. Five patients died during follow-up, all attributed to tumour progression. Among 8 patients evaluable by RECIST v1.1, objective response rate was 0 of 8 (0%) and disease control (stable disease) was 4 of 8 (50%); among 7 patients evaluable by PERCIST v1.0, metabolic response rate was 1 of 7 (14%, partial metabolic response) and metabolic disease control was 2 of 7 (29%).",
    findings: [
      "No acute or allergic reactions occurred immediately after 90Y-FAPI-46 infusion (0 of 9 patients); 4 of 9 patients (44%) developed new grade 3 or 4 laboratory adverse events during follow-up, including new grade 3 thrombocytopenia in 4 of 9 (44%) possibly related to 90Y-FAPI-46.",
      "Among 8 patients evaluable for radiologic response per RECIST v1.1 (median 16 days after cycle 1, IQR 15 to 41 days), objective response rate was 0 of 8 (0%) and disease control (stable disease) was 4 of 8 (50%).",
      "Among 7 patients evaluable for metabolic response per PERCIST v1.0, overall metabolic response rate was 1 of 7 (14%, partial metabolic response) and metabolic disease control rate was 2 of 7 (29%).",
      "Median organ absorbed doses were 0.52 Gy/GBq (IQR 0.41 to 0.65 Gy/GBq; n = 4) in kidney and 0.04 Gy/GBq (IQR 0.03 to 0.06 Gy/GBq; n = 5) in bone marrow, while median target-lesion absorbed dose after cycle 1 was 1.28 Gy/GBq (IQR 0.83 to 1.71 Gy/GBq).",
      "Five of 9 patients died during a median follow-up of 44 days (IQR 36 to 83.5 days), all attributed to tumour progression rather than 90Y-FAPI-46; median time to progression or death in progressing patients was 18.5 days (IQR 14.8 to 38.5 days).",
    ],
    whatItMeans:
      "This early compassionate-access series suggests 90Y-FAPI-46 radioligand therapy is feasible to administer with low measured kidney and bone marrow radiation doses, but the tiny uncontrolled cohort, short follow-up, zero RECIST objective responses, and frequent grade 3 thrombocytopenia mean efficacy and safety remain unproven pending prospective trials.",
    caveats: [
      "Monocentric, retrospective compassionate-access case series of only 9 patients with mixed histologies (6 sarcoma, 3 pancreatic ductal adenocarcinoma), no control arm, and no predefined imaging follow-up protocol.",
      "Very short median follow-up of 44 days (IQR 36 to 83.5 days); 6 of 9 patients stopped after cycle 1 owing to lack of focal uptake (n = 2) or rapid deterioration or death (n = 4), and 5 patients died of tumour progression during follow-up.",
      "Minor reporting discrepancy between the abstract and full text: the abstract states 2 patients had new onset of thrombocytopenia and anemia, whereas Results and Table 3 show only 1 of 9 patients (11%) developed new grade 3 anemia (2 other patients already had grade 3 anemia at baseline).",
      "Concomitant or subsequent systemic therapies (such as trametinib, afatinib noted in Discussion for one pancreatic cancer patient, cisplatin, or nivolumab) and baseline grade 3 laboratory abnormalities in 5 of 9 patients confound attribution of adverse events and disease control.",
    ],
  },
];
