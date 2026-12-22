import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { graph } from "./graph";
import { routeFor } from "./kinds";
import { routeExists } from "./sitemap-urls";
import { DECISION_TOOLS, answerAt, answerSpace, enumerateAnswers, isComplete, toolById, toolCard, toolRoute, toolsFor, toolUrls, type Answers, type DecisionTool } from "./decision-tools";
import { QUOTED_ROWS } from "@/data/decision-tools/incidental-gallbladder-cancer";
import { QUOTED_TNBC_ROWS } from "@/data/decision-tools/tnbc-after-chemotherapy";
import { QUOTED_PANCREATIC_ROWS } from "@/data/decision-tools/pancreatic-first-treatment";
import { QUOTED_COLORECTAL_ROWS } from "@/data/decision-tools/colorectal-adjuvant-chemotherapy";
import { gallbladderStandardOfCare } from "@/data/spikes/gallbladder-treatment";
import { NAV_GROUPS } from "./nav";
import ToolPage, { generateStaticParams } from "@/app/tools/[id]/page";
import ToolsIndexPage from "@/app/tools/page";

/**
 * Decision aids quote, they do not invent: every card carries at least one verbatim statement with an https source,
 * every combination of answers maps to existing cards, every card is reachable, every internal link resolves, and the
 * page renders without JavaScript to its questions, its note and every statement.
 */
vi.mock("next/font/google", () => ({ Geist: () => ({ variable: "font-geist-sans" }), Geist_Mono: () => ({ variable: "font-geist-mono" }) }));

const router: AppRouterInstance = { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), bfcacheId: "static" };
const render = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, el));
/** Tags out first, then entities back, so an escaped "P &lt; 0.001" in a quote is not read as a tag. */
const unescape = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, "\"").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

const isHttps = (u: string) => /^https:\/\/[^\s"]+$/.test(u);

/**
 * Every combination of answers when there are few enough to enumerate. A tool compiled from a model with many
 * dimensions can have millions, so above the limit the test walks an even stride through them plus each card's
 * witness (the compiler proves every card reachable by one, checked against `decide` in decision-compiler.test.ts).
 */
const WALK_LIMIT = 20_000;
function walk(t: DecisionTool): Answers[] {
  const space = answerSpace(t);
  if (space <= WALK_LIMIT) return enumerateAnswers(t);
  const step = Math.ceil(space / WALK_LIMIT);
  const out: Answers[] = [];
  for (let i = 0; i < space; i += step) out.push(answerAt(t, i));
  return [...out, ...Object.values(t.compiled?.witnesses ?? {})];
}

/** Does an internal href reach a page: an entity route, a static page, or a page with generated params we know about. */
function internalResolves(href: string): boolean {
  const path = href.split("#")[0];
  if (!path.startsWith("/")) return false;
  if (routeExists(path)) return true;
  const g = graph();
  const m = /^\/([a-z-]+)\/([a-z0-9-]+)\/$/.exec(path);
  if (m) {
    const e = g.get(m[2]);
    if (e && routeFor(e) === path) return true;
    if (m[1] === "tools" && toolById(m[2])) return true;
  }
  const sub = /^\/cancers\/([a-z0-9-]+)\/(decisions|uk|compared|changes)\/$/.exec(path);
  if (sub && g.get(sub[1])?.kind === "cancer") return true;
  const prep = /^\/(prep|first-60-days|sequencing)\/([a-z0-9-]+)\/$/.exec(path);
  if (prep && g.get(prep[2])?.kind === "cancer") return true;
  return false;
}

describe("decision tools: data", () => {
  it("registers tools with unique ids keyed to real cancer, subtype and term records", () => {
    const g = graph();
    expect(new Set(DECISION_TOOLS.map((t) => t.id)).size).toBe(DECISION_TOOLS.length);
    for (const t of DECISION_TOOLS) {
      expect(g.get(t.cancerId)?.kind, t.id).toBe("cancer");
      expect(t.entityIds).toContain(t.cancerId);
      for (const id of t.entityIds) expect(g.get(id), `${t.id}: entity ${id}`).toBeTruthy();
      expect(toolsFor(t.cancerId).map((x) => x.id)).toContain(t.id);
      for (const i of t.inputs) expect(i.options.length, `${t.id}: ${i.id}`).toBeGreaterThanOrEqual(2);
      if (t.compiled) {
        // A compiled aid asks what its decision model distinguishes on, and nothing else: a question that could not
        // change a card would only make the reader work. So every question must matter (some option's branch relates
        // differently to two of its answers, or it records the treatment already given), and an aid whose model turns
        // on a single dimension may ask two questions instead of three.
        // A question may also matter through a derived question that reads it (a polyp's growth course from size and
        // the earlier scans), when some branch turns on that derived answer, or through a companion's lead rule.
        const p = t.compiled.program;
        expect(t.inputs.length, t.id).toBeGreaterThanOrEqual(2);
        const varies = (rel: string, at: number, n: number) => new Set(rel.slice(at, at + n)).size > 1;
        let derivedAt = t.inputs.reduce((n, i) => n + i.options.length, 0);
        const derivedMatters = (p.derived ?? []).map((d) => { const at = derivedAt; derivedAt += d.size; return p.options.some((o) => o.branches.some((b) => varies(b.rel, at, d.size))); });
        let offset = 0;
        t.inputs.forEach((input, q) => {
          const n = input.options.length;
          const branches = p.options.some((o) => o.branches.some((b) => varies(b.rel, offset, n)));
          const history = p.answers[q].some((x) => x.drugs.length > 0 || x.priorUnknown);
          const derived = (p.derived ?? []).some((d, j) => derivedMatters[j] && d.from.includes(q));
          const lead = p.options.some((o) => o.lead?.some((l) => varies(l.rel, offset, n)));
          expect(branches || history || derived || lead, `${t.id}: question ${input.id} changes no card`).toBe(true);
          offset += n;
        });
      } else expect(t.inputs.length).toBeGreaterThanOrEqual(3);
      expect(new Set(t.inputs.map((i) => i.id)).size).toBe(t.inputs.length);
      expect(new Set(t.cards.map((c) => c.id)).size).toBe(t.cards.length);
      expect(t.lede).toMatch(/educational aid/i);
      expect(t.lede).toMatch(/not advice/i);
    }
    expect(toolsFor("gallbladder-polyp").map((t) => t.id)).toContain("gallbladder-polyp");
    expect(toolsFor("incidental-gallbladder-cancer").map((t) => t.id)).toContain("incidental-gallbladder-cancer");
  });

  it("quotes every branch from an https source, with the guideline's grade where it is a guideline statement", () => {
    for (const t of DECISION_TOOLS) {
      expect(isHttps(t.guideline.url)).toBe(true);
      for (const s of t.sources) expect(isHttps(s.url), `${t.id}: ${s.label}`).toBe(true);
      for (const c of t.cards) {
        // A compiled aid's gap card says only that its decision model holds no option for the answers, and quotes
        // nothing because it asserts nothing clinical; src/lib/reasoning/decision-compiler.test.ts holds it to that.
        if (c.id === t.compiled?.gapCard) { expect(c.quotes).toEqual([]); expect(c.meaning).toMatch(/gap in the model, not a statement that no treatment exists/); continue; }
        expect(c.quotes.length, `${t.id}/${c.id} has a quote`).toBeGreaterThan(0);
        // A compiled card built from a card spec may quote a guideline's list line by line, and one line can be short
        // ("Asian ethnicity", one of the four polyp risk factors). It is allowed only beside a full sentence of the same
        // recommendation: the same source and the same grade. Anywhere else a short quote is a fragment and fails.
        const listLine = (q: (typeof c.quotes)[number]) => Boolean(t.compiled?.cards?.[c.id]) && Boolean(q.grade)
          && c.quotes.some((o) => o !== q && o.text.trim().length > 20 && o.source.url === q.source.url && o.grade === q.grade);
        for (const q of c.quotes) {
          expect(q.text.trim().length > 20 || listLine(q), `${t.id}/${c.id}: short quote "${q.text}"`).toBe(true);
          expect(isHttps(q.source.url), `${t.id}/${c.id}: ${q.source.url}`).toBe(true);
          expect(q.source.label.length).toBeGreaterThan(10);
        }
        expect(c.meaning.length).toBeGreaterThan(20);
      }
      for (const u of toolUrls(t)) expect(isHttps(u)).toBe(true);
    }
    // Every card of the polyp aid is a guideline recommendation and carries its grade.
    for (const c of toolById("gallbladder-polyp")!.cards) for (const q of c.quotes) expect(q.grade, c.id).toMatch(/recommendation/i);
  });

  it("maps every combination of answers to existing cards, and reaches every card", () => {
    for (const t of DECISION_TOOLS) {
      const seen = new Set<string>();
      const all = walk(t);
      expect(all.length).toBeGreaterThan(10);
      // Keep the full walk. Building several assertion objects and serialising
      // every answer on the success path cost more than deciding the cards.
      const errors: string[] = [];
      for (const a of all) {
        if (!isComplete(t, a)) errors.push(`incomplete: ${JSON.stringify(a)}`);
        const ids = t.decide(a);
        if (!ids.length) errors.push(`no card: ${JSON.stringify(a)}`);
        if (new Set(ids).size !== ids.length) errors.push(`duplicate card: ${JSON.stringify(a)}`);
        for (const id of ids) {
          if (!toolCard(t, id)) errors.push(`unknown card ${id}: ${JSON.stringify(a)}`);
          seen.add(id);
        }
      }
      expect(errors, t.id).toEqual([]);
      const unreachable = t.cards.map((c) => c.id).filter((id) => !seen.has(id));
      expect(unreachable, `${t.id}: unreachable cards`).toEqual([]);
      // Incomplete answers are not decided.
      expect(isComplete(t, {})).toBe(false);
    }
  });

  it("implements the eight polyp statements as the guideline orders them", () => {
    const t = toolById("gallbladder-polyp")!;
    const base: Answers = { size: "6to9", course: "first", shape: "pedunculated", age: "le60", psc: "no", asian: "no", symptoms: "no" };
    const head = (a: Answers) => t.decide({ ...base, ...a })[0];
    expect(head({ size: "ge10" })).toBe("surgery-10mm");
    expect(t.decide({ ...base, size: "ge10", course: "stable" })).toContain("reached-10");
    expect(head({})).toBe("follow-up");
    expect(head({ age: "gt60" })).toBe("surgery-6-9-risk");
    expect(head({ psc: "yes" })).toBe("surgery-6-9-risk");
    expect(head({ asian: "yes" })).toBe("surgery-6-9-risk");
    expect(head({ shape: "sessile" })).toBe("surgery-6-9-risk");
    expect(head({ size: "le5" })).toBe("no-follow-up");
    expect(head({ size: "le5", psc: "yes" })).toBe("follow-up");
    expect(head({ course: "grew" })).toBe("grew-2mm");
    expect(head({ course: "gone", size: "ge10" })).toBe("gone");
    expect(t.decide({ ...base, symptoms: "yes" })).toContain("symptoms");
    for (const a of enumerateAnswers(t)) expect(t.decide(a).at(-1)).toBe("ultrasound");
  });

  it("separates early from muscle-invasive incidental cancer and always names the UK route", () => {
    const t = toolById("incidental-gallbladder-cancer")!;
    const base: Answers = { t: "t2", margin: "clear", lvi: "absent", spill: "intact" };
    expect(t.decide({ ...base, t: "t1a" })[0]).toBe("no-further-surgery");
    expect(t.decide({ ...base, t: "tis", margin: "involved" })[0]).toBe("early-margin-involved");
    expect(t.decide(base)[0]).toBe("re-resection");
    expect(t.decide({ ...base, t: "t1b" })).toContain("t1b-debate");
    expect(t.decide({ ...base, t: "t3" })).not.toContain("t1b-debate");
    expect(t.decide({ ...base, margin: "involved" })).toContain("margin-involved");
    expect(t.decide({ ...base, spill: "perforated" })).toContain("perforated");
    for (const a of enumerateAnswers(t)) {
      const ids = t.decide(a);
      expect(ids.at(-1)).toBe("uk-pathway");
      if (a.t === "tis" || a.t === "t1a") expect(ids).not.toContain("re-resection"); else expect(ids).toContain("timing");
    }
  });

  it("quotes OnCo's standard-of-care rows exactly as the data has them", () => {
    for (const [setting, approach] of Object.entries(QUOTED_ROWS)) {
      const row = gallbladderStandardOfCare.find((r) => r.setting === setting);
      expect(row, setting).toBeTruthy();
      expect(row!.approach).toBe(approach);
    }
    const tnbc = graph().must("tnbc");
    for (const [setting, approach] of Object.entries(QUOTED_TNBC_ROWS)) {
      const row = tnbc.kind === "cancer" ? tnbc.standardOfCare.find((r) => r.setting === setting) : undefined;
      expect(row, setting).toBeTruthy();
      expect(row!.approach).toBe(approach);
    }
    const pancreatic = graph().must("pancreatic");
    for (const [setting, approach] of Object.entries(QUOTED_PANCREATIC_ROWS)) {
      const row = pancreatic.kind === "cancer" ? pancreatic.standardOfCare.find((r) => r.setting === setting) : undefined;
      expect(row, setting).toBeTruthy();
      expect(row!.approach).toBe(approach);
    }
    const colorectal = graph().must("colorectal");
    for (const [setting, approach] of Object.entries(QUOTED_COLORECTAL_ROWS)) {
      const row = colorectal.kind === "cancer" ? colorectal.standardOfCare.find((r) => r.setting === setting) : undefined;
      expect(row, setting).toBeTruthy();
      expect(row!.approach).toBe(approach);
    }
  });

  it("orders pancreatic treatment the way NICE NG85 does, by class, jaundice and fitness", () => {
    const t = toolById("pancreatic-first-treatment")!;
    const base: Answers = { stage: "resectable", jaundice: "no", fitness: "fit" };
    expect(t.decide(base)[0]).toBe("surgery-first");
    expect(t.decide({ ...base, jaundice: "yes" })).toContain("resectable-jaundice-no-drain");
    expect(t.decide({ ...base, jaundice: "yes" })).not.toContain("resectable-jaundice-stent");
    expect(t.decide({ ...base, fitness: "less-fit", jaundice: "yes" })).toEqual(expect.arrayContaining(["not-fit-for-surgery", "resectable-jaundice-stent", "after-surgery-chemo"]));
    expect(t.decide({ ...base, fitness: "not-fit" })).not.toContain("after-surgery-chemo");
    expect(t.decide({ ...base, stage: "borderline" })[0]).toBe("borderline-chemo-first");
    expect(t.decide({ ...base, stage: "borderline", jaundice: "yes" })).toContain("jaundice-before-chemo-stent");
    expect(t.decide({ ...base, stage: "locally-advanced" })[0]).toBe("locally-advanced-chemo");
    expect(t.decide({ ...base, stage: "locally-advanced", fitness: "not-fit" })[0]).toBe("la-not-fit");
    expect(t.decide({ ...base, stage: "metastatic" })[0]).toBe("metastatic-fit");
    expect(t.decide({ ...base, stage: "metastatic", fitness: "less-fit" })[0]).toBe("metastatic-less-fit");
    expect(t.decide({ ...base, stage: "metastatic", fitness: "not-fit" })[0]).toBe("metastatic-not-fit");
    expect(t.decide({ ...base, stage: "metastatic", fitness: "not-fit" })).not.toContain("second-line");
    expect(t.decide({ ...base, stage: "metastatic", jaundice: "yes" })).toContain("unresectable-jaundice-stent");
    for (const a of enumerateAnswers(t)) {
      const ids = t.decide(a);
      expect(ids.at(-1)).toBe("team");
      expect(ids).toContain("supportive-throughout");
      expect(new Set(ids).size).toBe(ids.length);
      if (a.stage === "resectable" || a.stage === "borderline") { expect(ids).toContain("bypass-if-unresectable-at-surgery"); expect(ids).not.toContain("unresectable-jaundice-stent"); }
      else { expect(ids).not.toContain("after-surgery-chemo"); expect(ids).not.toContain("not-fit-for-surgery"); }
    }
  });

  it("offers localised prostate cancer by Cambridge Prognostic Group, and shows box 2 only where it applies", () => {
    const t = toolById("prostate-localised")!;
    const base: Answers = { risk: "cpg2", radical: "considering", priority: "unsure" };
    expect(t.decide({ ...base, risk: "cpg1" })[0]).toBe("cpg1-active-surveillance");
    expect(t.decide(base)[0]).toBe("cpg2-three-way-choice");
    expect(t.decide({ ...base, risk: "cpg3" })[0]).toBe("cpg3-radical-first");
    expect(t.decide({ ...base, risk: "cpg4-5" })[0]).toBe("cpg4-5-no-surveillance");
    expect(t.decide({ ...base, risk: "unknown" })[0]).toBe("risk-unknown");
    expect(t.decide({ ...base, radical: "not-suitable" })[0]).toBe("not-suitable-watchful-waiting");
    // Box 2 was built on CPG 1 to 3 disease, so the harm cards are not shown for CPG 4 and 5.
    for (const a of enumerateAnswers(t)) {
      const ids = t.decide(a);
      const boxTwo = ["protect-survival", "protect-urinary", "protect-sexual", "protect-bowel"];
      if (a.risk === "cpg4-5" || a.radical === "not-suitable") expect(ids.some((id) => boxTwo.includes(id)), JSON.stringify(a)).toBe(false);
      else for (const id of boxTwo) expect(ids, JSON.stringify(a)).toContain(id);
      if (a.risk === "cpg1") expect(ids).not.toContain("adt-with-radiotherapy");
      if (a.radical === "not-suitable") expect(ids).not.toContain("surveillance-protocol");
    }
    // What the man says he is most worried about decides which service card he is sent to, and the order of the harms.
    expect(t.decide({ ...base, priority: "continence" })).toContain("continence-services");
    expect(t.decide({ ...base, priority: "sexual" })[2]).toBe("protect-sexual");
    expect(t.decide({ ...base, priority: "sexual" })).toContain("sexual-services");
    expect(t.decide({ ...base, priority: "progression" })).toContain("progression-and-follow-up");
    expect(t.decide(base)).toContain("decision-aid-and-nomograms");
  });

  it("reads the triple-negative pathology report the way NICE and the trials do", () => {
    const t = toolById("tnbc-after-chemotherapy")!;
    const base: Answers = { response: "rcb23", brca: "none", pembro: "yes" };
    expect(t.decide({ ...base, response: "pcr" })[0]).toBe("pcr");
    expect(t.decide(base)[0]).toBe("capecitabine");
    expect(t.decide({ ...base, brca: "variant" })[0]).toBe("olaparib");
    expect(t.decide({ ...base, brca: "variant" })).toContain("brca-family");
    expect(t.decide({ ...base, brca: "not-tested" })[0]).toBe("get-tested");
    expect(t.decide({ ...base, response: "unknown" })[0]).toBe("rcb-not-reported");
    expect(t.decide({ ...base, response: "pcr", brca: "variant" })).toContain("pcr-brca");
    expect(t.decide({ ...base, response: "pcr", brca: "variant" })).not.toContain("olaparib");
    expect(t.decide({ ...base, response: "pcr" })).not.toContain("capecitabine");
    for (const a of enumerateAnswers(t)) {
      const ids = t.decide(a);
      expect(ids.at(-1)).toBe("follow-up");
      expect(ids).toContain(a.pembro === "yes" ? "pembro-continues" : "no-pembro");
      if (a.response === "pcr") { expect(ids).not.toContain("olaparib"); expect(ids).not.toContain("capecitabine"); expect(ids).not.toContain("rcb-class"); }
    }
  });

  it("links only to pages that exist, and follows house style", () => {
    for (const t of DECISION_TOOLS) {
      const hrefs = [...t.links.map((l) => l.href), ...t.cards.flatMap((c) => (c.links ?? []).map((l) => l.href))];
      const broken = hrefs.filter((h) => !internalResolves(h));
      expect(broken, `${t.id}: broken links`).toEqual([]);
      const prose = [t.title, t.lede, ...t.notes, ...t.questions, ...t.cards.flatMap((c) => [c.title, c.meaning, ...(c.questions ?? [])]), ...t.inputs.flatMap((i) => [i.label, i.hint ?? "", ...i.options.map((o) => o.label)])];
      for (const s of prose) expect(s, s).not.toMatch(/—/);
    }
  });

  it("is in the navigation and the tools index lists every tool", () => {
    expect(NAV_GROUPS.flatMap((g) => g.items).some((i) => i.href === "/tools/")).toBe(true);
    const html = render(createElement(ToolsIndexPage));
    // next/link drops the trailing slash when rendered outside the Next runtime, so match either form.
    for (const t of DECISION_TOOLS) expect(html).toMatch(new RegExp(`href="${toolRoute(t.id).replace(/\/$/, "")}/?"`));
  });
});

describe("decision tools: pages", () => {
  it("render without JavaScript to their questions, a note and every statement", async () => {
    const params = generateStaticParams();
    expect(params.map((p) => p.id).sort()).toEqual(DECISION_TOOLS.map((t) => t.id).sort());
    for (const { id } of params) {
      const t = toolById(id)!;
      const html = render(await ToolPage({ params: Promise.resolve({ id }) }));
      const text = unescape(html);
      for (const i of t.inputs) { expect(text).toContain(i.label); for (const o of i.options) expect(text, `${id}: option ${o.label}`).toContain(o.label); }
      expect(text).toContain("Without JavaScript, every statement the aid can show is listed further down the page.");
      expect(text).toMatch(/educational aid/i);
      for (const c of t.cards) {
        expect(text, `${id}: card ${c.id} title`).toContain(c.title);
        for (const q of c.quotes) { expect(text, `${id}: quote in ${c.id}`).toContain(q.text.replace(/\s+/g, " ")); expect(html).toContain(`href="${q.source.url.replace(/&/g, "&amp;")}"`); }
      }
      // Answers are not decided on the server: no result card is marked as the headline before the reader chooses.
      expect(html).not.toContain(">Headline<");
    }
  });
});
