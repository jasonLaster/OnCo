import type { ClaimInput, EvidenceLine, SourceQuote } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms, bindings } from "./bindings";
import { egct } from "./cohorts";
import * as s from "./situations";

export const checkedOn = "2026-12-12";
export const pdq = "https://www.cancer.gov/types/extragonadal-germ-cell/hp/extragonadal-treatment-pdq";
export const guideline = "https://pmc.ncbi.nlm.nih.gov/articles/PMC11467073/";
export const tiger = "https://clinicaltrials.gov/study/NCT02375204";

const source = (label: string, url: string) => (text: string): SourceQuote => ({ label, url, text, checkedOn });
const nci = source("NCI, Extragonadal Germ Cell Tumors Treatment (PDQ)", pdq);
const seom = source("SEOM-GG clinical guidelines for germ cell tumours", guideline);
const paper = (label: string, pmid: string) => source(label, "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/");
const nichols = paper("Nichols and colleagues, randomised comparison of VIP and BEP", "9552027");
export const origin = paper("Scholz and colleagues, testicular origin", "11863093")("So-called primary extragonadal germ cell tumors in the retroperitoneum are very likely a rare or non-existing entity and should be considered as metastases of a viable or burned-out testicular cancer until proven otherwise.");
export const deaths = paper("Richardson and colleagues, Indiana salvage series", "38768296")("There were three treatment-related deaths.");
export const progression = paper("Bokemeyer and colleagues, international analysis", "11919246")("A significantly lower progression-free survival rate was found in seminoma patients treated with initial radiotherapy alone compared with chemotherapy.");
const cycles = seom("Patients with intermediate- and poor-risk IGCCCG should be treated with four cycles of BEP, whereas patients with good-risk IGCCCG can be safely treated with three cycles of BEP [27].");
const resect = seom("In patients with NSGCT and post-chemotherapy negative tumor markers, FDG-PET CT is not recommended, and all residual retroperitoneal lymph nodes ≥1 cm or residual masses in other locations should be resected if technically feasible");

function practice(id: string, situation: Situation, arm: keyof typeof arms, statement: string, ...quotes: SourceQuote[]): ClaimInput {
  return { id: egct(id), kind: "practice", situation, intervention: arms[arm], statement,
    evidence: quotes.map(quote => ({ quote, direction: "supports", inference: quote.url === pdq || quote.url === guideline || quote.url.startsWith("https://uroweb.org/") ? "guideline" : "rate-description" })) };
}

function measured(id: string, kind: ClaimInput["kind"], inference: EvidenceLine["inference"], statement: string): ClaimInput {
  const result = egct(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing extragonadal germ cell binding for " + result);
  const { population, intervention, comparator, endpoint } = binding;
  return { id: result, kind, situation: population, intervention, comparator, outcome: { endpoint }, statement,
    evidence: [{ result, direction: "supports", inference }] };
}

export const claims: ClaimInput[] = [
  practice("workup", s.workup, "ultrasound", "Check for a testicular primary with an examination and scrotal ultrasound.",
    nci("Gonadal origin should be excluded by careful testicular examination and ultrasound."),
    seom("Tumor markers (AFP, bHCG, and LDH) should be performed before surgery as they support diagnosis of TGCT and may be indicative of subtype."),
    seom("By contrast, serum bHCG is elevated in less than 20% of testicular seminomas, and AFP is not elevated in pure seminomas where an increase of AFP indicates a non-seminoma component.")),
  practice("origin", { ...s.workup, cancer: s.abdomen }, "ultrasound", "A retroperitoneal mass may come from a testicular tumour that has regressed and left a scar.", origin),
  practice("bep", s.first, "bep", "IGCCCG good risk calls for three cycles of BEP and intermediate or poor risk for four.", cycles,
    seom("The above recommendations also apply to extragonadal retroperitoneal and mediastinal tumors.")),
  practice("lung", s.first, "bleomycin", "Age, lung disease and planned chest surgery can weigh against bleomycin.",
    seom("An absolute or relative contraindication to bleomycin may exist in patients over 40 years of age, those with pulmonary disease, heavy smokers, athletes or professionals who require a high lung capacity, and those with mediastinal tumors or lung metastases, especially if extensive pulmonary resection or radiation is planned after chemotherapy [28]."),
    seom("Bleomycin toxicity should be suspected in any patient with sudden onset of cough or dyspnea.")),
  practice("ep", { ...s.first, egctRisk: ["good", "good-local"] }, "ep", "Four cycles of EP are an alternative for good risk when the team avoids bleomycin.",
    seom("If there is a contraindication to bleomycin in patients with IGCCCG good prognosis tumors, four cycles of EP [30] may be used as an alternative, although slightly statistically non-significant worse results have been reported in two randomised trials in NSGCT [31, 32].")),
  practice("vip", s.first, "vip", "For intermediate or poor risk, VIP can replace BEP when bleomycin poses a risk.",
    seom("The standard therapy for patients with intermediate and poor risk patients consists of four cycles of BEP chemotherapy. As an alternative, four cycles of VIP can be used when there is an absolute or relative contraindication for bleomycin"),
    seom("For patients with advanced IGCCCG intermediate or poor prognosis tumors, the alternative first line schedule is VIP (Table 5) plus prophylactic G-CSF [33, 34].")),
  practice("risk", s.poor, "risk", "A primary mediastinal non-seminoma is poor risk under IGCCCG regardless of markers.",
    nci("Poor Prognosis Nonseminoma Mediastinal primary or Nonpulmonary visceral metastases or Poor markers–any of: AFP greater than 10,000 ng/mL or Beta-hCG greater than 50,000 IU/L (1,000 ng/mL) or LDH greater than 10 × upper limit of normal")),
  practice("thoracic-plan", s.poor, "vip", "Indiana specialists favour VIP when extensive chest surgery is expected for primary mediastinal non-seminoma.",
    paper("Albany and Einhorn, Indiana University practice", "23422328")("At Indiana University, we recommend etoposide (VP-16), ifosfamide and cisplatin (VIPx4) instead of bleomycin, etoposide and platinum (BEPx4) to prevent pulmonary complications, as these patients require extensive thoracic surgical resection."),
    seom("Chemotherapy BEP, EP or VIP should be chosen according to the above general recommendations for each IGCCCG prognostic subgroup, balancing the ability to control disease while minimizing the risk of bleomycin toxicity, taking into account the possibility of future mediastinal surgery and the potential need for partial lung resection.")),
  measured("vip-os", "effect", "randomized-comparison", "Across advanced germ cell tumours, two-year overall survival was 74% with VIP and 71% with BEP. The difference was not statistically significant."),
  practice("vip-harm", s.first, "vip", "Severe blood and urinary side effects were more common with VIP in the randomised trial.",
    nichols("Grade 3 or worse toxicity, particularly hematologic and genitourinary toxicity, was significantly more common in patients who received VIP.")),
  measured("respiratory", "safety", "observational-comparison", "In the surgical series by Kesler and colleagues for primary mediastinal non-seminoma after chemotherapy, postoperative acute respiratory distress syndrome occurred in 14.8% (25 of 169) after bleomycin-containing chemotherapy versus 2.6% (2 of 77) after non-bleomycin regimens (P = 0.004)."),
  measured("blood", "prognosis", "observational-rate", "In the international series, all 17 associated blood disorders occurred among the 287 people with primary mediastinal non-seminoma."),
  practice("radiation", s.local, "radiation", "Radiotherapy is an option for selected small localised retroperitoneal seminomas.",
    nci("Practically speaking, patients with localized relatively small tumors are usually treated initially with radiation therapy, while those with very bulky tumors or nonlocalized tumors are treated with etoposide-based and cisplatin-based chemotherapy regimens.")),
  practice("progression", s.seminoma, "radiation", "In a retrospective series of extragonadal seminoma, progression-free survival was lower with radiotherapy alone than with chemotherapy.", progression),
  practice("observe", s.observe, "observe", "After chemotherapy for seminoma, mass size guides observation and delayed PET assessment.",
    seom("Conservative follow-up is recommended for seminoma residual masses <3 cm. For residual masses ≥3 cm, the decision should be based on the result of a FDG PET/CT done at least 6 weeks after the last dose of bleomycin. Surveillance is recommended for patients with negative PET-CT."),
    source("EAU, management of residual seminoma", "https://uroweb.org/guidelines/testicular-cancer/chapter/disease-management")("It should not be performed until at least two months after completion of chemotherapy, as inflammation and the desmoplastic reaction induced by chemotherapy may result in a false positive result [204]."),
    seom("In positive tumor masses on PET-CT, consider biopsy followed by resection or salvage treatment if viable residual tumor is confirmed")),
  practice("nodes", s.nodes, "nodes", "After markers normalise, discuss removing residual retroperitoneal nodes at least one centimetre across.", resect),
  practice("thoracic", s.thoracic, "thoracic", "Discuss complete removal of residual mediastinal non-seminoma when feasible.", resect,
    seom("Removal of all residual masses after chemotherapy plays an important role in the treatment of these tumors and should be performed whenever technically possible [46].")),
  practice("tip", s.salvage, "tip", "TIP is a conventional-dose salvage option after cisplatin treatment.",
    seom("In the CDCT approach, the most commonly used salvage regimen after BEP is four cycles of TIP with GCSF support [66–68].")),
  practice("veip", s.salvage, "veip", "VeIP is a conventional-dose alternative for selected patients.",
    seom("The regimen VeIP and VIP, with vinblastine or etoposide respectively instead of paclitaxel, could be an alternative in some patients [69] (Table 4).")),
  practice("transplant", s.salvage, "transplant", "High-dose carboplatin and etoposide with autologous stem cell support is a salvage option.",
    seom("One of them consists of two cycles of HDCT with carboplatin and etoposide with autologous peripheral-blood hematopoietic stem cells support preceded by one or two cycles of standard-dose chemotherapy with VeIP or VIP, that are used for leukapheresis of peripheral-blood stem cells [70].")),
  measured("salvage-os", "rate", "observational-rate", "In the Indiana salvage series for primary mediastinal non-seminoma, two-year overall survival was 35%."),
  practice("salvage-harm", s.chestSalvage, "transplant", "Treatment-related deaths occurred in the Indiana series.",
    deaths),
  {
    id: egct("tiger"), kind: "absence", situation: s.salvage, intervention: arms.tip, comparator: arms.transplant,
    statement: "The TIGER registry record had no posted results comparing TIP and high-dose TI-CE at first salvage.",
    searches: [{ registry: "clinicaltrials.gov", query: "NCT02375204", url: tiger, on: checkedOn, found: 1,
      reading: "TIGER was active, closed to recruitment and had no posted results.", ongoingTrials: ["NCT02375204"] }],
  },
];
