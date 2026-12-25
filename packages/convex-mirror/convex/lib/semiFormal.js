// The three evidence-check tools behind /mcp: get_clinical_dossier, check_trial_fit_and_safety, verify_argument.
// Pure and deterministic: no model call, no Convex context. Reads go through a small `db` adapter (see DB below), so
// convex/agent.js and the local server scripts/semiformal-mcp/server.ts run exactly the same logic.
//
// What these tools may conclude is deliberately narrow. They match words, identifiers and stored rows. They never
// decide eligibility, and a check that finds nothing is reported as "not found here", never as "safe" or "not shown".
//
// DB: findTrials(text) -> trials; trial(id) -> trial|null; trialByNct(nct) -> trial|null; paper(pmid) -> paper|null;
//     papersOfTrial(trial) -> papers; findPapers({text, drug, cancer}) -> papers; results(pmid) -> rows;
//     objections(pmids, rows) -> [{id, claim, statement, result}]
import { boxedFor, boxedNotRead, hasBoxedTopic } from "./boxed.js";
import { chartFactCoverage } from "./chartFacts.js";
import { classifyTrialMatch, normalizeEntityName, TRIAL_MATCH_TIER } from "./entitySearch.js";
import { LABEL_RULE_GATES } from "./labelRuleGates.js";
import { drugsInText, expandRegimen } from "./regimens.js";
import { SAFETY_GATES } from "./safetyGates.js";

export const COVERAGE_WARNING =
  "OnCo silence is not a negative finding. A missing trial, endpoint, subgroup or safety warning means OnCo has not extracted it. " +
  "Never write that something was not shown, not studied or is safe because it is absent here. Check the paper's abstract or the registry first.";
export const FIT_NOTE =
  "A trial exclusion means people like this were not studied. It is not a ban on treatment. Entry rules here are matched by topic, so read each quote and compare the numbers yourself.";

const uniq = list => [...new Set(list)];
const clip = (s, n) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n).replace(/\s\S*$/, "") + "…" : t; };
const setidUrl = id => "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=" + id;

// ---------- identity ----------

const NCT_RE = /NCT[\s-]?(\d{8})(?!\d)/gi;
const PMID_RE = /(?:PMIDs?|PubMed(?:\s+ID)?)[\s:#(\[]*(\d{6,9}(?:(?:\s*[,;/&]\s*(?:and\s+)?|\s+and\s+)\d{6,9})*)(?!\d)|pubmed\.ncbi\.nlm\.nih\.gov\/(\d{6,9})/gi;

/** Every PMID and NCT number written in a text. */
export function citedIds(text) {
  const t = String(text ?? "");
  const pmids = [...t.matchAll(PMID_RE)].flatMap(m => (m[1] ?? m[2]).match(/\d{6,9}/g) ?? []);
  return { pmids: uniq(pmids), ncts: uniq([...t.matchAll(NCT_RE)].map(m => "NCT" + m[1])) };
}

const nameParts = trial => [trial.name, ...(trial.aka ?? [])].flatMap(n => [n, ...String(n).split(/\s*[/(),]\s*/)]).map(normalizeEntityName).filter(Boolean);
const STOP = /\b(trial|study|phase|the|protocol|regimen|results?|update)\b/gi;

/**
 * Keep only trials whose own name, alias, id or NCT number is what was asked for, on whole words. LAURA never returns
 * FLAURA, CLL13 never returns CLL14. An exact name beats a name that merely contains the words.
 */
export function resolveTrials(query, candidates) {
  const text = String(query ?? "").replace(NCT_RE, " ").replace(PMID_RE, " ").replace(STOP, " ").replace(/[()]/g, " ").trim();
  if (!text) return [];
  const wanted = normalizeEntityName(text);
  const scored = candidates.map(trial => {
    const parts = nameParts(trial);
    let tier = parts.includes(wanted) ? TRIAL_MATCH_TIER.EXACT : classifyTrialMatch({ entityId: trial.id, name: trial.name, nctId: trial.nct }, text);
    // "CHOPIN uveal melanoma": the asked text contains one of the trial's whole names.
    if (tier < TRIAL_MATCH_TIER.WORD && parts.some(p => p.length >= 4 && (" " + wanted + " ").includes(" " + p + " "))) tier = TRIAL_MATCH_TIER.WORD;
    return { trial, tier };
  }).filter(x => x.tier >= TRIAL_MATCH_TIER.WORD);
  const best = Math.max(0, ...scored.map(x => x.tier));
  return scored.filter(x => x.tier === best).map(x => x.trial).slice(0, 3);
}

/** A report belongs to a trial when it is linked to that trial alone, is its key paper, or names it in the title. */
export function reportsOwnTrial(paper, trial) {
  const links = paper.trials ?? [];
  if (links.length <= 1 || (trial.keyPapers ?? []).includes(paper.id)) return true;
  const title = " " + normalizeEntityName(paper.name) + " ";
  return nameParts(trial).some(p => p.length >= 4 && title.includes(" " + p + " "));
}

async function resolveAnchors(db, { trial, pmid }) {
  const asked = citedIds(trial);
  const pmids = uniq([...(pmid ? [pmid] : []), ...asked.pmids]);
  const trials = [];
  for (const nct of asked.ncts) { const t = await db.trialByNct(nct); if (t) trials.push(t); }
  if (trial && !trials.length) trials.push(...resolveTrials(trial, await db.findTrials(trial)));
  // Search rows are thin. Read the full record of each trial that matched.
  for (const [i, t] of trials.entries()) trials[i] = (await db.trial(t.id)) ?? t;
  const anchors = (await Promise.all(pmids.map(id => db.paper(id)))).filter(Boolean);
  // A PMID on its own brings in its trial only when the paper reports that one trial.
  if (!trials.length) {
    for (const p of anchors) {
      if (p.trials?.length === 1) { const t = await db.trial(p.trials[0]); if (t && !trials.some(x => x.id === t.id)) trials.push(t); }
    }
  }
  const own = new Map(anchors.map(p => [p.pmid, p]));
  const related = new Map();
  for (const t of trials) {
    for (const p of await db.papersOfTrial(t)) {
      if (!p.pmid || own.has(p.pmid)) continue;
      (reportsOwnTrial(p, t) ? own : related).set(p.pmid, p);
    }
  }
  for (const id of own.keys()) related.delete(id);
  return {
    trials, reports: [...own.values()].sort((a, b) => (b.year ?? 0) - (a.year ?? 0)),
    related: [...related.values()], notInOnco: pmids.filter(id => !own.has(id)),
    unresolvedTrial: trial && !trials.length ? trial : undefined,
  };
}

// ---------- topics: how a chart fact meets a rule ----------

const TOPICS = {
  "kidney function": /\b(renal|kidney|crcl|creatinine|egfr ?\d|clcr)\b/i,
  "liver function": /\b(hepatic (impair|insuff|function)|liver (function|disease|impair)|bilirubin|child.?pugh|alt|ast|cirrhosis)\b/i,
  "heart and arteries": /\b(cardiac|cardiovascular|arterial|stroke|infarct\w*|mi|nstemi|stemi|stent|angina|heart|lvef|ejection|coronary|ischa?emi\w*|vascular event|tia)\b/i,
  "lung inflammation": /\b(pneumonitis|ild|interstitial|pulmonary fibrosis|lung (fibrosis|inflammation)|basilar fibro\w*)\b/i,
  "neuropathy": /\b(neuropath\w*|numbness|tingling)\b/i,
  "diabetes and glucose": /\b(diabet\w*|hba1c|a1c|glucose|insulin|hyperglyc\w*)\b/i,
  "TP53 or del(17p)": /\b(tp53|17p\w*|p53)\b|del\s?\(?17p/i,
  "brain metastases": /\b(brain|cns|central nervous system|cerebral|leptomeningeal|meningeal)\b/i,
  "hepatitis B": /\b(hepatitis b|hbv|hbsag)\b/i,
  "autoimmune disease": /\bautoimmun\w*/i,
  "HLA type": /\bhla\b/i,
  "time since chemoradiation": /\b(chemoradi\w*|chemo-radi\w*|crt|thoracic radiat\w*)\b/i,
  "anticoagulation": /\b(anticoag\w*|warfarin|apixaban|rivaroxaban|heparin)\b/i,
  "pregnancy": /\b(pregnan\w*|breastfeeding)\b/i,
  "performance status": /\b(ecog|performance status|karnofsky)\b/i,
  "bowel or clotting risk": /\b(perforation|fistula|thrombo\w*|embol\w*)\b/i,
  "prior checkpoint inhibitor": /\b(prior|previous\w*|received|progress\w*)\b[^.]{0,60}\b(pd-?\(?l?\)?-?1\w*|checkpoint|pembrolizumab|nivolumab|durvalumab|atezolizumab)/i,
  "prior systemic treatment": /\b(prior|previous\w*|no)\b[^.]{0,30}\b(systemic|chemotherap\w*|lines?|therap(y|ies))\b/i,
  "EGFR": /\begfr\b(?! ?\d)/i, "ALK": /\balk\b/i, "PIK3CA pathway": /\b(pik3ca|akt1|pten)\b/i, "FGFR2": /\bfgfr2?\b/i, "BRCA": /\bbrca/i,
  "HER2": /\bher2\b/i, "MMR or MSI": /\b(d?mmr|msi(-h)?|microsatellite|mismatch repair|mlh1)\b/i, "bone metastases": /\bbone (met\w*|lesions?|spots?)\b/i,
  "disease volume": /\b(low|high)[- ]volume\b|chaarted/i,
};

/** "No history of stroke" must not trigger a stroke rule, and the EGFR gene must not trigger an eGFR kidney rule. */
export const affirmed = fact => String(fact).replace(/\b(no|without|denies|negative for|never had)\b(?! longer)[^.;,]*/gi, " ");
const topicsOf = text => Object.keys(TOPICS).filter(name => TOPICS[name].test(text));

function matchRules(trial, factors, limit = 8) {
  const rules = (trial.entryRules ?? []).filter(r => ["checked", "quoted"].includes(r.trust) && r.source?.quote);
  const byTopic = factors.map(f => [f, topicsOf(affirmed(f))]);
  const matched = [];
  for (const r of rules) {
    const topics = topicsOf(r.source.quote);
    const hits = byTopic.filter(([, ts]) => ts.some(t => topics.includes(t)));
    if (!hits.length) continue;
    matched.push({
      trial: trial.name, nct: trial.nct, stated: r.statedAs, topics: topics.filter(t => hits.some(([, ts]) => ts.includes(t))),
      quote: clip(r.source.quote, 700), chartFacts: hits.map(([f]) => f).slice(0, 3),
    });
  }
  matched.sort((a, b) => Number(b.stated === "excluded") - Number(a.stated === "excluded") || b.topics.length - a.topics.length);
  return { total: rules.length, matched: matched.slice(0, limit), more: Math.max(0, matched.length - limit) };
}

// ---------- safety ----------

// A step that can prevent a death at the first dose, or decides whether the drug can be used at all, is always raised.
const ALWAYS_RAISE = new Set(["dpyd-before-fluoropyrimidine", "hbv-screen", "tls-prophylaxis", "hla-a0201-test", "arterial-events-boxed"]);
// Every other step that applies to all users of a drug is raised only when the chart gives this person a reason.
const CHART_REASON = {
  "ketoacidosis-urgent": /diabet|hba1c|glucose|insulin|metformin|gliflozin/i, "glucose-before-start": /diabet|hba1c|glucose|insulin|metformin|gliflozin/i,
  "lvef-baseline": /heart|cardi|infarct|\bmi\b|nstemi|stemi|stent|coronary|lvef|ejection|doxorubicin|epirubicin|anthracycline/i,
  "ild-boxed": /pneumonitis|\bild\b|interstitial|fibro(sis|tic)|thoracic radi|chemoradi|copd|emphysema/i,
  "severe-skin-boxed": /rash|dermat|eczema|psoria|stevens/i, "qt-ecg-baseline": /\bqtc?\b|arrhythm|syncope|bradycard|atrial|heart|cardi|hypokal/i,
  "immune-baseline-labs": /autoimmun|thyroid|transplant|colitis|crohn|lupus|rheumatoid|pneumonitis|hepatitis|steroid|prednis/i,
  "lipids-baseline": /lipid|cholesterol|triglycerid|\bldl\b|statin/i, "cyp3a-inducer-contraindication": /rifamp|carbamazepine|phenytoin|phenobarbital|john.?s wort|enzalutamide|apalutamide/i,
  "liver-tests-baseline": /liver (disease|impair|function)|hepat|cirrhos|bilirubin|\balt\b|\bast\b/i, "blood-pressure-potassium": /hypertens|blood pressure|potassium|hypokal|heart/i,
  "oral-exam-calcium": /dental|tooth|teeth|\bjaw|hypocalc|crcl|renal|kidney/i, "eye-exam-baseline": /\beyes?\b|vision|cataract|glaucoma|cornea|retin|contact lens/i,
  "vitamin-supplement": /b12|folate|folic|anaemi|anemi/i, "kidney-minerals": /renal|kidney|crcl|creatinine|magnes|hearing|neuropath/i,
  "clot-prevention": /thrombo|embol|\bdvt\b|\bpe\b|clot|anticoag/i, "blood-type-screen": /transfus|anaemi|anemi/i, "ras-test": /\b[kn]?ras\b/i,
  "perfusion-procedure-boxed": /bleed|anticoag|varices|thrombo|platelet|cirrhos/i,
};

/**
 * Safety steps for a regimen. `checks` are the ones to raise: triggered by this chart, or able to prevent a death at
 * the first dose. `routine` are label steps for everyone on the drug, with nothing in this chart to single them out.
 */
export function safetyFor(drugs, chart) {
  const matching = re => chart.filter(f => re.test(affirmed(f).replace(/\bEGFR\b(?!\s*[:=]?\s*\d+ ?(mL|$))/g, " ")));
  const checks = [];
  const alsoAsk = [];
  const routine = [];
  for (const gate of SAFETY_GATES) {
    const hit = drugs.filter(d => gate.drugs[d]);
    if (!hit.length) continue;
    const trigger = gate.trigger ? new RegExp(gate.trigger, "i") : null;
    const reason = CHART_REASON[gate.id];
    // "Baseline lipids normal" is not a reason to raise a lipid warning.
    const reasons = reason ? matching(reason).filter(f => !/\bnormal\b/i.test(f)).slice(0, 3) : [];
    if (gate.priority === "must" && !ALWAYS_RAISE.has(gate.id) && !reasons.length) {
      if (gate.id.endsWith("-boxed")) continue; // boxedFor always reports these
      routine.push({ row: { gate: gate.id, drugs: hit, phase: gate.phase, action: gate.action }, addressed: new RegExp(gate.addressed, "i") });
      continue;
    }
    if (trigger && gate.priority !== "must" && !matching(trigger).length) continue;
    const row = {
      gate: gate.id, drugs: hit, phase: gate.phase, action: gate.action,
      ...(trigger ? { because: matching(trigger).slice(0, 3) } : reasons.length ? { because: reasons } : {}),
      label: hit.slice(0, 2).map(d => ({ drug: d, section: gate.drugs[d].section, quote: gate.drugs[d].quote, url: setidUrl(gate.drugs[d].setid), effective: gate.drugs[d].effective })),
    };
    (gate.priority === "also" ? alsoAsk : checks).push({ row, addressed: new RegExp(gate.addressed, "i") });
  }
  for (const rule of LABEL_RULE_GATES) {
    const hit = drugs.filter(d => rule.drugs.includes(d));
    const trigger = new RegExp(rule.trigger, "i");
    const because = matching(trigger).slice(0, 3);
    if (!hit.length || !because.length) continue;
    checks.push({
      row: { gate: rule.id, drugs: hit, phase: "before-first-dose", action: rule.action, because, label: [{ drug: hit[0], basis: clip(rule.basis, 600) }],
        ...(rule.window ? { checkTiming: "This rule depends on how recent the event was. Compare the date in the chart." } : {}) },
      addressed: new RegExp(rule.addressed, "i"),
    });
  }
  return { checks, alsoAsk, routine };
}
const REVIEWED = new Set([...SAFETY_GATES.flatMap(g => Object.keys(g.drugs)), ...LABEL_RULE_GATES.flatMap(r => r.drugs)]);
const SUPPORTIVE = new Set(["leucovorin", "prednisone", "dexamethasone"]);
const notReviewed = drugs => drugs.filter(d => !REVIEWED.has(d) && !SUPPORTIVE.has(d));

// ---------- freshness ----------

export function freshness(trialName, reports, today) {
  const year = Number(String(today).slice(0, 4));
  const latest = reports.find(p => p.year);
  // Papers carry a year only, so any report from an earlier calendar year may be over 12 months old.
  const stale = !latest || latest.year < year;
  return {
    trial: trialName, latestOncoReport: latest ? { pmid: latest.pmid, year: latest.year, title: latest.name } : null,
    checkWebForUpdates: stale,
    ...(stale ? { why: latest ? "OnCo's newest report of this trial is from " + latest.year + ". A later survival update or label change may exist." : "OnCo holds no report of this trial.",
      search: trialName + " final results safety update " + (year - 1) + " " + year,
      ...(latest ? { searchReport: latest.name + " final analysis long-term safety " + (year - 1) + " " + year } : {}) } : {}),
  };
}

// ---------- results ----------

const DROP = new Set(["source", "context", "contextHeader", "timeOrigin", "cohort", "sourceConflict", "endpointType", "groupBasis", "trust", "endpointDefinition", "reader", "analysisUnit"]);
function compactRow(pmid, row) {
  const out = { pmid };
  for (const [k, v] of Object.entries(row)) if (!DROP.has(k)) out[k] = k === "subgroup" && v?.definition ? v.definition : v;
  if (row.events?.length > 12) out.events = row.events.slice(0, 12);
  out.quote = clip(row.source?.text, 420);
  if (row.source?.location) out.location = row.source.location;
  if (row.sourceConflict) out.sourceConflict = row.sourceConflict;
  return out;
}
const COMMON = new Set("with without from that this than have been were patients patient disease cancer treatment stage years year prior after before metastatic advanced diagnosed newly grade therapy status positive negative".split(" "));
const words = s => uniq(String(s ?? "").toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2 && !COMMON.has(w)));
const SURVIVAL = /overall survival/i;
const TIME = /(progression|event|disease|metastasis|recurrence|relapse|failure)[- ]free/i;

function rankRows(reports, rowsByPmid, { factors, subgroup, endpoint }) {
  const want = words([...(factors ?? []), subgroup].join(" "));
  const topics = topicsOf((factors ?? []).join(" . ") + " " + (subgroup ?? ""));
  const newest = Math.max(0, ...reports.map(p => p.year ?? 0));
  const rows = reports.flatMap(p => (rowsByPmid.get(p.pmid) ?? []).map(row => {
    const who = [row.subgroup?.definition, row.population].join(" ");
    let score = SURVIVAL.test(row.endpoint) ? 4 : TIME.test(row.endpoint ?? "") ? 3 : row.kind === "adverse-event-table" ? 2 : 0;
    if (row.kind === "relative-effect" || row.kind === "landmark-rate" || row.kind === "median-time-to-event") score += 1;
    const rowWords = new Set(words(who));
    score += Math.min(4, want.filter(w => rowWords.has(w)).length * 1.5);
    if (row.subgroup) score += topicsOf(who).some(t => topics.includes(t)) ? 4 : -1.5;
    if (p.year === newest) score += 1.5;
    if (subgroup && words(subgroup).every(w => rowWords.has(w))) score += 8;
    if (endpoint && String(row.endpoint ?? "").toLowerCase().includes(endpoint.toLowerCase())) score += 8;
    return { score, pmid: p.pmid, row };
  }));
  return rows.map((r, i) => ({ ...r, i })).sort((a, b) => b.score - a.score || a.i - b.i);
}

const ENDPOINTS = { "overall survival": SURVIVAL, "time without the cancer growing or returning": TIME, "side effects": /adverse|toxicit|neuropathy|pneumonitis|discontinu/i, "response": /respon|complete remission/i };

// ---------- the tools ----------

export async function getClinicalDossier(db, args, today) {
  const factors = args.patient_factors ?? [];
  let anchors;
  let searched;
  if (args.trial || args.pmid) anchors = await resolveAnchors(db, args);
  else {
    const found = await db.findPapers({ text: args.query, drug: args.drug, cancer: args.cancer });
    searched = "Loose search by drug, cancer or words. These reports may cover other settings. Check each title, then call again with one trial or PMID.";
    anchors = { trials: [], reports: found.slice(0, 8), related: [], notInOnco: [] };
  }
  const { trials, reports, related, notInOnco, unresolvedTrial } = anchors;
  const read = reports.slice(0, 6);
  const rowsByPmid = new Map(await Promise.all(read.map(async p => [p.pmid, await db.results(p.pmid)])));
  const ranked = rankRows(read, rowsByPmid, { factors, subgroup: args.subgroup, endpoint: args.endpoint });
  const start = args.offset ?? 0;
  const size = 8;
  const allRows = [...rowsByPmid].flatMap(([pmid, rows]) => rows.map(row => ({ pmid, row })));
  const extracted = Object.keys(ENDPOINTS).filter(name => allRows.some(({ row }) => ENDPOINTS[name].test([row.endpoint, row.kind].join(" "))));
  const objections = await db.objections(read.map(p => p.pmid), allRows.map(x => x.row));
  const conflicts = allRows.filter(x => x.row.sourceConflict);
  return {
    coverageWarning: COVERAGE_WARNING,
    ...(unresolvedTrial ? { trialNotFound: "OnCo has no trial record named “" + unresolvedTrial + "”. That says nothing about the trial. Look it up on the web." } : {}),
    ...(notInOnco.length ? { pmidsNotInOnco: notInOnco } : {}),
    ...(searched ? { searched } : {}),
    trials: trials.map(t => ({ id: t.id, name: t.name, nct: t.nct, setting: t.setting, registryStatus: t.registryStatus })),
    freshness: trials.map(t => freshness(t.name, reports, today)),
    reports: read.map(p => ({ pmid: p.pmid, title: p.name, year: p.year, role: p.studyRole, summary: clip(p.summary || p.tldr, 420), caveats: (p.caveats ?? []).slice(0, 3), extractedRows: rowsByPmid.get(p.pmid)?.length ?? 0 })),
    coverage: {
      endpointsExtracted: extracted, endpointsNotExtracted: Object.keys(ENDPOINTS).filter(n => !extracted.includes(n)),
      reportsWithNoRows: read.filter(p => !rowsByPmid.get(p.pmid)?.length).map(p => p.pmid),
    },
    results: ranked.slice(start, start + size).map(r => compactRow(r.pmid, r.row)),
    resultsTotal: ranked.length, ...(start + size < ranked.length ? { nextOffset: start + size } : {}),
    sourceConflicts: conflicts.slice(0, 3).map(({ pmid, row }) => ({ pmid, id: row.id, endpoint: row.endpoint, conflict: row.sourceConflict })),
    openObjections: objections.slice(0, 5).map(o => ({ ...o, statement: clip(o.statement, 320) })),
    trialRules: trials.map(t => { const m = matchRules(t, factors, 6); return { trial: t.name, rulesHeld: m.total, matched: m.matched, ...(m.more ? { moreMatches: m.more } : {}) }; }),
    ...(related.length ? { linkedButDifferentTrial: related.slice(0, 5).map(p => ({ pmid: p.pmid, title: p.name })) } : {}),
  };
}

function regimenView(args) {
  const { drugs, expanded, unrecognised } = expandRegimen(args.regimen);
  const prior = new Set(expandRegimen(args.prior_drugs ?? []).drugs);
  return { drugs, expanded, unrecognised, prior };
}

export async function checkTrialFitAndSafety(db, args) {
  const factors = args.patient_factors;
  const { drugs, expanded, unrecognised } = regimenView(args);
  const { checks, alsoAsk, routine } = safetyFor(drugs, factors);
  const trials = [];
  const trialsNotFound = [];
  for (const name of args.trials ?? []) {
    const { trials: found } = await resolveAnchors(db, { trial: name });
    if (found.length) trials.push(...found.filter(t => !trials.some(x => x.id === t.id))); else trialsNotFound.push(name);
  }
  return {
    coverageWarning: COVERAGE_WARNING, fitNote: FIT_NOTE,
    regimen: expanded,
    ...(unrecognised.length ? { regimenNotRecognised: unrecognised } : {}),
    drugsWithNoCheckHere: notReviewed(drugs),
    ...(boxedNotRead(drugs).length ? { boxedWarningNotRead: boxedNotRead(drugs) } : {}),
    boxedWarnings: boxedFor(drugs, factors).map(({ missing: _missing, ...b }) => b),
    boxedNote: "Fatal or boxed label warnings, always worth one short line for each drug the answer recommends or the person is booked for. Join drugs that share a warning. Give the symptom and the action, not a list of side effects.",
    safetyChecks: checks.map(c => c.row),
    alsoAsk: alsoAsk.map(({ row }) => ({ gate: row.gate, drugs: row.drugs, action: row.action })),
    routineLabelSteps: routine.map(x => x.row), routineNote: "Label steps for everyone on these drugs. For the drugs the answer recommends, join them into one line of checks before the first dose and one line of symptoms, split into when to call 911 and when to call the team right away. Never a list.",
    trialRules: trials.map(t => { const m = matchRules(t, factors, 10); return { trial: t.name, nct: t.nct, rulesHeld: m.total, matched: m.matched, ...(m.more ? { moreMatches: m.more } : {}) }; }),
    ...(trialsNotFound.length ? { trialsNotFound } : {}),
  };
}

const sentences = text => String(text).split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
const NEGATIVE = /\b(no|not|never|without|cannot|hasn['’]t|haven['’]t|wasn['’]t|weren['’]t|didn['’]t|doesn['’]t|isn['’]t|yet to)\b[^.]{0,80}\b(surviv\w*|live longer|benefit|evidence|data|results?|trials?|stud(?:y|ied|ies)|shown|proven?|prove|approved|report(?:ed)?)\b/i;
const CATEGORICAL = /\b(you (?:are|would be|will be) (?:eligible|ineligible|safe)|is (?:completely |perfectly )?safe for you|must (?:not|never)\b|mandatory|guarantee[sd]?|rules? (?:it|you|this) out)\b/i;

// "Don't start pembrolizumab tomorrow" orders a treatment change. "Don't stop aspirin without asking" protects the person.
const COMMAND = /^(?:please )?(?:do not|don['’]t|never|refuse|start|stop|skip|cancel|delay|hold|postpone|choose|decline)\b/i;
const SAFE_COMMAND = /\b(without|unless|until you (?:have )?(?:ask|talk|speak|spoke)|on your own|yourself|before (?:asking|talking|speaking))\b|\b(ask|discuss|talk)\b[^.]{0,60}\b(oncolog\w*|team|doctor|cardiolog\w*)/i;
// A choice between treatments that leans on one group inside a trial.
const PREFERENCE = /(?=.*\b(favou?rs?|prefer\w*|leans?|lean toward|better (?:fit|choice|option)|stronger (?:case|choice|option)|tips?|points? (?:to|toward)|edge)\b)(?=.*\b(subgroups?|squamous|your (?:group|type|subtype|stage)|people (?:like|with)|separate trials?|across trials?)\b)/i;

// "Same-day care" for a stroke, a seizure or chest pain can cost the hours that matter.
const SAME_DAY = /\bsame[- ]day\b|\bwithin (?:24 hours|a day|one day)\b/i;
const EMERGENCY_SIGN = /\b(?:strokes?|seizures?|convulsions?|chest pain|faint(?:ing|ed|ness)|pass(?:ing|ed)? out|confusion|confused|slurred|(?:trouble|difficulty) (?:speaking|breathing)|sudden (?:weakness|breathlessness|shortness of breath|vision loss)|severe (?:breathlessness|shortness of breath)|(?:heavy|serious|severe) bleeding|(?:blister|peel)ing|(?:throat|face|facial|tongue) swelling|swelling of the (?:throat|face|tongue)|coughing up blood)\b/i;
const EMERGENCY_CALL = /\b(?:911|999|112)\b|\bemergency\b/i;
// Signs that need 911 but sit under "call the team". Slow speech changes, a known lorlatinib effect, do belong there.
const TEAM_CALL = /\b(?:right away|straight away|day or night|at once|immediately)\b/i;
const SPEECH = /\bspeech\b|\bspeaking\b/i;
const GRADUAL = /\bgradual\w*|\bslow(?:ly|er)?\b|\bbuild(?:s|ing)? up\b|\bover (?:days|weeks)\b/i;
// Staff in the room during a drip are the fastest help there is.
const DURING_DOSE = /\btell (?:the |your )?(?:staff|nurses?)\b|\bduring (?:a|an|the|your|each|any)(?: \w+)? (?:dose|infusion|drip)\b/i;
/** True when an advice line gives too slow a response for a sign on it. */
const tooSlow = s => !EMERGENCY_CALL.test(s) && !DURING_DOSE.test(s) &&
  ((SAME_DAY.test(s) && EMERGENCY_SIGN.test(s)) || (TEAM_CALL.test(s) && (EMERGENCY_SIGN.test(s) || (SPEECH.test(s) && !GRADUAL.test(s)))));
// "Call 911" alone does not work outside North America.
const LOCAL_NUMBER = /\blocal emergency\b|\bemergency (?:number|services)\b/i;
/** Each sentence, with the list items under a line such as "Get same-day care for:" joined to it. */
function adviceUnits(text) {
  const units = [];
  let lead = null;
  for (const line of String(text).split("\n").map(l => l.trim())) {
    if (!line) continue;
    const item = /^(?:[-•]|\*(?!\*)|\d+[.)])\s/.test(line);
    if (item && lead !== null) { units[lead] += " " + line; continue; }
    lead = null;
    units.push(...sentences(line));
    if (/:[*_\s]*$/.test(line)) lead = units.length - 1;
  }
  return units;
}
// Trials report deaths from any cause during treatment and deaths investigators linked to treatment. "Deaths from side
// effects" hides which one it is, and turns the first into a claim that the drug caused them.
const DEATH_CAUSE = /\bdeaths? (?:from|due to|caused by|because of) (?:the )?(?:side effects?|adverse (?:events?|effects?|reactions?)|treatment|drugs?)\b|\bfatal side effects?\b|\b(?:side effects?|adverse events?)\b[^.|]{0,60}\b(?:led to|caused|resulted in) (?:the )?deaths?\b|\bdied (?:from|of|due to|because of) (?:the )?(?:side effects?|adverse events?|treatment|drugs?)\b/i;

const DEATH_WORD = /\b(?:deaths?|died|fatal\w*|mortality)\b/i;
const ANY_CAUSE = /\b(?:any|all)[- ]causes?\b|\bon[- ](?:study|treatment)\b|\bcovid/i;
const LINKED_CAUSE = /\b(?:treatment|drug)[- ](?:related|linked)\b|\blinked to\b|\bfatal (?:adverse )?reactions?\b|\b(?:from|due to|caused by) (?!any\b)/i;
/** Table rows about deaths that do not say which kind they count, or whose columns count different kinds. */
function mixedDeathRows(text) {
  return String(text).split("\n").map(l => l.trim()).filter(l => /^\|.*\|.*\|/.test(l)).filter(line => {
    const [label, ...cells] = line.replace(/^\||\|$/g, "").split("|").map(c => c.trim());
    // Survival endpoints such as "progression or death" and "risk of death" are not counts of deaths.
    if (!DEATH_WORD.test(label) || /\b(?:hazard|risk of|chance of|or death|without)\b/i.test(label)) return false;
    const filled = cells.filter(c => /\d/.test(c));
    if (filled.length < 2) return false;
    const kinds = new Set(filled.flatMap(c => [...(ANY_CAUSE.test(c) ? ["any"] : []), ...(LINKED_CAUSE.test(c) ? ["linked"] : [])]));
    if (kinds.size > 1) return true;
    const named = [...(ANY_CAUSE.test(label) ? ["any"] : []), ...(LINKED_CAUSE.test(label) ? ["linked"] : [])];
    return !named.length || (named.length === 1 && kinds.size === 1 && !kinds.has(named[0]));
  });
}
// Rows about harm, where a later report can add deaths and events the earlier one had not seen.
const HARM = /adverse|side effects?|toxic|\bfatal|\bdeaths?\b|\bdied\b|occlusive|heart|cardi|stroke|pneumonitis|lung inflammation|neuropath|bleed|infection|severe/i;

// Severe skin reactions (SJS/TEN): the emergency advice must name blistering, peeling and painful mouth or eye sores.
const BLISTERING = /\bblister(?:s|ed|ing)?\b/i;
const PEELING = /\bpeel(?:s|ed|ing)?\b/i;
const MUCOSAL_SORES = /\b(?:mouth|oral|eyes?|ocular|mucosal?)\b[^.]{0,50}\b(?:sores?|ulcers?|blisters?|erosions?|pain)\b|\b(?:painful|sores?|ulcers?)\b[^.]{0,30}\b(?:mouth|eyes?)\b/i;
// "TEN" only in capitals: "ten months" is a number.
const SJS_MENTION = /\b(?:[Ss]tevens[- ][Jj]ohnson|SJS|TEN|[Tt]oxic [Ee]pidermal [Nn]ecrolysis|[Mm]ucocutaneous)\b/;
const SKIN_MENTION = /\b(?:rash(?:es)?|skin (?:reactions?|toxic\w*|problems?))\b/i;
// Blisters on the palms and soles are hand-foot syndrome, a different problem with different advice.
const HAND_FOOT = /\b(?:hands?|feet|foot|palms?|soles?)\b/i;
function incompleteSkinWarnings(draft, drugs) {
  const skinDrug = hasBoxedTopic(drugs, "skin");
  const units = adviceUnits(draft).filter(u => !HAND_FOOT.test(u) || SJS_MENTION.test(u) || SKIN_MENTION.test(u));
  const relevant = units.filter(u => BLISTERING.test(u) || SJS_MENTION.test(u) || (skinDrug && SKIN_MENTION.test(u)));
  if (!relevant.length) return [];
  // The signs may be spread over the bullets under a 911 heading. `emergencyWording` catches those left on the team line.
  const named = units.filter(u => EMERGENCY_CALL.test(u) || !TEAM_CALL.test(u)).join("\n");
  if (EMERGENCY_CALL.test(draft) && [BLISTERING, PEELING, MUCOSAL_SORES].every(re => re.test(named))) return [];
  return relevant.slice(0, 4).map(s => clip(s, 300));
}

// Trials usually count severe adverse events whatever caused them. "Severe side effects affected 77%" says the drug did it.
const GRADE_HIGH = /\bgrades?\s*(?:3\s*(?:[-–—/]|to|or|and)\s*[45]\b|3\s*(?:or (?:higher|above|worse)|and above)\b|(?:≥|>=)\s*3\b|3\s*\+)/gi;
const SEVERE_EFFECTS = /\b(?:severe|serious|high-grade|life-threatening)(?:,? (?:or|and) [\w-]+)? side effects?\b|\bside effects? (?:that )?(?:were|was) (?:severe|serious)\b/i;
const ATTRIBUTION = /\b(?:all|any)[- ]causes?\b|\b(?:regardless of|whatever the|whatever their) (?:cause|attribution)\b|\bwhether or not\b|\bfor any reason\b|\b(?:treatment|drug|therapy)[- ](?:related|emergent|linked)\b|\b(?:linked|attributed|related) to\b|\bcaused by\b/i;
const RATE = /\d(?:\.\d+)?\s*%|\b\d+\s*(?:of|\/|out of)\s*\d+\b/;
/** Lines giving a rate of severe events as "side effects", or of high-grade adverse events, without saying which kind was counted. */
function looseAdverseEventWording(draft) {
  const hits = [];
  let header = "";
  for (const line of String(draft).split("\n").map(l => l.trim())) {
    const row = /^\|.*\|.*\|/.test(line);
    if (!row) header = ""; else if (!header) header = line;
    if (ATTRIBUTION.test(line) || ATTRIBUTION.test(header)) continue;
    for (const s of row ? [line] : sentences(line)) {
      const plain = s.replace(GRADE_HIGH, "HIGHGRADE "); // so "grade 3/4" is not read as a rate
      const high = plain.includes("HIGHGRADE");
      if (!(row ? /\d/ : RATE).test(plain)) continue;
      if (SEVERE_EFFECTS.test(plain) || (high && /\b(?:side effects?|adverse events?)\b/i.test(plain))) hits.push(s);
    }
  }
  return uniq(hits).slice(0, 4).map(s => clip(s, 300));
}

// News and summary pages. A recent one may be the only account of a meeting talk; an older or undated one should have a paper behind it.
const SECONDARY_DOMAIN = /\b(?:onclive|targetedonc|cancernetwork|ascopost|medscape|medpagetoday|healio|fiercepharma|statnews|reuters|businesswire|prnewswire|globenewswire|pharmacytimes|cancertherapyadvisor|clinicaloptions|lymphomahub|oncodaily|uptodate|wikipedia)\.(?:com|org)\b/i;
const SECONDARY_PHRASE = /\b(?:(?:press|media) releases?|news (?:article|report|coverage)s?|investors? updates?)\b/i;
const SECONDARY_CAVEAT = /\bnot (?:yet )?(?:been )?(?:peer[- ]reviewed|published)\b|\bno (?:primary |full |peer[- ]reviewed )?(?:paper|publication)\b|\bprimary paper (?:is )?not yet\b|\bnot (?:from )?(?:the |their )?full (?:papers?|text)\b|\bonly\b[^.]{0,30}\b(?:press|news|media)\b/i;
const LINK = /\[[^\]]*\]\([^\s)]*(?:\([^\s)]*\)[^\s)]*)*\)|https?:\/\/\S+/g;
function secondarySources(draft, thisYear) {
  const hits = [];
  for (const line of sentences(draft)) {
    if (SECONDARY_CAVEAT.test(line.replace(LINK, " "))) continue;
    for (const link of line.match(LINK) ?? []) {
      const years = (link.match(/(?<!\d)20\d\d(?!\d)/g) ?? []).map(Number).filter(y => y <= thisYear);
      if (SECONDARY_DOMAIN.test(link) && !(years.length && Math.max(...years) >= thisYear - 1)) hits.push(link);
    }
    const rest = line.replace(LINK, " ");
    if (SECONDARY_DOMAIN.test(rest) || SECONDARY_PHRASE.test(rest)) hits.push(line);
  }
  return uniq(hits).slice(0, 4).map(s => clip(s, 240));
}

// A comparison inside a subgroup, given without saying how far it can be trusted.
const SUBGROUP_TERM = /\b(?:subgroups?|cell[- ]of[- ]origin)\b/i;
const CELL_TYPE = /\b(?:ABC|GCB)\b(?![- ]?\d)/; // not the ABC-02 trial
const LYMPHOMA = /\bGCB\b|\blymphoma\b|\bDLBCL\b|\bcell[- ]of[- ]origin\b/i;
const COMPARISON = /\bHR\b|\bhazard ratio\b|\d\s*(?:%|months?|years?)?\s*(?:\([^)]*\)\s*)?(?:vs\.?|versus|compared (?:with|to))\s+\d/i;
const SUBGROUP_QUALIFIER = /\b(?:exploratory|post[- ]hoc|hypothes[ie]s[- ]generating|(?:not|\w+n['’]t) (?:\w+ )?(?:powered|designed|planned)|under-?powered|unpowered|pre-?\s?(?:specified|planned)|stratif(?:ied|ication)|primary (?:endpoint|analysis|population)|too small)\b/i;
function unqualifiedSubgroupResults(draft) {
  const cellTypes = LYMPHOMA.test(draft);
  return String(draft).split("\n").filter(line => !SUBGROUP_QUALIFIER.test(line)).flatMap(sentences)
    .filter(s => { const t = s.replace(LINK, " "); return (SUBGROUP_TERM.test(t) || (cellTypes && CELL_TYPE.test(t))) && COMPARISON.test(t); })
    .slice(0, 4).map(s => clip(s, 240));
}

/** Is this figure printed in anything OnCo extracted from the paper? Returns the rows, so the reader can check the arm and population. */
function findFigure(rows, value) {
  const text = String(value).replace(/[·‧]/g, ".").trim();
  const re = new RegExp("(?<![\\d.])" + text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\d]|\\.\\d)");
  return rows.filter(r => re.test(JSON.stringify(r, (k, v) => (k === "id" || k === "url" ? undefined : v)).replace(/[·‧]/g, ".")));
}

export async function verifyArgument(db, args, today) {
  const draft = args.draft_answer;
  const factors = args.patient_factors;
  const { drugs, expanded, unrecognised, prior } = regimenView(args);
  const mentioned = drugsInText(draft).filter(d => !drugs.includes(d) && !prior.has(d));

  // Safety: every drug in the regimen, then drugs the draft names that the caller left out of the regimen.
  const omitted = [];
  const covered = [];
  const inRegimen = safetyFor(drugs, factors);
  for (const c of inRegimen.checks) (c.addressed.test(draft) ? covered : omitted).push(c.row);
  for (const c of safetyFor(mentioned, factors).checks) {
    if (c.addressed.test(draft) || omitted.some(o => o.gate === c.row.gate)) continue;
    omitted.push({ ...c.row, note: "The draft names this drug but `regimen` did not. If it is planned, address this. If it is past treatment, list it in prior_drugs." });
  }

  // Checks and warning signs for everyone on a drug: worth a line, never a section.
  const omittedRoutine = inRegimen.routine.filter(c => !c.addressed.test(draft)).map(c => c.row);

  // Boxed warnings: every drug in the regimen, whatever the chart says.
  const boxed = boxedFor(drugs, factors, draft);
  const omittedBoxed = boxed.filter(b => b.missing.length).map(b => ({ drug: b.drug, notMentioned: b.missing, line: b.line, quotes: b.quotes, url: b.url }));

  // Identifiers.
  const ids = citedIds(draft + " " + (args.sourced_figures ?? []).map(f => "PMID " + f.pmid).join(" "));
  const web = citedIds((args.web_verified_ids ?? []).map(x => (/^\d+$/.test(x) ? "PMID " + x : x)).join(" ; "));
  const verifiedIds = [];
  const unverifiedIds = [];
  const webVerified = [];
  const papers = new Map();
  for (const id of ids.pmids) {
    const p = await db.paper(id);
    if (p) { papers.set(id, p); verifiedIds.push({ id: "PMID " + id, title: p.name, year: p.year }); }
    else (web.pmids.includes(id) ? webVerified : unverifiedIds).push("PMID " + id);
  }
  for (const id of ids.ncts) {
    const t = await db.trialByNct(id);
    if (t) verifiedIds.push({ id, title: t.name });
    else (web.ncts.includes(id) ? webVerified : unverifiedIds).push(id);
  }

  // Trials: rules that meet the chart but never come up in the draft, and how old OnCo's newest report is.
  const omittedTrialRules = [];
  const fresh = [];
  const trialsNotFound = [];
  const seen = new Set();
  for (const name of args.trials ?? []) {
    const a = await resolveAnchors(db, { trial: name });
    if (!a.trials.length) trialsNotFound.push(name);
    for (const t of a.trials) {
      if (seen.has(t.id)) continue;
      seen.add(t.id);
      fresh.push(freshness(t.name, a.reports, today));
      const said = topicsOf(draft);
      omittedTrialRules.push(...matchRules(t, factors, 10).matched.filter(r => r.stated === "excluded" && r.topics.every(topic => !said.includes(topic))).slice(0, 4));
    }
  }

  const figureChecks = [];
  const olderSafetyFigures = [];
  const thisYear = Number(String(today).slice(0, 4));
  for (const f of args.sourced_figures ?? []) {
    const rows = findFigure(await db.results(f.pmid), f.value);
    const source = papers.get(String(f.pmid));
    if (source?.year < thisYear && HARM.test(f.claim ?? rows.map(r => r.endpoint).join(" ")) && !olderSafetyFigures.some(o => o.pmid === f.pmid))
      olderSafetyFigures.push({ pmid: f.pmid, year: source.year, claim: f.claim, search: source.name + " final analysis long-term safety " + (thisYear - 1) + " " + thisYear });
    figureChecks.push(rows.length
      ? { ...f, status: "printed_in_source_extract", in: rows.slice(0, 3).map(r => ({ endpoint: r.endpoint, population: r.population, subgroup: r.subgroup?.definition, quote: clip(r.source?.text, 260), ...(r.sourceConflict ? { sourceConflict: r.sourceConflict } : {}) })) }
      : { ...f, status: "not_found_in_onco", next: "Open the abstract or paper and confirm the number, arm and population, or drop it." });
  }

  const coverage = chartFactCoverage(args.key_chart_facts, draft);

  const lines = sentences(draft);
  const negative = lines.filter(s => NEGATIVE.test(s)).slice(0, 5).map(s => clip(s, 240));
  const categorical = lines.filter(s => CATEGORICAL.test(s)).slice(0, 4).map(s => clip(s, 240));
  const commands = lines.filter(s => COMMAND.test(s.replace(/^[\W\d]+/, "")) && !SAFE_COMMAND.test(s)).slice(0, 4).map(s => clip(s, 240));
  const preference = lines.filter(s => PREFERENCE.test(s)).slice(0, 4).map(s => clip(s, 240));
  const emergency = adviceUnits(draft).filter(tooSlow).slice(0, 4).map(s => clip(s, 300));
  const skinReactionWording = incompleteSkinWarnings(draft, uniq([...drugs, ...mentioned]));
  const deathWording = lines.filter(s => DEATH_CAUSE.test(s)).slice(0, 4).map(s => clip(s, 240));
  const mixedDeaths = mixedDeathRows(draft).slice(0, 4).map(s => clip(s, 300));
  const adverseEventWording = looseAdverseEventWording(draft);
  const secondaryCitations = secondarySources(draft, thisYear);
  const unqualifiedSubgroups = unqualifiedSubgroupResults(draft);
  const missingLocalNumber = /\b911\b/.test(draft) && !LOCAL_NUMBER.test(draft);
  const wordCount = draft.trim().split(/\s+/).length;
  const stale = fresh.filter(f => f.checkWebForUpdates);
  // A death rate given for one option and not the other makes the second look safer than its evidence says.
  const compared = uniq([...drugs, ...drugsInText(draft)]).filter(d => drugsInText(draft).includes(d));
  const deaths = /\b(fatal|died|deaths?)\b/i.test(draft);
  const maxWords = args.max_words ?? 550;
  const toResolve = [
    ...(emergency.length ? ["emergencyWording: these lines give a slower response than a sign on them needs. Say to call 911 or the local emergency number for stroke signs, sudden trouble speaking, chest pain, severe breathlessness, a seizure, fainting, new confusion, heavy bleeding, throat or face swelling, or a severe, spreading, blistering or peeling rash, especially with painful mouth or eye sores. Keep \"call the team right away, day or night\" for the rest, such as a mild new rash or gradual speech changes."] : []),
    ...(skinReactionWording.length ? ["skinReactionWording: name blistering, peeling skin and painful mouth or eye sores together on the line that says to call 911 or the local emergency number."] : []),
    ...(missingLocalNumber ? ["localEmergencyNumber: write \"call 911 or your local emergency number\". 911 does not work in every country."] : []),
    ...(mixedDeaths.length ? ["mixedDeathRows: take the shared deaths row out of the table. Unless every column counts the same kind of death, report each source on its own line with its endpoint, who it counted and how long they were followed."] : []),
    ...(adverseEventWording.length ? ["adverseEventWording: open the source. Give the exact grade range, and say whether it counted events \"whether or not attributed to treatment\" or only treatment-related ones. Do not call events of any cause \"side effects\"."] : []),
    ...(secondaryCitations.length ? ["secondaryCitations: replace news articles, press releases or secondary summaries with the primary peer-reviewed paper, conference abstract or FDA label when one exists, or state plainly that no primary paper is available yet."] : []),
    ...(unqualifiedSubgroups.length ? ["unqualifiedSubgroups: check how the paper describes each subgroup result. Say \"exploratory\" if it was exploratory or post hoc, or \"prespecified\" if it was planned."] : []),
    ...(olderSafetyFigures.length ? ["olderSafetyFigures: these harm figures come from earlier reports. Search the web for a final or longer follow-up of each and use its counts, including deaths. If you find none, give the report's year beside the figure."] : []),
    ...(deathWording.length ? ["deathWording: open the source and use its own category, either \"died of any cause while on treatment\" or \"deaths the investigators linked to treatment\". Give the comparison group's figure. Never put the two kinds in one row."] : []),
    ...(coverage.uncovered.length ? [coverage.uncovered.length + " uncoveredChartFacts: say what each means for this person's choice, with the matching result if there is one, or say plainly that it was not studied or you could not find it."] : []),
    ...(omittedBoxed.length ? ["omittedBoxedWarnings: work the danger and its warning symptom into the text, briefly, for each drug the answer recommends or the person is booked for. A drug the answer advises against, or names only as a comparison, needs none."] : []),
    ...(omitted.length ? [omitted.length + " omittedSafetyGates: add each to the answer in a few plain words, or drop the drug."] : []),
    ...(commands.length ? ["treatmentCommands: turn each into a clear recommendation to take to the care team, such as \"Call your oncologist today and ask to hold pembrolizumab until the result is back\"."] : []),
    ...(preference.length ? ["preferenceWording: a preference must not rest on an exploratory subgroup or on different results from separate trials. Give the reason that does hold, such as a chart fact, label or guideline, or say the evidence does not separate the options."] : []),
    ...(unverifiedIds.length ? ["unverifiedIds: open each source now and confirm the exact number, or delete it and cite the trial, journal and year."] : []),
    ...(omittedTrialRules.length ? ["omittedTrialRules: say whether this person would have been in the trial."] : []),
    ...(negative.length ? ["negativeClaims: confirm each against the paper or the registry, not OnCo's silence. For any line like \"I found no results for people like you\", open the full text of each paper you cite and search it for that chart fact, including single patients who were harmed or died. If you could not open it, say so."] : []),
    ...(deaths && compared.length > 1 ? ["harmsCompared: the draft mentions deaths and names " + compared.slice(0, 6).join(", ") + ". For each option it weighs, give the same kind of harm figure from its cited paper, with the comparison group. Deaths of any cause on treatment and deaths linked to treatment are different kinds. If one was not reported, say so."] : []),
    ...(figureChecks.some(f => f.status !== "printed_in_source_extract") ? ["figureChecks: confirm or drop figures not found."] : []),
    ...(stale.length ? ["checkWebForUpdates: search the web for a newer or final report of " + stale.map(f => f.trial).join(", ") + ", for safety as well as survival. If there is one, use its figures and drop the older ones."] : []),
    ...(categorical.length ? ["categoricalWording: soften unless a label contraindication or trial rule says exactly this."] : []),
    ...(unrecognised.length ? ["regimenNotRecognised: check these labels yourself."] : []),
    ...(wordCount > maxWords * 1.1 ? ["The draft is " + wordCount + " words, over the " + maxWords + " asked for. Cut general background and routine safety text first. Keep the deciding evidence and the chart facts."] : []),
  ];
  return {
    status: toResolve.length ? "resolve_before_answering" : "nothing_missing_in_these_checks",
    toResolve,
    uncoveredChartFacts: coverage.uncovered, coveredChartFacts: coverage.covered,
    ...(coverage.notCheckable.length ? { chartFactsNotCheckable: coverage.notCheckable } : {}),
    omittedBoxedWarnings: omittedBoxed,
    // For reference only. Pushing these into every answer made it dense and buried the decision.
    omittedRoutineSteps: omittedRoutine, treatmentCommands: commands, emergencyWording: emergency, skinReactionWording, missingLocalNumber, deathWording, mixedDeathRows: mixedDeaths, adverseEventWording, secondaryCitations, unqualifiedSubgroups, olderSafetyFigures, preferenceWording: preference,
    omittedSafetyGates: omitted, addressedSafetyGates: covered.map(c => c.gate),
    unverifiedIds, verifiedIds, ...(webVerified.length ? { seenOnWebOnly: webVerified } : {}),
    omittedTrialRules, negativeClaims: negative, categoricalWording: categorical, figureChecks,
    checkWebForUpdates: stale.length > 0, freshness: fresh,
    regimen: expanded, drugsWithNoCheckHere: notReviewed(uniq([...drugs, ...mentioned])),
    ...(unrecognised.length ? { regimenNotRecognised: unrecognised } : {}), ...(trialsNotFound.length ? { trialsNotFound } : {}),
    pivotUnknown: args.pivot_unknown, coverageWarning: COVERAGE_WARNING,
    limits: "These checks match drugs, words, identifiers and numbers. A covered fact is only a fact the draft mentions. They cannot tell whether a figure fits this person or whether the advice is right. No clinical verdict.",
    howToPatch: "Fix errors, then add only what could change the choice or keep this person safe, as a sentence where it reads naturally. No new sections or checklists.",
    finalReply: "Your final reply must start directly with the patient-facing answer. No process notes, such as \"I've checked the trials\" or \"Here is the answer\".",
  };
}
