import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { assemble, catalogue, dictionary, project, readRows, shard } from "./ingest-trial-registry";
import { exactGroups, registryTable } from "./registry-measures";
import { assertNoContacts } from "./trial-participation";

describe("registry ingestion", () => {
  it("keeps arm values and categories but never borrows a pairwise analysis", () => {
    const groups = ["A", "B", "C"].map(id => ({ id }));
    const row = { measurements: groups.map(({ id }) => ({ groupId: id, value: "0" })) };
    const hr = { groupIds: ["A", "B"], paramType: "Hazard Ratio (HR)", paramValue: "1.20" };
    const table = { title: "Test", groups, classes: [{ categories: [row] }], analyses: [hr] };
    expect(registryTable(table)?.classes).toEqual(table.classes);
    expect(registryTable(table)?.hazardRatios).toBeUndefined();
    const complete = { ...hr, groupIds: ["C", "B", "A"] };
    expect(registryTable({ ...table, analyses: [complete] })?.hazardRatios).toEqual([complete]);
    expect(registryTable({ ...table, analyses: [complete], classes: [{ categories: [row, row] }] })?.hazardRatios).toBeUndefined();
    expect(registryTable({ ...table, reportingStatus: "NOT_POSTED" })).toBeUndefined();
    expect(exactGroups(["A", "A"], ["A", "B"])).toBe(false);
    expect(exactGroups(["A", "B"], ["B", "B"])).toBe(false);
  });

  it("requires a unique whole name", () => {
    const find = dictionary(["one", "two", "three"].map(id => ({ id, name: id + " cancer", aka: ["alias only"] })));
    expect(find("One Cancer")).toBe("one");
    expect(find("someone cancer")).toBeUndefined();
    expect(find("alias only")).toBeUndefined();
    expect(dictionary(["1", "2", "3"].map(id => ({ id, name: "Ambiguous" })))("ambiguous")).toBeUndefined();
  });

  it("rejects incomplete batches and withdrawals, keeps unknowns, supplements by NCT", () => {
    // Reuse a registry identity from the generated snapshot. Synthetic fields test edge cases only.
    const nct = readRows("src/data/trial-registry/00.jsonl")[0].nct;
    const lookup = () => undefined;
    const index = { owners: new Map([[nct, ["existing"]]]), cancer: lookup, sponsor: lookup, drug: lookup };
    const capture = (overallStatus: string) => ({
      checkedOn: "2026-12-18", study: { hasResults: false, protocolSection: {
        identificationModule: { nctId: nct, briefTitle: "Fixture" }, statusModule: { overallStatus },
        conditionsModule: { conditions: ["unknown"] },
        designModule: { studyType: "INTERVENTIONAL", enrollmentInfo: { count: 0, type: "ESTIMATED" } },
      } },
    });
    const row = project(capture("UNKNOWN"), index);
    expect(row.supplements).toEqual(["existing"]);
    expect(row.siteCount).toBeUndefined();
    expect(row.phases).toBeUndefined();
    expect(row.links.conditions[0].cancer).toBe("unmapped");
    expect(row.enrollmentInfo).toEqual({ count: 0, type: "ESTIMATED" });
    expect(project(capture("TERMINATED"), index).overallStatus).toBe("TERMINATED");
    expect(() => project(capture("WITHDRAWN"), index)).toThrow("Invalid study");
    const input = { scope: shard(nct), ids: [nct], withdrawn: [] };
    expect(() => assemble({ ...input, records: [] }, index)).toThrow("Missing");
    expect(() => assemble({ ...input, records: [capture("COMPLETED"), capture("COMPLETED")] }, index)).toThrow("Unexpected");
  });

  it("checks every stored NCT, owner, source, mapping and result group against the shard contract", () => {
    const index = catalogue();
    const seen = new Set<string>();
    const dir = "src/data/trial-registry";
    for (const name of readdirSync(dir).filter(name => name.endsWith(".jsonl"))) {
      for (const row of readRows(dir + "/" + name)) {
        const { nct } = row;
        if (!/^NCT\d{8}$/.test(nct) || seen.has(nct) || shard(nct).padStart(2, "0") + ".jsonl" !== name ||
          row.source !== "https://clinicaltrials.gov/study/" + nct || !/^\d{4}-\d\d-\d\d$/.test(row.checkedOn) ||
          !row.overallStatus || row.overallStatus === "WITHDRAWN" || !row.briefTitle ||
          JSON.stringify(row.supplements) !== JSON.stringify(index.owners.get(nct)))
          throw new Error(`Check identity, ownership or provenance of ${nct}`);
        seen.add(nct);
        assertNoContacts(row);
        for (const { term, cancer } of row.links.conditions)
          if (!row.conditions.includes(term) || (index.cancer(term) ?? "unmapped") !== cancer) throw new Error(nct);
        for (const { name, drug } of row.links.drugs)
          if (!row.interventions.some(i => i.name === name) || index.drug(name) !== drug) throw new Error(nct);
        if (row.links.sponsor && index.sponsor(row.leadSponsor?.name ?? "") !== row.links.sponsor) throw new Error(nct);
        for (const m of row.outcomes ?? []) {
          const copy = registryTable({ ...m, analyses: m.hazardRatios });
          if (!row.hasResults || !copy || copy.hazardRatios?.length !== m.hazardRatios?.length)
            throw new Error(`Check posted outcome groups of ${nct}`);
        }
      }
    }
    expect(seen.size).toBeGreaterThan(0);
  }, 120_000);
});
