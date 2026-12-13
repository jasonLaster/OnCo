import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { enrolmentEnvelopesWave15 } from "@/data/reasoning/enrolment-envelopes-wave15";
import { enrolmentEnvelopesWave16, Wave16EnvelopeSchema } from "@/data/reasoning/enrolment-envelopes-wave16";
import { envelopesWave26Closure as rows } from "@/data/reasoning/envelopes-wave26-closure-2026-12";
import { graph } from "@/lib/graph";
import { envelopeNumberGrounding, envelopeNumbers, evaluateEnrolmentEnvelope } from "./enrolment-envelope";
import { envelopeGraph } from "./tumor-board";

// Pin each registration's ordered [section, supports, text] tuples offline. The text
// was taken directly from eligibilityCriteria in the 12 December 2026 v2 responses.
const quoteHashes: Record<string, string> = {
  NCT03278600: "b331c27ecccd1cf5960cbd3aa6df5409dd38eea0f0c66c83bae754a515608927",
  NCT04224740: "73170b5899044dac6e2f5e3d84989ab7a099f75935d969f744b9d9e6cedc478e",
  NCT00445718: "5a0924bfdd2a25b943e970f73db7ae518e3f819be0e9eef00604669155151874",
  NCT00003119: "309ae4559ba6c9b31a9a111eeddf466cda5a0df7635440c97b77056f9409a06e",
  NCT00499616: "e74769a60e3be120a685e3fbbc195bdf67c24052baec75e76977dd09d7796c7e",
  NCT00567567: "53a28eb5ec15446b5b8152dbabaad3ce353e2e09d03d00b64372ceea0a8b61ef",
  NCT00026312: "088a84f2fec76a592cfe9e5aaabb7b6534f536ae33a4c2db1189e5988f78fab7",
  NCT02395666: "6e90a5858dd3ad453bfbdbcf49a0605f1164e16dece01a37941e56112b827e13",
  NCT00003459: "910063342255a5632d122435d52946ffd9a328b5a84e724c4f34e9c2e172d6d6",
  NCT01393912: "36b70d3729863d34da2ec5192e92173cbf0faf91da46fcaabb9e0c6702be6d6c",
  NCT02502708: "d7d9769d01ada7dcfedda16e55c8bba76bdcfc73d426b59da4ad1577cace4be6",
  NCT02274987: "30899dce7ba2567cf4aebf0bccadbf775681cf25649a64c6956ea090bf426e8c",
  NCT00077389: "e497a4ea4939a1d2eb02eb07984554b89baeba8b224a990a0c67b62d553eed0e",
  NCT02034110: "a27c67180c5f60697342552b969a43c0dc95372842b977debd1bafed58515275",
  NCT03907852: "5f3fa98b1bb73633e144a1b643129cc53f6f193c328bed7767d6bafa46b68470",
  NCT05435248: "a5c928a2a0353de3027866ce7d6f227715e6a7359d942fd03e70e087c8b01058",
  NCT00002597: "7148ed6c0f324a488963c36482a7c6da889dbe19a3961346d86569226476b1a3",
  NCT03785249: "6b37dac6374185b1868afabdd9083b0d3ce1f8da54e08fd88d6ee71834229b45",
  NCT05611632: "1719448c75365ec72292e613a58c049feb7832fe16706cda09178550c12e43e0",
  NCT02328872: "ab48cf8391634002f52a383df9d9bce6184945c5eb6e90262d41b11f812ae7b7",
  NCT01432301: "a8a29832cdb8d044576cb372acb5f9f6a64be9459a0afe342fbd9f041b115341",
};

const row = (id: string) => rows.find(r => r.cohortId === id)!;

describe("Wave 26 registered trial eligibility", () => {
  it("adds each registration once under its own cohort and preserves directly attached evidence", () => {
    const g = argumentGraph();
    const board = envelopeGraph(g);
    const records = graph();
    const all = [...enrolmentEnvelopesWave15, ...enrolmentEnvelopesWave16];
    expect(rows.map(r => r.nctId).sort()).toEqual(Object.keys(quoteHashes).sort());
    expect(rows.flatMap(r => r.sources)).toHaveLength(82);
    for (const r of rows) {
      expect(all.filter(other => other.nctId === r.nctId || other.cohortId === r.cohortId)).toEqual([r]);
      const trial = g.cohorts.get(r.cohortId)?.trial;
      expect(trial && records.get(trial), r.cohortId).toMatchObject({ kind: "trial", nct: r.nctId });
      expect(board.cohorts.get(r.cohortId)?.envelope?.sources.map(s => s.text), r.cohortId)
        .toEqual(r.sources.map(s => s.text));
    }
    expect(board.cohorts.get("pscc-hercules")?.envelope).toBe(g.cohorts.get("pscc-hercules")?.envelope);
    expect(row("pscc-hercules-efficacy").ecogMax).toBe(1);
  });

  it("keeps every verbatim quote, list direction and field-specific numerical source", () => {
    for (const r of rows) {
      expect(Wave16EnvelopeSchema.parse(r)).toEqual(r);
      expect(envelopeNumberGrounding(r), r.nctId).toEqual([]);
      const numbers = envelopeNumbers(r);
      if (r.kpsMin !== undefined) numbers.push({ field: "kpsMin", value: r.kpsMin });
      for (const { field, value } of numbers) {
        expect(r.sources.some(s => s.supports.includes(field) && s.text.match(/\d+(?:\.\d+)?/g)?.includes(String(value))),
          r.nctId + " " + field).toBe(true);
      }
      for (const source of r.sources) {
        expect([
          `ClinicalTrials.gov ${r.nctId}, eligibility criteria`,
          `ClinicalTrials.gov ${r.nctId}, maximum age field`,
        ]).toContain(source.label);
        expect(source.url).toBe(`https://clinicaltrials.gov/study/${r.nctId}`);
        expect(source.checkedOn).toBe("2026-12-12");
        expect(["inclusion", "exclusion"]).toContain(source.section);
        for (const field of source.supports) expect(r).toHaveProperty(field);
      }
      const tuples = r.sources.map(s => [s.section, s.supports, s.text]);
      expect(createHash("sha256").update(JSON.stringify(tuples)).digest("hex"), r.nctId).toBe(quoteHashes[r.nctId]);
    }
  });

  it("respects inclusive ages and ECOG ceilings and the strict gavo-cel LVEF floor", () => {
    const g = envelopeGraph(argumentGraph());
    const age = (id: string, ageYears: number) => evaluateEnrolmentEnvelope(g, id, {}, { ageYears })
      .findings.find(f => f.criterion === "age")?.fit;
    expect([49, 50, 77, 78].map(n => age("p67-g-all", n))).toEqual(["outside", "inside", "inside", "outside"]);
    expect([2, 3, 21, 22].map(n => age("p86-ind", n))).toEqual(["outside", "inside", "inside", "outside"]);
    expect([20, 21].map(n => age("nbl-p9641", n))).toEqual(["inside", "outside"]);
    for (const id of ["p87-c-all", "nbl-matched", "nbl-infants", "nbl-anbl0531", "p87-s-all"]) {
      expect(age(id, 30), id).toBe("not-stated");
    }
    expect([2, 3].map(ecogScore => evaluateEnrolmentEnvelope(g, "cup-fudan", {}, { ecogScore })
      .findings.find(f => f.criterion === "ecog")?.fit)).toEqual(["inside", "outside"]);
    expect([45, 46].map(lvefPercent => evaluateEnrolmentEnvelope(g, "p71-g-eval", {}, { lvefPercent })
      .findings.find(f => f.criterion === "cardiac")?.fit)).toEqual(["outside", "inside"]);
  });

  it("keeps primary brain tumours and conditional leptomeningeal rules distinct from brain metastasis bans", () => {
    const g = envelopeGraph(argumentGraph());
    const cns = (id: string, status: "active-untreated" | "stable-treated" | "leptomeningeal") =>
      evaluateEnrolmentEnvelope(g, id, { cnsMetastasisStatus: [status] }).findings.find(f => f.criterion === "cns")?.fit;
    expect(cns("nbl-observed", "stable-treated")).toBe("outside");
    expect(cns("p72-nrg-rtog-9408", "stable-treated")).toBe("outside");
    expect(cns("p71-h-ees", "stable-treated")).toBe("inside");
    expect(cns("p71-h-ees", "active-untreated")).toBe("outside");
    expect(cns("p68-roar-atc", "leptomeningeal")).toBe("not-stated");
    for (const id of ["p79-anp", "p86-cre", "p86-ind", "p87-p-all", "cup-fudan", "p80-u-all"]) {
      expect(cns(id, "active-untreated"), id).toBe("not-stated");
    }
  });

  it("keeps alternative tests, indexed clearance, uncertain operators and performance scales intact", () => {
    for (const r of rows) {
      expect(r.renalMinCrCl, r.cohortId).toBeUndefined();
      if (r.cohortId !== "p71-g-itt") expect(r.lvefMin, r.cohortId).toBeUndefined();
      if (r.kpsMin !== undefined) expect(r.ecogMax, r.cohortId).toBeUndefined();
    }
    expect(row("nbl-eligible").sources.some(s => s.text.includes("rate ? 70mL/min"))).toBe(true);
    expect(row("nbl-anbl0032").kpsMin).toBe(50);
    expect(row("p86-cre")).toMatchObject({ kpsMin: 40, ageMax: 21 });
    expect(row("p86-cre").ageMin).toBeUndefined();
    expect(row("p86-ind").kpsMin).toBeUndefined();
    expect(row("p87-p-all")).toMatchObject({ kpsMin: 50, ageMax: 25 });
    expect(row("p79-bt11").kpsMin).toBe(60);
    expect(row("p72-nrg-rtog-9408").kpsMin).toBe(70);
  });
});
