import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { enrolmentEnvelopesWave15 } from "@/data/reasoning/enrolment-envelopes-wave15";
import { enrolmentEnvelopesWave16 } from "@/data/reasoning/enrolment-envelopes-wave16";
import { envelopesWave24CnsSarcomaRare } from "@/data/reasoning/envelopes-wave24-cns-sarcoma-rare";
import { cohortProtocols, poolEnvelopes } from "@/data/reasoning/enrolment-envelopes-pool-closure-2026-12";
import { PILOT_LEGACY_PARITY, protocolSpecsPilot, splitLegacyClauses } from "@/data/reasoning/protocol-specs-pilot";
import { QuoteSchema } from "./argument-schema";
import { envelopeNumberGrounding, PRIOR_THERAPY_EXCLUSIONS } from "./enrolment-envelope";
import {
  AuthoredProtocolSpecSchema, buildProtocolSpecs, classifyByPositivityRule, cohortProtocolToSpec, methodsFromSpecs, priorTherapyExclusionsFromSpecs,
  PositivityRuleSchema, ProtocolSourceSchema, ProtocolSpecSchema, protocolSpecNumberGrounding, quoteFigures, specPathOfLegacyField, specPathValue,
  toCohortEnvelope, toCohortProtocol, toWaveEnvelope, waveEnvelopeToSpec, type ProtocolSpecInput,
} from "./protocol-spec";
import { envelopeGraph } from "./tumor-board";

/** Drop `undefined` the way JSON does, so a rebuilt row compares with the row it came from. */
const plain = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

const build = buildProtocolSpecs({
  wave15: enrolmentEnvelopesWave15, wave16: enrolmentEnvelopesWave16, cohortProtocols, priorTherapyExclusions: PRIOR_THERAPY_EXCLUSIONS,
});

/**
 * The judgment snapshot's study notes as scripts/eval-agent-ablation/protocols.ts held them (commit fda1f5c87) before it
 * was deleted: sha256 of `JSON.stringify([...methods])`, keys in the file's order. Frozen here so the pilot is compared
 * with the deleted paragraphs, not with itself: a changed paragraph, key or ordering fails.
 */
const LEGACY_METHODS_SHA256 = "97633811a84a3c827c3392626921c537fe5a364eb210a61a093897062c6b8287";
const LEGACY_METHOD_KEYS = ["30182349", "33423119", "36977292", "27528719", "40466065", "34081848", "28564564", "34092112", "NCT04434040", "NCT05633654"];
const legacyMethods = methodsFromSpecs(protocolSpecsPilot);

const quote = { label: "Synthetic test fixture", url: "https://example.org/fixture", text: "ECOG 0-1.", checkedOn: "2026-12-20" };
const base: ProtocolSpecInput = { specId: "t:1", origin: "authored", authorityKind: "single-arm-protocol", gateStrength: "trial-eligibility", sources: [quote] };

describe("ProtocolSpecSchema", () => {
  it("takes a spec that uses every block the v3 blueprint names", () => {
    const full: ProtocolSpecInput = {
      ...base, authorityKind: "randomized-protocol", cohortIds: ["x-itt"], nctId: "NCT00000001", amendments: [{ label: "A1", change: "MRI optional", affects: ["diseaseGates.imagingSelection[0]"] }],
      fitness: { ecogMax: 1, kpsMin: 70, ageMin: 18, ageMax: 75 }, cns: { policy: "treated-stable-only", leptomeningeal: "excluded" },
      renal: { minCrCl: 60, exclusive: true, female: 50, serumCrAlt: "Serum creatinine at most 1.5 times the upper limit of normal." },
      cardiac: { lvefMin: 45, lvefExclusive: true, qtcFMaxMs: { male: 450, female: 470, exclusive: false } },
      hepatic: { childPugh: "A" }, pulmonary: { priorIldPneumonitis: "excluded-if-active", radiationFibrosisAllowed: true },
      diseaseGates: {
        stageAtEntry: { basis: "pathologic", stages: ["ypN+"] }, operability: { requirement: "operable-or-unresectable" },
        residualDiseaseRule: { requirement: "required", minInvasiveSizeCm: 1, minCellularityPercent: 20, cellularityExclusive: true },
        vascularInvasion: { rule: "excluded", grade: "VP4" }, imagingSelection: [{ modality: "FDG PET", requirement: "required" }],
        histologyRequired: { histologies: ["hepatocellular carcinoma"] }, marginRule: { rule: "minimum-negative-width", minWidthMm: 2, appliesTo: "DCIS" },
      },
      biomarkerGates: [{ marker: "ER", requirement: "required-negative", specimen: "tumour-tissue", collectionTiming: "post-neoadjuvant", assay: "IHC", requiredConfirmed: true,
        positivityRule: { text: "Negative below 10%", comparator: "<", thresholdPercent: 10, classifiesAs: "negative" } }],
      therapyRules: [{ agentOrClass: "PD-1 inhibitor", phase: "prior", rule: "excluded", timeWindow: { min: 4, unit: "weeks", measures: "last-dose", direction: "before", relativeTo: "trial entry" } }],
      crossover: { allowed: true, actualControlRatePercent: 58, trigger: "progression" },
      responseAdaptedBranches: [{ trigger: "Deauville 1-3 after two cycles", branch: "de-escalate" }],
      arms: [{ key: "rt", label: "Radiotherapy", role: "experimental", schedules: [{ fractions: 15, calendarDuration: { value: 3, unit: "weeks" } }] }],
    };
    expect(ProtocolSpecSchema.parse(full)).toEqual(full);
  });

  it("accepts every QuoteSchema object as a source", () => {
    expect(ProtocolSourceSchema.parse(QuoteSchema.parse(quote))).toEqual(quote);
  });

  it("refuses a legacy field name at the top level, an unknown key and a missing source", () => {
    expect(() => ProtocolSpecSchema.parse({ ...base, ecogMax: 1 })).toThrow();
    expect(() => ProtocolSpecSchema.parse({ ...base, madeUp: true })).toThrow();
    expect(() => ProtocolSpecSchema.parse({ ...base, sources: [] })).toThrow();
  });

  it("requires authority on authored specs and separates guidelines from trial entry", () => {
    expect(ProtocolSpecSchema.safeParse({ ...base, authorityKind: undefined }).success).toBe(false);
    expect(ProtocolSpecSchema.safeParse({ ...base, authorityKind: "guideline" }).success).toBe(false);
    expect(AuthoredProtocolSpecSchema.safeParse({ ...base, origin: "wave15-envelope" }).success).toBe(false);
  });

  it("does not ground a number with a quotation assigned to another field or rule", () => {
    const spec = ProtocolSpecSchema.parse({
      ...base, fitness: { ecogMax: 1, ageMin: 18 }, sources: [{ ...quote, supports: ["fitness.ecogMax"] }],
      therapyRules: [
        { agentOrClass: "A", phase: "prior", rule: "excluded", sources: [{ ...quote, text: "18 weeks" }] },
        { agentOrClass: "B", phase: "prior", rule: "excluded", timeWindow: { min: 18, unit: "weeks", measures: "last-dose", direction: "before", relativeTo: "entry" } },
      ],
      arms: [{ key: "a", label: "A", role: "single-arm", schedules: [{ cycles: 1 }] }],
    });
    expect(protocolSpecNumberGrounding(spec).map(n => n.field)).toEqual([
      "ageMin", "therapyRules[1].timeWindow.min", "arms[0].schedules[0].cycles",
    ]);
  });

  it("keeps each authority kind to the gate strength it can speak with", () => {
    expect(() => ProtocolSpecSchema.parse({ ...base, authorityKind: "randomized-protocol", gateStrength: "label-indication" })).toThrow(/trial eligibility/);
    expect(() => ProtocolSpecSchema.parse({ ...base, authorityKind: "consensus-vote", gateStrength: "trial-eligibility" })).toThrow(/consensus recommendation/);
    expect(() => ProtocolSpecSchema.parse({ ...base, authorityKind: "regulatory-label", gateStrength: "consensus-recommendation" })).toThrow(/label/);
    expect(() => ProtocolSpecSchema.parse({ ...base, authorityKind: "observational-cohort" })).toThrow(/conclusion/);
    expect(() => ProtocolSpecSchema.parse({ ...base, authorityKind: "randomized-protocol", consensusLevel: "majority" })).toThrow(/consensus level/);
    expect(() => ProtocolSpecSchema.parse({
      ...base, authorityKind: "single-arm-protocol", arms: [{ key: "c", label: "Control", role: "control" }],
    })).toThrow(/no control arm/);
  });

  it("refuses incoherent numbers and windows", () => {
    expect(() => ProtocolSpecSchema.parse({ ...base, fitness: { ageMin: 80, ageMax: 18 } })).toThrow(/ageMin is above ageMax/);
    const window = { unit: "weeks", measures: "last-dose", direction: "before", relativeTo: "entry" } as const;
    expect(() => ProtocolSpecSchema.parse({ ...base, therapyRules: [{ agentOrClass: "x", phase: "prior", rule: "excluded", timeWindow: { ...window, min: 12, max: 2 } }] })).toThrow(/minimum is above/);
    expect(() => ProtocolSpecSchema.parse({ ...base, therapyRules: [{ agentOrClass: "x", phase: "prior", rule: "excluded", timeWindow: window }] })).toThrow(/minimum or a maximum/);
    // A window must say which way it runs from its event and whether it times a last dose or a completion.
    for (const missing of ["direction", "measures"] as const) {
      const partial = Object.fromEntries(Object.entries(window).filter(([k]) => k !== missing));
      expect(ProtocolSpecSchema.safeParse({ ...base, therapyRules: [{ agentOrClass: "x", phase: "prior", rule: "excluded", timeWindow: { ...partial, min: 4 } }] }).success, missing).toBe(false);
    }
    // The legacy name is gone: a strict schema refuses it rather than dropping the window.
    expect(ProtocolSpecSchema.safeParse({ ...base, therapyRules: [{ agentOrClass: "x", phase: "prior", rule: "excluded", washoutWindow: { ...window, min: 4 } }] }).success).toBe(false);
    expect(() => ProtocolSpecSchema.parse({ ...base, arms: [{ key: "a", label: "A", role: "experimental", schedules: [{}] }] })).toThrow(/cycles, fractions/);
    expect(() => ProtocolSpecSchema.parse({ ...base, crossover: { allowed: false, actualControlRatePercent: 30 } })).toThrow(/without crossover/);
    expect(() => ProtocolSpecSchema.parse({ ...base, diseaseGates: { marginRule: { rule: "no-ink-on-tumour", minWidthMm: 2, appliesTo: "DCIS" } } })).toThrow(/width rule/);
    expect(() => ProtocolSpecSchema.parse({ ...base, arms: [{ key: "a", label: "A", role: "control" }, { key: "a", label: "B", role: "experimental" }] })).toThrow(/repeated/);
  });

  it("holds calendar duration beside fractions and cycles without converting one to the other", () => {
    const s = ProtocolSpecSchema.parse({
      ...base, arms: [{ key: "a", label: "A", role: "single-arm", schedules: [{ cycles: 6, calendarDuration: { value: 18, unit: "weeks" } }, { fractions: 25, calendarDuration: { value: 5, unit: "weeks" } }] }],
    });
    expect(s.arms?.[0].schedules?.map(x => [x.cycles ?? x.fractions, x.calendarDuration?.value, x.calendarDuration?.unit])).toEqual([[6, 18, "weeks"], [25, 5, "weeks"]]);
  });
});

describe("positivity rules state which side of the cut-off is positive", () => {
  it("refuses a numeric cut-off that does not say what meeting it means, or half a cut-off", () => {
    expect(PositivityRuleSchema.safeParse({ text: "ER < 10%", comparator: "<", thresholdPercent: 10 }).success).toBe(false);
    expect(PositivityRuleSchema.safeParse({ text: "ER < 10%", comparator: "<", classifiesAs: "negative" }).success).toBe(false);
    expect(PositivityRuleSchema.safeParse({ text: "≤10% weak or ≤1% weak-intermediate" }).success).toBe(true);
  });

  it("classifies an ER of 9% and 10% the way each protocol does", () => {
    const rule = (key: string, index: number) => protocolSpecsPilot.find(s => (s.pmid ?? s.nctId) === key)!.biomarkerGates![index].positivityRule!;
    const olympia = rule("34081848", 2), aspria = rule("NCT04434040", 0), ascent = rule("NCT05633654", 0);
    // 9%: hormone-receptor positive for OlympiA, yet hormone-receptor negative (eligible) for ASPRIA and ASCENT-05.
    expect([olympia, aspria, ascent].map(r => classifyByPositivityRule(r, 9))).toEqual(["positive", "negative", "negative"]);
    // 10%: the two triple-negative trials part ways at their own boundary.
    expect([olympia, aspria, ascent].map(r => classifyByPositivityRule(r, 10))).toEqual(["positive", "positive", "negative"]);
    expect([olympia, aspria, ascent].map(r => classifyByPositivityRule(r, 0.5))).toEqual(["negative", "negative", "negative"]);
    // EA1131's rule is an intensity-qualified pair with no single number, so it classifies nothing.
    expect(classifyByPositivityRule(rule("34092112", 0), 9)).toBeUndefined();
    for (const s of protocolSpecsPilot) for (const g of s.biomarkerGates ?? []) {
      if (g.positivityRule?.comparator) expect(g.positivityRule.classifiesAs, `${s.specId}: ${g.marker}`).toBeDefined();
    }
  });
});

describe("lossless adapter over the live envelope data", () => {
  it("makes one validated spec per legacy row and says where every prior-therapy exclusion went", () => {
    const { counts, specs, exclusionPlacement } = build;
    expect(counts.wave15).toBe(enrolmentEnvelopesWave15.length);
    expect(counts.wave16).toBe(enrolmentEnvelopesWave16.length);
    expect(counts.cohortProtocolRows).toBe(cohortProtocols.length);
    expect(counts.priorTherapyExclusions).toBe(PRIOR_THERAPY_EXCLUSIONS.length);
    expect(counts.priorTherapyAttached + counts.priorTherapyStandalone).toBe(PRIOR_THERAPY_EXCLUSIONS.length);
    expect(exclusionPlacement).toHaveLength(PRIOR_THERAPY_EXCLUSIONS.length);
    expect(specs).toHaveLength(counts.wave15 + counts.wave16 + counts.cohortProtocolRows + counts.priorTherapyStandalone);
    expect(counts.specs).toBe(specs.length);
    expect(new Set(specs.map(s => s.specId)).size).toBe(specs.length);
    for (const s of specs) expect(ProtocolSpecSchema.safeParse(s).success, s.specId).toBe(true);
  });

  it("covers every cohort of the cohort-protocol rows and every cohort of both envelope datasets", () => {
    const covered = new Set(build.specs.flatMap(s => s.cohortIds ?? []));
    for (const r of [...enrolmentEnvelopesWave15, ...enrolmentEnvelopesWave16]) expect(covered.has(r.cohortId), r.cohortId).toBe(true);
    for (const r of cohortProtocols) for (const c of r.cohorts) expect(covered.has(c), c).toBe(true);
    expect(build.counts.cohortProtocolCohorts).toBe(cohortProtocols.reduce((n, r) => n + r.cohorts.length, 0));
  });

  it("rebuilds every Wave 15 and Wave 16 row exactly from its spec", () => {
    const by = new Map(build.specs.map(s => [s.specId, s]));
    for (const r of enrolmentEnvelopesWave15) expect(toWaveEnvelope(by.get(`wave15:${r.cohortId}`)!), r.cohortId).toEqual(plain(r));
    for (const r of enrolmentEnvelopesWave16) expect(toWaveEnvelope(by.get(`wave16:${r.cohortId}`)!), r.cohortId).toEqual(plain(r));
  });

  it("rebuilds every cohort-protocol row exactly, including the shared-envelope rows", () => {
    for (const r of cohortProtocols) {
      const s = cohortProtocolToSpec(r);
      expect(toCohortProtocol(s), r.trial).toEqual(plain(r));
      expect(s.trialId).toBe(r.trial);
    }
  });

  it("rebuilds the prior-therapy exclusions exactly and attaches them to the spec of their cohort", () => {
    expect(priorTherapyExclusionsFromSpecs(build.specs)).toEqual(plain([...PRIOR_THERAPY_EXCLUSIONS]));
    for (const p of build.exclusionPlacement) {
      const spec = build.specs.find(s => s.specId === p.specId)!;
      expect(spec.cohortIds).toContain(p.cohortId);
      expect(spec.therapyRules?.some(r => r.historyAtom?.atom === p.atom && r.phase === "prior" && r.rule === "excluded")).toBe(true);
    }
  });

  it("keeps exclusions in source order and isolates unmatched registrations and shared cohorts", () => {
    const [x] = PRIOR_THERAPY_EXCLUSIONS;
    const shared = cohortProtocols.find(row => row.cohorts.length > 1)!;
    const exclusions = [
      { ...x, cohortId: shared.cohorts[1] }, x, { ...x, nctId: "NCT00000001" },
    ];
    const result = buildProtocolSpecs({
      wave15: [], wave16: enrolmentEnvelopesWave16.filter(row => row.cohortId === x.cohortId),
      cohortProtocols: [shared], priorTherapyExclusions: exclusions,
    });
    expect(result.exclusionPlacement.map(p => p.standalone)).toEqual([true, false, true]);
    expect(result.specs.find(s => s.origin === "cohort-protocol")?.therapyRules).toBeUndefined();
    expect(priorTherapyExclusionsFromSpecs(result.specs)).toStrictEqual(plain(exclusions));
  });

  it("also preserves the raw Wave 24 capture before the NOA-08 supplement", () => {
    const original = envelopesWave24CnsSarcomaRare.find(row => row.cohortId === "gbm-noa")!;
    const supplemented = enrolmentEnvelopesWave16.find(row => row.cohortId === original.cohortId)!;
    expect(original).not.toEqual(supplemented);
    expect(toWaveEnvelope(waveEnvelopeToSpec(original, "wave16-envelope"))).toStrictEqual(plain(original));
  });

  it("round-trips the 721 rows outside poolEnvelopes plus all 7 pool rows", () => {
    const pool = new Set(poolEnvelopes.map(r => r.cohortId));
    const wave = build.specs.filter(s => s.origin === "wave15-envelope" || s.origin === "wave16-envelope").map(toWaveEnvelope);
    const protocols = build.specs.filter(s => s.origin === "cohort-protocol").map(toCohortProtocol);
    const other = wave.filter(r => !pool.has(r.cohortId));
    expect(other).toStrictEqual(plain([
      ...enrolmentEnvelopesWave15, ...enrolmentEnvelopesWave16.filter(r => !pool.has(r.cohortId)),
    ]));
    expect(protocols).toStrictEqual(plain(cohortProtocols));
    expect(wave.filter(r => pool.has(r.cohortId))).toStrictEqual(plain(poolEnvelopes));
    expect(other.length + protocols.length).toBeGreaterThanOrEqual(721);
    expect(pool.size).toBeGreaterThanOrEqual(7);
    if (process.env.PROTOCOL_SPEC_PARITY) {
      console.log(JSON.stringify({
        ...build.counts, nonPoolWave: other.length, nonPoolTotal: other.length + protocols.length, pool: pool.size,
        cohorts: new Set(build.specs.flatMap(s => s.cohortIds ?? [])).size,
        envelopeQuotes: build.specs.flatMap(s => s.sources).length,
        ruleQuotes: build.specs.flatMap(s => s.therapyRules?.flatMap(r => r.sources ?? []) ?? []).length,
        studies: protocolSpecsPilot.length, clauses: Object.values(PILOT_LEGACY_PARITY).flat().length, wave15Superseded: build.counts.wave15Superseded,
        pilotQuotes: protocolSpecsPilot.flatMap(s => s.sources).length,
      }));
    }
  });

  it("marks Wave 16 precedence on every cohort captured in both waves, as the tumour board resolves it", () => {
    const wave16 = new Map(enrolmentEnvelopesWave16.map(r => [r.cohortId, r]));
    const dual = enrolmentEnvelopesWave15.filter(r => wave16.has(r.cohortId)).map(r => r.cohortId);
    expect(dual.length).toBeGreaterThanOrEqual(15);
    expect(build.counts.wave15Superseded).toBe(dual.length);
    const by = new Map(build.specs.map(s => [s.specId, s]));
    for (const s of build.specs) {
      if (s.origin !== "wave15-envelope") {
        expect(s.supersededBySpecId, s.specId).toBeUndefined();
        continue;
      }
      const id = s.cohortIds![0];
      expect(s.supersededBySpecId, s.specId).toBe(wave16.has(id) ? `wave16:${id}` : undefined);
      if (s.supersededBySpecId) expect(by.get(s.supersededBySpecId)?.cohortIds).toEqual([id]);
    }
    // The board reads the Wave 16 capture for those cohorts (tumor-board.ts WAVE15_ENVELOPES): its quotations lead.
    const eg = envelopeGraph(argumentGraph());
    let checked = 0;
    for (const id of dual) {
      const own = argumentGraph().cohorts.get(id);
      if (!own || own.envelope) continue;
      const read = eg.cohorts.get(id)!.envelope!;
      expect(read.sources.slice(0, wave16.get(id)!.sources.length).map(q => q.url), id).toEqual(wave16.get(id)!.sources.map(q => q.url));
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("gives every graph cohort that carries an envelope a spec, and rebuilds each inline envelope exactly", () => {
    const g = argumentGraph();
    const withCohorts = buildProtocolSpecs({
      wave15: enrolmentEnvelopesWave15, wave16: enrolmentEnvelopesWave16, cohortProtocols, priorTherapyExclusions: PRIOR_THERAPY_EXCLUSIONS,
      cohorts: g.cohorts.values(),
    });
    const fromRows = new Set(cohortProtocols.flatMap(r => r.cohorts));
    const inline = [...g.cohorts.values()].filter(c => c.envelope && !fromRows.has(c.id));
    expect(inline.length).toBeGreaterThan(0);
    expect(withCohorts.counts.cohortEnvelopes).toBe(inline.length);
    expect(withCohorts.specs).toHaveLength(build.specs.length + inline.length);
    const covered = new Set(withCohorts.specs.flatMap(s => s.cohortIds ?? []));
    for (const c of g.cohorts.values()) if (c.envelope) expect(covered.has(c.id), c.id).toBe(true);
    const by = new Map(withCohorts.specs.map(s => [s.specId, s]));
    for (const c of inline) {
      const spec = by.get(`cohort-envelope:${c.id}`)!;
      expect(spec, c.id).toBeDefined();
      expect(toCohortEnvelope(spec), c.id).toEqual(plain({ id: c.id, ...(c.trial && { trial: c.trial }), envelope: c.envelope }));
    }
    // A cohort-protocol cohort is not counted twice. The ovarian-recurrent and penile-cancer slices declare theirs inline.
    for (const id of fromRows) expect(by.has(`cohort-envelope:${id}`), id).toBe(false);
    for (const id of ["ovrec-oceans", "ovrec-ariel3", "ovrec-oreo-brca", "ovrec-oreo-nonbrca", "ovrec-ariel4", "pscc-hercules"]) {
      expect(by.get(`cohort-envelope:${id}`)?.trialId, id).toBe(g.cohorts.get(id)!.trial);
    }
  });

  it("changes no input row", () => {
    const before = JSON.stringify(enrolmentEnvelopesWave16);
    enrolmentEnvelopesWave16.map(r => waveEnvelopeToSpec(r, "wave16-envelope"));
    expect(JSON.stringify(enrolmentEnvelopesWave16)).toBe(before);
  });

  it("maps every field a quotation supports to a place in the spec", () => {
    const unmapped = new Set<string>();
    for (const s of build.specs) {
      for (const src of s.sources) for (const f of src.supports ?? []) if (specPathOfLegacyField(f) === undefined) unmapped.add(f);
      // A prior-therapy quotation supports the history atom it bars, which the rule carries as `historyAtom`.
      for (const r of s.therapyRules ?? []) {
        for (const src of r.sources ?? []) for (const f of src.supports ?? []) if (f !== r.historyAtom?.atom) unmapped.add(f);
      }
    }
    expect([...unmapped]).toEqual([]);
    expect(specPathOfLegacyField("renalMinCrClExclusive")).toBe("renal.exclusive");
    expect(specPathOfLegacyField("enrolled.cnsPercent")).toBe("enrolled.cnsPercent");
    expect(specPathOfLegacyField("qtcFMaxMs.female")).toBe("cardiac.qtcFMaxMs.female");
    expect(specPathOfLegacyField("notes.cns")).toBe("notes.cns");
  });

  it("grounds the same figures the envelope guard grounds, and never fewer", () => {
    const legacyFields = (f: string) => /^(ecogMax|ageMin|ageMax|renalMinCrCl|renalMinCrClFemale|lvefMin|enrolled\..+)$/.test(f);
    const by = new Map(build.specs.map(s => [s.specId, s]));
    for (const [prefix, rows] of [["wave15", enrolmentEnvelopesWave15], ["wave16", enrolmentEnvelopesWave16]] as const) {
      for (const r of rows) {
        const spec = by.get(`${prefix}:${r.cohortId}`)!;
        const now = protocolSpecNumberGrounding(spec).filter(n => legacyFields(n.field)).map(n => `${n.field}=${n.value}`).sort();
        const was = envelopeNumberGrounding(r).map(n => `${n.field}=${n.value}`).sort();
        // Number words ground a few figures the digit reader could not; none the digit reader grounded is lost.
        expect(now.filter(x => !was.includes(x)), r.cohortId).toEqual([]);
      }
    }
  });
});

describe("the ten-study pilot that replaced scripts/eval-agent-ablation/protocols.ts", () => {
  const keys = [...legacyMethods.keys()];

  it("encodes all ten legacy studies, each under the key the judgment snapshot reads it by, with the deleted text", () => {
    expect(createHash("sha256").update(JSON.stringify([...legacyMethods])).digest("hex")).toBe(LEGACY_METHODS_SHA256);
    expect(keys).toEqual(LEGACY_METHOD_KEYS);
    expect(protocolSpecsPilot).toHaveLength(10);
    expect(Object.keys(PILOT_LEGACY_PARITY).sort()).toEqual([...keys].sort());
    for (const s of protocolSpecsPilot) expect(AuthoredProtocolSpecSchema.safeParse(s).success, s.specId).toBe(true);
  });

  it("accounts for every sentence of every legacy paragraph, in order", () => {
    let sentences = 0;
    for (const key of keys) {
      const parity = PILOT_LEGACY_PARITY[key];
      expect(parity.map(p => p.clause), key).toEqual(splitLegacyClauses(legacyMethods.get(key)!));
      expect(parity.map(p => p.clause).join(" "), key).toBe(legacyMethods.get(key));
      sentences += parity.length;
    }
    expect(sentences).toBe(keys.reduce((n, k) => n + splitLegacyClauses(legacyMethods.get(k)!).length, 0));
  });

  it("points each sentence at spec paths that hold a value", () => {
    const specFor = (key: string) => protocolSpecsPilot.find(s => (s.pmid ?? s.nctId) === key)!;
    for (const key of keys) {
      for (const { clause, coveredBy } of PILOT_LEGACY_PARITY[key]) {
        expect(coveredBy.length, `${key}: ${clause}`).toBeGreaterThan(0);
        for (const path of coveredBy) expect(specPathValue(specFor(key), path), `${key}: ${path}`).toBeDefined();
      }
    }
  });

  it("separates unresolved entry bounds from verified analysis objectives and amendments", () => {
    const flagged = protocolSpecsPilot.flatMap(s => Object.keys(s.unverified ?? {}).map(k => `${s.pmid ?? s.nctId}:${k}`));
    expect(flagged.sort()).toEqual(["28564564:entryBeyondAbstract", "NCT05633654:ageMin"]);
    const ea = protocolSpecsPilot.find(s => s.pmid === "34092112")!;
    expect(ea.diseaseGates?.residualDiseaseRule).toMatchObject({ minCellularityPercent: 20, cellularityExclusive: true });
    expect(ea.biomarkerGates?.[2].requirement).toBe("testing-required");
    expect(ea.sources.filter(q => q.supports?.includes("notes.analysis")).map(q => q.text.split(":")[0]))
      .toEqual(["PRIMARY OBJECTIVES", "EXPLORATORY OBJECTIVES"]);
    for (const spec of protocolSpecsPilot) {
      spec.amendments?.forEach((amendment, index) => {
        expect(spec.sources.some(q => q.supports?.includes(`amendments[${index}]`))).toBe(true);
        for (const path of amendment.affects ?? []) expect(specPathValue(spec, path)).toBeDefined();
      });
    }
  });

  it("grounds every figure in a quotation and points every quotation at a path that exists", () => {
    for (const s of protocolSpecsPilot) {
      expect(protocolSpecNumberGrounding(s), s.specId).toEqual([]);
      for (const src of [...s.sources, ...(s.therapyRules ?? []).flatMap(r => r.sources ?? [])]) {
        expect(src.supports?.length, `${s.specId}: ${src.label}`).toBeGreaterThan(0);
        for (const path of src.supports ?? []) expect(specPathValue(s, path), `${s.specId}: ${path}`).toBeDefined();
        expect(src.checkedOn).toBe("2026-12-20");
      }
    }
  });

  it("covers every typed structure the blueprint asked for", () => {
    const has = (f: (s: (typeof protocolSpecsPilot)[number]) => unknown) => protocolSpecsPilot.filter(s => f(s)).length;
    expect(has(s => s.biomarkerGates)).toBeGreaterThanOrEqual(6);
    expect(has(s => s.therapyRules)).toBeGreaterThanOrEqual(7);
    expect(has(s => s.diseaseGates?.residualDiseaseRule)).toBeGreaterThanOrEqual(6);
    expect(has(s => s.consensusStatements)).toBe(1);
    expect(has(s => s.amendments)).toBe(1);
    expect(new Set(protocolSpecsPilot.map(s => s.authorityKind))).toEqual(
      new Set(["consensus-vote", "observational-cohort", "single-arm-protocol", "guideline", "randomized-protocol"]),
    );
  });

  it("carries calendar duration beside cycles and fractions, the pair brief-reconstruction asks for", () => {
    const durations = protocolSpecsPilot.flatMap(s => (s.arms ?? []).flatMap(a => (a.schedules ?? []).map(sc => ({ s: s.pmid ?? s.nctId, arm: a.key, ...sc }))));
    const find = (s: string, arm: string) => durations.filter(d => d.s === s && d.arm === arm);
    expect(find("NCT04434040", "sg-atezolizumab")[0]).toMatchObject({ cycles: 6, calendarDuration: { value: 18, unit: "weeks" } });
    expect(find("40466065", "omit-rni")[0]).toMatchObject({ fractions: 25, calendarDuration: { value: 5, unit: "weeks" } });
    expect(find("34081848", "olaparib")[0]).toMatchObject({ calendarDuration: { value: 52, unit: "weeks" } });
    expect(find("34092112", "platinum")[0].calendarDuration).toBeUndefined();
  });

  it("separates trial eligibility, guideline and vote for the studies the judgment cases pair", () => {
    const kind = (k: string) => protocolSpecsPilot.find(s => (s.pmid ?? s.nctId) === k)!;
    expect(kind("30182349")).toMatchObject({ authorityKind: "consensus-vote", gateStrength: "consensus-recommendation" });
    expect(kind("30182349").consensusStatements?.map(c => c.level)).toEqual(["consensus", "majority", "consensus", "consensus", "no-consensus", "majority", "no-consensus"]);
    expect(kind("27528719")).toMatchObject({ authorityKind: "guideline", diseaseGates: { marginRule: { minWidthMm: 2 } } });
    expect(kind("33423119")).toMatchObject({ authorityKind: "observational-cohort", gateStrength: "conclusion-condition" });
    expect(kind("NCT04434040").biomarkerGates?.[2]).toMatchObject({ specimen: "blood-ctdna", collectionTiming: "post-all-local-therapy", requiredConfirmed: true });
    expect(kind("NCT04434040").pulmonary).toMatchObject({ priorIldPneumonitis: "excluded", radiationFibrosisAllowed: true });
    expect(kind("34081848").biomarkerGates?.[2].positivityRule).toMatchObject({ comparator: ">=", thresholdPercent: 1, classifiesAs: "positive" });
    expect(kind("NCT05633654").biomarkerGates?.[0].positivityRule).toMatchObject({ comparator: "<=", thresholdPercent: 10, classifiesAs: "negative" });
  });

  it("times OlympiA's and ASPRIA's local-therapy windows as completions before entry", () => {
    const rules = (k: string) => protocolSpecsPilot.find(s => (s.pmid ?? s.nctId) === k)!.therapyRules!;
    expect(rules("34081848")[0].timeWindow).toEqual({ min: 2, max: 12, unit: "weeks", measures: "completion", direction: "before", relativeTo: "trial entry" });
    expect(rules("NCT04434040")[4].timeWindow).toEqual({ max: 4, unit: "months", measures: "completion", direction: "before", relativeTo: "registration" });
  });

  it("records OlympiA's adjuvant entry path beside the neoadjuvant one, each with its own quotation", () => {
    const olympia = protocolSpecsPilot.find(s => s.pmid === "34081848")!;
    const criteria = olympia.diseaseGates!.otherCriteria!;
    expect(criteria.map(c => c.requirement)).toEqual(["required", "required", "required"]);
    expect(criteria[1].criterion).toMatch(/^Triple-negative disease treated with adjuvant chemotherapy: axillary node-positive .* at least 2 cm/);
    expect(criteria[2].criterion).toMatch(/^Hormone-receptor-positive, HER2-negative disease treated with adjuvant chemotherapy: at least four/);
    const quoting = (path: string) => olympia.sources.filter(q => q.supports?.includes(path)).map(q => q.text);
    expect(quoting("diseaseGates.otherCriteria[1]")).toEqual([expect.stringContaining("axillary node–positive disease or an invasive primary tumor measuring at least 2 cm")]);
    expect(quoting("diseaseGates.otherCriteria[2]")).toEqual([expect.stringContaining("at least four pathologically confirmed positive lymph nodes")]);
  });

  it("keeps no reference marker glued into a quotation", () => {
    for (const s of protocolSpecsPilot) for (const q of s.sources) expect(q.text, `${s.specId}: ${q.label}`).not.toMatch(/[a-z]{4,}\d{2,}\b/);
  });

  it("agrees with the envelope rows already held for the same cohort", () => {
    const rows = new Map(enrolmentEnvelopesWave16.map(r => [r.cohortId, r]));
    const cohortRows = new Map(cohortProtocols.flatMap(r => r.cohorts.map(c => [c, r] as const)));
    for (const s of protocolSpecsPilot) {
      for (const id of s.cohortIds ?? []) {
        const row = rows.get(id);
        expect(row !== undefined || cohortRows.has(id), `${s.specId} names a cohort with no envelope: ${id}`).toBe(true);
        if (row && s.nctId) expect(row.nctId, `${s.specId}: ${id}`).toBe(s.nctId);
        const e = row ?? cohortRows.get(id)!.envelope;
        if (e.ecogMax !== undefined && s.fitness?.ecogMax !== undefined) expect(s.fitness.ecogMax, `${s.specId}: ECOG`).toBe(e.ecogMax);
        if (e.renalMinCrCl !== undefined && s.renal?.minCrCl !== undefined) expect([s.renal.minCrCl, s.renal.exclusive], `${s.specId}: renal`).toEqual([e.renalMinCrCl, e.renalMinCrClExclusive]);
      }
    }
  });
});

describe("helpers", () => {
  it("reads figures as the envelope guard does, and number words and mixed fractions besides", () => {
    expect(quoteFigures("CrCl > 60 mL/min, 1,000 mg, 12·5")).toEqual([60, 1000, 12.5]);
    expect(quoteFigures("for 1-1/2 weeks, then four cycles")).toEqual([1.5, 4]);
    expect(quoteFigures("at least 2mm of invasive disease")).toEqual([2]);
  });

  it("reads a path into a spec, with array indexes", () => {
    expect(specPathValue({ a: [{ b: 3 }] }, "a[0].b")).toBe(3);
    expect(specPathValue({ a: [] }, "a[0].b")).toBeUndefined();
    expect(specPathValue(undefined, "a")).toBeUndefined();
  });

  it("refuses to serve two specs under one key or a spec with no key", () => {
    const a = ProtocolSpecSchema.parse({ ...base, pmid: "1", summary: "x" });
    expect(() => methodsFromSpecs([a, { ...a, specId: "t:2" }])).toThrow(/share the key/);
    expect(() => methodsFromSpecs([ProtocolSpecSchema.parse({ ...base, summary: "x" })])).toThrow(/neither a PubMed id/);
  });
});
