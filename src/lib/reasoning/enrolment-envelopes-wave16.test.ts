import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { enrolmentEnvelopesWave15 } from "@/data/reasoning/enrolment-envelopes-wave15";
import { cohortProtocols, poolEnvelopes } from "@/data/reasoning/enrolment-envelopes-pool-closure-2026-12";
import { enrolmentEnvelopesWave16 as rows, Wave16EnvelopeSchema, type Wave16Envelope } from "@/data/reasoning/enrolment-envelopes-wave16";
import { graph } from "@/lib/graph";
import { optionSituations } from "./decision";
import { envelopeNumberGrounding, envelopeNumbers, evaluateEnrolmentEnvelope } from "./enrolment-envelope";
import { compareOptionsForBoard, envelopeGraph } from "./tumor-board";

const expected = [
  "cm214-itt", "kn426-itt", "cm9er-itt", "clear-itt",
  "mtnbc-keynote-355", "mtnbc-tropion-breast02", "mtnbc-olympiad", "mtnbc-destiny-breast04",
  "ascent-03-itt", "ascent-brain-metastasis-negative", "ascent-final-itt",
  "mhrpos-ml2", "mhrpos-m3", "mhrpos-pal2", "mhrpos-capi", "mhrpos-db06", "mhrpos-tropics",
  "polarix-itt", "zuma7-itt", "transform-itt", "starglo-itt", "epcore-nhl-1-lbcl", "aml-quantum-first",
  "sts-eortc", "sts-lms", "sts-spear", "csccm-cpost-itt",
  "npc-gem2012-itt", "npc-cont-itt", "npc-dipper-itt", "npc-jup-itt", "npc-cap-itt", "npc-r309-itt",
  "cml-asc4first", "cml-optic",
  "anal-scc-podium", "anal-scc-interaact", "anal-scc-act-ii", "tgct-getug13-randomised",
  "bone-sarcoma-euramos", "bone-sarcoma-vtc", "idhg-indigo-itt", "idhg-catnon-itt",
  "wm-aspen-mutated", "wm-innovate", "wm-stil", "um-202", "um-scandium", "um-focus",
  "tcl-echelon", "tcl-ro", "tcl-alcanza-enrolled", "tcl-mavoric", "acc-firmact-itt", "acc-adiuvo-itt",
  "db05-itt", "katherine-itt", "aphinity-itt", "mher2-cleo", "mher2-db09",
  "mher2-db03", "monarche-itt", "natalee-itt", "pallas-itt", "mhrpos-emerald",
  "mhrpos-solar", "mhrpos-post", "bsurv-soft", "keynote-522-itt", "olympia-itt",
  "ascent-04-itt", "mtnbc-embraca", "solo1-itt", "paola-itt", "prima-itt",
  "athena-mono-itt", "ovrec-mirasol", "gyn-ruby", "gyn-gy018", "gyn-duo",
  "gyn-k826",
  "protect-itt", "pivot-itt", "arches-itt", "titan-itt", "chaarted-itt", "arasens-itt", "latitude-itt",
  "peace1-itt", "psmafore-itt", "profound-cohort-a", "vision-itt", "uro-niagara", "uro-cm274", "uro-ev",
  "uro-javelin", "kn564-itt", "nadina-itt", "keynote-054-itt", "combi-ad-itt", "checkmate-067-itt",
  "dreamseq-itt", "relativity-047-itt", "hn-k048", "hn-cm141", "thy-select", "thy-libretto531",
  "cll-cll14", "cll-cll13", "cll-glow", "cll-elevate-tn", "cll-sequoia-all", "cll-alpine", "cll-elevate-rr", "cll-murano",
  "mm-perseus", "mm-imroz", "mm-cepheus", "mm-cartitude", "mm-karmma", "dreamm-8-itt", "mm-maia",
  "chl-swog", "chl-hd21", "chl-echelon", "chl-keynote", "iml-triangle", "iml-shine", "iml-sympatico",
  "iml-gallium", "iml-augment", "belinda-itt", "pcnsl-ielsg43",
  "aml-viale-a", "aml-agile", "aml-ratify", "aml-quazar", "aml-admiral",
  "all-e1910", "all-phallcon", "all-tower", "all-inovate", "mpn-comfort-1-itt",
  "mpn-simplify-1-itt", "mpn-momentum-itt", "mpn-response-itt", "cml-enestnd", "cml-ascembl",
  "gbm-stupp", "gbm-perry", "gbm-ef", "gist-ssg", "gist-invictus",
  "sts-palette", "net-clarinet", "net-netter1", "net-cabinet", "ks-a5264-itt",
  "ks-a5263-etoposide",
];

const rowFor = (id: string) => rows.find(row => row.cohortId === id)!;

// A number in another criterion (for example, an age in a washout period) cannot ground this one.
function unsupported(row: Wave16Envelope) {
  const numbers = envelopeNumbers(row);
  if (row.kpsMin !== undefined) numbers.push({ field: "kpsMin", value: row.kpsMin });
  if (row.qtcFMaxMs) for (const sex of ["male", "female"] as const) {
    numbers.push({ field: `qtcFMaxMs.${sex}`, value: row.qtcFMaxMs[sex] });
  }
  return numbers.filter(({ field, value }) => !row.sources.some(s =>
    s.supports.includes(field) && s.text.match(/\d+(?:\.\d+)?/g)?.includes(String(value))));
}

describe("Wave 16 enrolment envelopes", () => {
  it("covers each cohort once under its own trial and checks every shared registration", () => {
    const g = argumentGraph();
    expect(rows.map(r => r.cohortId)).toEqual(expect.arrayContaining(expected));
    // Envelopes are keyed by cohort. One registration covers both ASCENT's
    // CNS-restricted and ITT analyses. CheckMate 227 Part 1 likewise shares
    // a registration across its PD-L1 cohorts.
    expect(new Set(rows.map(r => r.cohortId)).size).toBe(rows.length);
    const shared: Record<string, string[]> = {};
    for (const [nctId, group] of Map.groupBy(rows, r => r.nctId)) {
      if (group.length > 1) shared[nctId] = group.map(r => r.cohortId).sort();
    }
    expect(shared).toEqual({
      NCT02574455: ["ascent-brain-metastasis-negative", "ascent-final-itt"],
      NCT02477826: ["checkmate-227-negative", "checkmate-227-positive"],
    });
    expect(new Set([...enrolmentEnvelopesWave15, ...rows].map(r => r.nctId)).size).toBeGreaterThanOrEqual(72);
    for (const row of rows) {
      expect(Wave16EnvelopeSchema.parse(row)).toEqual(row);
      const cohort = g.cohorts.get(row.cohortId);
      expect(cohort?.trial, row.cohortId).toBeDefined();
      const trial = graph().get(cohort!.trial!);
      // ACT II's trial record links ISRCTN26715889. Its participation capture carries the matching NCT.
      if (row.cohortId === "anal-scc-act-ii") {
        expect(row.nctId).toBe("NCT00025090");
        expect(trial).toMatchObject({
          kind: "trial", id: "act-ii", participation: expect.arrayContaining([expect.objectContaining({ nct: row.nctId })]),
          links: expect.arrayContaining([expect.objectContaining({ label: "ISRCTN26715889" })]),
        });
      } else if (poolEnvelopes.includes(row)) {
        expect(trial, row.cohortId).toMatchObject({
          kind: "trial", participation: expect.arrayContaining([expect.objectContaining({ nct: row.nctId })]),
        });
      } else expect(trial, row.cohortId).toMatchObject({ kind: "trial", nct: row.nctId });
    }
  });

  it("keeps direct protocols on their own cohorts and preserves uncertain and strict boundaries", () => {
    const g = envelopeGraph(argumentGraph());
    for (const { cohorts, trial, envelope } of cohortProtocols) for (const id of cohorts) {
      expect(g.cohorts.get(id), id).toMatchObject({ trial, envelope });
      expect(envelopeNumberGrounding(envelope), id).toEqual([]);
    }
    const renal = (creatinineClearanceMlMin: number) =>
      evaluateEnrolmentEnvelope(g, "create-x-itt", {}, { creatinineClearanceMlMin })
        .findings.find(f => f.criterion === "renal")?.fit;
    expect([50, 51].map(renal)).toEqual(["outside", "inside"]);
    expect(rowFor("gbm-noa").kpsMin).toBe(60);
    expect(rowFor("gbm-noa").ageMin).toBeUndefined();
    expect(rowFor("bcc-sins").ageMin).toBeUndefined();
    expect(rowFor("igbc-bilcap").ecogMax).toBeUndefined();
    expect(g.cohorts.get("sts-geddis")?.envelope?.renalMinCrCl).toBeUndefined();
    expect(g.cohorts.get("idea-high-risk-stage2")?.envelope).toBeUndefined();
  });

  it("preserves published enrolment alongside the rechecked thoracic protocols", () => {
    const g = envelopeGraph(argumentGraph());
    for (const id of ["flaura-itt", "flaura2-itt", "alex-itt", "sclc-caspian-all"]) {
      const original = enrolmentEnvelopesWave15.find(r => r.cohortId === id)!;
      const current = g.cohorts.get(id)!.envelope!;
      expect(current.enrolled, id).toEqual(original.enrolled);
      for (const source of original.sources.filter(s => s.supports.includes("enrolled.cnsPercent"))) {
        expect(current.sources.some(s => s.text === source.text), id).toBe(true);
      }
    }
    expect(rowFor("persee-itt").renalMinCrCl).toBeUndefined();
    expect(rowFor("meso-kn").lvefMin).toBeUndefined();
    for (const id of ["siii-dose", "meso-kn"]) {
      const renal = evaluateEnrolmentEnvelope(g, id, {}, { creatinineClearanceMlMin: 40 });
      expect(renal.findings.find(f => f.criterion === "renal")?.fit, id).toBe("unknown");
    }
  });

  it("preserves strict InterAACT and GETUG 13 clearance limits and the inclusive EURAMOS-1 limit", () => {
    const g = envelopeGraph(argumentGraph());
    const renal = (id: string, creatinineClearanceMlMin: number) =>
      evaluateEnrolmentEnvelope(g, id, {}, { creatinineClearanceMlMin }).findings.find(f => f.criterion === "renal")?.fit;
    for (const [id, floor] of [["anal-scc-interaact", 50], ["tgct-getug13-randomised", 60]] as const) {
      expect([renal(id, floor), renal(id, floor + 1)], id).toEqual(["outside", "inside"]);
    }
    expect([69, 70].map(n => renal("bone-sarcoma-euramos", n))).toEqual(["outside", "inside"]);
    // Neither GFR nor a body-surface-adjusted threshold establishes a floor in mL/min.
    for (const id of ["anal-scc-act-ii", "bone-sarcoma-vtc", "idhg-catnon-itt"]) expect(renal(id, 30), id).toBe("not-stated");
  });

  it("uses only supported age bounds and preserves performance scales across the new cohorts", () => {
    const g = envelopeGraph(argumentGraph());
    const age = (id: string, ageYears: number) =>
      evaluateEnrolmentEnvelope(g, id, {}, { ageYears }).findings.find(f => f.criterion === "age")?.fit;
    expect([4, 5, 40, 41].map(n => age("bone-sarcoma-euramos", n))).toEqual(["outside", "inside", "inside", "outside"]);
    expect([50, 51].map(n => age("bone-sarcoma-vtc", n))).toEqual(["inside", "outside"]);
    expect([11, 12].map(n => age("idhg-indigo-itt", n))).toEqual(["outside", "inside"]);
    expect(age("anal-scc-act-ii", 17)).toBe("not-stated");
    expect(age("tgct-getug13-randomised", 16)).toBe("not-stated");
    expect(Wave16EnvelopeSchema.safeParse({ ...rowFor("anal-scc-podium"), ageMin: undefined }).success).toBe(false);
    expect(rowFor("anal-scc-podium")).toMatchObject({ ageMin: 18, ecogMax: 1 });
    expect(rowFor("anal-scc-interaact")).toMatchObject({ ageMin: 18, ecogMax: 2, cns: "excluded" });
    expect(rowFor("anal-scc-act-ii").ecogMax).toBeUndefined();
    expect(rowFor("idhg-indigo-itt").kpsMin).toBe(80);
    expect(rowFor("idhg-indigo-itt").ecogMax).toBeUndefined();
    expect(rowFor("idhg-catnon-itt")).toMatchObject({ ageMin: 18, ecogMax: 2 });
    for (const id of ["idhg-indigo-itt", "idhg-catnon-itt"]) expect(rowFor(id).cns).toBeUndefined();
  });

  it("preserves the performance and CNS criteria of each Waldenström and uveal melanoma protocol", () => {
    const g = envelopeGraph(argumentGraph());
    for (const [id, ceiling, stable, active] of [
      ["wm-aspen-mutated", 2, "not-stated", "not-stated"],
      ["wm-innovate", 2, "outside", "outside"],
      ["wm-stil", 2, "not-stated", "not-stated"],
      ["um-202", 1, "inside", "outside"],
      ["um-scandium", 1, "outside", "outside"],
      ["um-focus", 1, "outside", "outside"],
    ] as const) {
      const ecog = (ecogScore: number) => evaluateEnrolmentEnvelope(g, id, {}, { ecogScore })
        .findings.find(f => f.criterion === "ecog")?.fit;
      expect([ceiling, ceiling + 1].map(ecog), id).toEqual(["inside", "outside"]);
      const cns = (status: "stable-treated" | "active-untreated") =>
        evaluateEnrolmentEnvelope(g, id, { cnsMetastasisStatus: [status] }).findings.find(f => f.criterion === "cns")?.fit;
      expect([cns("stable-treated"), cns("active-untreated")], id).toEqual([stable, active]);
      expect(rowFor(id).ageMin, id).toBe(id === "um-scandium" ? undefined : 18);
    }
    expect(rowFor("um-202").ageMax).toBeUndefined();
    expect(rowFor("wm-aspen-mutated").qtcFMaxMs).toEqual({ male: 480, female: 480, exclusive: false });
  });

  it("uses SCANDIUM's clearance floor without converting FOCUS's indexed clearance or conditional cardiac exclusions", () => {
    const g = envelopeGraph(argumentGraph());
    const renal = (id: string, creatinineClearanceMlMin: number) =>
      evaluateEnrolmentEnvelope(g, id, {}, { creatinineClearanceMlMin }).findings.find(f => f.criterion === "renal")?.fit;
    expect([39, 40].map(n => renal("um-scandium", n))).toEqual(["outside", "inside"]);
    for (const id of ["um-focus", "wm-aspen-mutated", "wm-stil"]) expect(renal(id, 39), id).toBe("not-stated");
    for (const id of ["um-scandium", "wm-aspen-mutated"]) expect(rowFor(id).lvefMin, id).toBeUndefined();
    expect(rowFor("um-scandium").unverified?.ageMin).toContain("above 18");
  });

  it("applies the lymphoma and adrenal trial criteria to their analysis populations", () => {
    const g = envelopeGraph(argumentGraph());
    for (const [id, ceiling, cns] of [
      ["tcl-echelon", 2, "outside"], ["tcl-ro", 2, "outside"], ["tcl-mavoric", 1, "outside"],
      // Both ALCANZA analyses inherit the randomised cohort's protocol.
      ["tcl-alcanza", 2, "not-stated"], ["tcl-alcanza-safety", 2, "not-stated"],
      ["acc-firmact-itt", 2, "not-stated"], ["acc-adiuvo-itt", 2, "outside"],
    ] as const) {
      const ecog = (ecogScore: number) => evaluateEnrolmentEnvelope(g, id, {}, { ecogScore })
        .findings.find(f => f.criterion === "ecog")?.fit;
      expect([ceiling, ceiling + 1].map(ecog), id).toEqual(["inside", "outside"]);
      expect(evaluateEnrolmentEnvelope(g, id, { cnsMetastasisStatus: ["stable-treated"] })
        .findings.find(f => f.criterion === "cns")?.fit, id).toBe(cns);
    }
    const age = (id: string, ageYears: number) => evaluateEnrolmentEnvelope(g, id, {}, { ageYears })
      .findings.find(f => f.criterion === "age")?.fit;
    expect([17, 18, 80, 81].map(n => age("tcl-ro", n))).toEqual(["outside", "inside", "inside", "outside"]);
    expect(rowFor("tcl-mavoric").notes?.ageMin).toContain("20 years");
    expect(age("acc-adiuvo-itt", 18)).toBe("not-stated");
    expect(rowFor("acc-adiuvo-itt").unverified?.ageMin).toContain("over 18");
    expect(rowFor("tcl-alcanza-enrolled").unverified?.cns).toContain("active");
  });

  it("distinguishes strict clearance limits, cardiac alternatives and conditional exclusions", () => {
    const g = envelopeGraph(argumentGraph());
    const renal = (id: string, creatinineClearanceMlMin: number) => evaluateEnrolmentEnvelope(g, id, {}, { creatinineClearanceMlMin })
      .findings.find(f => f.criterion === "renal")?.fit;
    expect([50, 51].map(n => renal("acc-firmact-itt", n))).toEqual(["outside", "inside"]);
    expect([39, 40].map(n => renal("acc-adiuvo-itt", n))).toEqual(["outside", "inside"]);
    expect(renal("tcl-ro", 30)).toBe("not-stated");
    const cardiac = (id: string, lvefPercent: number) => evaluateEnrolmentEnvelope(g, id, {}, { lvefPercent })
      .findings.find(f => f.criterion === "cardiac")?.fit;
    expect([44, 45].map(n => cardiac("tcl-ro", n))).toEqual(["outside", "inside"]);
    expect(rowFor("tcl-ro").qtcFMaxMs).toEqual({ male: 480, female: 480, exclusive: false });
    expect(cardiac("acc-firmact-itt", 49)).toBe("not-stated");
    expect([49, 50].map(n => cardiac("bone-sarcoma-euramos", n))).toEqual(["outside", "inside"]);
    expect(cardiac("bone-sarcoma-vtc", 49)).toBe("not-stated");
  });

  it("keeps ASCENT's primary-analysis caveat without excluding treated stable brain metastases from the trial", () => {
    const id = "mtnbc-later-sg";
    const model = decisionModels.find(m => m.options.some(o => o.id === id))!;
    const option = model.options.find(o => o.id === id)!;
    const board = compareOptionsForBoard(argumentGraph(), model, {
      ...optionSituations(option)[0], cnsMetastasisStatus: ["stable-treated"],
    });
    const row = board.options.find(o => o.id === id)!;
    const cnsFit = (id: string) => row.enrolment?.cohorts.find(c => c.cohort === id)?.findings.find(f => f.criterion === "cns")?.fit;
    expect(cnsFit("ascent-brain-metastasis-negative")).toBe("outside");
    expect(cnsFit("ascent-final-itt")).toBe("inside");
    const kinds = row.caveats.map(c => c.kind);
    expect(kinds).toContain("cns-evidence-restricted");
    expect(kinds).not.toContain("enrolment-outside");
  });

  it("applies the published sarcoma and C-POST bounds, including both age endpoints", () => {
    const g = envelopeGraph(argumentGraph());
    for (const id of ["sts-eortc", "sts-lms", "sts-spear", "csccm-cpost-itt"]) {
      const fit = (score: number) => evaluateEnrolmentEnvelope(g, id, {}, { ecogScore: score }).findings.find(f => f.criterion === "ecog")?.fit;
      expect([0, 1, 2].map(fit), id).toEqual(["inside", "inside", "outside"]);
    }
    for (const [id, min, max] of [["sts-eortc", 18, 60], ["sts-spear", 16, 75]] as const) {
      const fit = (ageYears: number) => evaluateEnrolmentEnvelope(g, id, {}, { ageYears }).findings.find(f => f.criterion === "age")?.fit;
      expect([min - 1, min, max, max + 1].map(fit), id).toEqual(["outside", "inside", "inside", "outside"]);
    }
  });

  it("keeps the NPC and CML performance scales, age ranges and clearance floors distinct", () => {
    const g = envelopeGraph(argumentGraph());
    for (const [id, ageMax, ecogMax, renalMinCrCl] of [
      ["npc-gem2012-itt", 65, undefined, 60], ["npc-cont-itt", 65, 1, 60], ["npc-dipper-itt", 65, 1, 60],
      ["npc-jup-itt", 75, undefined, undefined], ["npc-cap-itt", 75, 1, undefined], ["npc-r309-itt", 75, 1, undefined],
      ["cml-asc4first", undefined, 1, 30], ["cml-optic", undefined, 2, 30],
    ] as const) {
      const row = rowFor(id);
      expect([row.ageMin, row.ageMax, row.ecogMax, row.renalMinCrCl], id).toEqual([18, ageMax, ecogMax, renalMinCrCl]);
      const fit = (criterion: string, atoms: Record<string, number>) =>
        evaluateEnrolmentEnvelope(g, id, {}, atoms).findings.find(f => f.criterion === criterion)?.fit;
      expect([17, 18].map(ageYears => fit("age", { ageYears })), id).toEqual(["outside", "inside"]);
      if (ageMax) expect([ageMax, ageMax + 1].map(ageYears => fit("age", { ageYears })), id).toEqual(["inside", "outside"]);
      if (ecogMax) expect([ecogMax, ecogMax + 1].map(ecogScore => fit("ecog", { ecogScore })), id).toEqual(["inside", "outside"]);
      else expect(fit("ecog", { ecogScore: 2 }), id).toBe("not-stated");
      if (renalMinCrCl) expect([renalMinCrCl - 1, renalMinCrCl].map(creatinineClearanceMlMin =>
        fit("renal", { creatinineClearanceMlMin })), id).toEqual(["outside", "inside"]);
      else expect(fit("renal", { creatinineClearanceMlMin: 30 }), id).toBe("not-stated");
    }
    expect(rowFor("npc-gem2012-itt").kpsMin).toBe(70);
  });

  it("distinguishes ASC4FIRST's QTcF exclusion from OPTIC's inclusive screening limits", () => {
    const asc = rowFor("cml-asc4first");
    const optic = rowFor("cml-optic");
    expect(asc.qtcFMaxMs).toEqual({ male: 450, female: 460, exclusive: true });
    expect(optic.qtcFMaxMs).toEqual({ male: 450, female: 470, exclusive: false });
    const qt = (row: Wave16Envelope) => row.sources.find(s => s.supports.includes("qtcFMaxMs.male"));
    expect(qt(asc)).toMatchObject({ section: "exclusion", text: expect.stringContaining("QTc ≥ 450 ms (male patients), ≥460 ms (female patients)") });
    expect(qt(optic)).toMatchObject({ section: "inclusion", text: expect.stringContaining("<=450 milliseconds (ms) in males or <=470 ms in females") });
  });

  it("keeps PAOLA-1 clearance strict and separates indexed clearance and conditional cardiac criteria", () => {
    const g = envelopeGraph(argumentGraph());
    const renal = (id: string, creatinineClearanceMlMin: number) =>
      evaluateEnrolmentEnvelope(g, id, {}, { creatinineClearanceMlMin }).findings.find(f => f.criterion === "renal")?.fit;
    expect([50, 51].map(n => renal("paola-itt", n))).toEqual(["outside", "inside"]);
    expect(renal("pallas-itt", 45)).toBe("not-stated");
    expect(rowFor("katherine-itt").notes?.lvefMin).toContain("55%");
    expect(rowFor("natalee-itt").qtcFMaxMs).toEqual({ male: 450, female: 450, exclusive: true });
    expect(rowFor("bsurv-soft")).toMatchObject({ ageMin: 18, ageMax: 65 });
    expect(rowFor("athena-mono-itt").notes?.ageMin).toContain("20 years");
    expect(rowFor("gyn-gy018").ecogMax).toBeUndefined();
    expect(rowFor("mtnbc-embraca")).toMatchObject({ ecogMax: 2, cns: "treated-stable-only" });
  });

  it("distinguishes the GI clearance cutoffs, alternative routes and age-specific performance scales", () => {
    const g = envelopeGraph(argumentGraph());
    const renal = (id: string, creatinineClearanceMlMin: number) =>
      evaluateEnrolmentEnvelope(g, id, {}, { creatinineClearanceMlMin }).findings.find(f => f.criterion === "renal")?.fit;
    expect([40, 41].map(n => renal("hcc-reflect", n))).toEqual(["outside", "inside"]);
    expect([59, 60].map(n => renal("mcrc-fresco", n))).toEqual(["outside", "inside"]);
    expect([29, 30].map(n => renal("panc-napoli", n))).toEqual(["outside", "inside"]);
    expect([44, 45].map(n => renal("atomic-itt", n))).toEqual(["unknown", "inside"]);
    expect(rowFor("atomic-itt").ecogMax).toBeUndefined();
    expect(rowFor("atomic-itt").ageMin).toBe(12);
    expect(rowFor("mcrc-breakwater").ageMin).toBe(16);
    expect(rowFor("mcrc-paradigm")).toMatchObject({ ageMin: 20, ageMax: 79 });
    expect(rowFor("mcrc-fresco")).toMatchObject({ lvefMin: 50, qtcFMaxMs: { male: 480, female: 480, exclusive: false } });
  });

  it("preserves alternative renal routes, the strict DREAMseq cardiac limit and registry age bounds", () => {
    const g = envelopeGraph(argumentGraph());
    const renal = (id: string, creatinineClearanceMlMin: number) =>
      evaluateEnrolmentEnvelope(g, id, {}, { creatinineClearanceMlMin }).findings.find(f => f.criterion === "renal")?.fit;
    for (const [id, floor] of [["peace1-itt", 60], ["vision-itt", 50], ["dreamseq-itt", 40]] as const) {
      expect([renal(id, floor - 1), renal(id, floor)], id).toEqual(["unknown", "inside"]);
    }
    expect([renal("chaarted-itt", 29), renal("chaarted-itt", 30)]).toEqual(["outside", "inside"]);
    expect(renal("psmafore-itt", 40)).toBe("not-stated");
    expect([45, 46].map(lvefPercent => evaluateEnrolmentEnvelope(g, "dreamseq-itt", {}, { lvefPercent })
      .findings.find(f => f.criterion === "cardiac")?.fit)).toEqual(["outside", "inside"]);
    expect(rowFor("protect-itt")).toMatchObject({ ageMin: 50, ageMax: 69 });
    expect(rowFor("pivot-itt").ageMin).toBeUndefined();
    expect(rowFor("pivot-itt").ageMax).toBe(75);
    expect(rowFor("thy-libretto531").notes?.ageMin).toContain("local authorities");
  });

  it("keeps age-dependent and later-step criteria separate from unconditional entry limits", () => {
    expect(rowFor("aml-viale-a").ecogMax).toBeUndefined();
    expect(rowFor("all-e1910").ecogMax).toBe(3);
    expect(rowFor("aml-admiral").renalMinCrCl).toBeUndefined();
    expect(rowFor("aml-admiral").lvefMin).toBeUndefined();
    for (const id of ["gbm-ef", "sts-palette"]) expect(rowFor(id).ageMin).toBeUndefined();
    for (const id of ["ks-a5264-itt", "ks-a5263-etoposide", "net-netter1"]) {
      expect(rowFor(id).kpsMin).toBe(60);
      expect(rowFor(id).ecogMax).toBeUndefined();
    }
    expect(rowFor("gist-invictus")).toMatchObject({ renalMinCrCl: 50, renalSerumCreatinineAlternative: "Serum creatinine ≤1.5 x ULN", lvefMin: 50 });
    expect(rowFor("cml-ascembl").qtcFMaxMs).toEqual({ male: 450, female: 460, exclusive: true });
  });

  it("keeps conditional lymphoid criteria separate from universal thresholds", () => {
    expect(rowFor("cll-elevate-tn").ageMin).toBeUndefined();
    expect(rowFor("pcnsl-ielsg43").ecogMax).toBeUndefined();
    expect(rowFor("mm-cartitude").renalMinCrCl).toBeUndefined();
    expect(rowFor("chl-swog").renalMinCrCl).toBeUndefined();
    for (const id of ["chl-swog", "mm-perseus", "iml-gallium"]) expect(rowFor(id).lvefMin).toBeUndefined();
    expect(rowFor("mm-karmma")).toMatchObject({ renalMinCrCl: 45, lvefMin: 45 });
    expect(rowFor("belinda-itt")).toMatchObject({
      cns: "treated-stable-only", qtcFMaxMs: { male: 450, female: 460, exclusive: true },
    });
  });

  it("grounds every bound in a quote for that field and passes the graph audit", () => {
    // Every cohort without a typed CNS rule must explain the gap in unverified.cns; baseline cohorts stay tracked.
    expect(rows.filter(r => !r.cns).map(r => r.cohortId)).toEqual(expect.arrayContaining([
      "npc-jup-itt", "npc-cap-itt", "cml-optic", "anal-scc-podium", "tgct-getug13-randomised",
      "bone-sarcoma-euramos", "idhg-indigo-itt", "idhg-catnon-itt", "wm-aspen-mutated", "wm-stil",
      "tcl-alcanza-enrolled", "acc-firmact-itt",
      "mhrpos-emerald", "ascent-04-itt", "solo1-itt", "prima-itt", "gyn-ruby",
      "prospect-itt", "mcrc-kn", "mcrc-cm", "hcc-himalaya", "hcc-cm9dw", "gge-cm", "gge-k859", "oes-key",
      "protect-itt", "chaarted-itt", "arasens-itt", "peace1-itt", "uro-ev", "uro-javelin",
      "checkmate-067-itt", "relativity-047-itt", "hn-k048", "hn-cm141", "thy-select",
      "cll-cll13", "mm-perseus", "mm-imroz", "mm-cepheus", "mm-cartitude", "dreamm-8-itt", "mm-maia",
      "chl-hd21", "pcnsl-ielsg43",
      "aml-viale-a", "aml-ratify", "aml-admiral", "all-e1910", "all-phallcon", "all-inovate",
      "mpn-comfort-1-itt", "mpn-simplify-1-itt", "mpn-momentum-itt", "mpn-response-itt", "cml-enestnd",
      "gbm-stupp", "gbm-perry", "gbm-ef", "gist-invictus", "net-clarinet", "ks-a5264-itt", "ks-a5263-etoposide",
    ]));
    for (const row of rows) {
      expect(envelopeNumberGrounding(row), row.cohortId).toEqual([]);
      expect(unsupported(row), row.cohortId).toEqual([]);
      if (row.cns) expect(row.sources.some(s => s.supports.includes("cns")), row.cohortId).toBe(true);
      else expect(row.unverified?.cns, row.cohortId).toBeTruthy();
      expect(Boolean(row.unverified?.ecogMax)).toBe(row.ecogMax === undefined);
    }
    const aml = rowFor("aml-quantum-first");
    expect(unsupported({ ...aml, ageMax: 50 })).toEqual([{ field: "ageMax", value: 50 }]);
    expect(unsupported({ ...rowFor("cm214-itt"), kpsMin: 71 })).toEqual([{ field: "kpsMin", value: 71 }]);
  });

  it("labels the list each registry criterion belongs to, including exceptions to exclusions", () => {
    for (const row of rows) {
      for (const s of row.sources) {
        const url = new URL(s.url);
        expect(url.protocol).toBe("https:");
        if (!["clinicaltrials.gov", "cdn.clinicaltrials.gov"].includes(url.hostname)) continue;
        expect(url.pathname).toContain(row.nctId);
        expect(["inclusion", "exclusion"], s.text).toContain(s.section);
      }
    }
    expect(rowFor("mtnbc-keynote-355").sources.find(s => s.supports.includes("cns"))?.section).toBe("exclusion");
    expect(rowFor("epcore-nhl-1-lbcl").sources.find(s => s.supports.includes("renalMinCrCl"))?.section).toBe("exclusion");
    expect(rowFor("ascent-brain-metastasis-negative").cns).toBe("excluded");
  });

  it("keeps the QuANTUM-First ceiling inclusive without relaxing the strict organ limits", () => {
    const row = rowFor("aml-quantum-first");
    expect(row).toMatchObject({
      nctId: "NCT02668653", ageMin: 18, ageMax: 75, renalMinCrCl: 50, renalMinCrClExclusive: true,
      lvefMin: 45, lvefMinExclusive: true,
    });
    // Evaluate only the age bounds. The graph's inclusive numeric fields cannot express strict cutoffs.
    const { cohortId, ageMin, ageMax, sources } = row;
    const cohort = argumentGraph().cohorts.get(cohortId)!;
    const g = { cohorts: new Map([[cohortId, { ...cohort, envelope: { ageMin, ageMax, sources } }]]) };
    const ageFit = (ageYears: number) => evaluateEnrolmentEnvelope(g, cohortId, {}, { ageYears }).fit;
    expect([17, 18, 75, 75.9, 76].map(ageFit)).toEqual(["outside", "inside", "inside", "inside", "outside"]);
  });
});
