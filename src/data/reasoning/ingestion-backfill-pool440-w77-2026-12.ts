import batch from "../paper-results-fulltext-pool440-w77-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// Wave 2026-12-w77, pool440. TACITO included clear-cell and non-clear-cell cancers.
// POUT enrolled only upper tract disease. The urothelial slice has no site key.
const tacito: PoolDesign = {
  slice: "rcc-treatment",
  population: { cancer: "rcc", phase: ["metastatic-first-line"] },
  intervention: ["pembrolizumab", "axitinib", { kind: "procedure", id: "donor-faecal-microbiota-transplantation" }],
  comparator: ["pembrolizumab", "axitinib"],
  comparatorKind: "placebo",
  regimen: "Donor or placebo faecal microbiota transplant alongside first-line pembrolizumab and axitinib",
};
const pout: PoolDesign = {
  slice: "urothelial-treatment",
  population: { cancer: "urothelial", phase: ["adjuvant-after-primary-surgery"] },
  intervention: ["gemcitabine", { kind: "strategy", id: "cisplatin-or-carboplatin" }],
  comparator: [{ kind: "observation", id: "observation" }],
  comparatorKind: "observation",
  regimen: "Gemcitabine plus cisplatin or carboplatin versus surveillance after nephroureterectomy for upper tract cancer",
};

const tacitoTrial = "nct04758507";
const poutTrial = "nct01993979";
const checkedOn = "2026-12-17";

// Each reading includes its population and arm order when displayed on its own.
const fas = "TACITO randomized 50 people with metastatic renal cell carcinoma receiving first-line pembrolizumab and axitinib. Among 45 recipients of a faecal microbiota transplant (donor versus placebo), ";
const itt = "TACITO compared donor and placebo faecal microbiota transplants alongside first-line pembrolizumab and axitinib for metastatic renal cell carcinoma. Among all 50 randomized participants, ";
const pp = "In TACITO’s per-protocol analysis of 38 people with metastatic renal cell carcinoma receiving first-line pembrolizumab and axitinib, comparing donor with placebo faecal microbiota transplant, ";
const imdc = "In TACITO’s post hoc analysis of people with intermediate- or poor-risk metastatic renal cell carcinoma receiving first-line pembrolizumab and axitinib, comparing donor (n = 16) with placebo (n = 15) faecal microbiota transplant, ";
const tacitoSafety = "In TACITO’s safety analysis of 49 people with metastatic renal cell carcinoma on first-line pembrolizumab and axitinib, comparing donor with placebo faecal microbiota transplant, ";
const poutMain = "POUT compared adjuvant gemcitabine plus platinum with surveillance after nephroureterectomy for nonmetastatic upper tract urothelial cancer. Among the 260 people analysed, ";

export const pool440 = definePool({
  pool: 440, prefix: "p440-", results: batch, complete: true,
  additions: {
    "rcc-treatment": {
      cohorts: [
        {
          id: "p440-tacito-itt", trial: tacitoTrial, n: 50,
          description: "TACITO randomized participants with metastatic renal cell carcinoma starting or recently started on first-line therapy.",
          envelope: {
            organNotes: "We excluded patients for the following reasons: major comorbidities; concomitant gastrointestinal or autoimmune disorders or HIV, HBV or HCV infection; continuative corticosteroid therapy; previous treatment with systemic immunosuppressants or immunomodulatory drugs; and antibiotic therapy within 4 weeks prior to enrollment.",
            sources: [{
              label: "TACITO, Methods, Study population", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13099650/", checkedOn,
              text: "We excluded patients for the following reasons: major comorbidities; concomitant gastrointestinal or autoimmune disorders or HIV, HBV or HCV infection; continuative corticosteroid therapy; previous treatment with systemic immunosuppressants or immunomodulatory drugs; and antibiotic therapy within 4 weeks prior to enrollment.",
            }],
          },
        },
        { id: "p440-tacito-safety", trial: tacitoTrial, n: 49, containedIn: "p440-tacito-itt", description: "Safety analysis after one withdrawal of consent." },
        { id: "p440-tacito-fas", trial: tacitoTrial, n: 45, containedIn: "p440-tacito-safety", description: "Full analysis set receiving at least the first assigned procedure." },
        { id: "p440-tacito-pp", trial: tacitoTrial, n: 38, containedIn: "p440-tacito-fas", description: "Per-protocol set receiving eligible procedures within the allowed window." },
        { id: "p440-tacito-imdc", trial: tacitoTrial, n: 31, containedIn: "p440-tacito-fas", description: "Intermediate or poor baseline IMDC risk in the full analysis set, examined post hoc." },
        { id: "p440-tacito-imdc-response", trial: tacitoTrial, n: 29, containedIn: "p440-tacito-imdc", description: "Printed response denominators in the post hoc risk subgroup. The report does not explain the smaller placebo denominator." },
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "urothelial-treatment": {
      cohorts: [
        {
          id: "p440-pout-randomized", trial: poutTrial, n: 261,
          description: "POUT participants randomized after nephroureterectomy for nonmetastatic, muscle-invasive or node-positive upper tract urothelial cancer.",
          // A GFR range for carboplatin selection is not a trial-wide creatinine clearance threshold.
          envelope: {
            organNotes: "if glomerular filtration rate 30-49 mL/min, carboplatin (AUC 4.5 or 5) once on day 1",
            sources: [{
              label: "POUT, Methods, chemotherapy selection", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11095877/", checkedOn,
              text: "Chemotherapy was four 21-day cycles of gemcitabine (1,000 mg/m2 once per day on days 1 and 8) and either cisplatin (70 mg/m2) or, if glomerular filtration rate 30-49 mL/min, carboplatin (AUC 4.5 or 5) once on day 1.",
            }],
          },
        },
        { id: "p440-pout-itt", trial: poutTrial, n: 260, containedIn: "p440-pout-randomized", description: "POUT analysis after one person assigned chemotherapy withdrew consent for data use." },
        { id: "p440-pout-late", trial: poutTrial, n: 240, containedIn: "p440-pout-itt", description: "Late toxicity by treatment received, censored three months before recurrence. The denominators change at each visit." },
        { id: "p440-pout-qol12", trial: poutTrial, n: 155, containedIn: "p440-pout-itt", description: "POUT participants with quality-of-life data at twelve months." },
        { id: "p440-pout-qol24", trial: poutTrial, n: 132, containedIn: "p440-pout-itt", description: "POUT participants with quality-of-life data at twenty-four months." },
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    tacito, pout,
    risk: { ...tacito, population: { ...tacito.population, imdcRisk: ["intermediate", "poor"] } },
  },
  limits: {
    primary: "The main comparison missed its significance threshold. Excluding people who never received their assigned procedure could have changed the balance between groups.",
    fas: "This secondary analysis excludes people who missed their first procedure. The trial missed its primary endpoint and most donor material came from one person.",
    osTest: "Deaths were few in this selected group. The Cox interval excludes one, yet the Breslow test of the survival curves was not significant. A survival benefit remains uncertain.",
    itt: "This sensitivity analysis includes everyone randomized. The small trial leaves substantial uncertainty about the size and direction of the effect.",
    ittRate: "The placebo percentage disagrees with its count. Neither version reproduces the reported chi-square test. The size of the difference remains uncertain.",
    ittOrr: "The placebo response count and percentage disagree, and the printed denominator is smaller than the randomized arm. The exact comparison is uncertain.",
    pp: "Keeping only people treated on schedule can upset the balance from randomization. The reported progression total also disagrees with the arm counts.",
    imdc: "The authors selected this small subgroup after the trial. The comparison cannot show whether the effect differs by baseline risk.",
    riskOrr: "The post hoc analysis gives a smaller placebo denominator for response than for survival without explaining why. It cannot establish a difference in benefit by risk group.",
    tox: "Researchers collected severe cancer drug side effects and treatment changes retrospectively. With few events the group rates are imprecise.",
    special: "These small groups had few severe events. The authors reported no statistically significant difference.",
    capsules: "The trial was small and most donor material came from one person. Rare serious harms could go undetected.",
    dfs: "The trial stopped early for benefit. The relative hazard changed over time, so a single hazard ratio cannot show the whole course.",
    os: "Early closure reduced the power to assess survival. The unadjusted and adjusted hazard ratios differ in statistical significance.",
    modifier: "The trial lacked power to establish differences between subgroups. Similar estimates do not demonstrate equal benefit.",
    second: "The counts describe new bladder tumours. They do not measure recurrence of the original upper tract cancer.",
    cause: "These are causes of death among people who died. They do not estimate the chance of dying from cancer by a fixed time.",
    fatal: "The table identifies the cause of death. It does not establish that chemotherapy caused the bleeding.",
    late: "The authors grouped people by treatment received and stopped counting toxicity before recurrence. The people assessed changed over time.",
    conflict: "The narrative and table disagree on the total. The counts here come from the table and group people by treatment received.",
    qol: "Only some participants supplied questionnaires. The interval includes no difference, and those who responded may differ from those who did not.",
  },
  rules: {
    inference(row) {
      if (row.endpointType === "safety" || row.kind === "effect-modification-claim" || row.kind === "event-count") return "rate-description";
      return row.subgroup ? "randomized-subgroup" : "randomized-comparison";
    },
    kind(row) {
      if (row.endpointType === "safety") return "safety";
      return row.kind === "event-count" || row.kind === "effect-modification-claim" ? "rate" : "effect";
    },
  },
  readings: [
    ["tacito-fas-pfs12", "tacito", "progression-free-survival", "primary",
      fas + "the proportion alive without progression at 12 months was 16/23 (70%) versus 9/22 (41%) (P = 0.053). The trial missed its primary endpoint."],
    ["tacito-fas-pfs-median", "tacito", "progression-free-survival", "fas",
      fas + "median progression-free survival was 24 months (95% CI 8 to 40) versus 9 months (95% CI 2.2 to 15.2) (Breslow P = 0.035)."],
    ["tacito-fas-pfs-hr", "tacito", "progression-free-survival", "fas",
      fas + "the hazard ratio for progression or death was 0.5 (90% CI 0.27 to 0.92). The Breslow test comparing curves gave P = 0.035."],
    ["tacito-fas-os-median", "tacito", "overall-survival", "osTest",
      fas + "median overall survival was 41 months versus 28.3 months (Breslow P = 0.167)."],
    ["tacito-fas-os-hr", "tacito", "overall-survival", "osTest",
      fas + "the hazard ratio for death was 0.36 (95% CI 0.13 to 0.99). The Breslow test comparing curves gave P = 0.167."],
    ["tacito-fas-pfs-adjusted", "tacito", "progression-free-survival", "fas",
      fas + "the hazard ratio for progression or death adjusted for risk group and liver metastases was 0.48 (95% CI 0.23 to 0.99, P = 0.048)."],
    ["tacito-fas-orr", "tacito", "objective-response", "fas",
      fas + "objective response was 12/23 (52%, 95% CI 0.33 to 0.71) versus 7/22 (32%, 95% CI 0.14 to 0.55)."],
    ["tacito-itt-pfs12", "tacito", "progression-free-survival", "ittRate",
      itt + "the proportion alive without progression at 12 months was 64% versus 48% as printed (P = 0.2). The placebo percentage conflicts with the printed count of 10/25."],
    ["tacito-itt-pfs-median", "tacito", "progression-free-survival", "itt",
      itt + "median progression-free survival was 23.2 months (95% CI 7.4 to 39.1) versus 9.2 months (95% CI 0 to 20.5) (Breslow P = 0.18)."],
    ["tacito-itt-pfs-hr", "tacito", "progression-free-survival", "itt",
      itt + "the hazard ratio for progression or death was 0.66 (95% CI 0.33 to 1.35). The Breslow test comparing curves gave P = 0.18."],
    ["tacito-itt-os-median", "tacito", "overall-survival", "itt",
      itt + "median overall survival was 40.9 months (95% CI 39.2 to 42.7) versus 28.2 months (95% CI 20.1 to 36.5) (Breslow P = 0.146)."],
    ["tacito-itt-os-hr", "tacito", "overall-survival", "itt",
      itt + "the hazard ratio for death was 0.51 (95% CI 0.2 to 1.3). The Breslow test comparing curves gave P = 0.146."],
    ["tacito-itt-orr", "tacito", "objective-response", "ittOrr",
      itt + "objective response was 13/25 (52%, 95% CI 0.33 to 0.7) versus 7/22 (28%, 95% CI 0.14 to 0.55). The placebo count and percentage disagree."],
    ["tacito-pp-pfs12", "tacito", "progression-free-survival", "pp",
      pp + "the proportion alive without progression at 12 months was 12/17 (71%) versus 8/21 (38%) (P = 0.046)."],
    ["tacito-pp-pfs-median", "tacito", "progression-free-survival", "pp",
      pp + "median progression-free survival was 26.9 months (95% CI 7.5 to not estimable) versus 8.7 months (95% CI 2.8 to 15.4) (Breslow P = 0.028)."],
    ["tacito-pp-pfs-hr", "tacito", "progression-free-survival", "pp",
      pp + "the hazard ratio for progression or death was 0.43 (90% CI 0.2 to 0.92). The Breslow test comparing curves gave P = 0.028."],
    ["tacito-pp-os-median", "tacito", "overall-survival", "osTest",
      pp + "median overall survival was 41 months versus 28.3 months (Breslow P = 0.146)."],
    ["tacito-pp-os-hr", "tacito", "overall-survival", "osTest",
      pp + "the hazard ratio for death was 0.36 (95% CI 0.13 to 0.99). The Breslow test comparing curves gave P = 0.146."],
    ["tacito-pp-orr", "tacito", "objective-response", "pp",
      pp + "objective response was 10/17 (59%, 95% CI 0.36 to 0.78) versus 7/21 (33%, 95% CI 0.17 to 0.55)."],
    ["tacito-imdc-pfs12", "risk", "progression-free-survival", "imdc",
      imdc + "the proportion alive without progression at 12 months was 10/16 (63%) versus 4/15 (27%) (P = 0.045)."],
    ["tacito-imdc-pfs-median", "risk", "progression-free-survival", "imdc",
      imdc + "median progression-free survival was 18.8 months versus 5.1 months (Breslow P = 0.033)."],
    ["tacito-imdc-os-median", "risk", "overall-survival", "imdc",
      imdc + "median overall survival was 41 months versus 21.5 months (Breslow P = 0.164)."],
    ["tacito-imdc-orr", "risk", "objective-response", "riskOrr",
      "In TACITO’s post hoc analysis of people with intermediate- or poor-risk metastatic renal cell carcinoma receiving first-line pembrolizumab and axitinib, comparing donor (n = 16) with placebo (n = 13 assessed) faecal microbiota transplant, objective response was 8/16 (50%, 95% CI 0.28 to 0.72) versus 1/13 (8%, 95% CI 0.0 to 0.35)."],
    ["tacito-grade3", "tacito", "adverse-event", "tox",
      tacitoSafety + "7/25 (28%) versus 4/24 (16%) had grade 3 or higher side effects from the cancer drugs."],
    ["tacito-stop", "tacito", "treatment-discontinuation", "tox",
      tacitoSafety + "8% versus 0% stopped cancer treatment because of grade 3 or higher side effects."],
    ["tacito-diarrhoea", "tacito", "adverse-event", "special",
      tacitoSafety + "grade 3 or 4 diarrhoea occurred in 12% versus 4%."],
    ["tacito-enzymes", "tacito", "adverse-event", "special",
      tacitoSafety + "grade 3 or 4 liver enzyme increases occurred in 12% versus 8%."],
    ["tacito-capsules", "tacito", "treatment-discontinuation", "capsules",
      tacitoSafety + "one placebo recipient stopped taking capsules because of grade 3 oral mucositis."],
    ["tacito-deaths", "tacito", "adverse-event", "capsules",
      tacitoSafety + "no deaths were attributed to the experimental procedures."],
    ["pout-dfs-events", "pout", "disease-free-survival", "dfs",
      poutMain + "there were 50 versus 67 recurrences or deaths among 131 versus 129 participants."],
    ["pout-dfs-5y", "pout", "disease-free-survival", "dfs",
      poutMain + "5-year disease-free survival was 62% versus 45%."],
    ["pout-dfs-hr", "pout", "disease-free-survival", "dfs",
      poutMain + "the unadjusted hazard ratio for recurrence or death was 0.55 (95% CI 0.38 to 0.80, P = 0.001)."],
    ["pout-dfs-adj", "pout", "disease-free-survival", "dfs",
      poutMain + "the adjusted hazard ratio for recurrence or death was 0.58 (95% CI 0.4 to 0.84, P = 0.004)."],
    ["pout-dfs-rmst", "pout", "disease-free-survival", "dfs",
      poutMain + "average time alive without recurrence over 9 years was 72 versus 54 months, a difference of 18 months (95% CI 6 to 30, P = 0.003)."],
    ["pout-dfs-platinum", "pout", "disease-free-survival", "modifier",
      poutMain + "the authors described consistent disease-free survival effects across planned cisplatin and carboplatin groups. They did not establish equal benefit."],
    ["pout-dfs-stage", "pout", "disease-free-survival", "modifier",
      poutMain + "the authors described consistent disease-free survival effects across disease stages. They did not establish equal benefit."],
    ["pout-os-events", "pout", "overall-survival", "os",
      poutMain + "there were 46 versus 60 deaths among 131 versus 129 participants."],
    ["pout-os-5y", "pout", "overall-survival", "os",
      poutMain + "5-year overall survival was 66% versus 57%."],
    ["pout-os-hr", "pout", "overall-survival", "os",
      poutMain + "the unadjusted hazard ratio for death was 0.68 (95% CI 0.46 to 1.00, P = 0.049)."],
    ["pout-os-adj", "pout", "overall-survival", "os",
      poutMain + "the adjusted hazard ratio for death was 0.76 (95% CI 0.51 to 1.12, P = 0.17)."],
    ["pout-os-rmst", "pout", "overall-survival", "os",
      poutMain + "average survival over 9 years was 78 versus 67 months, a difference of 11 months (95% CI 1 to 21, P = 0.036)."],
    ["pout-os-platinum", "pout", "overall-survival", "modifier",
      poutMain + "the authors described consistent overall survival effects across planned cisplatin and carboplatin groups. They did not establish equal benefit."],
    ["pout-os-stage", "pout", "overall-survival", "modifier",
      poutMain + "the authors described consistent overall survival effects across disease stages. They did not establish equal benefit."],
    ["pout-second", "pout", "second-primary", "second",
      poutMain + "a second primary bladder cancer occurred in 40 of 131 versus 37 of 129 people. The authors reported no treatment effect."],
    ["pout-dss", "pout", "disease-specific-survival", "cause",
      poutMain + "33 of 46 versus 48 of 60 deaths were attributed to urothelial cancer."],
    ["pout-late-6", "pout", "adverse-event", "late",
      "In POUT after nephroureterectomy for nonmetastatic upper tract urothelial cancer, by treatment received, grade 3 to 4 toxicity at month 6 occurred in 8/123 (6.5%) on adjuvant gemcitabine plus platinum versus 14/117 (12%) under surveillance."],
    ["pout-late-12", "pout", "adverse-event", "late",
      "In POUT after nephroureterectomy for nonmetastatic upper tract urothelial cancer, by treatment received, grade 3 to 5 toxicity at month 12 occurred in 10/119 (8.4%) on adjuvant gemcitabine plus platinum versus 7/103 (6.8%) under surveillance."],
    ["pout-late-18", "pout", "adverse-event", "late",
      "In POUT after nephroureterectomy for nonmetastatic upper tract urothelial cancer, by treatment received, grade 3 to 4 toxicity at month 18 occurred in 9/107 (8.4%) on adjuvant gemcitabine plus platinum versus 6/91 (6.6%) under surveillance."],
    ["pout-late-24", "pout", "adverse-event", "late",
      "In POUT after nephroureterectomy for nonmetastatic upper tract urothelial cancer, by treatment received, grade 3 to 4 toxicity at month 24 occurred in 9/94 (9.6%) on adjuvant gemcitabine plus platinum versus 6/83 (7.2%) under surveillance."],
    ["pout-late-overall", "pout", "adverse-event", "conflict",
      "In POUT after nephroureterectomy for nonmetastatic upper tract urothelial cancer, by treatment received, grade 3 to 5 toxicity over the late follow-up period occurred in 25/123 (20.3%) on adjuvant gemcitabine plus platinum versus 22/117 (18.8%) under surveillance. The table total of 47 conflicts with the narrative count."],
    ["pout-late-fatal", "pout", "adverse-event", "fatal",
      "In POUT after nephroureterectomy for nonmetastatic upper tract urothelial cancer, late grade 5 toxicity occurred in 1 of 123 people who received adjuvant gemcitabine plus platinum versus 0 of 117 under surveillance. The death was due to gastric bleeding."],
    ["pout-qol-12", "pout", "quality-of-life", "qol",
      "In POUT after nephroureterectomy for nonmetastatic upper tract urothelial cancer, the adjusted mean global quality-of-life score at 12 months was 3.99 points higher with adjuvant gemcitabine plus platinum (n = 83) than with surveillance (n = 72) (99% CI -4.53 to 12.5, P = 0.22)."],
    ["pout-qol-24", "pout", "quality-of-life", "qol",
      "In POUT after nephroureterectomy for nonmetastatic upper tract urothelial cancer, the adjusted mean global quality-of-life score at 24 months was 4.9 points higher with adjuvant gemcitabine plus platinum (n = 73) than with surveillance (n = 59) (99% CI -5.14 to 14.94, P = 0.2)."],
  ],
});
