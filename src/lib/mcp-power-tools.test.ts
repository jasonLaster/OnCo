import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerPower } from "../../mcp/tools/power";
import { answerText } from "./ask";
import { askHarness } from "./ask-harness";
import { extrasFor } from "./ask-index-build";
import { graph } from "./graph";

/**
 * The in-repository MCP server's power tools on the pinned corpus, called as an assistant calls them (audit 07, S2 and
 * S3), and Ask on the same withdrawn products (S1). It lives here because root Vitest does not collect tests in mcp/.
 */
type Toxicity = { event: string; anyGradePct?: number; grade3PlusPct?: number };
let client: Client;
const call = async (name: string, args: Record<string, unknown>) => {
  const r = await client.callTool({ name, arguments: args }) as { content: Array<{ text: string }> };
  return JSON.parse(r.content[0].text);
};

beforeAll(async () => {
  const server = new McpServer({ name: "test", version: "0" });
  registerPower(server);
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  client = new Client({ name: "test", version: "0" });
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
}, 120_000);
afterAll(() => client.close());

describe("compare", () => {
  const columns = async (...ids: string[]) => (await call("compare", { ids })).columns as Array<{ id: string; fields: { approvals: string[]; regulatoryEvents: string[]; firstApproval?: number } }>;

  it("rucaparib: the withdrawn ovarian use is labelled and the withdrawal event is listed", async () => {
    const [rucaparib] = await columns("rucaparib", "olaparib");
    const y2016 = rucaparib.fields.approvals.find((a) => a.startsWith("US 2016"))!;
    expect(y2016).toContain("[NO LONGER APPROVED");
    expect(rucaparib.fields.regulatoryEvents.some((e) => /^Withdrawal, US 2024-03-26: .*later-line advanced ovarian/.test(e))).toBe(true);
    expect(rucaparib.fields.approvals.find((a) => a.startsWith("US 2025"))).not.toContain("NO LONGER");
  });

  it("carries the note, and labels a NICE refusal as not an approval", async () => {
    const [mobocertinib, pralsetinib] = await columns("mobocertinib", "pralsetinib");
    expect(mobocertinib.fields.approvals).toHaveLength(1);
    expect(mobocertinib.fields.approvals[0]).toMatch(/^US 2021: .*\[NO LONGER APPROVED.*Note: Withdrawn 2023-24$/);
    expect(pralsetinib.fields.approvals.find((a) => a.startsWith("England (NICE)"))).toMatch(/\[NOT RECOMMENDED.*Note: TA812/);
    expect(pralsetinib.fields.firstApproval).toBe(2020);
  });
});

describe("toxicity_compare", () => {
  const families = async (id: string, extra = {}) => (await call("toxicity_compare", { ids: [id], ...extra })).products[0].toxicity as Record<string, Toxicity[]>;

  it("brentuximab vedotin: neutropenia keeps its 82% beside febrile neutropenia's 19%", async () => {
    const { Neutropenia } = await families("brentuximab-vedotin");
    expect(Neutropenia.map((t) => [t.event, t.grade3PlusPct])).toEqual([["Neutropenia", 82], ["Febrile neutropenia", 19]]);
  });

  it("returns every recorded event of every product, highest grade 3+ rate first in each family", async () => {
    const drugs = graph().kind("drug").filter((d) => d.toxicity.length);
    const { products } = await call("toxicity_compare", { ids: drugs.map((d) => d.id) }) as { products: Array<{ id: string; toxicity: Record<string, Toxicity[]> }> };
    expect(products).toHaveLength(drugs.length);
    let shared = 0;
    for (const p of products) {
      const recorded = drugs.find((d) => d.id === p.id)!.toxicity;
      const key = (t: Toxicity) => `${t.event}|${t.anyGradePct}|${t.grade3PlusPct}`;
      expect(Object.values(p.toxicity).flat().map(key).sort(), p.id).toEqual(recorded.map(key).sort());
      for (const rows of Object.values(p.toxicity)) {
        if (rows.length > 1) shared++;
        const rates = rows.map((t) => t.grade3PlusPct ?? -1);
        expect(rates, p.id).toEqual([...rates].sort((a, b) => b - a));
      }
    }
    expect(shared).toBeGreaterThan(0);
  });

  it("files a grouped immune event and a second cancer under their own names, not under one organ", async () => {
    expect((await families("tislelizumab"))["ILD / pneumonitis"]?.some((t) => /immune-related/i.test(t.event)) ?? false).toBe(false);
    expect((await families("encorafenib"))["Rash / skin"]?.some((t) => /malignanc/i.test(t.event)) ?? false).toBe(false);
  });

  it("grade3Only leaves out rows with no grade 3+ rate", async () => {
    const rows = Object.values(await families("quizartinib", { grade3Only: true })).flat();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((t) => t.grade3PlusPct !== undefined)).toBe(true);
  });
});

describe("Ask on products whose approval ended", () => {
  it("never says a wholly withdrawn product is approved for its withdrawn use", async () => {
    const h = askHarness();
    for (const name of ["mobocertinib", "copanlisib", "umbralisib"]) {
      const text = answerText(await h.ask(`What is ${name} used for?`));
      expect(text, name).toMatch(/withdrawn|withdrew/i);
      expect(text, name).not.toMatch(/is approved for/);
    }
    const lurbinectedin = answerText(await h.ask("What is lurbinectedin used for?"));
    expect(lurbinectedin).toMatch(/Metastatic SCLC after platinum chemotherapy \(accelerated\)\. That approval has since ended\. No longer an approved use/);
    expect(lurbinectedin).toMatch(/is approved for: Maintenance with atezolizumab/);
  });

  it("the index does not count a region whose only approval was withdrawn", () => {
    const g = graph();
    expect(extrasFor(g.must("mobocertinib")).regions ?? []).not.toContain("US");
    expect(extrasFor(g.must("umbralisib")).regions ?? []).not.toContain("US");
    expect(extrasFor(g.must("rucaparib")).regions).toContain("US");
    // US approval withdrawn, EU authorisation standing.
    expect(extrasFor(g.must("panobinostat")).regions).toEqual(["EU"]);
  });
});
