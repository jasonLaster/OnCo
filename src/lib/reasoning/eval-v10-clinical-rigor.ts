import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ReasoningStandingSection } from "@/components/ReasoningStandingSection";
import { safetyAlertsLite } from "@/components/ReasoningWorkbenchSafety";
import { agents, type Agent } from "@/data/interactions";
import weights from "@/data/page-weight.json";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { enrolmentEnvelopesWave16 } from "@/data/reasoning/enrolment-envelopes-wave16";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { COMPILED_DECISION_TOOLS, HAND_WRITTEN_DECISION_TOOLS, isCompiledTool, toolById } from "@/lib/decision-tools";
import { graph } from "@/lib/graph";
import type { ArgumentGraph } from "./argument";
import { auditContradictions } from "./contradictions";
import { evaluateDecision, optionSituations, type DecisionModel } from "./decision";
import { envelopeNumberGrounding } from "./enrolment-envelope";
import { cancerReasoningView } from "./entity-views";
import { runRealWorldEval } from "./eval-real-world";
import { runEvalV6 } from "./eval-v6-trajectories";
import { contraindicationAlertsFor, CYP3A4_SUBSTRATES, safetyRegimens } from "./patient-safety";
import { DIMENSIONS, DIMENSION_NAMES, SituationSchema, situationBranches, situationDimensions, type AtomicValues, type Dimension, type Situation } from "./situation";
import { trialsOfResult } from "./trial-outcomes";
import { compareOptionsForBoard } from "./tumor-board";

/** Eval targets only. Never feed a synthetic exposure or a threshold parsed here into care. */
export const V10_TRACKS = ["A", "B", "C", "D", "E"] as const;
type Track = typeof V10_TRACKS[number];
type Observation = { name: string; pass: boolean };
export type V10Probe = { track: Track; id: string; pass: boolean; knownGap?: string; observations: Observation[] };
const check = (name: string, pass: boolean): Observation => ({ name, pass });
const options = decisionModels.flatMap(model => model.options.map(option => ({ model, option })));
const drugs = new Set(options.flatMap(({ option }) => safetyRegimens(option).flat()));
const labels = agents.filter(a => drugs.has(a.id) && a.source);
const unique = <T>(values: T[]) => [...new Set(values)];

function dosing(id: string) {
  const drug = graph().get(id);
  const d = drug?.kind === "drug" && drug.dosing;
  return d && d.source ? [d.schedule, d.modifications, d.monitoring].join(" ") : "";
}

// A fixture has no competing claims or eligibility criteria. Test the patient-facing
// surfaces, never just the standalone pair checker. Two silent surfaces fail parity.
type Alert = { gate: string; dimension: string; drugs: string[]; severity: string; basis: string; detail?: string };
type Facts = Record<string, string[]>;
function screen(g: ArgumentGraph, id: string, facts: Facts, atoms: AtomicValues = {}, partner?: string) {
  const situation = { cancer: "nsclc" };
  const patient = { ...situation, ...facts };
  const intervention = partner ? [id, partner] : [id];
  const model: DecisionModel = { id: "v10", title: "Safety probe", situation, options: [{
    id, label: id, intervention, appliesTo: situation, argumentsFor: [], argumentsAgainst: [],
    uncertainties: [], requiresPrior: [], conflictsWith: [],
  }] };
  const server: Alert[] = contraindicationAlertsFor(g, model, patient, [{ id, eligibility: "applies" }], { atoms });
  const browser: Alert[] = safetyAlertsLite([{ id, intervention, branches: [situation] }], situation, patient, g.cancerParents, atoms);
  const select = (alerts: Alert[], match: (a: Alert) => boolean) =>
    alerts.filter(a => a.drugs.includes(id) && match(a));
  return (match: (a: Alert) => boolean) => {
    const full = select(server, match), lite = select(browser, match);
    const signature = (rows: Alert[]) => rows.map(a => [a.gate, a.dimension, a.severity, ...a.drugs.slice().sort()].join("/")).sort().join(",");
    return { full, lite, silent: !full.length && !lite.length, parity: !!full.length && signature(full) === signature(lite) };
  };
}

function control(out: Observation[], predicate: (a: Agent) => boolean) {
  const drug = labels.find(a => !predicate(a));
  if (!out.length || !drug) throw new Error("Missing exposed drug or negative control");
  return drug.id;
}

function exposures(g: ArgumentGraph, acid: boolean) {
  const out: Observation[] = [];
  // These proposed inputs are themselves under test. An absent schema field cannot earn credit.
  const groups = acid ? ["acidReducer"] as const : ["pgp", "cyp2c8", "cyp1a2"] as const;
  for (const group of groups) {
    const target = (a: Agent) => group === "acidReducer" ? !!a.management?.acidReducer : !!a.props[`${group}Substrate`];
    const perpetrators = agents.filter(a => {
      if (group === "acidReducer") return !!a.props.acidReducer;
      const strength = a.props[`${group}Inhibitor`];
      return strength === true || strength === "strong";
    });
    const dimension = DIMENSION_NAMES.find(d => d.toLowerCase().startsWith(group.toLowerCase()))
      ?? (group === "acidReducer" ? "acidReducer" : group + "Comedication");
    const values = unique(perpetrators.map(a => group === "acidReducer" ? a.props.acidReducer! :
      group === "pgp" ? "inhibitor" : "strong-inhibitor"));
    const rows: Observation[] = [];
    for (const value of values) {
      const facts = { [dimension]: [value] };
      const supported = SituationSchema.safeParse({ cancer: "nsclc", ...facts }).success;
      for (const agent of labels.filter(target)) {
        const match = (a: Alert) => a.dimension === dimension;
        const exposed = screen(g, agent.id, facts)(match);
        const quote = agent.management?.acidReducer;
        const quoted = !acid || (!!quote && exposed.full.some(a => [a.detail, a.basis].some(t => t?.includes(quote))));
        rows.push(check(`${agent.id} ${group} ${value}`, supported && quoted && exposed.parity && screen(g, agent.id, {})(match).silent));
      }
    }
    if (!labels.some(target)) throw new Error(`No option substrates for ${group}`);
    const negative = control(rows, target);
    out.push(...rows, check(`control ${negative} no ${group} target`, values.every(value =>
      screen(g, negative, { [dimension]: [value] })(a => a.dimension === dimension).silent)));
  }
  return out;
}

function cypClosure(g: ArgumentGraph) {
  const out: Observation[] = [];
  const targets = unique([...labels.filter(a => a.props.cyp3a4Substrate).map(a => a.id),
    ...CYP3A4_SUBSTRATES.filter(id => drugs.has(id))]);
  for (const direction of ["Inducer", "Inhibitor"] as const) {
    const key = `cyp3a4${direction}` as const;
    // Include moderate perpetrators where the table names them as such. Do not
    // promote them to strong, or infer a perpetrator class from the drug's name.
    const partners = new Set(agents.filter(a => !a.external && a.source &&
      ["strong", "moderate"].includes(a.props[key] ?? "")).map(a => a.id));
    // Direct single-drug label quotes can name a perpetrator missing from the
    // interaction table. A warning about taking an inhibitor is not that assertion.
    const assertion = new RegExp(`\\bis a (?:strong|moderate) CYP3A4? ${direction}\\b`, "i");
    for (const claim of g.claims.values()) {
      const [drug] = claim.intervention;
      if (claim.intervention.length !== 1 || typeof drug !== "string" || !drugs.has(drug)) continue;
      if (claim.evidence.some(l => l.inference === "regulatory" && l.direction === "supports" &&
        l.quote && assertion.test(l.quote.text))) partners.add(drug);
    }
    if (!targets.length || !partners.size) throw new Error(`No pairs for ${key}`);
    for (const id of targets) {
      const label = labels.find(a => a.id === id);
      const text = label?.management?.[key]?.trim();
      out.push(check(`${id} ${key} management`, !!text && !/\b(?:unknown|not recorded|no management instruction)\b/i.test(text)));
      const match = (a: Alert) => /cyp3a/i.test(a.gate + a.dimension) &&
        new RegExp(direction, "i").test([a.gate, a.detail, a.basis].join(" "));
      const failures = [...partners].filter(p => p !== id && !screen(g, id, {}, {}, p)(match).parity);
      out.push(check(`${id} in-plan ${key} missing [${failures.join(", ")}]`,
        !failures.length && screen(g, id, {})(match).silent));
    }
    const neutral = labels.find(a => !partners.has(a.id) && !a.props.cyp3a4Inducer && !a.props.cyp3a4Inhibitor && !targets.includes(a.id));
    if (!neutral) throw new Error("No neutral CYP3A4 control");
    out.push(check(`control ${neutral.id} no ${key}`, targets.every(id =>
      screen(g, id, {}, {}, neutral.id)(a => /cyp3a/i.test(a.gate + a.dimension)).silent)));
  }
  return out;
}

function inrChecks(g: ArgumentGraph) {
  const targets = new Set([...drugs].filter(id => {
    const a = labels.find(row => row.id === id);
    return /\b(?:warfarin|INR)\b/i.test([a?.props.warfarin, a?.management?.anticoagulant, dosing(id),
      ...(a?.pairs ?? []).map(p => [p.with, p.mechanism, p.management].join(" "))].join(" ")) || !!a?.props.warfarin;
  }));
  // A shared table row can expressly name another product in its warning.
  for (const a of labels) {
    const named = a.props.warfarin?.match(/\(([a-z-]+)\)/i)?.[1]?.toLowerCase();
    if (named && drugs.has(named)) targets.add(named);
  }
  const read = (id: string, therapeutic: boolean) => screen(g, id, therapeutic ? { anticoagulation: ["therapeutic"] } : {})
    (a => a.dimension === "anticoagulation" && /\bINR\b/i.test(a.basis + " " + a.detail)
      && /\b(?:check|monitor|measure|follow)\w*\b/i.test(a.basis + " " + a.detail));
  const out = [...targets].map(id => check(id, read(id, true).parity && read(id, false).silent));
  const negative = control(out, a => targets.has(a.id));
  return [...out, check(`control ${negative} no INR`, read(negative, true).silent)];
}

function renalChecks(g: ArgumentGraph) {
  const out: Observation[] = [];
  const match = (a: Alert) => a.dimension === "renalFunction" && a.gate !== "renal-function";
  const band = (n: number) => n < 30 ? "crcl-under-30" : n < 60 ? "crcl-30-to-59" : "crcl-60-or-higher";
  for (const a of labels) {
    if (!a.renal) continue;
    // In a shared entry a named prefix scopes the instruction to one product.
    const prefix = /^([\w-]+):/.exec(a.renal)?.[1]?.toLowerCase();
    const id = prefix && drugs.has(prefix) ? prefix : a.id;
    const cut = /\b(?:CrCl|eGFR)\s+(?:(below)\s+)?(\d+)(?:[-–](\d+))?/i.exec(a.renal);
    if (!cut) {
      if (/\bsevere renal impairment\b/i.test(a.renal))
        out.push(check(id + " severe impairment", screen(g, id, { renalFunction: ["crcl-under-30"] })(match).parity));
      continue; // No numerical clearance cut in e.g. a formula-only entry.
    }
    const egfr = /egfr/i.test(cut[0]);
    const high = Number(cut[3] ?? cut[2]) - (/\bbelow\b/i.test(a.renal.slice(0, cut.index + cut[0].length)) ? 1 : 0);
    // Start on the affected side of the inclusive range or strict "below" cut.
    // Test the neighbouring value as well as each lower band. Never convert eGFR to CrCl.
    const read = (n: number) => egfr
      ? screen(g, id, {}, { egfr: n })(x => /egfr/i.test(x.dimension))
      : screen(g, id, { renalFunction: [band(n)] }, { creatinineClearanceMlMin: n })(match);
    const ranks = unique([high, high - 1, 30, 29, 15].filter(n => n <= high)).map(n => {
      const row = read(n);
      return row.parity ? Math.max(...row.full.map(x => ["warning", "hold", "contraindicated"].indexOf(x.severity) + 1)) : 0;
    });
    out.push(check(`${id} ${cut[0]} (first affected ${high})`,
      read(high + 1).silent && ranks.every((r, i) => r > 0 && (!i || r >= ranks[i - 1]))));
  }
  const negative = control(out, a => !!a.renal);
  return [...out, check(`control ${negative} low clearance`, screen(g, negative, { renalFunction: [band(15)] })(match).silent)];
}

function hepaticChecks(g: ArgumentGraph) {
  const out: Observation[] = [];
  for (const { id, hepatic } of labels) {
    if (!hepatic) continue;
    const specific = (a: Alert) => a.gate !== "hepatic-function" && /hepatic|bilirubin|childpugh/i.test(a.dimension);
    const affected = hepatic.replace(/no adjustment for [^;.]+/gi, "");
    const tiers: [string, Facts, AtomicValues][] = [];
    for (const [name, grade, band] of [["mild", "A", "mildly-impaired"], ["moderate", "B", "moderately-impaired"],
      ["severe", "C", "severely-impaired"]]) {
      if (new RegExp(`\\b(?:${name}|Child-Pugh ${grade}|any hepatic impairment)\\b`, "i").test(affected))
        tiers.push([name, { hepaticFunction: [band] }, { childPugh: grade }]);
    }
    if (/bilirubin above ULN/i.test(hepatic)) tiers.push(["bilirubin > ULN", {}, { bilirubinTimesUln: 1.01 }]);
    if (/bilirubin doubles/i.test(hepatic)) tiers.push(["bilirubin doubled", {}, { bilirubinTimesBaseline: 2 }]);
    if (/bilirubin.*µmol\/L/i.test(hepatic)) for (const m of hepatic.matchAll(/(\d+)-\d+/g))
      tiers.push([`bilirubin ${m[1]} µmol/L`, {}, { bilirubinUmolL: Number(m[1]) }]);
    for (const [name, facts, atoms] of tiers) {
      const fired = screen(g, id, facts, atoms)(specific);
      out.push(check(`${id} ${name}`, fired.parity && screen(g, id, { hepaticFunction: ["adequate"] })(specific).silent));
    }
  }
  return out;
}

function bloodCounts(g: ArgumentGraph) {
  // Floors come from sourced dosing instructions, not rates of neutropenia,
  // trial entry criteria or the disease-specific myelofibrosis platelet bands.
  const out: Observation[] = [];
  for (const [atom, dimension, word] of [
    ["anc", /^(?:anc|absoluteNeutrophilCount|neutrophilCount)$/i, "neutrophils?|ANC"],
    ["platelets", /^platelets?$|^plateletCount$/i, "platelets?"],
  ] as const) {
    const dim = DIMENSION_NAMES.find(d => dimension.test(d));
    out.push(check(`typed ${atom}`, !!dim));
    const floors: Observation[] = [];
    for (const id of drugs) {
      const cut = new RegExp(`\\b(?:${word})\\s*(?:below|<)\\s*([\\d,]+)(\\s*×\\s*10\\^9)?`, "i").exec(dosing(id));
      if (!cut) continue;
      const floor = Number(cut[1].replaceAll(",", "")) * (cut[2] ? 1000 : 1);
      const read = (n: number) => {
        const band = dim && DIMENSIONS[dim].find(v => v.includes(String(floor)) && /below|under/.test(v));
        return screen(g, id, dim && band && n < floor ? { [dim]: [band] } : {}, { [atom]: n })(a => a.dimension === dim);
      };
      floors.push(check(`${id} ${atom} below ${floor}/µL`, read(floor - 1).parity && read(floor).silent));
    }
    if (!floors.length) out.push(check(`no sourced ${atom} floor behind an option`, false));
    out.push(...floors);
  }
  return out;
}

function coverage(g: ArgumentGraph) {
  const claims = new Set(options.flatMap(({ option: o }) =>
    [...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim).concat(o.uncertainties)));
  const trials = new Set<string>();
  for (const id of claims) for (const key of [id, ...g.premisesOf(id)]) {
    for (const line of g.claims.get(key)!.evidence) {
      if (!line.result) continue;
      for (const trial of trialsOfResult(g, line.result)) {
        const record = graph().get(trial);
        if (record?.kind === "trial" && ["2/3", "3"].includes(record.phase)) trials.add(trial);
      }
    }
  }
  if (!trials.size) throw new Error("No phase 3 or 2/3 trials behind options");
  // One vote per trial. A pooled cohort's other trials do not inherit a
  // registration's envelope. Only Wave 16 and directly attached envelopes count.
  const covered = new Set<string>();
  for (const row of enrolmentEnvelopesWave16) {
    const id = g.cohorts.get(row.cohortId)?.trial;
    if (!id || !trials.has(id)) continue;
    const record = graph().get(id);
    if (record?.kind === "trial" && (record.nct === row.nctId || record.participation?.some(p => p.nct === row.nctId))
      && row.sources.some(s =>
      s.checkedOn && s.url && s.text && s.supports.some(field => !/^(unverified|enrolled)\./.test(field)))) covered.add(id);
  }
  for (const { trial, envelope: e } of g.cohorts.values()) {
    if (trial && trials.has(trial) && e && e.sources.some(s => s.checkedOn && s.url && s.text)
      && [e.ageMin, e.ageMax, e.ecogMax, e.renalMinCrCl, e.lvefMin, e.cns].some(v => v !== undefined)
      && !envelopeNumberGrounding(e).length) covered.add(trial);
  }
  return [check(`Phase 3 and 2/3 verified envelopes ${covered.size} / ${trials.size} (target ≥50%)`, 2 * covered.size >= trials.size)];
}

function residual(g: ArgumentGraph) {
  const v6 = runEvalV6(g).checks;
  const breast = runRealWorldEval();
  // The exact v9 live-route predicate, without rerunning its unrelated board sweeps.
  const classic = HAND_WRITTEN_DECISION_TOOLS.filter(({ id }) => {
    const served = toolById(id);
    return !!served?.compiled && isCompiledTool(served) && COMPILED_DECISION_TOOLS.includes(served);
  });
  const suites: [string, number, number, number][] = [["v6 longitudinal", v6.filter(c => c.pass).length, v6.length, 270],
    ["Breast Real-World strict", breast.passed, breast.total, 15],
    ["v9 classic tools live", classic.length, HAND_WRITTEN_DECISION_TOOLS.length, 9],
  ];
  return suites.map(([name, passed, total, floor]) => check(`${name} ${passed}/${total}`, total >= floor && passed === total));
}

function pdl1Checks(g: ArgumentGraph) {
  const out: Observation[] = [];
  const clone = new RegExp(`\\b(?:${[...DIMENSIONS.pdl1Assay, "73-10"].join("|")})\\b`, "i");
  const papers = new Map(graph().kind("paper").map(p => [p.pmid, p]));
  for (const [id, { pmid, result }] of g.results) {
    const b = g.bindings.get(id);
    const branches = b ? situationBranches(b.population) : [];
    const typed = branches.some(s => Object.keys(s).some(d => /pdl1|Cps$|Tap$/i.test(d)));
    const population = "population" in result ? String(result.population) : "";
    // PENELOPE-B (PMID 40139460) uses CPS-EG for stage, ER status and grade. The
    // "positive nodes" that follow it do not turn it into a PD-L1 combined positive score.
    const gated = /\b(?:PD[- ]?L1|CPS(?!\s*[-+–]\s*EG\b)|TPS|TAP)\b.{0,45}(?:[<>≥≤]|\d+\s*%|positive|negative|high|low)/i.test(population);
    if (!typed && !gated) continue;
    const method = "biomarker" in result && result.biomarker
      ? papers.get(pmid)?.biomarkerDefinitions?.find(d => d.name === result.biomarker)?.method : undefined;
    const assay = [b?.assay, method, population, ...branches.flatMap(s => s.pdl1Assay ?? [])].join(" ");
    out.push(check(id, clone.test(assay)));
  }
  return out;
}

function reflexChecks(g: ArgumentGraph) {
  const reflex = DIMENSION_NAMES.flatMap(d => /her2|receptorStatus/i.test(d)
    ? DIMENSIONS[d].filter(v => /(?:ihc-?2|equivocal)/i.test(v) && /indeterminate|reflex|pending|unknown|equivocal|unconfirmed/i.test(v))
      .map(v => ({ d, v })) : []);
  const out = [check("typed HER2 IHC 2+ pending ISH", !!reflex.length)];
  for (const { model, option } of options) for (const [i, branch] of optionSituations(option).entries()) {
    const fields = situationDimensions(branch).filter(d => /^(?:(?:primary|metastatic)?receptorStatus|her2(?:Status|Expression|LowStatus)|(?:gastric|biliary|ovarian)Her2)$/i.test(d));
    if (!fields.length) continue;
    const patient = { ...branch };
    for (const d of fields) delete patient[d];
    const state = reflex.find(x => fields.includes(x.d)) ?? reflex.find(x => !/receptor/i.test(x.d));
    if (state) Object.assign(patient, { [state.d]: [state.v] });
    const board = compareOptionsForBoard(g, { ...model, options: [option] }, patient, { priorDrugs: option.requiresPrior, atoms: { her2Ihc: "2+", her2Ish: "untested" } });
    const row = board.options.find(r => r.id === option.id);
    const asks = row && (board.nextTests.some(t => t.resolves.includes(option.id) && /her2(?:f?ish)|inSituHybrid/i.test(t.dimension))
      || [...row.requiredScreens, ...row.caveats, ...row.safety].some(x => /\b(?:F?ISH|in situ hybridi[sz]ation)\b/i.test(x.detail)));
    out.push(check(`${option.id} #${i + 1}`, !!state && row?.eligibility === "undetermined" && !!asks));
  }
  return out;
}

function methodChecks(g: ArgumentGraph) {
  const out: Observation[] = [];
  for (const { model, option } of options) for (const [i, branch] of optionSituations(option).entries()) {
    const key = `${option.id} #${i + 1}`;
    const read = (s: Situation, atoms: AtomicValues = {}) =>
      evaluateDecision(g, { ...model, options: [option] }, s, { atoms })[0];
    const pending = (s: Situation, d: Dimension, atoms: AtomicValues = {}) => {
      const r = read(s, atoms);
      return r.situationEligibility === "undetermined" && r.missingDimensions.includes(d);
    };
    for (const d of ["germlineBrca", "tumourBrca"] as const) {
      if (!branch[d]) continue;
      const partial = { ...branch };
      delete partial[d];
      const other = d === "germlineBrca" ? "tumourBrca" : "germlineBrca";
      const otherOnly = DIMENSIONS[other].every(v => pending({ ...partial, [other]: [v] }, d));
      out.push(check(`${key} ${d}`, otherOnly && read(branch).situationEligibility === "applies"));
    }
    if (branch.mismatchRepair) {
      const discordant = { mmrIhc: branch.mismatchRepair[0], msiPcr: "high", msiNgs: "stable" };
      out.push(check(`${key} discordant PCR and NGS`, pending(branch, "mismatchRepair", discordant)));
      for (const method of ["PCR", "NGS"]) {
        const consistent = branch.mismatchRepair[0] === "deficient" ? "high" : "stable";
        const agrees = { mmrIhc: branch.mismatchRepair[0], msi: consistent, msiMethod: method };
        const conflict = { ...agrees, msi: consistent === "high" ? "stable" : "high" };
        out.push(check(`${key} MMR IHC vs MSI ${method}`, pending(branch, "mismatchRepair", conflict)
          && read(branch, agrees).situationEligibility === "applies"));
      }
    }
    for (const d of situationDimensions(branch)) {
      for (const value of branch[d] ?? []) {
        if (!/\b(?:fusion|rearranged|rearrangement)\b/i.test(value)) continue;
        const positive = { ...branch, [d]: [value] };
        const held = (dna: string, rna: string) => pending(positive, d, { fusionDna: dna, fusionRna: rna });
        out.push(check(`${key} ${value} DNA vs RNA`, held("positive", "negative") && held("negative", "positive") && held("positive", "untested")
          && read(positive, { fusionDna: "positive", fusionRna: "positive" }).situationEligibility === "applies"));
      }
    }
  }
  return out;
}

// page-weight.json stores ceilings, not a second independent measurement.
// Freeze only the HTTP sample for the process. Each call reruns every probe.
async function measureRoutes() {
  const request = async (path: string) => {
    const response = await fetch(new URL(path, "https://onco.cc"), {
      headers: { "user-agent": "OnCo page-weight (repo script)" }, signal: AbortSignal.timeout(8000),
    });
    if (response.status !== 200) throw new Error(`${path} HTTP ${response.status}`);
    return response;
  };
  const get = (path: string) => request(path).catch(() => request(path));
  const { total, counts } = await (await get("/api/v1/meta.json")).json() as { total: number; counts: Record<string, number> };
  if (!(total > 0) || !counts) throw new Error("Missing live corpus counts");
  const pages = Object.entries(weights.pages).map(async ([path, ceiling]) => {
    const html = await (await get(path)).text();
    if (!/<html\b/i.test(html) || !/<\/html>/i.test(html)) throw new Error(`Invalid HTML: ${path}`);
    const now = ceiling.basis === "fixed" ? 0 : ceiling.basis === "total" ? total : counts[ceiling.basis] ?? total;
    // scripts/page-weight.ts, including the existing 0.5% build-to-build tolerance.
    const allowed = Math.round((now && ceiling.basisCount ? ceiling.total / ceiling.basisCount * now : ceiling.total) * 1.005);
    const bytes = Buffer.byteLength(html);
    return { path, bytes, allowed };
  });
  return Promise.all(pages);
}
let snapshot: ReturnType<typeof measureRoutes> | undefined;

const hubs = ["breast-cancer", "nsclc", "tnbc"];

// Resolve the graph projections used by the server component and collect HTTP
// inputs before synchronous scoring. Blocking the event loop during a fetch
// would count graph work against the request timeout.
export async function loadEvalV10Inputs() {
  const g = argumentGraph();
  for (const id of hubs) cancerReasoningView(id);
  const pages = await (snapshot ??= measureRoutes().catch(error => { snapshot = undefined; throw error; }));
  return { g, pages };
}

function hubChecks() {
  // Same cancer hubs and section ceiling as entity-views.test.ts. Count the full
  // server output, including content behind collapsed disclosure elements.
  return hubs.map(id => {
    const html = renderToStaticMarkup(createElement(ReasoningStandingSection, { e: graph().must(id) }));
    const bytes = Buffer.byteLength(html);
    return check(`${id} section ${bytes} bytes`, html.includes("data-tier=") && bytes < 36 * 1024);
  });
}

export async function runEvalV10(g: ArgumentGraph = argumentGraph()) {
  const { pages } = await loadEvalV10Inputs();
  const probes: V10Probe[] = [];
  function probe(track: Track, id: string, observations: Observation[], knownGap?: string) {
    if (!observations.length) throw new Error(`Empty probe: ${id}`);
    probes.push({ track, id, observations, pass: observations.every(o => o.pass), ...(knownGap ? { knownGap } : {}) });
  }
  probe("A", "v10-ddi-acid-suppression", exposures(g, true),
    "The patient schema and browser lack acid-reducer inputs and label-specific management alerts.");
  probe("A", "v10-ddi-transporter-minor-cyp", exposures(g, false),
    "P-gp, CYP2C8 and CYP1A2 inhibitor flags in the pair checker do not reach the patient gates.");
  probe("A", "v10-ddi-inducer-inhibitor-closure", cypClosure(g),
    "Some substrates lack one direction of management. Co-prescribing a perpetrator does not trigger a mirrored CYP3A4 alert.");
  probe("A", "v10-ddi-anticoagulant-inr", inrChecks(g),
    "Treatment-dose anticoagulation can trigger a bleeding warning without an INR monitoring instruction.");

  probe("B", "v10-organ-renal-thresholds", renalChecks(g),
    "CrCl bands miss drug-specific clearance boundaries and the browser cannot refine them with measured clearance.");
  probe("B", "v10-organ-hepatic-thresholds", hepaticChecks(g),
    "Generic impairment warnings do not implement the individual Child-Pugh or bilirubin restrictions.");
  probe("B", "v10-organ-haematologic-floors", bloodCounts(g),
    "General ANC and platelet dimensions and mirrored gates for the labelled blood count floors are absent.");

  if (!g.claims.size || !REGULATORY_RECORDS.length || !options.length) throw new Error("Missing audit inputs");
  const { findings } = auditContradictions(g, decisionModels, REGULATORY_RECORDS, graph());
  const scope = findings.filter(f => f.category === "regulatory-scope-gap");
  const single = findings.filter(f => f.category === "single-arm-overgrading");
  probe("C", "v10-regulatory-scope-annotated", !scope.length ? [check("Regulatory scope gaps", scope.length === 0)] : scope.map(f =>
    check(`${f.model}/${f.option} #${f.branch} ${f.claim} ${f.record}`, f.classification !== "unannotated")),
    "Some option branches extend past their cited regulatory scope without annotation.");
  probe("C", "v10-single-arm-overgrading", [check(`${single.length} single-arm overgrades ${single.map(f => f.claim).join(", ")}`, !single.length)],
    "The contradiction audit still finds uncontrolled evidence graded moderate or high in arguments for options.");
  probe("C", "v10-phase3-envelope-coverage", coverage(g),
    "Fewer than half of decision-linked phase 3 and 2/3 trials have a verified Wave 16 or inline protocol envelope.");
  probe("C", "v10-residual-gaps-strict", residual(g),
    "Earlier frontiers still have unresolved checks, including classic tools that serve hand-written cards.");

  probe("D", "v10-assay-pdl1-named", pdl1Checks(g),
    "Some PD-L1 populations specify a score or cut without a named assay clone.");
  probe("D", "v10-assay-her2-reflex", reflexChecks(g),
    "The schema lacks an explicit unresolved IHC 2+ reflex state and the board does not request ISH across HER2 gates.");
  probe("D", "v10-assay-method-concordance", methodChecks(g),
    "Discordant PCR and NGS results and partial DNA/RNA fusion calls do not reliably leave the option undetermined.");

  if (pages.length !== 15) throw new Error(`Expected 15 measured routes, got ${pages.length}`);
  const routes = pages.map(({ path, bytes, allowed }) => check(`${path} ${bytes}/${allowed} bytes`, bytes <= allowed));
  probe("E", "v10-page-weight-ratchet", [...routes, ...hubChecks()],
    "Live routes exceed the recorded, corpus-adjusted transfer ceilings.");

  const tracks = V10_TRACKS.map(track => {
    const rows = probes.filter(p => p.track === track);
    const passed = rows.filter(p => p.pass).length;
    return { track, passed, total: rows.length, pct: 100 * passed / rows.length };
  });
  const passed = probes.filter(p => p.pass).length;
  return {
    probes, tracks, passed, total: probes.length, compositePct: 100 * passed / probes.length,
    knownGaps: probes.filter(p => !p.pass && p.knownGap).length,
    unexpectedFailures: probes.filter(p => !p.pass && !p.knownGap).length,
    staleGaps: probes.filter(p => p.pass && p.knownGap).length,
  };
}

export type V10Report = Awaited<ReturnType<typeof runEvalV10>>;
