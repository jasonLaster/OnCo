/** npx tsx scripts/reasoning/source-inventory.ts --summary [--specialty GI] [--unread-queue 20] [--json] */
import { parseArgs } from "node:util";
import { paperResults } from "../../src/data/paper-results";
import { papersFulltext202612 } from "../../src/data/papers-fulltext-2026-12";
import { colorectalPaperSupplements, papersFulltextColorectal } from "../../src/data/papers-fulltext-colorectal";
import { papersFulltextOvarian202612 } from "../../src/data/papers-fulltext-ovarian-2026-12";
import { lungReviews } from "../../src/data/fulltext-reviews-lung";
import { prostateFulltextPapers } from "../../src/data/prostate-fulltext";
import prostateReadings from "../../src/data/prostate-fulltext-readings.json";
import { papersIngestionPilot202612 } from "../../src/data/papers-ingestion-pilot-2026-12";
import { papersLandmark202612 } from "../../src/data/papers-landmark-2026-12";
import { papersWatch202611 } from "../../src/data/papers-watch-2026-11";
import { papersSocWave } from "../../src/data/papers-soc-wave";
import ovarian from "../../src/data/fulltext-ovarian-facts.json";
import snapshots from "../../src/data/recheck/source-snapshots.json";
import { argumentData, argumentGraph, decisionModels } from "../../src/data/reasoning";
import { enrolmentEnvelopesWave16 } from "../../src/data/reasoning/enrolment-envelopes-wave16";
import { graph } from "../../src/lib/graph";
import { envelopeNumberGrounding } from "../../src/lib/reasoning/enrolment-envelope";
import { criteria, samplingGroups, sourceInventory, type InventoryEnvelope, type InventoryInput } from "../../src/lib/reasoning/source-inventory";
import { trialsOfResult } from "../../src/lib/reasoning/trial-outcomes";

function corpus(): InventoryInput {
  const g = graph();
  const args = argumentGraph();
  const resultTrials = new Map([...args.results.keys()].map(id => [id, trialsOfResult(args, id)]));
  // Same denominator and registry as eval-v10-clinical-rigor. Include the
  // premises of claims for, against and uncertain about an option.
  const claims = new Set(decisionModels.flatMap(m => m.options.flatMap(o =>
    [...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim).concat(o.uncertainties))));
  const decisionTrials = new Set<string>();
  for (const id of claims) for (const key of [id, ...args.premisesOf(id)]) {
    for (const line of args.claims.get(key)!.evidence) {
      if (line.result) for (const trial of resultTrials.get(line.result) ?? []) decisionTrials.add(trial);
    }
  }
  const protocols = new Map<string, InventoryEnvelope[]>();
  for (const { trial, envelope } of args.cohorts.values()) {
    if (trial && envelope && !envelopeNumberGrounding(envelope).length) {
      protocols.set(trial, [...protocols.get(trial) ?? [], envelope]);
    }
  }
  for (const row of enrolmentEnvelopesWave16) {
    const trial = args.cohorts.get(row.cohortId)?.trial;
    if (!trial) continue;
    const t = g.get(trial);
    if (t?.kind !== "trial" || !(t.nct === row.nctId || t.participation?.some(p => p.nct === row.nctId))) continue;
    protocols.set(trial, [...protocols.get(trial) ?? [], row]);
  }
  const registered = new Map<string, string[]>();
  const trials = g.kind("trial").map(t => {
    if (t.nct) registered.set(t.nct, [...registered.get(t.nct) ?? [], t.id]);
    const decisionPhase3 = decisionTrials.has(t.id) && ["3", "2/3"].includes(t.phase);
    return { id: t.id, cancers: t.cancers, decisionPhase3, envelopes: protocols.get(t.id) };
  });
  // Batch owners document the level of reading. An automated Europe PMC
  // import may reproduce an abstract without an editor having read it.
  const reads = new Set([...papersFulltext202612, ...papersFulltextColorectal, ...colorectalPaperSupplements,
    ...papersFulltextOvarian202612, ...ovarian.paperSupplements, ...papersIngestionPilot202612,
    ...prostateFulltextPapers].map(p => p.id));
  for (const id of [...Object.keys(prostateReadings), ...Object.keys(lungReviews.papers)]) reads.add(id);
  const abstractReviews = new Set([...papersLandmark202612, ...papersWatch202611, ...papersSocWave].map(p => p.id));
  const abstracts = new Set(snapshots.papers.map(p => p.pmid));
  const papers = g.kind("paper").map(p => {
    const pmid = p.pmid ?? p.pubmedIndex?.pmid;
    // Some links exist only in the opposite direction. Prefer explicit trial
    // links, then uniquely resolved registrations. Never infer a cancer from prose.
    const ncts = [...p.pubmedIndex?.registrations ?? [], ...(p.registrations ?? []).map(r => r.id)];
    const links = ncts.flatMap(nct => {
      const ids = registered.get(nct);
      return ids?.length === 1 ? ids : [];
    });
    const incoming = g.incoming(p.id);
    const cancerLinks = (incoming.get("cancer") ?? []).filter(c => c.keyPapers.includes(p.id)).map(c => c.id).sort();
    return {
      id: p.id, name: p.name, cancers: [...p.cancers, ...cancerLinks],
      trials: p.trials.length ? p.trials : links, paperType: p.paperType,
      pmid, pmcid: p.pubmedIndex?.pmcid, doi: p.doi ?? p.pubmedIndex?.doi,
      abstractRead: abstractReviews.has(p.id) || (!!pmid && abstracts.has(pmid)), fullTextRead: reads.has(p.id),
    };
  });
  return { cancers: g.kind("cancer"), trials, papers, paperResults, resultTrials,
    bindings: argumentData.bindings, claims: argumentData.claims };
}

const { values } = parseArgs({ options: {
  summary: { type: "boolean" }, specialty: { type: "string" }, "unread-queue": { type: "string" }, json: { type: "boolean" },
} });
const group = samplingGroups.find(s => s.toLowerCase() === values.specialty?.toLowerCase());
if (values.specialty !== undefined && !group) throw new Error("Use --specialty " + samplingGroups.join(" | "));
const limit = values["unread-queue"];
if (limit !== undefined && (!/^\d+$/.test(limit) || !Number.isSafeInteger(Number(limit)))) throw new Error("Expected --unread-queue <non-negative integer>");
const report = sourceInventory(corpus());
const rows = report.rows.filter(r => !group || group === r.specialty);
const queue = limit === undefined ? undefined : report.unreadQueue.filter(p => !group || p.specialty === group).slice(0, Number(limit));
const notes = [
  "Abstract reads require a documented review batch, abstract span or checked snapshot. Full reads count only explicitly documented reading batches.",
  "Full-text extraction counts papers with a non-abstract result span. ID, bound and cited are successive subsets of results.",
  "Unread = trial or meta-analysis with neither documented full read nor full-text extraction. Abstract-only papers remain queued.",
  "Envelope and criterion counts use distinct decision-linked phase 3 and 2/3 trials. Cardiac means an LVEF limit.",
];
if (values.json) {
  console.log(JSON.stringify({ rows, unassigned: group ? undefined : report.unassigned, unreadQueue: queue, notes }, null, 2));
} else {
  if (values.summary || !queue) {
    console.log(["Specialty", "Papers", "Abstract", "Full reads", "FT papers", "FT results", "Results", "ID", "Bound", "Cited", "Unread", "Envelope/trials", ...criteria].join("\t"));
    for (const r of group ? rows : [...rows, report.unassigned]) {
      console.log([r.specialty, r.papersIdentified, r.abstractsRead, r.documentedFullReads, r.papersWithFullTextExtraction,
        r.fullTextResults, r.resultsExtracted, r.resultsIdentified, r.resultsBound, r.resultsCited, r.unreadTrialPapers,
        r.trialsWithEnvelope + "/" + r.decisionTrials, ...criteria.map(k => r.criteria[k])].join("\t"));
    }
    console.log(notes.join("\n"));
  }
  if (queue) for (const p of queue) console.log([p.specialty, p.id, p.pmid, p.doi, p.pmcid,
    p.abstractRead ? "abstract read" : "no documented read", p.trials.join(","), p.name].join("\t"));
}
