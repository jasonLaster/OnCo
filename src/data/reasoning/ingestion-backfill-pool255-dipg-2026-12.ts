import batch from "../paper-results-fulltext-pool255-dipg-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the PMC XML before parsing.
// PMC2989604  226ee2e5abd0cffa510dd21d850430471e4c0fe4ed7e7af984ab7a3ad5011535
// PMC12965641 4eaf64bbbd1723b40986960e32737dd464267a4b384d037653817dcf2c723705
const slice = "glioblastoma-mgmt";

export const pool255 = definePool({
  pool: 255, results: batch, prefix: "p255-",
  additions: {
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        // Donation and tissue quality have no matching treatment endpoint. Leave these results on the paper.
        { id: "p255-dx", n: 3, overlapsWith: ["p255-autopsy"], description: "Children with tissue collected at diagnosis, two also at autopsy." },
        { id: "p255-autopsy", n: 38, description: "Children with pontine glioma who underwent autopsy, including five before study activation." },
        { id: "p255-normal", n: 33, containedIn: "p255-autopsy", description: "Autopsies with normal brain tissue available for analysis." },
        { id: "p255-prospective", n: 33, containedIn: "p255-autopsy", description: "Autopsies during the study period, irrespective of where children received treatment." },
        { id: "p255-external", n: 12, containedIn: "p255-prospective", description: "Autopsies during the study period in children treated elsewhere." },
        { id: "p255-consent", n: 53, overlapsWith: ["p255-prospective"], description: "Deaths after progression in children treated at the coordinating centre during the study period." },
        { id: "p255-unsought", n: 11, containedIn: "p255-consent", description: "Families at the coordinating centre who were not asked about autopsy." },
        // Reuse the treated arm C cohort. Repeated infusions, episodes and scans are not additional patients.
        { id: "p255-tian", n: 16, containedIn: "p48-bc-treated", description: "Treated arm C patients who met the criteria for tumour inflammation-associated neurotoxicity (TIAN)." },
        { id: "p255-continued", n: 11, containedIn: "p255-tian", description: "Patients with early TIAN who received further infusions after the first two courses." },
        { id: "p255-steroids", n: 7, containedIn: "p255-tian", description: "Patients with TIAN who received dexamethasone." },
        { id: "p255-scanned", n: 4, containedIn: "p255-tian", description: "Patients who had an additional head CT within two days of meeting TIAN criteria." },
        { id: "p255-headache", containedIn: "p48-bc-treated", description: "Patients with new or worsened headache after infusion, whether or not they met TIAN criteria. Only episode counts are given." },
      ],
    },
  },
  designs: {
    arm: { slice, population: { cancer: "dipg-dmg" }, intervention: ["scri-carb7h3"], comparatorKind: "none",
      regimen: "BrainChild-03 arm C, repeated ventricular infusions for pontine glioma" },
  },
  rules: {
    uncontrolled: { when: () => true, note: "This retrospective review had no comparison group. " },
  },
  limits: {
    people: "The researchers applied the criteria after treatment. Other causes of symptoms can be hard to distinguish from tumour inflammation.",
    doses: "Patients could contribute several infusions. The share of infusions followed by symptoms differs from the chance that a patient ever had them.",
    events: "A patient could have several episodes. The authors could rarely establish the mechanism from the records.",
    timing: "Staff checked symptoms twice weekly early on and around each infusion later. The review covered at most ten months of treatment.",
    recurrence: "Only patients who continued infusions could be assessed for recurrence. The report does not attribute stopping treatment to these symptoms.",
    care: "The records describe care given for symptoms. They cannot establish whether a particular treatment helped.",
    headache: "The time starts at infusion, even if symptoms began later. The authors did not restrict this measure to headaches meeting the neurotoxicity criteria.",
    imaging: "Extra scans were ordered for clinical concerns. Routine scans rarely coincided with symptoms, so these findings cannot be generalised to all episodes.",
  },
  readings: [
    ["patients", "arm", "adverse-event", "people", "In the review of BrainChild-03, 16 of 21 treated patients met criteria for tumour inflammation-associated neurotoxicity at least once."],
    ["infusions", "arm", "adverse-event", "doses", "Symptoms met the criteria for tumour inflammation-associated neurotoxicity after 49 of 152 infusions reviewed."],
    ["grade-1", "arm", "adverse-event", "doses", "Grade 1 neurotoxicity followed 34 of 152 reviewed infusions."],
    ["grade-2", "arm", "adverse-event", "doses", "Grade 2 neurotoxicity followed 14 of 152 reviewed infusions."],
    ["grade-3", "arm", "adverse-event", "doses", "Grade 3 neurotoxicity followed 1 of 152 reviewed infusions."],
    ["headache-fever", "arm", "adverse-event", "events", "The review classified 25 of 49 neurotoxicity episodes as headache with fever."],
    ["neuro-headache", "arm", "adverse-event", "events", "The review classified 15 of 49 neurotoxicity episodes as neurological changes with headache."],
    ["all-symptoms", "arm", "adverse-event", "events", "Neurological changes, headache and fever occurred together in 6 of 49 neurotoxicity episodes."],
    ["neuro-no-fever", "arm", "adverse-event", "events", "The review classified 3 of 49 neurotoxicity episodes as neurological changes without fever."],
    ["worse", "arm", "adverse-event", "events", "Existing neurological symptoms worsened in 13 of 49 neurotoxicity episodes."],
    ["headaches", "arm", "adverse-event", "events", "Of 98 headache episodes, 46 met the criteria for tumour inflammation-associated neurotoxicity."],
    ["diversion", "arm", "adverse-event", "people", "Of 16 patients who met the neurotoxicity criteria, 1 needed a procedure to drain fluid from around the brain."],
    ["onset", "arm", "adverse-event", "timing", "All 16 affected patients first met the neurotoxicity criteria during the first eight weeks."],
    ["peak-1", "arm", "adverse-event", "timing", "The highest grade of neurotoxicity occurred in the first course for 1 of 16 affected patients."],
    ["peak-2", "arm", "adverse-event", "timing", "The highest grade of neurotoxicity occurred in the second course for 15 of 16 affected patients."],
    ["resolution", "arm", "adverse-event", "timing", "The median time from the start of neurotoxicity symptoms until they resolved was under 24 hours."],
    ["no-further", "arm", "adverse-event", "recurrence", "Of 16 patients with early neurotoxicity, 5 had no further infusions after the initial observation period."],
    ["recurrence", "arm", "adverse-event", "recurrence", "Of 11 patients who continued infusions after early neurotoxicity, 7 had another episode."],
    ["dexamethasone", "arm", "adverse-event", "care", "Of 16 patients with neurotoxicity, 7 received the steroid dexamethasone."],
    ["dex-headache", "arm", "adverse-event", "care", "Of 7 patients with neurotoxicity who received dexamethasone, 5 received it for headache."],
    ["dex-neuro", "arm", "adverse-event", "care", "Of 7 patients with neurotoxicity who received dexamethasone, 2 received it for a sudden worsening of neurological symptoms."],
    ["admission", "arm", "adverse-event", "care", "Of 16 patients with neurotoxicity, 6 received hospital care as inpatients for headache."],
    ["headache-time", "arm", "adverse-event", "headache", "For new or worsened headaches, the median time from infusion to relief was 2 days."],
    ["ct", "arm", "adverse-event", "imaging", "Of 16 patients with neurotoxicity, 4 had an extra head CT within 48 hours of meeting the criteria."],
    ["hydrocephalus", "arm", "adverse-event", "imaging", "Of 4 extra head CT scans, 1 showed worsening fluid build-up in the brain."],
  ],
});
