import { describe, expect, it } from "vitest";
import { fakeNet } from "../../recheck/test-helpers";
import { emptyState, scan, type Selection } from "./monitor";
import { pilotTargets, ReadoutTarget } from "./targets";

// Synthetic records only. No result estimate, scored option or live network.
const nct = "NCT00000001";
const selection: Selection = { scope: "weekly", graphSha256: "fixture", registrations: [{ nct }], pmids: [] };
type Fixture = {
  results?: string; status?: string; lastUpdate?: string; paper?: string; correction?: string;
  outage?: boolean; short?: boolean; repeat?: boolean; wrongStudy?: boolean; omitArticle?: boolean; linked?: boolean;
};
function network(f: Fixture = {}) {
  const record = {
    hasResults: !!f.results,
    protocolSection: {
      identificationModule: { nctId: nct, acronym: "STORM" },
      statusModule: { overallStatus: f.status ?? "ACTIVE_NOT_RECRUITING", lastUpdatePostDateStruct: { date: f.lastUpdate ?? "2026-01-01" } },
      designModule: { studyType: "INTERVENTIONAL" },
      armsInterventionsModule: { interventions: [{ type: "DRUG", name: "Test therapy" }] },
      conditionsModule: { conditions: ["Test condition"] },
      referencesModule: f.linked ? { references: [{ pmid: "11", type: "RESULT" }, { pmid: "13", type: "BACKGROUND" }] } : undefined,
    },
    resultsSection: f.results ? { outcomeMeasuresModule: { outcomeMeasures: [{ title: f.results }] } } : undefined,
  };
  const { net, calls } = fakeNet(url => {
    const { pathname, searchParams } = new URL(url);
    if (pathname.endsWith("/studies")) {
      if (f.outage) return new Response("", { status: 503 });
      if (f.repeat) return Response.json({ studies: [], nextPageToken: "again" });
      return Response.json({ studies: [record] });
    }
    if (pathname.endsWith(nct)) return Response.json(f.wrongStudy ? { ...record, hasResults: !record.hasResults } : record);
    if (pathname.endsWith("/search")) return Response.json({
      hitCount: f.short ? 2 : f.paper ? 1 : 0,
      resultList: { result: f.paper ? [{ pmid: "11", doi: "10.0/Test", title: nct + " " + f.paper }] : [] },
    });
    if (pathname.endsWith("esearch.fcgi")) return Response.json({
      esearchresult: { count: f.paper ? "1" : "0", retstart: "0", idlist: f.paper ? ["11"] : [] },
    });
    if (pathname.endsWith("efetch.fcgi") && searchParams.get("id") === "11") return new Response(
      f.omitArticle ? "<PubmedArticleSet/>" :
      '<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID>11</PMID><Article><ArticleTitle>Test</ArticleTitle></Article>' +
      (f.correction ? '<CommentsCorrectionsList><CommentsCorrections RefType="' + f.correction + '"><PMID>12</PMID></CommentsCorrections></CommentsCorrectionsList>' : "") +
      "</MedlineCitation></PubmedArticle></PubmedArticleSet>");
    throw new Error("Unexpected request " + url);
  });
  return { net, calls };
}

describe("readout watch", () => {
  it("retains design limits and rejects unjustified direct matches", () => {
    expect(pilotTargets).toHaveLength(7);
    const planet = pilotTargets.find(t => t.name === "PLANET")!;
    expect(planet.links.find(l => l.claim === "no-rct-olaparib-vs-capecitabine-gbrca")?.relationship).toBe("excluded");
    expect(pilotTargets.find(t => t.name === "DREAM3R")?.links[0].relationship).toBe("excluded");
    const input = JSON.parse(JSON.stringify(pilotTargets[0]));
    delete input.key;
    delete input.url;
    expect(ReadoutTarget.safeParse(input).success).toBe(true);
    input.links[0].relationship = "direct";
    expect(ReadoutTarget.safeParse(input).success).toBe(false);
  });

  it("queues existing results once and detects a correction and a reversion despite unchanged status", async () => {
    const a = await scan(selection, emptyState(), "a", network({ results: "first" }).net);
    expect(a.report.changes.map(x => x.kind)).toEqual(["existing-results"]);
    expect(a.state.studies[nct].outcomes[0].reason).toBe("no groups");
    a.state.events[0].disposition = "reviewed";
    const b = await scan(selection, a.state, "b", network({ results: "first" }).net);
    expect(b.report.pending).toEqual({});
    const c = await scan(selection, b.state, "c", network({ results: "corrected" }).net);
    expect(c.report.changes.map(x => x.kind)).toEqual(["results-changed"]);
    expect(c.report.pending[nct]).toHaveLength(1);
    const d = await scan(selection, c.state, "d", network({ results: "first" }).net);
    expect(new Set(d.state.events.map(x => x.id)).size).toBe(3);
    expect(d.report.changes[0].after).toBe(a.report.changes[0].after);
  });

  it("finds a registry-only reference before indexing and joins subsequent hits to the same paper", async () => {
    const a = await scan(selection, emptyState(), "a", network({ linked: true }).net);
    expect(a.report.changes).toMatchObject([{ kind: "existing-reference", subject: "11" }]);
    expect(a.report.pmids).toBe(1);
    const b = await scan(selection, a.state, "b", network({ linked: true, paper: "late" }).net);
    expect(Object.keys(b.report.pending)).toEqual(["doi:10.0/test"]);
    expect(b.report.pending["doi:10.0/test"]).toHaveLength(3);
    const c = await scan(selection, b.state, "c", network({ paper: "late" }).net);
    expect(c.report.changes).toMatchObject([{ kind: "registry-reference", subject: "11", after: [] }]);
  });

  it("finds a late paper during a registry outage, groups provider duplicates and detects a typed notice", async () => {
    const a = await scan(selection, emptyState(), "a", network().net);
    const b = await scan(selection, a.state, "b", network({ outage: true, paper: "late" }).net);
    expect(b.report.stale).toMatchObject([{ source: "registry/" + nct, checked: "a" }]);
    expect(b.state.studies).toEqual(a.state.studies);
    expect(b.report.changes.map(c => c.kind)).toEqual(["publication-found", "publication-found"]);
    expect(Object.keys(b.report.pending)).toEqual(["doi:10.0/test"]);
    const c = await scan(selection, b.state, "c", network({ paper: "late", correction: "ErratumIn" }).net);
    expect(c.report.changes).toMatchObject([{ kind: "pubmed-notice", after: [{ relation: "ErratumIn", linkedPmid: "12" }] }]);
    const d = await scan(selection, c.state, "d", network({ paper: "changed", correction: "RetractionIn" }).net);
    expect(d.report.changes.map(c => c.kind)).toEqual(["publication-updated", "pubmed-notice"]);
    expect(d.state.notices["11"][0].relation).toBe("RetractionIn");
  });

  it("separates withdrawal and metadata from a readout, with an arm guard for common acronyms", async () => {
    const a = await scan(selection, emptyState(), "a", network().net);
    const b = await scan(selection, a.state, "b", network({ lastUpdate: "2026-01-02" }).net);
    expect(b.report.changes).toEqual([]);
    const { net, calls } = network({ status: "WITHDRAWN" });
    const c = await scan(selection, b.state, "c", net);
    expect(c.report.changes).toMatchObject([{ kind: "overallStatus", after: "WITHDRAWN" }]);
    expect(new URL(calls.find(x => x.url.includes("europepmc"))!.url).searchParams.get("query")).toContain('TITLE_ABS:"Test therapy"');
  });

  it("keeps last-good checkpoints for partial pages, missing PMID and inconsistent detail", async () => {
    const a = await scan(selection, emptyState(), "a", network({ paper: "initial" }).net);
    const b = await scan(selection, a.state, "b", network({ paper: "changed", wrongStudy: true, short: true, omitArticle: true }).net);
    expect(b.report.stale.map(s => s.source)).toEqual(["registry/" + nct, "europe-pmc/" + nct, "notices/11"]);
    expect(b.state.checked["europe-pmc/" + nct]).toBe("a");
    expect(b.state.checked["pubmed/" + nct]).toBe("b");
    expect(b.report.changes).toEqual([]);
    const c = await scan(selection, a.state, "c", network({ repeat: true, paper: "initial" }).net);
    expect(c.report.stale[0].source).toBe("registry/" + nct);
  });

  it("handles empty Europe PMC DOIs, unverified vernacular hits, PubMed book records and deleted PMIDs", async () => {
    const record = {
      hasResults: false,
      protocolSection: {
        identificationModule: { nctId: nct, acronym: "STORM" },
        statusModule: { overallStatus: "ACTIVE_NOT_RECRUITING", lastUpdatePostDateStruct: { date: "2026-01-01" } },
        designModule: { studyType: "INTERVENTIONAL" },
        armsInterventionsModule: { interventions: [{ type: "DRUG", name: "Test therapy" }] },
        conditionsModule: { conditions: ["Test condition"] },
      },
    };
    const { net } = fakeNet(url => {
      const { pathname, searchParams } = new URL(url);
      if (pathname.endsWith("/studies")) return Response.json({ studies: [record] });
      if (pathname.endsWith(nct)) return Response.json(record);
      if (pathname.endsWith("/search")) return Response.json({
        hitCount: 3,
        resultList: {
          result: [
            { pmid: "11", doi: "", title: nct + " label record" },
            { pmid: "12", doi: "10.0/del", title: nct + " deleted abstract" },
            { pmid: "13", doi: "10.0/ger", title: "[Translated title without acronym]" },
          ],
        },
      });
      if (pathname.endsWith("esearch.fcgi")) return Response.json({
        esearchresult: { count: "0", retstart: "0", idlist: [] },
      });
      if (pathname.endsWith("efetch.fcgi") && searchParams.get("id") === "11,12") return new Response(
        "<PubmedArticleSet><PubmedBookArticle><BookDocument><PMID>11</PMID>" +
        "<Book><BookTitle>IQWiG Assessment</BookTitle></Book></BookDocument></PubmedBookArticle></PubmedArticleSet>");
      if (pathname.endsWith("esummary.fcgi") && searchParams.get("id") === "12") return Response.json({
        result: { uids: ["12"], "12": { uid: "12", error: "cannot get document summary" } },
      });
      throw new Error("Unexpected request " + url);
    });
    const out = await scan(selection, emptyState(), "a", net);
    expect(out.report.stale).toEqual([]);
    expect(Object.keys(out.state.publications["europe-pmc/" + nct]).sort()).toEqual(["11", "12"]);
    expect(out.state.publications["europe-pmc/" + nct]["11"].doi).toBeUndefined();
    expect(out.state.notices["11"]).toEqual([]);
    expect(out.state.notices["12"]).toEqual([]);
  });
});
