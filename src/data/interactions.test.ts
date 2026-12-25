import { describe, expect, it } from "vitest";
import { checkPairs } from "@/lib/interactions";
import { graph } from "@/lib/graph";
import { interactionFindings } from "../../scripts/interaction-findings";
import { agents } from "./interactions";

/*
 * Wave 17B1: the myelofibrosis JAK inhibitors and the GIST KIT inhibitors, each read on its current US label
 * (DailyMed, 2026-12-12). The setid is the label the entry's text was read on, so a reader can check it.
 */
const byId = (id: string) => {
  const a = agents.find(x => x.id === id);
  if (!a) throw new Error(`no agent ${id}`);
  return a;
};
const SETIDS: Record<string, string> = {
  fedratinib: "f0f55a2a-4e0c-4cba-8571-03e1424486d7",
  pacritinib: "4b5ab444-0e1a-4984-99db-76ad11a298ee",
  momelotinib: "4a672fd1-eb7b-4aa9-9b23-845e4b5dc400",
  avapritinib: "645c887c-8cd4-4623-8da9-ac223d71a8b9",
  ripretinib: "9f18e462-03dd-4296-a02a-a0577e3ee78d",
};

describe("interaction table: JAK and KIT inhibitors (Wave 17B1)", () => {
  it("cites each new entry's own label and still validates against the graph", () => {
    expect(interactionFindings(agents, (id) => graph().get(id)?.kind)).toEqual([]);
    for (const [id, setid] of Object.entries(SETIDS)) {
      const a = byId(id);
      expect(a.external, id).toBeFalsy();
      expect(a.source, id).toBe(`https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setid}`);
    }
  });

  it("records each label's CYP3A4 direction, and none where the label found no effect", () => {
    expect(byId("fedratinib").props.cyp3a4Substrate).toBe("moderate");
    expect(byId("fedratinib").management?.cyp3a4Inhibitor).toMatch(/200 mg once daily/);
    expect(byId("fedratinib").management?.cyp3a4Inducer).toMatch(/strong and moderate CYP3A4 inducers/);
    // Ayvakit predicts a 600% rise in avapritinib AUC with itraconazole: a sensitive substrate.
    expect(byId("avapritinib").props.cyp3a4Substrate).toBe("sensitive");
    expect(byId("avapritinib").management?.cyp3a4Inhibitor).toMatch(/strong and moderate CYP3A inhibitors/);
    expect(byId("ripretinib").management?.cyp3a4Inducer).toMatch(/150 mg twice daily/);
    // Ojjaara: no clinically significant change with rifampin or ritonavir.
    const mom = byId("momelotinib");
    expect(mom.props.cyp3a4Substrate).toBeUndefined();
    expect(mom.management?.cyp3a4Inhibitor).toBeUndefined();
    expect(checkPairs(["momelotinib", "ketoconazole"]).filter(f => f.rule.startsWith("cyp3a4"))).toEqual([]);
    expect(checkPairs(["momelotinib", "rosuvastatin"]).find(f => f.rule === "label-pair")?.management).toMatch(/5 mg.*10 mg/);
  });

  it("carries pacritinib's QT warning and its contraindication of every strong CYP3A4 inhibitor and inducer", () => {
    const pac = byId("pacritinib");
    expect(pac.props.qt).toBe("known");
    expect(pac.management?.qt).toMatch(/480 ms/);
    const strong = agents.filter(a => a.id !== "pacritinib" && (a.props.cyp3a4Inhibitor === "strong" || a.props.cyp3a4Inducer === "strong")).map(a => a.id);
    expect(strong.length).toBeGreaterThan(10);
    for (const id of strong) {
      const flags = checkPairs(["pacritinib", id]);
      expect(flags[0]?.severity, id).toBe("contraindicated");
      expect(flags.find(f => f.rule === "label-pair")?.management, id).toMatch(/pacritinib label/);
    }
    // A moderate inhibitor is monitored, not contraindicated.
    expect(checkPairs(["pacritinib", "fluconazole"]).some(f => f.severity === "contraindicated")).toBe(false);
  });
});
