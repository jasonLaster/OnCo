import type { Dimension, Situation } from "./situation";

/**
 * REPRODUCTIVE AND CYP2D6 SAFETY: PREGNANCY, FERTILITY AND TAMOXIFEN WITH A CYP2D6 INHIBITOR.
 *
 * Three questions a decision model's options are never written on, answered from the drugs an option gives and the
 * facts the patient states, in the shape of patient-safety.ts so that its board can carry them:
 *
 *   pregnancyAlerts        a pregnant patient and an option giving a drug whose US label lists pregnancy as a
 *                          contraindication (contraindicated) or says it can cause fetal harm (hold: not started until
 *                          the pregnancy has been reviewed by the treating and obstetric teams). It fails closed: a
 *                          drug whose label was read and has no fetal-harm sentence is a warning, and a drug whose
 *                          label was not read here is a hold, so no drug of a pregnant patient's option goes unassessed.
 *   pregnancyLabelReadings what was read for each drug: contraindicated, fetal-harm, label-no-statement (the label was
 *                          read and has no fetal-harm sentence; its own pregnancy wording is quoted) or unchecked.
 *   cyp2d6Alerts           tamoxifen with a strong or moderate CYP2D6 inhibitor (warning).
 *   fertilityCounselling   a prompt to discuss fertility preservation before an option that gives a drug whose label
 *                          reports impaired fertility in treated people, unless the patient has said it does not apply.
 *
 * Every drug list here was read from its US label on DailyMed on 2026-12-12 (`DAILYMED_SETIDS` names the label read),
 * by the label's own words, not by class: "can cause fetal harm" or "may cause fetal harm" or a specified fetal harm for the pregnancy list,
 * pregnancy under CONTRAINDICATIONS for the contraindicated list, and a statement about people (not only animals) for
 * the fertility list. A drug not listed is not thereby safe: dacarbazine, erlotinib and sotorasib were read and their
 * labels do not use that phrase, and drugs not read are not listed.
 *
 * RADIOTHERAPY (Wave 21C). A radiotherapy option has no drug label, so the drug lists never read it, and a pregnant
 * patient offered chemoradiation for anal cancer or para-aortic radiotherapy for seminoma was told nothing.
 * `radiotherapyPregnancyAlerts` reads the radiotherapy an option gives (`radiotherapyItems`, from its intervention keys)
 * against ICRP Publication 84, read on PubMed on 2026-12-12: radiotherapy to the pelvis is contraindicated in pregnancy,
 * as are pancreatic and retroperitoneal fields here (Wirth and colleagues). Other fields require dose review (AAPM Task Group 36;
 * Kal and Struikmans). The browser mirror copies the lists (ReasoningWorkbenchSafety.ts `RADIOTHERAPY_LITE`).
 *
 * ROUTE. A drug id names the systemic product. Where an option gives a drug by another route whose own label says
 * something different, `ROUTE_LABELS` maps the option to that label's id: topical fluorouracil (Efudex) is
 * contraindicated in pregnancy by its own label, which the injection's label is not. Callers pass the option id
 * (`context.optionId`) for the mapping to apply.
 *
 * It imports no engine module, so patient-safety.ts may import it without a cycle. Callers pass an option's drugs with
 * every regimen id already expanded into its components (`optionDrugs` in patient-safety.ts).
 */

export type ReproductiveSeverity = "contraindicated" | "hold" | "warning";
export type ReproductiveGateId =
  | "pregnancy-contraindicated" | "pregnancy-fetal-harm" | "pregnancy-label-no-statement" | "pregnancy-label-unchecked" | "cyp2d6-tamoxifen"
  // Radiotherapy in pregnancy, which no drug label covers (Wave 21C).
  | "pregnancy-radiotherapy";

export type Source = { label: string; url: string; text: string; checkedOn: string };

export type ReproductiveAlert = {
  gate: ReproductiveGateId;
  severity: ReproductiveSeverity;
  /** The patient fact that set the gate off. */
  dimension: Dimension;
  values: readonly string[];
  /** The option's drugs that trip the gate. */
  drugs: string[];
  detail: string;
  basis: string;
  sources: Source[];
};

export type FertilityPrompt = {
  kind: "fertility-counselling";
  /** `referral` when the patient has stated a fertility goal; `discuss` when the goal is not yet known. */
  urgency: "referral" | "discuss";
  drugs: string[];
  detail: string;
  basis: string;
  sources: Source[];
  /** What a drug's label itself asks to be said to male patients (`MALE_FERTILITY_COUNSELLING`). Absent when none. */
  maleCounselling?: { drug: string; text: string }[];
};

/**
 * What was read about a drug in pregnancy: contraindicated or fetal-harm by the label's words; label-no-statement when
 * the label was read and has no fetal-harm sentence (`LABEL_NO_FETAL_HARM_STATEMENT` quotes what it says instead);
 * unchecked when no label was read here. Unchecked is not safe, and label-no-statement is not safe either.
 */
export type PregnancyLabelStatus = "contraindicated" | "fetal-harm" | "label-no-statement" | "unchecked";
export type PregnancyLabelReading = { drug: string; status: PregnancyLabelStatus; source?: Source };

const CHECKED = "2026-12-12";
const dailymed = (setid: string) => `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setid}`;

/** The DailyMed label read for each drug id listed here, by set id. */
export const DAILYMED_SETIDS: Readonly<Record<string, string>> = {
  "bexarotene": "1d056725-0576-4338-8089-6336e768ccdc",
  "methotrexate": "70c09984-2b36-424f-8b27-3fd0cd4e833d",
  "radioiodine": "380e8e26-0625-4233-b36e-afb9f66e8a77",
  "lutetium-dotatate": "72d1a024-00b7-418a-b36e-b2cb48f2ab55",
  "cyclophosphamide": "b75d72ab-861c-4463-884b-d499d306bbd2", "doxorubicin": "00634b2b-4e48-4178-8877-28582af894ad",
  "vincristine": "b22e4c8e-dbe1-4d4b-a026-e1812974071c", "epirubicin": "0a03c798-a652-4895-b29c-3b521a89ba42",
  "docetaxel": "3538b979-8cac-49ed-b8dc-50f73ce38c72", "paclitaxel": "e4be6cbf-72b9-4f7f-9b1b-459b2d35961a",
  "nab-paclitaxel": "24d10449-2936-4cd3-b7db-a7683db721e4", "carboplatin": "f91c48da-68d1-4aa7-89b8-d84a3e8b629b",
  "cisplatin": "93edf309-993c-48ec-be90-27d89c86b62b", "oxaliplatin": "a6f89dc3-a594-4b5b-8728-272e20c1ecb5",
  "capecitabine": "e702d84d-7162-4751-bf37-d724cc7e45a5", "fluorouracil": "1daf714b-704c-4bcc-b6e0-6f0eb2bfe66b",
  "gemcitabine": "e18ed1cb-7dd0-4001-bfda-17d1f4587fb8", "irinotecan": "e518dfc6-7e93-4fee-a66c-51e1ab71c056",
  "etoposide": "157d4e0f-806d-4011-9dec-97e2449e507b", "cytarabine": "e3a8c0e9-19ed-49b7-8464-11e8806f47fd",
  "temozolomide": "046a9011-3911-4d3f-a15f-fbb56d5aad56", "lomustine": "3529fe2f-3c23-4862-bb20-b48026957082",
  "daunorubicin": "9705fa12-499e-41a3-8fb4-f6df0858b851", "idarubicin": "d31254be-6bd2-4ac1-acab-bc00e2209d28",
  "cabazitaxel": "de3d9c26-572b-4ea4-9b2d-dd58a2b3e8fa", "bleomycin": "640602f9-a7df-46f0-a9b1-19c471008bee",
  "ifosfamide": "b7241707-7538-4d1a-91e7-3a25a91e0b9a",
  "vinblastine": "f073b58e-56d6-4c8d-a2ce-b37719402d77", "bendamustine": "ace9a43b-f9bd-4896-abfe-0ef4fec67ddf",
  "fludarabine": "291f6ee2-f5d2-ae6c-e063-6294a90a5951", "azacitidine": "3495a71a-cc04-4776-851f-f185956f32af",
  "trifluridine-tipiracil": "f5beed22-d71d-4c0d-8dca-2c7317d65d85", "lurbinectedin": "632bb50c-3bcb-4c85-9056-fc33410550ae",
  "topotecan": "b23b46f5-c276-47f5-8bbd-940680b3f579", "liposomal-irinotecan": "c8b58efa-1820-48a4-b70d-62918fc4abfc",
  "cpx-351": "7ea701ce-e7d3-4349-a9c2-642a501d45c8", "lenalidomide": "5fa97bf5-28a2-48f1-8955-f56012d296be",
  "pomalidomide": "2b25ef01-5c9e-11e1-b86c-0800200c9a66", "thalidomide": "2eda833b-1357-4ed4-a093-194524fcb061",
  "olaparib": "741ff3e3-dc1a-45a6-84e5-2481b27131aa", "niraparib": "b7f675e2-159c-490c-b6f4-3f16d9492b7d",
  "rucaparib": "0295d202-1cfe-7659-e063-6294a90a476e", "talazoparib": "13839d4f-6acf-4ffb-a128-79df59319273",
  "tamoxifen": "1e6ff055-590c-41e6-9530-1fdf04cdbd02", "letrozole": "82b77d74-085f-45ac-a7dd-1f5c038bf406",
  "anastrozole": "acbfaaa9-503c-4691-9828-76a7146ed6de", "exemestane": "cf066b7a-032a-416c-8d40-15ba581423e3",
  "fulvestrant": "83d7a440-e904-4e36-afb5-cb02b1c919f7", "elacestrant": "aa66ae5c-2bd2-4444-8178-b55651e054ef",
  "palbociclib": "89a142d5-7e61-48bf-9e77-e2cd124c4792", "ribociclib": "aaeaef94-f3f5-4367-8ea2-b181d7be2da8",
  "abemaciclib": "be4bc0de-0fdc-4d46-8d25-be43c79e6a06", "osimertinib": "5e81b4a7-b971-45e1-9c31-29cea8c87ce7",
  "alectinib": "42c49deb-713b-427a-9670-08af08adcffb", "lorlatinib": "2b34d62d-e02a-4af3-bc0d-1571dd4ee76d",
  "crizotinib": "2a51b0de-47d6-455e-a94c-d2c737b04ff7", "lenvatinib": "f4bedd21-efde-44c6-9d9c-b48b78d7ed1e",
  "sunitinib": "43a4d7f8-48ae-4a63-9108-2fa8e3ea9d9c", "cabozantinib": "3850cce2-6137-42e5-a792-d318c4a4b3b5",
  "axitinib": "8a903e31-936e-4ed7-8a59-59f32374f338", "sorafenib": "b50667e4-5ebc-4968-a646-d605058dbef0",
  "gefitinib": "827d60e8-7e07-41b7-c28b-49ef1c4a5a41", "selpercatinib": "7fa848ba-a59c-4144-9f52-64d090f4d828",
  "dabrafenib": "fee1e6b1-e1a5-4254-9f2e-a70e0f8dbdea", "trametinib": "0002ad27-779d-42ab-83b5-bc65453412a1",
  "encorafenib": "235dfc38-0f0b-4037-b501-7a9f4294740c", "ibrutinib": "0dfd0279-ff17-4ea9-89be-9803c71bab44",
  "acalabrutinib": "b1409184-3267-4d8c-8f17-4e01f69828b1", "zanubrutinib": "3e08fe23-d70e-424c-bc51-1222e320f902",
  "venetoclax": "b118a40d-6b56-cee3-10f6-ded821a97018", "quizartinib": "29cdbcfe-497d-4e78-bb7b-2d4acafe8e86",
  "gilteritinib": "b5ff59aa-9c0d-49a8-9053-1f179b482383", "midostaurin": "11fa3fc9-6776-49a6-b1c1-653f627c3e58",
  "capivasertib": "d698c106-2322-401e-b738-cbd83c843ecf", "alpelisib": "b20b4e18-7a4b-4500-a08f-06c6dab0ee5b",
  "neratinib": "d1e41dcf-e82a-47c2-a0ad-6c6eef621834", "tucatinib": "f27eb1b9-b7fc-424e-988f-84dd7bb195a3",
  "ivosidenib": "65d254c0-67ad-42c4-b972-ad463b755b2d", "everolimus": "2150f73a-179b-4afc-b8ce-67c85cc72f04",
  "fruquintinib": "186d786e-dc8a-45f2-b5e1-01ac0201879f", "regorafenib": "824f19c9-0546-4a8a-8d8f-c4055c04f7c7",
  "trastuzumab-deruxtecan": "7e67e73e-ddf4-4e4d-8b50-09d7514910b6", "trastuzumab-emtansine": "23f3c1f4-0fc8-4804-a9e3-04cf25dd302e",
  "sacituzumab-govitecan": "57a597d2-03f0-472e-b148-016d7169169d", "datopotamab-deruxtecan": "2950227c-6230-4ca4-a135-46e44d9424a0",
  "trastuzumab": "492dbdb2-077e-4064-bff3-372d6af0a7a2", "pertuzumab": "17f85d17-ab71-4f5b-9fe3-0b8c822f69ff",
  "bevacizumab": "939b5d1f-9fb2-4499-80ef-0607aa6b114e", "enfortumab-vedotin": "b5631d3e-4604-4363-8f20-11dfc5a4a8ed",
  "polatuzumab-vedotin": "20a16ab2-f338-4abb-9dcd-254bd949a2bc", "brentuximab-vedotin": "3904f8dd-1aef-3490-e48f-bd55f32ed67f",
  "mirvetuximab-soravtansine": "00c424b5-6ccd-48ab-9e88-1986451120e2", "pembrolizumab": "9333c79b-d487-4538-a9f0-71b91a02b287",
  "nivolumab": "f570b9c4-6846-4de2-abfa-4d0a4ae4e394", "ipilimumab": "2265ef30-253e-11df-8a39-0800200c9a66",
  "atezolizumab": "6fa682c9-a312-4932-9831-f286908660ee", "durvalumab": "8baba4ea-2855-42fa-9bd9-5a7548d4cec3",
  "rituximab": "b172773b-3905-4a1c-ad95-bab4b6126563", "daratumumab": "a4d0efe9-5e54-467e-9eb4-56fa7d53b60b",
  // Wave 17B2, read on DailyMed on 2026-12-12 (Hydrea: the current H2-Pharma label; Efudex: cream and solution).
  "imatinib": "211ef2da-2868-4a77-8055-1cb2cd78e24b", "avapritinib": "645c887c-8cd4-4623-8da9-ac223d71a8b9",
  "ponatinib": "16d804b6-4957-43ee-b18c-3b36ec37c5ac", "hydroxyurea": "6053c775-68de-45e4-9af9-33b18fd0e140",
  "ropeginterferon-alfa-2b": "9583405d-53a0-49dc-88eb-5e6384ebabcb", "ripretinib": "9f18e462-03dd-4296-a02a-a0577e3ee78d",
  "procarbazine": "1aa75a3a-18c9-49e1-91a6-293d0b7da756", "fluorouracil-topical": "35de1c1c-bef5-46c5-b6f8-ea032147411c",
  "fedratinib": "f0f55a2a-4e0c-4cba-8571-03e1424486d7", "momelotinib": "4a672fd1-eb7b-4aa9-9b23-845e4b5dc400",
  "pacritinib": "4b5ab444-0e1a-4984-99db-76ad11a298ee", "ruxolitinib": "f1c82580-87ae-11e0-bc84-0002a5d5c51b",
  // Wave 19B, read on DailyMed on 2026-12-12 (Sprycel, Tasigna, Bosulif, Scemblix, Loqtorzi, Tevimbra).
  "dasatinib": "4764f37b-c9e6-4ede-bcc2-8a03b7c521df", "nilotinib": "6093952a-5248-45cb-ad17-33716a411146",
  "bosutinib": "d5929f91-6496-4c0e-97e8-0bd524e15763", "asciminib": "e33001e7-3650-42b1-ae56-cddb5c43aa2b",
  "toripalimab": "82e7921a-1e84-4988-9799-0ad7d19b2a75", "tislelizumab": "08ef1e3e-496f-4b0b-94ee-fbba3cc1985a",
  // Wave 21C, read on DailyMed on 2026-12-12 (Zynyz, Voranigo, Busulfex, Evomela, dactinomycin for injection (XGen),
  // mitomycin for injection (Meitheal), Metvixia cream). Evomela is the intravenous melphalan label; Hepzato, the
  // hepatic perfusion kit, says the same of fetal harm (5.7). Metvixia's is the only US label, dated 2008.
  "retifanlimab": "109648d0-d30a-42fc-8273-39cb1540a751", "vorasidenib": "31405fee-55b7-4857-987e-2724ee76be84",
  "busulfan": "5cb9d285-1803-4a99-946a-d0b239b32df6", "melphalan": "69f55869-dc11-408e-8fc7-47634269a52c",
  "dactinomycin": "efe03d73-eb11-45ff-a3cb-09a540ed352f", "mitomycin": "9dd0e3f2-0938-4c57-8d09-040b5405b44f",
  "methyl-aminolevulinate": "d02af310-d097-4886-86e5-adcf6bca0533",
  // Wave 22D, read on DailyMed on 2026-12-12 (Kimmtrak).
  "tebentafusp": "24a49f57-d2fc-4ffe-9eb1-fe0460c6b067",
};

/** The label's own fetal harm statement. I-131 names the harm directly in section 5.4. */
export const FETAL_HARM_TEXT: Readonly<Record<string, string>> = {
  "bexarotene": "TARGRETIN can cause fetal harm when administered to a pregnant female.",
  "methotrexate": "Based on published reports and its mechanism of action, methotrexate tablets can cause fetal harm, including fetal death, when administered to a pregnant woman.",
  "radioiodine": "Sodium Iodide I-131 Solution is contraindicated in pregnancy because sodium iodide I-131 crosses the placenta and fetal exposure can lead to neonatal hypothyroidism.",
  "lutetium-dotatate": "Based on its mechanism of action, LUTATHERA can cause fetal harm when administered to a pregnant woman [see Clinical Pharmacology (12.1)].",
  "cyclophosphamide": "Embryo-Fetal Toxicity Based on its mechanism of action and published reports of effects in pregnant patients or animals, cyclophosphamide capsules can cause fetal harm when administered to a pregnant woman [see Use in Specific Populations (8.1) , Clinical Pharmacology (12.1) and Nonclinical Toxicology (13.1) ] .",
  "doxorubicin": "Embryo-Fetal Toxicity Based on findings in animals and its mechanism of action, Doxorubicin Hydrochloride Injection can cause fetal harm when administered to a pregnant woman; avoid the use of Doxorubicin Hydrochloride Injection during the 1 st trimester.",
  "vincristine": "Pregnancy Vincristine sulfate can cause fetal harm when administered to a pregnant woman.",
  "epirubicin": "Embryo-Fetal Toxicity Based on findings from animals and its mechanism of action, ELLENCE can cause fetal harm when administered to a pregnant woman; avoid the use of ELLENCE during the 1 st trimester.",
  "docetaxel": "Embryo-Fetal Toxicity Based on findings from animal reproduction studies and its mechanism of action, BEIZRAY can cause fetal harm when administered to a pregnant woman [see Clinical Pharmacology ( 12.1 )] .",
  "paclitaxel": "Pregnancy Paclitaxel injection can cause fetal harm when administered to a pregnant woman.",
  "nab-paclitaxel": "Embryo-Fetal Toxicity Based on mechanism of action and findings in animals, ABRAXANE can cause fetal harm when administered to a pregnant woman.",
  "carboplatin": "Embryo-Fetal Toxicity Based on findings in animals and its mechanism of action, KYXATA can cause fetal harm when administered to a pregnant woman [see Clinical Pharmacology (12.1) ] .",
  "cisplatin": "Embryo-Fetal Toxicity Based on human data, AXYCIS can cause fetal harm when administered to a pregnant woman.",
  "oxaliplatin": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, oxaliplatin can cause fetal harm when administered to a pregnant woman.",
  "capecitabine": "Embryo-Fetal Toxicity Based on findings from animal reproduction studies and its mechanism of action, XELODA can cause fetal harm when administered to a pregnant woman.",
  "fluorouracil": "Embryofetal Toxicity Based on its mechanism of action and animal reproduction studies, FAVLYXA can cause fetal harm when administered during pregnancy [see Use in Specific Populations (8.1) , and Clinical Pharmacology (12.1) ] .",
  "gemcitabine": "Embryo-Fetal Toxicity Based on animal data and its mechanism of action, Gemcitabine Injection can cause fetal harm when administered to a pregnant woman.",
  "irinotecan": "Embryo-Fetal Toxicity Based on its mechanism of action and findings in animals, CAMPTOSAR can cause fetal harm when administered to a pregnant woman.",
  "etoposide": "Pregnancy Teratogenic Effects: Pregnancy Category D Etoposide Injection USP can cause fetal harm when administered to a pregnant woman.",
  "cytarabine": "Use in Pregnancy Cytarabine Injection can cause fetal harm when administered to a pregnant woman.",
  "temozolomide": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, TEMODAR can cause fetal harm when administered to a pregnant woman.",
  "lomustine": "Embryo-Fetal Toxicity Based on animal data and its mechanism of action, Gleostine can cause fetal harm when administered to a pregnant woman.",
  "daunorubicin": "Pregnancy Daunorubicin hydrochloride may cause fetal harm when administered to a pregnant woman.",
  "idarubicin": "Embryo-Fetal Toxicity Based on findings from animal reproductive studies and its mechanism of action [see Clinical Pharmacology (12.1) ] , idarubicin hydrochloride injection can cause fetal harm when administered to pregnant women.",
  "cabazitaxel": "Embryo-Fetal Toxicity Based on findings in animal reproduction studies and its mechanism of action, JEVTANA can cause fetal harm when administered to a pregnant woman [see Clinical Pharmacology (12.1) ] .",
  "bleomycin": "Usage in Pregnancy Pregnancy “Category D” Bleomycin can cause fetal harm when administered to a pregnant woman.",
  "ifosfamide": "Based on mechanism of action [see Clinical Pharmacology (12.1)], and human and animal data (see Data), IFEX can cause fetal harm when administered to a pregnant woman.",
  "vinblastine": "Vinblastine sulfate can cause fetal harm when administered to a pregnant woman.",
  "bendamustine": "Embryo-Fetal Toxicity Based on findings from animal reproduction studies and the drug’s mechanism of action, BENDEKA can cause fetal harm when administered to a pregnant woman.",
  "fludarabine": "Embryo-Fetal Toxicity Based on findings in animals and its mechanism of action, Fludarabine Phosphate Injection can cause fetal harm when administered to a pregnant woman.",
  "azacitidine": "Embryo-Fetal Toxicity Based on the mechanism of action and findings in animals, VIDAZA can cause fetal harm when administered to a pregnant woman.",
  "trifluridine-tipiracil": "Embryo-Fetal Toxicity Based on animal studies and its mechanism of action, LONSURF can cause fetal harm when administered to a pregnant woman.",
  "lurbinectedin": "Embryo-Fetal Toxicity Based on animal data and its mechanism of action [see Clinical Pharmacology (12.1) ] ZEPZELCA can cause fetal harm when administered to a pregnant woman.",
  "topotecan": "Embryo-Fetal Toxicity Based on animal data, HYCAMTIN can cause fetal harm when administered to a pregnant woman.",
  "liposomal-irinotecan": "Embryo-Fetal Toxicity Based on animal data with irinotecan HCl and the mechanism of action of ONIVYDE, ONIVYDE can cause fetal harm when administered to a pregnant woman.",
  "cpx-351": "Females and Males of Reproductive Potential VYXEOS can cause fetal harm when administered to a pregnant woman [see Use in Specific Populations ( 8.1 )] .",
  "lenalidomide": "4.1 Pregnancy REVLIMID can cause fetal harm when administered to a pregnant female.",
  "pomalidomide": "POMALYST can cause fetal harm when administered to a pregnant female [see Warnings and Precautions (5.1) and Use in Specific Populations (8.1) ].",
  "thalidomide": "THALOMID can cause fetal harm when administered to a pregnant female [see Boxed Warning , Warnings and Precautions (5.1) and Use in Specific Populations (8.1) ] .",
  "olaparib": "Embryo-Fetal Toxicity Lynparza can cause fetal harm when administered to a pregnant woman based on its mechanism of action and findings in animals.",
  "niraparib": "Embryo-Fetal Toxicity Based on its mechanism of action, ZEJULA can cause fetal harm when administered to a pregnant woman [see Clinical Pharmacology ( 12.1 )] .",
  "rucaparib": "Embryo-Fetal Toxicity Rubraca can cause fetal harm when administered to a pregnant woman based on its mechanism of action and findings from animal studies.",
  "talazoparib": "Embryo-Fetal Toxicity Based on its mechanism of action and findings from animal data, TALZENNA can cause fetal harm when administered to a pregnant woman.",
  "tamoxifen": "Embryo-Fetal Toxicity Tamoxifen can cause fetal harm when administered to a pregnant woman.",
  "letrozole": "Females and Males of Reproductive Potential Pregnancy Testing Based on animal studies, Femara can cause fetal harm when administered to a pregnant woman [see Use in Specific Populations (8.1)] .",
  "anastrozole": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, ARIMIDEX can cause fetal harm when administered to a pregnant woman.",
  "exemestane": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, AROMASIN can cause fetal harm when administered to a pregnant woman.",
  "fulvestrant": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, FASLODEX can cause fetal harm when administered to a pregnant woman.",
  "elacestrant": "Embryo-Fetal Toxicity Based on findings in animals and its mechanism of action, ORSERDU can cause fetal harm when administered to a pregnant woman.",
  "palbociclib": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, IBRANCE can cause fetal harm when administered to a pregnant woman.",
  "ribociclib": "Embryo-Fetal Toxicity Based on findings from animal studies and the mechanism of action, KISQALI can cause fetal harm when administered to a pregnant woman.",
  "abemaciclib": "Embryo-Fetal Toxicity Based on findings from animal studies and the mechanism of action, VERZENIO can cause fetal harm when administered to a pregnant woman.",
  "osimertinib": "Embryo-Fetal Toxicity Based on data from animal studies and its mechanism of action, TAGRISSO can cause fetal harm when administered to a pregnant woman.",
  "alectinib": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, ALECENSA can cause fetal harm when administered to pregnant women.",
  "lorlatinib": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, LORBRENA can cause fetal harm when administered to a pregnant woman.",
  "crizotinib": "Embryo-Fetal Toxicity Based on its mechanism of action, XALKORI can cause fetal harm when administered to a pregnant woman.",
  "lenvatinib": "6 Embryo -F etal Toxicity Based on its mechanism of action and data from animal reproduction studies, LENVIMA can cause fetal harm when administered to a pregnant woman.",
  "sunitinib": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, SUTENT can cause fetal harm when administered to pregnant woman.",
  "cabozantinib": "Embryo-Fetal Toxicity Based on data from animal studies and its mechanism of action, CABOMETYX can cause fetal harm when administered to a pregnant woman.",
  "axitinib": "Embryo-Fetal Toxicity Based on its mechanism of action and findings from animal studies, INLYTA can cause fetal harm when administered to a pregnant woman.",
  "sorafenib": "Embryo-Fetal Toxicity Based on its mechanism of action and findings in animals, NEXAVAR may cause fetal harm when administered to a pregnant woman.",
  "gefitinib": "Embryo-fetal Toxicity Based on its mechanism of action and data from animal reproduction studies IRESSA can cause fetal harm when administered to a pregnant woman.",
  "selpercatinib": "Embryo-Fetal Toxicity Based on data from animal reproduction studies and its mechanism of action, RETEVMO can cause fetal harm when administered to a pregnant woman.",
  "dabrafenib": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, TAFINLAR can cause fetal harm when administered to a pregnant woman.",
  "trametinib": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, MEKINIST can cause fetal harm when administered to a pregnant woman.",
  "encorafenib": "Embryo-Fetal Toxicity Based on its mechanism of action, BRAFTOVI can cause fetal harm when administered to a pregnant woman.",
  "ibrutinib": "Embryo-Fetal Toxicity Based on findings in animals, IMBRUVICA can cause fetal harm when administered to a pregnant woman.",
  "acalabrutinib": "( 8.6 ) 8.1 Pregnancy Risk Summary Based on findings in animals, CALQUENCE may cause fetal harm and dystocia when administered to a pregnant woman.",
  "zanubrutinib": "Embryo-Fetal Toxicity Based on findings in animals, BRUKINSA can cause fetal harm when administered to a pregnant woman.",
  "venetoclax": "Females and Males of Reproductive Potential VENCLEXTA may cause fetal harm when administered to pregnant women [see Use in Specific Populations ( 8.1 )] .",
  "quizartinib": "Embryo-Fetal Toxicity Based on findings in animals and its mechanism of action, VANFLYTA can cause fetal harm when administered to a pregnant woman.",
  "gilteritinib": "Females and Males of Reproductive Potential XOSPATA can cause fetal harm when administered to a pregnant woman [see Use in Specific Populations ( 8.1 )] .",
  "midostaurin": "Risk Summary Based on mechanism of action and findings in animal reproduction studies, RYDAPT may cause fetal harm when administered to a pregnant woman [see Clinical Pharmacology (12.1)] .",
  "capivasertib": "Embryo-Fetal Toxicity Based on findings from animals and mechanism of action, TRUQAP can cause fetal harm when administered to a pregnant woman [see Clinical Pharmacology (12.1) ] .",
  "alpelisib": "Embryo-Fetal Toxicity Based on findings in animals and its mechanism of action, PIQRAY can cause fetal harm when administered to a pregnant woman.",
  "neratinib": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, NERLYNX can cause fetal harm when administered to a pregnant woman.",
  "tucatinib": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, TUKYSA can cause fetal harm when administered to a pregnant woman.",
  "ivosidenib": "Pregnancy Risk Summary Based on animal embryo-fetal toxicity studies, TIBSOVO may cause fetal harm when administered to a pregnant woman.",
  "everolimus": "Embryo-Fetal Toxicity Based on animal studies and the mechanism of action, AFINITOR/AFINITOR DISPERZ can cause fetal harm when administered to a pregnant woman.",
  "fruquintinib": "Embryo-Fetal Toxicity Based on findings in animal studies and its mechanism of action, FRUZAQLA can cause fetal harm when administered to pregnant women.",
  "regorafenib": "Embryo-Fetal Toxicity Based on animal studies and its mechanism of action, STIVARGA can cause fetal harm when administered to a pregnant woman.",
  "trastuzumab-deruxtecan": "Embryo-Fetal Toxicity Based on its mechanism of action, ENHERTU can cause fetal harm when administered to a pregnant woman.",
  "trastuzumab-emtansine": "Embryo-Fetal Toxicity KADCYLA can cause fetal harm when administered to a pregnant woman.",
  "sacituzumab-govitecan": "Contraception Females TRODELVY can cause fetal harm when administered to a pregnant woman [see Use in Specific Populations (8.1) ] .",
  "datopotamab-deruxtecan": "( 2.3 , 2.4 , 5.3 ) Embryo-Fetal Toxicity : DATROWAY can cause fetal harm.",
  "trastuzumab": "Embryo-Fetal Toxicity Herceptin can cause fetal harm when administered to a pregnant woman.",
  "pertuzumab": "Embryo-Fetal Toxicity Based on its mechanism of action and findings in animal studies, PERJETA can cause fetal harm when administered to a pregnant woman.",
  "bevacizumab": "Embryo-Fetal Toxicity Based on its mechanism of action and findings from animal studies, Avastin may cause fetal harm when administered to pregnant women.",
  "enfortumab-vedotin": "Embryo-Fetal Toxicity Based on the mechanism of action and findings in animals, PADCEV can cause fetal harm when administered to a pregnant woman.",
  "polatuzumab-vedotin": "Embryo-Fetal Toxicity Based on the mechanism of action and findings from animal studies, POLIVY can cause fetal harm when administered to a pregnant woman.",
  "brentuximab-vedotin": "Embryo-Fetal Toxicity Based on the mechanism of action and findings in animals, ADCETRIS can cause fetal harm when administered to a pregnant woman.",
  "mirvetuximab-soravtansine": "( 2.5 , 5.4 ) Embryo-Fetal Toxicity: ELAHERE can cause fetal harm.",
  "pembrolizumab": "Embryo-Fetal Toxicity Based on its mechanism of action, KEYTRUDA can cause fetal harm when administered to a pregnant woman.",
  "nivolumab": "Embryo-Fetal Toxicity Based on its mechanism of action and data from animal studies, OPDIVO can cause fetal harm when administered to a pregnant woman.",
  "ipilimumab": "Embryo-Fetal Toxicity Based on its mechanism of action and findings from animal studies, YERVOY can cause fetal harm when administered to a pregnant woman.",
  "atezolizumab": "Embryo-Fetal Toxicity Based on its mechanism of action, TECENTRIQ can cause fetal harm when administered to a pregnant woman.",
  "durvalumab": "Embryo-Fetal Toxicity Based on its mechanism of action and data from animal studies, IMFINZI can cause fetal harm when administered to a pregnant woman.",
  "rituximab": "Females and Males of Reproductive Potential RITUXAN can cause fetal harm when administered to a pregnant woman [see Use in Specific Populations (8.1) ] .",
  "daratumumab": "Embryo-Fetal Toxicity Based on the mechanism of action, DARZALEX can cause fetal harm when administered to a pregnant woman.",
  // Wave 17B2. Sunitinib, regorafenib and temozolomide above were read again on 2026-12-12 and are unchanged.
  "imatinib": "Embryo-Fetal Toxicity Gleevec can cause fetal harm when administered to a pregnant woman.",
  "avapritinib": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, AYVAKIT can cause fetal harm when administered to pregnant women.",
  "ponatinib": "Embryo-Fetal Toxicity Based on its mechanism of action and findings from animal studies, ICLUSIG can cause fetal harm when administered to a pregnant woman.",
  "hydroxyurea": "Embryo-Fetal Toxicity Based on the mechanism of action and findings in animals, HYDREA can cause fetal harm when administered to a pregnant woman.",
  "ropeginterferon-alfa-2b": "Embryo-Fetal Toxicity Based on the mechanism of action, BESREMi can cause fetal harm when administered to a pregnant woman [see Use in Specific Populations ( 8.1 ) and Clinical Pharmacology ( 12.1 )] .",
  "ripretinib": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, QINLOCK can cause fetal harm when administered to a pregnant woman.",
  "procarbazine": "Embryo-Fetal Toxicity Based on findings from human case reports and animal studies, MATULANE can cause fetal harm when administered to a pregnant woman.",
  "fluorouracil-topical": "CONTRAINDICATIONS: EFUDEX may cause fetal harm when administered to a pregnant woman.",
  // Wave 19B, read on 2026-12-12: each label's 5.x Embryo-Fetal Toxicity section.
  "dasatinib": "Embryo-Fetal Toxicity Based on limited human data, SPRYCEL can cause fetal harm when administered to a pregnant woman.",
  "nilotinib": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, Tasigna can cause fetal harm when administered to a pregnant woman.",
  "bosutinib": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, BOSULIF can cause fetal harm when administered to a pregnant woman.",
  "asciminib": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, SCEMBLIX can cause fetal harm when administered to a pregnant woman.",
  "toripalimab": "Embryo-Fetal Toxicity Based on its mechanism of action, LOQTORZI can cause fetal harm when administered to a pregnant woman.",
  "tislelizumab": "Embryo-Fetal Toxicity Based on its mechanism of action, TEVIMBRA can cause fetal harm when administered to a pregnant woman.",
  // Wave 21C, read on 2026-12-12: each label's 5.x Embryo-Fetal Toxicity section.
  "retifanlimab": "Embryo-Fetal Toxicity Based on its mechanism of action, ZYNYZ can cause fetal harm when administered to a pregnant woman.",
  "vorasidenib": "Embryo-Fetal Toxicity Based on findings from animal studies, VORANIGO can cause fetal harm when administered to a pregnant woman.",
  "busulfan": "Embryo-fetal Toxicity BUSULFEX can cause fetal harm when administered to a pregnant woman based on animal data.",
  "melphalan": "Embryo-Fetal Toxicity Based on its mechanism of action, Evomela can cause fetal harm when administered to a pregnant woman.",
  "dactinomycin": "Embryo-Fetal Toxicity Based on findings from animal studies and its mechanism of action, Dactinomycin for injection can cause fetal harm when administered to a pregnant woman.",
  // Wave 22D, read on 2026-12-12: Kimmtrak's 5.4 Embryo-Fetal Toxicity section. The label says "may", and 8.1 adds that
  // no animal reproductive studies were done.
  "tebentafusp": "Embryo-Fetal Toxicity Based on the mechanism of action, KIMMTRAK may cause fetal harm when administered to a pregnant woman.",
};

/** Drugs whose label describes fetal harm in pregnancy. */
export const EMBRYO_FETAL_TOXIC: readonly string[] = Object.keys(FETAL_HARM_TEXT);

/**
 * Drugs whose label lists pregnancy under CONTRAINDICATIONS, with the label's words from that section. A boxed warning
 * is a different section and is quoted apart (`PREGNANCY_BOXED_WARNING_TEXT`).
 */
export const PREGNANCY_CONTRAINDICATION_TEXT: Readonly<Record<string, string>> = {
  "bexarotene": "TARGRETIN is a member of the retinoid class of drugs that is associated with birth defects in humans and is contraindicated in females who are pregnant.",
  "radioiodine": "Pregnancy [see Warnings and Precautions (5.4), see Use in Specific Populations (8.1)] .",
  lenalidomide: "lenalidomide is contraindicated in females who are pregnant [see Boxed Warning ].",
  pomalidomide: "4.1 Pregnancy POMALYST is contraindicated in females who are pregnant.",
  thalidomide: "4.1 Pregnancy THALOMID is contraindicated in females who are pregnant.",
  letrozole: "4 CONTRAINDICATIONS Pregnancy: Letrozole can cause fetal harm",
  "fluorouracil-topical": "EFUDEX is contraindicated in women who are or may become pregnant during therapy.",
};
export const PREGNANCY_CONTRAINDICATED: readonly string[] = Object.keys(PREGNANCY_CONTRAINDICATION_TEXT);

/** The section of each label that `PREGNANCY_CONTRAINDICATION_TEXT` quotes. Efudex's older label numbers no sections. */
export const PREGNANCY_CONTRAINDICATION_SECTION: Readonly<Record<string, string>> = {
  bexarotene: "section 4.1", radioiodine: "section 4",
  lenalidomide: "section 4.1", pomalidomide: "section 4.1", thalidomide: "section 4.1", letrozole: "section 4",
  "fluorouracil-topical": "CONTRAINDICATIONS",
};

/** A boxed warning against use in pregnancy, quoted where it was read; not the CONTRAINDICATIONS section. */
export const PREGNANCY_BOXED_WARNING_TEXT: Readonly<Record<string, string>> = {
  "bexarotene": "TARGRETIN must not be administered to a pregnant woman.",
  lenalidomide: "Embryo-Fetal Toxicity Do not use REVLIMID during pregnancy.",
};

/**
 * Drugs whose label was read and has no "can cause fetal harm" or "may cause fetal harm" sentence, with the label's
 * own pregnancy risk summary (8.1). Not a statement that the drug is safe in pregnancy: the quoted words are what the
 * label says instead, and they include animal findings and advice to weigh the risk to the fetus.
 */
export const LABEL_NO_FETAL_HARM_STATEMENT: Readonly<Record<string, string>> = {
  "fedratinib": "8.1 Pregnancy Risk Summary There are no available data on INREBIC use in pregnant women to evaluate for a drug-associated risk of major birth defects, miscarriage or adverse maternal or fetal outcomes. In animal reproduction studies, oral administration of fedratinib to pregnant rats during organogenesis at doses considerably lower than the recommended human daily dose of 400 mg/day resulted in adverse developmental outcomes (see Data ) . Consider the benefits and risks of INREBIC for the mother and possible risks to the fetus when prescribing INREBIC to a pregnant woman.",
  "momelotinib": "8.1 Pregnancy Risk Summary Available data on the use of OJJAARA in pregnant women are insufficient to determine whether there is a drug‑associated risk for major birth defects or miscarriage. Based on animal reproduction studies conducted in rats and rabbits, momelotinib may cause embryo‑fetal toxicity at exposures lower than the expected exposure in patients receiving 200 mg once daily (see Data) . OJJAARA should only be used during pregnancy if the expected benefits to the mother outweigh the potential risks to the fetus.",
  "pacritinib": "8.1 Pregnancy Risk Summary There are no available data on VONJO use in pregnant women to evaluate for a drug-associated risk of major birth defects, miscarriage, or adverse maternal or fetal outcomes. In animal reproduction studies, administration of pacritinib to pregnant mice or rabbits at exposures that were considerably lower than those observed at the recommended human dose were associated with maternal toxicity and embryonic and fetal loss (see Data ) . Advise pregnant women of the potential risk to a fetus. Consider the benefits and risks of VONJO for the mother and possible risks to the fetus when prescribing VONJO to a pregnant woman.",
  // Wave 21C, read on 2026-12-12. Both labels predate the 8.1 format: the section each is quoted from is in
  // `LABEL_NO_FETAL_HARM_SECTION`. Metvixia's says it is "not known whether" the cream can cause fetal harm.
  "mitomycin": "Usage in Pregnancy Safe use of mitomycin in pregnant women has not been established. Teratological changes have been noted in animal studies.",
  "methyl-aminolevulinate": "Pregnancy Teratogenic effects Pregnancy Category C: Animal reproduction studies have not been conducted with Metvixia Cream. It is also not known whether Metvixia Cream can cause fetal harm when administered to a pregnant woman or can affect reproduction capacity. Metvixia Cream should be given to a pregnant woman only if clearly needed.",
  "ruxolitinib": "8.1 Pregnancy Risk Summary When pregnant rats and rabbits were administered ruxolitinib during the period of organogenesis adverse developmental outcomes occurred at doses associated with maternal toxicity (see Data) . There are no studies with the use of JAKAFI/JAKAFI XR in pregnant women to inform drug-associated risks.",
};

/** The section `LABEL_NO_FETAL_HARM_STATEMENT` quotes, where it is not 8.1. */
export const LABEL_NO_FETAL_HARM_SECTION: Readonly<Record<string, string>> = {
  mitomycin: "WARNINGS, Usage in Pregnancy",
  "methyl-aminolevulinate": "PRECAUTIONS, Pregnancy",
};
const noStatementSection = (drug: string) => LABEL_NO_FETAL_HARM_SECTION[drug] ?? "section 8.1";

/**
 * Options that give a drug by a route with its own label, mapped from the drug id to that label's id. Topical
 * fluorouracil (Efudex) is contraindicated in pregnancy by its own label; the injection's label says it can cause
 * fetal harm, which is a hold here, not a contraindication.
 */
export const ROUTE_LABELS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "bcc-fluorouracil": { fluorouracil: "fluorouracil-topical" },
};

/**
 * Ids that name a combination whose component drugs the caller also passes (patient-safety.ts `REGIMEN_COMPONENTS`,
 * whose `optionDrugs` keeps the regimen id beside its components). Each component is read on its own label, so the
 * combination's id is not itself a drug with a label to read. CPX-351 is not here: it has its own label (Vyxeos).
 * `patient-safety.test.ts` holds this list to the regimen table.
 */
export const COMBINATION_IDS: readonly string[] = [
  "folfirinox", "nalirifox", "folfox", "folfiri", "folfoxiri", "flot", "capox", "gemcitabine-nab-paclitaxel", "relatlimab-nivolumab", "cytarabine-7-3",
];

/**
 * Ids an option gives as an intervention that name a medical device, not a drug: it has no drug label to read for
 * pregnancy, so the drug lists do not read it and it is not reported as an unread drug. Optune delivers tumour treating
 * fields (Wave 21C). The drugs given with it are read as usual.
 */
export const NON_DRUG_IDS: readonly string[] = ["optune"];

/** What a caller knows about the option beyond its drugs. */
export type ReproductiveContext = {
  optionId?: string;
  /**
   * The option's intervention keys (`interventionKey`), so that `reproductiveSafetyFindings` also reads the radiotherapy
   * it gives (`radiotherapyItems`), which has no drug label (Wave 22D). `cancer` is the decision model's cancer.
   */
  interventionKeys?: readonly string[];
  cancer?: string;
};

/** An option's drugs with any drug given by another route replaced by that route's label id (`ROUTE_LABELS`). */
export function reproductiveDrugs(drugs: readonly string[], context?: ReproductiveContext): string[] {
  const routes = context?.optionId ? ROUTE_LABELS[context.optionId] : undefined;
  return [...new Set(drugs.filter(d => !COMBINATION_IDS.includes(d) && !NON_DRUG_IDS.includes(d)).map(d => routes?.[d] ?? d))];
}

/**
 * Drugs whose label reports impaired fertility in treated people, with the label's words. A label that infers it from
 * animal studies alone ("based on findings in animals ... may impair fertility") is not listed here: NICE NG257 asks
 * for the discussion before treatment "likely to impair" fertility.
 */
export const FERTILITY_IMPAIRING: Readonly<Record<string, string>> = {
  cyclophosphamide: "Male and female reproductive function and fertility may be impaired in patients being treated with cyclophosphamide capsules.",
  doxorubicin: "In females of reproductive potential, Doxorubicin hydrochloride may cause infertility and result in amenorrhea. Premature menopause can occur.",
  epirubicin: "Based on clinical findings and animal studies, ELLENCE may impair female fertility and result in amenorrhea.",
  cisplatin: "The use of cisplatin has been associated with cumulative dose-dependent ovarian failure, premature menopause, and reduced fertility.",
  vincristine: "Clinical reports of both male and female patients who received multiple–agent chemotherapy that included vincristine sulfate indicate that azoospermia and amenorrhea can occur in postpubertal patients.",
  vinblastine: "Aspermia has been reported in man.",
  bendamustine: "Based on findings from clinical studies, BENDEKA may impair male fertility.",
  irinotecan: "Based on postmarketing reports, female fertility may be impaired by treatment with CAMPTOSAR.",
  bevacizumab: "Avastin increases the risk of ovarian failure and may impair fertility.",
  everolimus: "Menstrual irregularities, secondary amenorrhea, and increases in luteinizing hormone (LH) and follicle stimulating hormone (FSH) occurred in female patients taking AFINITOR/AFINITOR DISPERZ.",
  // Wave 17B2, read on 2026-12-12: each is a statement about treated people.
  hydroxyurea: "Azoospermia or oligospermia, sometimes reversible, has been observed in men.",
  procarbazine: "5.5 Infertility Male and female reproductive function and fertility may be impaired in patients treated with MATULANE.",
  temozolomide: "Limited data from male patients show changes in sperm parameters during treatment with TEMODAR; however, no information is available on the duration or reversibility of these changes.",
  // Audit 10 S1: transplant conditioning agents whose DailyMed labels (Busulfex, Evomela) report impaired fertility in treated people.
  busulfan: "Ovarian suppression and amenorrhea commonly occur in premenopausal women undergoing chronic, low-dose busulfan therapy for chronic myelogenous leukemia.",
  melphalan: "Melphalan-based chemotherapy regimens have been reported to cause suppression of ovarian function in premenopausal women, resulting in persistent amenorrhea in approximately 9% of patients.",
};

/**
 * What a label itself asks to be said to male patients about fertility before treatment, in its words. The patient's
 * sex is not a fact read here, so it is printed with the prompt for the treating team to apply.
 */
export const MALE_FERTILITY_COUNSELLING: Readonly<Record<string, string>> = {
  hydroxyurea: "Inform male patients about the possibility of sperm conservation before the start of therapy [see Adverse Reactions (6) and Nonclinical Toxicology (13.1) ] .",
};

// Keep route and product IDs for label lookup and structured findings only. Most multiword
// drug names are space-separated, but these names need a different order or punctuation.
const DRUG_NAMES: Readonly<Record<string, string>> = {
  radioiodine: "sodium iodide I-131",
  "lutetium-dotatate": "lutetium Lu 177 dotatate",
  "fluorouracil-topical": "topical fluorouracil",
  "cpx-351": "CPX-351",
  "nab-paclitaxel": "albumin-bound paclitaxel",
  "trifluridine-tipiracil": "trifluridine/tipiracil",
  "ropeginterferon-alfa-2b": "ropeginterferon alfa-2b",
};
const drugName = (id: string) => DRUG_NAMES[id] ?? id.replace(/-/g, " ");

const labelSource = (drug: string, text: string, section?: string): Source => ({
  label: `US label for ${drugName(drug)} (DailyMed)${section ? `, ${section}` : ""}`, url: dailymed(DAILYMED_SETIDS[drug]), text, checkedOn: CHECKED,
});

const TAMOXIFEN_CYP2D6 = labelSource("tamoxifen",
  "7.4 Strong Inhibitors of CYP2D6 The impact on the efficacy of tamoxifen with co-administration of strong CYP2D6 inhibitors (e.g., paroxetine) is not well established. Some studies have shown that the efficacy of tamoxifen may be reduced when the drugs are co-administered as a result of reduced levels of potent active metabolites of tamoxifen . However, other studies have failed to demonstrate such an effect");
const CPIC_TAMOXIFEN: Source = {
  label: "CPIC guideline for CYP2D6 and tamoxifen therapy (Goetz and colleagues, Clin Pharmacol Ther 2018; doi:10.1002/cpt.1007; PMID 29385237)",
  url: "https://doi.org/10.1002/cpt.1007",
  text: "In general, prolonged overlap of tamoxifen with strong and moderate CYP2D6 inhibitors should be avoided in tamoxifen-treated patients, whereas weak inhibitors are also contraindicated in CYP2D6 IMs.",
  checkedOn: CHECKED,
};
const NICE_NG257: Source = {
  label: "NICE NG257: fertility problems, fertility preservation for medical indications (2026), recommendation 1.53.1",
  url: "https://www.nice.org.uk/guidance/ng257/chapter/Fertility-preservation-for-medical-indications",
  text: "1.53.1 Discuss fertility preservation as an option with people who are preparing for medical treatment, or who have a medical condition, that is likely to impair their fertility. For people who need urgent treatment, this discussion should take place at the earliest possible opportunity.",
  checkedOn: CHECKED,
};

type Patient = Partial<Situation>;
const stated = (patient: Patient, d: Dimension): readonly string[] | undefined => {
  const v = patient[d] as readonly string[] | undefined;
  return v?.length ? v : undefined;
};
/** A gate acts only when every value the patient states on its dimension is one it acts on. */
const allAmong = (values: readonly string[] | undefined, when: readonly string[]) => !!values && values.every(v => when.includes(v));
const among = (drugs: readonly string[], list: readonly string[]) => [...new Set(drugs.filter(d => list.includes(d)))];

/** Where each contraindicated drug's label says it: its CONTRAINDICATIONS section, and a boxed warning where one was read. */
const contraindicationWhere = (d: string) =>
  `${drugName(d)} (${PREGNANCY_CONTRAINDICATION_SECTION[d]}${PREGNANCY_BOXED_WARNING_TEXT[d] ? ", and a boxed warning" : ""})`;

/** The basis of the fetal-harm hold. */
export const PREGNANCY_FETAL_HARM_BASIS = "Each of these drugs' US labels states that it can, or may, cause fetal harm when given to a pregnant woman. Whether, when and how to treat during pregnancy is a specialist decision the board cannot make from the evidence it holds.";
/** The basis of the warning for a drug whose label was read and has no fetal-harm sentence. */
export const PREGNANCY_NO_STATEMENT_BASIS = "The US label of each of these drugs was read and has no sentence saying it can or may cause fetal harm; its pregnancy section reports animal findings or too few data in pregnant women to weigh the risk. That is not evidence of safety in pregnancy: the risk to the fetus is reviewed with the treating and obstetric teams before treatment starts.";
/** The basis of the hold for a drug whose label was not read here. */
export const PREGNANCY_UNCHECKED_BASIS = "No US label of these drugs was read here for pregnancy, so the board cannot say whether they can harm a fetus. An unread label is not a safe one: treatment is held until the pregnancy risk has been reviewed with the treating and obstetric teams and the label's pregnancy section has been read.";

/**
 * A pregnant patient and the drugs of an option, each assessed: contraindicated by its label, can cause fetal harm by
 * its label (hold), label read with no fetal-harm sentence (warning), or label not read here (hold). Every drug falls
 * in exactly one, in that order, and every gate that has a drug is returned, so the assessment fails closed: a drug
 * nobody read is held, never passed over in silence. `context.optionId` reads a drug given by another route on that
 * route's own label (`ROUTE_LABELS`).
 */
export function pregnancyAlerts(drugs: readonly string[], patient: Patient, context?: ReproductiveContext): ReproductiveAlert[] {
  const values = stated(patient, "pregnancyStatus");
  if (!allAmong(values, ["pregnant"])) return [];
  const given = reproductiveDrugs(drugs, context);
  const status = (s: PregnancyLabelStatus) => given.filter(d => pregnancyLabelStatus(d) === s);
  const out: ReproductiveAlert[] = [];
  const contraindicated = status("contraindicated");
  if (contraindicated.length) {
    out.push({
      gate: "pregnancy-contraindicated", severity: "contraindicated", dimension: "pregnancyStatus", values: values!, drugs: contraindicated,
      detail: `the patient is pregnant and this option gives ${contraindicated.map(drugName).join(", ")}, which the US label contraindicates in pregnancy`,
      basis: `The US label lists pregnancy under CONTRAINDICATIONS for ${contraindicated.map(contraindicationWhere).join("; ")}.`,
      sources: contraindicated.flatMap(d => [
        labelSource(d, PREGNANCY_CONTRAINDICATION_TEXT[d], PREGNANCY_CONTRAINDICATION_SECTION[d]),
        ...(d === "radioiodine" ? [labelSource(d, FETAL_HARM_TEXT[d], "section 5.4")] : []),
        ...(PREGNANCY_BOXED_WARNING_TEXT[d] ? [labelSource(d, PREGNANCY_BOXED_WARNING_TEXT[d], "boxed warning")] : []),
      ]),
    });
  }
  const harmful = status("fetal-harm");
  if (harmful.length) {
    out.push({
      gate: "pregnancy-fetal-harm", severity: "hold", dimension: "pregnancyStatus", values: values!, drugs: harmful,
      // Most labels say "can"; Efudex and Kimmtrak say "may" (Wave 22D), so the detail does not put words in their mouths.
      detail: `the patient is pregnant and this option gives ${harmful.map(drugName).join(", ")}, which the US label says ${harmful.every(d => /\bcan cause fetal harm\b/.test(FETAL_HARM_TEXT[d])) ? "can" : "can or may"} cause fetal harm: not started until the pregnancy has been reviewed by the treating and obstetric teams`,
      basis: PREGNANCY_FETAL_HARM_BASIS,
      sources: harmful.map(d => labelSource(d, FETAL_HARM_TEXT[d])),
    });
  }
  const silent = status("label-no-statement");
  if (silent.length) {
    out.push({
      gate: "pregnancy-label-no-statement", severity: "warning", dimension: "pregnancyStatus", values: values!, drugs: silent,
      detail: `the patient is pregnant and this option gives ${silent.map(drugName).join(", ")}, whose US label was read and does not say it can cause fetal harm; that is not evidence of safety, so review the pregnancy risk with the treating and obstetric teams before starting`,
      basis: PREGNANCY_NO_STATEMENT_BASIS,
      sources: silent.map(d => labelSource(d, LABEL_NO_FETAL_HARM_STATEMENT[d], noStatementSection(d))),
    });
  }
  const unread = status("unchecked");
  if (unread.length) {
    out.push({
      gate: "pregnancy-label-unchecked", severity: "hold", dimension: "pregnancyStatus", values: values!, drugs: unread,
      detail: `the patient is pregnant and this option gives ${unread.map(drugName).join(", ")}, whose label was not read here for pregnancy: hold, and review the pregnancy risk with the treating and obstetric teams before starting`,
      basis: PREGNANCY_UNCHECKED_BASIS,
      sources: [],
    });
  }
  return out;
}

/** What was read about one drug in pregnancy (`PregnancyLabelStatus`). Route-specific ids are read as given. */
export function pregnancyLabelStatus(drug: string): PregnancyLabelStatus {
  if (PREGNANCY_CONTRAINDICATED.includes(drug)) return "contraindicated";
  if (EMBRYO_FETAL_TOXIC.includes(drug)) return "fetal-harm";
  if (Object.hasOwn(LABEL_NO_FETAL_HARM_STATEMENT, drug)) return "label-no-statement";
  return "unchecked";
}

/** Every drug of an option with what its label was read to say in pregnancy, and the words read where there are any. */
export function pregnancyLabelReadings(drugs: readonly string[], context?: ReproductiveContext): PregnancyLabelReading[] {
  return reproductiveDrugs(drugs, context).map(drug => {
    const status = pregnancyLabelStatus(drug);
    const text = status === "contraindicated" ? PREGNANCY_CONTRAINDICATION_TEXT[drug]
      : status === "fetal-harm" ? FETAL_HARM_TEXT[drug]
        : status === "label-no-statement" ? LABEL_NO_FETAL_HARM_STATEMENT[drug] : undefined;
    const section = status === "contraindicated" ? PREGNANCY_CONTRAINDICATION_SECTION[drug] : status === "label-no-statement" ? noStatementSection(drug) : undefined;
    return text ? { drug, status, source: labelSource(drug, text, section) } : { drug, status };
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// Radiotherapy in pregnancy (Wave 21C)
// ---------------------------------------------------------------------------------------------------------------------

/** Words of a strategy id that say it gives radiotherapy; a `radiotherapy:` item always does. */
export const RADIOTHERAPY_WORDS: readonly string[] = ["radiotherapy", "chemoradiotherapy", "irradiation", "brachytherapy", "sabr", "sbrt", "radiation", "chemoradiation"];
/** Radiotherapy ids whose field is the pelvis, besides those that name it ("pelvic", "pelvis"). */
export const PELVIC_RADIOTHERAPY_IDS: readonly string[] = ["external-beam-and-brachytherapy"];
/** Cancers (the decision model's) whose every radiotherapy option in the corpus treats the pelvis: anal cancer. */
export const PELVIC_RADIOTHERAPY_CANCERS: readonly string[] = ["anal"];

/**
 * The radiotherapy an option gives, by its intervention keys (`interventionKey`): the id of each `radiotherapy:` item,
 * and of each strategy or procedure whose id has a word of `RADIOTHERAPY_WORDS`, without its qualifier. Whole words
 * only: a radioligand is not radiotherapy here. A brachytherapy written as a procedure (a plaque sewn to the eye) is
 * radiotherapy all the same (Wave 22D).
 */
export function radiotherapyItems(keys: readonly string[]): string[] {
  return [...new Set(keys.flatMap(k => {
    const m = /^(radiotherapy|strategy|procedure):([^()]+)/.exec(k);
    if (!m) return [];
    return m[1] === "radiotherapy" || m[2].split("-").some(w => RADIOTHERAPY_WORDS.includes(w)) ? [m[2]] : [];
  }))];
}

/** Whether a radiotherapy id, in a decision model of this cancer, treats the pelvis. */
export const pelvicRadiotherapy = (id: string, cancer?: string): boolean =>
  id.split("-").some(w => w === "pelvic" || w === "pelvis") || PELVIC_RADIOTHERAPY_IDS.includes(id)
  || (cancer !== undefined && PELVIC_RADIOTHERAPY_CANCERS.includes(cancer));

// These two treatment fields may be close to the uterus. Do not apply this rule to distant sarcoma sites.
const abdominalRadiotherapy = (id: string): boolean => id === "pancreatic-radiotherapy" || id === "retroperitoneal-radiotherapy";

const RADIOTHERAPY_NAMES: Readonly<Record<string, string>> = {
  sabr: "stereotactic ablative radiotherapy",
  "para-aortic-radiotherapy": "para-aortic radiotherapy",
  "external-beam-and-brachytherapy": "external beam radiotherapy and brachytherapy",
  "iodine-125-plaque-brachytherapy": "iodine-125 plaque brachytherapy",
};
/** A radiotherapy id in words, for the board: "short-course-pelvic-radiotherapy" is "short course pelvic radiotherapy". */
export const radiotherapyName = (id: string): string => RADIOTHERAPY_NAMES[id] ?? id.replace(/-/g, " ");

const ICRP_84: Source = {
  label: "ICRP Publication 84: Pregnancy and medical radiation (Annals of the ICRP 2000;30(1); PMID 11108925)",
  url: "https://pubmed.ncbi.nlm.nih.gov/11108925/",
  text: "Cancers in the pelvis cannot be adequately treated during pregnancy without severe or lethal consequences for the fetus.",
  checkedOn: CHECKED,
};
const AAPM_TG36: Source = {
  label: "AAPM Radiation Therapy Committee Task Group 36: fetal dose from radiotherapy with photon beams (Stovall and colleagues, Med Phys 1995; doi:10.1118/1.597525; PMID 7715571)",
  url: "https://doi.org/10.1118/1.597525",
  text: "This report presents data and techniques that allow the medical physicist to estimate the radiation dose the fetus will receive and to reduce this dose with appropriate shielding.",
  checkedOn: CHECKED,
};
const KAL_STRUIKMANS: Source = {
  label: "Kal and Struikmans, Radiotherapy during pregnancy: fact and fiction (Lancet Oncol 2005; doi:10.1016/S1470-2045(05)70169-8; PMID 15863381)",
  url: "https://doi.org/10.1016/S1470-2045(05)70169-8",
  text: "This threshold dose is not generally reached with curative radiotherapy during pregnancy, provided that tumours are located sufficiently far from the fetus and that precautions have been taken to protect the unborn child against leakage radiation and collimator scatter of the teletherapy machine",
  checkedOn: CHECKED,
};
const ABDOMINAL_RT: Source = {
  label: "Wirth and colleagues, Chemo- and Radiotherapy of Gastrointestinal Tumors during Pregnancy, treatment planning and dose calculations",
  url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11975343/",
  text: "abdominal or pelvic irradiation of a pregnant woman should only be considered in rare, exceptional cases with vital indications",
  checkedOn: CHECKED,
};
export const RADIOTHERAPY_PREGNANCY_SOURCES: readonly Source[] = [ICRP_84, AAPM_TG36, KAL_STRUIKMANS];

/** The basis of the radiotherapy gate, with the words of its sources (read on PubMed and Crossref, 2026-12-12). */
export const RADIOTHERAPY_PREGNANCY_BASIS = "Radiation reaches the fetus directly when the pelvis is treated, and by scatter and leakage when another site is. ICRP Publication 84 (2000) says it is important to ascertain whether a patient is pregnant before radiotherapy, that cancers remote from the pelvis usually can be treated with radiotherapy during pregnancy with careful planning, and that \"Cancers in the pelvis cannot be adequately treated during pregnancy without severe or lethal consequences for the fetus.\" The AAPM Task Group 36 report (Stovall and colleagues, 1995) gives medical physicists the data and techniques \"to estimate the radiation dose the fetus will receive and to reduce this dose with appropriate shielding\", and Kal and Struikmans (2005) write that effects such as organ malformation probably arise only above a threshold dose of 0.1 to 0.2 Gy, which \"is not generally reached with curative radiotherapy during pregnancy, provided that tumours are located sufficiently far from the fetus\" and leakage radiation and collimator scatter are shielded. Pelvic radiotherapy is contraindicated while the pregnancy continues. As a precaution this board also rules out pancreatic and retroperitoneal fields because safe distance from the fetus cannot be assumed. Other radiotherapy is not started until a medical physicist has estimated the fetal dose and the radiation oncology and obstetric teams have reviewed the plan.";

/**
 * A pregnant patient and the radiotherapy an option gives (`radiotherapyItems`): contraindicated for pelvic,
 * pancreatic and retroperitoneal fields, and held otherwise. One alert, naming every radiotherapy the option gives. `cancer` is
 * the decision model's cancer. Its detail starts from the radiotherapy, not the patient: the board puts the option and
 * the pregnancy before it.
 */
export function radiotherapyPregnancyAlerts(radiotherapy: readonly string[], patient: Patient, cancer?: string): ReproductiveAlert[] {
  const values = stated(patient, "pregnancyStatus");
  if (!allAmong(values, ["pregnant"]) || !radiotherapy.length) return [];
  const pelvic = radiotherapy.filter(r => pelvicRadiotherapy(r, cancer));
  const abdominal = radiotherapy.filter(abdominalRadiotherapy);
  const other = radiotherapy.filter(r => !pelvic.includes(r) && !abdominal.includes(r));
  const named = (rs: readonly string[]) => rs.map(radiotherapyName).join(", ");
  return [{
    gate: "pregnancy-radiotherapy", severity: pelvic.length || abdominal.length ? "contraindicated" : "hold", dimension: "pregnancyStatus", values: values!,
    drugs: [...radiotherapy],
    detail: [
      pelvic.length && `${named(pelvic)} treats the pelvis, which cannot be irradiated in pregnancy without severe or lethal harm to the fetus: not given while the pregnancy continues, and the timing of treatment is planned with the oncology and obstetric teams`,
      abdominal.length && `${named(abdominal)} treats the abdomen. This board rules it out during pregnancy because of the risk to the fetus. Discuss timing and alternatives with the radiation oncology and obstetric teams`,
      other.length && `${named(other)} reaches the fetus by scatter: not started until a medical physicist has estimated and minimised the fetal dose and the radiation oncology and obstetric teams have reviewed the plan`,
    ].filter(Boolean).join("; "),
    basis: RADIOTHERAPY_PREGNANCY_BASIS + (abdominal.length
      ? " Wirth and colleagues modelled fetal exposure and advise considering abdominal irradiation only in exceptional, vital circumstances without an alternative."
      : ""),
    sources: abdominal.length ? [...RADIOTHERAPY_PREGNANCY_SOURCES, ABDOMINAL_RT] : [...RADIOTHERAPY_PREGNANCY_SOURCES],
  }];
}

/** Tamoxifen with a strong or moderate CYP2D6 inhibitor: lower endoxifen, and possibly less benefit. A warning, never a hold. */
export function cyp2d6Alerts(drugs: readonly string[], patient: Patient): ReproductiveAlert[] {
  const values = stated(patient, "cyp2d6Comedication");
  if (!allAmong(values, ["strong-inhibitor", "moderate-inhibitor"]) || !drugs.includes("tamoxifen")) return [];
  return [{
    gate: "cyp2d6-tamoxifen", severity: "warning", dimension: "cyp2d6Comedication", values: values!, drugs: ["tamoxifen"],
    detail: "the patient takes a strong or moderate CYP2D6 inhibitor, which lowers endoxifen, tamoxifen's most active metabolite: review whether the other medicine can be changed",
    basis: "The tamoxifen label (7.4) says the effect of strong CYP2D6 inhibitors on tamoxifen's efficacy is not well established: some studies found it reduced and others did not. The CPIC guideline advises avoiding prolonged overlap of tamoxifen with strong and moderate CYP2D6 inhibitors. A warning, not a hold: the evidence does not establish harm.",
    sources: [TAMOXIFEN_CYP2D6, CPIC_TAMOXIFEN],
  }];
}

/**
 * A prompt to discuss fertility preservation before an option giving a drug whose label reports impaired fertility in
 * treated people. Raised whatever the cancer, and whether or not a goal is stated, because the discussion is what
 * finds the goal; silent only when the patient has said fertility does not apply.
 */
export function fertilityCounselling(drugs: readonly string[], patient: Patient, context?: ReproductiveContext): FertilityPrompt | undefined {
  const goal = stated(patient, "fertilityGoal");
  if (allAmong(goal, ["not-applicable"])) return undefined;
  const impairing = among(reproductiveDrugs(drugs, context), Object.keys(FERTILITY_IMPAIRING));
  if (!impairing.length) return undefined;
  const urgency = goal && goal.some(v => v !== "not-applicable") ? "referral" : "discuss";
  const male = impairing.filter(d => Object.hasOwn(MALE_FERTILITY_COUNSELLING, d));
  const maleNote = male.length ? `; the ${male.map(drugName).join(" and ")} label${male.length > 1 ? "s ask" : " asks"} that male patients be told about sperm conservation before therapy starts` : "";
  return {
    kind: "fertility-counselling", urgency, drugs: impairing,
    detail: (urgency === "referral"
      ? `this option gives ${impairing.map(drugName).join(", ")}, which can impair fertility, and the patient has a fertility goal: refer for fertility preservation before treatment starts`
      : `this option gives ${impairing.map(drugName).join(", ")}, which can impair fertility: discuss fertility preservation before treatment starts`) + maleNote,
    basis: "NICE NG257 (1.53.1) says to discuss fertility preservation with people preparing for treatment likely to impair their fertility, at the earliest opportunity when treatment is urgent. The US label of each drug named reports impaired fertility in treated people.",
    sources: [
      NICE_NG257, ...impairing.map(d => labelSource(d, FERTILITY_IMPAIRING[d])),
      ...male.map(d => labelSource(d, MALE_FERTILITY_COUNSELLING[d], "section 8.3")),
    ],
    ...(male.length ? { maleCounselling: male.map(drug => ({ drug, text: MALE_FERTILITY_COUNSELLING[drug] })) } : {}),
  };
}

/**
 * Every reproductive and CYP2D6 finding for one option's drugs and one patient. `pregnancyLabels` is filled only for a
 * patient stated pregnant: what each drug's label was read to say, so a drug with no fetal-harm sentence is told apart
 * from one nobody read. With `context.interventionKeys` the radiotherapy the option gives is read too
 * (`radiotherapyPregnancyAlerts`), so a caller holding only drugs and keys does not miss it (Wave 22D).
 */
export function reproductiveSafetyFindings(drugs: readonly string[], patient: Patient, context?: ReproductiveContext): {
  alerts: ReproductiveAlert[]; counselling: FertilityPrompt[]; pregnancyLabels: PregnancyLabelReading[];
} {
  const prompt = fertilityCounselling(drugs, patient, context);
  const pregnant = allAmong(stated(patient, "pregnancyStatus"), ["pregnant"]);
  const radiotherapy = context?.interventionKeys ? radiotherapyPregnancyAlerts(radiotherapyItems(context.interventionKeys), patient, context.cancer) : [];
  return {
    alerts: [...pregnancyAlerts(drugs, patient, context), ...radiotherapy, ...cyp2d6Alerts(drugs, patient)], counselling: prompt ? [prompt] : [],
    pregnancyLabels: pregnant ? pregnancyLabelReadings(drugs, context) : [],
  };
}
