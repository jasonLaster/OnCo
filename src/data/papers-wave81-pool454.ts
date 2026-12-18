import type { PaperInput } from "@/lib/schema";

/**
 * Two open-access papers read in full from PubMed Central JATS XML for pool 454 (wave 2026-12-w81). Identifiers were
 * resolved through Europe PMC before use and every extracted figure sits in
 * src/data/paper-results-fulltext-pool454-w81-2026-12.json. The two papers study different questions and do not link to
 * each other: the robotic surgery technology lists the mastectomy comparison among its key papers, and the irreversible
 * electroporation technology lists the animal study (both in src/data/technologies.ts).
 */
export const papersWave81Pool454: PaperInput[] = [
  {
    kind: "paper", id: "paper-moon-tumour-to-nipple-distance-robotic-nipple-sparing-mastectomy-discov-oncol-2025", asOf: "2026-12-18",
    name: "Impact of tumor-to-nipple distance on outcomes in robotic nipple-sparing mastectomy and reconstruction",
    authors: "Moon JS, Lee YJ, Yoo TK, et al.", journal: "Discover Oncology", year: 2025,
    doi: "10.1007/s12672-025-02736-4", pmid: "40410638", paperType: "observational", studyRole: "primary-report",
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12102034/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/40410638/" },
    ],
    cancers: ["breast-cancer"], technologies: ["robotic-surgery"], terms: ["mastectomy"],
    tldr: "At one Korean hospital, surgeons looked at women whose breast cancer lay 1 cm or less from the nipple and who had a nipple-sparing mastectomy done with a surgical robot. They compared them with women who had the same robotic operation for a tumour further from the nipple, and with women who had an equally close tumour removed by the conventional operation. After matching similar women, cancer at the margin under the nipple and complications in the first 30 days did not differ significantly. The groups were small and were not assigned at random.",
    summary: "Surgeons at Asan Medical Center reviewed 1427 women who had a nipple-sparing mastectomy with immediate reconstruction between October 2020 and October 2023. Of these, 266 had robotic surgery with the Da Vinci SP system and 1161 had conventional surgery. The distance from the tumour to the nipple was measured on imaging before surgery. In every operation a sample from under the areola was examined during surgery, and the nipple was removed if cancer was found. The researchers matched similar women using propensity scores, then compared margin results and complications recorded within 30 days.",
    participants: 1427,
    cohorts: [
      { name: "Robotic nipple-sparing mastectomy, tumour 1 cm or less from the nipple", role: "study-cohort", n: 60, unit: "patients",
        period: "October 2020 to October 2023",
        description: "Women at Asan Medical Center, Republic of Korea, who had robotic nipple-sparing mastectomy with immediate implant or autologous reconstruction. Women with incomplete data or distant metastases at diagnosis were excluded." },
      { name: "Robotic nipple-sparing mastectomy, tumour more than 1 cm from the nipple", role: "comparison", n: 206, unit: "patients",
        period: "October 2020 to October 2023",
        description: "Sixty were matched 1:1 to the women with a tumour 1 cm or less from the nipple." },
      { name: "Conventional nipple-sparing mastectomy, tumour 1 cm or less from the nipple", role: "comparison", n: 264, unit: "patients",
        period: "October 2020 to October 2023",
        description: "Fifty-three were matched 1:1 to 53 of the women who had robotic surgery." },
    ],
    studyDesign: { allocation: { method: "non-randomized", designType: "cohort", retrospective: true, sites: 1 } },
    analysisStatus: { note: "Retrospective review of medical records with 1:1 propensity score matching on age, body mass index, specimen weight, cancer stage and whether neoadjuvant chemotherapy was given. The article names no primary endpoint." },
    endpoints: [
      { name: "Subareolar resection margin on intraoperative frozen section and on permanent pathology", endpointType: "surrogate", definedBy: "retrospective",
        definition: "The article uses margin status under the nipple as its measure of oncological safety." },
      { name: "Complications within 30 days of surgery", endpointType: "safety", definedBy: "retrospective", clockStart: "Surgery", assessmentWindow: "30 days",
        definition: "Haematoma, seroma, infection, thermal damage, ischaemia and necrosis of the skin or nipple-areolar complex, grouped as overall, nipple-areolar complex and other complications." },
    ],
    safetyReporting: { status: "tabulated" },
    findings: [
      "Among women who had robotic surgery, the frozen section found cancer at the margin under the nipple in 8 of 60 whose tumour was 1 cm or less from the nipple and 9 of 206 whose tumour was further away (P = 0.030). After matching, the figures were 8 of 60 and 3 of 60 (P = 0.204).",
      "On permanent pathology the margin was positive in 7 of 60 and 10 of 206 before matching (P = 0.072), and in 7 of 60 and 4 of 60 after matching (P = 0.529).",
      "Among women whose tumour was 1 cm or less from the nipple, the frozen-section margin was positive in 8 of 60 who had robotic surgery and 21 of 264 who had conventional surgery (P = 0.188). After matching it was 7 of 53 and 4 of 53 (P = 0.339).",
      "In the same comparison, complications within 30 days were recorded in 16 of 60 women after robotic surgery and 31 of 264 after conventional surgery before matching (P = 0.003). After matching the figures were 14 of 53 and 7 of 53 (P = 0.088).",
      "No complication of the nipple-areolar complex was recorded in the 60 women with a close tumour who had robotic surgery. There were 7 among the 264 who had conventional surgery (P = 0.356) and 4 among the 206 who had robotic surgery for a tumour further away (P = 0.578).",
    ],
    whatItMeans: "At this hospital, a tumour close to the nipple did not clearly make robotic nipple-sparing mastectomy less safe in the first month. The study is too small to rule out real differences. In the matched groups, complications were recorded twice as often after robotic surgery as after conventional surgery, and that gap did not reach statistical significance. The study does not report whether cancer came back or how long women lived.",
    caveats: [
      "The study looked back at medical records, and women were not assigned to robotic or conventional surgery at random. The authors state that confounding cannot be excluded even after matching.",
      "After matching by type of surgery, the groups still differed in the incision used (around the areola in 3 of 53 robotic and 25 of 53 conventional operations, P < 0.001) and in the method of reconstruction (P = 0.029).",
      "Each matched group had 53 or 60 women, so a real difference in complications could be missed.",
      "The article reports no recurrence or survival results. The authors say follow-up after robotic surgery was too short for them.",
      "Complications were counted for 30 days only. The Methods say severity was graded by the Clavien–Dindo system, but the article reports no grades.",
      "If the frozen section found cancer under the nipple, the nipple was removed. The article does not say whether those women were still counted when nipple complications were compared.",
      "Two percentages printed in Table 5 do not match their counts: 249 of 266 is printed as 96.6% and 53 of 60 as 83.3%. The text gives 26.86% where Table 6 gives 16 of 60 (26.7%).",
      "The article does not say whether a chi-square test or Fisher's exact test produced each P value. Recalculated from the printed counts, each P value matches one of the two.",
      "All robotic operations used the Da Vinci SP system at one centre. Results may differ elsewhere.",
    ],
    studyLimitations: [
      { kind: "retrospective" }, { kind: "single-centre" },
      { kind: "small-sample", detail: "Sixty women with a tumour 1 cm or less from the nipple had robotic surgery." },
      { kind: "unblinded-or-unrandomized", detail: "Propensity score matching; incision and reconstruction method stayed unbalanced." },
      { kind: "short-follow-up", detail: "Complications to 30 days; no recurrence or survival results." },
    ],
  },
  {
    kind: "paper", id: "paper-li-irreversible-electroporation-breast-animal-study-j-transl-med-2016", asOf: "2026-12-18",
    name: "Percutaneous irreversible electroporation for breast tissue and breast cancer: safety, feasibility, skin effects and radiologic–pathologic correlation in an animal study",
    authors: "Li S, Chen F, Shen L, Zeng Q, Wu P.", journal: "Journal of Translational Medicine", year: 2016,
    doi: "10.1186/s12967-016-0993-7", pmid: "27495906", paperType: "translational", studyRole: "primary-report",
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4975887/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/27495906/" },
    ],
    cancers: ["breast-cancer"], technologies: ["irreversible-electroporation"],
    tldr: "In pigs and rabbits, researchers tested irreversible electroporation, which destroys tissue with short electrical pulses, on breast tissue and on tumours implanted in the breast. When the electrode was at least 5 mm from the skin, the skin was preserved. Closer than that, some animals had skin infection or damage. This was an animal study and does not show how the treatment performs in people.",
    summary: "Researchers at Sun Yat-sen University Cancer Center treated the breasts of six pigs with a NanoKnife system. Two more pigs had electrodes placed without any pulses. The team then treated four rabbits without tumours, placing electrodes 1 mm or 3 mm from the thin breast skin, and four rabbits that each had two implanted VX2 tumours. They followed the animals with imaging and examined tissue under the microscope for skin damage, cell death, scarring and regrowth of breast tissue.",
    cohorts: [
      { name: "Wuzhishan pigs", role: "study-cohort", n: 8, unit: "animals",
        description: "Six pigs had three left breasts each treated with irreversible electroporation, at a skin–electrode distance of 3 mm in one pig and 5 to 8 mm in five. Two pigs had sham treatment. Right breasts were untreated controls." },
      { name: "New Zealand rabbits without tumours", role: "study-cohort", n: 4, unit: "animals",
        description: "Eight sessions of irreversible electroporation: four ablation zones at a skin–electrode distance of 1 mm and four at 3 mm." },
      { name: "New Zealand rabbits with implanted VX2 breast tumours", role: "study-cohort", n: 4, unit: "animals",
        description: "Two tumours were implanted under the breast skin of each rabbit. Four tumours were removed on the third day for pathology and four were followed for at least 1 month." },
    ],
    preclinicalSafety: [
      { agent: "Irreversible electroporation (NanoKnife, two monopolar electrodes)", model: "Wuzhishan pig breast",
        readouts: ["Skin appearance", "Histopathology", "CT, MRI and ultrasound"], outcome: "mild-toxicity",
        finding: "At a skin–electrode distance of 3 mm, one of three breasts developed small suppurative skin foci, which healed. At 5 to 8 mm the skin reddened during treatment and recovered. No fibrous mass was detected over 3 months." },
      { agent: "Irreversible electroporation (NanoKnife, two monopolar electrodes)", model: "New Zealand rabbit breast without tumour",
        readouts: ["Skin appearance", "Histopathology"], outcome: "mild-toxicity",
        finding: "At 1 mm, one of four ablation zones developed a small purulent lesion and the other three had dry, yellow skin with hair loss. Skin and hair had recovered 3 weeks later. At 3 mm the four zones reddened briefly without damage to the skin's architecture." },
      { agent: "Irreversible electroporation (NanoKnife, two monopolar electrodes)", model: "New Zealand rabbit with implanted VX2 breast tumours",
        readouts: ["Skin appearance", "Contrast-enhanced ultrasound", "Elastosonography", "Histopathology"], outcome: "mild-toxicity",
        finding: "At 1 mm and at about 3 mm the skin over a treated tumour became infected or purulent. At 5 mm or more there was no skin ulceration, suppuration or hair loss. The article does not say how many tumours were treated at each distance." },
    ],
    endpoints: [
      { name: "Skin damage by distance between the electrode and the skin", endpointType: "preclinical" },
      { name: "Destruction of breast tissue and implanted tumour", endpointType: "preclinical", definition: "Assessed by contrast-enhanced ultrasound, histopathology and apoptosis staining." },
      { name: "Fibrosis, mass formation and regrowth of breast tissue", endpointType: "preclinical" },
    ],
    safetyReporting: { status: "qualitative", note: "Skin effects are described in the text with few counts. The Discussion reports two skin infections in the electrode tract without saying in which animals." },
    findings: [
      "None of the animals died during the procedure.",
      "In pigs, the skin over the breast changed colour during treatment and returned to normal. One of the three breasts treated with the electrode 3 mm from the skin developed small areas of pus after 2 weeks, which healed.",
      "In rabbits with the electrode 1 mm from the skin, one of four treated zones developed a small purulent lesion on the third day. At 3 mm, the four treated zones reddened briefly without damage to the skin's structure.",
      "In rabbits with implanted tumours, the skin was preserved when the electrode was 5 mm or more from the skin.",
      "By the third day, 100% of cells in the treated pig breast tissue were undergoing apoptosis. No apoptosis was detected in the sham-treated or untreated breasts.",
      "After treatment, the implanted tumours showed no contrast enhancement on ultrasound. Breast tissue regrew without massive fibrosis or a mass.",
      "The Discussion reports two cases of skin infection in the electrode tract.",
    ],
    whatItMeans: "These animal experiments suggest that irreversible electroporation can destroy breast tissue and an implanted tumour while leaving the skin intact, provided the electrode is not too close to the skin. Animals differ from people, and the authors say clinical trials are needed. This study is not evidence that the treatment works or is safe for breast cancer in people.",
    caveats: [
      "This was an animal study. Pig and rabbit breasts and skin differ from human ones, and the implanted VX2 tumour is a rabbit tumour, not human breast cancer.",
      "The numbers were very small: eight pigs and eight rabbits. The article gives few counts and no statistical tests.",
      "The abstract says a purulent skin lesion appeared several days after treatment in the pig treated at 3 mm. The Results say small suppurative foci appeared after 2 weeks.",
      "The Discussion describes pig skin treated at 1 or 3 mm. The Methods give pig distances of 3 mm and 5 to 8 mm; the 1 mm distance was used in rabbits.",
      "The Methods say the implanted tumours reached 1 to 1.5 cm after 1 week. The Results say 1 to 2 cm at 10 days.",
      "The article does not say how many tumours were treated at each distance from the skin.",
      "Tumours were followed for about 1 month, so the study cannot show whether a tumour would grow back later.",
    ],
    studyLimitations: [
      { kind: "preclinical-model-mismatch", detail: "Pig and rabbit breast, and an implanted rabbit VX2 tumour." },
      { kind: "small-sample", detail: "Eight pigs and eight rabbits." },
      { kind: "short-follow-up", detail: "Tumours followed for at least 1 month; pig breasts for 3 months." },
    ],
  },
];
