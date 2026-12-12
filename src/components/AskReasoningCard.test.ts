import { beforeAll, describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { matchReasoningForQuestion, type ReasoningAskIndex, type ReasoningCard, type ReasoningClaim } from "@/lib/ask-reasoning";
import { buildReasoningAskIndex, type ReasoningCorpus } from "@/lib/reasoning/ask-reasoning-build";
import { routeFor } from "@/lib/kinds";
import { AskReasoningCard, reasoningLineageHref } from "./AskReasoningCard";

/**
 * The drawer at the foot of Ask's structured evidence card that lists `otherPopulations`: claims of the same trials
 * about another group of patients or another point in treatment, set aside so the card never answers a question about
 * one group with another's result. It is a native <details>, closed by default, drawn with the same claim rows as the
 * card, and like the rest of the card it cites trials and papers by link, never by an internal id.
 *
 * Named .test.ts rather than .test.tsx: vitest.config.ts includes only *.test.ts, so a .tsx test would never run.
 */

const render = (card: ReasoningCard) => renderToStaticMarkup(createElement(AskReasoningCard, { card }));
const SUMMARY = "Evidence in other patient groups";

const claim = (over: Partial<ReasoningClaim> & Pick<ReasoningClaim, "id" | "statement">): ReasoningClaim => ({
  cancer: "rcc", drugs: ["nivolumab", "ipilimumab", "sunitinib"], lines: 1, trials: ["checkmate-214"], kind: "effect", tier: "moderate",
  downgrades: [], openDefeaters: [], openDoubts: 0, cohorts: 1, heads: [], headPmids: [], openQuestions: [], ongoingTrials: [], endpoints: ["os"],
  ...over,
});

const primary = claim({
  id: "fixture-os-intermediate-poor", statement: "Primary statement: survival was longer with the combination in intermediate or poor risk.",
  headPmids: ["11111111"], strata: { rccImdcRisk: ["intermediate", "poor"] },
});
const favourable = claim({
  id: "fixture-os-favourable", statement: "Set-aside statement: in favourable risk the survival difference was uncertain.",
  tier: "low", headPmids: ["22222222", "33333333"], strata: { rccImdcRisk: ["favorable"] },
  downgrades: [{ domain: "imprecision", steps: 1, reason: "A small subgroup with a wide interval." }],
  openDefeaters: [{ id: "fixture-defeater-subgroup", statement: "The subgroup was not powered for survival." }],
  ongoingTrials: ["NCT01234567"],
});
const regrowth = claim({
  id: "fixture-regrowth", statement: "Second set-aside statement: a later phase of the same trial.", trials: ["checkmate-214", "fixture-other-trial"],
  kind: "rate", tier: "untested", headPmids: ["44444444"], phase: ["post-neoadjuvant"],
});

const base: ReasoningCard = {
  basis: "standing",
  matched: { drugs: ["nivolumab"], trials: ["checkmate-214"], cancers: ["rcc"] },
  names: { "checkmate-214": "CheckMate 214", "fixture-other-trial": "Fixture Trial", nivolumab: "Nivolumab", ipilimumab: "Ipilimumab", sunitinib: "Sunitinib", rcc: "Kidney cancer" },
  claims: [primary], questions: [], openDefeaters: [], ongoingTrials: [],
};
const withOthers: ReasoningCard = { ...base, otherPopulations: [favourable, regrowth] };

/** The markup of the drawer alone, from its opening tag to its closing tag. */
function drawer(html: string): string {
  const at = html.indexOf(SUMMARY);
  expect(at, "drawer summary").toBeGreaterThan(-1);
  const open = html.lastIndexOf("<details", at);
  const close = html.lastIndexOf("</details>");
  expect(open).toBeGreaterThan(-1);
  return html.slice(open, close + "</details>".length);
}

describe("AskReasoningCard: evidence in other patient groups", () => {
  it("lists the set-aside claims in a closed native <details> drawer with a plain summary and their count", () => {
    const html = render(withOthers);
    const d = drawer(html);
    expect(d).toMatch(/^<details[^>]*>/);
    expect(d.match(/^<details[^>]*>/)![0]).not.toMatch(/\bopen\b/);
    expect(d).toContain(`<summary class="cursor-pointer text-sm font-medium">${SUMMARY} (2)</summary>`);
    expect(d).toContain(favourable.statement);
    expect(d).toContain(regrowth.statement);
    // The primary answer stays outside the drawer, and the set-aside claims appear nowhere else.
    expect(d).not.toContain(primary.statement);
    expect(html.indexOf(primary.statement)).toBeLessThan(html.indexOf(SUMMARY));
    expect(html.split(favourable.statement)).toHaveLength(2);
    expect(html.split(regrowth.statement)).toHaveLength(2);
    // It is the last thing in the card, and it says plainly that it does not answer the question.
    expect(html.trimEnd().endsWith("</details></section>")).toBe(true);
    expect(d).toContain("It does not answer the question above.");
  });

  it("draws each set-aside claim with the card's own claim row: certainty, kind, ledger, open questions and ongoing trials", () => {
    const d = drawer(render(withOthers));
    expect(d).toContain("Certainty: low");
    expect(d).toContain("Not graded");
    expect(d).toContain(">rate</span>");
    expect(d).toContain("How the certainty was reached (lowered 1 step)");
    expect(d).toContain("A small subgroup with a wide interval.");
    expect(d).toContain("Still open");
    expect(d).toContain("The subgroup was not powered for survival.");
    expect(d).toContain("Ongoing on ClinicalTrials.gov");
  });

  it("is absent when there are no other populations, whether the field is missing or empty", () => {
    for (const card of [base, { ...base, otherPopulations: [] }]) {
      const html = render(card);
      expect(html).not.toContain(SUMMARY);
      expect(html).toContain(primary.statement);
      // The only <details> left are the claim's own ledger, and the primary claim has none.
      expect(html).not.toContain("<details");
    }
  });

  it("prints no internal claim, defeater or option id", () => {
    const html = render(withOthers);
    for (const id of [primary.id, favourable.id, regrowth.id, "fixture-defeater-subgroup"]) expect(html, id).not.toContain(id);
    // Trials are shown by name, not by id; the id appears only inside the trial's own route.
    const text = html.replace(/<[^>]+>/g, " ");
    expect(text).not.toContain("checkmate-214");
    expect(text).not.toContain("fixture-other-trial");
    expect(text).toContain("CheckMate 214");
    expect(text).toContain("Fixture Trial");
  });

  it("links every trial to its OnCo page and every paper and registry record to its source", () => {
    const d = drawer(render(withOthers));
    for (const t of ["checkmate-214", "fixture-other-trial"]) expect(d).toContain(`href="${routeFor({ kind: "trial", id: t })}"`);
    for (const p of [...favourable.headPmids, ...regrowth.headPmids]) {
      expect(d).toContain(`<a href="https://pubmed.ncbi.nlm.nih.gov/${p}/" target="_blank" rel="noopener noreferrer" class="underline">PMID ${p}</a>`);
    }
    expect(d).toContain(`<a href="https://clinicaltrials.gov/study/NCT01234567" target="_blank" rel="noopener noreferrer" class="underline">NCT01234567</a>`);
    // No link sits inside the summary, which is itself the control that opens the drawer.
    const summary = d.slice(d.indexOf("<summary"), d.indexOf("</summary>"));
    expect(summary).not.toContain("<a ");
  });
});

describe("AskReasoningCard: the proof-trace link to /reasoning/", () => {
  const LINK = "Inspect the full evidence lineage and proof in the reasoning workbench";
  const anchor = (html: string) => {
    const at = html.indexOf(LINK);
    expect(at, "link text").toBeGreaterThan(-1);
    return html.slice(html.lastIndexOf("<a ", at), html.indexOf("</a>", at) + 4);
  };
  const hrefOf = (a: string) => a.match(/href="([^"]+)"/)![1].replace(/&amp;/g, "&");

  it("renders once, above the claims, opening the claim search filtered to the cancer and medicine asked about", () => {
    const html = render(withOthers);
    expect(html.split(LINK)).toHaveLength(2);
    expect(html.indexOf(LINK)).toBeLessThan(html.indexOf(primary.statement));
    const href = hrefOf(anchor(html));
    expect(href).toBe("/reasoning/?tab=claims&cancer=rcc&q=nivolumab");
    expect(href).toBe(reasoningLineageHref(withOthers));
    // The drawer is still the last thing in the card.
    expect(html.trimEnd().endsWith("</details></section>")).toBe(true);
  });

  it("opens the decision a comparison comes from, and leaves out a filter it cannot name safely", () => {
    const comparison = { modelId: "rcc-first-line-decision", relation: "head-to-head", drugsA: ["nivolumab"], drugsB: ["sunitinib"], labelA: "A", labelB: "B" } as unknown as NonNullable<ReasoningCard["comparison"]>;
    expect(reasoningLineageHref({ ...base, comparison })).toBe("/reasoning/?decision=rcc-first-line-decision");
    expect(reasoningLineageHref({ ...base, matched: { drugs: ["nivolumab", "ipilimumab"], trials: [], cancers: ["rcc", "melanoma"] } })).toBe("/reasoning/?tab=claims");
    expect(reasoningLineageHref({ ...base, matched: { ...base.matched, cancers: ["RCC <script>"] } })).toBe("/reasoning/?tab=claims&q=nivolumab");
  });

  it("prints no internal claim, defeater or option id, in its text or its address", () => {
    const html = render(withOthers);
    const a = anchor(html);
    for (const id of [primary.id, favourable.id, regrowth.id, "fixture-defeater-subgroup"]) expect(a, id).not.toContain(id);
    const text = a.replace(/<[^>]+>/g, "");
    expect(text).toBe(LINK);
    expect(text).not.toMatch(/[a-z]+-[a-z0-9]+-[a-z0-9]+/);
    expect(a).not.toMatch(/claim=|slice=/);
  });
});

describe("AskReasoningCard: the drawer on a real question", () => {
  let index: ReasoningAskIndex;
  // Building the index over the whole graph takes longer than vitest's 10-second hook default even on an idle machine;
  // the hook gets the same allowance as the test that reads it.
  beforeAll(() => { index = buildReasoningAskIndex(argumentGraph(), decisionModels, graph() as unknown as ReasoningCorpus); }, 120_000);

  it("sets favourable-risk CheckMate 214 aside under the drawer for a question the intermediate or poor-risk result answers", () => {
    const card = matchReasoningForQuestion("How did nivolumab plus ipilimumab compare with sunitinib in CheckMate 214?", [], index, {});
    expect(card).toBeDefined();
    const favourableId = "rcc-1l-nivolumab-ipilimumab-os-favorable";
    const set = card!.otherPopulations?.find((c) => c.id === favourableId);
    expect(set, "favourable-risk claim set aside").toBeDefined();
    const html = render(card!);
    const d = drawer(html);
    expect(d).toContain(`${SUMMARY} (${card!.otherPopulations!.length})`);
    expect(d).toContain(set!.statement.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;"));
    for (const c of [...card!.claims, ...card!.otherPopulations!]) expect(html, c.id).not.toContain(c.id);
    for (const p of set!.headPmids.slice(0, 4)) expect(d).toContain(`https://pubmed.ncbi.nlm.nih.gov/${p}/`);
    for (const t of set!.trials) expect(d).toContain(`href="${routeFor({ kind: "trial", id: t })}"`);
    // The proof-trace link names no claim it carries, and opens /reasoning/ on the decision or the claim search.
    const href = reasoningLineageHref(card!);
    expect(href).toMatch(/^\/reasoning\/\?(decision=[a-z0-9-]+|tab=claims(&.*)?)$/);
    for (const c of [...card!.claims, ...card!.otherPopulations!]) expect(href, c.id).not.toContain(c.id);
  }, 120_000);
});
