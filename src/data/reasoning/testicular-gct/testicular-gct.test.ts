import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision } from "@/lib/reasoning/decision";
import { intermediateSeminomaBleomycin, slowDeclineBleomycin, stageTwoSmallNodes } from "./situations";
const tgctDecisionId = "testicular-gct-decision";

const model = decisionModels.find(m => m.id === tgctDecisionId)!;

describe("Testicular germ cell tumours", () => {
  it("keeps GETUG 13 off the seminoma card even with an unfavourable marker decline", () => {
    const g = argumentGraph();
    const seminoma = evaluateDecision(g, model, { ...intermediateSeminomaBleomycin, tgctMarkerDecline: ["unfavourable"] })
      .filter(o => o.applies);
    expect(seminoma.map(o => o.id)).toEqual(["tgct-bep-four-cycles-seminoma"]);
    expect(seminoma[0].argumentsFor.map(a => a.claim)).toEqual(["tgct-igcccg-sem-int-os"]);
    expect(seminoma[0].argumentsAgainst.map(a => a.claim)).toEqual(["tgct-bleomycin-lung"]);
    const nonSeminoma = evaluateDecision(g, model, slowDeclineBleomycin).filter(o => o.applies);
    expect(nonSeminoma.map(o => o.id)).toEqual(["tgct-bep-four-cycles", "tgct-dose-dense"]);
    expect(nonSeminoma[0].argumentsAgainst.map(a => a.claim)).toContain("tgct-getug13-pfs-5y-hr");
  });

  it("carries the SEMS long-term complication caveat on the surgical safety argument", () => {
    const surgery = evaluateDecision(argumentGraph(), model, stageTwoSmallNodes).find(o => o.id === "tgct-rplnd-seminoma")!;
    expect(surgery.argumentsAgainst).toContainEqual(expect.objectContaining({
      claim: "tgct-sems-short-complications", acceptedDoubts: 1, summary: expect.stringContaining("loss of ejaculation"),
    }));
  });
});
