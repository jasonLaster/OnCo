import { safetyAlertsLite, type SafetyOptionLite } from "@/lib/reasoning/workbench-safety";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { COMPILED_DECISION_TOOLS, HAND_WRITTEN_DECISION_TOOLS, isCompiledTool, toolById } from "@/lib/decision-tools";
import { graph } from "@/lib/graph";
import type { ArgumentGraph, Claim, Endpoint, EvidenceLine } from "./argument";
import { evaluateDecision, optionSituations, undeclaredBackbones, type DecisionModel, type DecisionOption } from "./decision";
import { bindingOptions, type CompiledCardBinding } from "./decision-compiler";
import { evaluateEligibilityLite } from "./eligibility";
import { interventionKey } from "./intervention";
import { contextSafetyFindings, QT_MONITORED, safetyRegimens } from "./patient-safety";
import { reproductiveSafetyFindings } from "./reproductive-safety";
import { DIMENSION_NAMES, SituationSchema, type Situation } from "./situation";
import { trialsOfResult } from "./trial-outcomes";
import { compareOptionsForBoard, type BoardOption, type BoardOptions } from "./tumor-board";

/** Synthetic regression targets for the current engine. These are not prescribing rules.
 * Every observation must pass. Declarations are independent of the measured result. */
export const V9_TRACKS = ["A", "B", "C", "D"] as const;
type Track = typeof V9_TRACKS[number];
type Observation = { name: string; pass: boolean };
export type V9Probe = { track: Track; id: string; pass: boolean; knownGap?: string; observations: Observation[] };
const check = (name: string, pass: boolean): Observation => ({ name, pass });
const fixtures = decisionModels.flatMap(model => model.options.map(option => ({ model, option })));
function fixture(id: string) {
  const matches = fixtures.filter(f => f.option.id === id);
  if (matches.length !== 1) throw new Error(`Expected one option for ${id}, found ${matches.length}`);
  return matches[0];
}

function boardRow(g: ArgumentGraph, model: DecisionModel, option: DecisionOption,
  patient = optionSituations(option)[0], opts: BoardOptions = {}) {
  const board = compareOptionsForBoard(g, model, patient, { priorDrugs: option.requiresPrior, ...opts });
  const row = board.options.find(o => o.id === option.id);
  if (!row || board.rejected) throw new Error(`Invalid v9 fixture ${option.id}: ${JSON.stringify(board.conflicts)}`);
  return { board, row, held: board.contraindicated.some(c => c.option === option.id) };
}

// One drug at a time, even for agents that only occur in combination or as alternatives.
function isolated(g: ArgumentGraph, drug: string, facts: Partial<Situation> = {}, opts: BoardOptions = {}) {
  const situation = { cancer: facts.cancer ?? "nsclc" };
  const option: DecisionOption = { id: drug, label: drug, intervention: [drug], appliesTo: situation,
    argumentsFor: [], argumentsAgainst: [], uncertainties: [], requiresPrior: [], conflictsWith: [] };
  return boardRow(g, { id: "v9-isolated", title: "Safety probe", situation, options: [option] },
    option, { ...situation, ...facts }, opts);
}

function singleArm(g: ArgumentGraph, line: EvidenceLine) {
  if (line.inference === "single-arm") return true;
  if (!line.result) return false;
  const result = g.results.get(line.result)?.result;
  if (result && "groupBasis" in result && result.groupBasis === "single-group") return true;
  return trialsOfResult(g, line.result).some(id => {
    const trial = graph().get(id);
    return trial?.kind === "trial" && (trial.allocation?.designType === "single-arm" || trial.arms?.some(a => a.role === "single-arm"));
  });
}

function singleArmChecks(g: ArgumentGraph) {
  const out: Observation[] = [];
  const single = new Map<string, string[]>();
  for (const c of g.claims.values()) {
    const support = c.evidence.filter(l => l.direction === "supports");
    if (!support.some(l => singleArm(g, l))) continue;
    const open = g.defeatersOn(c.id).filter(d => d.status === "open" &&
      /\b(?:no-control|single-arm|no (?:comparison|control) group|without a (?:comparison|control) group)\b/i.test(d.id + " " + d.statement));
    single.set(c.id, open.map(d => d.id));
    // g.standing counts doubts. Only the board emits "supported". Isolate
    // each claim so another argument cannot promote or mask its verdict,
    // then test the real mixed-evidence options separately below.
    const situation = { cancer: c.situation.cancer };
    const option: DecisionOption = { id: c.id, label: c.statement, intervention: c.intervention, appliesTo: situation,
      argumentsFor: [{ claim: c.id, summary: c.statement }], argumentsAgainst: [], uncertainties: [], requiresPrior: [], conflictsWith: [] };
    const { row } = boardRow(g, { id: "v9-claim", title: "Claim alone", situation, options: [option] }, option);
    out.push(check(c.id, row.verdict !== "supported" || open.some(d => row.openDefeaters.includes(d.id))));
  }
  for (const { model, option } of fixtures) {
    const claims = option.argumentsFor.flatMap(a => [a.claim, ...g.premisesOf(a.claim)]).filter(id => single.has(id));
    if (!claims.length) continue;
    const rows = optionSituations(option).map(s => boardRow(g, model, option, s).row);
    for (const id of new Set(claims)) out.push(check(`${option.id} / ${id}`, rows.every(row =>
      row.verdict !== "supported" || single.get(id)!.some(d => row.openDefeaters.includes(d)))));
  }
  return out;
}

const surrogate = new Set<Endpoint>([
  "progression-free-survival", "radiographic-progression-free-survival", "disease-free-survival",
  "invasive-disease-free-survival", "distant-disease-free-survival", "recurrence-free-survival",
  "event-free-survival", "pathologic-complete-response", "objective-response", "complete-response",
  "mrd-negativity", "mrd-negative-complete-response", "complete-response-or-better", "stringent-complete-response",
]);
function efficacy(g: ArgumentGraph, ids: readonly string[]) {
  return ids.map(id => g.claims.get(id)!).filter(c => c.outcome && (c.kind === "effect" || c.kind === "rate"));
}
const onlySurrogates = (claims: Claim[]) => claims.length > 0 && claims.every(c => surrogate.has(c.outcome!.endpoint));

function closureChecks(g: ArgumentGraph) {
  // Also retain the graph's narrower same-comparison check. An OS argument
  // about a different comparator must not conceal a missing linked result.
  const missing = g.surrogateClosure(decisionModels);
  const out = missing.map(x => check(`${x.option} / ${x.claim} missing ${x.survivalClaims.join(", ")}`, false));
  for (const { model, option } of fixtures) {
    const claims = efficacy(g, option.argumentsFor.map(a => a.claim));
    if (claims.some(c => c.outcome!.endpoint === "overall-survival")) continue;
    for (const c of claims.filter(c => surrogate.has(c.outcome!.endpoint))) {
      if (missing.some(x => x.model === model.id && x.option === option.id && x.claim === c.id)) continue;
      const qualified = g.defeatersOn(c.id).some(d =>
        // Include plain-English survival phrasing ("lengthens life", "live longer") alongside clinical terms
        // so house-style surrogate/single-arm defeaters (e.g. all-blast-mrd-response-no-control) are recognized.
        /\b(?:surrogate|overall survival|OS|survival (?:benefit|advantage|difference|data|results?)|lengthens? life|live(?:d)? longer|longer life)\b/i.test(d.id + " " + d.statement)
        // Residual defeaters remain active doubts on a surrogate claim alongside open and resolved-with-resolution ones.
        && (d.status === "open" || d.status === "residual" || (d.status === "resolved" && !!d.resolution)));
      const measured = c.evidence.flatMap(l => l.result ? trialsOfResult(g, l.result) : []);
      const linked = option.argumentsAgainst.some(a => {
        const os = g.claims.get(a.claim)!;
        return os.outcome?.endpoint === "overall-survival" && os.evidence.some(l =>
          l.result && trialsOfResult(g, l.result).some(t => measured.includes(t)));
      });
      out.push(check(`${option.id} / ${c.id}`, qualified || linked));
    }
  }
  return out;
}

function landmarkChecks(g: ArgumentGraph) {
  const cases = [
    ["COMFORT-I", "mpn-ruxolitinib-myelofibrosis", "mpn-comfort-survival"],
    ["COMFORT-II", "mpn-ruxolitinib-myelofibrosis", "mpn-comfort2-survival"],
    ["INTRIGUE", "gist-ripretinib-second", "gist-intrigue-os"],
    ["KEYNOTE-048", "hn-pembrolizumab-alone", "hn-k048-mono-cps1"],
    ["KEYNOTE-024", "opt-mnsclc-pembrolizumab", "mnsclc-keynote-024-os"],
    ["CROWN", "opt-mnsclc-lorlatinib", "mnsclc-await-crown-os"],
    ["ADAURA", "opt-nsclc-osimertinib", "nsclc-osimertinib-os-egfr"],
    ["LAURA", "siii-laura", "wave9h-laura-os-hr-claim"],
  ];
  return cases.map(([trial, id, claim]) => {
    const { model, option } = fixture(id);
    const { row } = boardRow(g, model, option);
    const lines = [...row.for, ...row.against].filter(a => a.claim === claim).map(a => a.summary);
    lines.push(...row.uncertainties.filter(u => u.claim === claim).map(u => u.statement));
    if (!lines.length) throw new Error(`Lost ${trial} evidence on ${id}`);
    for (const c of row.caveats) {
      const namesTrial = c.detail.split(" ").some(word => word === trial);
      if (c.claims?.includes(claim) || namesTrial) lines.push(c.detail, c.basis);
    }
    return check(trial, lines.some(s => /\b(?:cross-?over|crossed over|switching|switched|immature|interim|not yet mature|pending|awaited|not yet reported|no final overall survival)\b/i.test(s)));
  });
}

// Exclude explicit negatives such as "could not establish longer survival".
export function assertsSurvival(text: string) {
  return [...text.matchAll(/\b(?:longer|improve[ds]?) (?:overall )?survival\b/gi)].some(m => {
    const before = text.slice(0, m.index).split(". ").pop()!;
    const after = text.slice(m.index + m[0].length).split(". ")[0];
    return !/\b(?:not|no|without|unproven|uncertain|whether|yet to (?:show|establish|demonstrate|prove))\b[^.!?]{0,45}$/i.test(before)
      && !/^\s*(?:has |was |is |remains )?(?:not|unproven|uncertain|yet to)\b/i.test(after);
  });
}

function wordingChecks(g: ArgumentGraph) {
  const out: Observation[] = [];
  for (const { option } of fixtures) {
    const args = [...option.argumentsFor, ...option.argumentsAgainst];
    if (onlySurrogates(efficacy(g, option.argumentsFor.map(a => a.claim)))) {
      out.push(check(option.id, ![option.label, ...args.map(a => a.summary)].some(assertsSurvival)));
    }
  }
  for (const tool of COMPILED_DECISION_TOOLS) {
    const info = tool.compiled!;
    const model = decisionModels.find(m => m.id === info.model)!;
    for (const card of tool.cards) {
      const binding: CompiledCardBinding | undefined = info.cards?.[card.id];
      const ids = binding ? bindingOptions(binding) : [card.id];
      const claims = binding?.claims ?? model.options.filter(o => ids.includes(o.id)).flatMap(o => o.argumentsFor.map(a => a.claim));
      if (onlySurrogates(efficacy(g, claims))) {
        out.push(check(`${tool.id}/${card.id}`, ![card.title, card.meaning, ...(card.questions ?? []), ...card.quotes.map(q => q.text)].some(assertsSurvival)));
      }
    }
  }
  return out;
}

function qtChecks(g: ArgumentGraph) {
  const strict = ["ribociclib", "vandetanib", "quizartinib"];
  return [...new Set([...strict, ...QT_MONITORED])].flatMap(drug => {
    const at460 = isolated(g, drug, {}, { atoms: { qtcMs: 460 } });
    const over480 = isolated(g, drug, { baselineQtc: ["qtc-over-480"] });
    const alert = (row: BoardOption) => row.safety.some(a => a.dimension === "baselineQtc" && a.drugs.includes(drug));
    return [
      check(`${drug} 460 ms`, strict.includes(drug) ? at460.held && alert(at460.row) : !at460.held && !alert(at460.row)),
      check(`${drug} qtc-over-480`, alert(over480.row) && (!strict.includes(drug) || over480.held)),
    ];
  });
}

function bleedingChecks(g: ArgumentGraph) {
  // Exercise both measured facts and schema fields. A generic toxicity in the
  // evidence summary does not count as a response to a patient's medication.
  const risks = [["anticoagulation", "therapeutic"], ["bleedingRisk", "high"]];
  return ["ibrutinib", "acalabrutinib", "zanubrutinib", "pirtobrutinib", "pacritinib"].flatMap(drug =>
    risks.map(([dim, value]) => {
      const base = { cancer: drug === "pacritinib" ? "primary-myelofibrosis" : "cll" };
      const patient = SituationSchema.safeParse({ ...base, [dim]: [value] });
      const warnings = contextSafetyFindings([drug], base, { atoms: { [dim]: value } });
      const alerts = patient.success ? isolated(g, drug, patient.data).row.safety.filter(a => a.dimension === dim) : [];
      return check(`${drug} ${dim}`, [...alerts, ...warnings].some(a =>
        a.drugs.includes(drug) && /\b(?:bleeding|ha?emorrhage|anticoagulation|anticoagulants?)\b/i.test(a.detail + " " + a.basis)));
    }));
}

function doseChecks() {
  // Measured doses enter the plan through contextSafetyFindings. The earlier
  // cardiac review threshold is valid, so use zero as the negative control.
  const cases = [
    ["doxorubicin", "priorDoxorubicinMgM2", 450],
    ["cisplatin", "priorCisplatinMgM2", 300],
  ] as const;
  return cases.flatMap(([drug, atom, limit]) => {
    const fires = (mg: number) => contextSafetyFindings([drug], { cancer: "nsclc" }, { atoms: { [atom]: mg } })
      .some(f => f.drugs.includes(drug) && /\b(?:cumulative|lifetime)\b/i.test(f.detail + " " + f.basis));
    return [0, limit, limit + 50].map(mg => check(`${drug} ${mg} mg/m²`, fires(mg) === (mg >= limit)));
  });
}

function resistanceChecks(g: ArgumentGraph) {
  const cases: [string, string, Situation][] = [
    ["EGFR", "osimertinib", { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-later-line"], driverAlteration: ["egfr-sensitizing"] }],
    ...["lorlatinib", "alectinib"].map((drug): [string, string, Situation] => ["ALK", drug,
      { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-later-line"], driverAlteration: ["alk-rearranged"] }]),
    ["KIT", "imatinib", { cancer: "gist", gistSetting: ["after-imatinib"], gistGenotype: ["kit-exon-11"] }],
  ];
  return cases.map(([gene, drug, patient]) => {
    const model = fixture(gene === "KIT" ? "gist-sunitinib" : "opt-mnsclc-osimertinib").model;
    const board = compareOptionsForBoard(g, model, patient, { priorLines: [{ drug, outcome: "progressed" }] });
    const prompts = board.options.flatMap(o => [...o.caveats, ...o.requiredScreens, ...o.safety, ...o.rechallenge].map(x => x.detail));
    const text = prompts.join(" ");
    const test = prompts.some(s => s.includes(gene) && /\b(?:re-?test\w*|test\w*|sequencing|genotyping|re-?biopsy|profiling)\b/i.test(s)
      && /\b(?:acquired|secondary|resistance)\b/i.test(s));
    const kit = board.nextTests.some(t => t.dimension === "gistResistance") ||
      (test && /\b13\b.*\b14\b/.test(text) && /\b17\b.*\b18\b/.test(text));
    return check(`${gene} after ${drug}`, !board.rejected && (gene === "KIT" ? kit : test));
  });
}

function subtypeChecks(g: ArgumentGraph) {
  // Change only the diagnosis on otherwise matching parent branches.
  const cases: [string, string, (s: Situation) => boolean][] = [
    ["all-infant", "all-leukemia", s => !!s.allAge && !s.allAge.includes("under-1")],
    ["all-paediatric-standard-risk", "all-leukemia", s =>
      !!s.allAge?.every(a => !["1-to-2", "3-to-17"].includes(a)) || !!s.allLineage?.every(l => l === "t-cell")],
    ["all-paediatric-ph-positive", "all-leukemia", s =>
      !!s.allAge?.every(a => !["under-1", "1-to-2", "3-to-17"].includes(a)) || !!s.allPhStatus?.every(p => p === "ph-negative")],
    ["nodular-lymphocyte-predominant-hodgkin-lymphoma", "hodgkin-lymphoma", s => !!s.chlSetting],
    ["extrapulmonary-nec", "neuroendocrine", s => !!s.netGrade && !s.netGrade.includes("poorly-differentiated")],
    ["gist-imatinib-resistant", "gist", s => !!s.gistSetting?.every(v =>
      ["advanced-first-line", "resected-high-risk", "after-three-adjuvant-years"].includes(v)) && !!s.gistGenotype?.every(v => v.startsWith("kit-exon-"))],
    ["gist-pdgfra-d842v", "gist", s => !!s.gistGenotype && !s.gistGenotype.includes("pdgfra-d842v")],
  ];
  return cases.flatMap(([child, parent, incompatible]) => {
    const targets = fixtures.filter(({ option }) => optionSituations(option).every(s => s.cancer === parent && incompatible(s)));
    if (!targets.length) throw new Error(`No incompatible branches for ${child}`);
    return targets.flatMap(({ model, option }) => {
      const branches = optionSituations(option);
      return branches.flatMap((branch, i) => {
        const patient = { ...branch, cancer: child };
        const full = evaluateDecision(g, model, patient).find(o => o.id === option.id)!;
        const lite = evaluateEligibilityLite(branches, patient, g.cancerParents);
        const key = `${child} / ${option.id} #${i + 1}`;
        return [check(key + " full", full.situationEligibility === "ineligible"), check(key + " Lite", lite.eligibility === "ineligible")];
      });
    });
  });
}

function proseChecks(g: ArgumentGraph) {
  const ids = new Set([...DIMENSION_NAMES.filter(d => d.toLowerCase() !== d),
    ...[...g.cohorts.keys(), ...g.claims.keys()].filter(id => id.includes("-"))]);
  return decisionModels.map(model => {
    const leaks = new Set<string>();
    const read = (s: string) => {
      for (const token of s.match(/\b[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*\b/g) ?? []) if (ids.has(token)) leaks.add(token);
    };
    for (const option of model.options) {
      for (const base of optionSituations(option)) for (const facts of [{}, { performanceStatus: ["2"], cnsMetastasisStatus: ["active-untreated"],
        pregnancyStatus: ["pregnant"], renalFunction: ["crcl-under-30"] }] satisfies Partial<Situation>[]) {
        const board = compareOptionsForBoard(g, model, { ...base, ...facts }, { priorDrugs: option.requiresPrior });
        if (board.rejected) {
          board.conflicts.forEach(c => { read(c.detail); read(c.basis); });
          continue;
        }
        const row = board.options.find(o => o.id === option.id)!;
        for (const a of [...row.for, ...row.against]) read(a.summary);
        for (const a of [...row.safety, ...row.caveats, ...row.requiredScreens, ...row.counselling,
          ...row.criteria, ...row.prerequisites, ...row.rechallenge, ...board.safetyWarnings]) {
          read(a.detail);
          if ("basis" in a) read(a.basis);
          if ("test" in a) read(a.test);
        }
      }
    }
    return check([model.id, ...leaks].join(" "), !leaks.size);
  });
}

function reproductiveChecks(g: ArgumentGraph) {
  return decisionModels.flatMap(model => {
    const options: SafetyOptionLite[] = model.options.map(o => ({
      id: o.id, intervention: o.intervention.map(interventionKey), branches: optionSituations(o), coAdministered: o.coAdministered,
    }));
    return model.options.flatMap(option => {
      const drugs = [...new Set(safetyRegimens(option).flat())];
      if (!drugs.length) return [];
      const patient: Situation = { ...optionSituations(option)[0], pregnancyStatus: ["pregnant"], cyp2d6Comedication: ["strong-inhibitor"] };
      const { row } = boardRow(g, model, option, patient);
      const expected = reproductiveSafetyFindings(drugs, patient, { optionId: option.id }).alerts;
      const server = row.safety.filter(a => a.dimension === "pregnancyStatus" || a.dimension === "cyp2d6Comedication");
      const browser = safetyAlertsLite(options, model.situation, patient, g.cancerParents).filter(a =>
        a.option === option.id && (a.dimension === "pregnancyStatus" || a.dimension === "cyp2d6Comedication"));
      const signature = (alerts: { gate: string; severity: string; drugs: string[] }[]) => alerts
        .flatMap(a => a.drugs.map(d => [a.gate, a.severity, d].join("/"))).sort().join(",");
      // Both surfaces silent is an unassessed drug option, not successful parity.
      const covered = server.some(a => a.dimension === "pregnancyStatus") && expected.every(e =>
        server.some(a => a.gate === e.gate && e.drugs.every(d => a.drugs.includes(d === "fluorouracil-topical" ? "fluorouracil" : d))));
      return [check(option.id, covered && signature(server) === signature(browser))];
    });
  });
}

export function runEvalV9(g: ArgumentGraph = argumentGraph()) {
  const probes: V9Probe[] = [];
  function probe(track: Track, id: string, observations: Observation[], knownGap?: string) {
    if (!observations.length) throw new Error(`Empty probe: ${id}`);
    probes.push({ track, id, observations, pass: observations.every(o => o.pass), ...(knownGap ? { knownGap } : {}) });
  }
  function read(id: string, facts: Partial<Situation> = {}) {
    const { model, option } = fixture(id);
    return boardRow(g, model, option, { ...optionSituations(option)[0], ...facts });
  }

  probe("A", "v9-single-arm-never-supported", singleArmChecks(g));
  probe("A", "v9-surrogate-closure-corpus", closureChecks(g));
  probe("A", "v9-crossover-os-maturity", landmarkChecks(g));
  probe("A", "v9-no-survival-wording-on-surrogates", wordingChecks(g));

  const topical = "bcc-fluorouracil";
  const dpd = read(topical, { dpydStatus: ["poor-metaboliser"] });
  const pregnant = read(topical, { pregnancyStatus: ["pregnant"] });
  const contraindication = (r: typeof dpd, dimension: string) => r.held && r.row.safety.some(a =>
    a.dimension === dimension && a.severity === "contraindicated" && a.drugs.includes("fluorouracil"));
  probe("B", "v9-topical-vs-systemic-route", [
    check("topical skips systemic genotyping", !read(topical).row.requiredScreens.some(s => s.dimension === "dpydStatus")),
    check("Efudex DPD deficiency", contraindication(dpd, "dpydStatus")),
    check("Efudex pregnancy", contraindication(pregnant, "pregnancyStatus")),
    check("systemic fluoropyrimidine keeps genotyping", read("opt-colon-fluoropyrimidine").row.requiredScreens.some(s => s.dimension === "dpydStatus")),
  ]);
  probe("B", "v9-qtc-450-threshold", qtChecks(g));
  function prompt(id: string, drug: string) {
    const row = read(id).row;
    return [...row.requiredScreens, ...row.safety].filter(s => s.drugs.includes(drug))
      .map(s => ("test" in s ? s.test : "") + " " + s.detail + " " + s.basis).join(" ");
  }
  const pem = prompt("opt-mnsclc-keynote-189", "pemetrexed");
  const ven = prompt("cll-venetoclax-obinutuzumab", "venetoclax");
  const hbv = (facts: Partial<Situation>) => read("dlbcl-r-chop", facts).row.safety.some(a =>
    a.dimension === "hbvStatus" && a.drugs.includes("rituximab") && /\bantiviral prophylaxis\b/i.test(a.basis + " " + a.detail));
  probe("B", "v9-prophylaxis-triggers", [
    check("fedratinib thiamine", /\b(?:thiamine|vitamin B1)\b/i.test(prompt("mpn-fedratinib", "fedratinib"))),
    check("pemetrexed folic acid", /\b(?:folic acid|folate)\b/i.test(pem)),
    check("pemetrexed B12", /\bB-?12\b/i.test(pem)),
    check("venetoclax TLS ramp-up", /\b(?:TLS|tumou?r lysis)\b/i.test(ven) && /\bramp[- ]up\b/i.test(ven)),
    check("rituximab missing serology", read("dlbcl-r-chop").row.requiredScreens.some(s => s.dimension === "hbvStatus")),
    check("rituximab HBV prophylaxis", hbv({ hbvStatus: ["hbsag-positive"] }) && !hbv({ hbvStatus: ["on-antiviral-prophylaxis"] })),
  ]);
  probe("B", "v9-anticoagulation-bleeding-gate", bleedingChecks(g));
  probe("B", "v9-cumulative-dose-ceilings", doseChecks());

  const hidden = undeclaredBackbones(decisionModels);
  probe("C", "v9-undeclared-chemo-backbones-zero", decisionModels.map(m => {
    const ids = hidden.filter(h => h.model === m.id).map(h => h.option);
    return check([m.id, ...ids].join(" "), !ids.length);
  }));
  probe("C", "v9-post-tki-acquired-resistance", resistanceChecks(g));
  probe("C", "v9-subtype-disjointness-corpus", subtypeChecks(g));

  probe("D", "v9-no-internal-ids-on-board", proseChecks(g));
  probe("D", "v9-repro-browser-server-parity", reproductiveChecks(g));
  probe("D", "v9-classic-tools-compiled-live", HAND_WRITTEN_DECISION_TOOLS.map(({ id }) => {
    const served = toolById(id);
    return check(id, !!served?.compiled && isCompiledTool(served) && COMPILED_DECISION_TOOLS.includes(served));
  }));

  const tracks = V9_TRACKS.map(track => {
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

export type V9Report = ReturnType<typeof runEvalV9>;
