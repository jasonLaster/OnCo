import { describe, expect, it } from "vitest";
import { askHarness } from "./ask-harness";

/**
 * Ask OnCo end to end with the reasoning index attached: a trial the answer is about carries its headline result at the
 * latest data cut, and the answer itself is the one Ask gives without the index, word for word.
 */

const h = askHarness();
const both = (q: string) => Promise.all([h.ask(q), h.ask(q, undefined, { reasoning: true })]);

describe("the latest data cut beside a trial's answer", () => {
  it("KATHERINE, named in capitals: the card shows the 2025 cut and says the trial summary still quotes 0.50", async () => {
    const [plain, r] = await both("What did the KATHERINE trial show?");
    const o = r.reasoning?.outcomes?.find((x) => x.trialId === "katherine");
    expect(o?.cuts.map((c) => c.figure)).toEqual(["HR 0.54 (95% CI 0.44 to 0.66)", "HR 0.66 (95% CI 0.51 to 0.87)"]);
    expect(o?.updatedNote).toContain("still quotes 0.5 (2019 report)");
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

  it("ADAURA: overall survival 0.52 at the 2026 cut, with the summary's 0.49 named as replaced", async () => {
    const [, r] = await both("What were the results of ADAURA?");
    const o = r.reasoning!.outcomes!.find((x) => x.trialId === "adaura")!;
    expect(o.cuts.find((c) => c.endpoint === "Overall survival")).toMatchObject({ figure: "HR 0.52 (95% CI 0.39 to 0.71)", year: 2026, pmid: "42732874" });
    expect(o.updatedNote).toContain("0.49 (2023 report)");
  });

  it("adds nothing to a question Ask reads as a definition", async () => {
    for (const q of ["What is OlympiA?", "Tell me about CHAARTED", "What does 'triple-negative' mean in breast cancer?"]) {
      const [, r] = await both(q);
      expect("reasoning" in r, q).toBe(false);
    }
  });
});
