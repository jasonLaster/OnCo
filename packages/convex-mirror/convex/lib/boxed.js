// Boxed warnings for a regimen, one short line per drug. These never depend on the chart: a filter that waits for a chart
// fact would drop enfortumab vedotin's fatal skin reactions for someone with no rash. Two kinds do wait for one, because
// they cannot apply to everyone: harm in pregnancy, and bleeding with warfarin.
import { BOXED_WARNINGS, NO_BOXED_WARNING } from "./boxedWarnings.js";

// Two levels of urgency, never blurred into "the same day": 911 for signs that cannot wait, and a call to the team right
// away, day or night, for the rest.
// Cisplatin: US labels differ. The newer format boxes kidney damage, nerve damage, vomiting and low blood counts. Some
// older-format labels still on sale box allergic reactions too, which the newer format lists under other warnings.
// Severe rash: labels say to contact the team at once. A blistering or peeling rash that spreads can be Stevens-Johnson
// syndrome, which the NHS treats as an emergency (nhs.uk/conditions/stevens-johnson-syndrome), so it goes to the first level.
const E911 = "call 911 or your local emergency number for ";
const TEAM = "call the team right away, day or night, for ";
// topic: [plain name, what to do, words that show an answer covers it, chart fact it waits for, chart fact that rules it
// out]. Ivosidenib's boxed warning is for people with AML or MDS, so a bile duct cancer in the chart drops it.
const TOPICS = {
  skin: ["severe skin reactions", E911 + "a severe, spreading, blistering or peeling rash, especially with painful mouth or eye sores, and " + TEAM + "a mild new rash", /stevens|\bsjs\b|\bten\b|rash|blister|peeling|skin (reaction|toxic|damage|problem)/i],
  lung: ["lung inflammation or damage", TEAM + "a new cough or mild breathlessness, and " + E911 + "severe breathlessness", /pneumonitis|\bild\b|interstitial|lung (inflam|scar|damage|toxic|problem)|breathless|short(ness)? of breath|new cough/i],
  cytokine: ["cytokine release syndrome", TEAM + "a fever after a dose, and " + E911 + "fainting or trouble breathing", /cytokine|\bcrs\b/i],
  "nerve-brain": ["serious nerve or brain effects", E911 + "new confusion, sudden trouble speaking or a seizure", /neurotox|\bicans\b|confus|seizure|trouble speaking|brain (effect|toxic)/i],
  liver: ["severe liver damage", "have liver blood tests, and " + TEAM + "yellow skin or dark urine", /hepato|liver (damage|failure|injury|toxic|problem|test|blood|function|enzyme)|yellow(ing)? (skin|eyes)|jaundice/i],
  perfusion: ["bleeding, liver injury and clots around the liver procedure", "ask about the center's experience and which medicines to stop first", /(perfusion|procedure|php)[^.]{0,120}(bleed|clot|injur|risk)|(bleed|clot)[^.]{0,80}(perfusion|procedure|php)/i],
  artery: ["blocked arteries, heart attack and stroke", E911 + "chest pain, sudden weakness or sudden trouble speaking", /arter(y|ies|ial)|heart attack|stroke|infarct/i],
  clots: ["blood clots", E911 + "chest pain or sudden breathlessness, and " + TEAM + "leg swelling", /clot|thrombo|embol|\bvte\b|\bdvt\b/i],
  heart: ["heart damage or heart failure", "have heart checks, " + TEAM + "swelling or milder breathlessness, and " + E911 + "chest pain or severe breathlessness", /heart (failure|damage|function|scan|muscle|check|problem|ultrasound)|cardiomyopathy|cardiotox|\blvef\b|ejection|echo(cardio)?\b/i],
  rhythm: ["dangerous heart rhythm", "have an ECG and blood salts checked before starting, and " + E911 + "fainting", /\bqt|\becg\b|\bekg\b|heart rhythm|arrhythm/i],
  infusion: ["severe allergic or infusion reactions", "tell staff at once about trouble breathing, swelling or faintness during a dose, and " + E911 + "these signs at home", /allerg|anaphyl|hypersens|infusion[- ](related )?reaction|reactions? (during|to) (the |an )?(infusion|drip)/i],
  "hepatitis-b": ["hepatitis B flaring up", "be tested for hepatitis B before the first dose", /hepatitis b|\bhbv\b|hbsag/i],
  "brain-infection": ["a rare fatal brain infection (PML)", E911 + "sudden confusion, weakness or vision loss, and " + TEAM + "changes that build slowly", /\bpml\b|leukoenceph|brain infection/i],
  dpd: ["fatal reactions in people who cannot break the drug down", "ask for DPYD testing before the first dose", /dpyd|\bdpd\b|dihydropyrimidine/i],
  "low-counts": ["very low blood counts and fatal infection", TEAM + "any fever", /fever|neutropen|low (white|blood)|blood counts?|infection/i],
  bowel: ["severe diarrhea or bowel damage", TEAM + "diarrhea that does not settle or severe belly pain", /diarrh|colitis|perforat/i],
  differentiation: ["differentiation syndrome", TEAM + "fever, swelling or milder breathlessness, and " + E911 + "severe breathlessness", /differentiation/i, null, /cholangio|bile duct|glioma|chondrosarcoma/i],
  eyes: ["serious eye damage", "have eye exams and report blurred vision or eye pain", /\beyes?\b|vision|ocular|cornea/i],
  nerves: ["nerve damage", "report numbness, tingling or trouble walking before the next dose", /neuropath|numb|tingl|nerve damage/i],
  "bladder-kidney": ["kidney or bladder damage", "have kidney blood tests and report blood in the urine", /kidney|renal|bladder|creatinine|urine/i],
  pregnancy: ["harm to an unborn baby", "use reliable contraception and test for pregnancy first", /pregnan|contracep|unborn/i, /pregnan|fertil|childbearing|breastfeed|\b(1[2-9]|2\d|3\d|4\d)[ -]?(f\b|y(ears?)?[ -]?o(ld)?[ -]*(f\b|female|woman))/i],
  warfarin: ["bleeding when taken with warfarin", "tell the team about warfarin before starting", /warfarin|blood.?thinner|\binr\b/i, /warfarin|coumadin|vitamin k antag/i],
};
const join = list => (list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list.at(-1));
const READ = new Set([...Object.keys(BOXED_WARNINGS), ...NO_BOXED_WARNING]);

/** One entry per drug with a boxed warning that applies. `missing` lists what `draft` never mentions. */
export function boxedFor(drugs, factors = [], draft = "") {
  return drugs.filter(d => BOXED_WARNINGS[d]).map(drug => {
    const label = BOXED_WARNINGS[drug];
    const warnings = label.warnings.filter(w => { const [, , , waits, never] = TOPICS[w.topic]; return (!waits || factors.some(f => waits.test(f))) && !(never && factors.some(f => never.test(f))); });
    return {
      drug, line: "Boxed warning: " + join(warnings.map(w => TOPICS[w.topic][0])) + ". Action: " + join(warnings.map(w => TOPICS[w.topic][1])) + ".",
      quotes: warnings.slice(0, 4).map(w => w.quote), url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=" + label.setid, effective: label.effective,
      missing: warnings.filter(w => !TOPICS[w.topic][2].test(draft)).map(w => TOPICS[w.topic][0]), applies: warnings.length,
    };
  }).filter(b => b.applies).map(({ applies: _applies, ...b }) => b);
}
/** Drugs whose current label has not been read for boxed warnings. Never treat these as having none. */
export const boxedNotRead = drugs => drugs.filter(d => !READ.has(d));
/** True when any drug in `drugs` has a boxed warning on `topic` (e.g. "skin"). */
export const hasBoxedTopic = (drugs, topic) => drugs.some(d => BOXED_WARNINGS[d]?.warnings.some(w => w.topic === topic));
export const BOXED_TOPICS = TOPICS;
