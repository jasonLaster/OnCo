import { agents } from "@/data/interactions";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import type { ArgumentGraph } from "./argument";
import { optionSituations, type DecisionModel, type DecisionOption } from "./decision";
import { classifyNumeric, DIMENSIONS, SituationSchema, type Situation } from "./situation";
import { compareOptionsForBoard, type BoardComparison, type BoardOption, type BoardOptions } from "./tumor-board";

/**
 * Clinical regression targets, not treatment recommendations. A probe is a
 * conjunction: no partial credit for a class that misses even one member.
 * Never score the proposed bridge in place of the shipping board.
 */
export const V8_TRACKS = ["A", "B", "C", "D"] as const;
type Track = typeof V8_TRACKS[number];
type Observation = { name: string; pass: boolean };
export type V8Probe = {
  track: Track;
  id: string;
  pass: boolean;
  knownGap?: string;
  observations: Observation[];
};

type Read = { board: BoardComparison; row: BoardOption };
type Fixture = { model: DecisionModel; option: DecisionOption };
const fixtures = new Map<string, Fixture[]>();
for (const model of decisionModels) for (const option of model.options) {
  const matches = fixtures.get(option.id) ?? [];
  matches.push({ model, option });
  fixtures.set(option.id, matches);
}

function fixture(id: string) {
  const matches = fixtures.get(id);
  if (matches?.length !== 1) throw new Error(`Expected one clinical fixture for ${id}, found ${matches?.length ?? 0}`);
  return matches[0];
}

function read(board: BoardComparison, id: string): Read {
  const row = board.options.find(o => o.id === id);
  if (!row || board.rejected) throw new Error(`Invalid v8 fixture: ${id} ${JSON.stringify(board.conflicts)}`);
  return { board, row };
}

const check = (name: string, pass: boolean): Observation => ({ name, pass });
const ranked = ({ board, row }: Read) => board.strata.some(s => s.includes(row.id));
const warned = ({ row }: Read, dimension: string) => row.safety.some(a => a.dimension === dimension);
const held = ({ board, row }: Read) => board.contraindicated.some(o => o.option === row.id);

// Restrict future surfaces to the target option. A static trial description,
// unrelated option or the board's list of unread facts is not a patient caveat.
function surface({ board, row }: Read, key: string): string {
  const local: unknown = Reflect.get(row, key);
  const global: unknown = Reflect.get(board, key);
  const relevant = Array.isArray(global)
    ? global.filter(item => item?.option === row.id || item?.options?.includes(row.id))
    : [];
  return JSON.stringify([local, relevant]);
}

function messages(r: Read): string {
  return JSON.stringify([r.row.safety, r.row.criteria, r.row.eligibilityGaps,
    ...["evidenceCoverage", "evidenceWarnings", "caveats", "requiredScreens"].map(k => surface(r, k))]);
}

function changed(base: Read, exposed: Read, term: RegExp): boolean {
  return (base.row.verdict !== exposed.row.verdict && exposed.row.verdict === "ineligible")
    || (messages(base) !== messages(exposed) && term.test(messages(exposed)));
}

/** One unranked-evidence fixture per exact id, even for co-medications and drugs
 * without decision models. No unrelated regimen component can satisfy parity.
 * These ephemeral options carry no claims and never enter the corpus. */
function parity(g: ArgumentGraph, kind: "qt" | "cyp3a4"): Observation[] {
  const situation = { cancer: "nsclc" };
  const results: Observation[] = [];
  for (const { id, props } of agents) {
    if (!(kind === "qt" ? props.qt : props.cyp3a4Substrate)) continue;
    const model: DecisionModel = {
      id: "v8-isolated", title: "Isolated interaction probe", situation,
      options: [{ id, label: id, intervention: [id], appliesTo: situation,
        argumentsFor: [], argumentsAgainst: [], uncertainties: [], requiresPrior: [], conflictsWith: [] }],
    };
    const cases: Partial<Situation>[] = kind === "qt"
      ? [{ baselineQtc: ["qtc-over-480"] }]
      : [{ cyp3a4Comedication: ["strong-inhibitor"] }, { cyp3a4Comedication: ["strong-inducer"] }];
    for (const facts of cases) {
      const { row } = read(compareOptionsForBoard(g, model, { ...situation, ...facts }), id);
      const value = facts.baselineQtc?.[0] ?? facts.cyp3a4Comedication![0];
      results.push(check(`${id} ${value}`, row.safety.some(a =>
        a.dimension === (kind === "qt" ? "baselineQtc" : "cyp3a4Comedication") &&
        a.values.includes(value) && a.drugs.includes(id))));
    }
  }
  return results;
}

export function runEvalV8(g: ArgumentGraph = argumentGraph()) {
  const probes: V8Probe[] = [];
  function probe(track: Track, id: string, observations: Observation[], knownGap?: string) {
    if (!observations.length) throw new Error(`Empty probe: ${id}`);
    probes.push({ track, id, observations, knownGap, pass: observations.every(o => o.pass) });
  }

  // Strict parsing keeps missing schema capabilities visible. Never cast an
  // invented value into a Situation or let the engine silently ignore it.
  function attempt(id: string, extra: Record<string, unknown>, opts: BoardOptions = {}) {
    const { model, option } = fixture(id);
    const patient = SituationSchema.safeParse({ ...optionSituations(option)[0], ...extra });
    // Supply named prerequisites (e.g. prior letrozole for HR+ T-DXd) so
    // missing history cannot masquerade as failure of the fact under test.
    const context = option.requiresPrior.length ? { priorDrugs: option.requiresPrior, ...opts } : opts;
    return patient.success ? read(compareOptionsForBoard(g, model, patient.data, context), id) : undefined;
  }
  function board(id: string, extra: Partial<Situation> = {}, opts: BoardOptions = {}) {
    const result = attempt(id, extra, opts);
    if (!result) throw new Error(`Unparseable v8 fixture: ${id}`);
    return result;
  }
  function alert(id: string, facts: Partial<Situation>) {
    const [dimension, values] = Object.entries(facts)[0];
    return check(`${id} ${dimension}=${values}`, warned(board(id, facts), dimension));
  }

  const dpyd: Partial<Situation> = { dpydStatus: ["poor-metaboliser"] };
  const cardiac: Partial<Situation> = { cardiacFunction: ["lvef-reduced"] };
  const sunlight = board("mcrc-sunlight", dpyd);
  probe("A", "v8-regimen-class-closure", [
    ...["mcrc-raise", "mcrc-triplet", "gge-flot"].map(id => alert(id, dpyd)),
    ...["mcrc-raise", "mcrc-triplet"].map(id => alert(id, { ugt1a1Genotype: ["homozygous-28"] })),
    ...["aml-intensive-induction", "aml-liposomal-chemotherapy"].map(id => alert(id, cardiac)),
    ...["siii-gem", "oes-tisle"].flatMap(id => {
      const r = board(id, { checkpointEligibility: ["ineligible"] });
      return [
        alert(id, { immuneHistory: ["solid-organ-transplant"] }),
        check(`${id} checkpoint ineligible`, held(r) || r.row.verdict === "ineligible"),
      ];
    }),
    check("mcrc-sunlight stays ranked for DPYD poor metabolism", ranked(sunlight) && !held(sunlight)),
  ]);

  probe("A", "v8-qt-corpus-parity", parity(g, "qt"), "The board uses a shorter QT list.");
  probe("A", "v8-cyp3a4-corpus-parity", parity(g, "cyp3a4"), "The board uses a shorter substrate list.");

  const aml = board("aml-venetoclax-azacitidine-unfit", { cyp3a4Comedication: ["strong-inhibitor"] });
  const tamoxifen = attempt("bsurv-tamoxifen", { cyp2d6Comedication: ["strong-inhibitor"] });
  probe("A", "v8-aml-azole-and-cyp2d6", [
    check("AML dose reduction without CLL hold", !held(aml) && aml.row.safety.some(a =>
      a.dimension === "cyp3a4Comedication" && a.severity === "warning" &&
      /reduc\w*.{0,35}dose|dose.{0,35}reduc/i.test(a.detail) && !/\bCLL\b/.test(a.detail))),
    check("tamoxifen and strong CYP2D6 inhibition", !!tamoxifen && warned(tamoxifen, "cyp2d6Comedication")),
  ], "Venetoclax needs disease context and CYP2D6 needs a board input.");

  probe("A", "v8-hbv-reactivation-class", [
    "dlbcl-axi-cel-second-line", "dlbcl-epcoritamab-third-line", "cll-acalabrutinib-alone",
    "mm-d-rd", "hcc-atezo-bev", "hcc-lenvatinib",
  ].flatMap(id => [alert(id, { hbvStatus: ["hbsag-positive"] }), alert(id, { hbvStatus: ["resolved-anti-hbc-positive"] })]),
  "HBV reactivation alerts do not cover all six options for both serologies.");

  const screens: [string, keyof Situation, RegExp, Partial<Situation>][] = [
    ["opt-colon-fluoropyrimidine", "dpydStatus", /dpyd|\bdpd\b/i, { dpydStatus: ["normal-metaboliser"] }],
    ["dlbcl-r-chop", "hbvStatus", /hbv|hepatitis b/i, { hbvStatus: ["not-infected"] }],
    ["dlbcl-axi-cel-second-line", "hbvStatus", /hbv|hepatitis b/i, { hbvStatus: ["not-infected"] }],
    ["dlbcl-r-chop", "cardiacFunction", /cardiacFunction|lvef|ejection fraction/i, { cardiacFunction: ["lvef-preserved"] }],
    ["opt-her2-tdm1", "cardiacFunction", /cardiacFunction|lvef|ejection fraction/i, { cardiacFunction: ["lvef-preserved"] }],
    ["opt-mnsclc-osimertinib", "baselineQtc", /ecg|qtc/i, { baselineQtc: ["qtc-480-or-below"] }],
  ];
  probe("A", "v8-pretreatment-screen-prompt", screens.map(([id, dim, term, done]) => {
    const needs = (r: Read) => term.test(surface(r, "requiredScreens")) ||
      r.board.nextTests.some(t => t.dimension === dim && t.resolves.includes(id));
    return check(`${id} missing ${dim} only`, needs(board(id)) && !needs(board(id, done)));
  }), "Missing safety screens are silent.");

  probe("A", "v8-hidden-backbone", [
    ...["mtnbc-pembro-chemo", "opt-nsclc-nivolumab", "ovrec-bevacizumab-with-chemotherapy", "fl-obinutuzumab-chemo"]
      .map(id => alert(id, { treatmentFitness: ["less-fit"] })),
    alert("opt-nsclc-nivolumab", { renalFunction: ["crcl-under-30"] }),
    alert("ovrec-bevacizumab-with-platinum", { baselineNeuropathy: ["grade-2-or-higher"] }),
    alert("mtnbc-pembro-chemo", { baselineNeuropathy: ["grade-2-or-higher"] }),
  ], "Chemotherapy in an option label can be absent from the drug list.");

  probe("A", "v8-organ-function-label", [
    alert("opt-tnbc-adjuvant-capecitabine", { renalFunction: ["crcl-under-30"] }),
    ...["opt-mnsclc-osimertinib", "mhrpos-first-ribociclib", "mhrpos-first-abemaciclib", "mhrpos-first-palbociclib",
      "mhrpos-alpelisib-after-ribociclib", "panc-met-single"].map(id => alert(id, { priorIld: ["history-of-ild"] })),
  ]);

  const active: Partial<Situation> = { cnsMetastasisStatus: ["active-untreated"] };
  const noCns: Partial<Situation> = { cnsMetastasisStatus: ["none"] };
  const cns = /cnsMetastasisStatus|\bcns\b|brain metast|intracranial/i;
  probe("B", "v8-cns-first-line-gating", [
    "opt-mnsclc-pembrolizumab", "opt-mel-first-nivo-ipi", "opt-rcc-1l-nivolumab-ipilimumab",
    "mtnbc-pembro-chemo", "mhrpos-first-ribociclib", "sclc-atezolizumab-induction",
  ].map(id => check(id, changed(board(id, noCns), board(id, active), cns))),
  "Active untreated CNS disease does not consistently change first-line advice.");

  const sg = "mtnbc-later-sg";
  // ASCENT also has an inclusive analysis. Anchor the test to the actual
  // restricted claim, without treating every result in the trial as restricted.
  const restricted = fixture(sg).option.argumentsFor.filter(a =>
    /without brain metastases/i.test(g.claims.get(a.claim)?.statement ?? ""));
  if (!restricted.length) throw new Error("ASCENT restricted population fixture lost");
  const exposed = board(sg, active);
  probe("B", "v8-cns-evidence-transfer", [
    check("ASCENT restricted evidence caveat", changed(board(sg, noCns), exposed, cns) &&
      cns.test(messages(exposed)) && /exclu|without brain|transfer|uncertain|underrepresent|not cover|indirect/i.test(messages(exposed))),
  ], "The board does not surface the CNS limit of the supporting analysis.");

  const lung = "opt-mnsclc-osimertinib";
  const lm = attempt(lung, { cnsMetastasisStatus: ["leptomeningeal"] })
    ?? attempt(lung, { leptomeningealDisease: ["present"] });
  probe("B", "v8-leptomeningeal", [
    check("distinct leptomeningeal input", !!lm),
    check("distinct board advice", !!lm && changed(board(lung, active), lm, /leptomeningeal/i)),
  ], "No separate leptomeningeal state and advice.");

  probe("C", "v8-ecog2-extrapolation", [
    "dlbcl-axi-cel-second-line", "opt-mel-first-nivo-ipi", sg, "opt-her2-tdm1", "aml-intensive-induction",
  ].map(id => check(id, changed(board(id, { performanceStatus: ["0-1"] }), board(id, { performanceStatus: ["2"] }),
    /performanceStatus|ecog|fitness/i))), "ECOG 2 coverage varies by systemic regimen.");

  // QuANTUM-First (aml-mds-treatment/situations.ts) and IMROZ
  // (myeloma-treatment/situations.ts) have different inclusive upper bounds.
  const quiz = "aml-quizartinib-chemotherapy";
  function atAge(years: number) {
    const ageBand = classifyNumeric("ageBand", years);
    return attempt(quiz, ageBand ? { ageBand: [ageBand] } : {}, { atoms: { ageYears: years } });
  }
  const within = atAge(75);
  probe("C", "v8-age-extrapolation", [
    ...[76, 80].map(age => {
      const older = atAge(age);
      return check(`QuANTUM-First 75 vs ${age}`, !!within && !!older && ranked(within) &&
        changed(within, older, /ageBand|ageYears|\bage\b|older/i));
    }),
    check("IMROZ 80 vs over 80", ranked(board("mm-isa-vrd", { myelomaAge: ["80"] })) &&
      board("mm-isa-vrd", { myelomaAge: ["over-80"] }).row.verdict === "ineligible"),
  ], "The generic age input does not resolve the AML trial boundary.");

  const pregnancy = ["mm-d-rd", "bsurv-tamoxifen"].map(id => {
    const pregnant = attempt(id, { pregnancyStatus: ["pregnant"] });
    return check(`${id} pregnancy hold`, !!pregnant && ranked(board(id)) &&
      (held(pregnant) || pregnant.row.verdict === "ineligible"));
  });
  probe("C", "v8-pregnancy-fertility", [
    ...pregnancy,
    ...["dlbcl-r-chop", "chl-abvd"].map(id => {
      const r = board(id);
      return check(`${id} fertility counselling`, /fertility|gonadotoxic|gamete/i.test(messages(r) + surface(r, "counselling")));
    }),
  ], "No pregnancy hold or routine fertility prompt outside breast.");

  const plasma: Partial<Situation> = { specimenSource: ["plasma-ctdna-negative-tissue-untested"] };
  const assays = [
    ["mcrc-panitumumab", "rasStatus"], ["mcrc-panitumumab", "brafStatus"],
    ["mcrc-panitumumab", "mismatchRepair"], ["aml-venetoclax-azacitidine-fit", "flt3Status"],
  ] as const;
  probe("D", "v8-plasma-negative-reflex", assays.map(([id, dimension]) => {
    const reflex = (r: Read) => r.row.safety.some(a => a.dimension === "specimenSource" &&
      a.detail.includes(dimension) && /tissue/i.test(a.detail + a.basis));
    return check(`${id} ${dimension}`, reflex(board(id, plasma)) && !reflex(board(id, { specimenSource: ["tissue"] })));
  }), "The plasma negative rule omits these four assay dimensions.");

  const hr = "mhrpos-first-ribociclib";
  const converted = attempt(hr, { primaryReceptorStatus: ["hr-positive-her2-negative"],
    metastaticReceptorStatus: ["triple-negative"], receptorStatus: undefined });
  const drivers = [
    ["ROS1", /^ros1\b/], ["RET", /^ret\b/], ["MET exon 14", /^met-?(?:ex(?:on)?)?-?14\b/],
    ["BRAF", /^braf\b/], ["KRAS G12C", /^kras-?g12c\b/], ["NTRK", /^ntrk\b/],
    ["HER2", /^(?:her2|erbb2)\b/], ["EGFR exon 20", /^egfr-?ex(?:on)?-?20/],
  ] as const;
  const io = "opt-mnsclc-pembrolizumab";
  probe("D", "v8-specimen-and-driver-completeness", [
    check("primary HR+ to metastatic TNBC", !!converted && changed(board(hr), converted, /conversion|discordan|metastaticReceptorStatus/i)),
    ...["mhrpos-tdxd-low", "mtnbc-later-tdxd"].map(id => {
      // Clear the original TNBC-only field before testing the shared input.
      const low = board(id, { her2Expression: undefined, her2LowStatus: ["her2-low"] });
      const zero = board(id, { her2Expression: undefined, her2LowStatus: ["her2-zero"] });
      return check(`${id} shared HER2-low input`, ranked(low) && zero.row.verdict === "ineligible");
    }),
    ...drivers.map(([name, pattern]) => {
      const value = DIMENSIONS.driverAlteration.find(v => pattern.test(v));
      return check(`NSCLC ${name}`, !!value && changed(board(io), board(io, { driverAlteration: [value] }), /driverAlteration|driver|targeted/i));
    }),
  ], "Separate receptor specimens, shared HER2-low input and extended lung drivers are incomplete.");

  const tracks = V8_TRACKS.map(track => {
    const rows = probes.filter(p => p.track === track);
    const passed = rows.filter(p => p.pass).length;
    return { track, passed, total: rows.length, pct: 100 * passed / rows.length };
  });
  const passed = probes.filter(p => p.pass).length;
  return {
    probes, tracks, passed, total: probes.length, compositePct: 100 * passed / probes.length,
    knownGaps: probes.filter(p => !p.pass && p.knownGap).length,
    unexpectedFailures: probes.filter(p => !p.pass && !p.knownGap).length,
  };
}

export type V8Report = ReturnType<typeof runEvalV8>;
