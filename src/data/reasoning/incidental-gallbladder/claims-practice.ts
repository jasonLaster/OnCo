import type { ClaimInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { ADJUVANT, CLEAR, DEEP, IGBC, INDEX, INVASIVE, T1B } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const guide = (label: string, url: string, text: string): Line => ({
  direction: "supports", inference: "guideline", quote: { label, url, text, checkedOn: "2026-12-11" },
});
const ahpba = (text: string) => guide("AHPBA expert consensus, abstract", "https://pubmed.ncbi.nlm.nih.gov/26172135/", text);
const brazil = (text: string) => guide("Brazilian consensus on incidental gallbladder carcinoma", "https://pmc.ncbi.nlm.nih.gov/articles/PMC7357549/", text);
const review = (text: string) => guide("Søreide systematic review, abstract", "https://pubmed.ncbi.nlm.nih.gov/30582640/", text);
const asco = (text: string) => guide("ASCO adjuvant therapy guideline", "https://pubmed.ncbi.nlm.nih.gov/30856044/", text);
const practice = (id: string, situation: Situation, statement: string, ...evidence: Line[]): ClaimInput =>
  ({ id: `igbc-${id}`, kind: "practice", situation, statement, evidence });

export const practiceClaims: ClaimInput[] = [
  practice("observe", CLEAR, "After complete removal of confirmed Tis or T1a disease, the consensus supports no further resection.",
    brazil("For Tis and T1a tumors no further resection is required."),
    brazil("Re-resection may also be considered in patients with T1a disease if the histopathological report is from an unreliable center or the paraffin blocks are not available for review.")),
  // An upper limit across series cannot be encoded as a point estimate of survival.
  {
    id: "igbc-mucosa", kind: "prognosis", situation: CLEAR,
    statement: "The review reports 5-year survival up to 100% for mucosal disease after cholecystectomy alone, without a separate estimate by duct margin.",
    evidence: [{ ...review("Patients with cancers confined to the mucosa (T1a or less) had 5-year survival rates of up to 100 per cent after cholecystectomy alone."), inference: "rate-description" }],
  },
  practice("sample", INDEX, "AHPBA calls for extensive sampling of cancer or dysplasia and specifies a minimum of three sections plus the cystic duct margin for routine specimens in high-incidence areas.",
    ahpba("In summary, within high incidence areas, the assessment of routine gallbladder specimens should include the microscopic evaluation of a minimum of three sections and the cystic duct margin; specimens with dysplasia or proven cancer should be extensively sampled."),
    brazil("Therefore, the cystic duct margin status should be reported for each patient with incidental gallbladder cancer.")),
  practice("duct", INDEX, "A positive cystic duct margin needs review for clearance, with bile duct resection only if necessary to obtain clear margins.",
    ahpba("Re-resection should include complete portal lymphadenectomy and bile duct resection only when needed to achieve a negative margin (R0) resection."),
    guide("Zaidi et al., extent of re-resection", "https://pmc.ncbi.nlm.nih.gov/articles/PMC8289444/",
      "The most likely clinical scenario that necessitates a bile duct resection is a positive cystic duct margin at the time of the original cholecystectomy that cannot be converted to negative without a bile duct resection and reconstruction.")),
  practice("completion", INVASIVE, "AHPBA recommends re-resection for incidental T1b, T2 or T3 unless advanced disease or poor performance status precludes it.",
    ahpba("Patients with T1b, T2 or T3 disease that is incidentally identified in a cholecystectomy specimen should undergo re-resection unless this is contraindicated by advanced disease or poor performance status."),
    review("For cancers invading the muscle layer of the gallbladder wall (T1b or above), reresection is recommended. The type, extent and timing of reresection remain controversial.")),
  practice("extent", INVASIVE, "Completion surgery includes portal lymph node dissection and may remove the liver bed or segments IVb and V to achieve clear margins.",
    ahpba("Primary resection of patients with early T-stage (T1b-2) disease should include en bloc resection of adjacent liver parenchyma."),
    brazil("Both gallbladder bed resection and segments IVb and V resection are an oncological acceptable procedure provided R0 resection is achieved."),
    ahpba("Re-resection should include complete portal lymphadenectomy and bile duct resection only when needed to achieve a negative margin (R0) resection.")),
  practice("nodes", INVASIVE, "AHPBA aims to recover at least six nodes and advises against radical resection for confirmed spread to what it called N2 nodal stations.",
    ahpba("Adequate lymphadenectomy includes assessment of any suspicious regional nodes, evaluation of the aortocaval nodal basin, and a goal recovery of at least six nodes."),
    ahpba("Patients with confirmed metastases to N2 nodal stations do not benefit from radical resection and should receive systemic and/or palliative treatments.")),
  practice("stage", INVASIVE, "Reassess spread with contrast imaging before another operation and discuss whether staging laparoscopy or PET would change the plan.",
    ahpba("The minimum staging evaluation of patients with suspected or proven gallbladder cancer includes contrasted cross-sectional imaging and diagnostic laparoscopy."),
    review("Routine laparoscopic staging before reresection is not warranted for all stages."),
    review("Observation time may be used for new cross-sectional imaging with CT and MRI."),
    review("Gallbladder cancers are PET-avid, and PET may detect residual disease and thus prevent unnecessary surgery.")),
  practice("spill-history", INDEX, "Review the operative record for perforation, bile spillage and use of a retrieval bag when assessing the risk of spread.",
    brazil("Information about the type of surgery performed, gallbladder perforation, bile spillage and the use of retrieval bag are essentials for identifying the risk of peritoneal carcinomatosis and define prognosis."),
    brazil("The use of a plastic retrieval bag does not exclude the risk of disease recurrence at port sites.")),
  practice("port-excision", IGBC, "The review found no survival benefit from routinely removing the keyhole surgery sites.",
    review("Routine resection of port sites has no effect on survival.")),
  practice("uk", IGBC, "NHS guidance describes making a treatment plan with a specialist team.",
    guide("NHS, treatment for gallbladder cancer", "https://www.nhs.uk/conditions/gallbladder-cancer/treatment/",
      "The specialist care team looking after you will: explain the treatments, benefits and side effects work with you to create a treatment plan that is best for you")),
  practice("sequence", DEEP, "OPT-IN compares perioperative chemotherapy with chemotherapy only after re-resection for incidental T2 or T3.",
    guide("OPT-IN, registration, eligibility", "https://clinicaltrials.gov/study/NCT04559139",
      "Patient must have histologically-confirmed T2 or T3 gallbladder cancer discovered incidentally at the time of or following routine cholecystectomy for presumed benign disease"),
    guide("OPT-IN, registration, primary outcome", "https://clinicaltrials.gov/study/NCT04559139",
      "Will compare patients with incidental gallbladder cancer (IGBC) who receive perioperative chemotherapy prior to and after re-resection with patients who receive only adjuvant chemotherapy after re-resection.")),
  practice("offer", ADJUVANT, "ASCO recommends offering 6 months of capecitabine after biliary cancer resection.",
    asco("Based on evidence from a phase III randomized controlled trial, patients with resected biliary tract cancer should be offered adjuvant capecitabine chemotherapy for a duration of 6 months."),
    asco("The dosing used in this trial is described in the qualifying statements, while it should be noted that the dose of capecitabine may also be determined by institutional and regional practices.")),
  practice("t1b-adjuvant", { ...ADJUVANT, ...T1B }, "The Brazilian panel advised against additional chemotherapy after complete resection of T1b disease.",
    brazil("For histologically-proven T1a and T1b gallbladder cancers if the gallbladder was completely resected during the previous surgery or after re-resection no additional chemotherapy should be offered.")),
  practice("radiation", ADJUVANT, "ASCO allows discussion of chemoradiation after microscopic margin involvement, and AHPBA discusses adjuvant therapy even after clear margins in node-positive disease.",
    asco("Patients with extrahepatic cholangiocarcinoma or gallbladder cancer and a microscopically positive surgical resection margin (R1 resection) may be offered chemoradiation therapy."),
    ahpba("Following R0 resection of T2-4 disease in N1 gallbladder cancer, patients should be considered for adjuvant systemic chemotherapy and/or chemoradiotherapy."),
    guide("SWOG S0809, study design in title", "https://pubmed.ncbi.nlm.nih.gov/25964250/",
      "SWOG S0809: A Phase II Intergroup Trial of Adjuvant Capecitabine and Gemcitabine Followed by Radiotherapy and Concurrent Capecitabine in Extrahepatic Cholangiocarcinoma and Gallbladder Carcinoma.")),
  practice("ascot", ADJUVANT, "ASCOT supports consideration of adjuvant S-1 in Asian patients after biliary cancer resection.",
    guide("ASCOT, interpretation", "https://pubmed.ncbi.nlm.nih.gov/36681415/",
      "Although long-term clinical benefit would be needed for a definitive conclusion, a significant improvement in survival suggested adjuvant S-1 could be considered a standard of care for resected biliary tract cancer in Asian patients.")),
  {
    id: "igbc-licence", kind: "practice", situation: ADJUVANT,
    statement: "The EU Teysuno indications cover gastric and colorectal cancers and do not list biliary cancer.",
    evidence: [{ ...guide("EMA, Teysuno, therapeutic indication", "https://www.ema.europa.eu/en/medicines/human/EPAR/teysuno",
      "Teysuno is indicated in adults: - for the treatment of advanced gastric cancer when given in combination with cisplatin (see section 5.1). - as monotherapy or in combination with oxaliplatin or irinotecan, with or without bevacizumab, for the treatment of patients with metastatic colorectal cancer for whom it is not possible to continue treatment with another fluoropyrimidine due to hand-foot syndrome or cardiovascular toxicity that developed in the adjuvant or metastatic setting."), inference: "regulatory" }],
  },
];
