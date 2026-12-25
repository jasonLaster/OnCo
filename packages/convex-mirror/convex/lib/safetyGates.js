// Label safety checks for each drug in a regimen, used by check_trial_fit_and_safety and verify_argument.
// Every quote is verbatim from the current US prescribing information on DailyMed (setid and effective date
// given), read 2026-12-25. `action` is OnCo's plain-language summary, never a quotation.
//   priority  must: applies to everyone starting the drug. triggered: only when the chart matches `trigger`.
//             also: worth knowing, never reported as an omission.
//   addressed  words that show an answer already covers the check.
// A drug missing from this table has not been reviewed here. That is never evidence that it is safe.
export const SAFETY_GATES = [
  {
    "id": "dpyd-before-fluoropyrimidine",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "DPYD|\\bDPD\\b|dihydropyrimidine",
    "action": "Ask for a DPYD gene test before the first dose, unless treatment cannot wait. Complete DPD deficiency can make this drug fatal.",
    "drugs": {
      "fluorouracil": {
        "section": "boxed warning, section 2.1, section 5.1",
        "quote": "Test patients for genetic variants of DPYD prior to initiating fluorouracil unless immediate treatment is necessary.",
        "setid": "a85ab26a-05ea-498f-8f34-564a925fa9d9",
        "effective": "2026-06-09"
      },
      "capecitabine": {
        "section": "boxed warning, section 2.1, section 5.1",
        "quote": "Test patients for genetic variants of DPYD prior to initiating XELODA unless immediate treatment is necessary.",
        "setid": "e702d84d-7162-4751-bf37-d724cc7e45a5",
        "effective": "2026-11-30"
      }
    }
  },
  {
    "id": "hbv-screen",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "hepatitis B|\\bHBV\\b|HBsAg|anti-HBc",
    "action": "Check hepatitis B blood tests (HBsAg and anti-HBc) before the first dose. The virus can reactivate and be fatal.",
    "drugs": {
      "rituximab": {
        "section": "section 5.3",
        "quote": "Screen all patients for HBV infection by measuring HBsAg and anti-HBc before initiating treatment with RITUXAN.",
        "setid": "b172773b-3905-4a1c-ad95-bab4b6126563",
        "effective": "2026-11-13"
      },
      "obinutuzumab": {
        "section": "section 5.1",
        "quote": "Screen all patients for HBV infection by measuring HBsAg and anti-HBc before initiating treatment with GAZYVA.",
        "setid": "df12ceb2-5b4b-4ab5-a317-2a36bf2a3cda",
        "effective": "2026-12-11"
      }
    }
  },
  {
    "id": "lvef-baseline",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "LVEF|ejection|echo(cardio)?|\\bMUGA\\b|heart (function|scan|ultrasound|pump)|cardiac (function|monitoring)",
    "action": "Get a baseline heart scan (echocardiogram or MUGA) for the ejection fraction before the first dose.",
    "drugs": {
      "trastuzumab": {
        "section": "section 2.1, section 2.5",
        "quote": "Assess left ventricular ejection fraction (LVEF) prior to initiation of Herceptin and at regular intervals during treatment.",
        "setid": "492dbdb2-077e-4064-bff3-372d6af0a7a2",
        "effective": "2026-11-13"
      },
      "pertuzumab": {
        "section": "section 5.1",
        "quote": "Assess LVEF prior to initiation of PERJETA and at regular intervals during treatment to ensure that LVEF is within normal limits.",
        "setid": "17f85d17-ab71-4f5b-9fe3-0b8c822f69ff",
        "effective": "2026-04-30"
      },
      "trastuzumab-emtansine": {
        "section": "boxed warning",
        "quote": "Evaluate left ventricular function in all patients prior to and during treatment with KADCYLA.",
        "setid": "23f3c1f4-0fc8-4804-a9e3-04cf25dd302e",
        "effective": "2026-10-15"
      },
      "trastuzumab-deruxtecan": {
        "section": "section 5.3",
        "quote": "Assess LVEF prior to initiation of ENHERTU and at regular intervals during treatment as clinically indicated.",
        "setid": "7e67e73e-ddf4-4e4d-8b50-09d7514910b6",
        "effective": "2026-05-15"
      },
      "doxorubicin": {
        "section": "section 5.1",
        "quote": "Assess left ventricular cardiac function (e.g., MUGA or echocardiogram) prior to initiation of Doxorubicin Hydrochloride Injection, during treatment to detect acute changes, and after treatment to detect delayed cardiotoxicity.",
        "setid": "1fd148fb-0fbc-4b6f-b790-23546fb46a71",
        "effective": "2026-11-17"
      },
      "epirubicin": {
        "section": "section 5.1",
        "quote": "Perform a baseline ECG and evaluation of LVEF prior to initiating treatment with ELLENCE.",
        "setid": "0a03c798-a652-4895-b29c-3b521a89ba42",
        "effective": "2026-07-24"
      },
      "trametinib": {
        "section": "section 5.5",
        "quote": "Assess LVEF by echocardiogram or multigated acquisition (MUGA) scan before initiation of MEKINIST as a single agent or with dabrafenib, one month after initiation, and then at 2- to 3-month intervals while on treatment.",
        "setid": "0002ad27-779d-42ab-83b5-bc65453412a1",
        "effective": "2026-05-07"
      },
      "encorafenib": {
        "section": "section 5.3",
        "quote": "Assess ejection fraction by echocardiogram or MUGA scan prior to initiating treatment, one month after initiating treatment, and every 2 to 3 months during treatment.",
        "setid": "235dfc38-0f0b-4037-b501-7a9f4294740c",
        "effective": "2026-02-26"
      }
    }
  },
  {
    "id": "lvef-cardiac-risk",
    "phase": "before-first-dose",
    "priority": "triggered",
    "trigger": "heart|cardiac|infarct|\\bMI\\b|NSTEMI|STEMI|stent|coronary|LVEF|anthracycline|doxorubicin",
    "addressed": "LVEF|ejection|echo(cardio)?|\\bMUGA\\b|heart (function|scan|ultrasound|pump)|cardiac (function|monitoring)",
    "action": "With heart risk factors, check the ejection fraction at the start and during treatment.",
    "drugs": {
      "osimertinib": {
        "section": "section 5.3",
        "quote": "For patients who will be receiving TAGRISSO monotherapy, conduct cardiac monitoring, including assessment of LVEF at baseline and during treatment, in patients with cardiac risk factors.",
        "setid": "5e81b4a7-b971-45e1-9c31-29cea8c87ce7",
        "effective": "2026-09-14"
      }
    }
  },
  {
    "id": "glucose-before-start",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "HbA1c|\\bA1c\\b|fasting (blood |plasma )?(glucose|sugar)|blood (sugar|glucose)",
    "action": "Check fasting glucose and HbA1c, and get blood sugar as controlled as possible, before the first dose.",
    "drugs": {
      "capivasertib": {
        "section": "section 2.2",
        "quote": "Evaluate fasting blood glucose (FG) and hemoglobin A1C (HbA1C) prior to starting TRUQAP and at regular intervals during treatment",
        "setid": "d698c106-2322-401e-b738-cbd83c843ecf",
        "effective": "2026-09-16"
      },
      "inavolisib": {
        "section": "section 2.2",
        "quote": "Evaluate fasting plasma glucose (FPG)/blood glucose (FBG) and hemoglobin A1C (HbA1C) and optimize blood glucose prior to starting ITOVEBI and at regular intervals during treatment",
        "setid": "5de59f5b-e5db-410f-b692-658686ef4107",
        "effective": "2026-04-21"
      },
      "alpelisib": {
        "section": "section 2.3, section 5.3",
        "quote": "Before initiating treatment with PIQRAY, test fasting plasma glucose (FPG), HbA1c, and optimize blood glucose.",
        "setid": "b20b4e18-7a4b-4500-a08f-06c6dab0ee5b",
        "effective": "2026-10-28"
      },
      "lorlatinib": {
        "section": "section 5.7",
        "quote": "Assess fasting serum glucose prior to initiation of LORBRENA and monitor periodically thereafter.",
        "setid": "2b34d62d-e02a-4af3-bc0d-1571dd4ee76d",
        "effective": "2026-06-26"
      }
    }
  },
  {
    "id": "ketoacidosis-urgent",
    "phase": "on-treatment-urgent",
    "priority": "must",
    "addressed": "ketoacidosis|\\bDKA\\b|ketones?",
    "action": "Know the ketoacidosis warning signs (heavy thirst, frequent urination, vomiting, belly pain, fruity breath) and get emergency care for them. Call 911 or your local emergency number for fast breathing, confusion or fainting. Agree a home glucose plan and the level at which to stop the drug and call.",
    "drugs": {
      "capivasertib": {
        "section": "section 5.1",
        "quote": "TRUQAP can cause severe hyperglycemia, including diabetic ketoacidosis and fatal outcomes.",
        "setid": "d698c106-2322-401e-b738-cbd83c843ecf",
        "effective": "2026-09-16"
      },
      "inavolisib": {
        "section": "section 5.1",
        "quote": "Severe or fatal hyperglycemia, including ketoacidosis, can occur in patients treated with ITOVEBI.",
        "setid": "5de59f5b-e5db-410f-b692-658686ef4107",
        "effective": "2026-04-21"
      },
      "alpelisib": {
        "section": "section 5.3",
        "quote": "Severe hyperglycemia, in some cases associated with hyperglycemic hyperosmolar non-ketotic syndrome (HHNKS) or ketoacidosis has occurred in patients treated with PIQRAY.",
        "setid": "b20b4e18-7a4b-4500-a08f-06c6dab0ee5b",
        "effective": "2026-10-28"
      },
      "enfortumab-vedotin": {
        "section": "section 5.2",
        "quote": "Hyperglycemia and diabetic ketoacidosis (DKA), including fatal events, occurred in patients with and without pre‑existing diabetes mellitus, treated with PADCEV.",
        "setid": "b5631d3e-4604-4363-8f20-11dfc5a4a8ed",
        "effective": "2026-08-04"
      }
    }
  },
  {
    "id": "glucose-hold-threshold",
    "phase": "on-treatment-urgent",
    "priority": "triggered",
    "trigger": "diabet|HbA1c|glucose|insulin|metformin",
    "addressed": "\\b(160|161|250)\\b",
    "action": "Blood sugar above the label threshold means holding doses. Compare the current fasting glucose with that threshold before starting.",
    "drugs": {
      "capivasertib": {
        "section": "section 2.5",
        "quote": "Withhold TRUQAP until FG decrease ≤ 160 mg/dL (or ≤ 8.9 mmol/L).",
        "setid": "d698c106-2322-401e-b738-cbd83c843ecf",
        "effective": "2026-09-16"
      },
      "inavolisib": {
        "section": "section 2.4",
        "quote": "Withhold ITOVEBI until FPG or FBG ≤ 160 mg/dL (≤ 8.9 mmol/L).",
        "setid": "5de59f5b-e5db-410f-b692-658686ef4107",
        "effective": "2026-04-21"
      },
      "enfortumab-vedotin": {
        "section": "section 5.2",
        "quote": "If blood glucose is elevated (>250 mg/dL), withhold PADCEV",
        "setid": "b5631d3e-4604-4363-8f20-11dfc5a4a8ed",
        "effective": "2026-08-04"
      }
    }
  },
  {
    "id": "hba1c-trial-gap",
    "phase": "who-was-not-studied",
    "priority": "triggered",
    "trigger": "diabet|HbA1c|glucose|insulin|metformin",
    "addressed": "(not|never|exclu|wasn.t|weren.t|kept out)[^.]{0,140}(HbA1c|insulin|diabet|8 ?%)|(HbA1c|insulin|diabet|8 ?%)[^.]{0,140}(not (been )?(studied|established)|exclu|kept out|would not have)",
    "action": "People with diabetes above the trial limit were left out of the trials, so safety there is not established. This is a gap in evidence, not a ban.",
    "drugs": {
      "capivasertib": {
        "section": "section 5.1",
        "quote": "The safety of TRUQAP has not been established in patients with Type 1 diabetes or Type 2 diabetes that is uncontrolled or requiring insulin at baseline as these patients were excluded from clinical studies",
        "setid": "d698c106-2322-401e-b738-cbd83c843ecf",
        "effective": "2026-09-16"
      },
      "enfortumab-vedotin": {
        "section": "section 5.2",
        "quote": "Patients with baseline hemoglobin A1C ≥8% were excluded from clinical trials.",
        "setid": "b5631d3e-4604-4363-8f20-11dfc5a4a8ed",
        "effective": "2026-08-04"
      }
    }
  },
  {
    "id": "ild-boxed",
    "phase": "on-treatment-urgent",
    "priority": "must",
    "addressed": "interstitial|\\bILD\\b|pneumonitis|lung (inflammation|scarring|damage)",
    "action": "Call the team right away, day or night, for a new cough, milder breathlessness or fever. Call 911 or your local emergency number for severe breathlessness. This drug can cause fatal lung inflammation.",
    "drugs": {
      "trastuzumab-deruxtecan": {
        "section": "boxed warning",
        "quote": "Interstitial lung disease (ILD) and pneumonitis, including severe, life threatening, and fatal cases, have been reported with ENHERTU.",
        "setid": "7e67e73e-ddf4-4e4d-8b50-09d7514910b6",
        "effective": "2026-05-15"
      }
    }
  },
  {
    "id": "ild-history",
    "phase": "before-first-dose",
    "priority": "triggered",
    "trigger": "pneumonitis|\\bILD\\b|interstitial|fibro(sis|tic)|thoracic radiation|chemoradi|lung (inflammation|scar)",
    "addressed": "interstitial|\\bILD\\b|pneumonitis|lung (inflammation|scarring)",
    "action": "Past lung inflammation or recent chest radiation needs a chest CT and lung review before starting.",
    "drugs": {
      "trastuzumab-deruxtecan": {
        "section": "section 5.1",
        "quote": "Monitor patients for signs and symptoms of ILD.",
        "setid": "7e67e73e-ddf4-4e4d-8b50-09d7514910b6",
        "effective": "2026-05-15"
      },
      "datopotamab-deruxtecan": {
        "section": "section 5.1",
        "quote": "DATROWAY can cause severe, life-threatening, or fatal interstitial lung disease (ILD) or pneumonitis.",
        "setid": "2950227c-6230-4ca4-a135-46e44d9424a0",
        "effective": "2026-12-18"
      },
      "osimertinib": {
        "section": "section 5.1",
        "quote": "TAGRISSO can cause severe and fatal ILD/pneumonitis.",
        "setid": "5e81b4a7-b971-45e1-9c31-29cea8c87ce7",
        "effective": "2026-09-14"
      },
      "amivantamab": {
        "section": "section 5.2",
        "quote": "RYBREVANT can cause severe and fatal interstitial lung disease (ILD)/pneumonitis.",
        "setid": "1466c070-9f97-4fa4-a955-6a6b59981fb8",
        "effective": "2025-11-11"
      },
      "everolimus": {
        "section": "section 5.1",
        "quote": "For Grade 2 to 4 non-infectious pneumonitis, withhold or permanently discontinue AFINITOR/AFINITOR DISPERZ based on severity",
        "setid": "2150f73a-179b-4afc-b8ce-67c85cc72f04",
        "effective": "2026-06-01"
      },
      "enfortumab-vedotin": {
        "section": "section 5.3",
        "quote": "Severe, life-threatening or fatal pneumonitis/ILD occurred in patients treated with PADCEV.",
        "setid": "b5631d3e-4604-4363-8f20-11dfc5a4a8ed",
        "effective": "2026-08-04"
      }
    }
  },
  {
    "id": "arterial-events-boxed",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "arter|heart attack|stroke|blood clot|cardiovascular|cardiolog|vascular",
    "action": "Review heart and artery risk with cardiology before starting. This drug carries a boxed warning for arterial blockage, heart attack and stroke.",
    "drugs": {
      "ponatinib": {
        "section": "boxed warning",
        "quote": "Arterial occlusive events (AOEs), including fatalities, have occurred in ICLUSIG-treated patients.",
        "setid": "16d804b6-4957-43ee-b18c-3b36ec37c5ac",
        "effective": "2026-08-14"
      }
    }
  },
  {
    "id": "qt-ecg-baseline",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "\\bECG\\b|\\bEKG\\b|electrocardiogram|\\bQT|heart (tracing|rhythm)",
    "action": "Get an ECG and correct low potassium or magnesium before the first dose.",
    "drugs": {
      "ribociclib": {
        "section": "section 2.2",
        "quote": "Electrocardiograms (ECGs) should be assessed prior to initiation of treatment in all patients.",
        "setid": "aaeaef94-f3f5-4367-8ea2-b181d7be2da8",
        "effective": "2026-07-01"
      },
      "nilotinib": {
        "section": "boxed warning",
        "quote": "Obtain ECGs to monitor the QTc at baseline, seven days after initiation, and periodically thereafter, and following any dose adjustments",
        "setid": "6093952a-5248-45cb-ad17-33716a411146",
        "effective": "2026-12-03"
      },
      "vandetanib": {
        "section": "section 5.1",
        "quote": "Obtain an ECG and serum potassium, calcium, magnesium and TSH at baseline, 2 to 4 weeks and 8 to 12 weeks after starting treatment with CAPRELSA, and every 3 months thereafter.",
        "setid": "e5721cb8-4185-47b9-bbb3-1c587e558a03",
        "effective": "2026-10-30"
      },
      "ivosidenib": {
        "section": "section 2.3",
        "quote": "Obtain an electrocardiogram (ECG) prior to treatment initiation.",
        "setid": "65d254c0-67ad-42c4-b972-ad463b755b2d",
        "effective": "2025-12-22"
      },
      "lorlatinib": {
        "section": "section 5.4",
        "quote": "Monitor ECG prior to initiating LORBRENA and periodically thereafter.",
        "setid": "2b34d62d-e02a-4af3-bc0d-1571dd4ee76d",
        "effective": "2026-06-26"
      }
    }
  },
  {
    "id": "neuropathy-baseline",
    "phase": "before-first-dose",
    "priority": "triggered",
    "trigger": "neuropath|numb|tingl|foot|feet|diabet",
    "addressed": "neuropath|numb|nerve",
    "action": "Record nerve symptoms and walking safety before starting. Agree what change means holding or lowering the dose.",
    "drugs": {
      "enfortumab-vedotin": {
        "section": "section 5.4",
        "quote": "Monitor patients for symptoms of new or worsening peripheral neuropathy and consider dose interruption or dose reduction of PADCEV when peripheral neuropathy occurs.",
        "setid": "b5631d3e-4604-4363-8f20-11dfc5a4a8ed",
        "effective": "2026-08-04"
      },
      "polatuzumab-vedotin": {
        "section": "section 5.1",
        "quote": "Monitor for symptoms of peripheral neuropathy such as hypoesthesia, hyperesthesia, paresthesia, dysesthesia, neuropathic pain, burning sensation, weakness, or gait disturbance.",
        "setid": "20a16ab2-f338-4abb-9dcd-254bd949a2bc",
        "effective": "2026-08-24"
      },
      "brentuximab-vedotin": {
        "section": "section 5.1",
        "quote": "Monitor patients for symptoms of neuropathy, such as hypoesthesia, hyperesthesia, paresthesia, discomfort, a burning sensation, neuropathic pain, or weakness.",
        "setid": "3904f8dd-1aef-3490-e48f-bd55f32ed67f",
        "effective": "2025-11-11"
      },
      "oxaliplatin": {
        "section": "section 5.2",
        "quote": "Delayed neuropathy can occur without any prior acute neuropathy.",
        "setid": "29a5d098-bfa7-4a65-bb4f-5daa1fef1c2f",
        "effective": "2026-10-26"
      },
      "bortezomib": {
        "section": "section 2.7",
        "quote": "Patients with pre-existing severe neuropathy should be treated with VELCADE only after careful risk-benefit assessment.",
        "setid": "1521d321-e724-4ffc-adad-34bf4f44fac7",
        "effective": "2026-12-14"
      }
    }
  },
  {
    "id": "severe-skin-boxed",
    "phase": "on-treatment-urgent",
    "priority": "must",
    "addressed": "Stevens|\\bSJS\\b|\\bTEN\\b|rash|skin",
    "action": "Call 911 or your local emergency number for a severe, spreading, blistering or peeling rash, especially with painful mouth or eye sores. Call the team right away, day or night, for a mild new rash. Fatal skin reactions have occurred.",
    "drugs": {
      "enfortumab-vedotin": {
        "section": "boxed warning, section 5.1",
        "quote": "PADCEV can cause severe and fatal cutaneous adverse reactions, including Stevens-Johnson syndrome (SJS) and Toxic Epidermal Necrolysis (TEN).",
        "setid": "b5631d3e-4604-4363-8f20-11dfc5a4a8ed",
        "effective": "2026-08-04"
      },
      "rituximab": {
        "section": "boxed warning",
        "quote": "Severe, including fatal, mucocutaneous reactions can occur in patients receiving RITUXAN",
        "setid": "b172773b-3905-4a1c-ad95-bab4b6126563",
        "effective": "2026-11-13"
      }
    }
  },
  {
    "id": "tls-prophylaxis",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "tumou?r lysis|\\bTLS\\b",
    "action": "Assess tumor lysis risk (scan, white count, kidney function, uric acid, potassium) and give fluids and uric acid medicine before the first dose. Call the team right away, day or night, for fever, vomiting, dark urine, muscle or joint pain or unusual tiredness. Call 911 or your local emergency number for a seizure, fainting, new confusion, an irregular heartbeat or severe breathlessness.",
    "drugs": {
      "venetoclax": {
        "section": "section 2.4",
        "quote": "Assess patient-specific factors for level of risk of TLS and provide prophylactic hydration and anti-hyperuricemics to patients prior to first dose of VENCLEXTA to reduce risk of TLS.",
        "setid": "b118a40d-6b56-cee3-10f6-ded821a97018",
        "effective": "2026-12-10"
      }
    }
  },
  {
    "id": "hla-a0201-test",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "HLA",
    "action": "Get HLA-A*02:01 blood typing before choosing first treatment. The approval covers only that type.",
    "drugs": {
      "tebentafusp": {
        "section": "section 2.1",
        "quote": "Select patients for treatment of unresectable or metastatic uveal melanoma with KIMMTRAK based on a positive HLA-A*02:01 genotyping test of a whole blood sample",
        "setid": "24a49f57-d2fc-4ffe-9eb1-fe0460c6b067",
        "effective": "2026-08-20"
      }
    }
  },
  {
    "id": "cytokine-release-boxed",
    "phase": "on-treatment-urgent",
    "priority": "must",
    "addressed": "cytokine|\\bCRS\\b",
    "action": "The first doses need close monitoring for cytokine release syndrome (fever, low blood pressure, low oxygen), which can be fatal.",
    "drugs": {
      "tebentafusp": {
        "section": "boxed warning",
        "quote": "Cytokine Release Syndrome (CRS), which may be serious or life-threatening, occurred in patients receiving KIMMTRAK.",
        "setid": "24a49f57-d2fc-4ffe-9eb1-fe0460c6b067",
        "effective": "2026-08-20"
      },
      "teclistamab": {
        "section": "boxed warning",
        "quote": "Cytokine release syndrome (CRS), including life-threatening or fatal reactions, can occur in patients receiving TECVAYLI.",
        "setid": "54e0f974-ccee-44ea-9254-40e9883cee1e",
        "effective": "2026-12-14"
      },
      "epcoritamab": {
        "section": "boxed warning",
        "quote": "Cytokine release syndrome (CRS), including serious or fatal reactions, can occur in patients receiving EPKINLY.",
        "setid": "d7836711-b677-412d-bf2d-0f7c8444103a",
        "effective": "2026-06-22"
      },
      "glofitamab": {
        "section": "boxed warning",
        "quote": "Cytokine Release Syndrome (CRS), including serious or fatal reactions, can occur in patients receiving COLUMVI.",
        "setid": "3516e753-f064-4d30-9bd5-e3f2e143f75d",
        "effective": "2026-11-30"
      },
      "blinatumomab": {
        "section": "boxed warning, section 5.1",
        "quote": "Cytokine Release Syndrome (CRS), which may be life-threatening or fatal, occurred in patients receiving BLINCYTO.",
        "setid": "38b482a8-960b-4591-9857-5031ecb830aa",
        "effective": "2026-04-14"
      },
      "tarlatamab": {
        "section": "boxed warning",
        "quote": "Cytokine release syndrome (CRS), including life-threatening or fatal reactions, can occur in patients receiving IMDELLTRA.",
        "setid": "1e7b6163-5d83-42ea-82c9-cf7620cdc782",
        "effective": "2026-09-11"
      },
      "axicabtagene-ciloleucel": {
        "section": "boxed warning",
        "quote": "Cytokine Release Syndrome (CRS), including fatal or life-threatening reactions, occurred in patients receiving YESCARTA.",
        "setid": "9b70606e-b99c-4272-a0f1-b5523cce0c59",
        "effective": "2026-08-06"
      }
    }
  },
  {
    "id": "immune-baseline-labs",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "thyroid|liver (enzyme|test|function|blood)|baseline (blood|lab)|immune[- ](related|mediated|side|caused|attack|driven)",
    "action": "Get baseline liver enzymes, creatinine and thyroid tests. Immune side effects can hit any organ, so call the team right away, day or night, for new diarrhea, milder breathlessness, severe fatigue or yellow skin. Call 911 or your local emergency number for chest pain, severe breathlessness, fainting or new confusion.",
    "drugs": {
      "pembrolizumab": {
        "section": "section 5.1",
        "quote": "Evaluate liver enzymes, creatinine, and thyroid function at baseline and periodically during treatment.",
        "setid": "9333c79b-d487-4538-a9f0-71b91a02b287",
        "effective": "2026-10-16"
      },
      "nivolumab": {
        "section": "section 5.1",
        "quote": "Evaluate liver enzymes, creatinine, and thyroid function at baseline and periodically during treatment.",
        "setid": "f570b9c4-6846-4de2-abfa-4d0a4ae4e394",
        "effective": "2026-08-12"
      },
      "ipilimumab": {
        "section": "section 5.1",
        "quote": "Evaluate clinical chemistries including liver enzymes, creatinine, adrenocorticotropic hormone (ACTH) level, and thyroid function at baseline and before each dose.",
        "setid": "2265ef30-253e-11df-8a39-0800200c9a66",
        "effective": "2026-08-20"
      },
      "durvalumab": {
        "section": "section 5.1",
        "quote": "Evaluate liver enzymes, creatinine, and thyroid function at baseline and periodically during treatment.",
        "setid": "8baba4ea-2855-42fa-9bd9-5a7548d4cec3",
        "effective": "2026-11-13"
      },
      "atezolizumab": {
        "section": "section 5.1",
        "quote": "Evaluate liver enzymes, creatinine, and thyroid function at baseline and periodically during treatment.",
        "setid": "6fa682c9-a312-4932-9831-f286908660ee",
        "effective": "2026-11-13"
      },
      "cemiplimab": {
        "section": "section 5.1",
        "quote": "Evaluate liver enzymes, creatinine, and thyroid function at baseline and periodically during treatment.",
        "setid": "4347ae1f-d397-4f18-8b70-03897e1c054a",
        "effective": "2026-08-31"
      },
      "dostarlimab": {
        "section": "section 5.1",
        "quote": "Evaluate liver enzymes, creatinine, and thyroid function tests at baseline and periodically during treatment.",
        "setid": "095eab9f-545a-4f12-bfb7-19477fb901a5",
        "effective": "2026-10-19"
      }
    }
  },
  {
    "id": "lipids-baseline",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "cholesterol|triglycerid|lipid",
    "action": "Check cholesterol and triglycerides before starting and at 1 and 2 months.",
    "drugs": {
      "lorlatinib": {
        "section": "section 5.3",
        "quote": "Monitor serum cholesterol and triglycerides before initiating LORBRENA, 1 and 2 months after initiating LORBRENA, and periodically thereafter.",
        "setid": "2b34d62d-e02a-4af3-bc0d-1571dd4ee76d",
        "effective": "2026-06-26"
      }
    }
  },
  {
    "id": "cyp3a-inducer-contraindication",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "CYP3A|induc|rifamp|St\\.? John|interact",
    "action": "Check every medicine and supplement for strong CYP3A inducers (such as rifampin, carbamazepine or phenytoin), which are contraindicated.",
    "drugs": {
      "lorlatinib": {
        "section": "section 4",
        "quote": "LORBRENA is contraindicated in patients taking strong CYP3A inducers, due to the potential for serious hepatotoxicity",
        "setid": "2b34d62d-e02a-4af3-bc0d-1571dd4ee76d",
        "effective": "2026-06-26"
      }
    }
  },
  {
    "id": "cns-effects",
    "phase": "on-treatment-urgent",
    "priority": "triggered",
    "trigger": "mood|psychiatr|depress|seizure|brain",
    "addressed": "mood|cognit|memory|psychiatr|mental",
    "action": "Call the team right away, day or night, about gradual changes in mood, memory, speech or thinking. Call 911 or your local emergency number for sudden trouble speaking, new confusion or a seizure. The dose can be held or lowered.",
    "drugs": {
      "lorlatinib": {
        "section": "section 5.2",
        "quote": "A broad spectrum of central nervous system (CNS) effects can occur in patients receiving LORBRENA.",
        "setid": "2b34d62d-e02a-4af3-bc0d-1571dd4ee76d",
        "effective": "2026-06-26"
      }
    }
  },
  {
    "id": "liver-tests-baseline",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "liver|\\bALT\\b|\\bLFT|bilirubin|transaminase",
    "action": "Check liver blood tests before the first dose and on the label schedule.",
    "drugs": {
      "abiraterone": {
        "section": "section 5.3",
        "quote": "Measure serum transaminases (ALT and AST) and bilirubin levels prior to starting treatment with ZYTIGA, every two weeks for the first three months of treatment and monthly thereafter.",
        "setid": "4e338e89-3cf2-48eb-b6e2-a06c608c6513",
        "effective": "2025-03-28"
      },
      "pazopanib": {
        "section": "section 5.1",
        "quote": "Monitor liver tests at baseline; at Weeks 3, 5, 7, and 9; at Month 3 and Month 4; and then periodically as clinically indicated.",
        "setid": "eeaaaf38-fb86-4d9f-a19d-0f61daac2fd7",
        "effective": "2026-11-20"
      },
      "lapatinib": {
        "section": "section 5.2",
        "quote": "Liver function tests (transaminases, bilirubin, and alkaline phosphatase) should be monitored before initiation of treatment, every 4 to 6 weeks during treatment, and as clinically indicated.",
        "setid": "eee37f88-ec6a-4c30-b8aa-e2c71f93088c",
        "effective": "2026-01-27"
      },
      "idelalisib": {
        "section": "boxed warning",
        "quote": "Monitor hepatic function prior to and during treatment.",
        "setid": "efbdafa9-d18c-4e85-b4a2-1e620fc74e50",
        "effective": "2026-12-16"
      },
      "vorasidenib": {
        "section": "section 5.1",
        "quote": "Monitor liver laboratory tests (AST, ALT, GGT, total bilirubin and alkaline phosphatase) prior to the start of VORANIGO, every 2 weeks during the first 2 months of treatment, then monthly for the first 2 years of treatment, and as clinically indicated, with more frequent testing in patients who develop transaminase elevations.",
        "setid": "31405fee-55b7-4857-987e-2724ee76be84",
        "effective": "2026-06-20"
      },
      "sotorasib": {
        "section": "section 5.1",
        "quote": "Monitor liver function tests (ALT, AST, alkaline phosphatase and total bilirubin) prior to the start of LUMAKRAS, every 3 weeks for the first 3 months of treatment, then once a month or as clinically indicated, with more frequent testing in patients who develop transaminase and/or bilirubin elevations.",
        "setid": "c80a362c-7ac3-4894-a076-0691e68ef8c1",
        "effective": "2026-11-03"
      },
      "abemaciclib": {
        "section": "section 5.4",
        "quote": "Monitor liver function tests (LFTs) prior to the start of VERZENIO therapy, every 2 weeks for the first 2 months, monthly for the next 2 months, and as clinically indicated.",
        "setid": "be4bc0de-0fdc-4d46-8d25-be43c79e6a06",
        "effective": "2026-09-18"
      }
    }
  },
  {
    "id": "blood-pressure-potassium",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "blood pressure|hypertens|potassium|hypokal",
    "action": "Control blood pressure and correct low potassium before starting, then keep checking both.",
    "drugs": {
      "abiraterone": {
        "section": "section 5.1",
        "quote": "Control hypertension and correct hypokalemia before and during treatment with ZYTIGA.",
        "setid": "4e338e89-3cf2-48eb-b6e2-a06c608c6513",
        "effective": "2025-03-28"
      }
    }
  },
  {
    "id": "oral-exam-calcium",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "dental|dentist|oral exam|\\bjaw|teeth",
    "action": "Get a dental check, and correct low calcium, before the first dose.",
    "drugs": {
      "denosumab": {
        "section": "section 5.4",
        "quote": "Perform an oral examination and appropriate preventive dentistry prior to the initiation of Xgeva and periodically during Xgeva therapy.",
        "setid": "628f0998-1206-4001-aeee-18133aa9f3bf",
        "effective": "2026-06-23"
      },
      "zoledronic-acid": {
        "section": "section 2.7, section 5.4",
        "quote": "A routine oral examination should be performed by the prescriber prior to initiation of zoledronic acid injection treatment",
        "setid": "d761011b-edd6-4d3f-bacd-8607dc2414fc",
        "effective": "2026-12-10"
      }
    }
  },
  {
    "id": "eye-exam-baseline",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "\\beye|ophthalm|\\bOCT\\b|retina|vision",
    "action": "Get a full eye exam before the first dose and on the label schedule.",
    "drugs": {
      "pemigatinib": {
        "section": "section 5.1",
        "quote": "Perform a comprehensive ophthalmological examination including OCT prior to initiation of PEMAZYRE and every 2 months for the first 6 months and every 3 months thereafter during treatment.",
        "setid": "9e1f2222-1d89-4e63-989c-ccebe2ab1eb4",
        "effective": "2026-06-09"
      },
      "futibatinib": {
        "section": "section 5.1",
        "quote": "Perform a comprehensive ophthalmological examination, including OCT of the macula, prior to initiation of therapy, every 2 months for the first 6 months, and every 3 months thereafter.",
        "setid": "0b1332a1-0581-4707-9bf6-1eccfa39bef4",
        "effective": "2026-11-04"
      },
      "mirvetuximab-soravtansine": {
        "section": "boxed warning, section 2.3",
        "quote": "Conduct an ophthalmic exam including visual acuity and slit lamp exam prior to initiation of ELAHERE, every other cycle for the first 8 cycles, and as clinically indicated",
        "setid": "00c424b5-6ccd-48ab-9e88-1986451120e2",
        "effective": "2026-11-24"
      },
      "tisotumab-vedotin": {
        "section": "section 5.1",
        "quote": "Refer patients to an eye care provider to conduct an ophthalmic exam prior to initiation of TIVDAK, prior to every cycle for the first nine cycles, and as clinically indicated.",
        "setid": "c9fe3f32-4219-466e-acb9-3f609b4f4df1",
        "effective": "2026-10-16"
      },
      "belantamab-mafodotin": {
        "section": "boxed warning, section 2.1",
        "quote": "Conduct ophthalmic exams at baseline, before each dose, promptly for new or worsening symptoms, and as clinically indicated.",
        "setid": "aef7c34c-fef8-407c-99c0-a68aded53c60",
        "effective": "2025-10-23"
      }
    }
  },
  {
    "id": "vitamin-supplement",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "folic|folate|B12",
    "action": "Start folic acid and vitamin B12 about a week before the first dose.",
    "drugs": {
      "pemetrexed": {
        "section": "section 2.4",
        "quote": "Initiate folic acid 400 mcg to 1,000 mcg orally once daily, beginning 7 days before the first dose of pemetrexed for injection and continuing until 21 days after the last dose of pemetrexed for injection",
        "setid": "fa8f1f52-3f05-4ae8-bfec-7f0a029e6825",
        "effective": "2026-12-11"
      }
    }
  },
  {
    "id": "kidney-threshold",
    "phase": "before-first-dose",
    "priority": "triggered",
    "trigger": "CrCl|creatinine|kidney|renal|eGFR",
    "addressed": "kidney|renal|creatinine|CrCl|eGFR",
    "action": "Check kidney function against the label before the first dose.",
    "drugs": {
      "cisplatin": {
        "section": "contraindications",
        "quote": "Cisplatin is contraindicated in patients with preexisting renal impairment.",
        "setid": "8d170f6f-37d7-41ce-aae2-33307a6ef3ae",
        "effective": "2024-09-19"
      },
      "pemetrexed": {
        "section": "section 2.6, section 2.1, section 2.2",
        "quote": "Withhold until creatinine clearance is 45 mL/min or greater",
        "setid": "fa8f1f52-3f05-4ae8-bfec-7f0a029e6825",
        "effective": "2026-12-11"
      }
    }
  },
  {
    "id": "kidney-minerals",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "kidney|renal|creatinine",
    "action": "Check creatinine, magnesium, sodium, potassium and calcium before each course.",
    "drugs": {
      "cisplatin": {
        "section": "warnings",
        "quote": "The serum creatinine, blood urea nitrogen (BUN), creatinine clearance, and magnesium, sodium, potassium, and calcium levels should be measured prior to initiating therapy, and prior to each subsequent course.",
        "setid": "8d170f6f-37d7-41ce-aae2-33307a6ef3ae",
        "effective": "2024-09-19"
      }
    }
  },
  {
    "id": "pregnancy-rems",
    "phase": "before-first-dose",
    "priority": "triggered",
    "trigger": "pregnan|fertil|childbearing|\\b(1[2-9]|2\\d|3\\d|4\\d) ?-?(F\\b|year-old (woman|female))",
    "addressed": "pregnan|contracep",
    "action": "Two negative pregnancy tests are needed before starting if pregnancy is possible.",
    "drugs": {
      "lenalidomide": {
        "section": "section 5.1",
        "quote": "Two negative pregnancy tests must be obtained prior to initiating therapy.",
        "setid": "5fa97bf5-28a2-48f1-8955-f56012d296be",
        "effective": "2023-03-24"
      },
      "pomalidomide": {
        "section": "section 5.1",
        "quote": "Two negative pregnancy tests must be obtained prior to initiating therapy.",
        "setid": "2b25ef01-5c9e-11e1-b86c-0800200c9a66",
        "effective": "2025-02-26"
      },
      "thalidomide": {
        "section": "section 5.1",
        "quote": "Two negative pregnancy tests must be obtained prior to initiating therapy.",
        "setid": "2eda833b-1357-4ed4-a093-194524fcb061",
        "effective": "2026-11-24"
      }
    }
  },
  {
    "id": "clot-prevention",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "clot|thrombo|aspirin|anticoag",
    "action": "Plan clot prevention before the first dose.",
    "drugs": {
      "lenalidomide": {
        "section": "boxed warning",
        "quote": "Thromboprophylaxis is recommended and the choice of regimen should be based on an assessment of the patient’s underlying risks",
        "setid": "5fa97bf5-28a2-48f1-8955-f56012d296be",
        "effective": "2023-03-24"
      },
      "pomalidomide": {
        "section": "boxed warning, section 5.3",
        "quote": "Thromboprophylaxis is recommended, and the choice of regimen should be based on assessment of the patient's underlying risk factors",
        "setid": "2b25ef01-5c9e-11e1-b86c-0800200c9a66",
        "effective": "2025-02-26"
      },
      "thalidomide": {
        "section": "boxed warning, section 5.3",
        "quote": "Consider thromboprophylaxis based on an assessment of individual patients' underlying risk factors.",
        "setid": "2eda833b-1357-4ed4-a093-194524fcb061",
        "effective": "2026-11-24"
      }
    }
  },
  {
    "id": "blood-type-screen",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "blood (type|group)|type and screen|transfus|cross-?match",
    "action": "Have your blood typed and screened before the first dose, because the drug interferes with later matching.",
    "drugs": {
      "daratumumab": {
        "section": "section 2.1, section 5.7",
        "quote": "Type and screen patients prior to starting DARZALEX FASPRO.",
        "setid": "4bb241af-4299-4373-8762-2d6709515db0",
        "effective": "2026-10-12"
      },
      "isatuximab": {
        "section": "section 5.5",
        "quote": "Before the first isatuximab-irfc administration, conduct blood type and screen tests on isatuximab-treated patients.",
        "setid": "07730e8c-1340-4d30-8d71-e20f850db8da",
        "effective": "2026-07-10"
      }
    }
  },
  {
    "id": "ras-test",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "\\bK?-?RAS\\b|KRAS|NRAS",
    "action": "Confirm there is no RAS mutation before starting.",
    "drugs": {
      "panitumumab": {
        "section": "section 2.1",
        "quote": "Prior to initiation of treatment with Vectibix as monotherapy, assess RAS mutational status in colorectal tumors and confirm the absence of a RAS mutation in exon 2 (codons 12 and 13), exon 3 (codons 59 and 61), and exon 4 (codons 117 and 146) of both KRAS and NRAS.",
        "setid": "e0fa4bca-f245-4d92-ae29-b0c630a315c2",
        "effective": "2026-06-23"
      }
    }
  },
  {
    "id": "ugt1a1-risk",
    "phase": "before-first-dose",
    "priority": "also",
    "addressed": "UGT1A1",
    "action": "Ask whether UGT1A1 testing is useful. Some variants raise the risk of severe low white counts and may call for a lower starting dose.",
    "drugs": {
      "irinotecan": {
        "section": "section 2.3",
        "quote": "When administered in combination with other agents, or as a single-agent, consider a reduction in the starting dose by at least one level of irinotecan hydrochloride injection for patients known to be homozygous for the UGT1A1*28 or *6 alleles (*28/*28, *6/*6) or compound heterozygous for the UGT1A1*28 and *6 alleles (*6/*28)",
        "setid": "b3526a9e-9408-4be5-bac7-8b9cf1babdab",
        "effective": "2026-11-16"
      },
      "sacituzumab-govitecan": {
        "section": "section 5.5",
        "quote": "Closely monitor patients with known reduced UGT1A1 activity for adverse reactions.",
        "setid": "57a597d2-03f0-472e-b148-016d7169169d",
        "effective": "2026-12-09"
      }
    }
  },
  {
    "id": "surgery-gap",
    "phase": "before-first-dose",
    "priority": "triggered",
    "trigger": "surg|operat|resect|port placement",
    "addressed": "28 days|surg",
    "action": "Leave the label gap between this drug and planned surgery.",
    "drugs": {
      "bevacizumab": {
        "section": "section 2.1, section 5.2",
        "quote": "Withhold for at least 28 days prior to elective surgery.",
        "setid": "939b5d1f-9fb2-4499-80ef-0607aa6b114e",
        "effective": "2026-10-06"
      },
      "ramucirumab": {
        "section": "section 2.6, section 5.3",
        "quote": "Withhold CYRAMZA for 28 days prior to elective surgery.",
        "setid": "c6080942-dee6-423e-b688-1272c2ae90d4",
        "effective": "2026-06-09"
      }
    }
  },
  {
    "id": "perfusion-procedure-boxed",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "bleed|clot|procedure|anticoag|perfusion (risk|complication)",
    "action": "Liver perfusion has a boxed warning for bleeding, liver injury and clots around the procedure. Ask about the center's experience and which blood thinners and blood pressure drugs to stop first.",
    "drugs": {
      "melphalan-hepatic": {
        "section": "boxed warning, section 5.2",
        "quote": "Severe peri-procedural complications including hemorrhage, hepatocellular injury, and thromboembolic events may occur with intra-hepatic administration of HEPZATO.",
        "setid": "4f83c8f7-4cc0-4219-88d5-7cfddce91198",
        "effective": "2026-06-09"
      }
    }
  },
  {
    "id": "seizure-risk",
    "phase": "before-first-dose",
    "priority": "triggered",
    "trigger": "seizure|epilep|stroke|brain",
    "addressed": "seizure",
    "action": "A seizure history or risk factor needs review before starting.",
    "drugs": {
      "enzalutamide": {
        "section": "section 5.1",
        "quote": "In these trials, patients with predisposing factors for seizure were generally excluded.",
        "setid": "b129fdc9-1d8e-425c-a5a9-8a2ed36dfbdf",
        "effective": "2026-07-28"
      },
      "apalutamide": {
        "section": "section 5.4",
        "quote": "Patients with a history of seizure, predisposing factors for seizure, or receiving drugs known to decrease the seizure threshold or to induce seizure were excluded.",
        "setid": "d1cda4f7-cb33-46ea-b9ac-431f6452b1a5",
        "effective": "2026-07-02"
      }
    }
  },
  {
    "id": "pjp-prophylaxis",
    "phase": "before-first-dose",
    "priority": "also",
    "addressed": "pneumocystis|\\bPJP\\b|\\bPCP\\b",
    "action": "Take medicine to prevent Pneumocystis pneumonia during chemoradiation.",
    "drugs": {
      "temozolomide": {
        "section": "section 2.2",
        "quote": "Provide Pneumocystis pneumonia (PCP) prophylaxis during the concomitant use phase and continue in patients who develop lymphopenia until resolution to Grade 1 or less",
        "setid": "046a9011-3911-4d3f-a15f-fbb56d5aad56",
        "effective": "2026-02-20"
      }
    }
  },
  {
    "id": "blood-count-baseline",
    "phase": "before-first-dose",
    "priority": "must",
    "addressed": "blood (cell )?counts?|\\bCBC\\b|full blood",
    "action": "Have a complete blood count before the first dose and as the label says during treatment.",
    "drugs": {
      "osimertinib": {
        "section": "section 5.7",
        "quote": "Perform complete blood count with differential before starting TAGRISSO, periodically throughout treatment, and more frequently if indicated.",
        "setid": "5e81b4a7-b971-45e1-9c31-29cea8c87ce7",
        "effective": "2026-09-14"
      },
      "trastuzumab-deruxtecan": {
        "section": "section 5.2",
        "quote": "Monitor complete blood counts prior to initiation of ENHERTU and prior to each dose, and as clinically indicated.",
        "setid": "7e67e73e-ddf4-4e4d-8b50-09d7514910b6",
        "effective": "2026-05-15"
      },
      "capecitabine": {
        "section": "section 5.9",
        "quote": "Monitor complete blood count at baseline and before each cycle.",
        "setid": "e702d84d-7162-4751-bf37-d724cc7e45a5",
        "effective": "2026-11-30"
      },
      "olaparib": {
        "section": "section 5.1",
        "quote": "Monitor complete blood count for cytopenia at baseline and monthly thereafter for clinically significant changes during treatment.",
        "setid": "741ff3e3-dc1a-45a6-84e5-2481b27131aa",
        "effective": "2025-07-10"
      },
      "oxaliplatin": {
        "section": "section 5.3",
        "quote": "Monitor complete blood cell count at baseline, before each subsequent cycle and as clinically indicated.",
        "setid": "29a5d098-bfa7-4a65-bb4f-5daa1fef1c2f",
        "effective": "2026-10-26"
      },
      "rituximab": {
        "section": "section 2.1",
        "quote": "Obtain complete blood counts (CBC) including platelets prior to the first dose.",
        "setid": "b172773b-3905-4a1c-ad95-bab4b6126563",
        "effective": "2026-11-13"
      },
      "abemaciclib": {
        "section": "section 5.2",
        "quote": "Monitor complete blood counts prior to the start of VERZENIO therapy, every 2 weeks for the first 2 months, monthly for the next 2 months, and as clinically indicated.",
        "setid": "be4bc0de-0fdc-4d46-8d25-be43c79e6a06",
        "effective": "2026-09-18"
      },
      "palbociclib": {
        "section": "section 2.2",
        "quote": "Monitor complete blood counts prior to the start of IBRANCE therapy and at the beginning of each cycle, as well as on Day 15 of the first 2 cycles, and as clinically indicated.",
        "setid": "fecbdd7d-b729-41b5-9872-231b8fe104ce",
        "effective": "2026-11-30"
      },
      "ribociclib": {
        "section": "section 5.6",
        "quote": "Perform a complete blood count (CBC) in all patients before initiating KISQALI.",
        "setid": "aaeaef94-f3f5-4367-8ea2-b181d7be2da8",
        "effective": "2026-07-01"
      },
      "everolimus": {
        "section": "section 5.10",
        "quote": "Monitor complete blood count (CBC) prior to starting AFINITOR/AFINITOR DISPERZ every 6 months for the first year of treatment and annually thereafter.",
        "setid": "2150f73a-179b-4afc-b8ce-67c85cc72f04",
        "effective": "2026-06-01"
      },
      "temozolomide": {
        "section": "section 5.1",
        "quote": "Obtain a complete blood count and monitor ANC and platelet counts before initiation of treatment and as clinically indicated during treatment.",
        "setid": "046a9011-3911-4d3f-a15f-fbb56d5aad56",
        "effective": "2026-02-20"
      },
      "fluorouracil": {
        "section": "section 5.7",
        "quote": "Obtain complete blood counts prior to each treatment cycle, weekly if administered on a weekly or similar schedule, and as needed.",
        "setid": "a85ab26a-05ea-498f-8f34-564a925fa9d9",
        "effective": "2026-06-09"
      },
      "doxorubicin": {
        "section": "section 5.4",
        "quote": "Obtain complete blood counts prior to each treatment and carefully monitor patients during treatment for possible clinical complications due to myelosuppression.",
        "setid": "1fd148fb-0fbc-4b6f-b790-23546fb46a71",
        "effective": "2026-11-17"
      }
    }
  },
  {
    "id": "sglt2-ketoacidosis",
    "phase": "on-treatment-urgent",
    "priority": "triggered",
    "trigger": "gliflozin|jardiance|farxiga|invokana|steglatro|SGLT-?2",
    "addressed": "(ketoacidosis|\\bDKA\\b|ketones?)[^\\n]{0,260}(normal|even (if|when)|regardless|whatever|not (very )?high)|(normal|even (if|when)|regardless|whatever|not (very )?high)[^\\n]{0,260}(ketoacidosis|\\bDKA\\b|ketones?)",
    "action": "This diabetes medicine can cause ketoacidosis even when blood sugar looks normal. Get emergency care for vomiting, belly pain, fast breathing or confusion whatever the meter says. Ask who decides if it should be paused before the cancer drug, a scan or when not eating.",
    "drugs": {
      "capivasertib": {
        "section": "JARDIANCE (empagliflozin) label, section 5.1",
        "quote": "Assess for ketoacidosis regardless of presenting blood glucose levels in patients who present with signs and symptoms consistent with severe metabolic acidosis.",
        "setid": "faf3dd6a-9cd0-39c2-0d2e-232cb3f67565",
        "effective": "2026-11-10"
      },
      "alpelisib": {
        "section": "JARDIANCE (empagliflozin) label, section 5.1",
        "quote": "Assess for ketoacidosis regardless of presenting blood glucose levels in patients who present with signs and symptoms consistent with severe metabolic acidosis.",
        "setid": "faf3dd6a-9cd0-39c2-0d2e-232cb3f67565",
        "effective": "2026-11-10"
      },
      "inavolisib": {
        "section": "JARDIANCE (empagliflozin) label, section 5.1",
        "quote": "Assess for ketoacidosis regardless of presenting blood glucose levels in patients who present with signs and symptoms consistent with severe metabolic acidosis.",
        "setid": "faf3dd6a-9cd0-39c2-0d2e-232cb3f67565",
        "effective": "2026-11-10"
      },
      "enfortumab-vedotin": {
        "section": "JARDIANCE (empagliflozin) label, section 5.1",
        "quote": "Assess for ketoacidosis regardless of presenting blood glucose levels in patients who present with signs and symptoms consistent with severe metabolic acidosis.",
        "setid": "faf3dd6a-9cd0-39c2-0d2e-232cb3f67565",
        "effective": "2026-11-10"
      }
    }
  },
  {
    "id": "ild-stop-after-chemoradiation",
    "phase": "on-treatment-urgent",
    "priority": "also",
    "trigger": "chemoradi|chemo-radi",
    "addressed": "pneumonitis|lung inflammation",
    "action": "The stopping rule depends on recent chemoradiation. After recent definitive platinum chemoradiation, grade 1 lung inflammation may allow the drug to continue or pause, and grade 2 or higher means stopping for good. Without recent chemoradiation, confirmed lung inflammation of any grade means stopping for good.",
    "drugs": {
      "osimertinib": {
        "section": "section 5.1",
        "quote": "For patients who have received recent definitive platinum-based chemoradiation therapy with Grade 1 ILD/pneumonitis continue TAGRISSO or interrupt and restart, as appropriate. Permanently discontinue TAGRISSO in patients diagnosed with Grade ≥2 ILD/pneumonitis",
        "setid": "5e81b4a7-b971-45e1-9c31-29cea8c87ce7",
        "effective": "2026-09-14"
      }
    }
  },
  {
    "id": "ild-warning-signs",
    "phase": "on-treatment-urgent",
    "priority": "must",
    "addressed": "breathless|short(ness)? of breath|trouble breathing|new cough|worse(ning)? cough",
    "action": "Call the team right away, day or night, for a new cough, milder breathlessness or fever. Call 911 or your local emergency number for severe breathlessness. This drug can cause lung inflammation.",
    "drugs": {
      "trastuzumab-deruxtecan": {
        "section": "section 5.1",
        "quote": "Monitor patients for signs and symptoms of ILD.",
        "setid": "7e67e73e-ddf4-4e4d-8b50-09d7514910b6",
        "effective": "2026-05-15"
      },
      "datopotamab-deruxtecan": {
        "section": "section 5.1",
        "quote": "DATROWAY can cause severe, life-threatening, or fatal interstitial lung disease (ILD) or pneumonitis.",
        "setid": "2950227c-6230-4ca4-a135-46e44d9424a0",
        "effective": "2026-12-18"
      },
      "osimertinib": {
        "section": "section 5.1",
        "quote": "TAGRISSO can cause severe and fatal ILD/pneumonitis.",
        "setid": "5e81b4a7-b971-45e1-9c31-29cea8c87ce7",
        "effective": "2026-09-14"
      },
      "amivantamab": {
        "section": "section 5.2",
        "quote": "RYBREVANT can cause severe and fatal interstitial lung disease (ILD)/pneumonitis.",
        "setid": "1466c070-9f97-4fa4-a955-6a6b59981fb8",
        "effective": "2025-11-11"
      },
      "everolimus": {
        "section": "section 5.1",
        "quote": "For Grade 2 to 4 non-infectious pneumonitis, withhold or permanently discontinue AFINITOR/AFINITOR DISPERZ based on severity",
        "setid": "2150f73a-179b-4afc-b8ce-67c85cc72f04",
        "effective": "2026-06-01"
      },
      "enfortumab-vedotin": {
        "section": "section 5.3",
        "quote": "Severe, life-threatening or fatal pneumonitis/ILD occurred in patients treated with PADCEV.",
        "setid": "b5631d3e-4604-4363-8f20-11dfc5a4a8ed",
        "effective": "2026-08-04"
      }
    }
  }
];
