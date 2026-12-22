import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import {
  EnrolmentEnvelopeSchema, enrolmentEnvelopesWave15, type EnrolmentEnvelope,
} from "@/data/reasoning/enrolment-envelopes-wave15";

const expected = [
  "flaura-itt", "flaura2-itt", "mariposa-comparison", "alex-itt", "crown-itt", "keynote-024-itt",
  "keynote-189-itt", "keynote-407-itt", "checkmate-9la-itt",
  "sclc-impower", "sclc-caspian-all", "sclc-adriatic-all", "sclc-imforte-induction", "sclc-dellphi304",
  "checkmate-067-itt", "relativity-047-itt", "dreamseq-itt", "secombit-itt",
];

const limits = ["ecogMax", "ageMin", "ageMax", "renalMinCrCl", "renalMinCrClFemale", "lvefMin"] as const;

/** Every number the row states, by the field name its quotations declare. */
const numbers = (row: EnrolmentEnvelope): [string, number][] => [
  ...limits.flatMap(f => (row[f] === undefined ? [] : [[f, row[f]] as [string, number]])),
  ...Object.entries(row.enrolled).map(([k, v]) => [`enrolled.${k}`, v] as [string, number]),
];
const quotesFor = (row: EnrolmentEnvelope, field: string) => row.sources.filter(s => s.supports.includes(field));
const inText = (text: string) => (text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
const total = (xs: number[] = []) => xs.reduce((a, b) => a + b, 0);

/** The fields of a row whose value its quotations do not carry. Empty when the row is sound. */
function unsupported(row: EnrolmentEnvelope): string[] {
  const bad = numbers(row).filter(([field, value]) => {
    const quotes = quotesFor(row, field);
    const seen = quotes.flatMap(s => inText(s.text));
    const derivation = quotes.find(s => s.derivation)?.derivation;
    if (!derivation) return !seen.includes(value);
    const { numerator, subtract, denominator } = derivation;
    const share = Math.round((1000 * (total(numerator) - total(subtract))) / total(denominator)) / 10;
    return share !== value || ![...numerator, ...(subtract ?? []), ...denominator].every(n => seen.includes(n));
  }).map(([field]) => field);
  if (!quotesFor(row, "cns").length) bad.push("cns");
  return bad;
}

describe("Wave 15F enrolment envelopes", () => {
  const rows = enrolmentEnvelopesWave15;

  it("covers each of the eighteen cohorts once, in the stated shape", () => {
    // Materialization returns registry order. Compare sorted arrays so a
    // duplicate or missing cohort still fails independently of row order.
    expect(rows.map(r => r.cohortId).sort()).toEqual([...expected].sort());
    for (const row of rows) expect(EnrolmentEnvelopeSchema.parse(row)).toEqual(row);
    expect(new Set(rows.map(r => r.nctId)).size).toBe(rows.length);
  });

  it("names cohorts the argument graph holds", () => {
    const g = argumentGraph();
    expect(rows.filter(r => !g.cohorts.has(r.cohortId)).map(r => r.cohortId)).toEqual([]);
  });

  it("carries every number and every brain-metastasis policy in a quotation", () => {
    expect(rows.flatMap(r => unsupported(r).map(f => `${r.cohortId}: ${f}`))).toEqual([]);
  });

  it("catches a changed number, a changed share and a lost quotation", () => {
    const alex = rows.find(r => r.cohortId === "alex-itt")!;
    expect(unsupported({ ...alex, ecogMax: 1 })).toEqual(["ecogMax"]);
    expect(unsupported({ ...alex, enrolled: { cnsPercent: 41 } })).toEqual(["enrolled.cnsPercent"]);
    expect(unsupported({ ...alex, sources: alex.sources.filter(s => !s.supports.includes("cns")) })).toEqual(["cns"]);
  });

  it("supports only fields the row holds, and names a gap where no performance limit was found", () => {
    for (const row of rows) {
      const held = new Set([...numbers(row).map(([f]) => f), "cns"]);
      expect(row.sources.flatMap(s => s.supports).filter(f => !held.has(f)), row.cohortId).toEqual([]);
      expect(Boolean(row.ecogMax === undefined), row.cohortId).toBe(Boolean(row.unverified?.ecogMax));
      if (row.renalSerumCreatinineAlternative) {
        expect(quotesFor(row, "renalMinCrCl").some(s => /creatinine/i.test(s.text)), row.cohortId).toBe(true);
      }
    }
  });

  it("says which list each registry eligibility line stands in", () => {
    for (const row of rows) {
      for (const s of row.sources) {
        expect(Boolean(s.section), `${row.cohortId}: ${s.text}`).toBe(s.label.endsWith("eligibility criteria"));
      }
    }
    const imforte = rows.find(r => r.cohortId === "sclc-imforte-induction")!;
    expect(quotesFor(imforte, "cns").map(s => s.section)).toEqual(["exclusion"]);
  });

  it("links each quotation to an HTTPS registry, PubMed or PMC page, checked on the stated day", () => {
    for (const row of rows) {
      for (const s of row.sources) {
        const url = new URL(s.url);
        expect(url.protocol, s.url).toBe("https:");
        expect(["clinicaltrials.gov", "pubmed.ncbi.nlm.nih.gov", "pmc.ncbi.nlm.nih.gov"]).toContain(url.hostname);
        if (url.hostname === "clinicaltrials.gov") expect(url.pathname).toBe(`/study/${row.nctId}`);
        expect(s.checkedOn).toBe("2026-12-12");
      }
    }
  });
});
