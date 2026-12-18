import type { EnrolmentEnvelope, SourceQuote } from "@/lib/reasoning/argument";
import { registry, type Wave16Envelope } from "./enrolment-envelopes-schema";
import { flagshipProtocols } from "./enrolment-envelopes-flagship-2026-12";

const checkedOn = "2026-12-12";
const paper = (id: string, label: string, text: string): SourceQuote => ({
  label, text, checkedOn, url: id.startsWith("PMC")
    ? `https://pmc.ncbi.nlm.nih.gov/articles/${id}/`
    : `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
});
const isrctn = (id: string, section: "inclusion" | "exclusion", text: string): SourceQuote => ({
  label: `ISRCTN${id}, ${section} criteria`, url: `https://www.isrctn.com/pdf/ISRCTN${id}`, checkedOn, text,
});

// Keep the original Wave 24 registry capture. Both trial reports specify the
// inclusive Karnofsky floor used in the study, unlike the strict registry line.
export function supplementNoa08(row: Wave16Envelope): Wave16Envelope {
  if (row.cohortId !== "gbm-noa" || row.nctId !== "NCT01502241") return row;
  const unverified = { ...row.unverified };
  delete unverified.kpsMin;
  return {
    ...row, kpsMin: 60, unverified,
    notes: {
      kpsMin: "Both NOA-08 reports include 60. The registry says above 60.",
      renal: "Serum creatinine was assessed against the local laboratory limit.",
      hepatic: "The registry gives enzyme thresholds against local laboratory limits.",
    },
    sources: [
      ...row.sources.map(source => source.supports.includes("unverified.kpsMin")
        ? { ...source, supports: ["notes.kpsMin"] } : source),
      { ...paper("22578793", "NOA-08, Methods", "age older than 65 years, and a Karnofsky performance score of 60 or higher."), supports: ["kpsMin", "unverified.ageMin"] },
      { ...paper("PMC7594575", "NOA-08, long-term report, Methods", "who were >65 years of age, with Karnofsky performance score (KPS) ≥60, no prior systemic chemotherapy or RT to the brain, adequate bone marrow reserve, and liver and renal function."), supports: ["kpsMin", "unverified.ageMin"] },
      registry(row.nctId, "inclusion", ["notes.renal"], "Serum creatinine < 1.5 times the lab's upper normal limit"),
      registry(row.nctId, "inclusion", ["notes.hepatic"], "AST or ALT < 3 times the lab's upper normal limit"),
      registry(row.nctId, "inclusion", ["notes.hepatic"], "Alkaline phosphatase < 3 times the lab's upper normal limit"),
    ],
  };
}

// These NCT identifiers are in the trial's participation records. As in
// Wave 24, M0 or an explicit ban on distant disease excludes brain metastases.
export const poolEnvelopes: Wave16Envelope[] = [
  {
    cohortId: "igbc-bilcap", nctId: "NCT00363584", ageMin: 18, enrolled: {},
    unverified: {
      cns: "The entry criteria do not specify a brain metastasis policy.",
      ecogMax: "Both registries allow 2. The published methods say less than 2.",
      renalMinCrCl: "The registry gives a GFR with a confirmation route. It states no creatinine clearance floor.",
    },
    notes: {
      ageMin: "The trial report and ClinicalTrials.gov include 18. The amended ISRCTN text says over 18.",
      hepatic: "Bilirubin and transaminase limits are given separately.",
    },
    sources: [
      registry("NCT00363584", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      { ...isrctn("72785446", "inclusion", "Age >18 years"), supports: ["notes.ageMin"] },
      registry("NCT00363584", "inclusion", ["unverified.ecogMax"], "ECOG performance status 0-2"),
      { ...isrctn("72785446", "inclusion", "Eastern Cooperative Oncology Group (ECOG) Performance Status ≤ 2"), supports: ["unverified.ecogMax"] },
      { ...paper("30922733", "BILCAP, Methods", "Eligible patients were aged 18 years or older and had histologically confirmed cholangiocarcinoma or muscle-invasive gallbladder cancer who had undergone a macroscopically complete resection (which includes liver resection, pancreatic resection, or, less commonly, both) with curative intent, and an Eastern Cooperative Oncology Group performance status of less than 2."), supports: ["ageMin", "unverified.ecogMax"] },
      registry("NCT00363584", "inclusion", ["unverified.renalMinCrCl"], "Urea < 1.5 times upper limit of normal (ULN)"),
      registry("NCT00363584", "inclusion", ["unverified.renalMinCrCl"], "Creatinine < 1.5 times ULN"),
      registry("NCT00363584", "inclusion", ["unverified.renalMinCrCl"], "Glomerular filtration rate ≥ 60 mL/min (if < 60 mL/min, adequate renal function for capecitabine must be confirmed by isotope EDTA)"),
      registry("NCT00363584", "inclusion", ["notes.hepatic"], "Bilirubin ≤ 3 times ULN"),
      registry("NCT00363584", "inclusion", ["notes.hepatic"], "ALT and AST ≤ 5 times ULN"),
    ],
  },
  {
    cohortId: "chhip-itt", nctId: "NCT00392535", ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT00392535", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00392535", "inclusion", ["ecogMax"], "WHO performance status 0 or 1"),
      registry("NCT00392535", "inclusion", ["cns"], "Clinical stage T1b-T3a, N0, M0"),
    ],
  },
  {
    cohortId: "quasar-itt", nctId: "NCT00005586", ageMin: 18, cns: "excluded", enrolled: {},
    unverified: { ecogMax: "Performance status was not specified." },
    sources: [
      registry("NCT00005586", "inclusion", ["ageMin"], "18 and over"),
      registry("NCT00005586", "inclusion", ["cns"], "No distant metastases"),
    ],
  },
  {
    cohortId: "scot-itt", nctId: "NCT00749450", ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    unverified: { renalMinCrCl: "The registry specifies GFR alone." },
    notes: {
      hepatic: "The registry sets transaminase limits.",
      cardiac: "The cardiovascular exclusion has no numeric ejection fraction threshold.",
    },
    sources: [
      registry("NCT00749450", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00749450", "inclusion", ["ecogMax"], "WHO performance status 0-1"),
      registry("NCT00749450", "inclusion", ["cns"], "No evidence of residual or metastatic disease"),
      registry("NCT00749450", "inclusion", ["unverified.renalMinCrCl"], "Glomerular filtration rate ≥ 30 mL/min (no moderate or severe renal impairment)"),
      registry("NCT00749450", "inclusion", ["notes.hepatic"], "AST and ALT ≤ 2.5 times upper limit of normal"),
      registry("NCT00749450", "inclusion", ["notes.cardiac"], "More than 12 months since prior and no active clinically significant cardiovascular disease, including any of the following:\n\n  * Cerebrovascular accident\n  * Myocardial infarction\n  * Unstable angina\n  * New York Heart Association class II-IV congestive heart failure\n  * Serious cardiac arrhythmia requiring medication\n  * Uncontrolled hypertension (i.e., blood pressure > 150/100 mm Hg)"),
      { ...isrctn("59757862", "exclusion", "Clinically significant cardiovascular disease"), supports: ["notes.cardiac"] },
    ],
  },
  {
    cohortId: "bcc-sins", nctId: "NCT00066872", enrolled: {},
    unverified: {
      ageMin: "Any age was eligible. There is no numeric lower bound.",
      ecogMax: "Performance status was not specified.",
      cns: "The registry gives no separate brain metastasis rule.",
    },
    sources: [
      registry("NCT00066872", "inclusion", ["unverified.ageMin"], "Any age"),
      { ...isrctn("48755084", "inclusion", "Male or female participants of any age were recruited."), supports: ["unverified.ageMin"] },
    ],
  },
  {
    cohortId: "brt-start", nctId: "NCT00005587", ageMin: 18, cns: "excluded", enrolled: {},
    unverified: { ecogMax: "Performance status was not specified." },
    sources: [
      registry("NCT00005587", "inclusion", ["ageMin"], "18 and over"),
      registry("NCT00005587", "inclusion", ["cns"], "T1-3, N0-1, M0 at presentation"),
    ],
  },
  {
    cohortId: "axrt-supremo", nctId: "NCT00966888", cns: "excluded", enrolled: {},
    unverified: {
      ageMin: "The registry does not give a numeric minimum age.",
      ecogMax: "Treatment fitness is required without an ECOG threshold.",
    },
    sources: [
      registry("NCT00966888", "inclusion", ["unverified.ecogMax"], "Fit for adjuvant chemotherapy, adjuvant endocrine therapy, and post-operative radiotherapy"),
      { ...paper("PMC7618363", "SUPREMO, Patient eligibility criteria", "Eligible women had undergone a mastectomy for unilateral stage II intermediate-risk breast cancer without distant metastases"), supports: ["cns"] },
    ],
  },
];

const createX = (section: "inclusion" | "exclusion", text: string): SourceQuote => ({
  label: `UMIN000000843, CREATE-X, ${section} criteria`, checkedOn, text,
  url: "https://center6.umin.ac.jp/cgi-open-bin/ctr_e/ctr_view.cgi?recptno=R000000989",
});

// The Wave 16 schema requires a matching NCT. For other registries and
// published protocols use the graph's direct cohort envelope. Never propagate
// a component trial's protocol to a pooled analysis or an unrelated cohort.
// Intergroup 0099 remains open. PMID 9552031 mentions stratification by
// performance status without stating the eligibility limits.
type Protocol = { trial: string; cohorts: string[]; envelope: EnrolmentEnvelope };
export const cohortProtocols: Protocol[] = [
  {
    trial: "calgb-9343", cohorts: ["brt-calgb"],
    envelope: {
      ageMin: 70, cns: "excluded",
      sources: [
        paper("PMC3691356", "CALGB 9343, eligibility", "Women age ≥ 70 years with clinical stage I, ER-positive breast cancer and no history of cancer other than in situ cervical or nonmelanoma skin cancer within 5 years were eligible."),
        paper("PMC3691356", "CALGB 9343, Patients and Methods", "clinical stage I (T1N0M0 according to TNM classification)"),
      ],
    },
  },
  {
    trial: "create-x", cohorts: ["create-x-itt"],
    envelope: {
      ageMin: 20, ageMax: 74, ecogMax: 1, cns: "excluded",
      renalMinCrCl: 50, renalMinCrClExclusive: true,
      sources: [
        createX("inclusion", "The patient is aged 20 to 74"),
        createX("inclusion", "The patient's general performance status is 0 to 1."),
        { label: "CREATE-X, eligibility", checkedOn, url: "https://www.nejm.org/doi/full/10.1056/NEJMoa1612645",
          text: "an Eastern Cooperative Oncology Group (ECOG) performance-status score of 0 or 1" },
        createX("inclusion", "The ptient's creatinine clearance is higher than 50 mL/min"),
        createX("exclusion", "The patient has been shown to have metastasis to other organs."),
        createX("exclusion", "The patient is currently suffering from serious complications or associated disorders, such as malignant hypertension, congestive heart failure, coronary failure, arrhythmias requiring treatment, infectious diseases, and/or hemorrhagic tendency, and/or has suffered a myocardial infarction within the previous 6 months."),
      ],
    },
  },
  {
    trial: "cross", cohorts: ["oes-cross"],
    envelope: {
      ageMin: 18, ageMax: 75, ecogMax: 2, cns: "excluded",
      sources: [
        { label: "CROSS, protocol version 5, patient selection criteria", checkedOn,
          url: "https://www.nejm.org/doi/suppl/10.1056/NEJMoa1112088/suppl_file/nejmoa1112088_protocol.pdf#page=43",
          text: "Age ≥ 18 and ≤ 75" },
        paper("PMC2605735", "CROSS, protocol", "In the absence of local irresectability and/or distant dissemination patients with an acceptable general condition (ECOG performance status 0, 1, 2; weight loss < 10%) will be invited to participate in the randomized trial."),
        paper("PMC2605735", "CROSS, protocol", "total bilirubin ≤ 1.5 × upper normal limit, creatinine ≤ 120 μmol/L"),
      ],
    },
  },
  {
    trial: "eortc-26951", cohorts: ["idhg-e26951-codel", "idhg-e26951-intact"],
    envelope: {
      ageMin: 16, ageMax: 70, ecogMax: 2,
      sources: [paper("PMC2802394", "EORTC 26951, eligibility", "were between 16 and 70 years of age, had an Eastern Cooperative Oncology Group performance status (PS) of 0 to 2, and had not undergone prior chemotherapy or RT to the skull.")],
    },
  },
  {
    trial: "eortc-mrc-bep-three-versus-four", cohorts: ["tgct-dewit"],
    envelope: {
      cns: "excluded",
      sources: [isrctn("35399995", "inclusion", "No liver bone or brain mets")],
    },
  },
  {
    trial: "espac-4", cohorts: ["panc-espac4"],
    envelope: {
      ageMin: 18, renalMinCrCl: 50, cns: "excluded",
      // The registry says below 2 and the investigators say 2 or less.
      sources: [
        isrctn("96397434", "exclusion", "Patients younger than 18 years"),
        isrctn("96397434", "inclusion", "No evidence of malignant ascites, liver metastasis, spread to other distant abdominal organs, peritoneal metastasis, spread to extra-abdominal organs - CT scan within 3 months prior to randomisation"),
        isrctn("96397434", "inclusion", "A World Health Organization performance status less than 2"),
        isrctn("96397434", "exclusion", "New York Heart Association Classification Grade III or IV"),
        paper("PMC11949205", "ESPAC4, eligibility", "Patients were required to have had an adequate recovery from surgery, a WHO performance score of 2 or less, a creatinine clearance of at least 50 mL/min, and a life expectancy of more than 3 months."),
      ],
    },
  },
  {
    trial: "euro-ewing-2012", cohorts: ["bone-sarcoma-euro"],
    envelope: {
      // R1 only. The lower boundary is strict in the protocol. The ISRCTN
      // linked from the trial resolves to a different study (PIL-FAST).
      ageMax: 49,
      sources: [
        paper("PMC6969439", "Euro Ewing 2012, Table 1, randomisation 1", "Age of more than 2 years and less than 50 years"),
        paper("36522207", "Euro Ewing 2012, Methods", "We included patients aged 2-49 years, with any histologically and genetically confirmed Ewing sarcoma of bone or soft tissue, or Ewing-like sarcomas."),
      ],
    },
  },
  {
    trial: "fast-forward", cohorts: ["brt-fast"],
    envelope: {
      ageMin: 18, cns: "excluded",
      sources: [
        isrctn("19906132", "inclusion", "Age more than or equal to 18 years"),
        isrctn("19906132", "inclusion", "Stage pT1-3 pN0-1 M0 disease"),
      ],
    },
  },
  {
    trial: "flair", cohorts: ["cll-flair"],
    envelope: {
      // This is the FCR-fit comparison. The separate high-risk pathway
      // has no upper age limit. CNS involvement with CLL is not a brain metastasis.
      ageMin: 18, ageMax: 75, ecogMax: 2, renalMinCrCl: 30,
      sources: [
        isrctn("01844152", "inclusion", "For standard-risk pathway: 1. At least 18 years old. Maximum age of 75 years old."),
        isrctn("01844152", "inclusion", "Considered fit for treatment with FCR as determined by the treating clinician"),
        isrctn("01844152", "inclusion", "World Health Organisation (WHO) performance status (PS) of 0, 1 or 2"),
        isrctn("01844152", "inclusion", "Alanine aminotransferase (ALT) 3 x upper limit of normal (ULN). Aspartate aminotransferase (AST) 3 x ULN."),
        isrctn("01844152", "inclusion", "Total bilirubin = 1.5 x ULN, unless bilirubin rise is due to Gilbert's syndrome or of non-hepatic origin"),
        isrctn("01844152", "exclusion", "Patients with a creatinine clearance of less than 30 ml/min (either measured or derived by the Cockcroft Gault formula or alternative locally approved formula)"),
        isrctn("01844152", "exclusion", "CNS involvement with CLL"),
        isrctn("01844152", "exclusion", "Symptomatic cardiac failure not controlled by therapy, or unstable angina not adequately controlled by current therapy (in patients with a significant cardiac history the left ventricular function should be assessed and patients with severe impairment should be excluded)"),
      ],
    },
  },
  {
    trial: "geddis", cohorts: ["sts-geddis"],
    envelope: {
      ageMin: 13, ecogMax: 2,
      // Active CNS disease was excluded. The text does not specify whether
      // treatment was required. The report and registry differ on both organ floors.
      sources: [
        isrctn("07742377", "inclusion", "Aged greater or equal to 13 years, either sex"),
        isrctn("07742377", "inclusion", "World Health Organization (WHO) performance status 0 - 2"),
        isrctn("07742377", "exclusion", "Known active central nervous system (CNS) metastases"),
        isrctn("07742377", "inclusion", "Bilirubin less than or equal to 1.5 x upper limit of normal (ULN)"),
        isrctn("07742377", "inclusion", "Aspartate aminotransferase (AST) less than or equal to 3 x ULN"),
        isrctn("07742377", "inclusion", "Serum creatinine less than or equal to 1.5 x ULN; measured creatinine clearance greater or equal to 50 ml/min"),
        isrctn("07742377", "inclusion", "Ejection fraction as assessed by multiple-gated acquisition scan (MUGA) or echocardiogram (ECHO) greater than or equal to 50%"),
        paper("PMC5622179", "GeDDiS, Methods", "measured or calculated creatinine clearance ≥30 mL/min; and cardiac ejection fraction within local normal limits"),
      ],
    },
  },
  {
    trial: "getug-t93bp", cohorts: ["tgct-culine"],
    envelope: {
      // No quantitative clearance or liver threshold in the published methods.
      organNotes: "adequate hematological, renal and hepatic functions",
      sources: [{
        label: "GETUG T93BP, Patients and methods", checkedOn,
        url: "https://doi.org/10.1093/annonc/mdm062",
        text: "adequate hematological, renal and hepatic functions.",
      }],
    },
  },
  {
    trial: "hovon-105", cohorts: ["pcnsl-hovon"],
    envelope: {
      ageMin: 18, ageMax: 70, ecogMax: 3,
      sources: [paper("PMC10995504", "HOVON 105 / ALLG NHL 24, Methods", "patients with PCNSL aged 18–70 years with WHO performance status 0–3")],
    },
  },
  {
    trial: "idea-collaboration", cohorts: ["idea-stage3-mitt"],
    envelope: {
      ageMin: 18, ecogMax: 1, cns: "excluded",
      sources: [paper("33271092", "IDEA, pooled stage III analysis, Methods", "we included patients with stage III colon cancer aged at least 18 years with an Eastern Cooperative Oncology Group performance status of 0-1")],
    },
  },
  {
    trial: "int-0133", cohorts: ["bone-sarcoma-mtp"],
    envelope: {
      cns: "excluded",
      sources: [paper("18235123", "INT-0133, nonmetastatic cohort, Patients and Methods", "Six hundred sixty-two patients with osteosarcoma without clinically detectable metastatic disease and whose disease was considered resectable received one of four prospectively randomized treatments.")],
    },
  },
  {
    trial: "mal-pdt-imiquimod-fluorouracil-superficial-bcc", cohorts: ["bcc-dutch"],
    envelope: { ageMin: 18, ageMax: 80, sources: [isrctn("79701845", "inclusion", "Age 18-80 years")] },
  },
  {
    trial: "milan-i", cohorts: ["bsurg-milan"],
    envelope: {
      ageMax: 70,
      sources: [{
        label: "Milan I, Methods", checkedOn, url: "https://www.nejm.org/doi/pdf/10.1056/NEJMoa020989?download=true#page=2",
        text: "Patients who were older than 70 years of age or who had a history of cancer were excluded.",
      }],
    },
  },
  {
    trial: "mohs-versus-excision-facial-bcc", cohorts: ["bcc-mohs-primary", "bcc-mohs-recurrent"],
    envelope: {
      ageMin: 18,
      sources: [
        isrctn("65009900", "inclusion", "Primary or first or second recurrent basal cell carcinoma"),
        isrctn("65009900", "inclusion", "Aged 18 years or older, either sex"),
      ],
    },
  },
  {
    trial: "nsabp-b06", cohorts: ["bsurg-b06"],
    envelope: {
      cns: "excluded",
      sources: [paper("8197778", "NSABP B-06, trial design", "a randomized trial (B-06) to evaluate the worth of lumpectomy in the treatment of patients with stages I and II breast cancer.")],
    },
  },
  {
    trial: "preopanc", cohorts: ["panc-preopanc"],
    envelope: {
      ecogMax: 1, cns: "excluded",
      sources: [
        paper("PMC8265386", "PREOPANC, eligibility", "Eligible patients had pathologically confirmed resectable or borderline resectable PDAC, without distant metastases (M0)"),
        paper("PMC8265386", "PREOPANC, eligibility", "Other inclusion criteria were a WHO performance status of ≤ 1 and adequate hematologic, renal, and hepatic function."),
      ],
    },
  },
  {
    trial: "prime-ii", cohorts: ["brt-prime"],
    envelope: { ageMin: 65, sources: [isrctn("95889329", "exclusion", "Age younger than 65 years (date of issue of pathology results)")] },
  },
  {
    trial: "spcg-4", cohorts: ["spcg4-itt"],
    envelope: {
      // The exclusive age ceiling cannot be represented by an inclusive 75.
      cns: "excluded",
      sources: [paper("PMC4118145", "SPCG-4, eligibility", "Men were eligible for inclusion in the study if they were younger than 75 years of age and had a life expectancy of more than 10 years, had no other known cancers, and had a localized tumor of stage T0d (later named T1b), T1, or T2")],
    },
  },
  {
    trial: "takahashi-pci", cohorts: ["sclc-takahashi"],
    envelope: {
      cns: "excluded",
      sources: [paper("28343976", "Takahashi, Methods", "Patients with extensive-disease small-cell lung cancer who had any response to platinum-based doublet chemotherapy and no brain metastases on MRI")],
    },
  },
  {
    trial: "ukcccr-act-i", cohorts: ["anal-scc-act-i"],
    envelope: {
      // These are treatment history restrictions. No age, performance,
      // distant disease or organ-function bound is specified in the registry.
      sources: [
        isrctn("57511337", "inclusion", "No previous treatment for anal cancer"),
        isrctn("57511337", "inclusion", "No previous radiotherapy to the pelvis"),
        isrctn("57511337", "inclusion", "No contraindications to either treatment"),
      ],
    },
  },
  // Trial cohorts that share a registered protocol with an enveloped cohort, in their own file.
  ...flagshipProtocols,
];
