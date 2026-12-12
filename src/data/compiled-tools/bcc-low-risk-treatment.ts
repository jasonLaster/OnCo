import { bccLowRiskTreatmentTool as reference } from "@/data/decision-tools/bcc-low-risk-treatment";
import { bccTreatment } from "@/data/reasoning/bcc-treatment";
import type { CompileConfig, QuoteRef } from "@/lib/reasoning/decision-compiler";

// Only the presentation, safety annotations and consumer claims come from the old aid.
// The quoted words come from claim evidence, including both arms of the Mohs trial.
function at(claim: string, line = 0, join?: QuoteRef[], joinWith: QuoteRef["joinWith"] = " "): QuoteRef {
  return { claim: "bcc-" + claim, line, ...(join ? { join, joinWith } : {}) };
}

function card(id: string, ...quotes: QuoteRef[]) {
  const c = reference.cards.find(x => x.id === id);
  const consumer = bccTreatment.consumers.find(x => x.card === id);
  if (!c || !consumer) throw new Error(`Missing BCC reference card or consumer ${id}`);
  const { title, meaning, questions, links, tone, action, intensity, subject, qualifies, supportingClaim } = c;
  return { id, title, meaning, questions, links, safety: { tone, action, intensity, subject, qualifies, supportingClaim }, claims: consumer.claims, quotes };
}

// Publish the same sources under the reference's labels and links. The graph cites
// the trial abstracts by PubMed id and the original aid cites the papers by DOI.
function paper(doi: string) {
  const source = reference.sources.find(s => s.url === "https://doi.org/" + doi);
  if (!source) throw new Error(`Missing BCC source ${doi}`);
  return source;
}

const high = ["mohs", "immune"];
const other = ["trunk-limb", "face"];

export const bccLowRiskTreatmentCompiledConfig: CompileConfig = {
  status: "served", toolId: reference.id, cancerId: reference.cancerId, entityIds: reference.entityIds,
  title: reference.title, short: reference.short, lede: reference.lede, icon: reference.icon, guideline: reference.guideline,
  toolQuestions: reference.questions, notes: reference.notes, links: reference.links, asOf: reference.asOf,
  sources: reference.sources,
  citeAs: {
    ...Object.fromEntries(reference.sources.map(s => [s.url, s])),
    "https://pubmed.ncbi.nlm.nih.gov/33202063/": paper("10.1002/14651858.CD003412.pub3"),
    "https://pubmed.ncbi.nlm.nih.gov/27932240/": paper("10.1016/j.jid.2016.10.019"),
    "https://pubmed.ncbi.nlm.nih.gov/24332516/": paper("10.1016/S1470-2045(13)70530-8"),
    "https://pubmed.ncbi.nlm.nih.gov/29045820/": paper("10.1016/j.jid.2017.09.033"),
    "https://pubmed.ncbi.nlm.nih.gov/25262378/": paper("10.1016/j.ejca.2014.08.018"),
    "https://pubmed.ncbi.nlm.nih.gov/11115165/": paper("10.1001/archderm.136.12.1524"),
  },
  questions: reference.inputs.map(i => ({
    ...i, options: i.options.map(({ riskFeature, ...o }) => ({
      ...o, ...(riskFeature ? { riskFeature: true as const } : {}),
      ...(i.id === "subtype" ? { set: { bccSubtype: [o.value === "highrisk" ? "other" : o.value] } } : {}),
    })),
  })),
  derived: [
    {
      id: "screen", label: "Risk features from the biopsy, site and medicines", from: ["subtype", "site", "immune"],
      // A site alone cannot establish low clinical risk. Keep the two sites separate for the
      // curettage and observation discussions without asserting a size or a clinical assessment.
      answers: [
        ...high.map(value => ({ value, set: { bccRisk: ["high"] } })),
        ...other.map(value => ({ value, set: {} })),
      ],
      derive: ({ subtype, site, immune }) => subtype === "highrisk" || site === "hzone" ? "mohs"
        : immune === "yes" ? "immune" : site === "lowrisk" ? "trunk-limb" : "face",
    },
    {
      id: "comparison", label: "Which comparison matters most", from: ["priority"],
      answers: [
        { value: "surgery", set: { bccExcision: ["suitable-and-accepted"] } },
        { value: "alternatives", set: {} },
      ],
      derive: ({ priority }) => priority === "cure" ? "surgery" : "alternatives",
    },
  ],
  unasked: [{ dimension: "bccPresentation", label: "Whether this is the first occurrence", reason: "A nodular biopsy alone cannot tell us whether this cancer has come back." }],
  listOrder: reference.cards.map(c => c.id),
  cards: [
    { ...card("immunosuppressed", at("immune"), at("transplant", 1, [at("transplant")], " … ")), companion: { immune: ["yes"] } },
    { ...card("high-risk-surgery", at("mohs-selection"), at("avoid-topicals"), at("risk", 3, [at("risk", 4)], " … "), at("review-scope", 1)), companion: { screen: high } },
    { ...card("mohs-site", at("mohs-selection", 3), at("mohs-primary", 0, [at("mohs-recurrent")])), companion: { screen: ["mohs"] } },
    { ...card("mohs-day", at("mohs-time", 2, [at("mohs-time", 3)], " … "), at("mohs-time", 1)), companion: { screen: ["mohs"] } },
    { ...card("radiotherapy", at("rt-recurrence", 0, [at("rt-appearance")]), at("rt-exclusions")), companion: { screen: high, priority: ["avoid"] } },
    { ...card("cure-priority", at("excision"), at("sins-control", 2, [at("sins-control", 7)], " … "), at("mohs-primary", 2)), companion: { screen: other, comparison: ["surgery"] } },
    { ...card("superficial-choice", at("alternatives"), at("dutch-control"), at("alternatives", 1)), companion: { screen: other, subtype: ["superficial"], comparison: ["alternatives"] } },
    { ...card("nodular-not-superficial", at("alternatives"), at("pdt-nodular"), at("sins-control", 4)), companion: { screen: other, subtype: ["nodular"], comparison: ["alternatives"] } },
    { ...card("cream-what-it-costs", at("sins-harms", 0, [at("sins-harms", 2)], " … "), at("sins-control", 5)), companion: { screen: other, subtype: ["superficial"], priority: ["look", "avoid"] } },
    { ...card("no-treatment", at("observation"), at("observation", 1)), companion: { screen: ["trunk-limb"], priority: ["avoid"] } },
    { ...card("cosmetic", at("imi-appearance", 1, [at("imi-appearance")]), at("pdt-appearance")), companion: { screen: other, priority: ["look"] } },
    { ...card("time-cost", at("sins-control", 6), at("mohs-time", 4, [at("mohs-time"), at("mohs-time", 3)], " … ")), companion: { screen: other, priority: ["time"] } },
    { ...card("curettage", at("curettage"), at("curettage", 1)), companion: { screen: ["trunk-limb"] } },
    // This is the trial comparison on every path. No answer establishes that the reader
    // has declined surgery, or that the trial results apply to a high-risk cancer.
    {
      ...card("surgery-highest", at("review-scope", 2, [at("review-scope", 3)], " … "), at("sins-control")),
      options: ["bcc-excision", "bcc-imiquimod"],
      appliesWhileOpen: { derived: ["screen", "comparison"], reason: "The card compares excision and imiquimod in low-risk disease and explicitly limits what this tells us about high-risk disease." },
    },
    { ...card("follow-up", at("new-primary"), at("follow")), companion: {} },
  ],
  uncarded: [
    { option: "bcc-mohs", branches: [0], reason: "The high-risk discussion covers surgery. The Mohs details need a site or subtype flag specifically." },
    { option: "bcc-watch", branches: [0], reason: "The aid discusses observation only on the trunk or limbs when avoiding surgery matters most." },
    { option: "bcc-nodular-imiquimod", branches: [0], reason: "The nodular card asks about the evidence without assuming that the cancer is a first occurrence." },
    ...["bcc-fluorouracil", "bcc-pdt"].map(option => ({ option, branches: [0], reason: "The superficial discussion quotes these treatments together without deciding whether surgery is suitable." })),
  ],
};
