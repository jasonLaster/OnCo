// Boxed warnings on the current US label of each drug in regimens.js, used by check_trial_fit_and_safety and verify_argument.
// Quotes are verbatim from the boxed warning section on DailyMed (setid and effective date given), read 2026-12-25.
// Not listed as a warning here: nausea and vomiting, second cancers, leaking at the drip site, medication mix-ups, and boxes that only tell staff
// how to inject a drug (vincristine, vinblastine) or cover risk reduction rather than treatment (tamoxifen).
export const BOXED_WARNINGS = {
 "fluorouracil": {
  "setid": "a85ab26a-05ea-498f-8f34-564a925fa9d9",
  "effective": "2026-06-09",
  "warnings": [
   {
    "topic": "dpd",
    "quote": "Increased Risk of Serious Adverse Reactions or Death in Patients with Complete DPD Deficiency"
   }
  ]
 },
 "capecitabine": {
  "setid": "e702d84d-7162-4751-bf37-d724cc7e45a5",
  "effective": "2026-11-30",
  "warnings": [
   {
    "topic": "dpd",
    "quote": "Increased risk of serious adverse reactions or death in patients with complete DPD deficiency • Test patients for genetic variants of DPYD prior to initiating XELODA unless immediate treatment is necessary."
   },
   {
    "topic": "warfarin",
    "quote": "Increased risk of bleeding with concomitant use of Vitamin K antagonists • Altered coagulation parameters and/or bleeding, including death, have been reported in patients taking XELODA concomitantly with oral vitamin K antagonists, such as warfarin"
   }
  ]
 },
 "oxaliplatin": {
  "setid": "29a5d098-bfa7-4a65-bb4f-5daa1fef1c2f",
  "effective": "2026-10-26",
  "warnings": [
   {
    "topic": "infusion",
    "quote": "Serious and fatal hypersensitivity adverse reactions, including anaphylaxis, can occur with Oxaliplatin Injection within minutes of administration and during any cycle."
   }
  ]
 },
 "irinotecan": {
  "setid": "b3526a9e-9408-4be5-bac7-8b9cf1babdab",
  "effective": "2026-11-16",
  "warnings": [
   {
    "topic": "low-counts",
    "quote": "Institute antibiotic therapy if patients develop ileus, fever, or severe neutropenia."
   },
   {
    "topic": "bowel",
    "quote": "Interrupt irinotecan hydrochloride injection and reduce subsequent doses if severe diarrhea occurs"
   }
  ]
 },
 "cisplatin": {
  "setid": "508496cb-3441-46b3-a4fe-e0d440e6adc6",
  "effective": "2026-06-24",
  "warnings": [
   {
    "topic": "bladder-kidney",
    "quote": "cisplatin for injection can cause severe renal toxicity, including acute renal failure."
   },
   {
    "topic": "low-counts",
    "quote": "cisplatin for injection can cause severe myelosuppression with fatalities due to infections."
   },
   {
    "topic": "nerves",
    "quote": "cisplatin for injection can cause dose-related peripheral neuropathy that becomes more severe with repeated courses of the drug"
   }
  ]
 },
 "carboplatin": {
  "setid": "f4baa639-287b-4d97-923f-ce5c6add531c",
  "effective": "2016-04-05",
  "warnings": [
   {
    "topic": "low-counts",
    "quote": "Bone marrow suppression is dose related and may be severe, resulting in infection and/or bleeding."
   },
   {
    "topic": "infusion",
    "quote": "Anaphylactic-like reactions to carboplatin, USP have been reported and may occur within minutes of carboplatin injection administration."
   }
  ]
 },
 "paclitaxel": {
  "setid": "fbd32bd2-9685-41cb-bee2-730a45526b65",
  "effective": "2026-07-01",
  "warnings": [
   {
    "topic": "infusion",
    "quote": "Anaphylaxis and severe hypersensitivity reactions characterized by dyspnea and hypotension requiring treatment, angioedema, and generalized urticaria have occurred in 2 to 4% of patients receiving paclitaxel in clinical trials."
   },
   {
    "topic": "low-counts",
    "quote": "In order to monitor the occurrence of bone marrow suppression, primarily neutropenia, which may be severe and result in infection, it is recommended that frequent peripheral blood cell counts be performed on all patients receiving paclitaxel injection."
   }
  ]
 },
 "docetaxel": {
  "setid": "654319ae-e5f9-4a6a-b566-201923153b6e",
  "effective": "2025-08-08",
  "warnings": [
   {
    "topic": "liver",
    "quote": "Patients with elevations of bilirubin or abnormalities of transaminase concurrent with alkaline phosphatase are at increased risk for the development of severe neutropenia, febrile neutropenia, infections, severe thrombocytopenia, severe stomatitis, severe skin toxicity, and toxic death."
   },
   {
    "topic": "infusion",
    "quote": "Do not administer Docetaxel Injection to patients who have a history of severe hypersensitivity reactions to docetaxel or to other drugs formulated with polysorbate 80"
   },
   {
    "topic": "low-counts",
    "quote": "Patients with elevations of bilirubin or abnormalities of transaminase concurrent with alkaline phosphatase are at increased risk for the development of severe neutropenia, febrile neutropenia, infections, severe thrombocytopenia, severe stomatitis, severe skin toxicity, and toxic death."
   }
  ]
 },
 "cabazitaxel": {
  "setid": "de3d9c26-572b-4ea4-9b2d-dd58a2b3e8fa",
  "effective": "2025-10-07",
  "warnings": [
   {
    "topic": "infusion",
    "quote": "Severe hypersensitivity: Severe hypersensitivity reactions can occur and may include generalized rash/erythema, hypotension and bronchospasm."
   },
   {
    "topic": "low-counts",
    "quote": "Neutropenia: Neutropenic deaths have been reported."
   }
  ]
 },
 "doxorubicin": {
  "setid": "1fd148fb-0fbc-4b6f-b790-23546fb46a71",
  "effective": "2026-11-17",
  "warnings": [
   {
    "topic": "heart",
    "quote": "Cardiomyopathy: Myocardial damage, including acute left ventricular failure, can occur with doxorubicin hydrochloride."
   },
   {
    "topic": "low-counts",
    "quote": "Severe myelosuppression resulting in serious infection, septic shock, requirement for transfusions, hospitalization, and death may occur"
   }
  ]
 },
 "epirubicin": {
  "setid": "0a03c798-a652-4895-b29c-3b521a89ba42",
  "effective": "2026-07-24",
  "warnings": [
   {
    "topic": "heart",
    "quote": "Cardiac Toxicity: Myocardial damage, including acute left ventricular failure, can occur with ELLENCE."
   },
   {
    "topic": "low-counts",
    "quote": "Severe myelosuppression resulting in serious infection, septic shock, requirement for transfusions, hospitalization, and death may occur"
   }
  ]
 },
 "ifosfamide": {
  "setid": "a311a947-7b78-4226-bfe0-f4aa0be20e27",
  "effective": "2026-04-09",
  "warnings": [
   {
    "topic": "nerve-brain",
    "quote": "CNS toxicities can be severe and result in encephalopathy and death."
   },
   {
    "topic": "low-counts",
    "quote": "Myelosuppression can be severe and lead to fatal infections."
   },
   {
    "topic": "bladder-kidney",
    "quote": "Hemorrhagic cystitis can be severe and can be reduced by the prophylactic use of mesna."
   }
  ]
 },
 "etoposide": {
  "setid": "2a40f3ed-4a36-4616-af6c-b616140fd5ee",
  "effective": "2026-05-15",
  "warnings": [
   {
    "topic": "low-counts",
    "quote": "Severe myelosuppression with resulting infection or bleeding may occur."
   }
  ]
 },
 "dacarbazine": {
  "setid": "0d81315c-7021-4091-b703-ad135390c936",
  "effective": "2025-09-22",
  "warnings": [
   {
    "topic": "low-counts",
    "quote": "1.Hemopoietic depression is the most common toxicity with dacarbazine"
   },
   {
    "topic": "liver",
    "quote": "2.Hepatic necrosis has been reported"
   }
  ]
 },
 "bleomycin": {
  "setid": "b5806c40-12ce-48e3-8abd-9f8997ef4428",
  "effective": "2024-10-10",
  "warnings": [
   {
    "topic": "lung",
    "quote": "Pulmonary fibrosis is the most severe toxicity associated with bleomycin."
   }
  ]
 },
 "methotrexate": {
  "setid": "e942f8db-510f-44d6-acb5-b822196f5e8c",
  "effective": "2026-06-17",
  "warnings": [
   {
    "topic": "low-counts",
    "quote": "Closely monitor for adverse reactions of the bone marrow, gastrointestinal tract, liver, lungs, skin, and kidneys."
   },
   {
    "topic": "infusion",
    "quote": "Methotrexate tablets are contraindicated in patients with a history of severe hypersensitivity reactions to methotrexate, including anaphylaxis [Contraindications (4), Warnings and Precautions (5.2)]."
   },
   {
    "topic": "liver",
    "quote": "Closely monitor for adverse reactions of the bone marrow, gastrointestinal tract, liver, lungs, skin, and kidneys."
   },
   {
    "topic": "lung",
    "quote": "Closely monitor for adverse reactions of the bone marrow, gastrointestinal tract, liver, lungs, skin, and kidneys."
   },
   {
    "topic": "skin",
    "quote": "Closely monitor for adverse reactions of the bone marrow, gastrointestinal tract, liver, lungs, skin, and kidneys."
   },
   {
    "topic": "pregnancy",
    "quote": "Methotrexate tablets can cause embryo-fetal toxicity, including fetal death."
   }
  ]
 },
 "rituximab": {
  "setid": "b172773b-3905-4a1c-ad95-bab4b6126563",
  "effective": "2026-11-13",
  "warnings": [
   {
    "topic": "skin",
    "quote": "Severe, including fatal, mucocutaneous reactions can occur in patients receiving RITUXAN"
   },
   {
    "topic": "infusion",
    "quote": "RITUXAN administration can result in serious, including fatal, infusion-related reactions."
   },
   {
    "topic": "hepatitis-b",
    "quote": "HBV reactivation can occur in patients treated with RITUXAN, in some cases resulting in fulminant hepatitis, hepatic failure, and death."
   },
   {
    "topic": "brain-infection",
    "quote": "Progressive Multifocal Leukoencephalopathy (PML), including fatal PML, can occur in patients receiving RITUXAN"
   }
  ]
 },
 "obinutuzumab": {
  "setid": "df12ceb2-5b4b-4ab5-a317-2a36bf2a3cda",
  "effective": "2026-12-11",
  "warnings": [
   {
    "topic": "hepatitis-b",
    "quote": "Hepatitis B Virus (HBV) reactivation, in some cases resulting in fulminant hepatitis, hepatic failure, and death, can occur in patients receiving CD20-directed cytolytic antibodies, including GAZYVA."
   },
   {
    "topic": "brain-infection",
    "quote": "Progressive Multifocal Leukoencephalopathy (PML) including fatal PML, can occur in patients receiving GAZYVA"
   }
  ]
 },
 "brentuximab-vedotin": {
  "setid": "3904f8dd-1aef-3490-e48f-bd55f32ed67f",
  "effective": "2025-11-11",
  "warnings": [
   {
    "topic": "brain-infection",
    "quote": "JC virus infection resulting in PML and death can occur in patients receiving ADCETRIS"
   }
  ]
 },
 "trastuzumab": {
  "setid": "492dbdb2-077e-4064-bff3-372d6af0a7a2",
  "effective": "2026-11-13",
  "warnings": [
   {
    "topic": "lung",
    "quote": "Herceptin administration can result in serious and fatal infusion reactions and pulmonary toxicity."
   },
   {
    "topic": "heart",
    "quote": "Herceptin administration can result in sub-clinical and clinical cardiac failure."
   },
   {
    "topic": "infusion",
    "quote": "Herceptin administration can result in serious and fatal infusion reactions and pulmonary toxicity."
   },
   {
    "topic": "pregnancy",
    "quote": "Exposure to Herceptin during pregnancy can result in oligohydramnios and oligohydramnios sequence manifesting as pulmonary hypoplasia, skeletal abnormalities, and neonatal death."
   }
  ]
 },
 "pertuzumab": {
  "setid": "17f85d17-ab71-4f5b-9fe3-0b8c822f69ff",
  "effective": "2026-04-30",
  "warnings": [
   {
    "topic": "heart",
    "quote": "Left Ventricular Dysfunction: PERJETA can cause subclinical and clinical cardiac failure manifesting as decreased LVEF and CHF."
   },
   {
    "topic": "pregnancy",
    "quote": "Embryo-fetal Toxicity: Exposure to PERJETA can cause embryo-fetal death and birth defects."
   }
  ]
 },
 "trastuzumab-emtansine": {
  "setid": "23f3c1f4-0fc8-4804-a9e3-04cf25dd302e",
  "effective": "2026-10-15",
  "warnings": [
   {
    "topic": "liver",
    "quote": "Hepatotoxicity: Serious hepatotoxicity has been reported, including liver failure and death in patients treated with KADCYLA."
   },
   {
    "topic": "heart",
    "quote": "Cardiac Toxicity: KADCYLA administration may lead to reductions in left ventricular ejection fraction (LVEF)."
   },
   {
    "topic": "pregnancy",
    "quote": "Embryo-Fetal Toxicity: Exposure to KADCYLA during pregnancy can result in embryo-fetal harm."
   }
  ]
 },
 "trastuzumab-deruxtecan": {
  "setid": "7e67e73e-ddf4-4e4d-8b50-09d7514910b6",
  "effective": "2026-05-15",
  "warnings": [
   {
    "topic": "lung",
    "quote": "Interstitial Lung Disease (ILD) and pneumonitis, including severe, life-threatening, and fatal cases, have been reported with ENHERTU."
   },
   {
    "topic": "pregnancy",
    "quote": "Embryo-Fetal Toxicity: Exposure to ENHERTU during pregnancy can cause embryo-fetal harm."
   }
  ]
 },
 "sacituzumab-govitecan": {
  "setid": "57a597d2-03f0-472e-b148-016d7169169d",
  "effective": "2026-12-09",
  "warnings": [
   {
    "topic": "low-counts",
    "quote": "TRODELVY can cause severe, life-threatening, or fatal neutropenia."
   },
   {
    "topic": "bowel",
    "quote": "If severe diarrhea occurs, withhold TRODELVY until resolved to ≤ Grade 1 and reduce subsequent doses"
   }
  ]
 },
 "enfortumab-vedotin": {
  "setid": "b5631d3e-4604-4363-8f20-11dfc5a4a8ed",
  "effective": "2026-08-04",
  "warnings": [
   {
    "topic": "skin",
    "quote": "PADCEV can cause severe and fatal cutaneous adverse reactions including Stevens-Johnson syndrome (SJS) and Toxic Epidermal Necrolysis (TEN), which occurred predominantly during the first cycle of treatment, but may occur later."
   }
  ]
 },
 "tisotumab-vedotin": {
  "setid": "c9fe3f32-4219-466e-acb9-3f609b4f4df1",
  "effective": "2026-10-16",
  "warnings": [
   {
    "topic": "eyes",
    "quote": "TIVDAK can cause severe ocular toxicities resulting in changes in vision, including severe vision loss, and corneal ulceration."
   }
  ]
 },
 "mirvetuximab-soravtansine": {
  "setid": "00c424b5-6ccd-48ab-9e88-1986451120e2",
  "effective": "2026-11-24",
  "warnings": [
   {
    "topic": "eyes",
    "quote": "ELAHERE can cause severe ocular toxicities, including visual impairment, keratopathy, dry eye, photophobia, eye pain, and uveitis"
   }
  ]
 },
 "belantamab-mafodotin": {
  "setid": "aef7c34c-fef8-407c-99c0-a68aded53c60",
  "effective": "2025-10-23",
  "warnings": [
   {
    "topic": "eyes",
    "quote": "BLENREP causes changes in the corneal epithelium resulting in changes in vision, including severe visual impairment, and symptoms such as blurred vision and dry eyes."
   }
  ]
 },
 "tebentafusp": {
  "setid": "24a49f57-d2fc-4ffe-9eb1-fe0460c6b067",
  "effective": "2026-08-20",
  "warnings": [
   {
    "topic": "cytokine",
    "quote": "Cytokine Release Syndrome (CRS), which may be serious or life-threatening, occurred in patients receiving KIMMTRAK."
   }
  ]
 },
 "lapatinib": {
  "setid": "eee37f88-ec6a-4c30-b8aa-e2c71f93088c",
  "effective": "2026-01-27",
  "warnings": [
   {
    "topic": "liver",
    "quote": "The hepatotoxicity may be severe and deaths have been reported."
   }
  ]
 },
 "ponatinib": {
  "setid": "16d804b6-4957-43ee-b18c-3b36ec37c5ac",
  "effective": "2026-08-14",
  "warnings": [
   {
    "topic": "liver",
    "quote": "Hepatotoxicity, liver failure and death have occurred in ICLUSIG-treated patients."
   },
   {
    "topic": "artery",
    "quote": "Arterial occlusive events (AOEs), including fatalities, have occurred in ICLUSIG-treated patients."
   },
   {
    "topic": "clots",
    "quote": "Venous thromboembolic events (VTEs) have occurred in ICLUSIG-treated patients."
   },
   {
    "topic": "heart",
    "quote": "Heart failure, including fatalities, occurred in ICLUSIG-treated patients."
   }
  ]
 },
 "nilotinib": {
  "setid": "6093952a-5248-45cb-ad17-33716a411146",
  "effective": "2026-12-03",
  "warnings": [
   {
    "topic": "rhythm",
    "quote": "Obtain ECGs to monitor the QTc at baseline, seven days after initiation, and periodically thereafter, and following any dose adjustments"
   }
  ]
 },
 "cetuximab": {
  "setid": "8bc6397e-4bd8-4d37-a007-a327e4da34d9",
  "effective": "2026-04-16",
  "warnings": [
   {
    "topic": "heart",
    "quote": "Cardiopulmonary Arrest: Cardiopulmonary arrest or sudden death occurred in patients with squamous cell carcinoma of the head and neck receiving ERBITUX with radiation therapy or a cetuximab product with platinum-based therapy and fluorouracil."
   },
   {
    "topic": "infusion",
    "quote": "Infusion Reactions: ERBITUX can cause serious and fatal infusion reactions"
   }
  ]
 },
 "panitumumab": {
  "setid": "e0fa4bca-f245-4d92-ae29-b0c630a315c2",
  "effective": "2026-06-23",
  "warnings": [
   {
    "topic": "skin",
    "quote": "Dermatologic Toxicity: Dermatologic toxicities occurred in 90% of patients and were severe (NCI-CTC Grade 3 and higher) in 15% of patients receiving Vectibix monotherapy"
   }
  ]
 },
 "pazopanib": {
  "setid": "eeaaaf38-fb86-4d9f-a19d-0f61daac2fd7",
  "effective": "2026-11-20",
  "warnings": [
   {
    "topic": "liver",
    "quote": "Severe and fatal hepatotoxicity has been observed in clinical trials."
   }
  ]
 },
 "vandetanib": {
  "setid": "e5721cb8-4185-47b9-bbb3-1c587e558a03",
  "effective": "2026-10-30",
  "warnings": [
   {
    "topic": "rhythm",
    "quote": "Torsades de pointes and sudden death have occurred in patients receiving CAPRELSA."
   }
  ]
 },
 "sunitinib": {
  "setid": "43a4d7f8-48ae-4a63-9108-2fa8e3ea9d9c",
  "effective": "2026-02-20",
  "warnings": [
   {
    "topic": "liver",
    "quote": "Hepatotoxicity may be severe, and in some cases, fatal."
   }
  ]
 },
 "regorafenib": {
  "setid": "824f19c9-0546-4a8a-8d8f-c4055c04f7c7",
  "effective": "2026-02-09",
  "warnings": [
   {
    "topic": "liver",
    "quote": "Severe and sometimes fatal hepatotoxicity has occurred in clinical trials"
   }
  ]
 },
 "ivosidenib": {
  "setid": "65d254c0-67ad-42c4-b972-ad463b755b2d",
  "effective": "2025-12-22",
  "warnings": [
   {
    "topic": "differentiation",
    "quote": "Patients treated with TIBSOVO have experienced symptoms of differentiation syndrome, which can be fatal."
   }
  ]
 },
 "idelalisib": {
  "setid": "efbdafa9-d18c-4e85-b4a2-1e620fc74e50",
  "effective": "2026-12-16",
  "warnings": [
   {
    "topic": "lung",
    "quote": "Fatal and/or serious pneumonitis occurred in 4% of Zydelig-treated patients."
   },
   {
    "topic": "liver",
    "quote": "Fatal and/or serious hepatotoxicity occurred in 16% of Zydelig-treated patients."
   },
   {
    "topic": "low-counts",
    "quote": "Fatal and/or serious infections occurred in 48% of Zydelig-treated patients."
   },
   {
    "topic": "bowel",
    "quote": "Fatal and/or serious and severe diarrhea or colitis occurred in 20% of Zydelig-treated patients."
   }
  ]
 },
 "quizartinib": {
  "setid": "29cdbcfe-497d-4e78-bb7b-2d4acafe8e86",
  "effective": "2026-04-16",
  "warnings": [
   {
    "topic": "rhythm",
    "quote": "Do not administer VANFLYTA to patients with severe hypokalemia, severe hypomagnesemia, or long QT syndrome"
   }
  ]
 },
 "lenalidomide": {
  "setid": "5fa97bf5-28a2-48f1-8955-f56012d296be",
  "effective": "2023-03-24",
  "warnings": [
   {
    "topic": "artery",
    "quote": "REVLIMID has demonstrated a significantly increased risk of deep vein thrombosis (DVT) and pulmonary embolism (PE), as well as risk of myocardial infarction and stroke in patients with multiple myeloma who were treated with REVLIMID and dexamethasone therapy."
   },
   {
    "topic": "clots",
    "quote": "REVLIMID has demonstrated a significantly increased risk of deep vein thrombosis (DVT) and pulmonary embolism (PE), as well as risk of myocardial infarction and stroke in patients with multiple myeloma who were treated with REVLIMID and dexamethasone therapy."
   },
   {
    "topic": "low-counts",
    "quote": "Hematologic Toxicity (Neutropenia and Thrombocytopenia)"
   },
   {
    "topic": "pregnancy",
    "quote": "If lenalidomide is used during pregnancy, it may cause birth defects or embryo-fetal death."
   }
  ]
 },
 "pomalidomide": {
  "setid": "2b25ef01-5c9e-11e1-b86c-0800200c9a66",
  "effective": "2025-02-26",
  "warnings": [
   {
    "topic": "artery",
    "quote": "Deep venous thrombosis (DVT), pulmonary embolism (PE), myocardial infarction, and stroke occur in patients with multiple myeloma treated with POMALYST."
   },
   {
    "topic": "clots",
    "quote": "Deep venous thrombosis (DVT), pulmonary embolism (PE), myocardial infarction, and stroke occur in patients with multiple myeloma treated with POMALYST."
   },
   {
    "topic": "pregnancy",
    "quote": "Thalidomide is a known human teratogen that causes severe birth defects or embryo-fetal death."
   }
  ]
 },
 "thalidomide": {
  "setid": "2eda833b-1357-4ed4-a093-194524fcb061",
  "effective": "2026-11-24",
  "warnings": [
   {
    "topic": "clots",
    "quote": "The use of THALOMID in multiple myeloma results in an increased risk of venous thromboembolism, such as deep venous thrombosis and pulmonary embolism."
   },
   {
    "topic": "pregnancy",
    "quote": "If THALOMID is taken during pregnancy, it can cause severe birth defects or embryo-fetal death."
   }
  ]
 },
 "teclistamab": {
  "setid": "54e0f974-ccee-44ea-9254-40e9883cee1e",
  "effective": "2026-12-14",
  "warnings": [
   {
    "topic": "cytokine",
    "quote": "Cytokine release syndrome (CRS), including life-threatening or fatal reactions, can occur in patients receiving TECVAYLI."
   },
   {
    "topic": "nerve-brain",
    "quote": "Neurologic toxicity, including Immune Effector Cell-Associated Neurotoxicity Syndrome (ICANS) and serious, life-threatening, or fatal reactions, can occur in patients receiving TECVAYLI."
   }
  ]
 },
 "epcoritamab": {
  "setid": "d7836711-b677-412d-bf2d-0f7c8444103a",
  "effective": "2026-06-22",
  "warnings": [
   {
    "topic": "cytokine",
    "quote": "Cytokine release syndrome (CRS), including serious or fatal reactions, can occur in patients receiving EPKINLY."
   },
   {
    "topic": "nerve-brain",
    "quote": "Immune Effector Cell-Associated Neurotoxicity Syndrome (ICANS), including life-threatening and fatal reactions, can occur with EPKINLY."
   }
  ]
 },
 "glofitamab": {
  "setid": "3516e753-f064-4d30-9bd5-e3f2e143f75d",
  "effective": "2026-11-30",
  "warnings": [
   {
    "topic": "cytokine",
    "quote": "Cytokine Release Syndrome (CRS), including serious or fatal reactions, can occur in patients receiving COLUMVI."
   }
  ]
 },
 "blinatumomab": {
  "setid": "38b482a8-960b-4591-9857-5031ecb830aa",
  "effective": "2026-04-14",
  "warnings": [
   {
    "topic": "cytokine",
    "quote": "Cytokine Release Syndrome (CRS), which may be life-threatening or fatal, occurred in patients receiving BLINCYTO."
   },
   {
    "topic": "nerve-brain",
    "quote": "Neurological toxicities, including immune effector cell-associated neurotoxicity syndrome (ICANS) which may be severe, life-threatening, or fatal, occurred in patients receiving BLINCYTO."
   }
  ]
 },
 "tarlatamab": {
  "setid": "1e7b6163-5d83-42ea-82c9-cf7620cdc782",
  "effective": "2026-09-11",
  "warnings": [
   {
    "topic": "cytokine",
    "quote": "Cytokine release syndrome (CRS), including life-threatening or fatal reactions, can occur in patients receiving IMDELLTRA."
   },
   {
    "topic": "nerve-brain",
    "quote": "Neurologic toxicity and immune effector cell-associated neurotoxicity syndrome (ICANS), including life-threatening or fatal reactions, can occur in patients receiving IMDELLTRA."
   }
  ]
 },
 "axicabtagene-ciloleucel": {
  "setid": "9b70606e-b99c-4272-a0f1-b5523cce0c59",
  "effective": "2026-08-06",
  "warnings": [
   {
    "topic": "cytokine",
    "quote": "Cytokine Release Syndrome (CRS), including fatal or life-threatening reactions, occurred in patients receiving YESCARTA."
   },
   {
    "topic": "nerve-brain",
    "quote": "Neurologic toxicities, including fatal or life-threatening reactions, occurred in patients receiving YESCARTA, including concurrently with CRS or after CRS resolution."
   }
  ]
 },
 "danazol": {
  "setid": "55ad6325-16f6-4f0c-a1dc-734847052d0b",
  "effective": "2026-12-09",
  "warnings": [
   {
    "topic": "pregnancy",
    "quote": "Use of danazol in pregnancy is contraindicated."
   },
   {
    "topic": "artery",
    "quote": "Thromboembolism, thrombotic and thrombophlebitic events including sagittal sinus thrombosis and life-threatening or fatal strokes have been reported."
   },
   {
    "topic": "liver",
    "quote": "Peliosis hepatis and hepatic adenoma may be silent until complicated by acute, potentially life-threatening intraabdominal hemorrhage."
   }
  ]
 },
 "ropeginterferon-alfa-2b": {
  "setid": "9583405d-53a0-49dc-88eb-5e6384ebabcb",
  "effective": "2026-08-25",
  "warnings": [
   {
    "topic": "artery",
    "quote": "Risk of Serious Disorders: Interferon alfa products may cause or aggravate fatal or life-threatening neuropsychiatric, autoimmune, ischemic, and infectious disorders."
   }
  ]
 },
 "melphalan-hepatic": {
  "setid": "4f83c8f7-4cc0-4219-88d5-7cfddce91198",
  "effective": "2026-06-09",
  "warnings": [
   {
    "topic": "perfusion",
    "quote": "Severe peri-procedural complications including hemorrhage, hepatocellular injury, and thromboembolic events may occur via hepatic intra-arterial administration of HEPZATO."
   },
   {
    "topic": "low-counts",
    "quote": "Myelosuppression with resulting severe infection, bleeding, or symptomatic anemia may occur with HEPZATO."
   }
  ]
 }
};
// The current label was read and carries no boxed warning of the kinds above.
export const NO_BOXED_WARNING = ["gemcitabine", "cyclophosphamide", "vincristine", "vinblastine", "fludarabine", "bendamustine", "pemetrexed", "temozolomide", "venetoclax", "ibrutinib", "acalabrutinib", "zanubrutinib", "pirtobrutinib", "polatuzumab-vedotin", "datopotamab-deruxtecan", "pembrolizumab", "nivolumab", "ipilimumab", "durvalumab", "atezolizumab", "cemiplimab", "dostarlimab", "osimertinib", "amivantamab", "lorlatinib", "alectinib", "brigatinib", "sotorasib", "selpercatinib", "capivasertib", "alpelisib", "inavolisib", "everolimus", "fulvestrant", "ribociclib", "abemaciclib", "palbociclib", "letrozole", "tamoxifen", "asciminib", "dasatinib", "bosutinib", "imatinib", "abiraterone", "enzalutamide", "apalutamide", "darolutamide", "bevacizumab", "ramucirumab", "encorafenib", "binimetinib", "trametinib", "dabrafenib", "lenvatinib", "cabozantinib", "axitinib", "sorafenib", "fruquintinib", "pemigatinib", "futibatinib", "vorasidenib", "olaparib", "niraparib", "talazoparib", "rucaparib", "bortezomib", "carfilzomib", "daratumumab", "isatuximab", "denosumab", "zoledronic-acid"];
