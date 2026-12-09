import { describe, expect, it } from "vitest";
import { graph } from "./graph";
import { everyLabel, thenLabel } from "./surveillance";
import { SCHEDULES } from "@/data/surveillance";
import { DOSSIERS } from "@/data/rare/dossiers";

describe("check-up schedules", () => {
  it("says how often in words", () => {
    expect(everyLabel(12)).toBe("Every year");
    expect(everyLabel(6)).toBe("Every 6 months");
    expect(everyLabel([12, 36])).toBe("Every 1 to 3 years");
    expect(everyLabel([6, 12])).toBe("Every 6 to 12 months");
  });
  it("belongs to a record that exists, and every check names a source", () => {
    for (const s of SCHEDULES) {
      expect(graph().get(s.subject), s.subject).toBeTruthy();
      for (const c of s.checks) {
        expect(s.sources[c.src], `${s.subject}: ${c.test}`).toBeTruthy();
        expect(thenLabel(c)).not.toMatch(/undefined/);
      }
    }
  });
});

describe("rare-disease dossiers", () => {
  it("name only records and sources that exist", () => {
    for (const [id, d] of Object.entries(DOSSIERS)) {
      const refs = [...d.ages, ...d.body.flatMap((b) => b.items), ...d.treatments].flatMap((x) => (x.ref ? [x.ref] : []));
      for (const r of refs) expect(graph().get(r), `${id}: ${r}`).toBeTruthy();
      const srcs = [...d.facts, ...d.urgent, ...d.ages, ...d.body.flatMap((b) => b.items), d.diagnosis, ...d.treatments, ...d.results, d.how, ...d.family, ...d.living, ...d.alike, ...d.history].map((x) => x.src).concat(d.disputes.flatMap((x) => x.srcs));
      for (const s of srcs) expect(d.sources[s], `${id}: source ${s}`).toBeTruthy();
    }
  });
});
