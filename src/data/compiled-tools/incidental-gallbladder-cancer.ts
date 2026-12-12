import { incidentalGallbladderCancerTool as reference } from "@/data/decision-tools/incidental-gallbladder-cancer";
import { incidentalGallbladder } from "@/data/reasoning/incidental-gallbladder";
import type { ToolSource } from "@/lib/decision-tool-core";
import type { CardSpec, CompileConfig, CompiledAnswer, QuoteRef } from "@/lib/reasoning/decision-compiler";

/**
 * THE INCIDENTAL GALLBLADDER CANCER AID, COMPILED FROM THE ARGUMENT GRAPH (shadow).
 *
 * Compiles `incidental-gallbladder-decision` into an aid under the hand-written aid's id. It is proved equal to the
 * hand-written aid in src/data/decision-tools/incidental-gallbladder-cancer.ts by
 * src/data/decision-tools/incidental-gallbladder-cancer.test.ts: the same cards in the same order with the same
 * statuses on all 180 combinations of answers, on the server and in the browser; the same questions; and on every card
 * the same words, certainty, claims and papers, with a proof that verifies.
 *
 * What the graph decides here: two cards are the model's options. The staging card is `stage`, which applies exactly
 * for T1b to T3; the UK pathway card is `review`, which applies to every reader of this aid. The other cards are
 * companions on the report's answers. The options that turn on fitness for a second operation, or on recovery from
 * one, are not cards: the reference never assumes either, and an option card that did would show as "may apply".
 *
 * Quotes are the graph's lines, cited under the reference's labels where the graph quotes the same paper by its PubMed
 * id (`citeAs`). Five reference passages have no graph line: three OnCo standard-of-care rows and two paper-record
 * summaries are replaced by the graph's guideline or abstract lines, and two further passages (the Ethun conclusion
 * and the Søreide note on adjuvant use, which the graph holds only as a defeater's quote) are left out. The test pins
 * each by card and position.
 */

const source = (doi: string): ToolSource => {
  const s = reference.sources.find(x => x.url === `https://doi.org/${doi}`);
  if (!s) throw new Error(`incidental-gallbladder: no reference source ${doi}`);
  return s;
};
// The reference cites these two papers as OnCo paper records. The compiled cards quote their abstracts instead.
const abstractOf = (doi: string): ToolSource => ({ label: source(doi).label.replace(/^OnCo paper record: /, ""), url: source(doi).url });
const PUBMED = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;

function at(claim: string, line = 0, more: Partial<QuoteRef> = {}): QuoteRef {
  return { claim: `igbc-${claim}`, line, ...more };
}
const SAMPLED = "within high incidence areas, the assessment of routine gallbladder specimens should include the microscopic evaluation of a minimum of three sections and the cystic duct margin; specimens with dysplasia or proven cancer should be extensively sampled.";
const sampled = at("sample", 0, { excerpt: SAMPLED });

function card(id: string, ...quotes: QuoteRef[]) {
  const c = reference.cards.find(x => x.id === id);
  const consumer = incidentalGallbladder.consumers.find(x => x.card === id);
  if (!c || !consumer) throw new Error(`incidental-gallbladder: no reference card or consumer ${id}`);
  const { title, meaning, questions, links, tone, action, intensity, subject, qualifies, supportingClaim } = c;
  return { id, title, meaning, questions, links, safety: { tone, action, intensity, subject, qualifies, supportingClaim }, claims: consumer.claims, quotes };
}

const sets: Record<string, (v: string) => CompiledAnswer["set"]> = {
  t: v => ({ gallbladderT: [v] }),
  margin: v => ({ cysticDuctMargin: [v] }),
  lvi: v => ({ gallbladderInvasion: [v] }),
  spill: v => ({ gallbladderSpill: [v] }),
};

const early = ["tis", "t1a"];
const invasive = ["t1b", "t2", "t3"];

export const INCIDENTAL_GALLBLADDER_CARDS: CardSpec[] = [
  { ...card("no-further-surgery", at("mucosa"), at("observe")), companion: { t: early, margin: ["clear"] } },
  { ...card("early-margin-involved", at("duct"), sampled), companion: { t: early, margin: ["involved"] } },
  { ...card("early-margin-unknown", sampled), companion: { t: early, margin: ["unknown"] } },
  { ...card("re-resection", at("completion"), at("completion", 1), at("extent", 1), at("extent")), companion: { t: ["t2", "t3"] } },
  { ...card("t1b-debate", at("completion"), at("t1b-dss"), at("completion", 1, { excerpt: "The type, extent and timing of reresection remain controversial." })), companion: { t: ["t1b"] } },
  { ...card("margin-involved", at("duct")), companion: { t: invasive, margin: ["involved"] } },
  { ...card("margin-clear", at("duct")), companion: { t: invasive, margin: ["clear"] } },
  { ...card("margin-unknown", at("duct"), sampled), companion: { t: invasive, margin: ["unknown"] } },
  { ...card("timing", at("window"), at("pool"), at("stage", 2)), companion: { t: invasive } },
  { ...card("staging", at("stage"), at("stage", 3), at("stage", 1), at("nodes", 1), at("nodes")), option: "stage" },
  { ...card("lvi-present", at("pni"), at("depth")), companion: { lvi: ["present"] } },
  { ...card("lvi-absent", at("pni")), companion: { lvi: ["absent"] } },
  { ...card("lvi-unknown", at("pni")), companion: { lvi: ["unknown"] } },
  { ...card("perforated", at("perforation"), at("port-rate")), companion: { spill: ["perforated"] } },
  { ...card("intact", at("perforation"), at("port-rate")), companion: { spill: ["intact", "bag"] } },
  { ...card("spill-unknown", at("perforation")), companion: { spill: ["unknown"] } },
  { ...card("adjuvant", at("offer"), at("radiation", 1), at("completed-dfs"), at("matched")), companion: { t: ["t2", "t3"] } },
  { ...card("uk-pathway", at("uk-rate", 0, { join: [at("uk-dfs")], joinWith: " " }), at("nodal-dfs")), option: "review" },
];

export const incidentalGallbladderCompiledConfig: CompileConfig = {
  // Proved at parity; not yet served. src/components/CardEvidenceProvenance.test.ts renders this id as its example of
  // a classic aid, so serving it moves that fixture to another classic aid first.
  status: "shadow", toolId: reference.id, cancerId: reference.cancerId, entityIds: reference.entityIds,
  title: reference.title, short: reference.short, lede: reference.lede, icon: reference.icon, guideline: reference.guideline,
  toolQuestions: reference.questions, links: reference.links, asOf: reference.asOf,
  // The third note described the OnCo care rows the reference quotes. The compiled cards quote guideline lines instead.
  notes: [reference.notes[0], reference.notes[1], "The ESMO 2023 biliary guideline's recommendation text is behind the journal's subscription and is not quoted."],
  sources: reference.sources.filter(s => !/^OnCo /.test(s.label)),
  citeAs: {
    [PUBMED("26172135")]: reference.guideline,
    [PUBMED("30582640")]: source("10.1002/bjs.11035"),
    [PUBMED("27784058")]: source("10.1001/jamasurg.2016.3642"),
    [PUBMED("42013358")]: source("10.1093/bjs/znag050"),
    [PUBMED("42399203")]: source("10.1016/j.hpb.2026.06.009"),
    [PUBMED("30562839")]: abstractOf("10.1002/jhbp.593"),
    [PUBMED("41436297")]: abstractOf("10.1016/j.hpb.2025.12.017"),
  },
  questions: reference.inputs.map(i => ({
    ...i, options: i.options.map(({ riskFeature, ...o }) => ({ ...o, ...(riskFeature ? { riskFeature: true as const } : {}), set: sets[i.id](o.value) })),
  })),
  unstated: [{
    dimension: "gallbladderOperation", values: ["after-cholecystectomy"],
    reason: "The aid is for a cancer found in a gallbladder removed for another reason: every reader has had the cholecystectomy and no second operation yet.",
  }],
  unasked: [
    { dimension: "resectability", label: "Whether a second operation is possible", reason: "The specialist team decides this after staging. The aid covers Tis to T3 with no known spread, as its notes say." },
    { dimension: "treatmentFitness", label: "Fitness for a second operation", reason: "Fitness is the specialist team's assessment. The cards about a second operation say it depends on that assessment." },
    { dimension: "phase", label: "Recovery from a second operation", reason: "Chemotherapy after a second operation is a later decision. The adjuvant card looks ahead to it without assuming the operation." },
    { dimension: "performanceStatus", label: "Performance status after a second operation", reason: "Fitness for chemotherapy is assessed after recovery from a second operation, which no reader of this aid has had yet." },
  ],
  cards: INCIDENTAL_GALLBLADDER_CARDS,
  uncarded: [
    { option: "observe", branches: [0], reason: "The clear-margin Tis or T1a card shows on those two answers and asks whether the whole specimen was examined." },
    { option: "duct", branches: [0], reason: "The involved-margin cards show on the margin answer, one for Tis or T1a and one for deeper cancers." },
    ...["t1b-resection", "t1b-surveillance"].map(option => ({
      option, branches: [0], reason: "The T1b card discusses completion surgery and its contested benefit together, without assuming fitness for a second operation.",
    })),
    { option: "completion", branches: [0], reason: "The re-resection card conditions a second operation on staging and on a fitness assessment the aid does not ask." },
    { option: "timing", branches: [0], reason: "The timing card shows for T1b to T3 without assuming fitness for a second operation." },
    ...["t1b-capecitabine", "capecitabine"].map(option => ({
      option, branches: [0], reason: "Chemotherapy follows recovery from a second operation. The adjuvant card looks ahead to it for T2 or T3.",
    })),
  ],
};
