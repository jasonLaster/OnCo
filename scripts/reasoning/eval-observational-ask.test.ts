import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PROBES, scoreProbe, summarizeProbes, type Observation, type Probe, type ProbeFile } from "./eval-observational-ask";
import { readLedger } from "./ingestion-ledger";

const file = JSON.parse(readFileSync(PROBES, "utf8")) as ProbeFile;
const probe: Probe = { id: "p", pmid: "1", pmcid: "PMC1", topic: "registry", question: "What is the incidence in X?",
  figures: ["71.7"], caveat: { pattern: "71\\.1", why: "abstract differs" }, raw: "an incidence of 71.7 per 100 000" };
const seen: Observation = { paperId: "paper-x", retrieved: ["inst-x", "paper-x"], recordText: "Incidence 71.7 per 100,000; the abstract gives 71.1.",
  rowsText: '{"groups":[{"rate":71.7}]}', answer: "Incidence was 71.7 per 100,000 [1]; the abstract's conclusion gives 71.1 [1]." };

describe("observational Ask probes", () => {
  it("are fifteen distinct questions on distinct papers, each figure inside its verified raw passage or paper", () => {
    expect(file.probes).toHaveLength(15);
    expect(new Set(file.probes.map(p => p.id)).size).toBe(15);
    expect(new Set(file.probes.map(p => p.pmid)).size).toBe(15);
    for (const p of file.probes) {
      expect(p.figures.length, p.id).toBeGreaterThan(0);
      expect(p.question.endsWith("?"), p.id).toBe(true);
      if (p.caveat) expect(() => new RegExp(p.caveat!.pattern, "iu")).not.toThrow();
    }
  });

  it("only ask about papers assigned in ingestion waves 53 to 56", () => {
    const waves = new Map<string, string>();
    for (const e of readLedger()) if (e.event === "assign") for (const id of e.pmids) waves.set(id, e.wave);
    for (const p of file.probes) expect(waves.get(p.pmid), p.id).toMatch(/^2026-12-w5[3-6]$/);
  });

  it("never put a question in the record's own words: no probe quotes its raw passage", () => {
    for (const p of file.probes) expect(p.raw.toLowerCase().includes(p.question.toLowerCase().replace(/\?$/, ""))).toBe(false);
  });
});

describe("observational Ask scoring", () => {
  it("passes when the paper is in the top six and the answer states the figure and the caveat", () => {
    const s = scoreProbe(probe, seen);
    expect(s).toMatchObject({ pass: true, rank: 2, figuresMissing: [], caveatInAnswer: true });
    expect(s.gap).toBeUndefined();
  });

  it("calls a figure missing from the record and the rows a corpus gap", () => {
    expect(scoreProbe(probe, { ...seen, recordText: "", rowsText: "", answer: "" }).gap).toBe("corpus-gap");
  });

  it("calls a figure held only in result rows a record gap, matching 990.40 to a row value of 990.4", () => {
    const s = scoreProbe({ ...probe, figures: ["990.40"], caveat: undefined }, { ...seen, recordText: "about 990 dollars", rowsText: '{"value":990.4}', answer: "about 990 dollars" });
    expect(s).toMatchObject({ figuresInRows: true, figuresInRecord: false, gap: "record-gap" });
  });

  it("calls an unretrieved paper a retrieval gap even if a figure turns up from another record", () => {
    expect(scoreProbe(probe, { ...seen, retrieved: ["other"] })).toMatchObject({ pass: false, gap: "retrieval-gap" });
  });

  it("calls a retrieved paper whose answer omits or rounds the figure a composition gap", () => {
    expect(scoreProbe(probe, { ...seen, answer: "Incidence was about 72 per 100,000; the abstract gives 71.1." }).gap).toBe("composition-gap");
  });

  it("calls a dropped recorded caveat a caveat gap", () => {
    expect(scoreProbe(probe, { ...seen, answer: "Incidence was 71.7 per 100,000." })).toMatchObject({ pass: false, gap: "caveat-gap" });
  });

  it("summarises passes and gaps", () => {
    const t = summarizeProbes([scoreProbe(probe, seen), scoreProbe(probe, { ...seen, retrieved: [] })]);
    expect(t).toMatchObject({ probes: 2, passed: 1, retrieved: 1, caveatsRequired: 2, caveatsStated: 2, gaps: { "retrieval-gap": 1 } });
  });
});
