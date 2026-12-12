import type { ClaimInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { ADJUVANT, BORDERLINE, LOCAL, MET, OPERABLE, PDAC, RESECTABLE, UNRESECTABLE, canCombine, fit, goodPS, jaundiced, lessFit, noCombination } from "./situations";

const pcuk = "https://www.pancreaticcancer.org.uk/information-and-support/treatments-for-pancreatic-cancer/";
const guidance = (label: string, url: string, inference: "guideline" | "regulatory" = "guideline") =>
  (text: string) => ({ quote: { label, url, checkedOn: "2026-12-11", text }, direction: "supports" as const, inference });
const nice = (section: string, text: string) => guidance("NICE NG85 " + section, "https://www.nice.org.uk/guidance/ng85/chapter/Recommendations")(text);
const who = guidance("Pancreatic Cancer UK, who can have surgery", pcuk + "surgery-for-pancreatic-cancer/who-can-have-surgery/");
const chemo = guidance("Pancreatic Cancer UK, chemotherapy", pcuk + "chemotherapy/how-is-chemotherapy-used-for-pancreatic-cancer/");
const stent = guidance("Pancreatic Cancer UK, blocked bile duct", pcuk + "stent-for-a-blocked-bile-duct/");
const gem = guidance("Pancreatic Cancer UK, gemcitabine", "https://www.pancreaticcancer.org.uk/information/treatments-for-pancreatic-cancer/chemotherapy/gemcitabine-gemzar/");
const cruk = guidance("Cancer Research UK, treatment options", "https://www.cancerresearchuk.org/about-cancer/pancreatic-cancer/treatment/treatment-decisions");
const appraisal = guidance("NICE TA1052", "https://www.nice.org.uk/guidance/ta1052");
const fda = guidance("FDA, Optune Pax approval announcement", "https://www.fda.gov/news-events/press-announcements/fda-approves-first-its-kind-device-treat-pancreatic-cancer", "regulatory");
const practice = (id: string, situation: Situation, statement: string, evidence: NonNullable<ClaimInput["evidence"]>, intervention: string[] = []): ClaimInput =>
  ({ id, situation, statement, kind: "practice", evidence, intervention });

export const practiceClaims: ClaimInput[] = [
  practice("panc-team", PDAC, "NICE calls for shared decisions with a specialist team and pancreatic protocol CT if still needed.", [
    nice("1.2.1", "A specialist pancreatic cancer multidisciplinary team should make a shared decision with the person about the care that is needed."),
    nice("1.3.1", "For people with newly diagnosed pancreatic cancer who have not had a pancreatic protocol CT scan, offer a pancreatic protocol CT scan that includes the chest, abdomen and pelvis."),
  ]),
  practice("panc-contact", PDAC, "Pancreatic Cancer UK advises asking for a 24 hour emergency contact during chemotherapy.", [
    gem("Your chemotherapy team should give you a 24 hour emergency number to call if you are unwell or have any signs of infection."),
  ]),
  practice("panc-fitness", OPERABLE, "Surgical assessment includes tests of fitness and some hospitals offer prehabilitation.", [
    who("You also need to be fit and well enough to have surgery and will have tests to check this. Some hospitals offer programmes to help people get fit enough. This is called prehabilitation."),
  ]),
  practice("panc-nice-surgery", RESECTABLE, "NICE limits consideration of preoperative treatment in resectable disease to a clinical trial.", [
    nice("1.8.2", "Only consider neoadjuvant therapy for people with resectable pancreatic cancer as part of a clinical trial."),
  ]),
  practice("panc-nice-borderline", BORDERLINE, "NICE also limits preoperative treatment in borderline disease to trials, while Cancer Research UK describes chemotherapy followed by reassessment as a possibility.", [
    nice("1.8.1", "Only consider neoadjuvant therapy for people with borderline resectable pancreatic cancer as part of a clinical trial."),
    cruk("In this situation your doctor might recommend you have chemotherapy before surgery."),
    cruk("You have scans during and after the chemotherapy treatment."),
  ]),
  practice("panc-surgery-interval", BORDERLINE, "Where surgery proceeds after chemotherapy, Pancreatic Cancer UK gives a usual interval of around 6 to 8 weeks with individual variation.", [
    who("The operation will usually happen around 6–8 weeks after you finish chemotherapy, although this can vary."),
  ]),
  practice("panc-no-drain", jaundiced(fit(RESECTABLE)), "For fit patients with resectable cancer and jaundice NICE favours surgery over routine drainage unless required by a trial, with CT before drainage in suspected disease.", [
    nice("1.7.1", "Offer resectional surgery rather than preoperative biliary drainage to people who: have resectable pancreatic cancer and obstructive jaundice and are well enough for the procedure and are not enrolled in a clinical trial that requires preoperative biliary drainage."),
    nice("1.1.1", "For people with obstructive jaundice and suspected pancreatic cancer, offer a pancreatic protocol CT scan before draining the bile duct."),
  ]),
  practice("panc-drain-wait", jaundiced({ ...RESECTABLE, treatmentFitness: ["less-fit", "not-fit"] }), "When drainage is needed before someone is fit for surgery, NICE advises a metal stent placed by endoscopy.", [
    nice("1.7.3", "If biliary drainage is needed in a person who has resectable pancreatic cancer and obstructive jaundice and is not yet fit enough for resectional surgery, offer endoscopically placed self‑expanding metal stents."),
  ]),
  practice("panc-drain-preop", jaundiced(OPERABLE), "A stent may relieve jaundice before preoperative chemotherapy.", [
    stent("You may have a stent put in to treat jaundice if you are going to have chemotherapy before surgery."),
    nice("1.7.4", "For people with suspected pancreatic cancer who may need their stent removed later on, consider endoscopically placed self-expanding fully covered metal stents."),
  ]),
  practice("panc-drain-advanced", jaundiced(UNRESECTABLE), "NICE favours endoscopic metal stents over surgical biliary bypass for known unresectable cancer.", [
    nice("1.7.5", "Offer endoscopically placed self-expanding metal stents rather than surgical biliary bypass to people with unresectable pancreatic cancer."),
  ]),
  practice("panc-drain-time", jaundiced(PDAC), "After a stent people may feel better within a couple of days and jaundice may take around two to three weeks to clear.", [
    stent("You should start feeling better quickly, normally within a couple of days of having the stent put in."),
    guidance("Pancreatic Cancer UK, stent insertion", pcuk + "stent-for-a-blocked-bile-duct/how-is-a-stent-put-into-the-bile-duct/")("It may take around two to three weeks for your jaundice to go completely, and you may still feel tired and not have much appetite."),
  ]),
  practice("panc-bypass", OPERABLE, "If resection proves impossible at surgery, NICE says to consider biliary bypass and, for a pancreatic head tumour, a bypass to prevent duodenal obstruction.", [
    nice("1.7.2", "During attempted resection for pancreatic cancer, consider surgical biliary bypass if the cancer is found to be unresectable."),
    nice("1.7.6", "During attempted resection for head of pancreas cancer, consider prophylactic gastrojejunostomy if the cancer is found to be unresectable."),
  ]),
  practice("panc-nice-adjuvant", ADJUVANT, "After recovery NICE names gemcitabine with capecitabine and calls for readiness to tolerate all 6 cycles.", [
    nice("1.8.5", "Start adjuvant therapy once the person has had time to recover from surgery and as soon as they are well enough to tolerate all 6 cycles."),
    nice("1.8.6", "Offer adjuvant gemcitabine plus capecitabine to people who have had sufficient time to recover after pancreatic cancer resection."),
  ], ["gemcitabine", "capecitabine"]),
  practice("panc-nice-adjuvant-single", noCombination(ADJUVANT), "NICE says to consider gemcitabine alone after surgery if a combination is too demanding.", [
    nice("1.8.7", "Consider adjuvant gemcitabine for people who are not well enough to tolerate combination chemotherapy."),
  ], ["gemcitabine"]),
  practice("panc-adjuvant-time", ADJUVANT, "Pancreatic Cancer UK describes starting within 12 weeks of surgery after recovery and Cancer Research UK describes up to 6 months of treatment.", [
    chemo("Your chemotherapy should begin in the first 12 weeks after your surgery."),
    cruk("It should start within 3 months of your surgery and you have it for up to 6 months."),
  ]),
  practice("panc-nice-local", canCombine(LOCAL), "NICE recommends combination chemotherapy for locally advanced disease when tolerated.", [
    nice("1.9.1", "Offer systemic combination chemotherapy to people with locally advanced pancreatic cancer who are well enough to tolerate it."),
  ]),
  practice("panc-local-radiation", LOCAL, "If chemotherapy leaves the cancer unresectable, radiation may follow and Cancer Research UK describes 5 treatment days for radiation alone.", [
    cruk("If the chemotherapy doesn’t shrink the cancer enough for your surgeon to remove it, you may have stereotactic radiotherapy or chemoradiotherapy."),
    cruk("If you are having radiotherapy on its own, you have treatment on 5 days, which may be spread over 2 weeks."),
    nice("1.9.3", "When using chemoradiotherapy, consider capecitabine as the radiosensitiser."),
  ]),
  practice("panc-fields-access", LOCAL, "The US FDA announced approval of Optune Pax for locally advanced disease in 2026.", [
    fda("February 12, 2026"), fda("The U.S. Food and Drug Administration has approved a first-of-its-kind device for the treatment of adult patients with locally advanced pancreatic cancer."),
    fda("Optune Pax was approved through the premarket approval (PMA) pathway, the FDA’s most rigorous review process for medical devices."),
  ], ["optune"]),
  practice("panc-nice-local-single", noCombination(LOCAL), "NICE says to consider gemcitabine alone for locally advanced disease when combinations are unsuitable, with weekly doses and a rest week in the usual schedule.", [
    nice("1.9.2", "Consider gemcitabine for people with locally advanced pancreatic cancer who are not well enough to tolerate combination chemotherapy."),
    gem("This means you will have gemcitabine once a week for three weeks, and then have a break for a week."),
  ], ["gemcitabine"]),
  practice("panc-nice-met", goodPS(MET), "NICE offers first-line FOLFIRINOX for metastatic disease at ECOG 0 to 1.", [
    nice("1.9.4", "Offer FOLFIRINOX to people with metastatic pancreatic cancer and an Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1."),
  ], ["folfirinox"]),
  practice("panc-nice-less-fit", lessFit(MET), "NICE considers a gemcitabine combination if FOLFIRINOX is unsuitable, with nab-paclitaxel subject to further treatment and discount conditions.", [
    nice("1.9.5", "Consider gemcitabine combination therapy for people who are not well enough to tolerate FOLFIRINOX."),
    guidance("NICE TA476 1.1", "https://www.nice.org.uk/guidance/ta476/chapter/1-Recommendations")("Paclitaxel as albumin-bound nanoparticles (nab‑paclitaxel) with gemcitabine is recommended as an option for untreated metastatic adenocarcinoma of the pancreas in adults, only if: other combination chemotherapies are unsuitable and they would otherwise have gemcitabine monotherapy and the company provides nab‑paclitaxel with the discount agreed in the patient access scheme."),
  ]),
  practice("panc-nice-single", noCombination(MET), "NICE offers gemcitabine alone when combination chemotherapy is unsuitable in metastatic disease.", [
    nice("1.9.6", "Offer gemcitabine to people who are not well enough to tolerate combination chemotherapy."),
  ], ["gemcitabine"]),
  practice("panc-nalirifox-access", MET, "NICE terminated its first-line appraisal in April 2025 without a recommendation because the company made no evidence submission.", [
    appraisal("Terminated: 2 April 2025"),
    appraisal("NICE is unable to make a recommendation on pegylated liposomal irinotecan plus oxaliplatin, 5-fluorouracil and leucovorin for untreated metastatic pancreatic cancer in adults. This is because the company did not provide an evidence submission."),
  ], ["nalirifox"]),
  practice("panc-nrg-sequence", { ...MET, phase: ["metastatic-later-line"] }, "The US pancreatic indication for zenocutuzumab requires progression on or after prior systemic treatment as well as an NRG1 fusion.", [
    guidance("FDA, zenocutuzumab approval", "https://www.fda.gov/drugs/cancer-approvals/fda-grants-accelerated-approval-zenocutuzumab-zbco-non-small-cell-lung-cancer-and-pancreatic", "regulatory")("advanced, unresectable, or metastatic pancreatic adenocarcinoma harboring a NRG1 gene fusion with disease progression on or after prior systemic therapy."),
  ]),
  practice("panc-second-line", { ...MET, phase: ["metastatic-later-line"] }, "NICE considers oxaliplatin if unused in first line and gemcitabine-based therapy after progression on FOLFIRINOX, and does not recommend liposomal irinotecan with fluorouracil and leucovorin after gemcitabine.", [
    nice("1.9.7", "Consider oxaliplatin-based chemotherapy as second-line treatment for people who have not had first-line oxaliplatin."),
    nice("1.9.8", "Consider gemcitabine-based chemotherapy as second-line treatment for people whose cancer has progressed after first-line FOLFIRINOX."),
    nice("1.9.9", "Pegylated liposomal irinotecan with 5-fluorouracil and leucovorin is not recommended in NICE technology appraisal guidance for treating metastatic adenocarcinoma of the pancreas that has progressed after gemcitabine-based therapy."),
    // Read from the raw TA440 page on 12 December 2026, with NICE's non-breaking hyphen in "5‑fluorouracil".
    { quote: { label: "NICE TA440 1.1", url: "https://www.nice.org.uk/guidance/ta440/chapter/1-Recommendations", checkedOn: "2026-12-12",
      text: "Pegylated liposomal irinotecan, in combination with 5‑fluorouracil and leucovorin, is not recommended, within its marketing authorisation, for treating metastatic adenocarcinoma of the pancreas in adults whose disease has progressed after gemcitabine-based therapy." },
      direction: "supports", inference: "guideline" },
  ]),
  practice("panc-support", PDAC, "NICE distinguishes offering pancreatic enzymes for unresectable disease from considering them around surgery and advises assessment of psychological distress and selected pain interventions.", [
    nice("1.6.1", "Offer enteric-coated pancreatin for people with unresectable pancreatic cancer."),
    nice("1.6.2", "Consider enteric-coated pancreatin before and after pancreatic cancer resection."),
    nice("1.4.1", "Throughout the person's care, assess the psychological impact of: fatigue pain gastrointestinal symptoms (including changes to appetite) nutrition anxiety depression."),
    nice("1.5.1", "Consider EUS-guided or image-guided percutaneous neurolytic coeliac plexus block to manage pain for people with pancreatic cancer who: have uncontrolled pancreatic pain or are experiencing unacceptable opioid adverse effects or are receiving escalating doses of analgesics."),
  ]),
  practice("panc-palliative", UNRESECTABLE, "The NHS describes referral to a palliative care team for symptom control.", [
    guidance("NHS, pancreatic cancer treatment", "https://www.nhs.uk/conditions/pancreatic-cancer/treatment/")("You will be referred to a special team of doctors and nurses called the palliative care team or symptom control team."),
  ]),
];
