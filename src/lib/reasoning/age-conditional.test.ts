import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Wave16EnvelopeSchema, type Wave16Envelope } from "@/data/reasoning/enrolment-envelopes-schema";
import { bundleProblems } from "@/lib/pool-bundle";
import { AgeConditionalSchema, ageConditionalWords, type AgeConditional } from "./age-conditional";
import { CohortSchema, type ArgumentGraph, type Cohort } from "./argument";
import type { DecisionOption } from "./decision";
import {
  envelopeNumberGrounding, evaluateEnrolmentEnvelope, optionEnrolment, quoteNumbers, resolveCohortEnvelope,
  waveEnvelopeToReadEnvelope, type EnvelopeGraph,
} from "./enrolment-envelope";
import { protocolSpecNumberGrounding, toWaveEnvelope, waveEnvelopeToSpec } from "./protocol-spec";
import type { Situation } from "./situation";
import { boardCaveats } from "./tumor-board";

const RULE: AgeConditional = { max: 75, maxExclusive: true, condition: "with a comorbidity" };
const source = { label: "Criteria", url: "https://example.org/p", text: "75 years or older, or 18 to 74 with a comorbidity; 18 Years; 90", checkedOn: "2026-12-22" };
const cohort = (id: string, extra: Partial<Cohort> = {}): Cohort => ({ id, description: id, ...extra });
const graph = (cohorts: Cohort[]): EnvelopeGraph => ({
  cohorts: new Map(cohorts.map(c => [c.id, c])),
  claims: new Map([["claim", { evidence: [{ result: "r", direction: "supports" }] }]]),
  results: new Map([["r", { result: { cohort: cohorts[0].id } }]]),
});
const g = graph([cohort("t", { envelope: { ageMin: 18, ageMax: 90, ageConditional: RULE, sources: [source] } })]);
const age = (patient: Partial<Situation>, ageYears?: number) =>
  evaluateEnrolmentEnvelope(g, "t", patient, ageYears === undefined ? undefined : { ageYears }).findings.find(f => f.criterion === "age")!;

describe("conditional age rules", () => {
  it("is unknown inside the conditional range and keeps the hard limits", () => {
    expect(age({}, 40)).toMatchObject({ fit: "unknown", conditional: true });
    expect(age({}, 74.9)).toMatchObject({ fit: "unknown", conditional: true });
    expect(age({}, 75).fit).toBe("inside");
    expect(age({}, 75).conditional).toBeUndefined();
    expect(age({}, 17)).toMatchObject({ fit: "outside" });
    expect(age({}, 17).conditional).toBeUndefined();
    expect(age({}, 91).fit).toBe("outside");
    expect(age({ ageBand: ["under-70"] })).toMatchObject({ fit: "unknown", conditional: true });
    expect(age({}).conditional).toBeUndefined();
  });

  it("prints the condition with the bound", () => {
    expect(age({}, 40).bound).toBe("aged 18 to 90 (ages under 75: admitted only with a comorbidity)");
    expect(ageConditionalWords({ min: 65, max: 70, condition: "x" })).toBe("Ages 65 to 70: admitted only x");
    expect(ageConditionalWords({ min: 50, condition: "x" })).toBe("Ages 50 or older: admitted only x");
    expect(ageConditionalWords({ min: 49, minExclusive: true, condition: "x" })).toBe("Ages over 49: admitted only x");
    expect(ageConditionalWords({ max: 40, condition: "x" })).toBe("Ages 40 or younger: admitted only x");
    expect(AgeConditionalSchema.safeParse({ condition: "x" }).success).toBe(false);
    expect(AgeConditionalSchema.safeParse({ min: 60, max: 60, maxExclusive: true, condition: "x" }).success).toBe(false);
  });

  it("counts, and keeps the caveat, when the option's own appliesTo restricts age", () => {
    const option = { id: "o", appliesTo: { ageBand: ["under-70"] }, argumentsFor: [{ claim: "claim" }] } as unknown as DecisionOption;
    const patient = { ageBand: ["under-70"] } as unknown as Situation;
    const enrolment = optionEnrolment(g, option, patient);
    expect(enrolment.encoded).toContain("age");
    expect(enrolment.fit).toBe("unknown");
    const caveats = boardCaveats(g as unknown as ArgumentGraph, option, patient, undefined, enrolment, []);
    expect(caveats).toEqual([expect.objectContaining({ kind: "enrolment-uncertain", dimension: "ageBand" })]);
    expect(caveats[0].detail).toContain("admitted only with a comorbidity");
  });

  it("inherits the rule, and inherits no age bound where pooled parents disagree on it", () => {
    const plain = { ageMin: 18, ecogMax: 1, sources: [source] };
    const pooled = graph([
      cohort("pooled", { containedIn: ["a", "b"] }),
      cohort("a", { envelope: { ...plain, ageConditional: RULE } }),
      cohort("b", { envelope: plain }),
      cohort("child", { containedIn: "a" }),
    ]);
    const older = graph([cohort("a", { envelope: { ...plain, ageConditional: RULE } }), cohort("older", { containedIn: "a", envelope: { ageMin: 75, sources: [source] } })]);
    expect(evaluateEnrolmentEnvelope(older, "older", {}, { ageYears: 80 }).findings.find(f => f.criterion === "age")).toMatchObject({ fit: "inside", bound: "aged 75 or older" });
    expect(resolveCohortEnvelope(pooled, "child").envelope?.ageConditional).toEqual(RULE);
    const merged = resolveCohortEnvelope(pooled, "pooled").envelope!;
    expect(merged.ecogMax).toBe(1);
    expect(merged.ageMin).toBeUndefined();
  });

  it("survives the wave converters and is grounded", () => {
    const row: Wave16Envelope = Wave16EnvelopeSchema.parse({ cohortId: "t", nctId: "NCT00000000", ageMin: 18, ageConditional: RULE, cns: "excluded", enrolled: {},
      sources: [{ ...source, supports: ["ageMin", "ageConditional"] }] });
    expect(waveEnvelopeToReadEnvelope(row).ageConditional).toEqual(RULE);
    const spec = waveEnvelopeToSpec(row, "wave16-envelope");
    expect(spec.fitness?.ageConditional).toEqual(RULE);
    expect(toWaveEnvelope(spec)).toEqual(row);
    expect(protocolSpecNumberGrounding(spec)).toEqual([]);
    expect(protocolSpecNumberGrounding(waveEnvelopeToSpec({ ...row, ageConditional: { ...RULE, max: 61 } }, "wave16-envelope")))
      .toEqual([{ field: "ageConditional.max", value: 61 }]);
  });
});

/** The reviewed data waiting for publication: every rule valid, and every figure in it written in a quotation. */
describe("conditional-age correction files", () => {
  const read = (name: string) => JSON.parse(readFileSync(`src/data/corrections/conditional-age-2026-12-22.${name}.json`, "utf8"));
  const grounded = (rule: AgeConditional, quotes: string[]) => {
    const found = quotes.flatMap(quoteNumbers);
    for (const n of [...quoteNumbers(rule.condition), ...[rule.min, rule.max].filter(v => v !== undefined)]) expect(found, `${rule.condition}: ${n}`).toContain(n);
  };

  it("enrolment rows parse, hash and ground", () => {
    const { rows } = read("site-rows") as { rows: Record<string, string>[] };
    expect(rows).toHaveLength(10);
    for (const { sha256, baseSha256, ...row } of rows) {
      expect(sha256).toBe(createHash("sha256").update(JSON.stringify(row)).digest("hex"));
      expect(sha256).not.toBe(baseSha256);
      const { kind: _kind, sourceFile: _file, ...payload } = JSON.parse(row.payloadJson);
      const envelope = Wave16EnvelopeSchema.parse(payload);
      grounded(envelope.ageConditional!, envelope.sources.filter(s => s.supports?.includes("ageConditional")).map(s => s.text));
      expect(envelopeNumberGrounding(waveEnvelopeToReadEnvelope(envelope)).filter(n => n.field.startsWith("age"))).toEqual([]);
    }
  });

  it("reads unknown up to the edge of each condition, inside past it and outside the hard limits", () => {
    const envelopes = [
      ...(read("site-rows").rows as { payloadJson: string }[]).map(r => {
        const { kind: _kind, sourceFile: _file, ...payload } = JSON.parse(r.payloadJson);
        const e = Wave16EnvelopeSchema.parse(payload);
        return [e.cohortId, waveEnvelopeToReadEnvelope(e)] as const;
      }),
      ...read("bundle").graphSlices["breast-radiotherapy"].cohorts.map((c: Cohort) => [c.id, c.envelope!] as const),
    ];
    // cohort: [outside, unknown, unknown, inside, and outside above where there is an upper limit]
    const edges: Record<string, [number, number, number, number, number?]> = {
      "aml-viale-a": [17, 18, 74, 75], "aml-viale-c": [17, 18, 74, 75], "aml-agile": [17, 18, 74, 75],
      "cll-glow": [17, 18, 64, 65], "mm-maia": [17, 18, 64, 65], "mm-imroz": [17, 18, 64, 80, 81], "cll-sequoia-all": [17, 18, 64, 65],
      "p15-heme-resonate2-itt": [64, 65, 70, 71], "idhg-e22033-itt": [17, 18, 39, 40], "aml-paradigm": [17, 18, 59, 60],
      "brt-import": [17, 50, 90, 49], "brt-rtog": [17, 50, 90, 49],
    };
    expect(envelopes.map(([id]) => id).sort()).toEqual(Object.keys(edges).sort());
    for (const [id, envelope] of envelopes) {
      const eg = graph([cohort(id, { envelope })]);
      const fit = (ageYears: number) => evaluateEnrolmentEnvelope(eg, id, {}, { ageYears }).findings.find(f => f.criterion === "age")!.fit;
      const [low, from, to, inside, high] = edges[id];
      expect([fit(low), fit(from), fit(to), fit(inside), high === undefined ? "outside" : fit(high)], id).toEqual(["outside", "unknown", "unknown", "inside", "outside"]);
    }
  });

  it("the cohort bundle parses and grounds", () => {
    const bundle = read("bundle");
    expect(bundleProblems(bundle)).toEqual([]);
    const cohorts = bundle.graphSlices["breast-radiotherapy"].cohorts.map((c: unknown) => CohortSchema.parse(c));
    expect(cohorts.map((c: Cohort) => c.id).sort()).toEqual(["brt-import", "brt-rtog"]);
    for (const c of cohorts as Cohort[]) grounded(c.envelope!.ageConditional!, c.envelope!.sources.map(s => s.text));
  });
});
