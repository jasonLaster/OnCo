import { describe, expect, it } from "vitest";
import { allPaperResultsV3, paperResultsV3 } from "./paper-results-v3";
import { paperResultIdsV2 } from "@/data/paper-result-ids-v2";
import { argumentGraph } from "@/data/reasoning";
import { compileDepth } from "./reasoning/cohort-depth";
import { pilotPublications } from "@/data/reasoning/cohort-pilot";
import { publicationFromV3 } from "./paper-result-v3-migrate";

describe("validated paper results v3", () => {
  it("shares one lazy record and one document per PMID across both access paths", () => {
    const docs = allPaperResultsV3();
    expect(allPaperResultsV3()).toBe(docs);
    expect(Object.keys(docs)).toEqual(Object.keys(paperResultIdsV2()));
    expect(paperResultsV3("0")).toBeUndefined();
    expect(paperResultsV3("constructor")).toBeUndefined();
    const id = "34914339";
    const doc = paperResultsV3(id)!;
    expect(docs[id]).toBe(doc);
    expect(paperResultsV3(id)).toBe(doc);
    expect(doc.results.map(r => r.id)).toEqual(paperResultIdsV2()[id]);
    expect(doc.endpoints[doc.analyses.idfs.endpoint!]).toMatchObject({ code: "idfs", slug: "invasive-disease-free-survival" });
    expect(doc.results.find(r => r.id === "p141-rx-age-test")?.appliesTo).toEqual(["p141-rx-under50-hr"]);
  });

  it("resolves every verified interaction target just as the reviewed inventory does", () => {
    const graph = argumentGraph();
    const links = compileDepth(graph, pilotPublications);
    const linked = [...links].filter(([, tests]) => tests.length);
    expect(linked.length).toBeGreaterThan(0);
    for (const [id, tests] of linked) expect(graph.interactionTestsFor(id), id).toEqual([...tests].sort());
  });

  it("restores every reviewed publication from the reader", () => {
    for (const pilot of pilotPublications) expect(publicationFromV3(paperResultsV3(pilot.pmid)!)).toEqual(pilot);
  });
});
