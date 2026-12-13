/**
 * CLOVES syndrome and the PIK3CA-related overgrowth spectrum (PROS), for the rare-disease prototype at /rare/
 * (8 December 2026). Neither is a cancer, so there is no cancer record: the conditions are glossary records, as the
 * hereditary syndromes are. Every paper was found and its abstract read through Europe PMC; every trial was read on
 * the ClinicalTrials.gov v2 API. The sirolimus results also use the full text and Supplementary Table S4. Most studies enrolled
 * PROS as a whole, and each record says when a figure is not about CLOVES alone.
 */
import type { PaperInput, TermInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-08";
const provenance = { editedBy: "OnCo (Europe PMC abstracts, ClinicalTrials.gov v2)", editedOn: asOf };
const sirolimusReview = { editedBy: "OnCo (full article and supplementary tables)", editedOn: "2026-12-13" };
const HUB = "cloves-syndrome";
const PROS = "pik3ca-related-overgrowth-spectrum";
const doi = (label: string, d: string) => ({ label, url: `https://doi.org/${d}` });

const P = {
  sapp: "paper-sapp-clove-syndrome-am-j-med-genet-2007",
  alomari: "paper-alomari-cloves-18-cases-clin-dysmorphol-2009",
  embolism: "paper-alomari-cloves-pulmonary-embolism-jtcvs-2010",
  kurek: "paper-kurek-pik3ca-cloves-ajhg-2012",
  criteria: "paper-keppler-noreuil-pros-criteria-am-j-med-genet-2015",
  wilms: "paper-peterman-cloves-wilms-screening-pbc-2017",
  kuentz: "paper-kuentz-pros-molecular-diagnosis-genet-med-2017",
  venot: "paper-venot-alpelisib-pros-nature-2018",
  sirolimus: "paper-parker-sirolimus-pros-genet-med-2019",
  canaud: "paper-canaud-epik-p1-genet-med-2023",
};
const L = {
  alomari: doi("Alomari, Clinical Dysmorphology 2009: 18 people with CLOVES", "10.1097/mcd.0b013e328317a716"),
  kurek: doi("Kurek, American Journal of Human Genetics 2012: PIK3CA in CLOVES", "10.1016/j.ajhg.2012.05.006"),
  criteria: doi("Keppler-Noreuil, American Journal of Medical Genetics A 2015: PROS diagnostic and testing criteria", "10.1002/ajmg.a.36836"),
  kuentz: doi("Kuentz, Genetics in Medicine 2017: genetic testing in 162 people with suspected PROS", "10.1038/gim.2016.220"),
  wilms: doi("Peterman, Pediatric Blood & Cancer 2017: Wilms tumour screening in CLOVES", "10.1002/pbc.26684"),
  embolism: doi("Alomari, Journal of Thoracic and Cardiovascular Surgery 2010: widened central veins and pulmonary embolism in CLOVES", "10.1016/j.jtcvs.2010.04.023"),
  thrombosis: doi("Keppler-Noreuil, American Journal of Medical Genetics C 2019: thrombosis risk factors in PROS and Proteus syndrome", "10.1002/ajmg.c.31735"),
  spinal: doi("Alomari, AJNR 2011: fast-flow lesions near the spine in six people with CLOVES", "10.3174/ajnr.a2349"),
  urine: doi("Michel, Clinical Genetics 2018: PIK3CA changes in urine DNA in CLOVES", "10.1111/cge.13195"),
  cohort: doi("Mussa, Journal of Medical Genetics 2023: 150 new and 914 previously reported patients", "10.1136/jmedgenet-2021-108093"),
  fda: doi("Singh, Clinical Cancer Research 2024: FDA approval summary, alpelisib for PROS", "10.1158/1078-0432.ccr-23-1270"),
  ema: { label: "European Medicines Agency: Vijoice", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/vijoice" },
  venot: doi("Venot, Nature 2018: alpelisib in 19 people with PROS", "10.1038/s41586-018-0217-9"),
  canaud: doi("Canaud, Genetics in Medicine 2023: EPIK-P1", "10.1016/j.gim.2023.100969"),
  sirolimus: doi("Parker, Genetics in Medicine 2019: low-dose sirolimus in PROS", "10.1038/s41436-018-0297-9"),
};

const t = (x: Omit<TermInput, "kind" | "asOf" | "category"> & { category?: string }): TermInput => ({ kind: "term", asOf, category: "genetics", provenance, ...x, tags: ["rare-disease", ...(x.tags ?? [])] });

const trialIds = ["nct04589650", "nct04285723", "nct04980833", "nct06997588", "nct06789913", "nct07285005", "nct06975618", "nct07978932", "nct03094832", "nct03290092", "nct02443818", "nct02428296", "nct05983159"];

export const clovesTerms: TermInput[] = [
  t({ id: HUB, name: "CLOVES syndrome", aka: ["CLOVES", "CLOVE syndrome", "congenital lipomatous overgrowth, vascular malformations, epidermal naevi, scoliosis/skeletal and spinal syndrome"], wikipedia: "https://en.wikipedia.org/wiki/CLOVES_syndrome",
    tldr: "CLOVES syndrome is a very rare condition, present from birth, in which fat, blood vessels, skin and bone overgrow in parts of the body. It comes from a change in one gene, PIK3CA, that happens by chance before birth and is not inherited. It is not a cancer, though some cancers carry the same gene change.",
    summary: "The name lists the features: congenital lipomatous overgrowth, vascular malformations, epidermal naevi, and scoliosis, skeletal and spinal anomalies. It was separated from Proteus syndrome in 2007, in seven people, and described in 18 more in 2009. Severity varies widely.\n\nThe cause is a mosaic activating PIK3CA variant, arising after conception: all six people sequenced in 2012 had one, in 3% to 30% of the DNA copies in affected tissue. CLOVES is part of the PIK3CA-related overgrowth spectrum (PROS).\n\nFour of 122 people with CLOVES at Boston Children's Hospital (3.3%) developed Wilms tumour, all by the age of two. Widened central veins raise the risk of a clot reaching the lung, especially around surgery, and fast-flow vessels near the spine can occur.\n\nCare has rested on surgery and on treating the abnormal vessels. Alpelisib (Vijoice), which blocks the overactive protein, has accelerated approval in the United States and conditional authorisation in the European Union for severe PROS from the age of two. Response is measured in shrinkage, and most people in the trials did not reach the threshold.",
    notes: ["No reliable figure for how many people have CLOVES was found in this round."],
    related: [PROS], targets: ["pik3ca"], drugs: ["alpelisib", "sirolimus", "zovegalisib"], cancers: ["wilms-tumor"], companies: ["novartis", "relay-therapeutics", "haihe-biopharma"],
    trials: trialIds, keyPapers: Object.values(P), terms: ["cloves-diagnosis", "cloves-wilms-risk", "cloves-blood-clots", "cloves-spinal-lesions", "cloves-truncal-overgrowth", "pros-medicines"],
    links: [L.alomari, L.kurek, L.criteria, L.wilms, L.embolism, L.fda, L.ema] }),

  t({ id: PROS, name: "PIK3CA-related overgrowth spectrum", aka: ["PROS", "PIK3CA-related overgrowth syndrome"],
    tldr: "PIK3CA-related overgrowth spectrum, or PROS, is the family name for conditions in which part of the body overgrows because of a chance change in the PIK3CA gene before birth. CLOVES syndrome is one of them. How much of the body is affected varies greatly from person to person.",
    summary: "The umbrella term was agreed at a National Institutes of Health workshop and published in 2015, covering fibroadipose overgrowth, hemihyperplasia multiple lipomatosis, CLOVES, macrodactyly and the related megalencephaly syndromes.\n\nAmong 35 people studied in 2014, overgrowth was present at birth in 31 and asymmetric in all; vascular malformations were found in 15 and epidermal naevi in four. A review of 1,007 people with PIK3CA variants found weakly activating variants associated with brain involvement and strongly activating ones with disease elsewhere.",
    targets: ["pik3ca"], drugs: ["alpelisib", "sirolimus"], trials: trialIds.filter((x) => x !== "nct07285005"), keyPapers: [P.criteria, P.kuentz, P.canaud],
    links: [L.criteria, doi("Keppler-Noreuil, American Journal of Medical Genetics A 2014: natural history in 35 people", "10.1002/ajmg.a.36552"), L.cohort] }),

  t({ id: "cloves-diagnosis", name: "Testing for CLOVES syndrome", category: "diagnostics", related: [HUB, PROS], targets: ["pik3ca"], keyPapers: [P.kuentz],
    tldr: "The gene change behind CLOVES is only in some cells, so a blood test usually misses it. Doctors test a small sample of affected skin or tissue instead. A negative result does not rule the condition out.",
    summary: "In 162 people referred with suspected PROS, very deep sequencing found a causal PIK3CA variant in 108 (66.7%), at levels as low as 1%. Levels were higher in skin and overgrown tissue than in blood or cheek samples, and the authors advise fresh skin or surgical samples from affected areas.\n\nUrine has been tried as a less invasive source: testing five common variants found one in six of 17 people with CLOVES (35%). In a case first seen before birth, amniocentesis with array and exome testing found nothing, and the diagnosis was made after birth.",
    links: [L.kuentz, L.urine, L.criteria, doi("Henuzet, Cureus 2025: signs of CLOVES before birth, a case and review", "10.7759/cureus.88455")] }),

  t({ id: "cloves-wilms-risk", name: "Wilms tumour risk in CLOVES syndrome", category: "clinical", related: [HUB], cancers: ["wilms-tumor"], keyPapers: [P.wilms],
    tldr: "Children with CLOVES have a raised chance of a kidney cancer called Wilms tumour, though most never get it: 4 of 122 people at one hospital did, all by age two. That hospital's doctors suggest considering a tummy ultrasound every three months until age seven. Other experts say routine scans are not needed.",
    summary: "Boston Children's Hospital reviewed 122 people with CLOVES seen between 1998 and 2016. Four developed Wilms tumour (3.3%, against about 1 in 10,000 in the general population), and the literature held four more. The authors say quarterly abdominal ultrasound to the age of seven should be considered, with most benefit likely under three.\n\nIn one person treated for Wilms tumour, the same PIK3CA variant was in the affected tissue, the urine and the tumour.\n\nExperts disagree about scanning. A French study of 267 people with PROS as a whole judged the risk of Wilms tumour to be under 5%, and found too little evidence to recommend routine abdominal imaging. An Italian consensus of 2023 says there is no international agreement.",
    notes: ["The estimate comes from one specialist hospital, which may see more severe cases. No trial has tested whether ultrasound screening improves outcomes in CLOVES."],
    links: [L.wilms, doi("Faivre, Clinical Genetics 2023: low risk of embryonic and other cancers in PROS", "10.1111/cge.14410"), doi("Gazzin, Genes 2023: Italian expert consensus on PIK3CA-related disorders", "10.3390/genes14122134"), L.urine] }),

  t({ id: "cloves-blood-clots", name: "Blood clots in CLOVES syndrome", category: "clinical", related: [HUB, PROS], keyPapers: [P.embolism],
    tldr: "Some people with CLOVES have widened veins in the chest where clots can form and travel to the lungs, above all around an operation. Surgical teams should know about this beforehand. Sudden breathlessness or chest pain needs emergency help.",
    summary: "Among 12 people with CLOVES studied at Children's Hospital Boston, 11 had widened central or chest veins. Two had a serious pulmonary embolism around surgery and one of them died; the authors advise considering aggressive preventive measures before major procedures.\n\nA pilot study in PROS and Proteus syndrome found abnormal D-dimer in half of those tested, many with vascular malformations and no clot, and no single factor that explained the risk.",
    notes: ["The 12 were selected from hospital databases by searching for widened veins, so 11 of 12 is not how common they are in CLOVES."],
    links: [L.embolism, L.thrombosis] }),

  t({ id: "cloves-spinal-lesions", name: "Fast-flow vessels near the spine in CLOVES syndrome", category: "clinical", related: [HUB],
    tldr: "In some people with CLOVES, abnormal fast-flowing blood vessels form in or beside the spine. New weakness, numbness, or loss of bladder or bowel control needs urgent medical help.",
    summary: "A 2011 report described fast-flow lesions in and beside the spine in six people with CLOVES, within or next to the overgrowth on the trunk or a birthmark. In the 2009 series of 18 people, extension of the fatty overgrowth beside and into the spinal canal was associated with serious consequences.",
    links: [L.spinal, L.alomari] }),

  t({ id: "cloves-truncal-overgrowth", name: "Overgrowth of the trunk, hands and feet in CLOVES syndrome", category: "clinical", related: [HUB], keyPapers: [P.alomari],
    tldr: "The most typical sign of CLOVES is a soft, fatty swelling on the back, chest or side, present at birth. Wide feet or hands, large fingers or toes, a gap between the first toes, birthmarks and a curved spine are also seen.",
    summary: "In the 18 people described in 2009, the fatty mass spread into neighbouring spaces and came with capillary, lymphatic, venous and arteriovenous malformations. Hands and feet were often large and wide, with macrodactyly and a wide sandal gap; scoliosis and muscle, nerve, kidney and skin malformations were also seen.\n\nThe 2007 report separating it from Proteus syndrome noted that the bone distortion typical of Proteus appeared in this condition only after major surgery.",
    links: [L.alomari, doi("Sapp, American Journal of Medical Genetics A 2007: CLOVE syndrome in seven people", "10.1002/ajmg.a.32023")] }),

  t({ id: "pros-medicines", provenance: sirolimusReview, name: "Medicines for PIK3CA-related overgrowth", category: "pharmacology", related: [HUB, PROS], drugs: ["alpelisib", "sirolimus", "zovegalisib"], trials: trialIds, keyPapers: [P.venot, P.canaud, P.sirolimus],
    tldr: "Alpelisib (Vijoice) is the medicine approved for severe PIK3CA-related overgrowth, including CLOVES. It shrinks the overgrowth by a fifth or more in a minority of people, and some feel better without that much shrinkage. Sirolimus is also used, and newer medicines are in trials.",
    summary: "Alpelisib: 19 people improved in the first report (2018). The United States approval of 5 April 2022 rests on EPIK-P1, a review of records, where 27% of 37 people had shrinkage of at least 20% at week 24; the published primary analysis gave 12 of 32 (37.5%). In the later EPIK-P2 trial, confirmed response up to week 48 was 16.7% in adults and 23.2% in those aged 6 to 17; at week 16, 11.1% and 8.9%, against none on placebo. The European Union authorised it conditionally on 15 July 2026. Common side effects are diarrhoea, mouth sores and high blood sugar.\n\nIn 23 people with paired scans, affected tissue grew by 7.9% on average over 26 weeks before sirolimus and by 0.71% over 26 weeks on it. Seven of 39 stopped because of adverse events.\n\nOthers: taselisib was stopped for safety and the main miransertib trial ended for business reasons. Zovegalisib, risovalisib (CYH33) and KP-001 are in trials.",
    links: [L.fda, L.ema, L.venot, L.canaud, L.sirolimus, { label: "EPIK-P2 posted results", url: "https://clinicaltrials.gov/study/NCT04589650" }] }),
];

type T = Omit<TrialInput, "kind" | "asOf" | "id" | "links"> & { nct: string };
const tr = (x: T): TrialInput => ({ kind: "trial", asOf, provenance, ...x, id: x.nct.toLowerCase(), targets: x.nct === "NCT07285005" ? [] : ["pik3ca"], terms: x.nct === "NCT07285005" ? [HUB] : [HUB, PROS], tags: ["rare-disease"], links: [{ label: `ClinicalTrials.gov ${x.nct}`, url: `https://clinicaltrials.gov/study/${x.nct}` }, ...(x.nct === "NCT02428296" ? [L.sirolimus] : [])] });

export const clovesTrials: TrialInput[] = [
  tr({ nct: "NCT04589650", name: "EPIK-P2: alpelisib in PIK3CA-related overgrowth", phase: "2", status: "active", started: "2021-04-19", startedType: "actual", enrolled: 236, sponsor: "Novartis", drugs: ["alpelisib"], companies: ["novartis"], setting: "Children and adults with PIK3CA-related overgrowth spectrum",
    tldr: "This trial compared alpelisib with a dummy pill for 16 weeks in people with PIK3CA-related overgrowth, then followed everyone on alpelisib. About one adult in six and one in four to five young people aged 6 to 17 had the overgrowth shrink by the trial's measure. It is closed to new patients.",
    summary: "Randomised, double-blind and placebo-controlled for 16 weeks, then two extension periods. Posted primary result, confirmed response by blinded review up to week 48 on alpelisib: 16.7% in adults and 23.2% at ages 6 to 17. At week 16: 11.1% of adults and 8.9% of the younger group on alpelisib, against 0% on placebo in both.",
    result: "Confirmed response up to week 48: 16.7% of adults and 23.2% of those aged 6 to 17 on alpelisib. No one on placebo had responded at week 16." }),
  tr({ nct: "NCT04285723", name: "EPIK-P1: review of people given alpelisib for PIK3CA-related overgrowth", phase: "observational", status: "completed", started: "2020-06-09", startedType: "actual", enrolled: 57, yearReported: 2023, sponsor: "Novartis", drugs: ["alpelisib"], companies: ["novartis"], keyPapers: [P.canaud], setting: "Severe or life-threatening PIK3CA-related overgrowth, aged two and over, treated through compassionate use",
    tldr: "Researchers went back through the records of 57 people given alpelisib before it was approved. Of 32 with complete records, 12 had their overgrowth shrink by at least a fifth after six months. It is the study the United States approval was based on.",
    summary: "Retrospective chart review with no comparison group. Primary endpoint at week 24: 12 of 32 people with complete records (37.5%) had at least a 20% reduction in target lesion volume. The FDA's analysis counted 37 people and found 27% (95% CI 14 to 44). Treatment-related adverse events occurred in 22 of 57 (38.6%), most often high blood sugar and mouth ulcers; no one died.",
    result: "12 of 32 (37.5%) had at least a 20% reduction in lesion volume at week 24; the FDA's own analysis gave 27% of 37." }),
  tr({ nct: "NCT04980833", name: "EPIK-P3: long-term alpelisib after EPIK-P1", phase: "2", status: "active", started: "2022-01-27", startedType: "actual", enrolled: 41, sponsor: "Novartis", drugs: ["alpelisib"], companies: ["novartis"], setting: "People with PIK3CA-related overgrowth who took part in EPIK-P1",
    tldr: "This study follows people from the first alpelisib study for at least five more years, to learn about side effects over the long term. It is closed to new patients and has not reported yet.",
    summary: "Open-label study preceded by a retrospective period. The primary endpoint is new or worsening adverse events of grade 3 or above. Primary completion is expected in June 2027." }),
  tr({ nct: "NCT06997588", name: "EPIK-P4: alpelisib in PIK3CA-related overgrowth", phase: "2", status: "recruiting", started: "2025-10-09", startedType: "actual", enrolled: 140, sponsor: "Novartis", drugs: ["alpelisib"], companies: ["novartis"], setting: "PIK3CA-related overgrowth, aged two and over",
    tldr: "This trial is open to people aged two and over with PIK3CA-related overgrowth. Everyone takes alpelisib by mouth every day, and doctors measure whether the overgrowth shrinks within 48 weeks.",
    summary: "Single-arm trial. The primary endpoint is confirmed objective response by blinded independent review up to week 48. Primary completion is expected in January 2029." }),
  tr({ nct: "NCT06789913", name: "ReInspire: zovegalisib (RLY-2608) in PIK3CA-related overgrowth and malformations", phase: "2", status: "recruiting", started: "2025-06-13", startedType: "actual", enrolled: 277, sponsor: "Relay Therapeutics", drugs: ["zovegalisib"], companies: ["relay-therapeutics"], setting: "PIK3CA-related overgrowth and PIK3CA-driven malformations, aged two and over",
    tldr: "This trial is testing zovegalisib, a medicine designed to block the altered PIK3CA protein and largely spare the normal one. It is open to adults and children aged two and over. No results are posted yet.",
    summary: "Three parts: dose selection; exploratory single-arm groups; and a randomised, placebo-controlled part whose primary endpoint is volumetric response at week 24. Primary completion is expected in July 2031." }),
  tr({ nct: "NCT07285005", name: "S-KY: KP-001 in venous or lymphatic malformations, Klippel-Trenaunay or CLOVES syndrome", phase: "3", status: "recruiting", started: "2026-05-13", startedType: "actual", enrolled: 150, sponsor: "Kaken Pharmaceutical", setting: "Common venous or lymphatic malformation, Klippel-Trenaunay or CLOVES syndrome, aged two and over",
    tldr: "This large trial compares a medicine called KP-001 with a dummy treatment in people aged two and over, including people with CLOVES. Scans at 24 weeks show whether the abnormal vessels have shrunk. Sites are planned in North America, Taiwan and South Korea.",
    summary: "Double-blind, randomised, placebo-controlled, adaptive trial. The primary endpoint is the ratio of target lesion volume on MRI before treatment and at 24 weeks. Primary completion is expected in February 2028." }),
  tr({ nct: "NCT06975618", name: "CYH33 (risovalisib) in PIK3CA-related overgrowth and vascular malformations", phase: "1/2", status: "recruiting", started: "2023-08-22", startedType: "actual", enrolled: 141, sponsor: "Haihe Biopharma", companies: ["haihe-biopharma"], setting: "PIK3CA-related overgrowth and PIK3CA-related vascular malformations",
    tldr: "This trial is finding a safe dose of a medicine called CYH33, then measuring whether overgrowth and abnormal vessels shrink after 24 weeks. It is open to new patients.",
    summary: "Phase 1 sets the maximum tolerated or recommended dose; phase 2 measures objective response at week 24 by blinded independent review, in separate overgrowth and vascular malformation groups. Primary completion is expected in December 2029." }),
  tr({ nct: "NCT07978932", name: "CYH33 (risovalisib) in children aged 2 to 11", phase: "2", status: "planned", started: "2026-12", startedType: "estimated", enrolled: 24, sponsor: "Haihe Biopharma", companies: ["haihe-biopharma"], setting: "Children aged 2 to 11 with PIK3CA-related overgrowth or vascular malformations needing systemic treatment",
    tldr: "This planned trial will test a medicine called CYH33 in children aged 2 to 11 with PIK3CA-related overgrowth or abnormal blood vessels. It had not opened when checked on 8 December 2026.",
    summary: "Two groups by body weight, 20 kg and over and 10 to under 20 kg. The primary endpoints are blood levels of the drug and safety." }),
  tr({ nct: "NCT05983159", name: "TARGET-VM: targeted medicines for vascular malformations", phase: "2", status: "recruiting", started: "2024-09-13", startedType: "actual", enrolled: 50, sponsor: "Murdoch Children's Research Institute", drugs: ["alpelisib"], setting: "Slow-flow or fast-flow vascular malformations with a matching gene variant, aged two and over",
    tldr: "This trial matches people with abnormal blood vessels to one of two medicines by their gene change: alpelisib or mirdametinib. Success is judged on each person's most troublesome symptom after 48 weeks.",
    summary: "Alpelisib for slow-flow malformations and mirdametinib for fast-flow ones. The primary endpoint is a set improvement in the most significant symptom on a patient-reported measure (VM-PSOM) at 48 weeks." }),
  tr({ nct: "NCT03094832", name: "MOSAIC: miransertib in PIK3CA-related overgrowth and Proteus syndrome", phase: "1/2", status: "withdrawn", started: "2017-05-16", startedType: "actual", enrolled: 50, sponsor: "ArQule (Merck Sharp & Dohme)", setting: "PIK3CA-related overgrowth and Proteus syndrome, aged two and over",
    tldr: "This trial tested a medicine called miransertib in people with PIK3CA-related overgrowth or Proteus syndrome. The company ended it early for business reasons.",
    summary: "Open-label trial terminated early; the registry gives \"business reasons\". Posted results cover safety: two people, both in part A, stopped treatment because of an adverse event." }),
  tr({ nct: "NCT03290092", name: "TOTEM: taselisib in overgrowth", phase: "1/2", status: "withdrawn", started: "2017-07-31", startedType: "actual", enrolled: 19, sponsor: "Dijon University Hospital", setting: "PIK3CA-related overgrowth, aged 16 to 65",
    tldr: "This trial tested a medicine called taselisib. It was stopped early for safety after two serious, unexpected reactions.",
    summary: "The registry states that the trial was stopped early for safety reasons, in accordance with the protocol, after two suspected unexpected serious adverse reactions." }),
  tr({ nct: "NCT02443818", name: "PROMISE: sirolimus in PIK3CA-related overgrowth (France)", phase: "2", status: "completed", started: "2015-05", startedType: "actual", enrolled: 16, sponsor: "Dijon University Hospital", drugs: ["sirolimus"], setting: "PIK3CA-related overgrowth, aged 3 to 65",
    tldr: "This small pilot study in France tested sirolimus in people with PIK3CA-related overgrowth, using scans to measure the overgrown tissue. It has finished.",
    summary: "Pilot study. The primary endpoint is change in excess tissue volume on MRI at 6 and 12 months. No results are posted on the registry." }),
  tr({ nct: "NCT02428296", provenance: sirolimusReview, name: "Sirolimus for segmental overgrowth (National Institutes of Health)", phase: "2", status: "completed", started: "2015-04-23", startedType: "actual", enrolled: 39, yearReported: 2019, sponsor: "National Human Genome Research Institute", drugs: ["sirolimus"], keyPapers: [P.sirolimus], setting: "PIK3CA-related overgrowth, aged 3 to 65",
    tldr: "Across three centres, affected tissue grew more slowly on low-dose sirolimus. Seven of 39 participants stopped because of adverse events.",
    summary: "Researchers pooled results from the United States, France and the United Kingdom. They measured tissue at the start, after 26 weeks without treatment and after another 26 weeks on sirolimus. Among 23 people with paired scans, average growth at affected sites fell from 7.9% to 0.71%. The difference was 7.2 percentage points. There was no placebo group.",
    result: "Affected tissue still grew on average, but more slowly during treatment. Seven of 39 people stopped because of adverse events." }),
];

type Pa = Omit<PaperInput, "kind" | "asOf" | "links"> & { doi: string; pmid: string };
const p = (x: Pa): PaperInput => ({ kind: "paper", asOf, provenance, ...x, targets: ["pik3ca"], terms: [HUB, ...(x.terms ?? [])], tags: ["rare-disease"], links: [doi(`${x.journal} ${x.year}`, x.doi), { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${x.pmid}/` }] });
const ABSTRACT = "Read from the abstract only.";

export const clovesPapers: PaperInput[] = [
  p({ id: P.sapp, name: "Newly delineated syndrome of congenital lipomatous overgrowth, vascular malformations, and epidermal nevi (CLOVE syndrome) in seven patients", journal: "American Journal of Medical Genetics Part A", year: 2007, doi: "10.1002/ajmg.a.32023", pmid: "17963221", authors: "Sapp JC, Turner JT, van de Kamp JM, et al.", paperType: "observational", participants: 7,
    tldr: "This paper first named the condition. Seven people who had been told they had Proteus syndrome turned out to have something different.",
    summary: "Seven people diagnosed with Proteus syndrome did not meet its criteria and had a different course: complex vascular malformations of the trunk, abnormal fat, scoliosis and enlarged bones without progressive bony overgrowth.",
    findings: ["Bone distortion, typical of Proteus syndrome, occurred in CLOVE syndrome only after major or radical surgery."], whatItMeans: "Families got a correct name for the condition, and surgeons a reason for caution.", caveats: ["Seven people.", ABSTRACT] }),
  p({ id: P.alomari, name: "Characterization of a distinct syndrome that associates complex truncal overgrowth, vascular, and acral anomalies: a descriptive study of 18 cases of CLOVES syndrome", journal: "Clinical Dysmorphology", year: 2009, doi: "10.1097/mcd.0b013e328317a716", pmid: "19011570", authors: "Alomari AI", paperType: "observational", participants: 18,
    tldr: "Doctors at one Boston hospital described 18 people with the same pattern of fatty swelling on the trunk, abnormal vessels and wide hands and feet.",
    summary: "A seven-year review of a vascular anomalies database found 18 unrelated people with the same pattern, in which the fatty truncal mass was the uniform feature.",
    findings: ["The fatty mass spread into nearby spaces and came with several kinds of vascular malformation.", "Extension beside and into the spine was associated with serious consequences."], whatItMeans: "It set out the features doctors still use to recognise CLOVES.", caveats: ["One specialist hospital.", ABSTRACT] }),
  p({ id: P.embolism, name: "CLOVES syndrome with thoracic and central phlebectasia: increased risk of pulmonary embolism", journal: "The Journal of Thoracic and Cardiovascular Surgery", year: 2010, doi: "10.1016/j.jtcvs.2010.04.023", pmid: "20537357", authors: "Alomari AI, Burrows PE, Lee EY, et al.", paperType: "observational", participants: 12, terms: ["cloves-blood-clots"],
    tldr: "Widened veins in the chest can let clots reach the lungs in people with CLOVES. Two of the 12 people studied had a serious clot around an operation.",
    summary: "Records and scans of 12 people with CLOVES documented central and thoracic phlebectasia in 11.",
    findings: ["Two people had a serious pulmonary embolism around surgery, and one died."], whatItMeans: "Preventing clots should be planned before any major operation.", caveats: ["The search looked for people with widened veins, so it cannot say how common they are.", ABSTRACT] }),
  p({ id: P.kurek, name: "Somatic mosaic activating mutations in PIK3CA cause CLOVES syndrome", journal: "American Journal of Human Genetics", year: 2012, doi: "10.1016/j.ajhg.2012.05.006", pmid: "22658544", authors: "Kurek KC, Luks VL, Ayturk UM, et al.", paperType: "basic", participants: 6,
    tldr: "This paper found the cause of CLOVES: a change in the PIK3CA gene that arises by chance in the embryo and is present in only some cells.",
    summary: "Sequencing of affected tissue from six people found PIK3CA mutations in all six, the same ones seen in cancer cells.",
    findings: ["Mutant allele frequency was 3% to 30% in affected tissue."], whatItMeans: "Parents did not pass it on, and cancer medicines aimed at the same protein became worth trying.", caveats: ["Six people.", ABSTRACT] }),
  p({ id: P.criteria, name: "PIK3CA-related overgrowth spectrum (PROS): diagnostic and testing eligibility criteria, differential diagnosis, and evaluation", journal: "American Journal of Medical Genetics Part A", year: 2015, doi: "10.1002/ajmg.a.36836", pmid: "25557259", authors: "Keppler-Noreuil KM, Rios JJ, Parker VE, et al.", paperType: "guideline", terms: [PROS],
    tldr: "Experts and patient groups agreed one family name, PROS, for the overgrowth conditions caused by PIK3CA, and how to recognise and test for them.",
    summary: "Consensus from a National Institutes of Health workshop, proposing key diagnostic features, criteria for testing and preliminary recommendations for assessment.",
    findings: ["PROS covers CLOVES, fibroadipose overgrowth, hemihyperplasia multiple lipomatosis, macrodactyly and related megalencephaly conditions."], whatItMeans: "A shared definition let people with different names for the same cause join the same trials.", caveats: ["Expert consensus, described by its authors as preliminary.", ABSTRACT] }),
  p({ id: P.wilms, name: "Sonographic screening for Wilms tumor in children with CLOVES syndrome", journal: "Pediatric Blood & Cancer", year: 2017, doi: "10.1002/pbc.26684", pmid: "28627003", authors: "Peterman CM, Fevurly RD, Alomari AI, et al.", paperType: "observational", participants: 122, cancers: ["wilms-tumor"], terms: ["cloves-wilms-risk"],
    tldr: "Of 122 people with CLOVES at one hospital, four developed the kidney cancer Wilms tumour, all by the age of two. The authors suggest considering regular ultrasound scans until seven.",
    summary: "Retrospective review of 122 people with CLOVES seen between 1998 and 2016, with a literature search that found four more cases.",
    findings: ["Four of 122 (3.3%) developed Wilms tumour, against about 1 in 10,000 in the general population."], whatItMeans: "It is the main evidence behind ultrasound checks for young children with CLOVES.", caveats: ["One specialist hospital and four cases.", "It did not test whether screening improves outcomes.", ABSTRACT] }),
  p({ id: P.kuentz, name: "Molecular diagnosis of PIK3CA-related overgrowth spectrum (PROS) in 162 patients and recommendations for genetic testing", journal: "Genetics in Medicine", year: 2017, doi: "10.1038/gim.2016.220", pmid: "28151489", authors: "Kuentz P, St-Onge J, Duffourd Y, et al.", paperType: "observational", participants: 162, terms: [PROS, "cloves-diagnosis"],
    tldr: "In 162 people with suspected PIK3CA-related overgrowth, a sensitive gene test found the cause in two out of three. Affected skin or tissue worked far better than blood.",
    summary: "Ultradeep sequencing of PIK3CA in several tissues found causal mutations in 108 of 162 people, with mutant allele levels as low as 1%.",
    findings: ["Diagnosis was made in 66.7% overall: 74% of syndromic and 35.5% of isolated cases."], whatItMeans: "If a blood test was negative, testing affected tissue may still find the answer.", caveats: ["All PROS, not CLOVES alone.", ABSTRACT] }),
  p({ id: P.venot, name: "Targeted therapy in patients with PIK3CA-related overgrowth syndrome", journal: "Nature", year: 2018, doi: "10.1038/s41586-018-0217-9", pmid: "29899452", authors: "Venot Q, Blanc T, Rabia SH, et al.", paperType: "translational", participants: 19, drugs: ["alpelisib"], terms: ["pros-medicines"],
    tldr: "A cancer medicine, alpelisib, was given to 19 people with PIK3CA-related overgrowth after it worked in mice. The authors report that symptoms improved in all 19.",
    summary: "A mouse model of PROS and CLOVES improved on BYL719 (alpelisib), and 19 people were then treated.",
    findings: ["The authors report smaller vascular tumours, improved heart failure and less scoliosis."], whatItMeans: "It opened the way to the first approved medicine for these conditions.", caveats: ["No comparison group; later studies found measurable shrinkage in a minority.", ABSTRACT] }),
  p({ id: P.sirolimus, provenance: sirolimusReview, name: "Safety and efficacy of low-dose sirolimus in the PIK3CA-related overgrowth spectrum", journal: "Genetics in Medicine", year: 2019, doi: "10.1038/s41436-018-0297-9", pmid: "30270358", authors: "Parker VER, Keppler-Noreuil KM, Faivre L, et al.", paperType: "nonrandomized-trial", studyRole: "pooled-analysis", trials: ["nct02428296", "nct02443818"], participants: 39, drugs: ["sirolimus"], terms: [PROS, "pros-medicines"],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT02443818", url: "https://clinicaltrials.gov/study/NCT02443818", relation: "primary-study", statedIn: "methods", note: "France" },
      { registry: "EudraCT", id: "2014-000484-41", relation: "primary-study", statedIn: "methods", note: "United Kingdom" },
      { registry: "ClinicalTrials.gov", id: "NCT02428296", url: "https://clinicaltrials.gov/study/NCT02428296", relation: "primary-study", statedIn: "methods", note: "United States" },
    ],
    sampleFlow: [
      { stage: "Screened", n: 41 },
      { stage: "Enrolled across all three centres", n: 39 },
      { stage: "Finished 26 weeks of dosing", n: 30, excluded: [{ reason: "Adverse events", n: 7 }, { reason: "Dosing paused at one centre after 23 weeks", n: 2 }] },
    ],
    cohorts: [
      { name: "Safety analysis", role: "study-cohort", n: 39, subgroups: [{ label: "Children under 16", n: 22 }, { label: "Participants aged 16 or older", n: 17 }] },
      { name: "Paired measurements of affected and unaffected tissue by DXA", role: "study-cohort", n: 23, period: "Weeks 0, 26 and 52", subgroups: [{ label: "Predominantly fatty tissue overgrowth", n: 17 }, { label: "Other patterns of overgrowth", n: 6 }] },
      { name: "Usable serial MRI scans", role: "study-cohort", n: 10, description: "Of 20 participants considered for MRI analysis, ten had usable scans and six had scans covering both affected and unaffected sites." },
      { name: "Adults with quality of life scores", role: "study-cohort", n: 9, dataType: "WHOQOL-BREF" },
      { name: "Children with quality of life scores", role: "study-cohort", n: 15, dataType: "PedsQL" },
    ],
    tldr: "In people with PIK3CA-related overgrowth, affected tissue grew more slowly on low-dose sirolimus. Side effects were common.",
    summary: "The three centres enrolled 39 people. Thirty completed 26 weeks of treatment and 23 had scans that allowed a comparison of affected and unaffected sites. The researchers measured tissue at the start, after 26 weeks without treatment and after 26 weeks on sirolimus.\n\nSupplementary Table S4 shows that affected tissue grew by 7.9% on average before treatment and by 0.71% during treatment. The difference of 7.2 percentage points describes a slowing of growth. Unaffected tissue grew by 4.8% and 6.5% over the same periods.",
    findings: ["The change in growth was statistically significant at affected sites (p=0.04). At unaffected sites it was not (p=0.48).", "The researchers found no clear change in quality of life in adults or children.", "Of 39 people, 28 had at least one adverse event that researchers judged possibly, probably or definitely related to sirolimus. Seven stopped because of adverse events."],
    whatItMeans: "The scans suggest that growth slowed. They do not show that existing overgrowth shrank on average.",
    caveats: ["Everyone had the untreated period first. Without a placebo group, the study cannot separate the effect of treatment from changes in growth over time.", "The study included several forms of PIK3CA-related overgrowth, including CLOVES.", "Table 2 reports serious adverse events in 11 people. The text counts 12 across both periods and does not explain the difference."] }),
  p({ id: P.canaud, name: "Alpelisib for treatment of patients with PIK3CA-related overgrowth spectrum (PROS)", journal: "Genetics in Medicine", year: 2023, doi: "10.1016/j.gim.2023.100969", pmid: "37634128", authors: "Canaud G, Lopez Gutierrez JC, Irvine AD, et al.", paperType: "real-world", participants: 57, changedPractice: true, drugs: ["alpelisib"], terms: [PROS, "pros-medicines"],
    tldr: "Records of 57 people given alpelisib showed the overgrowth shrank by at least a fifth in 12 of the 32 with complete records.",
    summary: "EPIK-P1, a retrospective chart review of compassionate use in severe or life-threatening PROS.",
    findings: ["12 of 32 (37.5%) met the primary endpoint at week 24.", "22 of 57 (38.6%) had a treatment-related side effect; there were no deaths."], whatItMeans: "It is the evidence behind the United States approval of Vijoice.", caveats: ["No comparison group, and 25 of 57 people were not in the main analysis.", "All PROS, not CLOVES alone.", ABSTRACT] }),
];
