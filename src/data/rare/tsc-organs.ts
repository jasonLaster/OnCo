/**
 * Tuberous sclerosis complex outside the brain: the kidney, lung, heart, skin, eye, teeth, liver, pancreas and
 * bone, and the whole-body surveillance schedule. Rare-disease prototype round, 8 December 2026.
 *
 * There is no rare-disease kind and this file adds none. Every manifestation is a `term` record in a category the
 * repository already uses, which is how `li-fraumeni`, `vhl-disease` and the hereditary syndromes of
 * src/data/hereditary-gaps-2026-11.ts are held. The canonical syndrome record is `tuberous-sclerosis-complex`
 * (src/data/hereditary-gaps-2026-11.ts); nothing here redefines it, and every record links to it.
 *
 * What was read, and how:
 *  - The 2021 International TSC Consensus Conference recommendations (Northrup, Pediatric Neurology 2021, DOI
 *    resolved through Europe PMC to PMID 34399110). The published article is behind a subscription, so the
 *    surveillance and management tables were read from the TSC Alliance's own published PDF of the 2021
 *    recommendations (2021-Updated-TSC-DiagnosticCriteria-Surveillance-and-Management-Recommendations.pdf, MD5
 *    839059139cdca3c35e214b0e3c0f806b, read 8 December 2026) and cross-checked against the same table on the
 *    charity's "Surveillance and treatment" page. The PDF carries two recommendations the web table drops: the
 *    baseline blood pressure check and the annual renal function and blood pressure assessment.
 *  - The 2025 AACR paediatric surveillance update (Schultz, Clin Cancer Res 2025, 10.1158/1078-0432.ccr-24-1947,
 *    resolved through Crossref; abstract only).
 *  - For the lung: the ATS/JRS LAM clinical practice guidelines (McCormack 2016, Gupta 2017, abstracts), Cudzilo
 *    (Chest 2013) for prevalence by age in women with TSC, Ryu (Respir Medicine 2012) for men, and Szalai
 *    (Human Pathology 2026, abstract) for the PEComa classification and for MMPH.
 *  - Organ figures from open-access full text read through Europe PMC: Li (Neurology Genetics 2025, 1,300
 *    genetics-positive people in the TSC Alliance Natural History Database), Santorio (Orphanet Journal of Rare
 *    Diseases 2026, cardiac), Wabik (Journal of Clinical Medicine 2025, kidneys in children), Gemander (Clinical
 *    Kidney Journal 2026, the OSCAR angiomyolipoma cohort), Shekhda (Journal of the Endocrine Society 2026,
 *    pancreatic neuroendocrine tumours), Ahmad (Frontiers in Neurology 2026, review). Abstracts read for
 *    Sparling (JAAD 2007, mouth and teeth), Rowley (Br J Ophthalmol 2001, eyes), Boronat (Am J Med Genet 2001
 *    series, 2017) and Brakemeier (Scientific Reports 2018, bone).
 *
 * Not reached: GeneReviews (NCBI Bookshelf served a reCAPTCHA challenge to a plain request and was not worked
 * around) and the Orphanet disease page for ORPHA:805 (the page is rendered client side; the ORPHA code is cited
 * from the existing syndrome record, which took it from Orphadata product 3). Nothing in this file depends on
 * either.
 *
 * Deliberately absent: a `protocol` record for the surveillance schedule. See the SURVEILLANCE note below and the
 * round report; the schedule is a recurring, concurrent, age-conditioned timetable and `ProtocolSchema` holds an
 * ordered list of steps with no interval, age or organ field.
 */
import type { PaperInput, TermInput } from "@/lib/schema";

const asOf = "2026-12-08";
const W = (s: string) => `https://en.wikipedia.org/wiki/${s}`;
const DOI = (label: string, doi: string) => ({ label, url: `https://doi.org/${doi}` });
const doi = (d: string, label: string) => ({ label, url: `https://doi.org/${d}` });
const pubmed = (p: string) => ({ label: `PubMed ${p}`, url: `https://pubmed.ncbi.nlm.nih.gov/${p}/` });

const TSC = "tuberous-sclerosis-complex";

/* The sources, each written once. */
const NORTHRUP_2021 = DOI("Northrup, Pediatr Neurol 2021: updated international TSC diagnostic criteria and surveillance and management recommendations", "10.1016/j.pediatrneurol.2021.07.011");
const NORTHRUP_2021_PDF = { label: "TSC Alliance: 2021 Tuberous Sclerosis Complex Diagnostic Criteria, Surveillance and Management Recommendations (PDF of the consensus tables)", url: "https://www.tscalliance.org/wp-content/uploads/2022/09/2021-Updated-TSC-DiagnosticCriteria-Surveillance-and-Management-Recommendations.pdf" };
const TSA_SURVEILLANCE = { label: "TSC Alliance: surveillance and treatment (the 2021 recommendations as a table, reviewed November 2023)", url: "https://www.tscalliance.org/about-tsc/surveillance-and-treatment/" };
const TSA_MANAGEMENT = { label: "TSC Alliance: surveillance and management across the lifespan (reviewed November 2023)", url: "https://www.tscalliance.org/navigating-tsc/navigating-life-stages/surveillance-management/" };
const AACR_2025 = DOI("Schultz, Clin Cancer Res 2025: update on paediatric surveillance recommendations for PTEN hamartoma tumour syndrome, DICER1-related tumour predisposition and tuberous sclerosis complex", "10.1158/1078-0432.ccr-24-1947");
const LI_2025 = DOI("Li, Neurol Genet 2025: diagnostic accuracy of clinical manifestations in identifying people with tuberous sclerosis complex", "10.1212/nxg.0000000000200275");
const AHMAD_2026 = DOI("Ahmad, Front Neurol 2026: tuberous sclerosis complex, molecular pathogenesis, multidisciplinary management and future therapy", "10.3389/fneur.2026.2000365");
const WABIK_2025 = DOI("Wabik, J Clin Med 2025: kidneys in children with tuberous sclerosis complex, an up-to-date review", "10.3390/jcm14217805");
const GEMANDER_2026 = DOI("Gemander, Clin Kidney J 2026: real-world management of TSC-associated renal angiomyolipomas, the impact of mTOR inhibitors (OSCAR cohort)", "10.1093/ckj/sfag072");
const ATS_LAM_2016 = DOI("McCormack, Am J Respir Crit Care Med 2016: official ATS/JRS clinical practice guidelines, lymphangioleiomyomatosis diagnosis and management", "10.1164/rccm.201607-1384ST");
const ATS_LAM_2017 = DOI("Gupta, Am J Respir Crit Care Med 2017: ATS/JRS guideline on high-resolution CT, transbronchial lung biopsy and pleural disease management in LAM", "10.1164/rccm.201709-1965st");
const CUDZILO_2013 = DOI("Cudzilo, Chest 2013: lymphangioleiomyomatosis screening in women with tuberous sclerosis", "10.1378/chest.12-2813");
const RYU_2012 = DOI("Ryu, Respir Med 2012: cystic lung disease is not uncommon in men with tuberous sclerosis complex", "10.1016/j.rmed.2012.07.007");
const SZALAI_2026 = DOI("Szalai, Hum Pathol 2026: TSC gene-associated lesions of the lung", "10.1016/j.humpath.2026.106173");
const SANTORIO_2026 = DOI("Santorio, Orphanet J Rare Dis 2026: evolution of long-term cardiac tumours in patients with tuberous sclerosis", "10.1186/s13023-026-04302-9");
const SPARLING_2007 = DOI("Sparling, J Am Acad Dermatol 2007: oral findings in 58 adults with tuberous sclerosis complex", "10.1016/j.jaad.2006.11.019");
const ROWLEY_2001 = DOI("Rowley, Br J Ophthalmol 2001: ophthalmic manifestations of tuberous sclerosis, a population based study", "10.1136/bjo.85.4.420");
const BORONAT_2017 = DOI("Boronat, Am J Med Genet A 2017: sclerotic bone lesions in tuberous sclerosis complex, a genotype-phenotype study", "10.1002/ajmg.a.38260");
const BRAKEMEIER_2018 = DOI("Brakemeier, Sci Rep 2018: sclerotic bone lesions as a potential imaging biomarker for the diagnosis of tuberous sclerosis complex", "10.1038/s41598-018-19399-7");
const SHEKHDA_2026 = DOI("Shekhda, J Endocr Soc 2026: pancreatic neuroendocrine tumours in patients with tuberous sclerosis, a multicentre study and systematic review", "10.1210/jendso/bvag178");

/* The paper ids written below, so the term records can name them without repeating the string. */
const P_LAM_GUIDELINE = "paper-mccormack-lam-diagnosis-management-am-j-respir-crit-care-med-2016";
const P_LAM_SCREENING = "paper-cudzilo-lam-screening-tsc-women-chest-2013";
const P_ORAL = "paper-sparling-oral-findings-tsc-j-am-acad-dermatol-2007";
const P_BONE = "paper-boronat-sclerotic-bone-lesions-tsc-am-j-med-genet-2017";
const P_PNET = "paper-shekhda-tsc-pancreatic-neuroendocrine-tumours-j-endocr-soc-2026";
const P_CARDIAC = "paper-santorio-cardiac-tumours-tsc-orphanet-j-rare-dis-2026";
const P_EYE = "paper-rowley-tsc-ophthalmic-manifestations-br-j-ophthalmol-2001";
const P_SENSITIVITY = "paper-li-tsc-manifestation-sensitivity-neurol-genet-2025";
const P_AML_MTOR = "paper-gemander-tsc-angiomyolipoma-mtor-inhibitors-clin-kidney-j-2026";

const term = (x: Omit<TermInput, "kind" | "asOf">): TermInput => ({
  kind: "term", asOf, ...x,
  tags: ["rare-disease", "tsc", ...(x.tags ?? [])],
  terms: [TSC, ...(x.terms ?? [])],
  targets: ["tsc1", "tsc2", ...(x.targets ?? [])],
});

const paper = (x: Omit<PaperInput, "kind" | "asOf">): PaperInput => ({ kind: "paper", asOf, ...x, tags: ["rare-disease", "tsc", ...(x.tags ?? [])], terms: [TSC, ...(x.terms ?? [])] });

/* ------------------------------------------------------------------ kidney */

export const tscKidneyTerms: TermInput[] = [
  term({
    id: "tsc-renal-angiomyolipoma", name: "Renal angiomyolipoma in tuberous sclerosis complex",
    category: "Pathology", tags: ["kidney"],
    aka: ["TSC renal angiomyolipoma", "TSC-AML", "renal AML in TSC", "kidney angiomyolipoma", "TSC angiomyolipoma"],
    wikipedia: W("Angiomyolipoma"),
    tldr: "An angiomyolipoma is a non-cancerous kidney growth made of blood vessels, muscle and fat. About half of people with tuberous sclerosis complex have them, usually several in both kidneys. They matter because they can bleed, and because they slowly take the place of working kidney tissue.",
    summary: "The commonest kidney lesion in TSC and, with the cysts beside it, the main reason kidney disease is the leading cause of death in adults with the condition. Two or more renal angiomyolipomas are a major diagnostic criterion. In the TSC Alliance Natural History Database 646 of 1,244 people with a pathogenic TSC1 or TSC2 variant had one, 51.9 per cent (95% CI 49.2 to 54.7, Li 2025); a paediatric review puts kidney involvement at about 80 per cent of children, with angiomyolipomas in 70 to 80 per cent (Wabik 2025).\n\nHistologically it is a PEComa-family tumour: thick-walled eccentric vessels, spindle cells with smooth-muscle and melanocytic features that stain for HMB-45 and Melan-A, and mature fat. Up to 5 per cent contain so little fat that imaging cannot call them, and 25 to 30 per cent are fat-poor enough to be missed on ultrasound, which is why MRI is the recommended test (Wabik 2025). The epithelioid variant can look like renal cell carcinoma on both imaging and histology. Growth accelerates through childhood and adolescence: about 1.03 mm a year between 5 and 9, 2.29 mm between 9 and 14 and 2.82 mm between 15 and 19 (Wabik 2025). Oestrogen and progesterone receptors on the tumour are the reason puberty, pregnancy and hormone treatment can speed growth.\n\nThe bleeding risk rises with size and with intralesional aneurysms larger than 5 mm. The 2021 consensus sets the treatment thresholds: \"Embolization followed by corticosteroids is first-line therapy for angiomyolipoma presenting with acute hemorrhage. Nephrectomy is to be avoided.\" and, for an asymptomatic growing lesion over 3 cm across, an mTOR inhibitor first, with selective embolisation or kidney-sparing resection as second line. In the French OSCAR study, 11 of 96 adults with TSC had a total of 22 bleeds during an average of 7.23 years of follow-up. Among the 39 who started an mTOR inhibitor, the rate of bleeding fell from 0.061 to 0.0067 episodes per patient-year and the rate of embolisation from 0.197 to 0.020 sessions per patient-year. The study compared the same people before and after they started treatment. Of the 57 who never started it, nearly half had high-risk growths on their last scans (Gemander 2026).",
    notes: [
      "Surveillance, from the 2021 consensus: MRI of the abdomen at diagnosis to find angiomyolipomas and cysts, then MRI every one to three years for life, with renal function (including GFR) and blood pressure checked at least annually.",
      "The 3 cm threshold is the consensus trigger for drug treatment. Other groups use a size over 3.5 cm or an aneurysm over 5 mm to define a lesion at high risk of bleeding (Gemander 2026), and a paediatric review reports surgery criteria of symptoms, a size over 4 cm or suspected malignancy, with aggressive behaviour suggested by absent fat, clear epithelial histology, a size over 7 cm and intravascular necrosis (Wabik 2025). The thresholds are not interchangeable and no trial has compared them.",
      "`pecoma` is the cancer record for the PEComa family and already names angiomyolipoma and lymphangioleiomyomatosis among its other names. This record is the TSC manifestation, not a second PEComa record.",
      "The OSCAR figures are observational. The authors say residual confounding by indication and by time-varying severity remains possible.",
    ],
    cancers: ["pecoma"], drugs: ["everolimus", "sirolimus"], technologies: ["mri", "ct", "ultrasound", "active-surveillance"],
    keyPapers: [P_AML_MTOR, P_SENSITIVITY], related: ["tsc-renal-cysts", "tsc-renal-cell-carcinoma", "tsc-kidney-function-and-blood-pressure", "tsc-surveillance-schedule", "tsc-hepatic-angiomyolipoma"],
    terms: ["nephrectomy", "biopsy", "histology", "hereditary-cancer-syndromes"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, GEMANDER_2026, WABIK_2025, LI_2025, AACR_2025],
  }),

  term({
    id: "tsc-renal-cysts", name: "Renal cysts in tuberous sclerosis complex",
    category: "Clinical", tags: ["kidney"],
    aka: ["TSC renal cysts", "TSC kidney cysts", "multiple renal cysts in TSC", "TSC2 PKD1 contiguous gene syndrome", "TSC polycystic kidney disease"],
    tldr: "Fluid-filled sacs in the kidneys are common in tuberous sclerosis complex, and multiple cysts count towards the diagnosis. Most cause no trouble. A small number of people have a gene change that takes in the neighbouring polycystic kidney disease gene as well, and their kidneys fail early.",
    summary: "Multiple renal cysts are a minor diagnostic criterion. They appear from infancy and increase in size and number with age; a paediatric review reports cysts in about 50 per cent of children with TSC overall and about 40 per cent of those under five (Wabik 2025). Cysts can arise anywhere along the nephron, from microscopic glomerular and cortical lesions to a polycystic appearance. Bissler and Kingswood proposed five patterns, three of them (microcystic, polycystic, medullary polycystic) associated with worse outcomes and two (focal cystic, cortical cystic) with less (cited in Wabik 2025). Simple TSC cysts are usually silent; complications are infection, bleeding, pain, hypertension and loss of kidney function.\n\nTSC2 sits beside PKD1 on 16p13.3, tail to tail and slightly overlapping. In 2 to 3 per cent of people with TSC a large deletion takes out the 3-prime end of TSC2 and reaches into PKD1, giving the TSC2/PKD1 contiguous gene syndrome: the usual features of TSC plus severe, early polycystic kidney disease that almost always progresses to end-stage kidney failure. Enlarged, cystic kidneys with hypertension in an infant or young child with TSC should raise it, and in milder cases only genetic testing separates it from a polycystic TSC phenotype. Because the TSC2 deletion also predisposes to renal masses, imaging in this group should follow the TSC schedule rather than the looser schedule used in autosomal dominant polycystic kidney disease (Wabik 2025).\n\nMalignant change in a cyst is possible: calcification, wall thickening or septal enhancement are the features that raise it. The Bosniak classification was built on sporadic cysts in moderate-risk adults, has not been validated in children or in TSC, and in a population with many cysts and many fat-poor angiomyolipomas it can push a benign lesion towards surgery (Wabik 2025).",
    notes: [
      "Surveillance is the same MRI of the abdomen that watches the angiomyolipomas: one at diagnosis, then every one to three years for life (2021 consensus).",
      "Tolvaptan is licensed for autosomal dominant polycystic kidney disease. There are no data on its use in people with TSC and a heavy cyst burden (Wabik 2025).",
      "The 2 to 3 per cent figure for the contiguous gene syndrome is as Wabik 2025 reports it; the same review also writes \"Approximately 2% of individuals with TSC also have PKD\" in its introduction.",
    ],
    technologies: ["mri", "ultrasound", "ct", "germline-testing"],
    keyPapers: [P_SENSITIVITY], related: ["tsc-renal-angiomyolipoma", "tsc-kidney-function-and-blood-pressure", "tsc-surveillance-schedule"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, WABIK_2025, LI_2025],
  }),

  term({
    id: "tsc-renal-cell-carcinoma", name: "Renal cell carcinoma in tuberous sclerosis complex",
    category: "Pathology", tags: ["kidney", "cancer"],
    aka: ["TSC renal cell carcinoma", "TSC RCC", "kidney cancer in TSC"],
    tldr: "Kidney cancer is uncommon in tuberous sclerosis complex, affecting roughly 2 to 5 people in 100, but it arrives about 25 years earlier than in the general population and often in both kidneys at once. It is the reason a growing kidney lesion that has no fat in it is looked at carefully rather than watched.",
    summary: "Renal cell carcinoma occurs in about 2 to 5 per cent of people with TSC. The median age at diagnosis is around 28 years against about 53 in the general population, incidence rises with age and children are affected; the course is described as relatively indolent, there is a female predominance of about 2 to 1 (the reverse of the general population) and the tumours tend to be multifocal and bilateral. TSC1 variants are over-represented compared with the TSC population as a whole (Wabik 2025). The existing syndrome record gives a mean onset of 36 years from the 2025 AACR update; the two figures come from different series and are not reconciled here.\n\nThe diagnostic problem is separating carcinoma from a fat-poor or epithelioid angiomyolipoma, which can mimic it on imaging and on histology. Fat-poor angiomyolipomas tend to grow more slowly, under about 5 mm a year, and do not compress neighbouring structures. ERKNet's recommendations for kidney involvement in TSC suggest biopsy of a fat-poor angiomyolipoma growing at 5 mm a year or more, or not responding to an mTOR inhibitor, with surgery where carcinoma is confirmed on histology (cited in Wabik 2025). Tyburczy and colleagues showed that carcinomas in TSC arise independently of the other kidney lesions, through a second hit in TSC2 (cited in Wabik 2025).\n\nIn the OSCAR cohort of 96 adults, one of six renal operations was for cancer and one of three deaths was from a metastatic epithelioid angiomyolipoma (Gemander 2026).",
    notes: [
      "This record is the TSC manifestation. `rcc` is the cancer record for renal cell carcinoma and is not redefined here.",
      "There is no separate surveillance recommendation for carcinoma in the 2021 consensus. It is found on the abdominal MRI that watches the angiomyolipomas and cysts, which is one reason the consensus prefers MRI to ultrasound.",
      "Not verified: whether the 2 to 5 per cent figure and the median age of 28 come from the same series. The review cites them to different references and neither was read directly.",
    ],
    cancers: ["rcc", "pecoma"], technologies: ["mri", "ct", "germline-testing"],
    keyPapers: [P_AML_MTOR], related: ["tsc-renal-angiomyolipoma", "tsc-renal-cysts", "tsc-surveillance-schedule"],
    terms: ["nephrectomy", "biopsy", "histology", "hereditary-cancer-syndromes"],
    links: [NORTHRUP_2021, WABIK_2025, GEMANDER_2026, AACR_2025],
  }),

  term({
    id: "tsc-kidney-function-and-blood-pressure", name: "Kidney function and blood pressure in tuberous sclerosis complex",
    category: "Clinical", tags: ["kidney"],
    aka: ["TSC chronic kidney disease", "chronic kidney disease in TSC", "hypertension in tuberous sclerosis complex", "TSC renal function"],
    tldr: "Kidney problems are the main cause of death in adults with tuberous sclerosis complex, and they build up slowly rather than arriving suddenly. That is why blood pressure and a blood test of kidney function are checked at least once a year, alongside the scans.",
    summary: "Kidney disease is the leading cause of morbidity and of death in adults with TSC (Santorio 2026, Gemander 2026). It is cumulative: growing angiomyolipomas and cysts replace working tissue, bleeding and repeated embolisation cost more of it, and nephrectomy costs the most, which is why the 2021 consensus says nephrectomy is to be avoided. Hypertension is commoner than in the general population and rises with age, peaking in the fifth decade; in children reported prevalence runs from 5.7 per cent in the TOSCA registry to 23 per cent in a Belgian multicentre study (Wabik 2025).\n\nThe 2021 consensus puts two non-imaging items in the kidney row: at diagnosis, screen for hypertension with an accurate blood pressure and evaluate renal function by determining the glomerular filtration rate; thereafter, \"Assess renal function including determination of glomerular filtration rate and blood pressure at least annually.\" A paediatric review adds proteinuria and cystatin C to the annual assessment and more frequent review where function or blood pressure is abnormal (Wabik 2025).\n\nEnd-stage kidney failure is uncommon but real. Three of the 96 adults in the OSCAR cohort reached dialysis (one with a PKD1/TSC2 deletion, two with TSC2 variants) and two of those went on to transplant (Gemander 2026).",
    notes: [
      "This is the part of the surveillance schedule that needs no scanner, and the part a yearly appointment can lose. The TSC Alliance's own lifespan pages put diet, exercise and blood pressure control alongside the imaging.",
      "There is no TSC-specific blood pressure target in the 2021 consensus. The recommendation is to assess, not to treat to a number.",
    ],
    technologies: ["mri"], keyPapers: [P_AML_MTOR],
    related: ["tsc-renal-angiomyolipoma", "tsc-renal-cysts", "tsc-renal-cell-carcinoma", "tsc-surveillance-schedule"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, WABIK_2025, GEMANDER_2026, TSA_MANAGEMENT],
  }),
];

/* -------------------------------------------------------------------- lung */

export const tscLungTerms: TermInput[] = [
  term({
    id: "tsc-lymphangioleiomyomatosis", name: "Lymphangioleiomyomatosis in tuberous sclerosis complex (TSC-LAM)",
    category: "Pathology", tags: ["lung"],
    aka: ["TSC-LAM", "LAM", "lymphangioleiomyomatosis", "lymphangiomyomatosis", "pulmonary LAM in TSC"],
    wikipedia: W("Lymphangioleiomyomatosis"),
    tldr: "Lymphangioleiomyomatosis is a lung condition in which smooth muscle cells grow and leave the lung full of thin-walled holes called cysts. It affects mainly women with tuberous sclerosis complex and becomes commoner with age. It can cause breathlessness or a collapsed lung, and a tablet called sirolimus slows it.",
    summary: "LAM is now classed as a PEComa-type neoplasm: immature smooth-muscle cells proliferate and destroy lung tissue cystically (Szalai 2026). It occurs in TSC and sporadically, the sporadic form almost only in women. It is a major diagnostic criterion for TSC, though LAM and angiomyolipomas together, with nothing else, do not make a definite diagnosis.\n\nPrevalence is age-dependent in women. Of 101 women with TSC aged 15 or over whose first chest CT was reviewed at one centre, 48 (47.5 per cent) met the cyst criteria for TSC-LAM; risk rose about 8 per cent a year, from 27 per cent under 21 to 81 per cent over 40. Among those with LAM and no symptoms, 84 per cent had cysts visible in the single slice at the level of the carina; 63 per cent eventually developed lung symptoms and 12.5 per cent died from LAM (Cudzilo 2013, a referral population). In the TSC Alliance database, where only 165 of 1,300 had the data, 55 had pulmonary LAM, 33.3 per cent (95% CI 26.6 to 40.8, Li 2025). Men are affected more often than was once thought: cystic lung disease, defined as four or more cysts, was present in 11 of 29 men with TSC on CT, 38 per cent, mean age 46.3 years, and none of them had had a pneumothorax or a chylothorax (Ryu 2012).\n\nThe ATS/JRS guidelines (McCormack 2016) recommend sirolimus and VEGF-D testing, and recommend against doxycycline and hormonal therapy. The 2017 instalment adds conditional recommendations: against diagnosing LAM from characteristic CT cysts alone in a woman with no other confirmatory feature, for considering transbronchial lung biopsy as a diagnostic tool, for pleurodesis after a first pneumothorax rather than waiting for a recurrence, and against treating pleurodesis as a reason to exclude someone from lung transplantation (Gupta 2017).",
    notes: [
      "Screening, from the 2021 consensus: ask every adult at each visit about smoking, occupational exposure, connective tissue disease symptoms, chyle leak, breathlessness, cough and spontaneous pneumothorax; a baseline chest CT in all women and in men with symptoms from the age of 18; for a woman whose screening CT was clear and who stays well, high-resolution CT every five years through menopause, low-dose protocols preferred.",
      "Once cysts consistent with LAM are seen: baseline lung function tests and a six-minute walk test, a repeat high-resolution CT after one to three years and then case by case at least every five years, and lung function at least annually, more often if it is falling quickly or treatment response is being watched.",
      "The 2021 consensus treatment thresholds for an mTOR inhibitor in LAM are an FEV1 below 70 per cent predicted, physiological evidence of substantial disease burden, rapid decline of more than 90 ml a year in FEV1, or problematic chylous effusions. Patients should be counselled about pregnancy and oestrogen, and advised against tobacco smoke.",
      "The consensus advises an annual VEGF-D measurement for people who cannot do reliable lung function tests, as a way of checking that the mTOR pathway is being suppressed.",
      "Cudzilo 2013 is a single referral centre, which the authors say is likely to overstate morbidity and mortality for the whole TSC population.",
    ],
    cancers: ["pecoma"], drugs: ["sirolimus", "everolimus"], technologies: ["ct", "mri"],
    keyPapers: [P_LAM_GUIDELINE, P_LAM_SCREENING, P_SENSITIVITY],
    related: ["tsc-multifocal-micronodular-pneumocyte-hyperplasia", "tsc-renal-angiomyolipoma", "tsc-surveillance-schedule"],
    terms: ["hereditary-cancer-syndromes", "biopsy"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, ATS_LAM_2016, ATS_LAM_2017, CUDZILO_2013, RYU_2012, SZALAI_2026, LI_2025],
  }),

  term({
    id: "tsc-multifocal-micronodular-pneumocyte-hyperplasia", name: "Multifocal micronodular pneumocyte hyperplasia (MMPH)",
    category: "Pathology", tags: ["lung"],
    aka: ["MMPH", "multifocal micronodular pneumocyte hyperplasia in TSC", "micronodular pneumocyte hyperplasia"],
    tldr: "This is the other lung finding in tuberous sclerosis complex: many tiny nodules made of the cells that line the air sacs. Unlike the cystic lung disease, it affects men and women equally and usually does nothing. It matters because on a scan it can be mistaken for early lung cancer.",
    summary: "MMPH is a TSC gene-associated lung lesion distinct from LAM: multiple small nodules of hyperplastic type II pneumocytes, which appear on CT as scattered ground-glass or solid micronodules. Szalai and colleagues group it with LAM and non-LAM PEComa (clear cell sugar tumour) as the TSC-associated lesions of the lung, and state that \"While MMPH may not be progressive or require clinical treatment, it might require differentiation from atypical adenomatous hyperplasia or lepidic adenocarcinoma of the lung.\" (Hum Pathology 2026). It occurs in both sexes, which is what separates it clinically from LAM, and it is listed among the pulmonary manifestations of TSC alongside LAM in the paediatric kidney review's survey of organ involvement (Wabik 2025).",
    notes: [
      "The 2021 consensus lung recommendations do not name MMPH. There is no screening interval for it and no treatment recommendation; it is found on the chest CT done to screen for LAM.",
      "Not verified: how common MMPH is in TSC. No prevalence figure from a cohort was read in this round, only the pathology review's qualitative account. A named gap rather than a borrowed number.",
    ],
    cancers: ["pecoma"], technologies: ["ct"],
    related: ["tsc-lymphangioleiomyomatosis", "tsc-surveillance-schedule"], terms: ["histology", "biopsy"],
    links: [SZALAI_2026, WABIK_2025, NORTHRUP_2021_PDF],
  }),
];

/* ------------------------------------------------------------------- heart */

export const tscHeartTerms: TermInput[] = [
  term({
    id: "tsc-cardiac-rhabdomyoma", name: "Cardiac rhabdomyoma in tuberous sclerosis complex",
    category: "Clinical", tags: ["heart"],
    aka: ["TSC cardiac rhabdomyoma", "cardiac rhabdomyoma", "heart rhabdomyoma", "fetal cardiac rhabdomyoma"],
    wikipedia: W("Cardiac_rhabdomyoma"),
    tldr: "A rhabdomyoma is a non-cancerous muscle growth in the heart. It is often the first sign of tuberous sclerosis complex, sometimes seen on a pregnancy scan, and it usually shrinks on its own in the first years of life. What can persist is an irregular heartbeat, which is why a heart tracing is repeated through adult life.",
    summary: "A cardiac rhabdomyoma is a major diagnostic criterion and the manifestation that most often brings TSC to attention before birth. It was present in 683 of 1,214 people with genetically proven TSC in the TSC Alliance database, 56.2 per cent (95% CI 53.4 to 59.0, Li 2025); other series report 34.3 to 48 per cent, and 51 to 86 per cent of all cardiac rhabdomyomas are thought to be associated with TSC (figures collected in Santorio 2026). The tumours develop between about the 20th and 30th weeks of gestation, are multiple in about 90 per cent of cases, sit in the right and left ventricles in roughly equal measure, and are commoner with TSC2 variants. Most regress during the first year and are seen less often after two. In children under ten they are the commonest cause of death in TSC (Santorio 2026).\n\nSão Paulo followed 69 people with TSC, 42 of whom had a cardiac tumour (41 rhabdomyomas, one pericardial lipoma), by serial echocardiography. Incomplete regression was the commonest outcome, 76.2 per cent, with complete regression in 16.7 per cent, growth in one patient and a stable tumour in one. Arrhythmia occurred at some point in 21.4 per cent: supraventricular tachycardia 16.7 per cent, ventricular tachycardia 7.2 per cent, Wolff-Parkinson-White syndrome 9.5 per cent. Three patients had catheter ablation, one had surgery and died afterwards of a refractory arrhythmia; nobody needed a transplant or a defibrillator. Overall mortality in the cohort was 8.06 per cent, the same in those with and without cardiac tumours (Santorio 2026).\n\nMost rhabdomyomas need no treatment. Surgery is for tumours causing severe haemodynamic compromise or refractory arrhythmia, and mTOR inhibitors can be used in symptomatic patients to delay or avoid it.",
    notes: [
      "Surveillance, from the 2021 consensus: consider fetal echocardiography where a prenatal ultrasound shows rhabdomyomas, to find the babies at high risk of heart failure after delivery; an echocardiogram at diagnosis in paediatric patients, especially under three; an electrocardiogram at all ages to look for conduction defects. Afterwards, an echocardiogram every one to three years in asymptomatic children until regression is documented, and an electrocardiogram every three to five years in asymptomatic patients of any age.",
      "The echocardiogram has an end point and the electrocardiogram does not. Regression closes the scan; the risk of a conduction defect does not close, so the tracing continues for life. That asymmetry is the clearest case in the schedule for a per-organ stop rule.",
      "Because rhabdomyomas regress, a heart scan is a good way to look for TSC in a young child of an affected parent and a poor one in an adult. Adding cardiac findings to skin and brain findings raised the sensitivity for identifying TSC in a relative from 98.7 to 99.5 per cent (Li 2025).",
      "The São Paulo centre has no maternity service, so the cohort starts after the newborn period and its 2.4 per cent mortality is not comparable with the 17.4 per cent reported in a Brazilian fetal cohort, where 72.7 per cent of deaths were prenatal or early postnatal (both figures as given in Santorio 2026).",
    ],
    drugs: ["everolimus", "sirolimus"], technologies: ["ultrasound", "mri"],
    keyPapers: [P_CARDIAC, P_SENSITIVITY], related: ["tsc-surveillance-schedule"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, SANTORIO_2026, LI_2025, AACR_2025],
  }),
];

/* -------------------------------------------------------------------- skin */

export const tscSkinTerms: TermInput[] = [
  term({
    id: "tsc-hypomelanotic-macules", name: "Hypomelanotic macules in tuberous sclerosis complex",
    category: "Clinical", tags: ["skin"],
    aka: ["hypomelanotic macules", "ash-leaf spots", "ash leaf spot", "white patches in TSC", "hypopigmented macules in TSC"],
    tldr: "These are pale patches of skin, lighter than the skin around them, often shaped a little like a leaf. They are usually there at birth or appear in the first months, they are the commonest skin sign of tuberous sclerosis complex, and they cause no harm.",
    summary: "Three or more hypomelanotic macules at least 5 mm across are a major diagnostic criterion. They are the commonest and usually the earliest manifestation: present in 1,031 of 1,242 people with genetically proven TSC, 83.0 per cent (95% CI 80.8 to 85.0, Li 2025), and reported at over 90 per cent in reviews (Ahmad 2026, Santorio 2026). They are typically detectable at birth or in early infancy, which makes them one of the first things a dermatological examination looks for when TSC is suspected in a newborn or in a relative.\n\nThey need no treatment. The 2021 consensus asks for a detailed dermatological examination at diagnosis, annual skin examinations in children, and ongoing education about sun protection; close surveillance and intervention are for lesions that change quickly in size or number, interfere with function, hurt, bleed or get in the way of social life.",
    notes: [
      "Pale patches are harder to see on some skin tones in ordinary light, and a Wood's lamp is the usual way to bring them out. The consensus does not name the lamp, so this is practice rather than a cited recommendation.",
      "A skin examination plus a brain MRI was enough to reach a negative predictive value above 98 per cent for ruling TSC out in a relative (Li 2025), which is the clearest argument for how much the skin signs are worth.",
    ],
    related: ["tsc-confetti-skin-lesions", "tsc-facial-angiofibroma", "tsc-surveillance-schedule"], keyPapers: [P_SENSITIVITY],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, LI_2025, AHMAD_2026],
  }),

  term({
    id: "tsc-facial-angiofibroma", name: "Facial angiofibroma and fibrous cephalic plaque in tuberous sclerosis complex",
    category: "Clinical", tags: ["skin"],
    aka: ["facial angiofibroma", "facial angiofibromas", "adenoma sebaceum", "fibrous cephalic plaque", "forehead plaque in TSC"],
    wikipedia: W("Angiofibroma"),
    tldr: "Facial angiofibromas are small red or skin-coloured bumps that grow across the nose and cheeks, usually starting in childhood. They can bleed, hurt or block the nose, and they are the feature people most often want treated because of how visible they are. A rapamycin gel is the first thing tried.",
    summary: "Three or more angiofibromas, or a fibrous cephalic plaque, make up one major diagnostic criterion; the plaque is a firm raised patch, usually on the forehead or scalp, and may be present at birth. Angiofibromas were present in 834 of 1,253 people with genetically proven TSC, 66.6 per cent (95% CI 63.9 to 69.1), and the plaque in 262 of 1,216, 21.5 per cent (95% CI 19.3 to 23.9, Li 2025); a review puts angiofibromas at over 75 per cent by late childhood (Ahmad 2026). They appear as erythematous papules in a malar distribution, grow through childhood and adolescence and keep growing in adult life. The harms are bleeding, pain, rarely nasal airway obstruction, and the psychosocial weight of a visible facial difference.\n\nThe 2021 consensus sets the approach by shape rather than by size: \"For flat or minimally elevated lesions, topical mTOR inhibitor treatment is recommended.\", watching for improvement over several months, and for protuberant lesions consider surgical approaches such as excision or lasers. A topical rapamycin gel was approved in the United States in 2022 for facial angiofibromas in TSC (TSC Alliance).",
    notes: [
      "Surveillance, from the 2021 consensus: a detailed dermatological examination at diagnosis; annual skin examinations for children; in adults the interval depends on which skin manifestation is present, with close surveillance for lesions that change rapidly in size or number, interfere with function, cause pain or bleeding, or inhibit social interactions.",
      "The skin row is the one place in the schedule where the consensus declines to give an adult interval at all, and says instead that it depends on the manifestation. Any structured version of the schedule has to be able to hold that.",
      "The fibrous cephalic plaque is paired with angiofibromas in the diagnostic criteria, so it is held here rather than in a record of its own.",
    ],
    drugs: ["sirolimus", "everolimus"], related: ["tsc-hypomelanotic-macules", "tsc-shagreen-patch", "tsc-ungual-fibroma", "tsc-surveillance-schedule"],
    keyPapers: [P_SENSITIVITY],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, TSA_MANAGEMENT, LI_2025, AHMAD_2026],
  }),

  term({
    id: "tsc-shagreen-patch", name: "Shagreen patch in tuberous sclerosis complex",
    category: "Clinical", tags: ["skin"],
    aka: ["shagreen patch", "shagreen patches", "connective tissue naevus in TSC", "collagenoma in TSC", "leathery patch in TSC"],
    tldr: "A shagreen patch is an area of thickened, slightly raised skin with the texture of orange peel or pigskin, most often on the lower back. It is a connective tissue growth, it is harmless, and it is one of the signs that counts towards a diagnosis of tuberous sclerosis complex.",
    summary: "A shagreen patch is a major diagnostic criterion: a connective tissue naevus, typically on the lower back or flank, with a dimpled or leathery surface. It was present in 498 of 1,234 people with genetically proven TSC, 40.4 per cent (95% CI 37.7 to 43.1, Li 2025); reviews give about 50 per cent (Ahmad 2026). It needs no treatment and is picked up by the skin examination that the 2021 consensus asks for at diagnosis and annually in childhood.\n\nIt can be the only skin sign. A 2026 case report describes mosaic TSC confirmed genetically in a person whose sole cutaneous manifestation was a shagreen patch (J Am Acad Dermatol Case Reports 2026), which is the practical reason a single patch is worth examining properly rather than noting in passing.",
    notes: [
      "Not verified: the single case report of isolated shagreen patch in mosaic TSC was found in a Europe PMC title search and only its title was read, not its text. It supports the statement that this can be the only skin sign and nothing more precise.",
    ],
    related: ["tsc-hypomelanotic-macules", "tsc-facial-angiofibroma", "tsc-surveillance-schedule"], keyPapers: [P_SENSITIVITY],
    links: [NORTHRUP_2021_PDF, LI_2025, AHMAD_2026, { label: "JAAD Case Reports 2026: a case of confirmed mosaic tuberous sclerosis complex with isolated shagreen patch as the sole cutaneous manifestation", url: "https://doi.org/10.1016/j.jdcr.2025.10.032" }],
  }),

  term({
    id: "tsc-ungual-fibroma", name: "Ungual and periungual fibroma in tuberous sclerosis complex",
    category: "Clinical", tags: ["skin"],
    aka: ["ungual fibroma", "ungual fibromas", "periungual fibroma", "Koenen tumour", "Koenen tumor", "nail fibroma in TSC"],
    tldr: "These are small firm growths that come up beside or under a fingernail or toenail, usually from the teenage years onwards. They can deform the nail, catch on things and hurt. A dermatologist can remove the ones that are a nuisance.",
    summary: "Two or more ungual fibromas (Koenen tumours) are a major diagnostic criterion. They were present in 220 of 1,228 people with genetically proven TSC, 17.9 per cent (95% CI 15.9 to 20.2, Li 2025); reviews give about 20 to 50 per cent and note that they may cause nail dystrophy and pain (Ahmad 2026). They are late-appearing compared with the other skin signs, starting in adolescence and increasing through adult life, which is why they are more useful for diagnosing an adult relative than a child.\n\nThe 2021 consensus handles them under the general skin recommendation: close surveillance and intervention for lesions that change rapidly in size or number, interfere with function, cause pain or bleeding, or inhibit social interactions, with surgical approaches for protuberant lesions. Surgical removal by a dermatologist is the option described for fibromas that have become troublesome (TSC Alliance).",
    related: ["tsc-facial-angiofibroma", "tsc-shagreen-patch", "tsc-intraoral-fibroma", "tsc-surveillance-schedule"], keyPapers: [P_SENSITIVITY],
    links: [NORTHRUP_2021_PDF, TSA_MANAGEMENT, LI_2025, AHMAD_2026],
  }),

  term({
    id: "tsc-confetti-skin-lesions", name: "Confetti skin lesions in tuberous sclerosis complex",
    category: "Clinical", tags: ["skin"],
    aka: ["confetti skin lesions", "confetti lesions", "confetti-like macules in TSC", "guttate hypomelanosis in TSC"],
    tldr: "Confetti lesions are scatterings of many tiny pale spots, usually a few millimetres across, most often on the arms and legs. They are harmless and they count as one of the smaller signs used to diagnose tuberous sclerosis complex.",
    summary: "Confetti skin lesions are a minor diagnostic criterion: numerous 1 to 3 mm hypopigmented macules scattered over the skin, commonly on the limbs. They are the least frequent of the skin findings measured in the TSC Alliance database, present in 80 of 1,218 people with genetically proven TSC, 6.6 per cent (95% CI 5.3 to 8.1, Li 2025). The TOSCA registry recorded them about as often or slightly more often than that cohort did (Li 2025).\n\nThey need no treatment and are found on the skin examination the 2021 consensus asks for at diagnosis and annually in childhood. Because they are a minor criterion, two of them are not enough for a definite diagnosis on their own: a definite diagnosis needs two major features, or one major feature with two minor ones.",
    notes: [
      "The 1 to 3 mm size is the usual description in the dermatology literature; it is not stated in the 2021 criteria table, which names the lesions without a size. Hypomelanotic macules are the criterion that carries a size, at least 5 mm.",
    ],
    related: ["tsc-hypomelanotic-macules", "tsc-surveillance-schedule"], keyPapers: [P_SENSITIVITY],
    links: [NORTHRUP_2021_PDF, LI_2025],
  }),
];

/* --------------------------------------------------------------------- eye */

export const tscEyeTerms: TermInput[] = [
  term({
    id: "tsc-retinal-astrocytic-hamartoma", name: "Retinal astrocytic hamartoma in tuberous sclerosis complex",
    category: "Clinical", tags: ["eye"],
    aka: ["retinal astrocytic hamartoma", "retinal hamartoma", "retinal hamartomas in TSC", "astrocytic hamartoma of the retina", "mulberry lesion"],
    tldr: "This is a small growth on the retina, the light-sensitive layer at the back of the eye. Most cause no trouble at all and are found only because the eye is being looked at on purpose. A few sit where they affect sight, and those are the ones that need treating.",
    summary: "Multiple retinal hamartomas are a major diagnostic criterion. In a population-based study in the south of England, 100 people with TSC had a full ophthalmic examination and 44 had retinal hamartomas; the commonest form was the flat translucent lesion, in 31 of the 44 (70 per cent), with the multinodular mulberry lesion in 24 (55 per cent) and the transitional type in four (9 per cent). Thirty-nine of the 100 also had angiofibromas of the eyelids, five had non-paralytic strabismus and three had colobomas; refraction was no different from a similarly aged population without TSC (Rowley 2001). In the TSC Alliance database retinal hamartoma was recorded in 273 of 1,162 people, 20.7 per cent (95% CI 18.6 to 22.9, Li 2025), and reviews give 35 to 50 per cent (Ahmad 2026); the gap between a research examination and a clinical record is the likeliest explanation and is not resolved here.\n\nThe 2021 consensus asks for a complete ophthalmological evaluation at diagnosis, including dilated fundoscopy, to look for retinal findings and visual field deficits, and then annual ophthalmic evaluation whether or not there are visual symptoms. For the rare aggressive lesion, or one losing sight because it sits over the fovea or the optic nerve, intervention may be needed, and mTOR inhibitors have been used with some success for problematic retinal astrocytic hamartomas.",
    notes: [
      "The schedule carries a second, drug-driven eye item: for people taking vigabatrin there is a specific concern about visual field loss that appears to track the total cumulative dose, and the doctors monitoring a child on vigabatrin can offer serial fundus examinations to detect retinal changes. It belongs to the eye row but it is about a medicine, not about a TSC lesion.",
      "Optical coherence tomography is now used to characterise these lesions in children (Frontiers in Medicine 2026, title read only). The 2021 consensus names dilated fundoscopy and not OCT.",
    ],
    drugs: ["everolimus", "sirolimus"], keyPapers: [P_EYE, P_SENSITIVITY],
    related: ["tsc-retinal-achromic-patch", "tsc-surveillance-schedule"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, ROWLEY_2001, LI_2025, AHMAD_2026],
  }),

  term({
    id: "tsc-retinal-achromic-patch", name: "Retinal achromic patch in tuberous sclerosis complex",
    category: "Clinical", tags: ["eye"],
    aka: ["retinal achromic patch", "achromic patch", "chorioretinal depigmentation in TSC", "punched out retinal depigmentation"],
    tldr: "An achromic patch is a pale, colourless area at the back of the eye where the pigment is missing. It does not affect sight. It is one of the smaller signs that counts towards a diagnosis of tuberous sclerosis complex, and it is looked for during the eye examination.",
    summary: "A retinal achromic patch is a minor diagnostic criterion. The population-based English study found punched-out areas of retinal depigmentation in 39 of 100 people with TSC and in only six of 100 controls, and reported this as the first series to document a statistically significant association of punched-out chorioretinal depigmentation with TSC, concluding that it should be looked for as an aid to diagnosis (Rowley 2001). Sector iris depigmentation is described alongside it among the ophthalmic findings of TSC (Ahmad 2026).\n\nIt needs no treatment. It is found on the same complete ophthalmological evaluation with dilated fundoscopy that the 2021 consensus asks for at diagnosis, and on the annual ophthalmic evaluation thereafter.",
    notes: [
      "The 2021 criteria table names the achromic patch as a minor feature and the retinal hamartomas as a major one. Two achromic patches are not two minor features: the criterion is the patch, singular, and a definite diagnosis needs two major features or one major with two minor.",
    ],
    keyPapers: [P_EYE], related: ["tsc-retinal-astrocytic-hamartoma", "tsc-surveillance-schedule"],
    links: [NORTHRUP_2021_PDF, ROWLEY_2001, AHMAD_2026],
  }),
];

/* ------------------------------------------------------------------- teeth */

export const tscTeethTerms: TermInput[] = [
  term({
    id: "tsc-dental-enamel-pits", name: "Dental enamel pits in tuberous sclerosis complex",
    category: "Clinical", tags: ["teeth"],
    aka: ["dental enamel pits", "enamel pits", "dental pitting in TSC", "pitted enamel in TSC"],
    tldr: "These are tiny dents in the hard outer layer of the teeth. Nearly everyone with tuberous sclerosis complex has them, and they are easy to miss unless a dentist is looking for them. They let decay start, so sealants and fluoride are used to keep the teeth sound.",
    summary: "Three or more dental enamel pits are a minor diagnostic criterion, and they are close to universal. In 58 adults with TSC examined for oral findings, 56 (97 per cent) had multiple dental enamel pits (Sparling 2007). Because the pits persist for life and let caries start, the 2021 consensus asks for a detailed clinical dental inspection at diagnosis and then at minimum every six months, with a panoramic radiograph to assess dental development or where there is asymmetry, painless swelling or delayed or abnormal tooth eruption.\n\nThe management is preventive first: \"Enamel pits may be managed by preventive measures as first-line treatment (sealants, fluoride).\" They may be managed by restorations if prevention fails, or if they are symptomatic or carious, or where there is an aesthetic concern.",
    notes: [
      "Six-monthly dental inspection is the shortest recurring interval anywhere in the TSC surveillance schedule, shorter than any of the scans, and it is the one most likely to be treated as ordinary dentistry rather than as surveillance.",
      "Sparling 2007 studied predominantly adult women with TSC and lymphangioleiomyomatosis, which the authors give as a limitation; 97 per cent is from that series and not from a population sample.",
    ],
    keyPapers: [P_ORAL], related: ["tsc-intraoral-fibroma", "tsc-surveillance-schedule"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, SPARLING_2007],
  }),

  term({
    id: "tsc-intraoral-fibroma", name: "Intraoral fibroma and bony jaw lesions in tuberous sclerosis complex",
    category: "Clinical", tags: ["teeth"],
    aka: ["intraoral fibroma", "intraoral fibromas", "oral fibroma in TSC", "gingival fibroma", "bony jaw lesions in TSC"],
    tldr: "These are small firm lumps in the mouth, most often on the gums between or beside the teeth. About two thirds of adults with tuberous sclerosis complex have them. They are harmless unless they get in the way or change shape, and then they can be cut away.",
    summary: "Two or more intraoral fibromas are a minor diagnostic criterion. In 58 adults with TSC, 40 (69 per cent) had oral fibromas, mostly on the attached or interdental gingiva; other sites were the buccal and labial mucosa, the superior labial frenulum, the palate and the tongue. The authors note that multiple oral papules in TSC can look like those in Cowden syndrome, Birt-Hogg-Dubé syndrome and rarely multiple endocrine neoplasia type 1 (Sparling 2007), which makes the mouth a place where one syndrome is mistaken for another.\n\nThe 2021 consensus states that \"Symptomatic or deforming oral fibromas and bony jaw lesions should be treated with surgical excision or curettage when present.\" The panoramic radiograph in the teeth row is what finds the bony jaw lesions.",
    notes: [
      "The differential with Birt-Hogg-Dubé syndrome and Cowden syndrome matters here: both have records in this corpus, and the oral papules are a shared feature rather than a distinguishing one.",
    ],
    keyPapers: [P_ORAL], related: ["tsc-dental-enamel-pits", "tsc-ungual-fibroma", "birt-hogg-dube-syndrome", "tsc-surveillance-schedule"],
    links: [NORTHRUP_2021_PDF, SPARLING_2007],
  }),
];

/* ------------------------------------------------- liver, pancreas and bone */

export const tscOtherOrganTerms: TermInput[] = [
  term({
    id: "tsc-hepatic-angiomyolipoma", name: "Hepatic angiomyolipoma and other liver lesions in tuberous sclerosis complex",
    category: "Clinical", tags: ["liver"],
    aka: ["hepatic angiomyolipoma", "liver angiomyolipoma in TSC", "hepatic AML", "liver lesions in TSC"],
    tldr: "The same kind of fat-containing growth that appears in the kidneys can appear in the liver. It is usually found by chance on a scan done for the kidneys, it rarely causes trouble, and it is recognised by the fat in it.",
    summary: "Hepatic angiomyolipomas are the commonest liver lesion in TSC and count among the nonrenal hamartomas that make up a minor diagnostic criterion. On imaging they look like their renal counterparts: fat-containing, well-circumscribed masses, told apart from other liver lesions by that fat content (Ahmad 2026). The liver findings described in TSC also include hepatomegaly, lipomas, hamartomas and fibromas (Wabik 2025). They are listed among the less frequent manifestations and may rarely cause haemorrhage (Ahmad 2026).\n\nThe reason they are found at all is that the abdominal MRI done every one to three years for the kidneys covers the liver. MRI is described as effective at detecting the other abdominal abnormalities of TSC alongside the kidney lesions, including extrarenal hamartomas in the liver and neuroendocrine tumours in the pancreas (Wabik 2025).",
    notes: [
      "The 2021 consensus has no liver row. There is no screening interval, no size threshold and no treatment recommendation for a hepatic angiomyolipoma in the schedule, and the only reason one is seen is that the kidney scan includes the liver.",
      "Not verified: how common hepatic angiomyolipoma is in TSC, and whether it is commoner in women as the case literature suggests. No cohort prevalence figure was read in this round. This is a named gap, not an estimate.",
    ],
    cancers: ["pecoma"], technologies: ["mri", "ct", "ultrasound"],
    related: ["tsc-renal-angiomyolipoma", "tsc-pancreatic-neuroendocrine-tumour", "tsc-surveillance-schedule"],
    links: [NORTHRUP_2021_PDF, AHMAD_2026, WABIK_2025],
  }),

  term({
    id: "tsc-pancreatic-neuroendocrine-tumour", name: "Pancreatic neuroendocrine tumour in tuberous sclerosis complex",
    category: "Pathology", tags: ["pancreas", "cancer"],
    aka: ["pancreatic neuroendocrine tumour in TSC", "TSC pNET", "pancreatic NET in TSC", "TSC pancreatic neuroendocrine tumor", "insulinoma in TSC"],
    tldr: "A small number of people with tuberous sclerosis complex develop a hormone-gland tumour in the pancreas. It is usually found by chance on the scan done for the kidneys, often decades earlier in life than the same tumour in other people, and many are simply watched.",
    summary: "Pancreatic neuroendocrine tumours are an increasingly recognised manifestation of TSC and the only extra-renal, extra-pulmonary finding the 2021 consensus singles out under \"Other\": they have been found unexpectedly during abdominal MRI surveillance, both functioning and non-functioning, and further monitoring and evaluation should be referred to endocrinology.\n\nA study across six UK TSC clinics and three European neuroendocrine tumour centres found 21 tumours among 1,890 people with TSC under follow-up, a prevalence of 1.1 per cent, and 5 cases of TSC among 1,997 patients with pancreatic neuroendocrine tumours, 0.25 per cent; earlier estimates range from 0.65 to 9 per cent. Median age at diagnosis in the 26 pooled cases was 37 years (range 13 to 69), against a sixth-decade peak for sporadic tumours, and 24 of the 26 were well-differentiated and non-functioning. Twelve had surgery, six had an mTOR inhibitor or a somatostatin analogue and seven were watched; of 14 managed without surgery, 10 stayed stable, including one that shrank 19 per cent over four years on an mTOR inhibitor. One grade 2 tumour managed conservatively became inoperable metastatic disease six years on, and one patient relapsed a year after surgery and responded partially to 177Lu-DOTATATE. The systematic review added 80 published cases, median age at tumour diagnosis 31 years (Shekhda 2026).\n\nThe authors propose that screening for a pancreatic tumour be requested specifically alongside the kidney surveillance, that a suspicious pancreatic mass be investigated with functional imaging such as 68Ga-DOTATATE PET, and that these patients be discussed at both TSC and neuroendocrine tumour boards. They state plainly that international guidelines do not currently specify screening of TSC patients for these tumours.",
    notes: [
      "The discrepancy is in the source: the results section of Shekhda 2026 gives a median age at diagnosis of 37 years for the 26 cases and the discussion gives 34 years for the same cohort. The results figure is used here.",
      "The TOSCA registry recorded two patients aged 9 to 14 with a pancreatic tumour, and this series includes one found at 13, so childhood onset is documented (Shekhda 2026).",
      "Everolimus is licensed in the United Kingdom for TSC-associated epilepsy from age 2, renal angiomyolipoma in adults and subependymal giant cell astrocytoma from age 1, not for a pancreatic tumour in TSC (Shekhda 2026). Any use here is off that label.",
    ],
    drugs: ["everolimus"], technologies: ["mri", "ct", "active-surveillance"], keyPapers: [P_PNET],
    related: ["tsc-renal-angiomyolipoma", "tsc-hepatic-angiomyolipoma", "tsc-surveillance-schedule"],
    terms: ["histology"],
    links: [NORTHRUP_2021_PDF, SHEKHDA_2026, AACR_2025],
  }),

  term({
    id: "tsc-sclerotic-bone-lesions", name: "Sclerotic bone lesions in tuberous sclerosis complex",
    category: "Diagnostics & imaging", tags: ["bone"],
    aka: ["sclerotic bone lesions", "bone lesions in TSC", "osteosclerotic lesions in TSC", "bone islands in TSC"],
    tldr: "These are small dense spots in bone, most often in the back of the spine, seen by chance on a scan. They do nothing and need no treatment. The reason they matter is that they look like cancer that has spread to bone, and in someone with tuberous sclerosis complex they usually are not.",
    summary: "Sclerotic bone lesions were reinstated as a minor diagnostic criterion in the 2021 revision, one of only two changes made to the clinical criteria. They are common and silent: well-circumscribed areas of increased density in the vertebrae, pelvis or long bones, usually incidental (Ahmad 2026). In 92 adults with a definite clinical diagnosis of TSC whose chest CT scans were reviewed, sclerotic bone lesions were found in 82, 89 per cent, mainly in the posterior vertebral elements; of the patients without bone lesions, 86 per cent had negative TSC1 and TSC2 mutational studies (Boronat 2017). A larger imaging study counted 3,439 lesions across 49 people with TSC against 157 in an age and sex matched control group, and derived thresholds for suspecting TSC: five or more in the skull (sensitivity 0.78, specificity 1.00), four or more in the thorax (0.97, 0.97) and five or more in the abdomen and pelvis (0.94, 0.91); lesions were also significantly larger than in controls (Brakemeier 2018).\n\nBoth papers make the same clinical point: awareness of these lesions avoids mistaking them for osteoblastic metastases.",
    notes: [
      "The 2021 consensus schedule has no bone row. These lesions are not screened for; they are found on scans done for other reasons, and the recommendation is about not misreading them.",
      "Brakemeier 2018 proposes them as an imaging biomarker for diagnosis, which is a different use from the diagnostic criterion: the criterion asks whether sclerotic bone lesions are present, the thresholds ask how many.",
    ],
    technologies: ["ct", "mri"], keyPapers: [P_BONE],
    related: ["tsc-surveillance-schedule"], links: [NORTHRUP_2021, NORTHRUP_2021_PDF, BORONAT_2017, BRAKEMEIER_2018, AHMAD_2026],
  }),
];

/* ------------------------------------------------------- the whole schedule */

export const tscSurveillanceTerms: TermInput[] = [
  term({
    id: "tsc-surveillance-schedule", name: "The whole-body surveillance schedule in tuberous sclerosis complex",
    category: "Diagnostics & imaging", tags: ["surveillance"],
    aka: ["TSC surveillance schedule", "TSC surveillance and management recommendations", "TSC monitoring schedule", "2021 TSC surveillance recommendations", "TSC follow-up schedule"],
    tldr: "Tuberous sclerosis complex can affect the brain, kidneys, lungs, heart, skin, eyes and teeth, so the care is a timetable rather than a single appointment. The 2021 international recommendations say what to check at diagnosis and how often to repeat it, organ by organ.",
    summary: "The 2021 International TSC Consensus Conference published two tables, not one: what to do for someone newly diagnosed or suspected, and what to do for someone already diagnosed. The organ rows are genetics, brain, TSC-associated neuropsychiatric disorders, kidney, lung, skin, teeth, heart, eye and other. The recurring intervals, for a person already diagnosed, are:\n\nKidney: MRI of the abdomen every one to three years for life, to watch angiomyolipoma and cystic disease; renal function including glomerular filtration rate, and blood pressure, at least annually.\n\nLung: ask every adult at each clinic visit about smoking, occupational exposure, connective tissue disease symptoms, chyle leak, breathlessness, cough and spontaneous pneumothorax. For adult women with a clear screening CT who stay well, high-resolution CT every five years through menopause, low-dose protocols preferred. Where the screening CT shows cystic lung disease consistent with LAM, a repeat high-resolution CT after one to three years and then case by case at least every five years, with lung function tests at least annually and more often where decline is rapid or treatment response is being followed.\n\nHeart: echocardiogram every one to three years in asymptomatic paediatric patients until regression of cardiac rhabdomyomas is documented; electrocardiogram every three to five years in asymptomatic patients of all ages, to watch for conduction defects.\n\nSkin: annual skin examinations for children; in adults the frequency depends on which cutaneous manifestation is present, with close surveillance for lesions that change rapidly in size or number, interfere with function, cause pain or bleeding, or inhibit social interactions.\n\nTeeth: detailed clinical dental inspection at minimum every six months, with a panoramic radiograph to assess dental development or where there is asymmetry, painless swelling or delayed or abnormal eruption.\n\nEye: annual ophthalmic evaluation whether or not there are visual symptoms, and serial fundus examinations offered to children taking vigabatrin.\n\nBrain and neurodevelopment, which are another facet's ground: brain MRI every one to three years under 25 to watch for a subependymal giant cell astrocytoma; routine EEG every six weeks to 12 months of age and every three months to 24 months in asymptomatic infants; annual screening for neuropsychiatric manifestations with a full evaluation at set developmental points.\n\nAt diagnosis the baseline is: three-generation family history; brain MRI; a baseline EEG awake and asleep; a full neuropsychiatric assessment; abdominal MRI; blood pressure and glomerular filtration rate; questions about tobacco and lung symptoms in adults, a baseline chest CT in all women and in men with symptoms from age 18, and lung function tests with a six-minute walk test if that CT shows cystic disease; a detailed skin examination; a detailed dental examination; an echocardiogram in children, especially under three, and an electrocardiogram at any age; and a complete ophthalmological evaluation with dilated fundoscopy. Fetal echocardiography is considered where a prenatal ultrasound has shown rhabdomyomas.",
    notes: [
      "SURVEILLANCE AND THE SCHEMA. This record is prose because the corpus has nowhere structured to put the schedule. The consensus states it as organ by stage (newly diagnosed, already diagnosed), with the interval in words and the age condition inside the sentence (brain MRI under 25; chest CT from 18 in women; echocardiogram until regression; high-resolution CT through menopause; EEG every six weeks to 12 months then every three months to 24 months). It is not a sequence of steps, so `ProtocolSchema` does not fit: its `steps` are ordered and carry no interval, age band, organ or stop rule. What it would need is a repeating-schedule shape: organ, test, who it applies to, start age, stop age or stop condition, interval, and the stage it belongs to.",
      "The consensus attaches no grades. There is no GRADE table and no strength of recommendation in the 2021 tables, so nothing here is graded; the ATS/JRS LAM guidelines behind the lung row are GRADE-based and the 2021 recommendations are consensus.",
      "The published article is behind a subscription. The tables here were read from the TSC Alliance's own PDF of the 2021 recommendations and checked against the same table on the charity's website. The web table drops two kidney recommendations the PDF carries: the baseline blood pressure check and the annual renal function and blood pressure assessment. Where the two disagreed the PDF was used.",
      "Three organs with real manifestations have no row at all: liver, bone and pancreas. The pancreas gets a single line under \"Other\", saying that tumours have been found unexpectedly on abdominal MRI and should be referred to endocrinology. Liver and bone lesions are found because the kidney and chest scans cover them.",
      "The 2025 AACR paediatric update is narrower and does not replace this. It recommends brain MRI at diagnosis and every one to three years under 25, renal MRI at diagnosis then abdominal ultrasound every one to three years, and referral to a TSC centre. The ultrasound differs from the 2021 consensus, which asks for MRI throughout and whose reason is that a quarter to a third of angiomyolipomas are fat-poor and get missed on ultrasound.",
    ],
    technologies: ["mri", "ct", "ultrasound", "germline-testing", "active-surveillance"],
    keyPapers: [P_SENSITIVITY],
    related: ["tsc-renal-angiomyolipoma", "tsc-renal-cysts", "tsc-renal-cell-carcinoma", "tsc-kidney-function-and-blood-pressure", "tsc-lymphangioleiomyomatosis", "tsc-multifocal-micronodular-pneumocyte-hyperplasia", "tsc-cardiac-rhabdomyoma", "tsc-hypomelanotic-macules", "tsc-facial-angiofibroma", "tsc-shagreen-patch", "tsc-ungual-fibroma", "tsc-confetti-skin-lesions", "tsc-retinal-astrocytic-hamartoma", "tsc-retinal-achromic-patch", "tsc-dental-enamel-pits", "tsc-intraoral-fibroma", "tsc-hepatic-angiomyolipoma", "tsc-pancreatic-neuroendocrine-tumour", "tsc-sclerotic-bone-lesions"],
    terms: ["hereditary-cancer-syndromes"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, TSA_SURVEILLANCE, TSA_MANAGEMENT, AACR_2025],
  }),
];

/* ------------------------------------------------------------------ papers */

export const tscOrganPapers: PaperInput[] = [
  paper({
    id: P_LAM_GUIDELINE, name: "Official American Thoracic Society/Japanese Respiratory Society Clinical Practice Guidelines: Lymphangioleiomyomatosis Diagnosis and Management",
    tldr: "The international guideline for the lung disease that affects many women with tuberous sclerosis complex. It recommends the tablet sirolimus and a blood test called VEGF-D, and recommends against doxycycline and hormone treatment.",
    summary: "A multidisciplinary ATS/JRS panel performed systematic reviews and formulated recommendations with the GRADE approach, weighing the panel's confidence in the estimated effects, the balance of benefits against harms and burdens, patient values and preferences, cost and feasibility. The recommendations include sirolimus treatment and vascular endothelial growth factor D testing, and recommendations against doxycycline and hormonal therapy. The panel's conclusion states that frequent reassessment and updating will be needed.",
    journal: "American Journal of Respiratory and Critical Care Medicine", year: 2016, doi: "10.1164/rccm.201607-1384ST", pmid: "27628078",
    authors: "McCormack FX, Gupta N, Finlay GR, et al.", paperType: "guideline", changedPractice: true,
    findings: [
      "Recommendation for sirolimus treatment in LAM.",
      "Recommendation for vascular endothelial growth factor D testing.",
      "Recommendations against doxycycline and against hormonal therapy.",
    ],
    whatItMeans: "It is the reason sirolimus is offered for lymphangioleiomyomatosis rather than only studied, and the reason two treatments that were in use, doxycycline and hormone therapy, are not. The 2021 TSC consensus lung row sets its mTOR inhibitor thresholds on top of this guideline.",
    caveats: ["Only the abstract was read in this round, so the individual recommendation strengths and the evidence certainty ratings are not recorded here."],
    links: [doi("10.1164/rccm.201607-1384ST", "Am J Respir Crit Care Med 2016"), pubmed("27628078")],
    drugs: ["sirolimus"], cancers: ["pecoma"], terms: ["tsc-lymphangioleiomyomatosis"],
    related: ["paper-gupta-lam-hrct-biopsy-pleural-am-j-respir-crit-care-med-2017"],
  }),

  paper({
    id: "paper-gupta-lam-hrct-biopsy-pleural-am-j-respir-crit-care-med-2017",
    name: "Lymphangioleiomyomatosis Diagnosis and Management: High-Resolution Chest Computed Tomography, Transbronchial Lung Biopsy, and Pleural Disease Management. An Official American Thoracic Society/Japanese Respiratory Society Clinical Practice Guideline",
    tldr: "The second part of the international guideline for lymphangioleiomyomatosis. It says a scan alone is not enough to diagnose it, that a biopsy through a bronchoscope can be considered, and that a collapsed lung should be glued after the first time rather than waiting for it to happen again.",
    summary: "Four further questions on LAM diagnosis and on pneumothorax management, answered by the same ATS/JRS panel using GRADE. For women with cystic changes on high-resolution chest CT characteristic of LAM but no additional confirmatory clinical, radiological or serological feature, the panel made conditional recommendations against making a clinical diagnosis of LAM on the CT findings alone and for considering transbronchial lung biopsy as a diagnostic tool. The panel also made conditional recommendations for offering pleurodesis after an initial pneumothorax rather than postponing the procedure until the first recurrence, and against pleurodesis being used as a reason to exclude patients from lung transplantation.",
    journal: "American Journal of Respiratory and Critical Care Medicine", year: 2017, doi: "10.1164/rccm.201709-1965st", pmid: "29140122",
    authors: "Gupta N, Finlay GA, Kotloff RM, et al.", paperType: "guideline", changedPractice: true,
    findings: [
      "Conditional recommendation against diagnosing LAM from characteristic high-resolution CT cysts alone, with no other confirmatory feature.",
      "Conditional recommendation for considering transbronchial lung biopsy as a diagnostic tool.",
      "Conditional recommendation for pleurodesis after an initial pneumothorax rather than waiting for a recurrence.",
      "Conditional recommendation against treating previous pleurodesis as a reason to exclude someone from lung transplantation.",
    ],
    whatItMeans: "Two things a reader with a collapsed lung can use: the operation is offered the first time, and having had it does not take a transplant off the table later. It also sets the limit of a scan: cysts that look like LAM are not a diagnosis by themselves.",
    caveats: ["All four recommendations are conditional, which is the panel's own weakest category.", "Only the abstract was read in this round."],
    links: [doi("10.1164/rccm.201709-1965st", "Am J Respir Crit Care Med 2017"), pubmed("29140122")],
    drugs: ["sirolimus"], terms: ["tsc-lymphangioleiomyomatosis", "biopsy"], related: [P_LAM_GUIDELINE],
  }),

  paper({
    id: P_LAM_SCREENING, name: "Lymphangioleiomyomatosis screening in women with tuberous sclerosis",
    tldr: "This study scanned the chests of women with tuberous sclerosis complex and found the lung cysts of LAM in nearly half of them, rising from about a quarter under 21 to four in five over 40. It also showed that one slice of the scan, at the level of the windpipe's fork, finds most cases.",
    summary: "A retrospective review of the initial chest CT scans of all female patients with TSC aged 15 or over seen at one centre over 12 years. Each image slice was manually scored for characteristic thin-walled cysts and LAM was diagnosed where the sum of cysts across slices exceeded three. Of 133 women with TSC, 101 had scans available; 48 (47.5 per cent) met the criteria for TSC-LAM on the initial scan. Risk was age dependent, rising by about 8 per cent a year: prevalence was 27 per cent under 21 and 81 per cent over 40. Among asymptomatic women with LAM, 84 per cent had cysts in the single image at the level of the carina. Most women with LAM eventually developed pulmonary symptoms (63 per cent) and 12.5 per cent died from LAM. The authors propose an age-based approach using limited CT to reduce radiation exposure.",
    journal: "Chest", year: 2013, doi: "10.1378/chest.12-2813", pmid: "23539171",
    authors: "Cudzilo CJ, Szczesniak RD, Brody AS, et al.", paperType: "observational", participants: 101,
    findings: [
      "48 of 101 women with TSC (47.5 per cent) met criteria for TSC-LAM on their first chest CT.",
      "Prevalence was 27 per cent under 21 years and 81 per cent over 40; risk rose about 8 per cent a year.",
      "84 per cent of asymptomatic women with LAM had cysts visible in the single slice at the level of the carina.",
      "63 per cent eventually developed pulmonary symptoms and 12.5 per cent died from LAM.",
    ],
    whatItMeans: "This is the evidence behind screening every adult woman with TSC rather than only those who are breathless, and behind the five-yearly repeat through menopause: the risk keeps climbing with age. The single-slice finding is the argument for keeping the radiation dose down.",
    caveats: [
      "A single large TSC referral clinic, so the morbidity and mortality are likely higher than in the whole TSC population; the authors say so.",
      "LAM was defined radiologically, by cyst count on CT, not by biopsy.",
    ],
    links: [doi("10.1378/chest.12-2813", "Chest 2013"), pubmed("23539171")],
    technologies: ["ct"], terms: ["tsc-lymphangioleiomyomatosis"], related: [P_LAM_GUIDELINE],
  }),

  paper({
    id: P_CARDIAC, name: "Original investigation: evolution of long-term cardiac tumours in patients with tuberous sclerosis",
    tldr: "A Brazilian centre followed 69 people with tuberous sclerosis complex and repeated their heart scans over years. Most heart tumours shrank but did not disappear, and more than one in five people had an irregular heartbeat at some point, which is why the heart tracing keeps being repeated.",
    summary: "A retrospective single-centre study at the Heart Institute of the University of São Paulo, covering January 1997 to January 2024, of children and adults with a diagnosis of TSC by the 2021 criteria. Of 69 evaluated patients, 42 (60.9 per cent) had a cardiac tumour: 41 rhabdomyomas and one pericardial lipoma. Serial transthoracic echocardiography classified the evolution of each tumour. Incomplete regression was the commonest outcome at 76.2 per cent, with complete regression in 16.7 per cent, growth in one patient (2.4 per cent) and stable size in one. Arrhythmias occurred in 21.4 per cent of those with tumours during follow-up: supraventricular tachycardia 16.7 per cent, ventricular tachycardia 7.2 per cent and Wolff-Parkinson-White syndrome 9.5 per cent. Three patients (7.14 per cent) had catheter ablation; one had surgery and then died of a refractory arrhythmia; none had a transplant or an implantable defibrillator. All-cause mortality was 8.06 per cent overall, 7.1 per cent with cardiac tumours and 8.3 per cent without.",
    journal: "Orphanet Journal of Rare Diseases", year: 2026, doi: "10.1186/s13023-026-04302-9", pmid: "42098834",
    authors: "Santorio NC, de Lima Ribeiro AC, Conci NB, et al.", paperType: "observational", participants: 69,
    findings: [
      "42 of 69 patients (60.9 per cent) had a cardiac tumour, 41 of them rhabdomyomas.",
      "Incomplete regression was the commonest outcome (76.2 per cent); complete regression occurred in 16.7 per cent.",
      "Arrhythmia occurred in 21.4 per cent: supraventricular tachycardia 16.7 per cent, ventricular tachycardia 7.2 per cent, Wolff-Parkinson-White syndrome 9.5 per cent.",
      "One surgical patient died of a refractory arrhythmia; overall mortality was 8.06 per cent and did not differ between those with and without cardiac tumours.",
    ],
    whatItMeans: "The textbook line is that rhabdomyomas disappear. In a cohort followed with modern imaging into adult life most of them were still there, smaller, and the arrhythmia rate stayed above 20 per cent. That is the case for an electrocardiogram every three to five years for life even after the echocardiograms stop.",
    caveats: [
      "One centre, retrospective, 69 patients, and genetic testing was available in few of them, so no genotype-phenotype link could be drawn.",
      "The centre has no maternity service, so the cohort begins after the newborn period when most rhabdomyoma deaths occur; its 2.4 per cent tumour-related mortality is not comparable with the 17.4 per cent of a fetal cohort.",
    ],
    links: [doi("10.1186/s13023-026-04302-9", "Orphanet J Rare Dis 2026"), pubmed("42098834")],
    technologies: ["ultrasound"], terms: ["tsc-cardiac-rhabdomyoma"],
  }),

  paper({
    id: P_AML_MTOR, name: "Real-world management of tuberous sclerosis complex-associated renal angiomyolipomas: the impact of mTOR inhibitors",
    tldr: "French kidney centres followed 96 adults with tuberous sclerosis complex. Among the 39 who started an mTOR inhibitor, the yearly rates of bleeding from kidney growths and procedures to block the blood supply to those growths both fell. Other changes over time could explain some of the difference.",
    summary: "Three specialist centres in France reviewed past records and followed patients prospectively. Of 103 adults with kidney angiomyolipomas, 96 had confirmed tuberous sclerosis complex (TSC). The researchers analysed the other seven separately. The TSC group contributed 694.3 patient-years of follow-up, a mean of 7.23 years per person. At enrolment, kidneys with at least one growth in the TSC group had an average of 2.2 growths measuring 3 cm or more.\n\nOf the 96 adults with TSC, 11 had 22 bleeds. Eleven episodes needed emergency treatment, nine by embolisation and two by surgery. In all, 39 people had an invasive kidney procedure, including 33 who had at least one embolisation. Three people started dialysis and two of them later had a kidney transplant. Three people died.",
    journal: "Clinical Kidney Journal", year: 2026, doi: "10.1093/ckj/sfag072", pmid: "41982247",
    authors: "Gemander N, Dao M, Kalbacher E, et al.", paperType: "real-world", participants: 96,
    findings: [
      "Of 39 people who started an mTOR inhibitor, 37 took everolimus and two took sirolimus. The researchers counted 12 bleeds over 198 patient-years before treatment and one over 149.9 patient-years afterwards. Rates fell from 0.061 to 0.0067 per patient-year (rate ratio 0.11, 95% confidence interval 0.02 to 0.62, P = 0.012).",
      "In the same group, 18 people had 39 selective arterial embolisation sessions before treatment and three people had three sessions afterwards. Rates fell from 0.197 to 0.020 per patient-year (rate ratio 0.10, 95% confidence interval 0.04 to 0.29, P < 0.001).",
      "Across all 96 people with TSC, the estimated proportion who had yet to have a kidney complication or invasive kidney procedure was 78.5% five years after their first visit. The link between treatment and time to a first event was uncertain (hazard ratio adjusted for age and sex 0.78, 95% confidence interval 0.21 to 2.94).",
      "Of the 57 who never started an mTOR inhibitor, nearly half had high-risk growths at last follow-up. The stage was missing or undetermined for nine.",
      "Supplementary Table S3 gives separate counts. Of 24 people with side effect information, 14 (58.3%) had at least one reported event. Of 23 with information on treatment breaks, five (21.7%) had at least one break.",
    ],
    whatItMeans: "This study counted bleeds and procedures, including repeat events. Both happened less often per year after treatment began. The study could not establish how much of the change the medicine caused or whether it delayed a first kidney event.",
    caveats: [
      "Treatment decisions depended on each person’s circumstances. Changes in disease severity over time could also affect the comparison. Many records lacked information on side effects or treatment breaks.",
      "Specialist centres saw many people whose scans suggested a high risk of bleeding. Rates may differ in other settings.",
    ],
    links: [doi("10.1093/ckj/sfag072", "Clin Kidney J 2026"), pubmed("41982247")],
    drugs: ["everolimus", "sirolimus"], terms: ["tsc-renal-angiomyolipoma", "nephrectomy"], cancers: ["pecoma"],
  }),

  paper({
    id: P_PNET, name: "Pancreatic neuroendocrine tumors in patients with tuberous sclerosis: a multicenter study and systematic review",
    tldr: "Six UK tuberous sclerosis clinics and three European tumour centres pooled their cases of a hormone-gland tumour in the pancreas and reviewed every published case. About one in a hundred people with tuberous sclerosis complex had one, and they appeared decades earlier in life than the same tumour does in other people.",
    summary: "Consecutive patients at six UK TSC specialist clinics and three ENETS Centres of Excellence (UK, Israel, Greece) were searched for pancreatic neuroendocrine tumours, and a systematic review of PubMed from 2009 to July 2026 added the published cases. Twenty-six cases were identified in the clinics and centres: 21 among 1,890 people with TSC under follow-up, a prevalence of 1.1 per cent, and 5 among 1,997 patients with pancreatic neuroendocrine tumours, 0.25 per cent. Median age at diagnosis was 37 years (range 13 to 69); 24 of 26 tumours were well-differentiated and non-functioning, and the two functioning tumours secreted glucagon, which the authors believe is the first such report. Twelve patients had surgery, six had an mTOR inhibitor or a somatostatin analogue and seven were kept under surveillance; of the 14 managed without surgery 10 remained stable, including one that shrank 19 per cent over four years on an mTOR inhibitor. One conservatively managed grade 2 tumour became inoperable metastatic disease six years after diagnosis. The systematic review added 80 cases, median age at tumour diagnosis 31 years. Earlier prevalence estimates range from 0.65 to 9 per cent. The authors propose that screening be requested alongside renal surveillance and that these patients be discussed at both TSC and neuroendocrine tumour boards, and note that international guidelines do not currently specify screening for them.",
    journal: "Journal of the Endocrine Society", year: 2026, doi: "10.1210/jendso/bvag178", pmid: "42682901",
    authors: "Shekhda KM, Howat J, Gao Y, et al.", paperType: "observational", participants: 106,
    findings: [
      "21 tumours among 1,890 people with TSC under follow-up: a prevalence of 1.1 per cent.",
      "5 of 1,997 patients with pancreatic neuroendocrine tumours had TSC: 0.25 per cent.",
      "Median age at diagnosis 37 years (range 13 to 69) against a sixth-decade peak for sporadic tumours.",
      "24 of 26 tumours were well-differentiated and non-functioning; two were glucagon-secreting, reported as the first such cases.",
      "Of 14 tumours managed without surgery, 10 stayed stable; one grade 2 tumour became inoperable metastatic disease after six years.",
    ],
    whatItMeans: "It gives a number to a manifestation the surveillance schedule mentions only in a single line under \"Other\", and it is the argument for the pancreas being looked at on purpose when the abdominal MRI is done for the kidneys, in a disease where the tumour can turn up at 13.",
    caveats: [
      "Retrospective and based on a search of clinic letters, so cases without the words \"pancreas\" or \"pancreatic\" recorded could be missed.",
      "The paper gives two different medians for its own cohort: 37 years in the results and 34 years in the discussion.",
      "No guideline recommends screening for these tumours; the surveillance proposal in the paper is the authors' own.",
    ],
    links: [doi("10.1210/jendso/bvag178", "J Endocr Soc 2026"), pubmed("42682901")],
    drugs: ["everolimus"], technologies: ["mri"], terms: ["tsc-pancreatic-neuroendocrine-tumour"],
  }),

  paper({
    id: P_ORAL, name: "Oral findings in 58 adults with tuberous sclerosis complex",
    tldr: "A study of the mouths of 58 adults with tuberous sclerosis complex found tiny dents in the enamel of the teeth in nearly all of them, and firm lumps on the gums in about two thirds. It is the reason a dentist is part of the care team.",
    summary: "A case series documenting the oral findings in 58 adults with TSC, at a time when gingival fibromas and dental pitting were already among the diagnostic criteria. Forty patients (69 per cent) had oral fibromas, appearing mostly on the attached or interdental gingiva; other sites were the buccal and labial mucosa, the superior labial frenulum, the palate and the tongue. Fifty-six patients (97 per cent) had multiple dental enamel pits. The authors note that the multiple oral papules of TSC may look similar to those seen in Cowden syndrome, Birt-Hogg-Dubé syndrome and rarely in multiple endocrine neoplasia type 1.",
    journal: "Journal of the American Academy of Dermatology", year: 2007, doi: "10.1016/j.jaad.2006.11.019", pmid: "17239986",
    authors: "Sparling JD, Hong CH, Brahim JS, Moss J, Darling TN", paperType: "observational", participants: 58,
    findings: [
      "56 of 58 adults (97 per cent) had multiple dental enamel pits.",
      "40 of 58 (69 per cent) had oral fibromas, mostly on the attached or interdental gingiva.",
      "Fibromas also occurred on the buccal and labial mucosa, the superior labial frenulum, the palate and the tongue, so they are not exclusively gingival.",
    ],
    whatItMeans: "Enamel pits are close to universal in adults with TSC, which makes a dental examination one of the highest-yield things in the whole surveillance schedule and explains why the interval is six months, shorter than any scan.",
    caveats: ["The series was predominantly adult women with TSC and lymphangioleiomyomatosis, a limitation the authors state, so the percentages are not population figures."],
    links: [doi("10.1016/j.jaad.2006.11.019", "J Am Acad Dermatol 2007"), pubmed("17239986")],
    terms: ["tsc-dental-enamel-pits", "tsc-intraoral-fibroma"],
  }),

  paper({
    id: P_EYE, name: "Ophthalmic manifestations of tuberous sclerosis: a population based study",
    tldr: "A hundred people with tuberous sclerosis complex in the south of England had a full eye examination. Forty-four had growths on the retina and thirty-nine had pale patches where the pigment was missing, which were found in only six of a hundred people without the condition.",
    summary: "Of 179 patients identified in a prevalence study of TSC in the south of England, 107 agreed to a full ophthalmic examination and it succeeded in 100. Retinal hamartomas were seen in 44: the flat translucent lesion in 31 of them (70 per cent), the multinodular mulberry lesion in 24 (55 per cent) and the transitional type in four (9 per cent). Punched-out areas of retinal depigmentation were seen in 39 of the 100 patients but only six of 100 controls. Of the non-retinal findings, 39 patients had angiofibromas of the eyelids, five had non-paralytic strabismus and three had colobomas. Refractive findings were similar to a similarly aged population without TSC. The authors report this as the first series to document a statistically significant association of punched-out chorioretinal depigmentation with TSC and say it should be looked for as an aid to diagnosis.",
    journal: "British Journal of Ophthalmology", year: 2001, doi: "10.1136/bjo.85.4.420", pmid: "11264130",
    authors: "Rowley SA, O'Callaghan FJ, Osborne JP", paperType: "observational", participants: 100,
    findings: [
      "Retinal hamartomas in 44 of 100 patients; flat translucent lesions were the commonest type, in 70 per cent of those affected.",
      "Punched-out retinal depigmentation in 39 of 100 patients against 6 of 100 controls.",
      "Eyelid angiofibromas in 39, non-paralytic strabismus in 5, colobomas in 3.",
      "Refractive errors were no commoner than in a population of similar age without TSC.",
    ],
    whatItMeans: "It put the achromic patch on the map as a sign worth looking for, and it is the population-based counterweight to clinic series: the eye findings are common, mostly silent, and found only if somebody dilates the pupil and looks.",
    caveats: [
      "100 of 179 identified patients were examined, so those too unwell or unwilling to attend are under-represented.",
      "Published in 2001, before optical coherence tomography was used to characterise these lesions.",
    ],
    links: [doi("10.1136/bjo.85.4.420", "Br J Ophthalmol 2001"), pubmed("11264130")],
    terms: ["tsc-retinal-astrocytic-hamartoma", "tsc-retinal-achromic-patch"],
  }),

  paper({
    id: P_BONE, name: "Sclerotic bone lesions in tuberous sclerosis complex: A genotype-phenotype study",
    tldr: "Chest scans of 92 adults with tuberous sclerosis complex showed dense spots in bone in 89 per cent of them, mostly in the back of the spine. Knowing they are part of the condition stops them being mistaken for cancer spreading to bone.",
    summary: "Chest CT scans of 92 adults with a definite clinical diagnosis of TSC were reviewed to characterise sclerotic bone lesions and to correlate them with genotype. Lesions were found in 82 cases (89 per cent) and affected mainly the posterior vertebral elements. Of the patients without bone lesions, 86 per cent had negative mutational studies of TSC1 and TSC2. The authors state that awareness of these lesions in TSC is important to avoid misdiagnosis with osteoblastic metastases.",
    journal: "American Journal of Medical Genetics Part A", year: 2017, doi: "10.1002/ajmg.a.38260", pmid: "28488386",
    authors: "Boronat S, Barber I, Thiele EA", paperType: "observational", participants: 92,
    findings: [
      "Sclerotic bone lesions in 82 of 92 adults with TSC, 89 per cent, mainly in the posterior vertebral elements.",
      "Among the 10 patients without bone lesions, 86 per cent had no pathogenic variant found in TSC1 or TSC2.",
      "The clinical point is avoiding misdiagnosis as osteoblastic metastases.",
    ],
    whatItMeans: "Part of the evidence behind reinstating sclerotic bone lesions as a minor diagnostic criterion in 2021, and a practical warning: a dense spot on a spine scan in someone with TSC is usually the condition, not secondary cancer.",
    caveats: [
      "Adults at one centre, assessed on chest CT, so the lesion count reflects what a chest scan covers rather than the whole skeleton.",
      "Only the abstract was read; the genotype breakdown beyond the quoted figure is not recorded here.",
    ],
    links: [doi("10.1002/ajmg.a.38260", "Am J Med Genet A 2017"), pubmed("28488386")],
    technologies: ["ct"], terms: ["tsc-sclerotic-bone-lesions"],
  }),

  paper({
    id: P_SENSITIVITY, name: "Diagnostic Accuracy of Clinical Manifestations in Identifying People With Tuberous Sclerosis Complex",
    tldr: "Among people with genetically confirmed tuberous sclerosis complex and available records, 98.7% had at least one skin or structural brain finding. The researchers used a model to estimate what a negative screen might mean for relatives.",
    summary: "The TSC Alliance registry included 2,668 people with tuberous sclerosis complex. The main analysis included the 1,300 with a pathogenic or likely pathogenic variant in TSC1 or TSC2. Using a genetic diagnosis let the researchers check clinical signs against an independent standard. They counted each finding only in people whose records included that information.\n\nSubependymal nodules, a finding on brain scans, were the most sensitive single feature at 90.5%. At least one skin or structural brain finding was present in 98.7% of cases with data. Including a cardiac finding raised sensitivity to 99.5%.\n\nThe registry had no comparison group without the condition. To estimate what a negative screen might mean, the researchers assumed 80% specificity and a chance of having the condition of 50% for a child of an affected person, 10% for a parent and 5% for a sibling. For the combination of skin, brain and heart findings, the model gave negative predictive values of 99.4%, 99.9% and 100.0%, respectively. The 95% confidence interval for the sibling estimate was 99.9% to 100.0%.",
    journal: "Neurology Genetics", year: 2025, doi: "10.1212/nxg.0000000000200275", pmid: "40612764",
    authors: "Li J, El Haffaf Z, Lattouf JB, Major P, Keezer MR", paperType: "observational", participants: 1300,
    findings: [
      "Prevalence in genetics-positive TSC: hypomelanotic macule 83.0 per cent, facial angiofibroma 66.6 per cent, cardiac rhabdomyoma 56.2 per cent, renal angiomyolipoma 51.9 per cent, shagreen patch 40.4 per cent.",
      "Less common features: cephalic fibrous plaque 21.5 per cent, ungual fibroma 17.9 per cent, confetti lesion 6.6 per cent.",
      "Pulmonary lymphangioleiomyomatosis 33.3 per cent, but data were missing for 1,135 of the 1,300.",
      "At least one skin, structural brain or cardiac manifestation had a sensitivity of 99.5 per cent in genetically confirmed cases. The model estimated negative predictive values above 99 per cent in relatives.",
    ],
    whatItMeans: "Skin and brain findings were common in people with genetically confirmed tuberous sclerosis complex. The study did not follow screened relatives to see how often a negative result missed the condition. That estimate depends on the assumed chance of having the condition before screening and how often people without it would screen negative.",
    caveats: [
      "Table 2 lists 273 people with retinal hamartoma and 889 without it. Those counts do not support the printed sensitivity of 20.7%. The counts for hypomelanotic macules, including missing data, also fall short of the cohort total.",
      "Skin findings alone have a sensitivity of 92.9% in Table 2 and 92.3% in the heading of Table 3. The skin-only model is uncertain.",
      "Specificity could not be calculated, because the database holds only people with TSC; the predictive values rest on an assumed specificity of 80 per cent.",
      "Lymphangioleiomyomatosis was recorded for only 165 of the 1,300, so its 33.3 per cent rests on a small and probably selected subset.",
      "North American referral centres, so ascertainment is not population-based; the TOSCA registry's prevalences were slightly lower for almost every feature.",
      "Cardiac screening loses value with age, because rhabdomyomas regress.",
    ],
    links: [doi("10.1212/nxg.0000000000200275", "Neurol Genet 2025"), pubmed("40612764")],
    technologies: ["mri", "ultrasound", "germline-testing"],
    terms: ["tsc-hypomelanotic-macules", "tsc-facial-angiofibroma", "tsc-cardiac-rhabdomyoma", "tsc-renal-angiomyolipoma", "tsc-surveillance-schedule"],
  }),
];

/** Everything in this file, in one list for the registry. */
export const tscOrganTerms: TermInput[] = [
  ...tscKidneyTerms, ...tscLungTerms, ...tscHeartTerms, ...tscSkinTerms,
  ...tscEyeTerms, ...tscTeethTerms, ...tscOtherOrganTerms, ...tscSurveillanceTerms,
];
