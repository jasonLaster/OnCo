import { describe, expect, it } from "vitest";
import { METRIC_DEFS, health } from "./health";

/**
 * Denominator drift: a percentage gauge silently changes its meaning when the population it divides by grows.
 *
 * On 23 and 24 September 2026 the corpus went from about 12,400 records to 18,160 in a day (five deep cancer dives,
 * 99 new subtype pages, a 1,447-gene catalogue layer, hundreds of papers, thousands of registry trials). Eleven
 * gauges fell below target overnight, and for four of them nothing had got worse: `target-prevalence` read 11 per
 * cent because 1,442 catalogue genes with no medicine attached had joined the 232 targets the gauge was written for,
 * and `cancer-depth` read 71 per cent because 99 pages written deliberately thin ("treated as its parent") were
 * being counted as shallow. The dashboard degraded quietly and the numbers were read as a data gap for two days.
 *
 * So each gauge's denominator is recorded here with the label that was true of it. The test fails when a denominator
 * moves by more than MAX_DRIFT and the label has not changed, which is the exact shape of that failure: more records,
 * same claim about what is being counted. Two ways out, and the choice is the point of the test:
 *
 *   - the new records are the kind the gauge asks about: update the row's `total` and say so in the commit;
 *   - they are not: change the check so it counts the right population, restate `label` to say plainly what it
 *     counts and what it leaves out, and update the row.
 *
 * Never lower `target` to make a gauge pass. A target is a promise about the corpus; the denominator is a fact
 * about it. Only one of the two is allowed to move to settle an argument.
 *
 * Labels are compared as MetricDef.label, without the parenthesised note health() appends: the note carries live
 * counts and changes on every data commit.
 */

/** How far a denominator may move before the gauge has to restate what it counts. */
const MAX_DRIFT = 0.2;

/** Recorded 2026-09-25, after the gauge review that followed the 12,400-to-18,160 growth. */
const RECORDED: Array<{ id: string; total: number; label: string }> = [
  // 22 December 2026 review of the twelve rows that had drifted. The all-record gauges (sources, backlinks, orphans, tldr,
  // summary, stale, reviewed, simple, translations, provenance) ask about every record, so the trial and paper records
  // ingested since 4 November belong in them: 22,343 to 28,197, and 21,770 to 28,177 where a gauge leaves some kinds out.
  // trial-outcomes, 1,545 to 1,909: finished trials from the registry ingests, the kind it asks about. citations, 3,951 to
  // 5,455: papers behind the December evidence pools, each a paper record with reported results. No label or target changed.
  // 4 November 2026, census fill rounds: the corpus grew to 22,343 records (hospices, coalitions, scoring systems, complementary
  // products, hereditary syndromes, screening, registries, laws), 900 technologies with drawings and 3,154 organisations. These are
  // the kinds each gauge asks about, so the denominators grow; no target changed.
  { id: "sources", total: 28197, label: "Records with a primary source" },
  { id: "backlinks", total: 28177, label: "Records with three or more relations" },
  { id: "orphans", total: 28177, label: "Records something links to" },
  { id: "tldr", total: 28197, label: "TL;DRs that are full sentences" },
  { id: "summary", total: 28197, label: "Summaries of 300 characters or more" },
  { id: "cancer-depth", total: 453, label: "Cancers that reach a deep dive, their own or the parent's" },
  // 11 November 2026: the supportive care gap round (src/data/supportive-care-gaps-2026-11.ts) added 43 medicines used in cancer
  // care (anticoagulants, antiemetics, opioids, antibiotics, anaesthetics). They are approved products, the kind these gauges ask
  // about, so the denominators grow with them; no target changed.
  { id: "regional-approvals", total: 557, label: "Approved products with regional rows" },
  // 1,080 to 1,442 on 3 November 2026: 282 company pipeline products (src/data/company-pipeline-gap.ts, gap audit class 5)
  // and earlier rounds. They are products, the kind both product gauges ask about, so the denominators move with them.
  // 11 November 2026: the supportive care gap round (src/data/supportive-care-gaps-2026-11.ts) added 43 medicines used in cancer
  // care (anticoagulants, antiemetics, opioids, antibiotics, anaesthetics). They are approved products, the kind these gauges ask
  // about, so the denominators grow with them; no target changed.
  { id: "molecules", total: 1746, label: "Products with a molecule or an explained placeholder" },
  // 591 to 710 on 2 October 2026: the two Recovery and Rejuvenation rounds added 119 technology records. They
  // are the kind this gauge asks about, and almost none has a drawing of its own; they borrow one through
  // SCHEMATIC_ALIAS. So the denominator grows and the score falls, which is the true reading. The alternative,
  // excluding them, would have been the gauge flattering itself.
  { id: "schematics", total: 900, label: "Technologies with a specific schematic" },
  { id: "target-prevalence", total: 1674, label: "Targets with sourced prevalence, or with no medicine aimed at them" },
  // 1,003 to 1,223 on 19 October 2026: the registry status pass that day moved trials the registry calls completed,
  // terminated or withdrawn out of "recruiting" and "active", and the registry ingests since 25 September added
  // finished trials. A finished trial is exactly what this gauge asks about, so the denominator grows.
  // 1,223 to 1,545 on 30 November 2026: the registry rounds of November and the DIPG deep dive, whose census of every
  // interventional trial in diffuse intrinsic pontine glioma added completed, negative and stopped trials. A finished trial
  // is exactly what this gauge asks about, so the denominator grows; no target changed.
  { id: "trial-outcomes", total: 1909, label: "Trials with structured outcomes, or with no results in public" },
  // 700 to 1,033 on 4 November 2026: the institution gap round added records for the cancer charities, academic
  // centres, children's hospitals and national cancer societies on seven outside registers (IRS, Charity Commission,
  // AACI, Children's Oncology Group, National Cancer Grid, Japan's health ministry, UICC). Each is an institution page
  // that should name the people who lead or work there, the kind this gauge asks about, so the denominator grows and
  // the score falls, which is the true reading.
  // 1,033 to 1,330 on 4 November 2026: the census fill rounds (hospices, helplines, registries, biobanks, payers) and
  // the country deep dives of waves 3 and 4 added the registries, ministries, insurers, regulators, assessment bodies
  // and cancer centres each country page rests on. Each is an institution page that should name the people who lead
  // it, the kind this gauge asks about, so the denominator grows and the score falls.
  // 1,330 to 1,743 on 12 November 2026: the institutions for the countries that held fewer than three
  // (src/data/institutions/countries-2026-11-*.ts: national cancer centres, radiotherapy centres, registries, regulators
  // and payers) and the Newsweek 2026 ranked hospitals OnCo did not hold. Each is an institution page that should name
  // the people who lead it, the kind this gauge asks about, so the denominator grows and the score falls; no target changed.
  // 1,743 to 2,074 on 12 November 2026: the country deep dives of waves 5 to 12 (80 countries, PR #395) merged with
  // main, adding the registries, ministries, insurers, regulators and cancer centres each page rests on. Each is an
  // institution page that should name the people who lead it, the kind this gauge asks about, so the denominator
  // grows and the score falls; no target changed.
  { id: "institution-people", total: 2074, label: "Institutions with people" },
  { id: "people-papers", total: 1567, label: "People with papers, or in a role that produces none" },
  // 45 to 55 on 4 November 2026: the rejuvenation front's agenda bottlenecks and, last, the residual disease bottleneck
  // (src/data/spikes/breast-residual-subclones.ts). Each is a bottleneck that ideas are meant to attack, the kind this
  // gauge asks about, so the denominator moves with them.
  { id: "bottleneck-ideas", total: 55, label: "Bottlenecks with ten or more ideas" },
  // 16 November 2026: the recorded 1,317 had fallen behind. The live count on the merged tree is 1,685, after
  // glossary additions already on main and a contributor's teaching concepts (pull requests 418, 420 and the data
  // of 375, which alone add 184 terms). All are glossary terms, the population this gauge asks about. The row
  // records the live population; the label, completeness target and drift threshold are unchanged.
  // 1,685 to 2,101 on 12 December 2026: the rare-disease pages (src/data/rare/generated), each a term record, and the
  // glossary rounds since. A reader of a rare disease wants the long version as much as for any term, so they are the
  // population this gauge asks about; their lookups come with the next scripts/fetch-term-wikipedia.ts run.
  { id: "term-wikipedia", total: 2101, label: "Terms with a Wikipedia link, or checked and found to have none" },
  { id: "stale", total: 28197, label: "Records checked in the last 60 days" },
  { id: "kind-size", total: 18, label: "Open kinds with 25 or more records" },
  { id: "reviewed", total: 28177, label: "Records a named human reviewer has signed off" },
  { id: "simple", total: 28197, label: "Records with a simple explanation" },
  { id: "translations", total: 28197, label: "Records with a TL;DR in all eight languages" },
  { id: "provenance", total: 28197, label: "Records with git provenance" },
  // 3,798 to 4,561 on 4 November 2026: the 282 pipeline products and 14 targets released with the lighter engine pages,
  // and the drugs added by the startup monitors and the coverage lists. They are drugs and targets, which is what this
  // gauge asks about, so the denominator grows; their Europe PMC snapshots come with the next fetch:research run.
  { id: "papers-snapshot", total: 4561, label: "Drugs, targets, cancers and technologies with a Europe PMC snapshot" },
  // 2,419 to 3,094 on 11 November 2026: the papers behind the country deep dives (registry reports, screening and
  // survival studies) and the rounds since the last recording. They are key papers, the kind this gauge asks about,
  // so the denominator grows; their counts come from the Europe PMC fetch run in the same change.
  // 3,094 to 3,951 on 11 December 2026: the papers curated for the 33 structured clinical reasoning slices, the
  // article-ingestion backfills and the full-text evidence rounds. All are key papers, the population this gauge asks
  // about, so the denominator grows; the label, target and drift threshold are unchanged.
  { id: "citations", total: 5455, label: "Key papers with a citation count" },
  // 11 November 2026: the supportive care gap round (src/data/supportive-care-gaps-2026-11.ts) added 43 medicines used in cancer
  // care (anticoagulants, antiemetics, opioids, antibiotics, anaesthetics). They are approved products, the kind these gauges ask
  // about, so the denominators grow with them; no target changed.
  { id: "trials-snapshot", total: 1746, label: "Products with a ClinicalTrials.gov snapshot" },
  // 2,078 to 2,563 on 4 November 2026: the company rounds since the last recording, ending with the 83 companies the
  // startup monitors found (SEC filings, orphan designations, NCI SBIR awards). Companies are exactly what this gauge
  // asks about, so the denominator grows; their logos are fetched in the same change.
  // 3,154 to 3,675 on 12 November 2026: the institutions for the countries that held fewer than three
  // (src/data/institutions/countries-2026-11-*.ts) and the Newsweek 2026 ranked hospitals OnCo did not hold. They are
  // institutions, the kind this gauge asks about, so the denominator grows; no target changed.
  // 3,675 to 4,007 on 12 November 2026: the institutions of the 80 country deep dives (PR #395) merged with main.
  // They are institutions, the kind this gauge asks about, so the denominator grows; no target changed.
  { id: "logos", total: 4007, label: "Companies, institutions and collections with a logo" },
  { id: "completeness", total: 22, label: "External denominators at least half covered" },
];

const recorded = new Map(RECORDED.map((r) => [r.id, r]));
const drift = (live: number, was: number) => (was === 0 ? (live === 0 ? 0 : 1) : Math.abs(live - was) / was);
const pct = (d: number) => `${Math.round(d * 1000) / 10}%`;

describe("health gauge denominators", () => {
  const live = health();

  it("records every gauge, and no gauge that has gone", () => {
    const liveIds = live.map((m) => m.id).sort();
    const rows = RECORDED.map((r) => r.id).sort();
    expect(rows, "add a row to RECORDED for a new gauge, and delete the row for a gauge that has gone").toEqual(liveIds);
  });

  it("no denominator has drifted more than a fifth while the label still claims the old population", () => {
    const drifted = live.flatMap((m) => {
      const was = recorded.get(m.id);
      const def = METRIC_DEFS.find((d) => d.id === m.id);
      if (!was || !def || def.label !== was.label) return [];
      const d = drift(m.total, was.total);
      return d > MAX_DRIFT ? [`${m.id}: ${was.total.toLocaleString("en-GB")} to ${m.total.toLocaleString("en-GB")} (${pct(d)}), label unchanged: "${was.label}"`] : [];
    });
    expect(drifted, `the population these gauges divide by has moved by more than ${pct(MAX_DRIFT)} and their labels still describe the old one. For each, decide whether the new records are the kind the gauge asks about. If they are, update its row in RECORDED. If they are not, fix the check and restate the label to say what it counts and what it excludes, then update the row. Do not lower the target:\n  ${drifted.join("\n  ")}`).toEqual([]);
  });

  it("a restated label comes with a refreshed denominator", () => {
    const stale = METRIC_DEFS.flatMap((d) => {
      const was = recorded.get(d.id);
      if (!was || d.label === was.label) return [];
      const m = live.find((x) => x.id === d.id);
      return [`${d.id}: label is now "${d.label}", RECORDED still says "${was.label}"${m ? ` (denominator ${m.total.toLocaleString("en-GB")}, recorded ${was.total.toLocaleString("en-GB")})` : ""}`];
    });
    expect(stale, `these gauges have been restated without updating RECORDED, so the drift check has nothing true to compare against. Copy the new label and the current denominator into the row:\n  ${stale.join("\n  ")}`).toEqual([]);
  });
});
