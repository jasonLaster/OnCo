import { describe, expect, it } from "vitest";
import { graph } from "@/lib/graph";
import { PaperResultSchema } from "@/lib/paper-result";
import { paperResults } from "./paper-results";

const papers = () => graph().kind("paper");
const byPmid = (pmid: string) => papers().find(p => p.pmid === pmid)!;
const PROSTATE_FULLTEXT_PMIDS = [
  "27415448", "33538782", "33634707", "33738495",
  "34757812", "34928708", "35598359", "37269841",
  "38664019", "39279580", "39606160", "41101975",
  "41240091", "38440792", "39031642", "39266383",
  "38261983", "36353661", "41198235", "39262180",
  "41349040", "40854410", "37866028", "38814624",
  "40680993", "42941658", "41160819", "40332939",
  "42080884", "42890411", "42315637", "35422134",
  "37137444", "40214032", "37404070", "42255253",
  "41037308", "39801657", "40334149", "41851476",
  "39255537", "41757352", "42752988", "41311640",
  "41714267", "37399894", "36367998", "41223345",
  "25454616", "30355464", "31329516", "31540791",
  "32215577", "36633877", "36952634", "39293462",
  "39839782", "41057655", "41968137", "42225101",
  "29552975", "35671327", "41896701", "39413377",
  "38043558", "29590007",
] as const;
const pmids = () => [...PROSTATE_FULLTEXT_PMIDS];
const followUpPmids = new Set([
  "29590007", "29552975", "35671327", "41896701", "38440792", "39031642",
  "39413377", "39266383", "38261983", "38043558", "36353661",
  "41198235", "39262180", "41349040", "40854410", "37866028",
  "38814624", "40680993", "42941658", "41160819", "40332939",
  "35422134", "42080884", "42890411", "37137444", "42315637",
  "40214032", "37404070", "42255253", "41037308", "39801657",
  "42752988", "40334149", "41757352", "41851476", "39255537",
  "37399894", "41223345", "41311640", "41714267", "36367998",
]);

describe("prostate papers read in full", () => {
  it("retains the original twenty-five papers and attaches the expansion papers to their own records", () => {
    const all = pmids();
    expect(new Set(all.filter(pmid => !followUpPmids.has(pmid))).size).toBe(25);
    expect(new Set(all.filter(pmid => followUpPmids.has(pmid)))).toEqual(followUpPmids);
    for (const pmid of all) {
      expect(paperResults[pmid]?.length, pmid).toBeGreaterThan(0);
      expect(byPmid(pmid).reportedResults?.length, pmid).toBe(paperResults[pmid].length);
      expect(papers().filter(p => p.pmid === pmid), pmid).toHaveLength(1);
    }
  });

  it("replaces an abstract-only stub's placeholder text and drops its ingest tag", () => {
    const paper = byPmid("30355464");
    expect(paper.tags).not.toContain("europepmc-ingest");
    expect(paper.tldr).not.toMatch(/matched/i);
    expect(paper.findings?.length).toBeGreaterThan(0);
  });

  it("keeps the abiraterone trial’s PSA endpoint separate from survival and the treated cohort separate from enrolment", () => {
    const paper = byPmid("29590007");
    expect(paper.tags).not.toContain("europepmc-ingest");
    expect(paper.sampleFlow?.map(step => step.n)).toEqual([72, 68]);
    expect(paper.endpoints).toContainEqual(expect.objectContaining({ name: "Overall survival", role: "not-assessed" }));
    expect(paper.reportedResults).toContainEqual(expect.objectContaining({
      id: "p206-abi-log", analysis: "primary", endpointType: "surrogate", cohort: "p206-abi-treated",
    }));
  });

  it("leaves an editor's record in its own words while keeping full-text biomarker definitions", () => {
    const ferraldeschi = graph().must("paper-ferraldeschi-pten-protein-loss-abiraterone-eur-urol-2015");
    expect(ferraldeschi.kind).toBe("paper");
    if (ferraldeschi.kind !== "paper") return;
    expect(ferraldeschi.tags).not.toContain("europepmc-ingest");
    expect(ferraldeschi.findings?.length).toBeGreaterThan(0);
    expect(ferraldeschi.biomarkerDefinitions?.length).toBeGreaterThan(0);
  });

  it("carries the new shapes on real records", () => {
    const kinds = (pmid: string) => paperResults[pmid];
    expect(kinds("30355464").some(r => r.kind === "restricted-mean-time")).toBe(true);
    expect(kinds("37269841").some(r => "patientReported" in r && r.patientReported?.meaningfulChange?.points === 10)).toBe(true);
    expect(kinds("33538782").some(r => r.kind === "observed-proportion" && r.difference?.confidenceBound?.value === -3.4)).toBe(true);
    expect(kinds("41101975").some(r => r.kind === "landmark-rate" && r.estimand === "cumulative-incidence")).toBe(true);
    expect(kinds("33634707").some(r => r.kind === "diagnostic-accuracy" && r.measures.some(m => m.percentRange))).toBe(true);
    expect(kinds("39839782").some(r => r.kind === "pharmacokinetics" && r.parameter === "absorbed-dose")).toBe(true);
    expect(kinds("35598359").some(r => r.kind === "adverse-event-table" && r.events.some(e => e.counts.some(c => c.exposureRate)))).toBe(true);
  });

  it("distinguishes screening invitations and excess diagnoses per prostate cancer death prevented", () => {
    const erSPC = byPmid("41160819").reportedResults?.filter(r => r.kind === "number-needed");
    expect(erSPC).toHaveLength(10);
    expect(erSPC).toEqual(expect.arrayContaining([
      expect.objectContaining({
        action: "invite", estimate: 456, horizon: { value: 23, unit: "years" },
        confidenceInterval: { levelPercent: 95, lower: 306, upper: 943 },
      }),
      expect.objectContaining({
        action: "diagnose", estimate: 73, horizon: { value: 9, unit: "years" },
        confidenceInterval: { levelPercent: 95, lower: 34, upper: 567 },
      }),
    ]));
    const goteborg = byPmid("35422134");
    const screening = goteborg.reportedResults?.filter(r => r.kind === "number-needed");
    expect(screening).toHaveLength(6);
    expect(screening).toContainEqual(expect.objectContaining({
      action: "invite", estimate: 217, horizon: { value: 22, unit: "years" },
      sourceConflict: expect.objectContaining({ location: "Abstract", text: expect.stringContaining("221") }),
    }));
    expect(screening?.find(r => r.action === "diagnose")?.confidenceInterval).toBeUndefined();
    expect(goteborg.cohortOverlap?.[0].paperId).toBe(byPmid("41160819").id);
  });

  it("keeps MRI test performance on its published scale and by scan protocol", () => {
    const results = byPmid("42080884").reportedResults?.filter(r => r.kind === "diagnostic-accuracy");
    expect(results).toHaveLength(40);
    expect(results).toContainEqual(expect.objectContaining({
      population: expect.stringContaining("biparametric MRI"),
      threshold: "PRECISE ≥ 4",
      referenceStandard: "Histopathology at the subsequent biopsy without intervening MRI",
      measures: expect.arrayContaining([{
        measure: "sensitivity", proportion: 0.56, confidenceInterval: { levelPercent: 95, lower: 0.30, upper: 0.80 },
      }]),
    }));
  });

  it("retains patient-reported utility, modeled costs, and safety attribution separately", () => {
    const economics = byPmid("42890411").reportedResults;
    expect(economics).toEqual(expect.arrayContaining([
      expect.objectContaining({
        endpointType: "patient-reported",
        patientReported: expect.objectContaining({ instrument: "EQ-5D-5L", meaningfulChange: { points: 0.03, direction: "either" } }),
      }),
      expect.objectContaining({
        endpoint: "Incremental cost-effectiveness ratio per quality-adjusted life-year",
        groups: [expect.objectContaining({ summary: { statistic: "model-estimate", value: 835580 } })],
      }),
    ]));
    const harms = byPmid("42315637").reportedResults?.filter(r => r.kind === "adverse-event-table");
    expect(harms).toHaveLength(2);
    const pain = (attribution: "any-cause" | "treatment-related") =>
      harms?.find(r => r.attribution === attribution)?.events.find(e => e.term === "Pain" && !e.adverseEventGrade)?.counts[0];
    expect(pain("any-cause")).toMatchObject({ n: 12, percent: 100 });
    expect(pain("treatment-related")).toMatchObject({ n: 2, percent: 17 });
  });

  it("keeps selected screening results distinct from modeled overdiagnosis", () => {
    const results = byPmid("40214032").reportedResults;
    expect(results).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "diagnostic-accuracy",
        threshold: "PSA >3 µg/L and PI-RADS 3–5",
        population: expect.stringContaining("High-polygenic-risk BARCODE1 participants who underwent prostate biopsy"),
        endpointDefinition: "Clinically significant prostate cancer",
        measures: expect.arrayContaining([{ measure: "sensitivity", percent: 27.5 }]),
      }),
      expect.objectContaining({
        kind: "model-estimated-proportion",
        groups: [{ group: "Polygenic risk plus PSA at least 3 µg/L", estimatedPercent: 17.2 }],
        source: expect.objectContaining({ location: expect.stringContaining("Table S8") }),
      }),
    ]));
  });

  it("preserves the scan-strategy endpoint clocks and published discrepancies", () => {
    expect(byPmid("41037308").reportedResults).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "relative-effect", analysis: "primary", groupBasis: "assigned-strategy",
        endpointDefinition: expect.stringContaining("From the last day of radiotherapy"),
        estimate: 0.46,
        sourceConflict: expect.objectContaining({ text: expect.stringContaining("0.50") }),
      }),
      expect.objectContaining({
        kind: "event-count",
        source: expect.objectContaining({ location: expect.stringContaining("eTable 5") }),
        groups: [
          expect.objectContaining({ events: 17 }),
          expect.objectContaining({ events: 23 }),
        ],
        sourceConflict: expect.objectContaining({ text: expect.stringContaining("25 events") }),
      }),
    ]));
    expect(byPmid("42255253").reportedResults).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "continuous-summary",
        endpointDefinition: expect.stringContaining("From randomization"),
        measureUnit: "years", timepoint: expect.stringContaining("3.63 years"),
        difference: expect.objectContaining({
          value: 0.132, confidenceInterval: { levelPercent: 95, lower: -0.073, upper: 0.337 },
        }),
        source: expect.objectContaining({ location: expect.stringContaining("S8"), url: expect.stringContaining("mmc1.docx") }),
        sourceConflict: expect.objectContaining({ text: expect.stringContaining("8.8") }),
      }),
    ]));
  });

  it("retains registry-randomized assessment and survival denominators", () => {
    const results = byPmid("41757352").reportedResults;
    expect(results).toEqual(expect.arrayContaining([
      expect.objectContaining({
        endpoint: "Worsening BOMC score from baseline", endpointType: "clinical",
        groups: [
          expect.objectContaining({ numerator: 8, denominator: 28 }),
          expect.objectContaining({ numerator: 11, denominator: 28 }),
        ],
      }),
      expect.objectContaining({
        kind: "relative-effect", endpoint: "Overall survival", group: "Enzalutamide",
        referenceGroup: "Abiraterone", estimate: 1.27,
        source: expect.objectContaining({ location: expect.stringContaining("Supplementary Table 2") }),
      }),
    ]));
  });

  it("keeps the second MAGNITUDE analysis and nonestimable gene effects attributable", () => {
    const first = byPmid("36952634");
    const update = byPmid("37399894");
    expect(update.trials).toContain("magnitude");
    expect(update.cohortOverlap).toEqual([expect.objectContaining({ paperId: first.id, nPatients: 423 })]);
    const chemo = update.reportedResults?.filter(r => "endpoint" in r && "subgroup" in r
      && r.endpoint.toLowerCase().includes("time to initiation of cytotoxic chemotherapy")
      && r.subgroup?.definition === "BRIP1 alteration");
    expect(chemo).toEqual([expect.objectContaining({
      kind: "observed-proportion",
      groups: [expect.objectContaining({ numerator: 2, denominator: 4 }), expect.objectContaining({ numerator: 0, denominator: 4 })],
      source: expect.objectContaining({ location: expect.stringContaining("Supplemental Table S5") }),
    })]);
  });

  it("keeps routine-care hazards and specimen observations scoped to their analyses", () => {
    expect(byPmid("41851476").reportedResults).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "relative-effect", groupBasis: "received-treatment", estimate: 0.78,
        model: expect.objectContaining({ name: expect.stringContaining("inverse probability") }),
        confidenceInterval: { lower: 0.57, upper: 1.06, levelPercent: 95 },
      }),
    ]));
    expect(byPmid("39255537").reportedResults).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "observed-proportion", endpoint: "Detected homozygous BRCA1/2 loss", analysisUnit: "specimens",
        groups: [expect.objectContaining({ numerator: 48, denominator: 1388 })],
      }),
    ]));
  });

  it("keeps one comparison's design off a platform trial's record", () => {
    const g = graph();
    expect((g.must("stampede") as { arms?: unknown[] }).arms).toBeUndefined();
    expect((byPmid("30355464") as { studyDesign?: { arms?: unknown[] } }).studyDesign?.arms?.length).toBe(2);
  });

  it("keeps paired management plans and model predictions distinct from observed clinical outcomes", () => {
    const management = byPmid("41198235").reportedResults;
    expect(management).toContainEqual(expect.objectContaining({
      kind: "observed-proportion", endpoint: "Discordant planned management with additional PSMA PET/CT information",
      groupBasis: "single-group", groups: [expect.objectContaining({ numerator: 66, denominator: 230 })],
    }));
    expect(management).toContainEqual(expect.objectContaining({
      kind: "diagnostic-accuracy", referenceStandard: "Prostatectomy histopathology",
      counts: { truePositive: 87, falseNegative: 10, falsePositive: 2, trueNegative: 2 },
    }));
    expect(byPmid("39262180").reportedResults).toContainEqual(expect.objectContaining({
      kind: "model-estimated-proportion", assessment: "3 years after prostatectomy",
      groups: [{ group: "SUVmax 4", estimatedPercent: 76 }, { group: "SUVmax 16", estimatedPercent: 61 }],
    }));
  });

  it("carries source-backed study methods through the public graph", () => {
    const depromp = byPmid("41198235");
    expect(depromp.studyDesign?.allocation).toMatchObject({
      method: "randomized", unitRandomized: "Assessor teams",
    });
    expect(depromp.endpoints).toContainEqual(expect.objectContaining({
      name: "Diagnostic accuracy for clinically significant prostate cancer",
      definition: "The clinically significant cancer threshold was Gleason score 7a or higher.",
    }));
    expect(byPmid("39262180").endpoints).toContainEqual(expect.objectContaining({
      name: "Biochemical recurrence-free survival",
      clockStart: "Radical prostatectomy",
      components: expect.arrayContaining(["Salvage or adjuvant treatment", "Death from another cause"]),
      stoppingRule: "Patients without a recorded event were censored at the last recorded PSA test.",
    }));
    const irstb = byPmid("37866028");
    expect(irstb.biomarkerDefinitions).toContainEqual(expect.objectContaining({
      method: expect.stringContaining("duplex digital PCR"),
      positivity: "Mean copy number greater than 2.01",
    }));
    expect(irstb.endpoints).toContainEqual(expect.objectContaining({
      name: "Overall survival by treatment line", clockStart: "Start of each treatment line",
    }));
    expect(byPmid("42941658").summary).toContain("slope fixed at one");
  });

  it("keeps published arm and threshold discrepancies on the affected estimates", () => {
    expect(byPmid("41349040").reportedResults).toContainEqual(expect.objectContaining({
      endpoint: "Time to resumption of any hormonal therapy after suspension", kind: "landmark-rate",
      subgroup: expect.objectContaining({ basis: "observed-outcome" }),
      groups: [expect.objectContaining({ group: "Enzalutamide monotherapy", percent: 5.6 }), expect.objectContaining({ percent: 7.8 })],
      sourceConflict: expect.objectContaining({ location: "Figure 2D, five-year labels and horizontal axis (transcribed)" }),
    }));
    expect(byPmid("40854410").reportedResults).toContainEqual(expect.objectContaining({
      endpoint: "Overall survival from six-month PSA landmark", kind: "relative-effect",
      groupBasis: "observed-outcome", nAnalysed: 678, estimate: 0.41,
      sourceConflict: expect.objectContaining({ location: "Figure 1F caption" }),
    }));
    expect(byPmid("37866028").reportedResults).toContainEqual(expect.objectContaining({
      endpoint: "First-line OS", kind: "relative-effect", group: "Plasma AR copy-number gain", estimate: 4.14,
      hypothesisTest: { pValue: 0.003 }, sourceConflict: expect.objectContaining({ text: expect.stringContaining("P = 0.03") }),
    }));
  });

  it("keeps calibration results on the model and cohort evaluated", () => {
    const result = byPmid("42941658").reportedResults?.find(
      r => r.kind === "model-calibration" && r.model === "Radtke-RC" && r.n === 97,
    );
    if (result?.kind !== "model-calibration") throw new Error("Expected calibration for the shared biopsy-naïve cohort");

    expect(result).toMatchObject({
      observedPercent: 35.1, meanPredictedPercent: 48.2,
      measures: [
        { measure: "observed-to-expected-ratio", estimate: 0.727 },
        { measure: "calibration-in-the-large", estimate: -0.657, confidenceInterval: { lower: -1.114, upper: -0.2 } },
        { measure: "calibration-slope", estimate: 1.217, confidenceInterval: { lower: 0.638, upper: 1.797 } },
      ],
    });
    expect(PaperResultSchema.safeParse({ ...result, measures: [result.measures[0], result.measures[0]] }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...result, measures: [{ ...result.measures[0], estimate: -0.01 }] }).success).toBe(false);
  });

  it("keeps an inestimable confidence bound and the corrected ERSPC endpoint", () => {
    expect(byPmid("40680993").reportedResults).toContainEqual(expect.objectContaining({
      kind: "median-time-to-event", endpoint: "Soft tissue progression",
      groups: expect.arrayContaining([expect.objectContaining({
        median: 19.65, confidenceInterval: { levelPercent: 95, lower: 14.49, upper: "not-estimable" },
      })]),
    }));
    expect(byPmid("41160819").reportedResults).toContainEqual(expect.objectContaining({
      kind: "relative-effect", endpoint: "Prostate cancer mortality at 23 years", measure: "rate-ratio", estimate: 0.87,
      context: expect.objectContaining({
        text: "Poisson regression analysis was used to calculate the rate ratios (ratio of incidence per person-year) of prostate cancer diagnosis and death from prostate cancer in the study groups.",
      }),
    }));
    expect(byPmid("41160819").reportedResults).toContainEqual(expect.objectContaining({
      kind: "continuous-summary", endpoint: "Absolute reduction in prostate cancer mortality at 23 years",
      difference: expect.objectContaining({ confidenceInterval: { levelPercent: 95, lower: 0.11, upper: 0.33 } }),
      sourceConflict: expect.objectContaining({
        location: "Results, Prostate Cancer Mortality, right column, p. 1673",
        text: expect.stringContaining("0.10 to 0.34"),
      }),
    }));
    expect(byPmid("41160819").reportedResults).toContainEqual(expect.objectContaining({
      kind: "landmark-rate", endpoint: "Prostate cancer mortality after the active screening phase",
      landmark: { value: 12, unit: "years" },
      sourceConflict: expect.objectContaining({
        location: "NEJM correction, DOI 10.1056/NEJMx250018, p. 1144",
        text: "the cumulative prostate cancer incidence among men without a diagnosis",
      }),
    }));
  });

  it("keeps the registry's written inestimable median and its numeric lower bound", () => {
    const result = byPmid("36353661").reportedResults?.find(
      r => r.kind === "median-time-to-event" && r.endpoint === "Overall survival",
    );
    if (result?.kind !== "median-time-to-event") throw new Error("Expected the registry overall survival comparison");

    expect(result.groups).toHaveLength(7);
    expect(result.groups).toContainEqual({
      group: "Docetaxel then abiraterone plus prednisone", n: 191, median: "not-estimable",
      confidenceInterval: { levelPercent: 95, lower: 31.4, upper: "not-estimable" },
    });
    expect(result.groups.flatMap(g => g.confidenceInterval?.upper === "not-estimable" ? [g.confidenceInterval.lower] : [])).toEqual([
      26.7, 17.1, 31.4, 20,
    ]);
  });

  it("distinguishes the PSMAfore dry-mouth safety topic from its individual term", () => {
    const tables = byPmid("40680993").reportedResults?.filter(
      r => r.kind === "adverse-event-table" && r.source.location?.startsWith("Table 3,"),
    );
    expect(tables).toHaveLength(2);
    expect(tables).toMatchObject([138, 2].map((groupedCount, index) => ({
      context: { location: "Table 3, safety-topic grouping footnote" },
      events: expect.arrayContaining([
        expect.objectContaining({
          term: "Dry mouth (grouped safety topic)",
          counts: expect.arrayContaining([{ group: "177Lu-PSMA-617", n: groupedCount, percent: index === 0 ? 60.8 : 0.9 }]),
        }),
        expect.objectContaining({
          term: "Dry mouth (individual term)",
          counts: expect.arrayContaining([{ group: "177Lu-PSMA-617", n: index === 0 ? 135 : 2, percent: index === 0 ? 59.5 : 0.9 }]),
        }),
      ]),
    })));
  });

  it("keeps the PSMAfore interim estimates on their prespecified event definitions", () => {
    const results = byPmid("40680993").reportedResults;
    expect(results).toContainEqual(expect.objectContaining({
      kind: "relative-effect", endpoint: "Soft tissue progression", estimate: 0.34,
      endpointDefinition: expect.stringContaining("excludes death as an event"),
      source: expect.objectContaining({ location: expect.stringContaining("Supplementary Figure S2") }),
      sourceConflict: expect.objectContaining({ location: "ClinicalTrials.gov NCT04689828, registered TTSTP time frame" }),
    }));
    expect(results).toContainEqual(expect.objectContaining({
      kind: "relative-effect", endpoint: "First subsequent chemotherapy or death", estimate: 1.07,
      source: expect.objectContaining({ location: expect.stringContaining("Supplementary Figure S4") }),
      context: expect.objectContaining({ location: "Public statistical analysis plan amendment 5.0, section 2.7.1, p. 41" }),
    }));
  });

  it("links AMPLITUDE regulator results directly and preserves the two models", () => {
    const report = "https://www.ema.europa.eu/en/documents/variation-report/akeega-vr-0000282377-epar-assessment-report-variation_en.pdf#page=83";
    const paper = byPmid("41057655");
    const regulatoryResults = paper.reportedResults?.filter(r => r.source.location?.startsWith("EMA Akeega variation assessment"));

    expect(regulatoryResults).toHaveLength(116);
    expect(new Set(regulatoryResults?.map(r => r.source.url))).toEqual(new Set([report]));
    expect(paper.links).toContainEqual(expect.objectContaining({ url: report }));
    expect(regulatoryResults).toContainEqual(expect.objectContaining({
      kind: "relative-effect", endpoint: "Radiographic progression-free survival by investigator",
      subgroup: expect.objectContaining({ basis: "measured-characteristic", definition: "Single BRCA2 alteration" }),
      estimate: 0.493, confidenceInterval: { levelPercent: 95, lower: 0.341, upper: 0.714 },
      model: expect.objectContaining({ stratifiedBy: ["Disease volume (high versus low)"] }),
      source: expect.objectContaining({ location: expect.stringContaining("Table 60") }),
    }));
    expect(regulatoryResults).toContainEqual(expect.objectContaining({
      kind: "relative-effect", endpoint: "Time to symptomatic progression", estimate: 0.491,
      subgroup: expect.objectContaining({ definition: "CHEK2+" }),
      model: { type: "cox", name: "Nonstratified proportional hazards model" },
      source: expect.objectContaining({ location: expect.stringContaining("Table 61") }),
    }));

    const rad51b = regulatoryResults?.filter(r => r.source.location?.includes("RAD51B"));
    expect(rad51b).toHaveLength(3);
    const bothBoundsUnavailable = { lower: "not-estimable", upper: "not-estimable" };
    expect(rad51b).toContainEqual(expect.objectContaining({
      kind: "median-time-to-event",
      groups: [
        expect.objectContaining({ n: 4, median: "not-estimable", confidenceInterval: expect.objectContaining(bothBoundsUnavailable) }),
        expect.objectContaining({ n: 5, median: "not-estimable", confidenceInterval: expect.objectContaining(bothBoundsUnavailable) }),
      ],
    }));
    expect(rad51b?.every(r => r.kind === "median-time-to-event")).toBe(true);
    const result = regulatoryResults?.[0];
    expect(PaperResultSchema.safeParse({ ...result, source: { ...result?.source, url: "file:///tmp/report.pdf" } }).success).toBe(false);
  });

  it("keeps the AMPLITUDE dossier's observed scores and independent deterioration tests distinct", () => {
    const results = byPmid("41057655").reportedResults;
    const observed = results?.filter(r => r.kind === "continuous-summary" &&
      r.source.location?.startsWith("Janssen Module 4 A, Table 4-57"));
    expect(observed).toHaveLength(34);
    expect(observed).toContainEqual(expect.objectContaining({
      timepoint: "Cycle 1 (baseline)",
      subgroup: expect.objectContaining({ definition: expect.stringContaining("high-risk BRCA1/2 subgroup") }),
      groups: [
        expect.objectContaining({ n: 58, summary: { statistic: "mean", value: 117.88, spread: { type: "sd", value: 21.94 } } }),
        expect.objectContaining({ n: 50, summary: { statistic: "mean", value: 115.04, spread: { type: "sd", value: 20.43 } } }),
      ],
      source: expect.objectContaining({ decimalSeparator: ",", text: expect.stringContaining("117,88") }),
    }));
    expect(observed).toContainEqual(expect.objectContaining({
      timepoint: "Cycle 57",
      groups: [
        expect.objectContaining({ n: 1, summary: { statistic: "mean", value: 144 } }),
        expect.objectContaining({ n: 1, summary: { statistic: "mean", value: 130 } }),
      ],
    }));
    const endpoint = "First deterioration in FACT-P total score";
    expect(results).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: "relative-effect", endpoint, measure: "hazard-ratio", estimate: 0.65,
        hypothesisTest: { pValue: 0.1798 },
        source: expect.objectContaining({ location: "Janssen Module 4 A, Table 4-58, p. 216" }),
      }),
      expect.objectContaining({
        kind: "comparison-test", endpoint,
        hypothesisTest: { pValue: 0.177, test: "Log-rank test stratified by disease volume" },
        source: expect.objectContaining({ location: expect.stringContaining("IQWiG assessment") }),
      }),
    ]));
  });

  it("accepts a nonestimable lower bound only on a median time-to-event interval", () => {
    const results = byPmid("41057655").reportedResults;
    const survival = results?.find(r =>
      r.kind === "median-time-to-event" && r.endpoint === "Overall survival" && r.subgroup?.definition === "Single CDK12 alteration",
    );
    if (survival?.kind !== "median-time-to-event") throw new Error("Expected the EMA CDK12 survival comparison");

    const [niraparib, placebo] = survival.groups;
    expect(placebo.confidenceInterval).toEqual({ levelPercent: 95, lower: 25.63, upper: 43.73 });
    const lowerUnavailable = { levelPercent: 95, lower: "not-estimable", upper: 43.73 };
    expect(PaperResultSchema.safeParse({
      ...survival, groups: [niraparib, { ...placebo, confidenceInterval: lowerUnavailable }],
    }).success).toBe(true);

    const hazardRatio = results?.find(r =>
      r.kind === "relative-effect" && r.endpoint === "Overall survival" && r.subgroup?.definition === "Single CDK12 alteration",
    );
    expect(hazardRatio?.kind).toBe("relative-effect");
    expect(PaperResultSchema.safeParse({ ...hazardRatio, confidenceInterval: lowerUnavailable }).success).toBe(false);
  });

  it("keeps two MIRAGE interaction bounds without turning them into exact p-values", () => {
    const bounds = byPmid("36633877").reportedResults?.filter(r => r.kind === "interaction-test");
    expect(bounds?.map(r => [r.modifier, r.hypothesisTest.relation, r.hypothesisTest.pValue])).toEqual([
      ["Baseline International Prostate Symptom Score", "greater-than", 0.1],
      ["Baseline prostate volume", "greater-than", 0.1],
    ]);
  });

  it("keeps the OSPREY post-hoc accuracy estimate and interval on their printed scales", () => {
    const results = byPmid("33634707").reportedResults;
    const postHoc = results?.find(r => r.kind === "diagnostic-accuracy" && r.subgroup?.prespecified === false);
    expect(postHoc).toMatchObject({
      source: { location: "Figure 3 (printed labels, transcribed)" },
      measures: expect.arrayContaining([
        { measure: "sensitivity", percent: 60, confidenceIntervalProportion: { lower: 0.44, upper: 0.76 } },
      ]),
    });
  });

  it("preserves the printed response risk ratios from both niraparib trials", () => {
    const risks = (pmid: string) => byPmid(pmid).reportedResults?.filter(
      r => r.kind === "relative-effect" && r.measure === "risk-ratio",
    );
    expect(risks("36952634")).toMatchObject([
      { endpoint: "Objective response", estimate: 2.13 },
      { endpoint: "Objective response", estimate: 1.86 },
    ]);
    const amplitudeJournalRatios = risks("41057655")?.filter(r => r.source.location?.startsWith("Extended Data Table 3"));
    expect(amplitudeJournalRatios).toHaveLength(6);
    expect(amplitudeJournalRatios).toContainEqual(expect.objectContaining({
      endpoint: "Objective response", estimate: 0.97,
      confidenceInterval: { levelPercent: 95, lower: 0.83, upper: 1.15 },
    }));
  });

  it("retains all three ProtecT baseline mental-health means and the printed typography", () => {
    const result = byPmid("27415448").reportedResults?.find(
      r => r.kind === "continuous-summary" && r.endpoint === "Baseline SF-12 mental health score",
    );
    expect(result).toMatchObject({
      groups: [
        { group: "Active monitoring", summary: { statistic: "mean", value: 53.4 } },
        { summary: { statistic: "mean", value: 54.5 } },
        { summary: { statistic: "mean", value: 53.9 } },
      ],
    });
    expect(result?.source.text).toContain("53. 4 (8.2)");
  });

  it("keeps PRECISION's randomized diagnostic strategies and analysis populations distinct", () => {
    const paper = byPmid("29552975");
    const detection = paper.reportedResults?.filter(
      r => r.kind === "observed-proportion" && r.endpoint === "Detection of clinically significant prostate cancer",
    );
    expect(paper.id).toBe("paper-precision-mri-targeted-biopsy-nejm-2018");
    expect(detection).toMatchObject([
      { analysisSet: "intention-to-treat", groupBasis: "assigned-strategy", groups: [{ denominator: 252 }, { denominator: 248 }] },
      { analysisSet: "modified-intention-to-treat", groups: [{ denominator: 245 }, { denominator: 235 }] },
      { analysisSet: "per-protocol", groups: [{ denominator: 235 }, { denominator: 227 }] },
    ]);
  });

  it("separates the STAMPEDE quality-of-life estimands and retains the 91-month survival horizon", () => {
    const results = byPmid("35671327").reportedResults;
    const qualityOfLife = results?.filter(r => r.kind === "continuous-summary" && r.endpoint.startsWith("Global quality of life"));
    expect(qualityOfLife).toMatchObject([
      { endpoint: "Global quality of life, among survivors", difference: { value: -0.8 } },
      { endpoint: "Global quality of life, death assigned zero", difference: { value: 1.3 } },
    ]);
    expect(results).toContainEqual(expect.objectContaining({
      kind: "restricted-mean-time",
      endpoint: "Overall survival",
      subgroup: expect.objectContaining({ definition: "Low metastatic burden" }),
      restriction: { value: 91, unit: "months" },
    }));
  });

  it("separates the STAMPEDE cause-specific and competing-risk results", () => {
    const results = byPmid("35671327").reportedResults;
    const causeSpecific = results?.find(
      r => r.kind === "relative-effect" && r.endpoint === "Prostate cancer-specific survival" && !r.subgroup,
    );
    expect(causeSpecific).toMatchObject({ estimate: 0.92, model: { type: "cox" } });
    const subdistribution = results?.filter(
      r => r.kind === "relative-effect" && r.model?.type === "fine-gray",
    );
    expect(subdistribution).toMatchObject([
      { estimate: 0.93, endpointDefinition: expect.stringContaining("non-prostate cancer death") },
      { estimate: 0.66, subgroup: { definition: "Low metastatic burden" } },
      { estimate: 1.11, subgroup: { definition: "High metastatic burden" } },
    ]);
    const interactions = results?.filter(r => r.kind === "interaction-test");
    expect(interactions?.map(r => r.hypothesisTest.pValue)).toEqual([
      0.00005, 0.0000977, 0.00035, 0.0000314, 2.53e-6, 0.088, 0.732,
    ]);
    // PMC9173627, Table 2 footnote: 10<sup>−6</sup>. The JATS reader
    // preserves the exponent with a caret so it cannot read as subtraction.
    expect(interactions?.[4].source.text).toBe("LIFS interaction p < 0.001 [p = 2.53 × 10^−6]");
    expect(interactions?.slice(5)).toMatchObject([
      { modifier: "Radiotherapy schedule nominated before randomization" },
      {
        modifier: "Radiotherapy schedule nominated before randomization",
        groupBasis: "assigned-treatment",
        subgroup: { definition: "Low metastatic burden" },
      },
    ]);
  });

  it("retains the ProtecT biopsy-label and MOMENTUM completion-count discrepancies", () => {
    const protect = byPmid("41896701").reportedResults?.find(
      r => r.kind === "diagnostic-accuracy" && r.source.location === "Supplementary Table 4",
    );
    expect(protect).toMatchObject({
      test: "Systematic prostate biopsy",
      counts: { truePositive: 9, falsePositive: 7, trueNegative: 95, falseNegative: 8 },
      sourceConflict: { text: expect.stringContaining("targeted biopsy") },
    });
    const momentum = byPmid("38440792").reportedResults?.find(
      r => r.kind === "observed-proportion" && r.endpoint === "EQ-5D-5L questionnaire completion",
    );
    expect(momentum).toMatchObject({
      groups: [{ denominator: 47, numerator: 10 }],
      sourceConflict: { text: expect.stringContaining("n = 21") },
    });
  });

  it("distinguishes the observed and imputed VISION skeletal-event correlations", () => {
    const correlations = byPmid("39031642").reportedResults?.filter(r => r.kind === "correlation");
    expect(correlations).toMatchObject([
      { population: expect.stringContaining("observed data"), value: 0.8, source: { location: expect.stringContaining("Figure 3A") } },
      { population: expect.stringContaining("imputed data"), value: 0.3, source: { location: expect.stringContaining("Figure 3B") } },
    ]);
  });

  it("keeps PACE-B cumulative toxicity distinct from visit prevalence", () => {
    const results = byPmid("39413377").reportedResults;
    expect(results).toContainEqual(expect.objectContaining({
      kind: "observed-proportion",
      endpoint: "RTOG genitourinary toxicity",
      assessment: "At the 5-year visit",
      analysisSet: "as-treated",
      groups: [
        { group: "Five-fraction stereotactic body radiotherapy", numerator: 26, denominator: 355 },
        { group: "Conventional or moderately hypofractionated radiotherapy", numerator: 16, denominator: 355 },
      ],
    }));
    const cumulative = results?.find(
      r => r.kind === "landmark-rate" && r.endpoint === "RTOG grade 2 or higher genitourinary toxicity",
    );
    expect(cumulative).toMatchObject({
      landmark: { value: 5, unit: "years" },
      estimand: "cumulative-incidence",
      groups: [{ percent: 26.9 }, { percent: 18.3 }],
    });
  });

  it("distinguishes PACE-A randomized assignment from sensitivity analyses by treatment received", () => {
    const results = byPmid("39266383").reportedResults;
    const randomized = results?.find(r => r.source.location === "Supplementary Table S8A");
    expect(randomized).toMatchObject({
      kind: "categorical-distribution",
      groupBasis: "assigned-treatment",
      groups: [
        { denominator: 60, counts: expect.arrayContaining([{ category: "Missing", n: 27 }]) },
        { denominator: 63 },
      ],
      sourceConflict: { text: expect.stringContaining("Total (28 and 17)") },
    });
    const replacement = results?.find(r => r.source.location === "Supplementary Table S9A");
    expect(replacement).toMatchObject({
      kind: "categorical-distribution",
      groupBasis: "received-treatment",
      groups: [{ denominator: 36 }, { denominator: 50 }],
    });
  });

  it("preserves the two PACE-B EPIC statistics on the five-year available cases", () => {
    const results = byPmid("39413377").reportedResults?.filter(
      r => r.kind === "continuous-summary" && r.source.location === "Supplementary Appendix S12, Urinary incontinence, 5 years (printed p. 19)",
    );
    expect(results).toMatchObject([
      {
        groupBasis: "received-treatment",
        timepoint: "5 years",
        groups: [{ n: 241, summary: { statistic: "median", value: 100 } }, { n: 246, summary: { value: 96.9 } }],
      },
      {
        timepoint: "5 years",
        groups: [{ n: 241, summary: { statistic: "mean", value: 86.8 } }, { n: 246, summary: { value: 84.4 } }],
      },
    ]);
  });

  it("retains PRESTO's printed interim P-value discrepancy", () => {
    const ratios = byPmid("38261983").reportedResults?.filter(
      r => r.kind === "relative-effect" && r.analysis === "interim",
    );
    expect(ratios).toMatchObject([
      { estimate: 0.52, hypothesisTest: { pValue: 0.00047 } },
      {
        estimate: 0.48,
        hypothesisTest: { pValue: 0.00008, prespecifiedAlpha: 0.000632 },
        sourceConflict: { location: "Figure 2B caption", text: expect.stringContaining("P = .0008") },
      },
    ]);
  });

  it("keeps randomized TheraP survival and the observational PET eligibility comparison separate", () => {
    const means = byPmid("38043558").reportedResults?.filter(r => r.kind === "restricted-mean-time");
    expect(means).toMatchObject([
      {
        groupBasis: "assigned-treatment",
        endpoint: "Overall survival",
        restriction: { value: 36, unit: "months" },
        difference: { value: -0.5 },
      },
      {
        groupBasis: "assigned-treatment",
        endpoint: "Progression-free survival",
        restriction: { value: 24, unit: "months" },
        difference: { value: 2.1 },
      },
      {
        groupBasis: "measured-characteristic",
        endpoint: "Overall survival",
        restriction: { value: 31.3, unit: "months" },
        difference: { value: 7.8 },
      },
    ]);
  });
});
