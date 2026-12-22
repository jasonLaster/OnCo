import { describe, expect, it } from "vitest";
import { paperContextsV3, paperResultsV3Reader, reviewedInventories, type ReaderSources } from "./paper-results-v3";
import { paperResults } from "@/data/paper-results";
import { paperContexts } from "@/data/paper-results-v2";
import { paperResultIdsV2 } from "@/data/paper-result-ids-v2";
import { argumentGraph } from "@/data/reasoning";
import { compileDepth } from "./reasoning/cohort-depth";
import { pilotPublications } from "@/data/reasoning/cohort-pilot";
import { publicationFromV3 } from "./paper-result-v3-migrate";

const IDEA = "29590544";
// Four IDEA estimates (two of them joint risk group by CAPOX) whose reviewed inventory applies no interaction test.
// The old fallback matched words and borrowed a regimen test from another paper (PMID 33271092).
const IDEA_UNTESTED = ["idea-dfs-hr-capox-2018", "idea-dfs-hr-folfox-2018", "idea-dfs-hr-low-risk-capox-2018", "idea-dfs-hr-high-risk-capox-2018"];

describe("validated paper results v3", () => {
  const graph = argumentGraph();
  const reader = graph.paperResults();

  it("shares one lazy record and one document per PMID across both access paths", () => {
    const docs = reader.all();
    expect(reader.all()).toBe(docs);
    expect(paperResultsV3Reader(graph.cohorts)).toBe(reader);
    expect(Object.keys(docs)).toEqual(Object.keys(paperResultIdsV2()));
    expect(reader.get("0")).toBeUndefined();
    expect(reader.get("constructor")).toBeUndefined();
    const id = "34914339";
    const doc = reader.get(id)!;
    expect(docs[id]).toBe(doc);
    expect(reader.get(id)).toBe(doc);
    expect(doc.results.map(r => r.id)).toEqual(paperResultIdsV2()[id]);
    expect(doc.endpoints[doc.analyses.idfs.endpoint!]).toMatchObject({ code: "idfs", slug: "invasive-disease-free-survival" });
    expect(doc.results.find(r => r.id === "p141-rx-age-test")?.appliesTo).toEqual(["p141-rx-under50-hr"]);
  });

  it("reads the same inventories and contexts as the data layer and the migration proof", () => {
    expect([...reviewedInventories().values()]).toEqual(pilotPublications);
    expect(paperContextsV3()).toEqual(paperContexts());
    expect(Object.keys(reader.all())).toEqual(Object.keys(paperResults));
  });

  it("resolves every reviewed estimate just as the inventory does, including those no test applies to", () => {
    const links = compileDepth(graph, pilotPublications);
    expect([...links.values()].filter(tests => !tests.length).length).toBeGreaterThan(0);
    for (const [id, tests] of links) expect(graph.interactionTestsFor(id), id).toEqual([...tests].sort());
  });

  it("treats a reviewed empty answer as final for the four untested IDEA estimates", () => {
    const linked = compileDepth(graph, pilotPublications);
    for (const id of IDEA_UNTESTED) {
      expect(graph.results.get(id)?.pmid, id).toBe(IDEA);
      expect(linked.get(id), id).toEqual([]);
      expect(reader.interactionTests(IDEA, id), id).toEqual([]);
      expect(graph.interactionTestsFor(id), id).toEqual([]);
    }
    // A result no inventory reviewed still has no answer, so the caller may fall back.
    expect(reader.interactionTests(IDEA, "not-a-result")).toBeUndefined();
    expect(reader.interactionTests("33271092", "anything")).toBeUndefined();
  });

  it("restores every reviewed publication from the reader", () => {
    for (const pilot of pilotPublications) expect(publicationFromV3(reader.get(pilot.pmid)!)).toEqual(pilot);
  });

  it("names the timing fields a sidecar filled, and none when there is no sidecar", () => {
    const pmid = "19066607";
    const doc = reader.get(pmid)!;
    const filled = reader.filled(pmid);
    const origins = Object.entries(doc.analyses).filter(([, a]) => a.timeOrigin).map(([id]) => `${id}:timeOrigin`);
    expect(origins.length).toBeGreaterThan(0);
    expect(origins.some(key => filled.has(key))).toBe(true);
    const bare = paperResultsV3Reader(graph.cohorts, {
      pmids: () => [pmid], results: () => paperResults[pmid], context: () => paperContextsV3()[pmid], inventory: () => undefined,
    });
    for (const [id, a] of Object.entries(bare.get(pmid)!.analyses)) if (!a.timeOrigin) expect(filled.has(`${id}:timeOrigin`)).toBe(Boolean(doc.analyses[id]?.timeOrigin));
  });

  it("sets aside a stale review, and reads links from the inventory if the document cannot be built", () => {
    const pmid = "34914339";
    const inventory = reviewedInventories().get(pmid)!;
    const context = paperContextsV3()[pmid];
    const sources = (edit: Partial<ReaderSources>): ReaderSources => ({
      pmids: () => [pmid], results: () => paperResults[pmid], context: () => context, inventory: () => inventory, ...edit,
    });
    const expected = reader.interactionTests(pmid, "p141-rx-under50-hr");
    expect(expected).toEqual(["p141-rx-age-test"]);

    // A review naming a label the results no longer use.
    const review = { ...context.review!, pmid, groups: { "No such group": { decision: "same-as", sameAs: "Nor this", evidence: "Stale" } } };
    const stale = paperResultsV3Reader(graph.cohorts, sources({ context: () => ({ ...context, review } as never) }));
    expect(stale.interactionTests(pmid, "p141-rx-under50-hr")).toEqual(expected);
    expect(stale.get(pmid)?.decisions).toBeUndefined();
    expect(stale.problems()).toEqual([expect.stringMatching(/^34914339: review set aside/)]);

    // An inventory that no longer fits the results: the document fails, the reviewed rows still answer.
    const broken = structuredClone(inventory);
    broken.analyses[0].arms.reverse();
    const fallback = paperResultsV3Reader(graph.cohorts, sources({ inventory: () => broken }));
    expect(fallback.interactionTests(pmid, "p141-rx-under50-hr")).toEqual(expected);
    for (const row of inventory.rows) {
      if (row.kind === "estimate" && row.status === "verified" && row.result) expect(fallback.interactionTests(pmid, row.result)).toBeDefined();
    }
    expect(fallback.problems()).toEqual([expect.stringMatching(/^34914339: interaction links read from the inventory/)]);
    expect(() => fallback.get(pmid)).toThrow();
  });
});
