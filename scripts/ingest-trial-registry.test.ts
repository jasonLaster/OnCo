import { copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync, truncateSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { assemble, catalogue, dictionary, project, type RegistryRow } from "./ingest-trial-registry";
import { installShards, MAX_PART_BYTES, readShard, shard, STORE, storeKeys, writeShard } from "./trial-registry-store";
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
    const nct = readShard(STORE, "0").next().value!.nct;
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
    for (const key of storeKeys(STORE)) {
      for (const row of readShard(STORE, key)) {
        const { nct } = row;
        if (!/^NCT\d{8}$/.test(nct) || seen.has(nct) ||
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

describe("compressed registry parts", () => {
  it("splits deterministically, rejects oversize, gaps and overlaps, and retires stale parts", () => {
    const temp = mkdtempSync(join(tmpdir(), "registry-parts-"));
    const source = join(temp, "source"), dest = join(temp, "dest"), small = join(temp, "small");
    const rows: RegistryRow[] = [];
    for (const row of readShard(STORE, "0")) {
      rows.push(row);
      if (rows.length === 8) break;
    }
    const cap = Math.max(...rows.map(r => gzipSync(JSON.stringify(r) + "\n", { level: 9 }).length));
    const files = (dir: string) => readdirSync(join(dir, "00")).filter(n => n.endsWith(".gz")).sort();
    const read = (dir: string) => [...readShard(dir, "0")];
    try {
      expect(MAX_PART_BYTES).toBe(40_000_000);
      writeShard(source, "0", rows, cap);
      writeShard(dest, "0", rows, cap);
      expect(files(source).length).toBeGreaterThan(1);
      expect(files(source)).toEqual(files(dest));
      for (const name of files(source)) {
        const part = readFileSync(join(source, "00", name));
        expect(part.length).toBeLessThanOrEqual(cap);
        expect(part.equals(readFileSync(join(dest, "00", name)))).toBe(true);
      }
      expect(read(source)).toEqual(rows);
      const [first, second] = files(source).map(name => join(source, "00", name));
      const saved = readFileSync(second);
      truncateSync(second, MAX_PART_BYTES + 1);
      expect(() => read(source)).toThrow("Oversized");
      copyFileSync(first, second);
      expect(() => read(source)).toThrow("overlap");
      rmSync(second);
      expect(() => installShards(source, dest, "0")).toThrow("Missing");
      expect(read(dest)).toEqual(rows);
      writeFileSync(second, saved);
      const last = join(source, "00", files(source).at(-1)!);
      rmSync(last);
      expect(() => read(source)).toThrow("Missing");
      // NCT numbers are sparse. The manifest catches a lost row even with contiguous filenames.
      writeShard(small, "0", rows.slice(0, 2));
      const only = join(small, "00", files(small)[0]);
      const original = readFileSync(only);
      const shortened = gzipSync(JSON.stringify(rows[0]) + "\n", { level: 9 });
      shortened[9] = 255;
      writeFileSync(only, shortened);
      expect(() => read(small)).toThrow("count or hash");
      writeFileSync(only, original);
      installShards(small, dest, "0");
      expect(files(dest)).toEqual(files(small));
      expect(read(dest)).toEqual(rows.slice(0, 2));
      expect(() => writeShard(join(temp, "too-small"), "0", rows, 1)).toThrow("One registry row");
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });
});
