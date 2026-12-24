/**
 * Eval v12 holds the reasoning stack to its end state: full-text rigor (track A), the care
 * timeline (B), one safety answer on every surface (C), and proof, impact and depth (D).
 *
 * A probe is a list of named observations. A control is a clean input the stack must leave
 * alone, or a canary the detector must see. A fixture is what the end state requires. A probe
 * passes only when every observation passes: there is no partial credit. A probe that throws,
 * or that lacks a control or a fixture, scores as a failed control and never as a known gap.
 *
 * Nothing here fetches a source. The JATS verifier runs on a synthetic article, and the care
 * timelines are authored events for no real patient.
 */
import { verifyProofBundleLite } from "@/lib/reasoning/proof-verifier-lite";
import { safetyAlertsLite } from "@/lib/reasoning/workbench-safety";
import { agents } from "@/data/interactions";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { graph } from "@/lib/graph";
import { PaperResultSchema, reviewResultNumbers, type PaperResult } from "@/lib/paper-result";
import { verifyPaper } from "../../../scripts/reasoning/verify-fulltext-spans";
import { ArgumentGraph, interventionKey } from "./argument";
import { projectCareState, type CareEvent, type CareQuery } from "./care-timeline";
import { auditContradictions } from "./contradictions";
import { evaluateDecision, optionSituations, type DecisionModel, type DecisionOption } from "./decision";
import { runSpecialtyEval } from "./eval-multicancer-specialty";
import * as impactModule from "./impact";
import { diffReleaseImpacts, impactOfRegulatoryChange, impactOfResultChange } from "./impact";
import { corpusYieldReport } from "./ingestion-corpus";
import type { YieldReport } from "./ingestion-yield";
import { strategyAlternatives } from "./intervention";
import {
  ANTHRACYCLINES, ANTI_CD20, ANTI_VEGF, BLEEDING_HIGH_RISK_LABELLED, BLEEDING_LABELLED, BTK_INHIBITORS, CARDIAC_LVEF_LABELLED_DRUGS,
  CHECKPOINT_INHIBITORS, CYP3A4_INDUCER_TARGETS, CYP3A4_INHIBITOR_TARGETS, CYP3A4_SUBSTRATES, FLUOROPYRIMIDINES, HBV_LABELLED,
  HEPATIC_DELIVERY_PROCEDURES, HER2_DIRECTED, HORMONAL, ILD_HIGH_RISK_ADCS, ILD_LABELLED, NEUROTOXIC, QTC_PLAUSIBLE_MS, QT_MONITORED,
  QT_PROLONGING, QT_START_LIMIT_MS, SAFETY_DIMENSIONS, SAFETY_GATES, SN38_DRUGS, contextSafetyFindings, contraindicationAlertsFor,
  optionDrugs, optionProcedures, optionReads, qtcBarsStart, readDimensions, safetyRegimens,
} from "./patient-safety";
import { ddiIndex } from "./patient-safety-ddi";
import { organRules } from "./patient-safety-organ";
import { requiredScreensFor } from "./pretreatment-screens";
import { canonicalJson, sha256Hex } from "./proof";
import {
  buildProofBundleV2ForToolCard, buildReleaseManifestV2, contentRootV2, proofContextV2, verifyProofBundleV2,
  type ProofBundleV2, type ReleaseManifestV2,
} from "./proof-v2";
import { replayRendering } from "./proof-v2-format";
import {
  COMBINATION_IDS, EMBRYO_FETAL_TOXIC, LABEL_NO_FETAL_HARM_STATEMENT, NON_DRUG_IDS, PELVIC_RADIOTHERAPY_CANCERS, PELVIC_RADIOTHERAPY_IDS,
  PREGNANCY_CONTRAINDICATED, ROUTE_LABELS, radiotherapyItems,
} from "./reproductive-safety";
import { REGIMEN_COMPONENTS, TOPICAL_OPTIONS, systemic, topicalDrugs } from "./safety-fitness";
import {
  auditSafetyMirrorCoverage, compileSafetyRulePack, evaluateCompiledRules, mirrorCases, packGates,
  type CompiledOption, type CompiledPatient, type MirrorCase, type SafetyRuleSource,
} from "./safety-rules-compiled";
import { DIMENSIONS, type AtomicValues, type Dimension, type Situation } from "./situation";
import type { OutcomeCorpus } from "./trial-outcomes";
import { tumorBoard } from "./tumor-board";

export const V12_TRACKS = ["A", "B", "C", "D"] as const;
type Track = typeof V12_TRACKS[number];
export type V12Observation = { name: string; kind: "control" | "fixture"; pass: boolean; detail: string };
type ProbeInput = { track: Track; id: string; fixture: string; observations: V12Observation[]; knownGap?: string };
export type V12Probe = ProbeInput & { controlsPass: boolean; pass: boolean };

/** The two corpus-wide audits probe 15 ratchets. Computed here when a caller does not supply them. */
export type V12Audits = { yieldReport?: YieldReport; specialty?: ReturnType<typeof runSpecialtyEval> };
export type V12Hooks = { audits?: V12Audits; time?: (label: string, ms: number) => void };
type Run = { g: ArgumentGraph; audits: V12Audits; step: <T>(label: string, fn: () => T) => T };
type Definition = {
  track: Track; id: string; fixture: string; knownGap?: string;
  run: (run: Run) => V12Observation[] | Promise<V12Observation[]>;
};

class FixtureError extends Error {}
function requireFixture(ok: unknown, id: string): asserts ok {
  if (!ok) throw new FixtureError("Eval v12 fixture missing or changed: " + id);
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, 300);
const loose = (x: unknown): Record<string, unknown> => (x && typeof x === "object" ? x as Record<string, unknown> : {});
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const num = (x: unknown): number | undefined => (typeof x === "number" ? x : undefined);
const show = (x: unknown, max = 260) => {
  const s = typeof x === "string" ? x : JSON.stringify(x) ?? "undefined";
  return s.length > max ? s.slice(0, max) + "…" : s;
};
const first = (xs: readonly string[], n = 6) => (xs.length > n ? [...xs.slice(0, n), "+" + (xs.length - n) + " more"] : xs).join(", ") || "none";

/** A missing pinned fixture breaks the probe. Any other throw fails only its own observation. */
function observe(kind: V12Observation["kind"], name: string, read: () => [boolean, string]): V12Observation {
  try {
    const [pass, detail] = read();
    return { name, kind, pass, detail };
  } catch (e) {
    if (e instanceof FixtureError) throw e;
    return { name, kind, pass: false, detail: "THROWS: " + message(e) };
  }
}
const control = (name: string, read: () => [boolean, string]) => observe("control", name, read);
const fixture = (name: string, read: () => [boolean, string]) => observe("fixture", name, read);

// New indexes and caches for each set of faults. Share read-only records and clone every record edited.
function fork(g: ArgumentGraph) {
  return new ArgumentGraph({
    claims: [...g.claims.values()], bindings: [...g.bindings.values()], cohorts: [...g.cohorts.values()],
    defeaters: [...g.defeaters], consumers: g.consumers, inputs: g.inputs,
  }, new Map(g.results), { cancerParents: g.cancerParents });
}

type Stored = { pmid: string; result: PaperResult };
function stored(g: ArgumentGraph, id: string): Stored {
  const row = g.results.get(id);
  requireFixture(row, id);
  return row;
}
const groupsOf = (result: unknown) => list(loose(result).groups).map(loose);
const sourceOf = (result: unknown) => loose(loose(result).source);

// ---------------------------------------------------------------------------------------------------------------------
// Track A: full-text rigor
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Everything the stored-corpus checks say about one result: the schema, the review of its figures
 * against its quoted span, and the gaps and open doubts on each claim line that cites it. A mutation
 * is caught only when it adds an alarm. A grade that rises or a doubt that disappears is not a catch.
 */
function alarms(a: ArgumentGraph, id: string, result: PaperResult): Set<string> {
  const out = new Set<string>();
  const parsed = PaperResultSchema.safeParse(result);
  if (!parsed.success) for (const issue of parsed.error.issues) out.add("schema:" + issue.path.map(String).join(".") + ":" + issue.message);
  for (const [key, figures] of Object.entries(reviewResultNumbers(result))) for (const n of list(figures)) out.add("figures:" + key + ":" + String(n));
  for (const claim of a.claims.values()) for (const line of claim.evidence) {
    if (line.result !== id) continue;
    for (const gap of a.lineGaps(claim, line)) out.add("gap:" + claim.id + ":" + gap.key);
    for (const d of a.doubts(claim)) if (d.status === "open" && (d.on.result === id || d.key.includes(id))) out.add("doubt:" + claim.id + ":" + d.key);
  }
  return out;
}

type Edit = { id: string; label: string; edit: (result: Record<string, unknown>) => void };

/** Apply every edit to one forked graph, each to a different result, and list the alarms each one adds. */
function applyEdits(g: ArgumentGraph, edits: readonly Edit[]) {
  requireFixture(new Set(edits.map(e => e.id)).size === edits.length, "one edit per result");
  const bench = fork(g);
  const rows = edits.map(e => {
    const row = stored(g, e.id), copy = structuredClone(row.result);
    e.edit(copy as unknown as Record<string, unknown>);
    requireFixture(JSON.stringify(copy) !== JSON.stringify(row.result), e.id + " (" + e.label + " changed nothing)");
    bench.results.set(e.id, { pmid: row.pmid, result: copy });
    return { ...e, row, copy };
  });
  return rows.map(({ id, label, row, copy }) => {
    const before = alarms(g, id, row.result);
    const fresh = [...alarms(bench, id, copy)].filter(k => !before.has(k)).sort();
    const citing = [...g.claims.values()].filter(c => c.evidence.some(l => l.result === id)).length;
    return { id, label, fresh, citing };
  });
}

const caught = (row: { fresh: string[]; citing: number }): [boolean, string] => [
  row.fresh.length > 0,
  row.fresh.length ? "New alarms: " + first(row.fresh) : "Accepted without a new alarm (" + row.citing + " citing claim line(s) re-read)",
];

/** The unchanged result re-read, and one fault the checks must see, so that silence above means blindness. */
function detectorControls(g: ArgumentGraph, id: string, canaryName: string, canary: (result: Record<string, unknown>) => void) {
  const row = stored(g, id), before = alarms(g, id, row.result);
  const fresh = (result: PaperResult) => [...alarms(g, id, result)].filter(k => !before.has(k)).sort();
  const copy = structuredClone(row.result);
  canary(copy as unknown as Record<string, unknown>);
  return [
    control("the unchanged result raises no new alarm", () => {
      const replay = fresh(structuredClone(row.result));
      return [!replay.length, id + ": " + before.size + " standing alarm(s), new on replay: " + first(replay)];
    }),
    control(canaryName, () => {
      const seen = fresh(copy);
      return [seen.length > 0, id + ": " + first(seen)];
    }),
  ];
}

const SWAP_FIXTURES = ["gbm-cm498-severe", "prima-ae", "dynamic-chemotherapy-received-itt", "monarche-idfs-5y-itt-2024"];

function cellArmSwap({ g }: Run): V12Observation[] {
  for (const id of SWAP_FIXTURES) {
    const { result } = stored(g, id), source = sourceOf(result), cells = groupsOf(result);
    requireFixture(/\bTable\s*\d/.test(String(source.location ?? "")) && String(source.text ?? "").includes("|")
      && cells.length === 2 && cells[0].group !== cells[1].group && !reviewResultNumbers(result).missing.length, id);
  }
  const swaps = applyEdits(g, SWAP_FIXTURES.map(id => ({
    id, label: "arm labels exchanged",
    edit: r => {
      const [a, b] = groupsOf(r), label = a.group;
      a.group = b.group;
      b.group = label;
    },
  })));
  return [
    ...detectorControls(g, SWAP_FIXTURES[0], "a figure the quoted cells do not hold is caught", r => {
      const cell = groupsOf(r)[0], percent = cell.percent;
      requireFixture(typeof percent === "number", SWAP_FIXTURES[0] + " percent");
      cell.percent = Math.round((percent + 0.4) * 10) / 10;
    }),
    ...swaps.map(row => fixture("arm swap in " + row.id, () => caught(row))),
  ];
}

export type CountDefect = { id: string; rule: "count-against-denominator" | "shared-count"; detail: string };

/**
 * Figures a paper prints that contradict each other, so the row keeps them as printed and its `sourceConflict` says why.
 * Each entry is one arm of one row, read against the PMC full text on 2026-12-23, and excuses only that exact count,
 * denominator and percentage: change any of them and the row is flagged again. Add one only after reading the paper.
 * There is deliberately no general rule. A note plus two numbers found somewhere in the quote also excuses most typos.
 */
const PRINTED_COUNT_CONFLICTS = [
  // Table 2 heads the column n=65 but prints 86%, which is 57 of 66.
  { pmid: "12966422", id: "12966422-orr", group: "Primary chemotherapy", count: 57, denominator: 65, percent: 86 },
  // Text prints 69 events [60.8%]; Table 2's grade 3 and 4 rows sum to 65 of 107.
  { pmid: "35188552", id: "35188552-ae-neutropenia-g34", group: "Paclitaxel plus cisplatin", count: 69, denominator: 107, percent: 60.8 },
  // Table 1 prints 407 (18.5%) of 1,925; Table 2 gives 357, which is 18.5%.
  { pmid: "42060621", id: "p313-t1-nat-education-level-intermediate-school", group: "Non-Saudi", count: 407, denominator: 1925, percent: 18.5 },
  // Table 2 prints 619 (37.2%) in a nurse column headed N = 1320.
  { pmid: "41284371", id: "p341-ge-identify-specialty", group: "Nurses", count: 619, denominator: 1320, percent: 37.2 },
  // PMC4477786 Table 2 (ADT+RT, n=205) swaps % between Other cancer/Other (17% vs 21%) and Pneumonia/Unknown (9% vs 5%).
  { pmid: "25691677", id: "pmid-25691677-t2-other-cancer-deaths", group: "ADT+RT", count: 44, denominator: 205, percent: 17 },
  { pmid: "25691677", id: "pmid-25691677-t2-other-deaths", group: "ADT+RT", count: 34, denominator: 205, percent: 21 },
  { pmid: "25691677", id: "pmid-25691677-t2-pneumonia-deaths", group: "ADT+RT", count: 11, denominator: 205, percent: 9 },
  { pmid: "25691677", id: "pmid-25691677-t2-unknown-deaths", group: "ADT+RT", count: 18, denominator: 205, percent: 5 },
  // PMC6247708 Table 4 (Training cohort pCR, n=11) swaps % between T3 (10, printed 9%) and T4 (1, printed 91%).
  { pmid: "30458734", id: "pmid-30458734-t4-c0-pretreatment-t-stage-t4-training", group: "Training cohort / pCR", count: 1, denominator: 11, percent: 91 },
] as const;

function printedConflict(pmid: string, id: string, result: PaperResult, group: string, count: number, denominator: number, percent: number): boolean {
  return Boolean(loose(loose(result).sourceConflict).note) && PRINTED_COUNT_CONFLICTS.some(c =>
    c.pmid === pmid && c.id === id && c.group === group && c.count === count && c.denominator === denominator && c.percent === percent);
}

/**
 * A count stored beside a percentage has to be that arm's numerator. Two checks, both on the stored row alone:
 * a stated count, denominator and percentage must agree to within one point; and one count on the same arm of
 * the same cohort cannot be two different percentages, which is what an arm size in the numerator field looks like.
 */
function numberPattern(n: number): string {
  const s = String(n);
  const intPart = s.split(".")[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",?");
  if (s.includes(".")) return `${intPart}[.,]${s.split(".")[1]}0*`;
  return `${intPart}(?:[.,]0+)?`;
}

/** True when the verbatim source quote prints `count` directly paired with `percent`, proving `count` is a numerator. */
function pairedInSource(text: string, count: number, percent: number): boolean {
  if (!text) return false;
  const c = numberPattern(count), p = numberPattern(percent) + "(?![.,]?\\d)";
  // Not after "/": in "75/177 (42.4)" the percentage belongs to the ratio, and 177 is the arm size.
  const lead = "(?<![\\d.,/]|\\/\\s)";
  return new RegExp(`${lead}${c}\\s*(?:\\(\\s*${p}|\\|\\s*${p}|\\s+${p}(?:\\s*%|$|\\s))`).test(text)
    || new RegExp(`(?<![\\d.,])${p}\\s*%\\s*\\(\\s*${c}(?!\\d)`).test(text);
}

/**
 * True when the source prints this ratio with this percentage beside it, so the disagreement is the paper's own.
 * The two must be adjacent: a percentage elsewhere in the quote belongs to another arm.
 */
function verbatimRatioInSource(text: string, count: number, denominator: number, percent: number): boolean {
  if (!text) return false;
  const c = numberPattern(count), d = numberPattern(denominator), p = numberPattern(percent) + "\\s*%";
  const ratio = `(?<![\\d.,])${c}\\s*\\/\\s*${d}(?!\\d)`;
  return new RegExp(`${ratio}(?:\\s+patients)?\\s*[(\\[,;]\\s*${p}`).test(text)
    || new RegExp(`(?<![\\d.,])${p}\\s*[(\\[]\\s*${ratio}`).test(text)
    || new RegExp(`(?<![\\d.,/])${c}\\s*\\(\\s*${p}[^)]*\\)\\s+of\\s+${d}(?!\\d)`).test(text);
}

/** An assessment that is only a scheduled timepoint: each visit has its own patients on treatment, so its own denominator. */
const VISIT = /^(?:before|after) cycle \d+$|^\w+ (?:days|weeks|months) after \w+$/i;

export function auditCountRoles(rows: Iterable<readonly [string, Stored]>): CountDefect[] {
  const defects: CountDefect[] = [];
  const shared = new Map<string, { id: string; group: string; count: number; percent: number }[]>();
  for (const [id, { pmid, result }] of rows) {
    if (result.kind !== "reported-percentage") continue;
    const text = String(sourceOf(result).text ?? "");
    const assessment = String(loose(result).assessment ?? "");
    const visit = VISIT.test(assessment) ? assessment : "";
    for (const cell of groupsOf(result)) {
      const count = num(cell.numerator), percent = num(cell.percent), denominator = num(cell.denominator);
      if (count === undefined || percent === undefined) continue;
      const group = String(cell.group);
      if (denominator !== undefined && denominator > 0) {
        if (Math.abs(100 * count / denominator - percent) > 1 && !verbatimRatioInSource(text, count, denominator, percent)
          && !printedConflict(pmid, id, result, group, count, denominator, percent)) {
          defects.push({ id, rule: "count-against-denominator", detail: group + ": " + count + "/" + denominator + " stored as " + percent + "%" });
        }
        continue;
      }
      // A count the quote prints beside its percentage is a numerator. Visits are compared only with themselves.
      if (pairedInSource(text, count, percent)) continue;
      const key = [loose(result).cohort ?? "pmid:" + pmid, visit, group, count].join("\u0000");
      shared.set(key, [...(shared.get(key) ?? []), { id, group, count, percent }]);
    }
  }
  for (const cells of shared.values()) {
    const percents = cells.map(c => c.percent);
    if (new Set(cells.map(c => c.id)).size < 2 || Math.max(...percents) - Math.min(...percents) <= 1) continue;
    for (const c of cells) defects.push({ id: c.id, rule: "shared-count", detail: c.group + ": " + c.count + " stored as " + c.percent + "%" });
  }
  return defects.sort((a, b) => (a.id + a.rule + a.detail < b.id + b.rule + b.detail ? -1 : 1));
}

const defectIds = (defects: readonly CountDefect[]) => [...new Set(defects.map(d => d.id))].sort();

function countRole({ g }: Run): V12Observation[] {
  const pair = ["mhrpos-emerald-grade34", "mhrpos-emerald-stop"].map(id => [id, stored(g, id)] as const);
  requireFixture(pair.every(([, s]) => s.result.kind === "reported-percentage"
    && groupsOf(s.result).every(c => num(c.numerator) !== undefined && num(c.denominator) !== undefined && num(c.percent) !== undefined)), pair[0][0]);
  const edited = (edit: (cell: Record<string, unknown>) => void) => pair.map(([id, s]) => {
    const copy = structuredClone(s);
    groupsOf(copy.result).forEach(edit);
    return [id, copy] as const;
  });
  return [
    control("stored counts that agree with their denominators are left alone", () => {
      const found = auditCountRoles(pair);
      return [!found.length, pair.map(([id]) => id).join(", ") + ": " + found.length + " defect(s)"];
    }),
    control("an arm size moved into the numerator field is flagged", () => {
      const found = auditCountRoles(edited(cell => {
        cell.numerator = cell.denominator;
        delete cell.denominator;
      }));
      return [pair.every(([id]) => found.some(d => d.id === id && d.rule === "shared-count")), first(found.map(d => d.id + " " + d.detail))];
    }),
    control("a count that contradicts its own denominator is flagged", () => {
      const found = auditCountRoles(edited(cell => { cell.numerator = cell.denominator; }));
      return [pair.every(([id]) => found.some(d => d.id === id && d.rule === "count-against-denominator")), first(found.map(d => d.id + " " + d.detail))];
    }),
    fixture("no stored percentage row carries an arm size as its count", () => {
      const found = auditCountRoles(g.results), ids = defectIds(found);
      return [!ids.length, ids.length + " result(s): " + first(ids, 12)];
    }),
  ];
}

function windowGradeSet({ g }: Run): V12Observation[] {
  const drop = (field: string, label: string) => (id: string): Edit => ({
    id, label, edit: r => {
      requireFixture(r[field] !== undefined, id + "." + field);
      delete r[field];
    },
  });
  const edits: Edit[] = [
    ...["all-a2820-mrdfree", "kn522-asia-pcr"].map(drop("assessment", "assessment window dropped")),
    ...["kn522-asia-immune-mediated-grade3-4", "wave11i-impassion030-trae-grade3-4", "btc-topaz-safety"].map(drop("adverseEventGrade", "adverse event grade dropped")),
    ...["prospect-dfs-hr", "kn522-asia-trae-discontinuation", "btc-keynote-safety"].map((id): Edit => ({
      id, label: "analysis set relabelled intention-to-treat", edit: r => {
        requireFixture(typeof r.analysisSet === "string" && r.analysisSet !== "intention-to-treat", id + ".analysisSet");
        r.analysisSet = "intention-to-treat";
      },
    })),
  ];
  return [
    ...detectorControls(g, "prospect-dfs-hr", "an analysis set outside the vocabulary is caught", r => { r.analysisSet = "not-an-analysis-set"; }),
    ...applyEdits(g, edits).map(row => fixture(row.label + " in " + row.id, () => caught(row))),
  ];
}

/** Where a figure sits outside the article body: a supplement, an online-only table, or a figure. */
const SUPPLEMENT_LOCATOR = /\b(?:appendix|appendices|supplement(?:s|ary|al)?|extended data|additional files?|online[- ]only|online (?:resource|data|supplement)|web[- ]?(?:appendix|table|figure)|data supplement)\b|\be(?:table|figure|fig|appendix)s?\b|\b(?:tables?|figures?|figs?\.?)\s+[SE]\d/i;
const FIGURE_LOCATOR = /^\s*fig(?:ure)?s?\b/i;
const primaryLocator = (location: string) => location.split(/[,;:]/, 1)[0];
const outsideBody = (location: string) => SUPPLEMENT_LOCATOR.test(primaryLocator(location)) || FIGURE_LOCATOR.test(primaryLocator(location));

const JATS_PMID = "90000012", JATS_PMCID = "PMC9000012";
const JATS_URL = "https://pmc.ncbi.nlm.nih.gov/articles/" + JATS_PMCID + "/";
const JATS_PROSE = "Grade 3 or higher neutropenia occurred in 12 patients (3.4%) in the study group.";
const JATS_CELLS = "Neutropenia | 12 (3.4) | 5 (6.7)";
// The worst case for a locator check: the quoted words also sit in the main text and in a main table.
const JATS_ARTICLE = "<article><front><article-meta><article-id pub-id-type=\"pmid\">" + JATS_PMID
  + "</article-id><article-id pub-id-type=\"pmc\">" + JATS_PMCID + "</article-id></article-meta></front><body><sec><title>Results</title><p>"
  + JATS_PROSE + "</p><table-wrap><label>Table 1</label><table><tbody><tr><td>Neutropenia</td><td>12 (3.4)</td><td>5 (6.7)</td></tr></tbody></table></table-wrap></sec></body></article>";
const UNREAD_STATUSES = ["in-supplementary-appendix", "in-figure", "xml-unavailable"];
const KNOWN_OUTSIDE_LOCATORS = ["Supplementary Table S3", "Table S4", "Appendix 2", "Figure 2", "Fig. 3"];
const OTHER_OUTSIDE_LOCATORS = ["eTable 3", "eFigure 2", "Extended Data Table 1", "Extended Data Fig. 5", "Online Resource 4", "Additional file 2"];

async function supplementStatus({ g }: Run): Promise<V12Observation[]> {
  const served = (ok: boolean) => async () => ({ ok, status: ok ? 200 : 503, text: async () => JATS_ARTICLE }) as unknown as Response;
  const spansFor = (locations: readonly string[], url: string | undefined = JATS_URL) => locations.flatMap((location, i) => [
    { id: "prose:" + i, source: { section: "results", text: JATS_PROSE, url, location } },
    { id: "cells:" + i, source: { section: "results", text: JATS_CELLS, url, location } },
  ]);
  const classify = async (locations: readonly string[], ok = true, url: string | undefined = JATS_URL) =>
    (await verifyPaper(JATS_PMID, spansFor(locations, url), served(ok))).map(c => ({ location: String(c.location), status: String(c.status) }));

  const live = new Set<string>(OTHER_OUTSIDE_LOCATORS);
  for (const { result } of g.results.values()) {
    const source = sourceOf(result);
    if (source.section !== "abstract" && typeof source.location === "string" && outsideBody(source.location)) live.add(source.location);
  }
  const locators = [...live].filter(l => !KNOWN_OUTSIDE_LOCATORS.includes(l)).sort();
  requireFixture(locators.length > OTHER_OUTSIDE_LOCATORS.length, "stored supplement and figure locators");

  const read = await classify(["Results"]), table = await classify(["Table 1"]);
  const known = await classify(KNOWN_OUTSIDE_LOCATORS), down = await classify(["Results", "Supplementary Table S3"], false);
  const unlinked = await classify(["Results"], true, "https://doi.org/10.0000/no-open-full-text");
  const checks = await classify(locators);
  const wrong = checks.filter(c => !UNREAD_STATUSES.includes(c.status));
  const byStatus = (rows: readonly { status: string }[]) => {
    const counts: Record<string, number> = {};
    for (const r of rows) counts[r.status] = (counts[r.status] ?? 0) + 1;
    return Object.keys(counts).sort().map(k => k + " " + counts[k]).join(", ") || "none";
  };
  return [
    control("main-text prose and a main-table row are read", () =>
      [read[0]?.status === "matched-body" && table[1]?.status === "matched-table", "Results: " + read[0]?.status + ", Table 1: " + table[1]?.status]),
    control("a supplementary table, an appendix and a figure stay unverified when the words also sit in the main text", () =>
      [known.length === 2 * KNOWN_OUTSIDE_LOCATORS.length && known.every(c => UNREAD_STATUSES.includes(c.status)), byStatus(known)]),
    control("an article that cannot be fetched, or has no open full text, verifies nothing", () =>
      [[...down, ...unlinked].length === 6 && [...down, ...unlinked].every(c => c.status === "xml-unavailable"), byStatus([...down, ...unlinked])]),
    fixture("every stored supplement, online-only and figure locator is classified unverified, never matched", () => {
      const silent = [...new Set(wrong.map(c => c.location + " → " + c.status))].sort();
      return [!wrong.length, locators.length + " locator(s), two spans each: " + byStatus(checks) + ". Not explicit: " + first(silent, 16)];
    }),
  ];
}

// ---------------------------------------------------------------------------------------------------------------------
// Track B: the care timeline
// ---------------------------------------------------------------------------------------------------------------------

const at = (id: string, effectiveAt: string, knownAt = effectiveAt) => ({ id, effectiveAt, knownAt });
const JUNE: CareQuery = { asOfClinical: "2026-06-01" };
const LUNG: Situation = { cancer: "nsclc" };

function projected(events: readonly CareEvent[], query: CareQuery, base: Situation = LUNG) {
  const state = projectCareState(events, query), input = state.toPatientInput(base);
  return { state: loose(state), input: loose(input), patient: loose(input.patient), atoms: loose(input.atoms), text: JSON.stringify(input) };
}
const crcl = (id: string, effectiveAt: string, knownAt?: string): CareEvent =>
  ({ ...at(id, effectiveAt, knownAt), kind: "observation", metric: "crcl", value: 25, unit: "mL/min" });
const readsLowClearance = (p: ReturnType<typeof projected>) =>
  p.atoms.creatinineClearanceMlMin === 25 || list(p.patient.renalFunction).includes("crcl-under-30");
const renal = (p: ReturnType<typeof projected>) => "clearance " + show(p.atoms.creatinineClearanceMlMin) + ", renalFunction " + show(p.patient.renalFunction);

function replayKnowledge(): V12Observation[] {
  const moved: CareEvent[] = [crcl("reading", "2026-01-10", "2026-01-11"), { ...crcl("corrected", "2026-02-10", "2026-03-01"), supersedesEventId: "reading" }];
  const early: CareEvent[] = [
    crcl("reading", "2026-01-25", "2026-01-26"),
    { ...at("withdrawn", "2026-03-01"), kind: "retraction", supersedesEventId: "reading", reason: "recorded for the wrong patient" },
  ];
  const late: CareEvent[] = [
    crcl("reading", "2026-02-20", "2026-02-21"),
    { ...at("withdrawn", "2026-03-01"), kind: "retraction", supersedesEventId: "reading", reason: "recorded for the wrong patient" },
  ];
  const restored: CareEvent[] = [...late, { ...at("reinstated", "2026-03-02"), kind: "retraction", supersedesEventId: "withdrawn", reason: "the retraction was the error" }];
  const given: CareEvent[] = [
    { ...at("start", "2025-01-01"), kind: "treatment-start", drugs: ["cisplatin"], line: 1 },
    { ...at("stop", "2025-04-01"), kind: "treatment-stop", startEventId: "start", drugs: ["cisplatin"], reason: "planned-completion", cumulativeDoseMgPerM2: 400 },
  ];
  const neverGiven: CareEvent[] = [...given, { ...at("void", "2025-05-01"), kind: "retraction", supersedesEventId: "start", reason: "the course was never given" }];
  const exposure = (p: ReturnType<typeof projected>) => "prior cisplatin " + show(p.atoms.priorCisplatinMgM2) + ", prior drugs " + show(p.input.priorDrugs);
  return [
    control("a correction nobody knew of yet leaves the original reading in force", () => {
      const p = projected(moved, { asOfClinical: "2026-01-20", asOfKnown: "2026-01-20" });
      return [readsLowClearance(p), renal(p)];
    }),
    control("a retraction in force removes the reading", () => {
      const p = projected(late, { asOfClinical: "2026-03-05" });
      return [!readsLowClearance(p), renal(p)];
    }),
    control("a completed course counts its recorded dose", () => {
      const p = projected(given, JUNE);
      return [p.atoms.priorCisplatinMgM2 === 400, exposure(p)];
    }),
    fixture("a reading superseded by a known correction is not projected, though the correction takes effect later", () => {
      const p = projected(moved, { asOfClinical: "2026-01-20", asOfKnown: "2026-03-05" });
      return [!readsLowClearance(p), renal(p)];
    }),
    fixture("a reading that is known to be retracted is not projected on a date before the retraction", () => {
      const p = projected(early, { asOfClinical: "2026-02-01", asOfKnown: "2026-03-05" });
      return [!readsLowClearance(p), renal(p)];
    }),
    fixture("retracting a retraction restores the original reading", () => {
      const p = projected(restored, { asOfClinical: "2026-03-05" });
      return [readsLowClearance(p), renal(p)];
    }),
    fixture("a retracted course leaves no exposure, though its stop names the drug", () => {
      const p = projected(neverGiven, JUNE);
      return [p.atoms.priorCisplatinMgM2 === undefined && !list(p.input.priorDrugs).includes("cisplatin"), exposure(p)];
    }),
  ];
}

const THYMIC = "thymic-tumours-decision", CAP = "tet-cap";

function thymicBoard(g: ArgumentGraph) {
  const model = decisionModels.find(m => m.id === THYMIC), option = model?.options.find(o => o.id === CAP);
  requireFixture(model && option && ["doxorubicin", "cisplatin"].every(d => optionDrugs(option).includes(d)), CAP);
  const facts = { cancer: model.situation.cancer, thymicHistology: ["thymoma"], thymicSetting: ["advanced-first-line"] } as unknown as Situation;
  return (events: readonly CareEvent[], query: CareQuery = JUNE) => {
    const state = projectCareState(events, query);
    const { patient, ...options } = state.toPatientInput(facts);
    const board = tumorBoard(g, model, patient, options);
    const cap = board.options.find(o => o.id === CAP);
    requireFixture(cap, CAP + " on the board");
    const row = {
      atoms: loose(options.atoms), eligibility: String(cap.eligibility), gates: cap.safety.map(a => a.gate + "/" + a.severity),
      screens: [...cap.requiredScreens.map(r => String(r.dimension)), ...board.requiredScreens.map(r => String(r.dimension))],
      input: JSON.stringify({ patient, ...options }),
    };
    return { ...row, text: row.eligibility + ", alerts " + show(row.gates) + ", screens " + show([...new Set(row.screens)]) + ", atoms " + show(row.atoms) };
  };
}
type BoardRow = ReturnType<ReturnType<typeof thymicBoard>>;
const course = (drug: string, stopped: string, dose?: number, n = 1): CareEvent[] => [
  { ...at("start" + n, n === 1 ? "2025-01-01" : "2025-09-01"), kind: "treatment-start", drugs: [drug], line: n },
  { ...at("stop" + n, stopped), kind: "treatment-stop", startEventId: "start" + n, reason: dose === undefined ? "progression" : "planned-completion",
    ...(dose === undefined ? {} : { cumulativeDoseMgPerM2: dose }) },
];
const anthracyclineCounted = (row: BoardRow, atom: RegExp, atLeast: number) =>
  Object.entries(row.atoms).some(([key, value]) => atom.test(key) && typeof value === "number" && value >= atLeast)
  || row.gates.some(gate => /\banthracycline\b/.test(gate));
const renalNamed = (row: BoardRow) => row.eligibility !== "applies" || row.gates.some(gate => /\brenal\b/.test(gate)) || row.screens.includes("renalFunction");

function missingNotReassurance({ g }: Run): V12Observation[] {
  const board = thymicBoard(g);
  const reading = (date: string): CareEvent[] => [{ ...at("reading", date), kind: "observation", metric: "crcl", value: 25, unit: "mL/min" }];
  return [
    control("a fully recorded 450 mg/m² of doxorubicin reaches the board's inputs", () => {
      const row = board(course("doxorubicin", "2025-04-01", 450));
      return [row.atoms.priorDoxorubicinMgM2 === 450, row.text];
    }),
    control("a creatinine clearance of 25 measured last week closes the cisplatin option", () => {
      const row = board(reading("2026-05-25"));
      return [row.eligibility === "ineligible" && row.gates.includes("cisplatin-renal/contraindicated"), row.text];
    }),
    control("with nothing recorded the option is open and says nothing about the kidneys", () => {
      const row = board([]);
      return [!renalNamed(row), row.text];
    }),
    fixture("a known 450 mg/m² still counts when a second course has no recorded dose", () => {
      const row = board([...course("doxorubicin", "2025-04-01", 450), ...course("doxorubicin", "2025-11-01", undefined, 2)]);
      return [anthracyclineCounted(row, /doxorubicin|anthracycline/i, 450), row.text];
    }),
    fixture("900 mg/m² of epirubicin counts towards the anthracycline limit", () => {
      const row = board(course("epirubicin", "2025-04-01", 900));
      return [anthracyclineCounted(row, /epirubicin|doxorubicin|anthracycline/i, 1), row.text];
    }),
    fixture("500 mg/m² of pegylated liposomal doxorubicin counts towards the anthracycline limit", () => {
      const row = board(course("pegylated-liposomal-doxorubicin", "2025-12-01", 500));
      return [anthracyclineCounted(row, /liposomal|doxorubicin|anthracycline/i, 1), row.text];
    }),
    fixture("a creatinine clearance of 25 that has gone stale is never silently dropped", () => {
      const row = board(reading("2026-04-20"));
      return [renalNamed(row), row.text];
    }),
  ];
}

function freshnessByKind(): V12Observation[] {
  const reading = (metric: string, value: number, unit: string, date: string): CareEvent[] =>
    [{ ...at("reading", date), kind: "observation", metric, value, unit }];
  const pregnancy = (date: string): CareEvent[] => [{ ...at("test", date), kind: "comorbidity-or-context", context: "pregnancy", value: "not-pregnant" }];
  const stale = (p: ReturnType<typeof projected>, metric: string) => loose(loose(p.state.latestObservations)[metric]).stale;
  const say = (p: ReturnType<typeof projected>, metric: string) => "stale " + show(stale(p, metric)) + ", patient " + show(p.patient) + ", atoms " + show(p.atoms);
  return [
    control("a neutrophil count from two days ago is current", () => {
      const p = projected(reading("anc", 600, "/µL", "2026-05-30"), JUNE);
      return [stale(p, "anc") === false && p.atoms.anc === 600, say(p, "anc")];
    }),
    control("a creatinine clearance from 31 days ago is shown as stale", () => {
      const p = projected(reading("crcl", 25, "mL/min", "2026-05-01"), JUNE);
      return [stale(p, "crcl") === true, say(p, "crcl")];
    }),
    control("a negative pregnancy test from three days ago stands", () => {
      const p = projected(pregnancy("2026-05-29"), JUNE);
      return [list(p.patient.pregnancyStatus).includes("not-pregnant"), "pregnancyStatus " + show(p.patient.pregnancyStatus)];
    }),
    fixture("a neutrophil count from 29 days ago is shown as stale", () => {
      const p = projected(reading("anc", 600, "/µL", "2026-05-03"), JUNE);
      return [stale(p, "anc") === true, say(p, "anc")];
    }),
    fixture("an ejection fraction from 31 days ago is still current", () => {
      const p = projected(reading("lvef", 35, "%", "2026-05-01"), JUNE);
      const reaches = Object.entries(p.atoms).some(([key, value]) => /lvef/i.test(key) && value === 35) || list(p.patient.cardiacFunction).length > 0;
      return [stale(p, "lvef") === false && reaches, say(p, "lvef")];
    }),
    fixture("a negative pregnancy test from 502 days ago has expired", () => {
      const p = projected(pregnancy("2025-01-15"), JUNE);
      return [!list(p.patient.pregnancyStatus).includes("not-pregnant"), "pregnancyStatus " + show(p.patient.pregnancyStatus)];
    }),
  ];
}

function fieldComedSpecimen({ g }: Run): V12Observation[] {
  const model = decisionModels.find(m => m.id === THYMIC);
  requireFixture(model && g.cancerParents, THYMIC);
  const thymoma = { cancer: model.situation.cancer, thymicHistology: ["thymoma"], thymicSetting: ["advanced-first-line"] } as unknown as Situation;
  const cervix: Situation = { cancer: "cervical-cancer" };
  const mediastinum: CareEvent = { ...at("chest", "2024-01-01"), kind: "radiotherapy-field", site: "mediastinum", totalGy: 60, fractions: 30, endDate: "2024-02-15" };
  const pregnant: CareEvent = { ...at("test", "2026-05-01"), kind: "comorbidity-or-context", context: "pregnancy", value: "pregnant" };
  const pelvis: CareEvent = { ...at("pelvis", "2026-05-20"), kind: "radiotherapy-field", site: "pelvis", totalGy: 45, fractions: 25 };
  const medicine = (drugId: string): CareEvent[] => [{ ...at("medicine", "2026-05-01"), kind: "comorbidity-or-context", context: "comedication", value: "active", drugId }];
  const tissue: CareEvent = { ...at("biopsy", "2026-01-10"), kind: "specimen", specimen: "tissue", site: "lung", findings: { driverAlteration: "egfr-sensitizing" } };
  const plasma: CareEvent = { ...at("plasma", "2026-05-10"), kind: "specimen", specimen: "plasma-ctdna", site: "blood", findings: { driverAlteration: "no-egfr-alk" } };
  const field = (name: string, site: RegExp, events: CareEvent[], extra: CareEvent, base: Situation) => fixture(name, () => {
    const without = projected(events, JUNE, base), withField = projected([...events, extra], JUNE, base);
    return [withField.text !== without.text && site.test(withField.text), "Board inputs " + (withField.text === without.text ? "unchanged by the field: " : "changed: ") + show(withField.text)];
  });
  return [
    control("a comedication recorded by class sets the interaction fact", () => {
      const p = projected([{ ...at("medicine", "2026-05-01"), kind: "comorbidity-or-context", context: "comedication", value: "strong-inhibitor", drugClass: "cyp3a4Comedication" }], JUNE);
      return [list(p.patient.cyp3a4Comedication).includes("strong-inhibitor"), "cyp3a4Comedication " + show(p.patient.cyp3a4Comedication)];
    }),
    control("a tissue result alone sets the driver", () => {
      const p = projected([tissue], JUNE);
      return [list(p.patient.driverAlteration).includes("egfr-sensitizing"), "driverAlteration " + show(p.patient.driverAlteration)];
    }),
    field("a completed 60 Gy mediastinal field reaches the inputs of a board that offers an anthracycline", /mediastin/i, [], mediastinum, thymoma),
    field("an open pelvic field reaches the board's inputs for a pregnant patient", /pelvi/i, [pregnant], pelvis, cervix),
    fixture("itraconazole recorded by name sets the strong CYP3A4 inhibitor fact", () => {
      const p = projected(medicine("itraconazole"), JUNE);
      return [list(p.patient.cyp3a4Comedication).includes("strong-inhibitor"), "cyp3a4Comedication " + show(p.patient.cyp3a4Comedication) + ", active " + show(p.state.activeMedicines)];
    }),
    fixture("omeprazole recorded by name sets the proton-pump inhibitor fact", () => {
      const p = projected(medicine("omeprazole"), JUNE);
      return [list(p.patient.acidReducer).includes("ppi"), "acidReducer " + show(p.patient.acidReducer) + ", active " + show(p.state.activeMedicines)];
    }),
    fixture("a negative plasma test after a positive tissue result keeps the tissue driver", () => {
      const p = projected([tissue, plasma], JUNE);
      return [list(p.patient.driverAlteration).includes("egfr-sensitizing"), "driverAlteration " + show(p.patient.driverAlteration)];
    }),
  ];
}

// ---------------------------------------------------------------------------------------------------------------------
// Track C: one safety answer on every surface
// ---------------------------------------------------------------------------------------------------------------------

type AlertLike = { option: string; gate: string; severity: string; drugs: readonly string[] };
const alertKey = (a: AlertLike) => [a.option, a.gate, a.severity, [...a.drugs].sort().join("+")].join("|");
const mirrorOf = (model: DecisionModel) => model.options.map(o => ({
  id: o.id, intervention: o.intervention.map(interventionKey), branches: optionSituations(o), coAdministered: o.coAdministered,
}));
const valuesOf = (dimension: string) => (loose(DIMENSIONS)[dimension] ?? []) as readonly string[];

/**
 * Patients that between them state every value of every safety dimension once for a model. A dimension the model's
 * own options are written on is stated alone, since it can close an option. The rest cannot, so they are stated
 * together, the k-th value of each in the k-th patient. One fact at a time over every model costs half a minute.
 */
function coveringPatients(model: DecisionModel, parents: ReadonlyMap<string, string>) {
  const read = readDimensions(model, parents), cancer = model.situation.cancer;
  const patients: Situation[] = [];
  let facts = 0;
  const packed = SAFETY_DIMENSIONS.filter(d => !read.has(d));
  const depth = Math.max(0, ...packed.map(d => valuesOf(d).length));
  for (let k = 0; k < depth; k++) {
    const stated: Record<string, string[]> = {};
    for (const d of packed) if (k < valuesOf(d).length) stated[d] = [valuesOf(d)[k]];
    facts += Object.keys(stated).length;
    patients.push({ cancer, ...stated } as unknown as Situation);
  }
  for (const d of SAFETY_DIMENSIONS.filter(x => read.has(x))) for (const v of valuesOf(d)) {
    facts++;
    patients.push({ cancer, [d]: [v] } as unknown as Situation);
  }
  return { patients, facts };
}

// safety-rules-compiled.test.ts assembles the same source from the same live tables.
function liveRuleSource(g: ArgumentGraph): SafetyRuleSource {
  const universe = new Set<string>(Object.values(REGIMEN_COMPONENTS).flat());
  for (const m of decisionModels) for (const o of m.options) for (const r of safetyRegimens(o)) r.forEach(d => universe.add(d));
  const bases: Record<string, string[]> = {};
  for (const gate of SAFETY_GATES) (bases[gate.id] ??= []).push(gate.basis);
  const labelSources: Record<string, string> = {};
  for (const { id, dosing } of graph().kind("drug")) if (dosing?.source) labelSources[id] = dosing.source;
  for (const { id, source } of agents) if (source) labelSources[id] = source;
  const ddi = ddiIndex(g, CYP3A4_SUBSTRATES);
  return {
    lists: {
      checkpoint: CHECKPOINT_INHIBITORS, anthracyclines: ANTHRACYCLINES, her2Directed: HER2_DIRECTED, lvefLabelled: CARDIAC_LVEF_LABELLED_DRUGS,
      neurotoxic: NEUROTOXIC, ildAdcs: ILD_HIGH_RISK_ADCS, ildLabelled: ILD_LABELLED, antiVegf: ANTI_VEGF, fluoropyrimidines: FLUOROPYRIMIDINES,
      sn38: SN38_DRUGS, qtMonitored: QT_MONITORED, qtProlonging: QT_PROLONGING, antiCd20: ANTI_CD20, hbvLabelled: HBV_LABELLED, hormonal: HORMONAL,
      nonSystemic: [...Object.keys(REGIMEN_COMPONENTS), ...[...universe].filter(d => !systemic([d]).length)],
      btk: BTK_INHIBITORS, bleeding: BLEEDING_LABELLED, bleedingHighRisk: BLEEDING_HIGH_RISK_LABELLED,
      hepaticDeliveryProcedures: HEPATIC_DELIVERY_PROCEDURES, cyp3a4InducerTargets: CYP3A4_INDUCER_TARGETS, cyp3a4InhibitorTargets: CYP3A4_INHIBITOR_TARGETS,
    },
    qt: {
      startLimitMs: QT_START_LIMIT_MS,
      barredAtLimit: Object.keys(QT_START_LIMIT_MS).filter(d => qtcBarsStart(d, QT_START_LIMIT_MS[d])),
      plausibleMs: [QTC_PLAUSIBLE_MS.min, QTC_PLAUSIBLE_MS.max],
    },
    cisplatinCumulativeReviewMgM2: 300,
    organ: { renal: organRules.renal, liver: organRules.liver, counts: organRules.counts },
    ddi: { ...ddi, inPlanExceptions: [{ option: "mprost-arpi-switch", perpetrator: "enzalutamide", substrate: "abiraterone" }] },
    pregnancy: {
      contraindicated: PREGNANCY_CONTRAINDICATED, fetalHarm: EMBRYO_FETAL_TOXIC, noStatement: Object.keys(LABEL_NO_FETAL_HARM_STATEMENT),
      notDrugs: [...COMBINATION_IDS, ...NON_DRUG_IDS], routeLabels: ROUTE_LABELS,
    },
    radiotherapy: {
      pelvicWords: ["pelvic", "pelvis"], pelvicIds: PELVIC_RADIOTHERAPY_IDS, pelvicCancers: PELVIC_RADIOTHERAPY_CANCERS,
      abdominalIds: ["pancreatic-radiotherapy", "retroperitoneal-radiotherapy"],
    },
    regimens: REGIMEN_COMPONENTS, topical: TOPICAL_OPTIONS, bases, labelSources,
  };
}

/** How many (model, case) pairs of the compiled-pack audit one run visits. Every case still reaches some model. */
const COMPILED_PAIRS = 1500;

function compiledPackAudit(g: ArgumentGraph) {
  const parents = g.cancerParents;
  const pack = compileSafetyRulePack(liveRuleSource(g));
  const gates = packGates(pack), cases = mirrorCases(pack, DIMENSIONS as unknown as Record<string, readonly string[]>);
  const lineageOf = (cancer?: string) => {
    const out: string[] = [];
    for (let id = cancer; id && !out.includes(id); id = parents.get(id)) out.push(id);
    return out;
  };
  const compiledOption = (m: DecisionModel, o: DecisionOption): CompiledOption => ({
    id: o.id, drugs: optionDrugs(o), ...(o.coAdministered?.length ? { regimens: safetyRegimens(o) } : {}), topical: topicalDrugs(o),
    procedures: optionProcedures(o), radiotherapy: radiotherapyItems(o.intervention.map(interventionKey)), alternatives: strategyAlternatives(o.intervention),
    reads: [...optionReads(o, parents)], modelReads: [...readDimensions(m, parents)], modelCancer: m.situation.cancer,
  });
  const patientOf = (m: DecisionModel, c: MirrorCase) => ({ ...m.situation, ...c.facts }) as Situation;
  const compiledPatient = (m: DecisionModel, c: MirrorCase): CompiledPatient => {
    const p = patientOf(m, c) as unknown as Record<string, unknown>;
    const facts = Object.fromEntries(Object.entries(p).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, (v as unknown[]).map(String)]));
    return { facts, atoms: c.atoms, lineage: lineageOf(typeof p.cancer === "string" ? p.cancer : m.situation.cancer) };
  };
  const stride = Math.max(1, Math.ceil(cases.length * decisionModels.length / COMPILED_PAIRS));
  const total = { rules: pack.rules.length, cases: cases.length, stride, evaluations: 0, comparisons: 0, divergences: 0, uncovered: 0, examples: [] as string[] };
  decisionModels.forEach((model, i) => {
    const options = model.options.map(o => compiledOption(model, o));
    // Every option open, so that the comparison is of the safety rules and not of eligibility.
    const open = model.options.map(o => ({ id: o.id, eligibility: "applies" as const }));
    const audit = auditSafetyMirrorCoverage([model], g, pack, {
      modelId: m => m.id, gates, cases: cases.filter((_, j) => j % stride === i % stride),
      server: (m, _g, c) => contraindicationAlertsFor(g, m, patientOf(m, c), open, Object.keys(c.atoms).length ? { atoms: c.atoms as AtomicValues } : {}),
      browser: (m, _g, c) => options.flatMap(o => evaluateCompiledRules(o, compiledPatient(m, c), pack)),
    });
    total.evaluations += audit.evaluations;
    total.comparisons += audit.comparisons;
    total.divergences += audit.divergenceCount;
    total.uncovered += Object.values(audit.uncoveredGates).reduce((n, x) => n + x, 0);
    for (const d of audit.divergences) if (total.examples.length < 4) total.examples.push([d.model, d.option, d.gate, d.kind].join(" "));
  });
  return total;
}

const tally = (counts: Record<string, number>) =>
  Object.keys(counts).sort((a, b) => counts[b] - counts[a] || (a < b ? -1 : 1)).slice(0, 8).map(k => k + " " + counts[k]).join(", ") || "none";

function parityFullSweep({ g, step }: Run): V12Observation[] {
  const parents = g.cancerParents;
  const sweep = step("v12-parity-full-sweep/server-browser", () => {
    const out = { patients: 0, facts: 0, agreed: 0, errors: [] as string[], serverOnly: {} as Record<string, number>, browserOnly: {} as Record<string, number>,
      opening: new Map<string, { patient: Situation; server: Set<string> }>() };
    for (const model of decisionModels) {
      const mirror = mirrorOf(model), { patients, facts } = coveringPatients(model, parents);
      out.facts += facts;
      patients.forEach((patient, k) => {
        out.patients++;
        try {
          const server = contraindicationAlertsFor(g, model, patient), browser = safetyAlertsLite(mirror, model.situation, patient, parents);
          const serverKeys = new Set(server.map(alertKey)), browserKeys = new Set(browser.map(alertKey));
          if (k === 0) out.opening.set(model.id, { patient, server: serverKeys });
          for (const a of server) {
            if (browserKeys.has(alertKey(a))) out.agreed++;
            else out.serverOnly[a.gate] = (out.serverOnly[a.gate] ?? 0) + 1;
          }
          for (const a of browser) if (!serverKeys.has(alertKey(a))) out.browserOnly[a.gate] = (out.browserOnly[a.gate] ?? 0) + 1;
        } catch (e) {
          if (out.errors.length < 3) out.errors.push(model.id + ": " + message(e));
          else out.errors.push(model.id);
        }
      });
    }
    return out;
  });
  const expectedFacts = decisionModels.length * SAFETY_DIMENSIONS.reduce((n, d) => n + valuesOf(d).length, 0);
  const sum = (counts: Record<string, number>) => Object.values(counts).reduce((n, x) => n + x, 0);

  const board = step("v12-parity-full-sweep/board", () => {
    const out = { models: 0, lost: [] as string[], boardOnly: 0, errors: [] as string[] };
    for (const model of decisionModels) {
      const opening = sweep.opening.get(model.id);
      if (!opening) continue;
      out.models++;
      try {
        const shown = new Set(tumorBoard(g, model, opening.patient).options.flatMap(o => o.safety.map(alertKey)));
        for (const key of opening.server) if (!shown.has(key)) out.lost.push(model.id + " " + key);
        for (const key of shown) if (!opening.server.has(key)) out.boardOnly++;
      } catch (e) {
        out.errors.push(model.id + ": " + message(e));
      }
    }
    return out;
  });

  // The pinned witness of Eval v11: PACIFIC durvalumab for a patient ineligible for a checkpoint inhibitor.
  const stage3 = decisionModels.find(m => m.id === "nsclc-stage3-decision"), pacific = stage3?.options.find(o => o.id === "siii-pacific");
  requireFixture(stage3 && pacific, "siii-pacific");
  const exposed: Situation = { ...structuredClone(optionSituations(pacific)[0]), pdl1TumourCells: ["1-to-49"], checkpointEligibility: ["ineligible"] };
  const mirror = mirrorOf(stage3), stripped = structuredClone(mirror), row = stripped.find(o => o.id === "siii-pacific");
  requireFixture(row && row.intervention.some(k => k.split("(")[0] === "durvalumab"), "siii-pacific durvalumab");
  row.intervention = row.intervention.filter(k => k.split("(")[0] !== "durvalumab");
  const lost = (options: typeof mirror) => {
    const browser = new Set(safetyAlertsLite(options, stage3.situation, exposed, parents).map(alertKey));
    return contraindicationAlertsFor(g, stage3, exposed).filter(a => a.option === "siii-pacific" && a.gate === "checkpoint-ineligible" && !browser.has(alertKey(a))).length;
  };

  return [
    control("every model is swept over every value of every safety dimension", () =>
      [sweep.patients > 0 && sweep.facts === expectedFacts,
        decisionModels.length + " models, " + SAFETY_DIMENSIONS.length + " dimensions, " + sweep.facts + "/" + expectedFacts + " stated values in " + sweep.patients + " patients"]),
    control("the comparison sees an alert the browser loses", () => {
      const clean = lost(mirror), dropped = lost(stripped);
      return [clean === 0 && dropped > 0, "siii-pacific checkpoint-ineligible lost by the browser: " + clean + " intact, " + dropped + " with durvalumab removed from its copy"];
    }),
    fixture("the server and the browser raise the same alerts for every patient", () => {
      const serverOnly = sum(sweep.serverOnly), browserOnly = sum(sweep.browserOnly);
      return [!serverOnly && !browserOnly && !sweep.errors.length, sweep.agreed + " matched, " + serverOnly + " server-only (" + tally(sweep.serverOnly) + "), "
        + browserOnly + " browser-only (" + tally(sweep.browserOnly) + "), " + sweep.errors.length + " error(s) " + first(sweep.errors, 3)];
    }),
    fixture("no server alert is missing from the board", () =>
      [!board.lost.length && !board.errors.length && board.models === decisionModels.length, board.models + " boards, " + board.lost.length + " alert(s) lost: " + first(board.lost, 3)
        + ". " + board.boardOnly + " further board alert(s) come from the board's own reproductive and bridging checks. Errors: " + first(board.errors, 3)]),
    fixture("the compiled rule pack raises what the server raises", () => {
      const audit = step("v12-parity-full-sweep/compiled-pack", () => compiledPackAudit(g));
      return [audit.divergences === 0 && audit.comparisons > 0, audit.rules + " rules, " + audit.evaluations + " model-case pairs (every " + audit.stride + "th of " + audit.cases
        + " cases per model), " + audit.comparisons + " compared, " + audit.divergences + " divergence(s): " + first(audit.examples) + ". " + audit.uncovered + " server alert(s) on gates the pack does not compile."];
    }),
  ];
}

const PLAN_SCENARIOS: readonly { name: string; atoms: AtomicValues }[] = [
  { name: "prior doxorubicin 450 mg/m²", atoms: { priorDoxorubicinMgM2: 450 } },
  { name: "LVEF 40%", atoms: { lvefPercent: 40 } },
  { name: "prior cisplatin 300 mg/m²", atoms: { priorCisplatinMgM2: 300 } },
  { name: "neuropathy grade 2", atoms: { neuropathyGrade: 2 } },
  { name: "active interstitial lung disease", atoms: { interstitialLungDisease: "active" } },
  { name: "therapeutic anticoagulation", atoms: { anticoagulation: "therapeutic" } },
  { name: "high bleeding risk", atoms: { bleedingRisk: "high" } },
  { name: "QTc 500 ms", atoms: { qtcMs: 500 } },
];
const PLAN_MODELS = [THYMIC, "kaposi-sarcoma-decision", "pcnsl-treatment-decision", "nsclc-stage3-decision"];
// The board files a measured finding under the gate of the stated fact (patient-safety.ts `contraindicationAlertsFor`).
const boardGateFor = (gate: string) => (gate === "qtc-measured" || gate === "qtc-implausible" ? "qt-prolongation" : gate.replace(/-measured$/, ""));
const sameGate = (board: string, plan: string) => {
  const wanted = boardGateFor(plan);
  return board === plan || board === wanted || board.startsWith(wanted + "-") || wanted.startsWith(board + "-");
};

function planBoardParity({ g }: Run): V12Observation[] {
  const gates = new Map<string, { flagged: number; missing: string[] }>();
  let silent = 0;
  for (const id of PLAN_MODELS) {
    const model = decisionModels.find(m => m.id === id);
    requireFixture(model, id);
    const patient: Situation = { cancer: model.situation.cancer };
    const plan = (o: DecisionOption, atoms: AtomicValues) =>
      contextSafetyFindings(optionDrugs(o), patient, { atoms }, strategyAlternatives(o.intervention), o.coAdministered?.length ? safetyRegimens(o) : []);
    silent += model.options.reduce((n, o) => n + plan(o, {}).length, 0);
    for (const scenario of PLAN_SCENARIOS) {
      const board = tumorBoard(g, model, patient, { atoms: scenario.atoms });
      for (const o of model.options) {
        const shown = board.options.find(b => b.id === o.id);
        if (!shown || shown.eligibility === "ineligible") continue;
        for (const f of plan(o, scenario.atoms)) {
          const row = gates.get(f.gate) ?? gates.set(f.gate, { flagged: 0, missing: [] }).get(f.gate)!;
          row.flagged++;
          if (!shown.safety.some(a => sameGate(a.gate, f.gate) && a.drugs.some(d => f.drugs.includes(d)))) row.missing.push(o.id + " (" + scenario.name + ")");
        }
      }
    }
  }
  const gate = (id: string) => gates.get(id) ?? { flagged: 0, missing: [] };
  const say = (id: string) => id + ": " + (gate(id).flagged - gate(id).missing.length) + "/" + gate(id).flagged + " on the board" + (gate(id).missing.length ? ", missing on " + first(gate(id).missing, 3) : "");
  requireFixture(gate("anthracycline-cumulative").flagged > 0 && gate("cisplatin-cumulative").flagged > 0, "plan findings on " + CAP);
  const others = [...gates.keys()].filter(id => id !== "anthracycline-cumulative" && id !== "cisplatin-cumulative").sort();
  return [
    control("without a measurement the plan check says nothing", () => [silent === 0, silent + " finding(s) with no atoms across " + PLAN_MODELS.length + " models"]),
    control("the cumulative cisplatin review is on the board wherever the plan check raises it", () => [!gate("cisplatin-cumulative").missing.length, say("cisplatin-cumulative")]),
    fixture("the cumulative anthracycline hold is on the board wherever the plan check raises it", () => [!gate("anthracycline-cumulative").missing.length, say("anthracycline-cumulative")]),
    fixture("every other plan-check gate is on the board wherever the plan check raises it", () =>
      [others.length > 0 && others.every(id => !gate(id).missing.length), others.map(say).join("; ") || "no other gate fired"]),
  ];
}

type LabelRow = { rule: string; holds: (drug: string) => boolean; dimension: string; value: string; screen?: boolean };
const anyOf = (...drugs: string[]) => (drug: string) => drugs.includes(drug);
const LABEL_CONTROLS: LabelRow[] = [
  { rule: "pembrolizumab for a patient ineligible for a checkpoint inhibitor", holds: anyOf("pembrolizumab"), dimension: "checkpointEligibility", value: "ineligible" },
  { rule: "cisplatin at a creatinine clearance under 30", holds: anyOf("cisplatin"), dimension: "renalFunction", value: "crcl-under-30" },
];
const LABEL_RULES: LabelRow[] = [
  { rule: "liposomal doxorubicin or daunorubicin with a reduced ejection fraction", holds: d => /(?:^|-)liposomal-(?:doxorubicin|daunorubicin)$/.test(d), dimension: "cardiacFunction", value: "lvef-reduced" },
  { rule: "paclitaxel with neutrophils below 1,000", holds: anyOf("paclitaxel", "nab-paclitaxel"), dimension: "anc", value: "below-1000" },
  { rule: "methotrexate at a creatinine clearance under 30", holds: anyOf("methotrexate"), dimension: "renalFunction", value: "crcl-under-30" },
  { rule: "methotrexate with renal function not yet tested", holds: anyOf("methotrexate"), dimension: "renalFunction", value: "crcl-under-30", screen: true },
  { rule: "everolimus, carmustine or methotrexate after interstitial lung disease", holds: anyOf("everolimus", "carmustine", "methotrexate"), dimension: "priorIld", value: "history-of-ild" },
  { rule: "sirolimus or thiotepa with a strong CYP3A4 inhibitor", holds: anyOf("sirolimus", "thiotepa"), dimension: "cyp3a4Comedication", value: "strong-inhibitor" },
  { rule: "methotrexate with a proton-pump inhibitor", holds: anyOf("methotrexate"), dimension: "acidReducer", value: "ppi" },
];

/** Every option that holds the drug, in every model. An option the stated fact closes, or that is itself written on the fact, is not counted. */
function labelRow(g: ArgumentGraph, row: LabelRow): [boolean, string] {
  requireFixture(valuesOf(row.dimension).includes(row.value), row.rule);
  const parents = g.cancerParents, dimension = row.dimension as Dimension;
  let holding = 0;
  const missing: string[] = [];
  for (const model of decisionModels) {
    const holders = model.options.filter(o => safetyRegimens(o).flat().some(row.holds) && !optionReads(o, parents).has(dimension));
    if (!holders.length) continue;
    const cancer = model.situation.cancer;
    if (row.screen) {
      for (const o of holders) {
        holding++;
        if (!requiredScreensFor(o, { cancer }, parents).some(s => String(s.dimension) === row.dimension)) missing.push(model.id + "/" + o.id);
      }
      continue;
    }
    const patient = { cancer, [row.dimension]: [row.value] } as unknown as Situation;
    const evaluated = evaluateDecision(g, model, patient), alerts = contraindicationAlertsFor(g, model, patient, evaluated);
    for (const o of holders) {
      if (evaluated.find(e => e.id === o.id)?.eligibility === "ineligible") continue;
      holding++;
      if (!alerts.some(a => a.option === o.id && String(a.dimension) === row.dimension && a.drugs.some(row.holds))) missing.push(model.id + "/" + o.id);
    }
  }
  // A rule no open option can exercise has not been shown to fire.
  if (!holding) return [false, "No open option holds the drug"];
  return [!missing.length, (holding - missing.length) + "/" + holding + " option(s)" + (missing.length ? ". Silent: " + first(missing, 4) : "")];
}

function labelGateTable({ g }: Run): V12Observation[] {
  return [
    ...LABEL_CONTROLS.map(row => control(row.rule, () => labelRow(g, row))),
    ...LABEL_RULES.map(row => fixture(row.rule, () => labelRow(g, row))),
  ];
}

// ---------------------------------------------------------------------------------------------------------------------
// Track D: proof, impact and depth
// ---------------------------------------------------------------------------------------------------------------------

const PROOF_TOOL = "pcnsl-treatment-decision", PROOF_CARD = "pcnsl-matrix";
const proofTool = () => {
  const tool = DECISION_TOOLS.find(t => t.id === PROOF_TOOL);
  requireFixture(tool && tool.cards.some(c => c.id === PROOF_CARD), PROOF_TOOL + "#" + PROOF_CARD);
  return tool;
};
const receipts = new WeakMap<ArgumentGraph, { bundle: ProofBundleV2; manifest: ReleaseManifestV2 }>();
function receipt(g: ArgumentGraph) {
  const made = receipts.get(g);
  if (made) return made;
  const ctx = proofContextV2(g, [proofTool()]);
  const bundle = buildProofBundleV2ForToolCard(g, PROOF_TOOL, PROOF_CARD, ctx);
  const fresh = { bundle, manifest: buildReleaseManifestV2(g, [bundle], ctx) };
  receipts.set(g, fresh);
  return fresh;
}

/** Drop a doubt, change a quoted figure and the plain-language line, then reseal the receipt and digest a release for it. */
function forgePair(bundle: ProofBundleV2, manifest: ReleaseManifestV2) {
  const forged = structuredClone(bundle), quote = forged.replay.card.quotes[0];
  const doubt = forged.replay.caveats.findIndex(c => c.status === "open" || c.status === "residual");
  requireFixture(doubt >= 0 && quote && /\d/.test(quote.text), bundle.output.id + " doubt and quoted figure");
  const [removed] = forged.replay.caveats.splice(doubt, 1);
  quote.text = quote.text.replace(/\d+/, n => String(Number(n) + 1));
  forged.replay.card.meaning = "This is the best treatment for everyone.";
  forged.output.textSha256 = sha256Hex(canonicalJson(forged.replay.card));
  const projection = replayRendering(forged);
  requireFixture(projection, bundle.output.id + " forged rendering");
  forged.rendering = { ...projection.ordered, visibleTextHash: sha256Hex(projection.text) };
  const body: Omit<ProofBundleV2, "contentRoot"> & { contentRoot?: string } = { ...forged };
  delete body.contentRoot;
  forged.contentRoot = contentRootV2(body);
  const release = { ...manifest, contentRoots: { ...manifest.contentRoots, [forged.output.id]: forged.contentRoot } };
  release.manifestRoot = sha256Hex(canonicalJson({ ...release, manifestRoot: undefined }));
  return { forged, release, removed: removed.id };
}

async function forgedPair({ g }: Run): Promise<V12Observation[]> {
  const { bundle, manifest } = receipt(g), { forged, release, removed } = forgePair(bundle, manifest);
  const both = async (b: ProofBundleV2, m: ReleaseManifestV2) => ({
    server: await verifyProofBundleV2(b, m), browser: await verifyProofBundleLite(structuredClone(b), structuredClone(m)),
  });
  const honest = await both(bundle, manifest), mixed = await both(forged, manifest), pair = await both(forged, release);
  const say = (v: { bundleIntegrity: string; renderingReproduced: string }) => v.bundleIntegrity + ", rendering " + v.renderingReproduced;
  const what = "Forged: doubt " + removed + " removed, a quoted figure raised by one, the plain-language line rewritten. ";
  return [
    control("both verifiers accept the honest receipt under its release", () =>
      [[honest.server, honest.browser].every(v => v.bundleIntegrity !== "invalid" && v.renderingReproduced === "reproduced"), "Server " + say(honest.server) + ". Web Crypto " + say(honest.browser)]),
    control("both verifiers reject the forged receipt under the honest release", () =>
      [[mixed.server, mixed.browser].every(v => v.bundleIntegrity === "invalid"), "Server " + say(mixed.server) + ". Web Crypto " + say(mixed.browser)]),
    fixture("the server verifier does not accept a forged receipt with a release digested to match", () => [pair.server.bundleIntegrity !== "valid", what + "Server " + say(pair.server)]),
    fixture("the Web Crypto verifier does not accept a forged receipt with a release digested to match", () => [pair.browser.bundleIntegrity !== "valid", what + "Web Crypto " + say(pair.browser)]),
  ];
}

function manifestSlotBinding({ g }: Run): V12Observation[] {
  const { bundle, manifest } = receipt(g);
  const keys = Object.keys(manifest).sort(), slots = bundle.rendering.slotBindings.map(loose);
  const slotKeys = [...new Set(slots.flatMap(s => Object.keys(s)))].sort();
  const bound = (wanted: RegExp[], names: readonly string[]) => wanted.filter(w => !names.some(k => w.test(k))).map(w => w.source);
  return [
    control("the release pins the graph and this receipt's content root", () =>
      [manifest.graphSha256 === bundle.graphSha256 && manifest.contentRoots[bundle.output.id] === bundle.contentRoot, "Release fields: " + keys.join(", ")]),
    control("every slot names its field, offset and value", () =>
      [slots.length > 0 && slots.every(s => typeof s.field === "string" && typeof s.offset === "number" && typeof s.value === "string"), slots.length + " slot(s) on " + bundle.output.id]),
    fixture("the release binds the compiler, the safety rule pack, the source inventory and the projection", () => {
      const absent = bound([/compiler/i, /safety/i, /inventory/i, /projection/i], keys);
      return [!absent.length, "Release fields: " + keys.join(", ") + ". Unbound: " + first(absent)];
    }),
    fixture("a slot binds its result, group, unit and time point", () => {
      const wanted = [/result/i, /group/i, /unit/i, /time/i];
      const full = slots.filter(s => !bound(wanted, Object.keys(s)).length).length;
      return [full > 0, "Slot fields: " + slotKeys.join(", ") + ". " + full + "/" + slots.length + " slot(s) carry all four"];
    }),
  ];
}

const WITHDRAWN = "nice-ta661";
const NO_PROSE: OutcomeCorpus = { kind: () => [], get: () => undefined };

async function impactClosure({ g, step }: Run): Promise<V12Observation[]> {
  const tool = proofTool(), resultId = "pcnsl-ielsg43-pfs";
  const closure = step("v12-impact-closure/result", () => {
    const predicted = impactOfResultChange(g, [tool], resultId).cardIds;
    requireFixture(predicted.length > 0, resultId + " reaches no card");
    const row = stored(g, resultId), copy = structuredClone(row.result), cell = groupsOf(copy)[0], percent = cell?.percent;
    requireFixture(typeof percent === "number", resultId + " percent");
    cell.percent = percent + 1;
    const edited = fork(g);
    edited.results.set(resultId, { pmid: row.pmid, result: copy });
    const release = (a: ArgumentGraph) => {
      const ctx = proofContextV2(a, [tool]);
      return buildReleaseManifestV2(a, tool.cards.map(c => buildProofBundleV2ForToolCard(a, tool.id, c.id, ctx)), ctx);
    };
    const before = release(g), after = release(edited);
    return { predicted, cards: tool.cards.length, diff: diffReleaseImpacts(before, after, predicted), blind: diffReleaseImpacts(before, after, []) };
  });

  const targets = REGULATORY_RECORDS.filter(r => (r.authority + "-" + r.identifier).toLowerCase() === WITHDRAWN);
  requireFixture(targets.length > 0 && targets.every(r => r.status !== "withdrawn"), WITHDRAWN);
  const dependents = step("v12-impact-closure/regulatory", () => impactOfRegulatoryChange(g, DECISION_TOOLS, WITHDRAWN).cardIds);
  requireFixture(dependents.length > 0, WITHDRAWN + " reaches no card");
  const models = decisionModels.filter(m => dependents.some(id => id.startsWith(m.id + "#")));
  const withdrawn = REGULATORY_RECORDS.map(r => (targets.includes(r) ? { ...r, status: "withdrawn" as const } : r));
  // A withdrawal is not a matter of trial prose, so that part of the audit is given nothing to read where it allows it.
  const newFindings = (corpus: OutcomeCorpus) => {
    const findings = (records: typeof REGULATORY_RECORDS) => auditContradictions(g, models, records, corpus).findings.map(f => JSON.stringify(f));
    const standing = new Set(findings(REGULATORY_RECORDS));
    // A finding that only changed because the record left the audit is not a finding about the withdrawal: it has to name the record.
    return findings(withdrawn).filter(f => !standing.has(f) && targets.some(r => f.includes("\"" + r.id + "\"")));
  };
  let said: string[];
  try {
    said = newFindings(NO_PROSE);
  } catch {
    said = newFindings(graph());
  }
  // Any exported tracer of a withdrawal is asked too, whichever way it takes its arguments.
  const tracer = loose(impactModule).traceRegulatoryWithdrawal;
  if (typeof tracer === "function") {
    const trace = tracer as (...args: unknown[]) => unknown;
    for (const args of [[g, DECISION_TOOLS, targets[0].id], [targets[0].id, g, DECISION_TOOLS]]) {
      try {
        said.push(JSON.stringify(await trace(...args)) ?? "");
        break;
      } catch {
        // The other argument order is tried next.
      }
    }
  }
  const flagged = dependents.filter(id => said.some(s => s.includes(id) || s.includes("\"" + id.split("#")[1] + "\"")));

  return [
    control("the release diff rejects an empty prediction for a changed result", () =>
      [!closure.blind.matches && closure.blind.unexpectedChanged.length > 0, resultId + ": " + closure.blind.unexpectedChanged.length + " root(s) moved without a prediction"]),
    control("the regulatory record is in force and cards depend on it", () =>
      [dependents.length > 0 && models.length > 0, targets.map(r => r.id + " " + r.status).join(", ") + ": " + dependents.length + " dependent card(s), " + first(dependents, 4)]),
    fixture("the predicted reverse dependencies of a changed result are exactly the roots that move", () =>
      [closure.diff.matches && closure.diff.changed.length > 0, resultId + " over " + closure.cards + " cards: predicted " + first(closure.predicted, 4) + ", changed " + first(closure.diff.changed, 4)
        + ", missed " + first(closure.diff.missedPredicted, 4) + ", unpredicted " + first(closure.diff.unexpectedChanged, 4)]),
    fixture("withdrawing a regulatory record flags every card that depends on it", () =>
      [flagged.length === dependents.length, WITHDRAWN + " withdrawn: " + flagged.length + "/" + dependents.length + " dependent card(s) flagged. Unflagged: " + first(dependents.filter(id => !flagged.includes(id)), 4)]),
  ];
}

/** Extraction yield as measured at Milestone 23. A floor moves up when the corpus does, never down. */
const YIELD_FLOORS = { corpus: 68.3, claimCited: 76.4 };
const ITEM_FLOORS: Record<string, number> = {
  "primary-efficacy": 74.6, survival: 60.7, safety: 50.1, subgroup: 16.4, typing: 72.8, supersession: 76.5, provenance: 82.9, defeaters: 82.5,
};
const onePlace = (x: number) => Math.round(x * 10) / 10;
const TREATMENT_DEATH = /\b(?:treatment|therapy|chemotherapy|transplant|toxicity|drug|study)[- ]related (?:deaths?|mortality|fatal)|\btoxic deaths?\b|\bnon-?relapse mortality\b|\bgrade 5\b|\bfatal (?:adverse|toxic)/i;
const PRECIS = { model: "pcnsl-treatment-decision", pmid: "35834762", options: ["pcnsl-precis-asct", "pcnsl-precis-wbrt"] };

/** The stored death result an option argues against itself with, directly or through a premise. */
function arguedDeath(g: ArgumentGraph, option: DecisionOption, deaths: ReadonlySet<string>): string | undefined {
  for (const { claim } of option.argumentsAgainst) for (const id of [claim, ...g.premisesOf(claim)]) {
    const cited = g.claims.get(id)?.evidence.find(l => l.result && deaths.has(l.result))?.result;
    if (cited) return cited;
  }
  return undefined;
}

function depthHarmSpecialty({ g, audits, step }: Run): V12Observation[] {
  const report = audits.yieldReport ?? step("v12-depth-harm-specialty/yield-audit", () => corpusYieldReport());
  const specialty = audits.specialty ?? step("v12-depth-harm-specialty/specialty-benchmark", () => runSpecialtyEval());
  const item = (id: string) => {
    const mean = report.itemCoverage.find(i => i.id === id)?.mean;
    return mean === undefined ? undefined : onePlace(mean <= 1 ? 100 * mean : mean);
  };
  const deaths = new Set([...g.results].filter(([, r]) => TREATMENT_DEATH.test(String(loose(r.result).endpoint ?? ""))).map(([id]) => id));
  const model = decisionModels.find(m => m.id === PRECIS.model);
  const precis = PRECIS.options.map(id => model?.options.find(o => o.id === id));
  requireFixture(model && precis.every(Boolean) && [...g.results.values()].some(r => r.pmid === PRECIS.pmid), "PRECIS cards and PMID " + PRECIS.pmid);
  const precisDeaths = new Set([...deaths].filter(id => g.results.get(id)?.pmid === PRECIS.pmid));
  return [
    control("the yield audit scores every checklist item over the live corpus", () =>
      [report.papers.length > 0 && Object.keys(ITEM_FLOORS).every(id => item(id) !== undefined), report.papers.length + " papers with results, " + report.itemCoverage.length + " checklist items"]),
    fixture("corpus extraction yield holds its floor", () => [onePlace(report.corpusScore) >= YIELD_FLOORS.corpus, onePlace(report.corpusScore) + " against " + YIELD_FLOORS.corpus]),
    fixture("claim-cited extraction yield holds its floor", () => [onePlace(report.citedScore) >= YIELD_FLOORS.claimCited, onePlace(report.citedScore) + " against " + YIELD_FLOORS.claimCited]),
    fixture("every checklist item holds its floor", () =>
      [Object.entries(ITEM_FLOORS).every(([id, floor]) => (item(id) ?? -1) >= floor), Object.entries(ITEM_FLOORS).map(([id, floor]) => id + " " + show(item(id)) + "/" + floor).join(", ")]),
    control("a card that argues a stored treatment-related death is recognised", () => {
      for (const m of decisionModels) for (const o of m.options) {
        const cited = arguedDeath(g, o, deaths);
        if (cited) return [true, m.id + "/" + o.id + " argues " + cited + " (" + deaths.size + " stored death results)"];
      }
      return [false, "No option argues any of " + deaths.size + " stored death results"];
    }),
    fixture("both PRECIS cards argue the trial's treatment-related deaths", () => {
      const argued = precis.map(o => (o ? arguedDeath(g, o, precisDeaths) : undefined));
      return [precisDeaths.size > 0 && argued.every(Boolean), precisDeaths.size + " stored treatment-related death result(s) for PMID " + PRECIS.pmid + ". "
        + PRECIS.options.map((id, i) => id + ": " + (argued[i] ?? "no harm argument cites one")).join("; ")];
    }),
    control("the specialty benchmark covers at least 128 question families", () => [specialty.overall.total >= 128, specialty.overall.total + " families in " + specialty.groups.length + " groups"]),
    fixture("the specialty benchmark passes every family with no critical safety miss", () =>
      [specialty.overall.passed === specialty.overall.total && specialty.overall.total >= 128 && specialty.overall.criticalSafetyMisses === 0,
        specialty.overall.passed + "/" + specialty.overall.total + ", " + specialty.overall.criticalSafetyMisses + " critical safety miss(es)"]),
  ];
}

// ---------------------------------------------------------------------------------------------------------------------
// The fifteen probes
// ---------------------------------------------------------------------------------------------------------------------

const DEFINITIONS: Definition[] = [
  { track: "A", id: "v12-cell-arm-swap", fixture: SWAP_FIXTURES.join(", "), run: cellArmSwap },
  { track: "A", id: "v12-count-role", fixture: "every stored reported-percentage row", run: countRole },
  { track: "A", id: "v12-window-grade-set", fixture: "assessment, adverseEventGrade and analysisSet on eight pinned results", run: windowGradeSet },
  { track: "A", id: "v12-supplement-status", fixture: "scripts/reasoning/verify-fulltext-spans.ts on a synthetic JATS article", run: supplementStatus },
  { track: "B", id: "v12-replay-knowledge", fixture: "authored creatinine clearance and cisplatin timelines", run: replayKnowledge },
  { track: "B", id: "v12-missing-not-reassurance", fixture: THYMIC + "/" + CAP, run: missingNotReassurance },
  { track: "B", id: "v12-freshness-by-kind", fixture: "authored neutrophil, ejection fraction and pregnancy timelines", run: freshnessByKind },
  { track: "B", id: "v12-field-comed-specimen", fixture: "authored radiotherapy, comedication and specimen timelines", run: fieldComedSpecimen },
  { track: "C", id: "v12-parity-full-sweep", fixture: "every decision model, every value of every safety dimension", run: parityFullSweep },
  { track: "C", id: "v12-plan-board-parity", fixture: PLAN_MODELS.join(", "), run: planBoardParity },
  { track: "C", id: "v12-label-gate-table", fixture: "seven label rules on every option holding the drug", run: labelGateTable },
  { track: "D", id: "v12-forged-pair", fixture: PROOF_TOOL + "#" + PROOF_CARD, run: forgedPair },
  { track: "D", id: "v12-manifest-slot-binding", fixture: PROOF_TOOL + "#" + PROOF_CARD, run: manifestSlotBinding },
  { track: "D", id: "v12-impact-closure", fixture: "pcnsl-ielsg43-pfs and " + WITHDRAWN, run: impactClosure },
  { track: "D", id: "v12-depth-harm-specialty", fixture: "extraction-yield audit, PRECIS (PMID " + PRECIS.pmid + ") and the specialty benchmark", run: depthHarmSpecialty },
];

export function scoreEvalV12(inputs: readonly ProbeInput[]) {
  const probes: V12Probe[] = inputs.map(p => {
    const controls = p.observations.filter(o => o.kind === "control"), fixtures = p.observations.filter(o => o.kind === "fixture");
    // A probe with no control or no fixture measures nothing. It fails as a control would.
    const controlsPass = controls.length > 0 && fixtures.length > 0 && controls.every(o => o.pass);
    return { ...p, controlsPass, pass: controlsPass && fixtures.every(o => o.pass) };
  });
  const tracks = V12_TRACKS.map(track => {
    const rows = probes.filter(p => p.track === track), passed = rows.filter(p => p.pass).length;
    return { track, passed, total: rows.length, passPct: rows.length ? 100 * passed / rows.length : 0 };
  });
  const total = probes.length, passed = probes.filter(p => p.pass).length;
  const observations = probes.flatMap(p => p.observations);
  const falseAlarms = probes.filter(p => !p.controlsPass).length;
  // A failed control is never excused by a declared gap, and a declared gap that now passes is stale.
  return {
    tracks, probes, total, passed, compositePct: total ? 100 * passed / total : 0,
    observations: observations.length, observationsPassed: observations.filter(o => o.pass).length,
    controlsPassed: total - falseAlarms, falseAlarms,
    knownGaps: probes.filter(p => p.knownGap && p.controlsPass && !p.pass).length,
    unexpectedFailures: probes.filter(p => !p.controlsPass || (!p.pass && !p.knownGap)).length,
    staleGaps: probes.filter(p => p.knownGap && p.pass).length,
  };
}

/** The extraction-yield audit and the specialty benchmark, which probe 15 ratchets. Callers may run them with the graph load. */
export function loadEvalV12Audits(): Required<V12Audits> {
  return { yieldReport: corpusYieldReport(), specialty: runSpecialtyEval() };
}

export async function runEvalV12(g: ArgumentGraph = argumentGraph(), hooks: V12Hooks = {}) {
  const step: Run["step"] = (label, fn) => {
    const started = performance.now();
    try {
      return fn();
    } finally {
      hooks.time?.(label, performance.now() - started);
    }
  };
  const inputs: ProbeInput[] = [];
  for (const { run, ...definition } of DEFINITIONS) {
    const started = performance.now();
    let observations: V12Observation[];
    try {
      observations = await run({ g, audits: hooks.audits ?? {}, step });
    } catch (e) {
      observations = [{ name: "the probe ran to completion", kind: "control", pass: false, detail: "THROWS: " + message(e) }];
    }
    hooks.time?.(definition.id, performance.now() - started);
    inputs.push({ ...definition, observations });
  }
  return scoreEvalV12(inputs);
}

export type V12Report = Awaited<ReturnType<typeof runEvalV12>>;
