import { expect, test } from "bun:test";
import {
  buildPrompt,
  fallbackParseQuery,
  parseClaimQuery,
  parseModelJson,
  parseWithGateway,
  resolveFacetValue,
  validateParsedFilters,
} from "../convex/aiSearch.js";

const opt = (value: string, label = value, count = 1) => ({ value, label, count });
const facets = {
  cancers: [opt("breast-cancer", "Breast cancer"), opt("non-small-cell-lung-cancer", "Non-small cell lung cancer")],
  subtypes: [
    opt("triple-negative", "Triple-negative (TNBC)"),
    opt("her2-positive", "HER2+"),
    opt("hr-positive-her2-negative", "HR+ / HER2-"),
    opt("brca-mutated", "BRCA mutated"),
  ],
  settings: [opt("adjuvant", "Adjuvant"), opt("metastatic", "Metastatic"), opt("neoadjuvant", "Neoadjuvant")],
  stages: [opt("I", "Stage I"), opt("II", "Stage II"), opt("III", "Stage III"), opt("IV", "Stage IV")],
  rcb: [opt("rcb-any", "Any RCB / residual disease"), opt("rcb-ii", "RCB-II"), opt("pcr", "pCR (pathologic complete response)")],
  drugs: [
    opt("pembrolizumab"),
    opt("trastuzumab-deruxtecan", "Trastuzumab deruxtecan"),
    opt("sacituzumab-govitecan", "Sacituzumab govitecan"),
    opt("capecitabine"),
    opt("olaparib"),
    opt("osimertinib"),
    opt("durvalumab"),
  ],
  targets: [opt("her2", "HER2"), opt("trop2", "TROP2")],
  payloads: [opt("topoisomerase-i-inhibitor", "Topoisomerase I inhibitor")],
  endpoints: [
    opt("overall-survival", "Overall survival (OS)"),
    opt("progression-free-survival", "Progression-free survival (PFS)"),
    opt("pathologic-complete-response", "Pathologic complete response (pCR)"),
    opt("adverse-event", "Adverse event / toxicity"),
  ],
  claimKinds: [opt("efficacy-result", "Efficacy result"), opt("safety-result", "Safety result")],
};

const gateway = (body: unknown, init: { ok?: boolean; status?: number } = {}) =>
  (async () => ({
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: async () => body,
  })) as unknown as typeof fetch;
const reply = (content: unknown) => ({ choices: [{ message: { content: JSON.stringify(content) } }] });

test("is a Convex action", () => {
  const fn = parseClaimQuery as unknown as { isAction?: boolean; isPublic?: boolean };
  expect(fn.isAction).toBe(true);
  expect(fn.isPublic).toBe(true);
});

test("resolves clinical shorthand to canonical slugs", () => {
  expect(resolveFacetValue("subtype", "TNBC", facets)).toBe("triple-negative");
  expect(resolveFacetValue("subtype", "HER2+", facets)).toBe("her2-positive");
  expect(resolveFacetValue("drug", "pembro", facets)).toBe("pembrolizumab");
  expect(resolveFacetValue("drug", "T-DXd", facets)).toBe("trastuzumab-deruxtecan");
  expect(resolveFacetValue("drug", "SG", facets)).toBe("sacituzumab-govitecan");
  expect(resolveFacetValue("endpoint", "OS", facets)).toBe("overall-survival");
  expect(resolveFacetValue("endpoint", "PFS", facets)).toBe("progression-free-survival");
  expect(resolveFacetValue("endpoint", "pCR", facets)).toBe("pathologic-complete-response");
  expect(resolveFacetValue("stage", "Stage III", facets)).toBe("III");
  expect(resolveFacetValue("cancer", "breast cancer", facets)).toBe("breast-cancer");
  expect(resolveFacetValue("drug", "Pembrolizumab", facets)).toBe("pembrolizumab");
});

test("an alias to a slug the corpus lacks resolves to nothing", () => {
  expect(resolveFacetValue("drug", "nivo", facets)).toBeUndefined();
});

test("validator strips hallucinated slugs and keeps real ones", () => {
  const { filters, rejected } = validateParsedFilters(
    {
      cancer: "breast-cancer",
      drug: "made-up-drug-xyz",
      subtype: "TNBC",
      endpoint: "OS",
      signal: "toxicity",
      sort: "bogus",
      onlyConflicts: true,
      explanation: "ignored",
    },
    facets,
  );
  expect(filters).toEqual({
    cancer: "breast-cancer",
    subtype: "triple-negative",
    endpoint: "overall-survival",
    signal: "safety",
    onlyConflicts: true,
  });
  expect(rejected.map(r => r.key).sort()).toEqual(["drug"]);
  expect(filters).not.toHaveProperty("drug");
});

test("validator keeps a readable rejected phrase as free text but not a slug-shaped guess", () => {
  expect(validateParsedFilters({ drug: "Lonsurf" }, facets).filters).toEqual({ q: "Lonsurf" });
  expect(validateParsedFilters({ drug: "some-invented-slug" }, facets).filters).toEqual({});
});

test("validator drops unknown signals, accepts the nested filters shape and string booleans", () => {
  const out = validateParsedFilters({ filters: { signal: "practice", hideZero: "true", sort: "latest" } }, facets);
  expect(out.filters).toEqual({ hideZero: true, sort: "newest" });
});

test("prompt lists every small enum in full and is deterministic", () => {
  const a = buildPrompt("adjuvant TNBC pembrolizumab safety", facets);
  const b = buildPrompt("adjuvant TNBC pembrolizumab safety", facets);
  expect(a).toEqual(b);
  for (const v of ["triple-negative", "adjuvant", "rcb-ii", "her2", "topoisomerase-i-inhibitor", "overall-survival", "safety-result", "III"])
    expect(a.system).toContain(v);
  for (const s of ["clinical", "efficacy", "safety", "conduct"]) expect(a.system).toContain(s);
  expect(a.user).toContain("adjuvant TNBC pembrolizumab safety");
});

test("prompt trims long drug lists but always keeps a drug the query mentions", () => {
  const many = Array.from({ length: 450 }, (_, i) => opt(`drug-${i}`, `Drug ${i}`));
  const big = { ...facets, drugs: [...many, opt("rare-drug-zebrafish", "Rare drug zebrafish")] };
  const { system } = buildPrompt("rare drug zebrafish toxicity", big);
  expect(system).toContain("rare-drug-zebrafish");
  expect(system).not.toContain("drug-300");
  expect(system.length).toBeLessThan(20_000);
});

test("fallback parser maps a natural phrase to filters", () => {
  const f = fallbackParseQuery("adjuvant TNBC capecitabine survival", facets);
  expect(f).toMatchObject({
    setting: "adjuvant",
    subtype: "triple-negative",
    drug: "capecitabine",
    endpoint: "overall-survival",
    signal: "efficacy",
  });
  const g = fallbackParseQuery("HER2+ metastatic T-DXd safety conflicts", facets);
  expect(g).toMatchObject({
    subtype: "her2-positive",
    setting: "metastatic",
    drug: "trastuzumab-deruxtecan",
    signal: "safety",
    onlyConflicts: true,
  });
  expect(fallbackParseQuery("stage III NSCLC durvalumab decision claims", facets)).toMatchObject({
    stage: "III",
    cancer: "non-small-cell-lung-cancer",
    drug: "durvalumab",
    onlyDecisions: true,
  });
  expect(fallbackParseQuery("BRCA olaparib toxicity", facets)).toMatchObject({
    subtype: "brca-mutated",
    drug: "olaparib",
    endpoint: "adverse-event",
    signal: "safety",
  });
});

test("fallback uses the raw phrase as text only when nothing is recognised", () => {
  expect(fallbackParseQuery("xyzzy plugh", facets)).toEqual({ q: "xyzzy plugh" });
});

test("parseModelJson tolerates fences and prose", () => {
  expect(parseModelJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  expect(parseModelJson('Sure! {"a":1} done')).toEqual({ a: 1 });
  expect(parseModelJson("nope")).toBeNull();
});

test("gateway success is validated and labelled with the model", async () => {
  let seen: { url: string; init: RequestInit } | undefined;
  const fetchImpl = (async (url: string, init: RequestInit) => {
    seen = { url, init };
    return {
      ok: true,
      status: 200,
      json: async () =>
        reply({
          subtype: "TNBC",
          drug: "pembro",
          setting: "adjuvant",
          signal: "safety",
          rcb: "rcb-ii",
          endpoint: "hallucinated-endpoint",
          explanation: "Adjuvant TNBC pembrolizumab safety claims in RCB-II.",
        }),
    };
  }) as unknown as typeof fetch;
  const out = await parseWithGateway("adjuvant TNBC pembrolizumab safety with RCB-II", facets, { AI_GATEWAY_API_KEY: "k" }, fetchImpl);
  expect(out.mode).toBe("ai-gateway");
  expect(out.model).toBe("google/gemini-2.5-flash");
  expect(out.filters).toEqual({
    subtype: "triple-negative",
    drug: "pembrolizumab",
    setting: "adjuvant",
    signal: "safety",
    rcb: "rcb-ii",
  });
  expect(out.appliedCount).toBe(5);
  expect(out.explanation).toContain("pembrolizumab");
  expect(seen!.url).toBe("https://ai-gateway.vercel.sh/v1/chat/completions");
  const headers = seen!.init.headers as Record<string, string>;
  expect(headers.authorization).toBe("Bearer k");
  const body = JSON.parse(String(seen!.init.body));
  expect(body).toMatchObject({
    model: "google/gemini-2.5-flash",
    temperature: 0,
    max_tokens: 4096,
    reasoning: { effort: "low" },
    response_format: { type: "json_object" },
  });
  expect(body.messages[0].content).toContain("triple-negative");
});

test("env overrides pick the model and URL", async () => {
  let url = "";
  let model = "";
  const fetchImpl = (async (u: string, init: RequestInit) => {
    url = u;
    model = JSON.parse(String(init.body)).model;
    return { ok: true, status: 200, json: async () => reply({ drug: "olaparib" }) };
  }) as unknown as typeof fetch;
  const out = await parseWithGateway(
    "olaparib",
    facets,
    { AI_GATEWAY_API_KEY: "k", AI_GATEWAY_MODEL: "openai/gpt-5-mini", AI_GATEWAY_URL: "https://gw.example/v1/chat/completions" },
    fetchImpl,
  );
  expect([url, model, out.model]).toEqual(["https://gw.example/v1/chat/completions", "openai/gpt-5-mini", "openai/gpt-5-mini"]);
});

test("missing key falls back without calling the network", async () => {
  let called = false;
  const fetchImpl = (async () => {
    called = true;
    throw new Error("should not be called");
  }) as unknown as typeof fetch;
  const out = await parseWithGateway("HER2+ metastatic T-DXd", facets, {}, fetchImpl);
  expect(called).toBe(false);
  expect(out.mode).toBe("fallback");
  expect(out.model).toBeNull();
  expect(out.filters).toMatchObject({ subtype: "her2-positive", drug: "trastuzumab-deruxtecan" });
  expect(out.warning).toContain("AI_GATEWAY_API_KEY");
});

test("timeout, HTTP error and bad JSON all degrade to the local parser", async () => {
  const timeout = (async () => {
    throw new DOMException("timed out", "TimeoutError");
  }) as unknown as typeof fetch;
  const a = await parseWithGateway("BRCA olaparib toxicity", facets, { AI_GATEWAY_API_KEY: "k" }, timeout);
  expect(a.mode).toBe("fallback");
  expect(a.warning).toContain("timed out");
  expect(a.filters.drug).toBe("olaparib");

  const b = await parseWithGateway("BRCA olaparib toxicity", facets, { AI_GATEWAY_API_KEY: "k" }, gateway({}, { ok: false, status: 429 }));
  expect(b.mode).toBe("fallback");
  expect(b.warning).toContain("429");

  const c = await parseWithGateway("BRCA olaparib toxicity", facets, { AI_GATEWAY_API_KEY: "k" }, gateway({ choices: [{ message: { content: "not json" } }] }));
  expect(c.mode).toBe("fallback");
});

test("a gateway reply with only hallucinated filters falls back", async () => {
  const out = await parseWithGateway("capecitabine", facets, { AI_GATEWAY_API_KEY: "k" }, gateway(reply({ drug: "not-a-real-drug" })));
  expect(out.mode).toBe("fallback");
  expect(out.filters).toEqual({ drug: "capecitabine" });
});

test("empty query and missing facets never throw", async () => {
  expect((await parseWithGateway("   ", facets, {})).appliedCount).toBe(0);
  const out = await parseWithGateway("pembrolizumab safety", null, {});
  expect(out.filters).toEqual({ signal: "safety" });
});

test("extracts one complete object without guessing between answers or accepting a partial wrapper", () => {
  const answer = { filters: { q: "POUT" }, explanation: 'Quoted "}" and { inside text' };
  expect(parseModelJson("Filters {example}: " + JSON.stringify(answer) + " {end}")).toEqual(answer);
  for (const invalid of ['{"filters":{"drug":"pembro"}', '{"q":"a"} {"q":"b"}', '[{"q":"a"}]', null])
    expect(parseModelJson(invalid)).toBeNull();
});

test("POUT survives split gateway text parts and ignores non-answer parts", async () => {
  const content = [
    { type: "reasoning", text: '{"q":"ignore"}' },
    { type: "text", text: 'Here are the filters: {"q":"PO' },
    { type: "text", text: 'UT urothelial","setting":"adjuvant","endpoint":"OS"}' },
  ];
  const out = await parseWithGateway("POUT urothelial adjuvant survival", facets, { AI_GATEWAY_API_KEY: "k" },
    gateway({ choices: [{ message: { content } }] }));
  expect(out.mode).toBe("ai-gateway");
  expect(out.filters).toEqual({ q: "POUT urothelial", setting: "adjuvant", endpoint: "overall-survival" });
});

test("caps reasoning so thinking tokens cannot exhaust max_tokens", async () => {
  let body: Record<string, unknown> = {};
  const fetchImpl = (async (_u: string, init: RequestInit) => {
    body = JSON.parse(String(init.body));
    return { ok: true, status: 200, json: async () => reply({ drug: "olaparib" }) };
  }) as unknown as typeof fetch;
  await parseWithGateway("olaparib", facets, { AI_GATEWAY_API_KEY: "k" }, fetchImpl);
  expect(body.max_tokens).toBeGreaterThan(2048);
  expect(body.reasoning).toEqual({ effort: "low" });
  // The gateway rejects effort combined with a reasoning token budget; send only one.
  expect(body.reasoning).not.toHaveProperty("max_tokens");
});

test("reports a token limit separately and falls back even if a prefix looks usable", async () => {
  const out = await parseWithGateway("adjuvant TNBC pembrolizumab safety conflicts", facets, { AI_GATEWAY_API_KEY: "k" },
    gateway({ choices: [{ finish_reason: "length", message: { content: '{"q":"partial"}' } }] }));
  expect(out.mode).toBe("fallback");
  expect(out.warning).toContain("token limit");
  expect(out.filters).toMatchObject({ subtype: "triple-negative", drug: "pembrolizumab", signal: "safety", onlyConflicts: true });
});

const mrdQuery = "ctDNA minimal residual disease predicting relapse in colorectal cancer after surgery";
const mrdFacets = {
  ...facets,
  cancers: [opt("colorectal", "Colorectal cancer")],
  settings: [opt("relapse", "Relapse")],
};

test("a failed gateway never narrows residual disease searches to residual cancer burden", async () => {
  const out = await parseWithGateway(mrdQuery, mrdFacets, { AI_GATEWAY_API_KEY: "k" },
    gateway({ choices: [{ message: { content: "{" } }] }));
  expect(out.mode).toBe("fallback");
  expect(out.filters).toEqual({ cancer: "colorectal", q: "ctDNA" });
  expect(out.explanation).not.toContain("RCB");
  for (const query of ["residual disease", "molecular residual disease", "minimal residual-disease"])
    expect(fallbackParseQuery(query, facets)).toEqual({ q: query });
});

test("explicit burden searches still use the requested RCB facet", () => {
  for (const query of ["any RCB", "residual cancer burden", "RCB-any"])
    expect(fallbackParseQuery(query, facets)).toEqual({ rcb: "rcb-any" });
  expect(fallbackParseQuery("residual disease RCB-II", facets)).toEqual({ rcb: "rcb-ii" });
});

test("a valid but unrequested rcb-any proposal is removed along with its explanation", async () => {
  const fetchImpl = gateway(reply({ cancer: "colorectal", rcb: "rcb-any", explanation: "Any RCB." }));
  const out = await parseWithGateway(mrdQuery, mrdFacets, { AI_GATEWAY_API_KEY: "k" }, fetchImpl);
  expect(out.filters).toEqual({ cancer: "colorectal" });
  expect(out.appliedCount).toBe(1);
  expect(out.explanation).not.toContain("RCB");
  const explicit = await parseWithGateway("any RCB", facets, { AI_GATEWAY_API_KEY: "k" }, gateway(reply({ rcb: "rcb-any" })));
  expect(explicit.filters.rcb).toBe("rcb-any");
});

test("keeps a stated relapse setting, but does not infer it from a prediction", () => {
  expect(fallbackParseQuery("colorectal cancer relapse", mrdFacets).setting).toBe("relapse");
  expect(fallbackParseQuery("risk of relapse in colorectal cancer", mrdFacets)).toEqual({ cancer: "colorectal" });
});

test("a generic HPV query keeps its subject without assuming the bivalent vaccine", async () => {
  const query = "HPV vaccine effectiveness against CIN2+ in Africa";
  const hpvFacets = { ...facets, drugs: [opt("hpv-bivalent-vaccine", "HPV bivalent vaccine (types 16 and 18)")] };
  expect(fallbackParseQuery(query, hpvFacets)).toEqual({ signal: "efficacy", q: "HPV vaccine CIN2+ Africa" });
  const fetchImpl = gateway(reply({ drug: "hpv-bivalent-vaccine", q: "CIN2+ Africa" }));
  const generic = await parseWithGateway(query, hpvFacets, { AI_GATEWAY_API_KEY: "k" }, fetchImpl);
  expect(generic.filters).toEqual({ q: "HPV vaccine CIN2+ Africa" });
  const specific = await parseWithGateway("bivalent HPV vaccine", hpvFacets, { AI_GATEWAY_API_KEY: "k" }, fetchImpl);
  expect(specific.filters.drug).toBe("hpv-bivalent-vaccine");
});

const vaccineFacets = {
  ...facets,
  cancers: [opt("cervical", "Cervical cancer")],
  endpoints: [...facets.endpoints, opt("objective-response", "Objective response (ORR)")],
};

test("vaccine effectiveness against precancer does not imply objective response", async () => {
  const expected = { cancer: "cervical", signal: "efficacy", q: "HPV vaccine CIN2+ in Africa" };
  const fetchImpl = gateway(reply({ ...expected, endpoint: "objective-response", explanation: "Objective response (ORR)." }));
  const out = await parseWithGateway("HPV vaccine effectiveness against CIN2+ in Africa", vaccineFacets,
    { AI_GATEWAY_API_KEY: "k" }, fetchImpl);
  expect(out.mode).toBe("ai-gateway");
  expect(out.filters).toEqual(expected);
  expect(out.appliedCount).toBe(3);
  expect(out.explanation).not.toMatch(/objective response|ORR/i);
});

test("vaccination alone cannot justify ORR, but explicit vaccine response endpoints survive", async () => {
  const fetchImpl = gateway(reply({ endpoint: "objective-response" }));
  const parse = (q: string) => parseWithGateway(q, vaccineFacets, { AI_GATEWAY_API_KEY: "k" }, fetchImpl);
  const out = await parse("Does HPV vaccination prevent CIN3?");
  expect(out.mode).toBe("fallback");
  expect(out.filters.endpoint).toBeUndefined();
  for (const query of ["therapeutic HPV vaccine ORR", "objective response after vaccination", "tumour response to cancer vaccines"]) {
    expect((await parse(query)).filters.endpoint).toBe("objective-response");
  }
});
