import { describe, expect, it } from "vitest";
import { agents } from "@/data/interactions";
import { checkPairs } from "@/lib/interactions";
import { deriveInteractionClasses, evaluateInteractionGates as evaluate } from "./interaction-gates";

const inhibitor = { cyp3a4Comedication: ["strong-inhibitor"] } as const;
const inducer = { cyp3a4Comedication: ["strong-inducer"] } as const;
const qt = { baselineQtc: ["qtc-over-480"] } as const;
const twoD6 = { cyp2d6Comedication: ["strong-inhibitor"] } as const;

describe("interaction gates derived from the corpus", () => {
  it("derives membership from properties alone, even for a new agent", () => {
    const a = { ...agents[0], id: "fixture", management: undefined };
    const c = deriveInteractionClasses([
      { ...a, props: { qt: "possible", cyp3a4Substrate: "moderate", cyp2d6Substrate: true } },
      { ...a, id: "perpetrator", props: { cyp3a4Inhibitor: "strong", cyp2d6Inhibitor: "strong" } },
    ]);
    for (const ids of Object.values(c)) expect([...ids]).toEqual(["fixture"]);
  });

  it("matches every agent in both directions, including external medicines, and retains its source", () => {
    const c = deriveInteractionClasses();
    for (const { id, source, props, management } of agents) {
      expect(c.cyp3a4Substrates.has(id), id).toBe(!!props.cyp3a4Substrate);
      for (const [patient, expected, gate] of [
        [qt, props.qt, "qt-prolongation"],
        [twoD6, props.cyp2d6Substrate, "drug-interaction-cyp2d6"],
        [inhibitor, props.cyp3a4Substrate || management?.cyp3a4Inhibitor, "drug-interaction-cyp3a4"],
        [inducer, props.cyp3a4Substrate || management?.cyp3a4Inducer, "drug-interaction-cyp3a4"],
      ] as const) {
        const hits = evaluate([id], patient);
        expect(hits, id).toHaveLength(expected ? 1 : 0);
        if (expected) expect(hits[0]).toMatchObject({ drug: id, source, gate, detail: expect.stringMatching(/\S/) });
      }
    }
  });

  it("does not infer exposure from missing or ambiguous facts, drug fragments or a perpetrator", () => {
    expect(evaluate(["tamoxifen", "ribociclib"], {})).toEqual([]);
    expect(evaluate(["tamoxifen"], { baselineQtc: ["qtc-480-or-below"], cyp2d6Comedication: ["none"], cyp3a4Comedication: ["none", "strong-inhibitor"] })).toEqual([]);
    expect(evaluate(["paroxetine", "not-tamoxifen"], twoD6)).toEqual([]);
    expect(evaluate(["quizartinib"], { baselineQtc: [], cyp3a4Comedication: ["strong-inducer", "strong-inhibitor"] })).toEqual([]);
  });

  it("returns distinct, stable per-drug findings for a combination", () => {
    const patient = { ...qt, ...inhibitor, ...twoD6 };
    const hits = evaluate(["tamoxifen", "quizartinib", "tamoxifen"], patient);
    expect(hits).toEqual(evaluate(["quizartinib", "tamoxifen"], patient));
    expect(hits).toHaveLength(5);
    expect(hits.find(h => h.dimension === "cyp2d6Comedication")?.detail).toMatch(/endoxifen/);
    expect(evaluate(["lorlatinib"], inducer)[0].severity).toBe("contraindicated");
  });

  it("distinguishes AML dose reduction from the CLL/SLL ramp-up hold", () => {
    const [aml] = evaluate(["venetoclax"], { cancer: "aml", ...inhibitor });
    expect(aml.severity).toBe("warning");
    expect(aml.detail).toMatch(/reduce/i);
    expect(aml.detail).not.toMatch(/CLL/);
    for (const cancer of ["cll", "sll"]) {
      expect(evaluate(["venetoclax"], { cancer, ...inhibitor, venetoclaxPhase: "ramp-up" })[0].severity).toBe("hold");
      expect(evaluate(["venetoclax"], { cancer, ...inhibitor, venetoclaxPhase: "steady-state" })[0].severity).toBe("warning");
    }
    expect(evaluate(["venetoclax"], { cancer: "aml", ...inducer })[0].detail).toMatch(/inducers/);
  });

  it("respects inducer-only labels in both the bridge and the pair checker", () => {
    for (const drug of ["vandetanib", "fruquintinib"]) {
      expect(evaluate([drug], inhibitor)).toEqual([]);
      expect(evaluate([drug], inducer)[0].detail).toMatch(/avoid/i);
      expect(checkPairs([drug, "rifampicin"]).some(f => f.rule === "label-pair")).toBe(true);
      expect(checkPairs([drug, "ketoconazole"]).some(f => f.rule === "cyp3a4-inhibitor")).toBe(false);
    }
  });
});
