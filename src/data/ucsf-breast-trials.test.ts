import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { graph } from "@/lib/graph";
import { phaseLabel } from "@/lib/kinds";

const AUDIT_DATE = "2026-10-10";
const rows = readFileSync(`docs/audits/ucsf-breast-${AUDIT_DATE}.csv`, "utf8").trim().split(/\r?\n/).slice(1).map((line) => {
  const [nct, id, coverage, localOpen, status, studyType, phases] = line.split(",");
  return { nct, id, coverage, localOpen, status, studyType, phases };
});

describe("dated UCSF female/adult breast inventory", () => {
  it("resolves every source NCT to an existing or new canonical record linked to UCSF", () => {
    const g = graph();
    expect(rows).toHaveLength(120);
    expect(new Set(rows.map((r) => r.nct)).size).toBe(120);
    expect(rows.filter((r) => r.localOpen === "true")).toHaveLength(47);
    const institution = g.must("ucsf");
    for (const row of rows) {
      const matches = g.kind("trial").filter((t) => t.nct === row.nct);
      expect(matches.map((t) => t.id), row.nct).toContain(row.id);
      // The existing I-SPY 2 and 2.2 programme pages intentionally share a platform registry ID.
      if (row.coverage === "added") expect(matches, row.nct).toHaveLength(1);
      expect(institution.trials, row.nct).toContain(row.id);
    }
  });

  it("keeps no-phase interventional and expanded-access records distinct from observational designs", () => {
    const g = graph();
    const added = rows.filter((r) => r.coverage === "added");
    for (const row of added) {
      const record = g.must(row.id);
      expect(record.kind, row.nct).toBe("trial");
      if (record.kind !== "trial") continue;
      if (row.studyType === "OBSERVATIONAL") expect(record.phase).toBe("observational");
      else if (row.phases === "NA" || row.studyType === "EXPANDED_ACCESS") {
        expect(record.phase, row.nct).toBe("not-applicable");
        expect(phaseLabel(record.phase)).toBe("Phase not applicable");
      }
      // The inventory's status column is what the registry said on the audit date. A later registry refresh may move a
      // record on (NCT07512271 closed to recruitment in November 2026), so a different status is accepted only when
      // the registry entry itself was updated after the audit.
      const participation = record.participation?.[0];
      if (participation?.overallStatus !== row.status) {
        expect((participation?.lastUpdatePosted ?? "") > AUDIT_DATE, `${row.nct}: status differs without a later registry update`).toBe(true);
      }
      if (record.participation?.[0].enrolmentType === "ESTIMATED") expect(record.enrolled, row.nct).toBeUndefined();
    }
    const nct = g.kind("trial").find((t) => t.nct === "NCT06671912");
    expect(nct?.status).toBeUndefined();
  });
});
