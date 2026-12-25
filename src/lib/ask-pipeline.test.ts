import { describe, expect, it, vi } from "vitest";
import type { AskEntityRecord } from "./ask-compose";
import { askHarness } from "./ask-harness";
import { answerQuestion } from "./ask-pipeline";
import { updatedCutNote } from "./ask-reasoning";

/**
 * Ask OnCo end to end with the reasoning index attached: a trial the answer is about carries its headline result at the
 * latest data cut, and the answer itself is the one Ask gives without the index, word for word.
 */

const h = askHarness();
const both = (q: string) => Promise.all([h.ask(q), h.ask(q, undefined, { reasoning: true })]);

describe("the latest data cut beside a trial's answer", () => {
  it("KATHERINE, named in capitals: the card shows the 2025 head cut and confirms the trial summary is aligned", async () => {
    const [plain, r] = await both("What did the KATHERINE trial show?");
    const o = r.reasoning?.outcomes?.find((x) => x.trialId === "katherine");
    expect(o?.cuts.map((c) => c.figure)).toEqual(["HR 0.54 (95% CI 0.44 to 0.66)", "HR 0.66 (95% CI 0.51 to 0.87)"]);
    expect(o?.cuts[0]?.replaces?.some((x) => x.includes("0.5"))).toBe(true);
    expect(o?.updatedNote).toBeUndefined();
    expect(r.sentences).toEqual(plain.sentences);
    expect(r.sources).toEqual(plain.sources);
    expect(r.confidence).toBe(plain.confidence);
  });

  it("katherine in lower case, which the claims do not reach, still gets its head cut, and only that", async () => {
    const [plain, r] = await both("What did katherine show?");
    expect(r.reasoning?.basis).toBe("latest-cut");
    expect(r.reasoning?.claims).toEqual([]);
    expect(r.reasoning?.outcomes?.map((o) => o.trialId)).toEqual(["katherine"]);
    expect(r.sentences).toEqual(plain.sentences);
  });

  it("ADAURA: overall survival 0.52 at the 2026 head cut, aligned in prose and naming 0.49 as replaced", async () => {
    const [, r] = await both("What were the results of ADAURA?");
    const o = r.reasoning!.outcomes!.find((x) => x.trialId === "adaura")!;
    const os = o.cuts.find((c) => c.endpoint === "Overall survival")!;
    expect(os).toMatchObject({ figure: "HR 0.52 (95% CI 0.39 to 0.71)", year: 2026, pmid: "42732874" });
    expect(os.replaces?.some((x) => x.includes("0.49"))).toBe(true);
    expect(o.updatedNote).toBeUndefined();
    // Synthetic stale-summary check: updatedCutNote still flags a summary quoting the replaced cut.
    const note = updatedCutNote({ ...o, stale: [{ figure: 0.49, year: 2023, head: o.cuts.indexOf(os) }] }, "ADAURA");
    expect(note).toContain("0.49 (2023 report)");
  });

  it("adds nothing to a question Ask reads as a definition", async () => {
    for (const q of ["What is OlympiA?", "Tell me about CHAARTED", "What does 'triple-negative' mean in breast cancer?"]) {
      const [, r] = await both(q);
      expect("reasoning" in r, q).toBe(false);
    }
  });
});

describe("a record that fails to load", () => {
  it("rejects rather than answering without it, and answers once the record loads", async () => {
    const record: AskEntityRecord = {
      entity: { id: "alpha-fixture", kind: "term", name: "Alpha fixture", tldr: "A synthetic loader fixture.", summary: "A synthetic loader fixture." },
      route: "/terms/alpha-fixture/", neighbours: {},
    };
    const index = { version: 1 as const, entries: [{ id: record.entity.id, kind: record.entity.kind, name: record.entity.name, aliases: [record.entity.name], route: record.route }], pairs: [] };
    const load = vi.fn<(id: string) => Promise<AskEntityRecord | null>>().mockRejectedValueOnce(new Error("HTTP 503")).mockResolvedValue(record);
    const deps = { index, lexical: () => [record.entity.id], concept: () => [], load };
    await expect(answerQuestion("What is Alpha fixture?", deps)).rejects.toThrow("HTTP 503");
    const result = await answerQuestion("What is Alpha fixture?", deps);
    expect(result.sentences.length).toBeGreaterThan(0);
    expect(result.sources.map((s) => s.id)).toContain(record.entity.id);
  });
});

describe("a procedure or a biomarker asked about with no drug and no trial named", () => {
  it("attaches the card beside an answer that is otherwise unchanged", async () => {
    for (const [q, claim] of [
      ["Does contralateral prophylactic mastectomy reduce breast cancer mortality?", "mst-mortality"],
      ["Does positive ctDNA after treatment predict recurrence in residual TNBC?", "residual-ctdna-prognosis"],
    ] as const) {
      const [plain, r] = await both(q);
      expect(r.reasoning?.claims.map((c) => c.id), q).toContain(claim);
      expect(r.reasoning?.matched.topics?.length, q).toBeGreaterThan(0);
      expect(r.sentences, q).toEqual(plain.sentences);
      expect(r.sources, q).toEqual(plain.sources);
      expect(r.confidence, q).toBe(plain.confidence);
    }
  });

  it("adds nothing to a question about how the thing is done", async () => {
    for (const q of ["How is a surgical bra fitted after mastectomy?", "How is plasma separated for a ctDNA assay?", "How is a mammogram performed after lumpectomy?"]) {
      const [, r] = await both(q);
      expect("reasoning" in r, q).toBe(false);
    }
  });
});
