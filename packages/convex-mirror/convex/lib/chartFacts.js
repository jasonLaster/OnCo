// Does a draft answer deal with each fact the question turns on? Word matching only: it can say a fact never comes up,
// never that it was handled well. Each concept pairs how charts write a fact with the plain words an answer may use.
import { drugsInText } from "./regimens.js";

// [name, how a chart writes it, how an answer may say it (defaults to the chart form)]
const CONCEPTS = [
  ["brain metastases", /\b(brain|cns|intracranial|leptomeningeal)\b/i],
  ["PD-L1", /\bpd-?l1\b/i],
  ["fitness (performance status)", /\b(ecog|karnofsky|performance status|fit for)\b/i, /\b(ecog|karnofsky|performance status|fit|fitness|well enough|strong enough|active)\b/i],
  ["liver function", /\b(bilirubin|alt|ast|alp|child.?pugh|cirrhosis|lfts?|liver (function|tests?|enzymes?))\b/i, /\b(bilirubin|cirrhosis|lfts?|child.?pugh|liver (function|tests?|enzymes?|problems?|disease|is working|results?))\b/i],
  ["kidney function", /\b(crcl|creatinine|renal|kidney|e?gfr \d+ ?ml)\b/i, /\b(crcl|creatinine|renal|kidneys?)\b/i],
  ["cancer limited to the liver", /\b(liver|hepatic)[- ](only|dominant|limited|confined)\b|\bconfined to the liver\b|\bno extrahepatic\b/i, /\b(liver|hepatic)[- ](only|dominant|limited|confined|directed)\b|\b(only|just|confined|limited)\b[^.]{0,25}\bliver\b/i],
  ["lymph nodes", /(\b[ycp]*|T[0-4x][a-d]?)N[1-3][a-c]?\b|\b(lymph )?nod(es?|al)\b/, /\bN[1-3][a-c]?\b|\b(lymph )?nod(es?|al)\b/i],
  ["cancer left after treatment", /\b(residual (disease|cancer|tumou?r|invasive|nod\w*)|rcb|ypT\w*|ypN\w*|non-?pcr)\b/i, /\b(residual|rcb|left (behind|after|at surgery|over)|remain(s|ed|ing)|cancer (was )?(still )?(found|there|left))\b/i],
  ["risk score", /\b(r-?ipi|ipi|flipi|mipi|imdc|gleason|grade group|oncotype|recurrence score)\b/i],
  ["how much cancer there is", /\b(low|high)[- ]volume\b|\bbulky\b|\bolig\w*/i],
  ["cell type", /\b(squamous|gcb|germinal[- ]cent(er|re)|abc|non-gcb|lobular|small[- ]cell|sarcomatoid)\b/i],
  ["booked or urgent date", /\b(tomorrow|today|next (week|month|monday|tuesday|wednesday|thursday|friday)|on monday|booked|scheduled|this week)\b/i, /\b(tomorrow|today|now|next (week|month)|(mon|tues|wednes|thurs|fri)day|booked|scheduled|before (the|your|that|any) (first |next )?(infusion|dose|appointment|cycle|treatment)|this week|call|days?|weeks?|delay|wait)\b/i],
  ["pending result", /\b(pending|awaiting|not (yet )?(back|resulted|reported)|sent on)\b/i, /\b(pending|await\w*|waiting|not (yet )?back|until|results?|comes? back)\b/i],
  ["failed or limited test", /\b(insufficient|failed (test|assay|sample|biopsy|sequencing|ngs|qc|quality)|(test|assay|sample|biopsy|sequencing|ngs|panel) failed|quantity not sufficient|qns|low (tumou?r )?cellularity|dna[- ]only|limited panel|not (sent|ordered|done|tested))\b/i, /\b(insufficient|failed|repeat|retest\w*|re-?biops\w*|new (biopsy|sample|test)|limited|missed?|incomplete|missing|not (been )?(sent|ordered|done|tested)|hasn['’]t been)\b/i],
  ["heart or artery history", /\b(nstemi|stemi|mi|stent|infarct\w*|stroke|tia|lvef|ejection|heart|cardiac|coronary|angina|atrial)\b/i, /\b(heart|cardi\w*|stroke|stent|arter\w*|lvef|ejection)\b/i],
  ["blood pressure", /\b(hypertens\w*|blood pressure|bp \d+)\b/i, /\b(hypertens\w*|blood pressure)\b/i],
  ["lung inflammation", /\b(pneumonitis|ild|interstitial|fibrosis|fibrotic)\b/i, /\b(pneumonitis|ild|interstitial|fibro\w*|scar\w*|lung (inflammation|damage|disease|problems?))\b/i],
  ["nerve damage", /\b(neuropath\w*|numb\w*|tingling)\b/i, /\b(neuropath\w*|numb\w*|tingling|nerves?)\b/i],
  ["diabetes or blood sugar", /\b(diabet\w*|hba1c|a1c|glucose|insulin|metformin|\w*gliflozin)\b/i, /\b(diabet\w*|hba1c|a1c|glucose|insulin|sugar)\b/i],
  ["family history or inherited risk", /\b(family history|father|mother|sister|brother|germline|lynch|hereditary)\b/i, /\b(famil\w*|father|mother|sister|brother|germline|lynch|inherit\w*|genetic (counsel\w*|test\w*))\b/i],
  ["fertility or pregnancy", /\b(fertil\w*|pregnan\w*|breastfeeding)\b/i],
  ["bone metastases", /\bbone (met\w*|lesions?|spots?)\b/i, /\b(bones?|spots?)\b/i],
  ["smoking history", /\b(never[- ]smok\w*|smok\w*|pack[- ]years?)\b/i, /\bsmok\w*/i],
];
// Gene and marker names are written the same way in charts and answers, so look for the name itself.
const MARKERS = /\b(EGFR|ALK|ROS1|RET|MET|BRAF|KRAS|NRAS|NTRK\d?|HER2|ERBB2|FGFR\d?|IDH\d|PIK3CA|AKT1|PTEN|ESR1|TP53|BRCA[12]?|PALB2|MMR|MSI|TMB|HLA|T315I|FLT3|NPM1|MYC|BCL-?2|del ?\(?17p\)?|IGHV|CLDN18|PSMA|DPYD|UGT1A1)\b/g;
const MARKER_WORDS = {
  TP53: /\b(tp53|17p)/i, DEL17P: /\b(17p|tp53)/i, BRCA: /\bbrca/i, BRCA1: /\bbrca/i, BRCA2: /\bbrca/i, MMR: /\bd?p?mmr\b|\bmsi|mismatch/i, MSI: /\bmsi|\bd?p?mmr\b|microsatellite/i, ERBB2: /\b(erbb2|her2)/i, HER2: /\b(erbb2|her2)/i,
};
// Everyday medicines a person already takes. An answer should name each one that is a key fact, or its plain class name.
const MEDICINES = [
  [/\b\w+statin\b/gi, "statin"], [/\b\w{3,}(?:pril|sartan)\b/gi, "blood pressure (medicine|drug|pill|tablet)"], [/\b\w{3,}(?:olol|dipine)\b/gi, "blood pressure (medicine|drug|pill|tablet)|beta.?blocker"],
  [/\b\w+gliflozin\b/gi, "sglt2"], [/\bmetformin\b/gi, ""], [/\b(?:aspirin|clopidogrel|ticagrelor|prasugrel)\b/gi, "antiplatelet"], [/\b(?:warfarin|\w+xaban|dabigatran|enoxaparin)\b/gi, "blood.?thinner|anticoag"],
  [/\b\w+(?:prazole)\b/gi, "acid (reducer|medicine|blocker)|proton.?pump"], [/\b(?:\w+conazole|clarithromycin|rifampin|phenytoin|carbamazepine|amiodarone|digoxin|levothyroxine)\b/gi, ""],
];
const NOISE = new Set("with without from that this than have been were patients patient disease cancer stage years year prior after before male female diagnosed newly noted report date status positive negative history current plan treatment therapy started completed".split(" "));
const stem = w => w.slice(0, 6);
const contentWords = s => [...new Set(String(s).toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3 && !/^\d+$/.test(w) && !NOISE.has(w)))];

/** The parts of one chart fact a draft never mentions. `null` when the fact holds nothing this can look for. */
export function missingFrom(fact, draft) {
  const missing = [];
  let known = 0;
  for (const [name, inChart, inAnswer = inChart] of CONCEPTS) {
    if (!inChart.test(fact)) continue;
    known++;
    if (!inAnswer.test(draft)) missing.push(name);
  }
  for (const m of new Set([...String(fact).matchAll(MARKERS)].map(x => x[0].toUpperCase().replace(/[\s()-]/g, "")))) {
    known++;
    const re = MARKER_WORDS[m] ?? new RegExp("\\b" + m.replace("BCL2", "BCL-?2"), "i");
    if (!re.test(draft)) missing.push(m);
  }
  const said = new Set(drugsInText(draft));
  for (const d of drugsInText(fact)) {
    known++;
    if (!said.has(d)) missing.push(d);
  }
  for (const [re, said] of MEDICINES) for (const m of new Set((String(fact).match(re) ?? []).map(x => x.toLowerCase()))) {
    known++;
    if (!new RegExp("\\b(" + m + (said ? "|" + said : "") + ")", "i").test(draft)) missing.push(m);
  }
  if (known) return missing;
  const want = contentWords(fact);
  if (!want.length) return null;
  const have = new Set(contentWords(draft).map(stem));
  return want.some(w => have.has(stem(w))) ? [] : [want.slice(0, 4).join(" ")];
}

export function chartFactCoverage(facts, draft) {
  const uncovered = [];
  const covered = [];
  const notCheckable = [];
  for (const fact of facts) {
    const missing = missingFrom(fact, draft);
    if (missing === null) notCheckable.push(fact);
    else if (missing.length) uncovered.push({ fact, notMentioned: missing });
    else covered.push(fact);
  }
  return { uncovered, covered, notCheckable };
}
