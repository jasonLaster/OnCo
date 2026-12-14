import type { PaperResultInput } from "@/lib/paper-result";
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import results from "../paper-results-fulltext-pool113-cns-rare-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// SHA-256 of the NCBI PMC efetch XML responses before parsing.
// PMC5390684 976db14619192e6c2ff9af4055ee456424b0d139c7294afd5f20c98a27e2dd50
// PMC8092079 fc967a99681f06ca95495b722448a710d18ae758e9b6391874266631ac61f22d
// PMC8382090 13c6ecf9fa798e12c68d832240a51e45ee52bebfa78c465e3926c5aab0874b95
// PMC10256454 7ac272ecb4da5186afeafa85d5bcd91cca75c8616be0d3bfa18a819c0e641b58

const studies: Record<string, {
  slice: string;
  cancer: string;
  strategy: string;
  cohorts: SliceAddition["cohorts"];
}> = {
  "28029927": {
    slice: "glioblastoma-mgmt", cancer: "glioblastoma", strategy: "intracranial-il13ralpha2-car-t",
    cohorts: [
      { id: "p113-cart", n: 1, description: "NCT02208362, One adult with recurrent multifocal glioblastoma treated by successive intracavitary and intraventricular CAR T-cell infusions", containedIn: "hgg-cart-treated" },
    ],
  },
  "29891538": {
    slice: "soft-tissue-sarcoma", cancer: "synovial-sarcoma", strategy: "lymphodepletion-and-ny-eso-1-c259-t-cells",
    cohorts: [
      { id: "p113-tcr", n: 12, description: "NCT01343043, Adults with advanced HLA-A*02-positive, NY-ESO-1-expressing synovial sarcoma who received engineered T cells", containedIn: "p113-tcr-enrolled" },
      { id: "p113-tcr-enrolled", n: 15, description: "NCT01343043, adults enrolled and undergoing leukapheresis" },
      { id: "p113-tcr-responders", n: 6, description: "Treated adults with confirmed responses", containedIn: "p113-tcr" },
    ],
  },
  "31439583": {
    slice: "neuroendocrine-treatment", cancer: "neuroendocrine", strategy: "lutetium-177-satoreotide-tetraxetan",
    cohorts: [
      { id: "p113-net", n: 20, description: "NCT02609737, Adults with metastatic well-differentiated SSTR2-positive neuroendocrine tumours treated with lutetium-177 satoreotide tetraxetan" },
    ],
  },
  "37142373": {
    slice: "glioblastoma-mgmt", cancer: "glioblastoma", strategy: "ultrasound-microbubbles-and-albumin-bound-paclitaxel",
    cohorts: [
      { id: "p113-us", n: 17, description: "NCT04528680, Adults with recurrent glioblastoma receiving ultrasound with microbubbles and albumin-bound paclitaxel" },
      { id: "p113-us-high", n: 12, description: "Highest dose of albumin-bound paclitaxel", containedIn: "p113-us" },
      { id: "p113-us-pk", n: 7, description: "Paclitaxel biopsy substudy", containedIn: "p113-us" },
      { id: "p113-us-carbo", n: 3, description: "NCT03744026, separate carboplatin biopsy study" },
    ],
  },
};

const limits = {
  caseSafety: "Concomitant medicines may have affected toxicity. A single patient cannot establish the risk of rare complications.",
  pause: "The report describes interruptions in the schedule. It does not attribute them to toxicity.",
  route: "Surgery preceded treatment and the routes were used in sequence in one patient. The effects of route, timing and prior therapy cannot be separated.",
  case: "This case involved compassionate intraventricular treatment after cavity infusions. Disease later recurred elsewhere. It cannot establish a response rate or survival benefit.",
  function: "The authors describe one person's activities without a standardised quality-of-life score.",
  entry: "These patients progressed before infusion. Analyses restricted to treated patients exclude them.",
  selection: "The trial selected patients by HLA type and tumour antigen expression. All enrolled participants were adults. Lymphodepleting chemotherapy and cell therapy may both have contributed.",
  responder: "This describes patients who responded. The time course cannot predict the chance of response for someone starting treatment.",
  duration: "Only responders contribute. The design section includes death in the endpoint, while the statistical section specifies progression.",
  surgery: "One participant was censored for progression at surgery. Surgery after response and incomplete follow-up also complicate interpretation of overall survival.",
  low: "Cell dose was not randomised. The very small group cannot establish a minimum effective dose.",
  individual: "This individual course also contributes to the overall response analysis. It provides no independent confirmation.",
  tcrSafety: "All infused patients also received lymphodepleting chemotherapy. The study cannot isolate the contribution of the engineered cells to these events.",
  crs: "The narrative separately describes possible delayed symptoms outside the reported onset range. It does not establish whether this episode counted in the summary.",
  marker: "Response defined the groups after treatment. The threshold was chosen after examining the data. These measurements cannot select patients before infusion.",
  delay: "A safety hold changed dose and timing. The team prioritised patients without measurable response when treatment resumed. Dose groups therefore differed in prognosis.",
  net: "Prior treatments and primary sites varied. The protocol changed after severe blood toxicity. The study cannot establish superiority over another radionuclide.",
  netTime: "The report does not explicitly define the starting date. Delayed scans may have prolonged apparent progression-free survival. Few deaths limit overall survival estimates.",
  units: "The paper prints the bounds in months beside a percentage. The units conflict, so the bounds have not been entered as a percentage interval.",
  netSafety: "Follow-up for late toxicity was limited. The study could miss uncommon or delayed harms.",
  nineteen: "The text uses a smaller denominator than the treated cohort. It does not explain the missing assessment.",
  hold: "These overlapping events prompted a protocol change. The initial second-dose experience cannot estimate risk under the revised schedule.",
  marrow: "The estimated exposures do not establish a safe threshold. The text reports severe neutropenia throughout the higher exposure group, but the table of blood toxicity lists grade 2 for one such patient.",
  discrepancy: "Table 4 gives each patient's maximum grades. The narrative differs on concurrent white cell and neutrophil toxicity. The table cannot assign each maximum to a particular cycle.",
  netIndividual: "This participant is part of the overall response analysis. Exposure was estimated and treatment timing changed during the trial.",
  device: "Patients had to be suitable for implantation at surgery. The small study may have missed uncommon complications.",
  dose: "The primary toxicity window covered the first cycle. Later events and dose reductions matter when considering repeated treatment.",
  survival: "Survival was a post hoc description in patients selected for surgery. Paclitaxel doses varied and the study cannot establish a survival benefit.",
  stopping: "The report names exceptions without a numerical discontinuation rate or a reason for each exception.",
  teae: "These events occurred during treatment across all dose levels and cycles. The table does not establish whether the drug, procedure or underlying disease caused them.",
  image: "Contrast timing affected the MRI signal. Enhancement indicates permeability and cannot establish tumour response.",
  delivery: "Only selected patients provided paired tissue. Drug levels near the tumour do not demonstrate delivery throughout the tumour or clinical benefit.",
  carbo: "These biopsies came from a separate carboplatin protocol. The measurements cannot establish tumour control or be pooled with paclitaxel survival outcomes.",
};

// Assay readings describe treatment delivery or persistence, separately from tumour response.
type Reading = [Endpoint, string, keyof typeof limits, string?];
const readings: Record<string, Reading> = {
  "p113-cart-infusions": ["adverse-event", "One adult received 16 infusions across both routes without an associated toxicity of grade 3 or higher.", "caseSafety"],
  "p113-cart-pauses": ["treatment-received", "The patient paused treatment for planned assessments after the third and sixth infusions.", "pause"],
  "p113-cart-local": ["local-treatment-success", "The treated cavity remained stable for more than 45 days after surgery.", "route"],
  "p113-cart-distant": ["clinical-progression", "Two new brain lesions appeared and the unresected lesions progressed during intracavitary treatment.", "route"],
  "p113-cart-spine": ["distant-metastasis", "New spinal lesions appeared, including one measuring 18 mm. The patient reported leg numbness.", "route"],
  "p113-cart-break": ["treatment-received", "There was a six-week break between the fifth and sixth intraventricular infusions.", "pause"],
  "p113-cart-early": ["objective-response", "All brain and spinal tumours had shrunk by study day 133, after three intraventricular infusions.", "route"],
  "p113-cart-shrinkage": ["objective-response", "By day 190, the reported decreases in tumour size ranged from 77% to 100%.", "route"],
  "p113-cart-imaging": ["complete-response", "During consolidation the lesions were unmeasurable on MRI and undetectable on PET. Spinal metastases resolved on imaging.", "case"],
  "p113-cart-function": ["quality-of-life", "The patient stopped systemic dexamethasone and returned to usual activities and work.", "function"],
  "p113-cart-complete": ["complete-response", "The investigators reported a complete response in the one patient described.", "case"],
  "p113-cart-duration": ["objective-response", "The clinical response persisted through 7.5 months from the first infusion. None of the original tumours recurred during that period.", "case"],
  "p113-cart-recurrence": ["time-to-recurrence", "Disease recurred at four new locations 228 days after the first infusion.", "case"],

  "p113-tcr-before": ["clinical-progression", "Three of 15 enrolled adults progressed too rapidly to receive the treatment.", "entry"],
  "p113-tcr-dose": ["treatment-received", "Ten of 12 treated adults received the protocol minimum or more. Two received fewer cells.", "selection"],
  "p113-tcr-orr": ["objective-response", "The confirmed response rate was 50%. The authors reported a 95% confidence interval of 0.21 to 0.79 on the proportion scale.", "selection"],
  "p113-tcr-cr": ["complete-response", "1 of 12 infused adults had a confirmed complete response.", "selection"],
  "p113-tcr-pr": ["objective-response", "5 of 12 infused adults had a confirmed partial response.", "selection"],
  "p113-tcr-onset": ["objective-response", "Median time to first confirmed response was 6.2 weeks among responders.", "responder"],
  "p113-tcr-duration": ["objective-response", "Median duration of response was 30.9 weeks among responders.", "duration"],
  "p113-tcr-pfs": ["progression-free-survival", "Median progression-free survival was 15 weeks from infusion.", "surgery"],
  "p113-tcr-os": ["overall-survival", "Estimated median overall survival was about 120 weeks after infusion. Five patients were still alive at the cutoff.", "surgery"],
  "p113-tcr-alive": ["overall-survival", "At the cutoff, 5 of 12 patients were alive and censored in the survival analysis. Two had surgery at progression. Another patient who had surgery at progression subsequently died.", "surgery"],
  "p113-tcr-low": ["clinical-progression", "Two adults given fewer cells than planned progressed within 12 weeks.", "low"],
  "p113-tcr-shrink": ["objective-response", "Seven of 12 treated adults had further tumour shrinkage after the four-week assessment.", "selection"],
  "p113-tcr-late": ["objective-response", "Four of 12 treated adults reached their greatest response more than three months after infusion.", "selection"],
  "p113-tcr-flare": ["complete-response", "After early worsening on scans, one patient had a complete response that lasted until nine months after infusion.", "responder"],
  "p113-tcr-course-200": ["clinical-progression", "Participant 200 had stable disease as the best response.", "individual"],
  "p113-tcr-course-201": ["complete-response", "Participant 201 had a complete response lasting 34 weeks.", "individual"],
  "p113-tcr-course-202": ["objective-response", "Participant 202 had a partial response lasting 34 weeks.", "individual"],
  "p113-tcr-course-204": ["objective-response", "Participant 204 had a partial response lasting 16 weeks.", "individual"],
  "p113-tcr-course-205": ["objective-response", "Participant 205 had a partial response lasting 13 weeks.", "individual"],
  "p113-tcr-course-206": ["clinical-progression", "Participant 206 had stable disease as the best response.", "individual"],
  "p113-tcr-course-207": ["clinical-progression", "Participant 207 had stable disease as the best response.", "individual"],
  "p113-tcr-course-208": ["objective-response", "Participant 208 had a partial response lasting 72 weeks.", "individual"],
  "p113-tcr-course-209": ["objective-response", "Participant 209 had a partial response lasting 28 weeks.", "individual"],
  "p113-tcr-course-230": ["clinical-progression", "Participant 230 had stable disease as the best response.", "individual"],
  "p113-tcr-course-261": ["clinical-progression", "Participant 261 had stable disease as the best response.", "individual"],
  "p113-tcr-course-263": ["clinical-progression", "Participant 263 had stable disease as the best response.", "individual"],
  "p113-tcr-severe": ["adverse-event", "12 of 12 treated patients experienced adverse events of grade 3 or higher. No fatal serious adverse events were reported.", "tcrSafety"],
  "p113-tcr-related": ["adverse-event", "11 of 12 treated patients experienced treatment-related adverse events of grade 3 or higher.", "tcrSafety"],
  "p113-tcr-lymphopenia": ["adverse-event", "Grade 3 or higher lymphopenia occurred in 100% of treated adults.", "tcrSafety"],
  "p113-tcr-leukopenia": ["adverse-event", "Grade 3 or higher leukopenia occurred in 92% of treated adults.", "tcrSafety"],
  "p113-tcr-neutropenia": ["adverse-event", "Grade 3 or higher neutropenia occurred in 83% of treated adults.", "tcrSafety"],
  "p113-tcr-anaemia": ["adverse-event", "Grade 3 or higher anaemia occurred in 83% of treated adults.", "tcrSafety"],
  "p113-tcr-hypophosphataemia": ["adverse-event", "Grade 3 or higher hypophosphataemia occurred in 75% of treated adults.", "tcrSafety"],
  "p113-tcr-thrombocytopenia": ["adverse-event", "Grade 3 or higher thrombocytopenia occurred in 67% of treated adults.", "tcrSafety"],
  "p113-tcr-febrile-neutropenia": ["adverse-event", "Grade 3 or higher febrile neutropenia occurred in 17% of treated adults.", "tcrSafety"],
  "p113-tcr-crs": ["adverse-event", "Five of 12 treated patients developed cytokine release syndrome. The authors reported no seizures, cerebral oedema or encephalopathy.", "tcrSafety"],
  "p113-tcr-crs-1": ["adverse-event", "Two patients had grade 1 cytokine release syndrome.", "tcrSafety"],
  "p113-tcr-crs-2": ["adverse-event", "One patient had grade 2 cytokine release syndrome.", "tcrSafety"],
  "p113-tcr-crs-3": ["adverse-event", "Two patients had grade 3 cytokine release syndrome.", "tcrSafety"],
  "p113-tcr-crs-start": ["adverse-event", "Time to onset of cytokine release syndrome had a median of 4 days.", "crs"],
  "p113-tcr-crs-duration": ["adverse-event", "Duration of cytokine release syndrome had a median of 10 days.", "crs"],
  "p113-tcr-delayed": ["adverse-event", "One patient developed signs consistent with delayed cytokine release syndrome on day 56.", "crs"],
  "p113-tcr-expansion": ["treatment-received", "Responders had higher median peak vector levels than nonresponders (106,174 versus 30,601 copies per microgram).", "marker", "Blood vector copy analysis"],
  "p113-tcr-threshold": ["treatment-received", "All six responders and one of six nonresponders exceeded the threshold chosen after the analysis.", "marker", "Blood vector copy analysis"],
  "p113-tcr-persistence": ["treatment-received", "Engineered T cells persisted for six months in all six responders and one of six nonresponders.", "marker", "Blood vector copy analysis"],

  "p113-net-two": ["treatment-received", "Fourteen of 20 patients received both doses.", "delay"],
  "p113-net-off": ["treatment-discontinuation", "Six patients stopped after one dose.", "delay"],
  "p113-net-progression": ["treatment-discontinuation", "Five of six patients who missed the second dose had clinical or radiographic progression.", "delay"],
  "p113-net-choice": ["treatment-discontinuation", "One patient chose to leave after a partial response and received liver radioembolisation eight months after treatment began.", "delay"],
  "p113-net-gap": ["treatment-received", "The median interval between doses was 80 weeks for the next six patients after the hold. The interval ranged from 70 to 85 weeks.", "delay"],
  "p113-net-orr": ["objective-response", "The overall response rate was 45% among 20 treated patients.", "net"],
  "p113-net-cr": ["complete-response", "The best response was complete response for 1 of 20 patients (5%).", "net"],
  "p113-net-pr": ["objective-response", "The best response was partial response for 8 of 20 patients (40%).", "net"],
  "p113-net-sd": ["clinical-progression", "The best response was stable disease for 8 of 20 patients (40%).", "net"],
  "p113-net-pd": ["clinical-progression", "The best response was progressive disease for 3 of 20 patients (15%).", "net"],
  "p113-net-pfs": ["progression-free-survival", "Median progression-free survival was 21 months. The lower confidence limit was 13.6 months and the upper limit was not reached.", "netTime"],
  "p113-net-os": ["overall-survival", "After median follow-up of 32 months, six patients had died and median overall survival had not been reached.", "netTime"],
  "p113-net-pfs-2": ["progression-free-survival", "2-year progression-free survival was estimated at 38%.", "units"],
  "p113-net-os-2": ["overall-survival", "2-year overall survival was estimated at 85%.", "netTime"],
  "p113-net-os-3": ["overall-survival", "3-year overall survival was estimated at 63%.", "netTime"],
  "p113-net-nonblood": ["adverse-event", "Fourteen patients had non-blood adverse events considered at least possibly related to treatment. All were grade 1 or 2. No renal toxicity was observed.", "netSafety"],
  "p113-net-wbc": ["adverse-event", "The paper reports grade 3 or 4 leukopenia in 2 of 19 patients after the first cycle. It resolved before the second cycle.", "nineteen"],
  "p113-net-hold": ["adverse-event", "Grade 4 blood toxicity in four of seven patients prompted a study hold. The protocol then halved the planned second dose. The grade 4 events resolved.", "hold"],
  "p113-net-platelets": ["adverse-event", "Four of the first seven patients to receive a second dose developed grade 4 thrombocytopenia.", "hold"],
  "p113-net-platelet-onset": ["adverse-event", "Severe thrombocytopenia began about four to six weeks after the second dose.", "hold"],
  "p113-net-platelet-duration": ["adverse-event", "Severe thrombocytopenia lasted 7 to 16 weeks.", "hold"],
  "p113-net-hb": ["adverse-event", "Two of four patients with grade 4 thrombocytopenia also developed grade 3 anaemia.", "hold"],
  "p113-net-anc": ["adverse-event", "Three of four patients with grade 4 thrombocytopenia also developed grade 3 or 4 neutropenia.", "hold"],
  "p113-net-prior": ["treatment-received", "None of the four patients with grade 4 toxicity had received prior cytotoxic therapy.", "hold"],
  "p113-net-marrow": ["adverse-event", "All patients receiving at least 1.44 Gy to marrow over two cycles within three months had grade 4 thrombocytopenia. The authors also describe severe neutropenia throughout that group. They report neither grade 4 thrombocytopenia nor neutropenia at or below 1.08 Gy.", "marrow"],
  "p113-net-marrow-follow": ["adverse-event", "One patient with low blood counts recovered after a normal marrow assessment. The study had seen no myelodysplastic syndrome at reporting.", "netSafety"],
  "p113-net-modified": ["objective-response", "Both illustrated patients had sustained partial responses after dose modification, with estimated marrow doses of 1.35 and 0.88 Gy.", "delay"],
  "p113-net-discussion": ["adverse-event", "The discussion describes severe leukopenia with prolonged thrombocytopenia in four of seven patients. The individual grades in the table differ.", "discrepancy"],
  "p113-net-course-1": ["clinical-progression", "Participant 1 had stable disease as the best response after two doses.", "netIndividual"],
  "p113-net-course-2": ["clinical-progression", "Participant 2 had stable disease as the best response after two doses.", "netIndividual"],
  "p113-net-grade-2-2": ["adverse-event", "Participant 2 had a maximum anaemia grade of 3.", "discrepancy"],
  "p113-net-grade-2-3": ["adverse-event", "Participant 2 had a maximum leukopenia grade of 4.", "discrepancy"],
  "p113-net-grade-2-4": ["adverse-event", "Participant 2 had a maximum thrombocytopenia grade of 4.", "discrepancy"],
  "p113-net-grade-2-5": ["adverse-event", "Participant 2 had a maximum neutropenia grade of 4.", "discrepancy"],
  "p113-net-course-3": ["objective-response", "Participant 3 had a partial response as the best response after two doses.", "netIndividual"],
  "p113-net-course-4": ["objective-response", "Participant 4 had a partial response as the best response after two doses.", "netIndividual"],
  "p113-net-course-5": ["complete-response", "Participant 5 had a complete response as the best response after two doses.", "netIndividual"],
  "p113-net-grade-5-3": ["adverse-event", "Participant 5 had a maximum leukopenia grade of 3.", "discrepancy"],
  "p113-net-grade-5-4": ["adverse-event", "Participant 5 had a maximum thrombocytopenia grade of 4.", "discrepancy"],
  "p113-net-grade-5-5": ["adverse-event", "Participant 5 had a maximum neutropenia grade of 3.", "discrepancy"],
  "p113-net-course-6": ["clinical-progression", "Participant 6 had stable disease as the best response after two doses.", "netIndividual"],
  "p113-net-grade-6-4": ["adverse-event", "Participant 6 had a maximum thrombocytopenia grade of 4.", "discrepancy"],
  "p113-net-course-7": ["clinical-progression", "Participant 7 had progressive disease as the best response after one dose.", "netIndividual"],
  "p113-net-course-8": ["objective-response", "Participant 8 had a partial response as the best response after two doses.", "netIndividual"],
  "p113-net-grade-8-2": ["adverse-event", "Participant 8 had a maximum anaemia grade of 3.", "discrepancy"],
  "p113-net-grade-8-3": ["adverse-event", "Participant 8 had a maximum leukopenia grade of 3.", "discrepancy"],
  "p113-net-grade-8-4": ["adverse-event", "Participant 8 had a maximum thrombocytopenia grade of 4.", "discrepancy"],
  "p113-net-grade-8-5": ["adverse-event", "Participant 8 had a maximum neutropenia grade of 3.", "discrepancy"],
  "p113-net-course-9": ["clinical-progression", "Participant 9 had progressive disease as the best response after one dose.", "netIndividual"],
  "p113-net-course-10": ["objective-response", "Participant 10 had a partial response as the best response after one dose.", "netIndividual"],
  "p113-net-course-11": ["clinical-progression", "Participant 11 had stable disease as the best response after two doses.", "netIndividual"],
  "p113-net-course-12": ["clinical-progression", "Participant 12 had stable disease as the best response after two doses.", "netIndividual"],
  "p113-net-course-13": ["objective-response", "Participant 13 had a partial response as the best response after two doses.", "netIndividual"],
  "p113-net-course-14": ["clinical-progression", "Participant 14 had stable disease as the best response after one dose.", "netIndividual"],
  "p113-net-course-15": ["clinical-progression", "Participant 15 had stable disease as the best response after one dose.", "netIndividual"],
  "p113-net-course-16": ["clinical-progression", "Participant 16 had stable disease as the best response after two doses.", "netIndividual"],
  "p113-net-course-17": ["objective-response", "Participant 17 had a partial response as the best response after two doses.", "netIndividual"],
  "p113-net-course-18": ["clinical-progression", "Participant 18 had progressive disease as the best response after one dose.", "netIndividual"],
  "p113-net-course-19": ["objective-response", "Participant 19 had a partial response as the best response after two doses.", "netIndividual"],
  "p113-net-course-20": ["objective-response", "Participant 20 had a partial response as the best response after two doses.", "netIndividual"],

  "p113-us-cycles": ["treatment-received", "Patients received a median of three cycles. Investigators attributed no progressive neurological deficits to ultrasound with microbubbles.", "device"],
  "p113-us-low": ["adverse-event", "There was no dose-limiting toxicity through 215 mg/m².", "dose"],
  "p113-us-dlt": ["adverse-event", "One of 12 patients at 260 mg/m² had dose-limiting grade 3 encephalopathy two hours after the first treatment.", "dose"],
  "p113-us-second": ["adverse-event", "Another patient developed grade 2 encephalopathy in cycle two. Both patients recovered and continued at lower doses.", "dose"],
  "p113-us-neuropathy": ["adverse-event", "One patient had persistent grade 2 neuropathy despite dose reduction to 215 mg/m².", "dose"],
  "p113-us-os": ["overall-survival", "Median overall survival from registration was 11 months in a post hoc analysis.", "survival"],
  "p113-us-pfs": ["progression-free-survival", "Median progression-free survival from registration was 2.9 months in a post hoc analysis.", "survival"],
  "p113-us-deaths": ["disease-specific-survival", "Ten of 17 treated patients died of disease progression.", "survival"],
  "p113-us-stop": ["treatment-discontinuation", "Most patients stopped because of progression. The authors identify patients 110 and 111 as exceptions.", "stopping"],
  "p113-us-anemia": ["adverse-event", "The study recorded anaemia in 15 patients, all at grade 1 or 2.", "teae"],
  "p113-us-headache": ["adverse-event", "The study recorded headache in 15 patients, all at grade 1 or 2.", "teae"],
  "p113-us-leukopenia-3": ["adverse-event", "The safety table reports grade 3 leukopenia in 5 patients (29.41%).", "teae"],
  "p113-us-leukopenia-4": ["adverse-event", "The safety table reports grade 4 leukopenia in 0 patients (0%).", "teae"],
  "p113-us-hypertension-3": ["adverse-event", "The safety table reports grade 3 hypertension in 5 patients (29.41%).", "teae"],
  "p113-us-hypertension-4": ["adverse-event", "The safety table reports grade 4 hypertension in 0 patients (0%).", "teae"],
  "p113-us-lymphopenia-3": ["adverse-event", "The safety table reports grade 3 lymphopenia in 3 patients (17.65%).", "teae"],
  "p113-us-lymphopenia-4": ["adverse-event", "The safety table reports grade 4 lymphopenia in 0 patients (0%).", "teae"],
  "p113-us-hyperglycemia": ["adverse-event", "The study recorded hyperglycaemia in 12 patients, all at grade 1 or 2.", "teae"],
  "p113-us-neutropenia-3": ["adverse-event", "The safety table reports grade 3 neutropenia in 7 patients (41.18%).", "teae"],
  "p113-us-neutropenia-4": ["adverse-event", "The safety table reports grade 4 neutropenia in 1 patient (5.88%).", "teae"],
  "p113-us-fatigue-3": ["adverse-event", "The safety table reports grade 3 fatigue in 1 patient (5.88%).", "teae"],
  "p113-us-fatigue-4": ["adverse-event", "The safety table reports grade 4 fatigue in 0 patients (0%).", "teae"],
  "p113-us-seizure-3": ["adverse-event", "The safety table reports grade 3 seizure in 3 patients (17.65%).", "teae"],
  "p113-us-seizure-4": ["adverse-event", "The safety table reports grade 4 seizure in 0 patients (0%).", "teae"],
  "p113-us-bradycardia": ["adverse-event", "The study recorded bradycardia in 8 patients, all at grade 1 or 2.", "teae"],
  "p113-us-alopecia": ["adverse-event", "The study recorded alopecia in 7 patients, all at grade 1 or 2.", "teae"],
  "p113-us-dysphasia-3": ["adverse-event", "The safety table reports grade 3 dysphasia in 1 patient (5.88%).", "teae"],
  "p113-us-dysphasia-4": ["adverse-event", "The safety table reports grade 4 dysphasia in 0 patients (0%).", "teae"],
  "p113-us-nausea": ["adverse-event", "The study recorded nausea in 7 patients, all at grade 1 or 2.", "teae"],
  "p113-us-alat-increased": ["adverse-event", "Six patients had increased alanine aminotransferase, all at grade 1 or 2.", "teae"],
  "p113-us-asat-increased": ["adverse-event", "Six patients had increased aspartate aminotransferase, all at grade 1 or 2.", "teae"],
  "p113-us-cns-abnormality-other": ["adverse-event", "Six patients had other central nervous system abnormalities, all at grade 1 or 2.", "teae"],
  "p113-us-thrombocytopenia": ["adverse-event", "The study recorded thrombocytopenia in 6 patients, all at grade 1 or 2.", "teae"],
  "p113-us-scalp-pain": ["adverse-event", "The study recorded scalp pain in 6 patients, all at grade 1 or 2.", "teae"],
  "p113-us-blurred-vision": ["adverse-event", "The study recorded blurred vision in 5 patients, all at grade 1 or 2.", "teae"],
  "p113-us-dysesthesia": ["adverse-event", "The study recorded dysaesthesia in 5 patients, all at grade 1 or 2.", "teae"],
  "p113-us-insomnia": ["adverse-event", "The study recorded insomnia in 4 patients, all at grade 1 or 2.", "teae"],
  "p113-us-muscle-weakness-upper-limb": ["adverse-event", "Four patients had upper limb weakness, all at grade 1 or 2.", "teae"],
  "p113-us-sinus-tachycardia": ["adverse-event", "The study recorded sinus tachycardia in 4 patients, all at grade 1 or 2.", "teae"],
  "p113-us-weight-loss": ["adverse-event", "The study recorded weight loss in 4 patients, all at grade 1 or 2.", "teae"],
  "p113-us-alkaline-phosphatase": ["adverse-event", "Three patients had increased alkaline phosphatase, all at grade 1 or 2.", "teae"],
  "p113-us-anorexia": ["adverse-event", "The study recorded anorexia in 3 patients, all at grade 1 or 2.", "teae"],
  "p113-us-dizziness": ["adverse-event", "The study recorded dizziness in 3 patients, all at grade 1 or 2.", "teae"],
  "p113-us-facial-muscle-weakness": ["adverse-event", "The study recorded facial muscle weakness in 3 patients, all at grade 1 or 2.", "teae"],
  "p113-us-arthralgia": ["adverse-event", "The study recorded arthralgia in 2 patients, all at grade 1 or 2.", "teae"],
  "p113-us-cognitive-disturbance": ["adverse-event", "The study recorded cognitive disturbance in 2 patients, all at grade 1 or 2.", "teae"],
  "p113-us-depression": ["adverse-event", "The study recorded depression in 2 patients, all at grade 1 or 2.", "teae"],
  "p113-us-dysarthria": ["adverse-event", "The study recorded dysarthria in 2 patients, all at grade 1 or 2.", "teae"],
  "p113-us-encephalopathy-3": ["adverse-event", "The safety table reports grade 3 encephalopathy in 1 patient (5.88%).", "teae"],
  "p113-us-encephalopathy-4": ["adverse-event", "The safety table reports grade 4 encephalopathy in 0 patients (0%).", "teae"],
  "p113-us-fever": ["adverse-event", "The study recorded fever in 2 patients, all at grade 1 or 2.", "teae"],
  "p113-us-hypercalcemia": ["adverse-event", "The study recorded hypercalcaemia in 2 patients, all at grade 1 or 2.", "teae"],
  "p113-us-hypokalemia": ["adverse-event", "The study recorded hypokalaemia in 2 patients, all at grade 1 or 2.", "teae"],
  "p113-us-hyponatremia": ["adverse-event", "The study recorded hyponatraemia in 2 patients, all at grade 1 or 2.", "teae"],
  "p113-us-hypophosphatemia": ["adverse-event", "The study recorded hypophosphataemia in 2 patients, all at grade 1 or 2.", "teae"],
  "p113-us-memory-impairment": ["adverse-event", "The study recorded memory impairment in 2 patients, all at grade 1 or 2.", "teae"],
  "p113-us-optic-nerve-disorder": ["adverse-event", "The study recorded optic nerve disorder in 2 patients, all at grade 1 or 2.", "teae"],
  "p113-us-paresthesia": ["adverse-event", "The study recorded paraesthesia in 2 patients, all at grade 1 or 2.", "teae"],
  "p113-us-somnolence": ["adverse-event", "The study recorded somnolence in 2 patients, all at grade 1 or 2.", "teae"],
  "p113-us-volume": ["treatment-received", "The median volume of brain showing enhancement after ultrasound was 11.9 mL.", "image", "Contrast-enhanced MRI"],
  "p113-us-delay": ["treatment-received", "One patient showed less enhancement when contrast administration was delayed to 69 minutes after ultrasound.", "image", "Contrast-enhanced MRI"],
  "p113-us-closure": ["treatment-received", "Enhancement diminished as the time to contrast injection increased. The investigators inferred that the barrier began closing within an hour.", "image", "Contrast-enhanced MRI"],
  "p113-us-ptx": ["treatment-received", "The mean paclitaxel concentration was 0.0373 µM without sonication and 0.1386 µM with sonication.", "delivery", "Drug concentration in paired brain biopsies"],
  "p113-us-ptx-ratio": ["treatment-received", "The mean paclitaxel brain-to-plasma ratio was 0.0485 without sonication and 0.1735 with sonication.", "delivery", "Drug concentration in paired brain biopsies"],
  "p113-us-cbd": ["treatment-received", "The mean carboplatin concentration was 0.9914 µM without sonication and 5.878 µM with sonication.", "carbo", "Drug concentration in paired brain biopsies"],
  "p113-us-cbd-ratio": ["treatment-received", "The mean carboplatin brain-to-plasma ratio was 0.0204 without sonication and 0.1177 with sonication.", "carbo", "Drug concentration in paired brain biopsies"],
  "p113-us-cbd-case": ["treatment-received", "In one patient, the mean carboplatin concentration was 0.88 µM without sonication and 8.21 µM with sonication.", "carbo", "Drug concentration in paired brain biopsies"],
  "p113-us-ptx-sites": ["treatment-received", "Mean paclitaxel concentrations in sonicated tissue did not differ significantly between biopsy sites (p = 0.9).", "delivery", "Drug concentration in paired brain biopsies"],
  "p113-us-paclitaxel-blood": ["treatment-received", "The paclitaxel analysis found no significant difference in haemoglobin content between sonicated and unsonicated samples.", "delivery", "Haemoglobin as a check on blood contamination"],
  "p113-us-carboplatin-blood": ["treatment-received", "The carboplatin analysis found no significant difference in haemoglobin content between sonicated and unsonicated samples.", "carbo", "Haemoglobin as a check on blood contamination"],
};

type Clinical = Extract<PaperResultInput, { endpoint: string }>;
export function appendPool113(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra: SliceAddition = { cohorts: [], bindings: [], claims: [], defeaters: [] };
  for (const [pmid, rows] of Object.entries(results)) {
    const study = studies[pmid];
    if (study.slice !== name) continue;
    extra.cohorts.push(...study.cohorts);
    const situation = { cancer: study.cancer };
    for (const row of rows as Clinical[]) {
      const result = row.id!;
      const [endpoint, statement, limit, assay] = readings[result];
      const strategy = row.cohort === "p113-us-carbo" ? "ultrasound-microbubbles-and-carboplatin" : study.strategy;
      const intervention: ResultBindingInput["intervention"] = row.cohort === "p113-tcr-enrolled"
        ? [] : [{ kind: "strategy", id: strategy }];
      const contrast = { intervention, comparator: [], assay };
      const id = result + "-claim";
      const applicability: Record<string, string> = {};
      if (row.subgroup) applicability.subgroup = limits[limit];
      if (row.analysis === "post-hoc") applicability.analysis = limits[limit];
      if (row.maturity?.final === false) applicability.immature = limits[limit];
      extra.bindings.push({ result, population: situation, ...contrast, comparatorKind: "none", endpoint });
      extra.claims.push({
        id, statement, situation, ...contrast, outcome: { endpoint, timeOrigin: row.timeOrigin },
        kind: row.endpointType === "safety" ? "safety" : "rate",
        evidence: [{
          result, direction: "supports", applicability,
          inference: row.groupBasis === "single-group" && limit !== "entry" ? "single-arm" : "rate-description",
        }],
      });
      extra.defeaters.push({
        id: id + "-no-control", target: { claim: id }, basis: { result },
        kind: "undercutting", status: "open",
        statement: "There was no concurrent treatment control. " + limits[limit],
      });
    }
  }
  if (!extra.cohorts.length) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
