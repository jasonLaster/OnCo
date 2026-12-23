import { testMeasurement } from "../../scripts/evals/test-report";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import MiniSearch from "minisearch";
import { abbreviationOf, answerText, composeAnswer, NAMED_CONCEPT_KINDS, NAMED_CONCEPT_MIN, namedAbbreviations, namedConcepts, namedDrugs, namedLookup, recordFromEntity, retrieveIds, sentences, specificConceptName, type AskRecord } from "./ask";
import { benchmark, scoreAnswer } from "@/data/benchmark";
import { askEval, askEvalNew, scoreAskEval } from "@/data/ask-eval";
import { EVIDENCE_PAPER_FILES, isEvidencePaper } from "./evidence-papers";
import { graph } from "./graph";
import { routeFor } from "./kinds";
import { searchDocs, type SearchDoc } from "./search-index";
import { recordWeight, SEARCH_INDEX_OPTIONS } from "./search-rank";
import { askLexical } from "./search-client";
import { buildSemanticIndex, semanticSearch } from "./semantic";
import { semanticDocs } from "./semantic-docs";
import { askHarness } from "./ask-harness";
import { analyseQuestion, classifyIntent } from "./ask-intent";
import { unknownLexiconIds } from "./ask-index-build";
import { abbreviation, decodeAskIndex, deriveAliases, encodeAskIndex, regionCode, shortName } from "./ask-index";
import { batchFromQuestion, followUpsFor, hasSurvivalFigure, regionFromQuestion } from "./ask-compose";

describe("sentences", () => {
  it("splits on sentence ends and drops fragments", () => {
    expect(sentences("Sacituzumab govitecan is a TROP2 ADC. It is approved in TNBC after two prior lines. Ok.")).toEqual([
      "Sacituzumab govitecan is a TROP2 ADC.", "It is approved in TNBC after two prior lines.",
    ]);
  });
});

describe("composeAnswer (extractive fallback)", () => {
  const records: AskRecord[] = [
    { id: "sg", kind: "drug", name: "Sacituzumab govitecan", route: "/drugs/sg/", tldr: "An antibody that carries chemotherapy to TROP2 on tumour cells.", passages: [
      { text: "An antibody that carries chemotherapy to TROP2 on tumour cells.", field: "TL;DR" },
      { text: "Sacituzumab govitecan is approved for metastatic triple-negative breast cancer after two prior therapies.", field: "summary" },
      { text: "Neutropenia and diarrhoea are the main grade 3 toxicities.", field: "summary" },
    ] },
    { id: "ascent", kind: "trial", name: "ASCENT", route: "/trials/ascent/", tldr: "The trial that proved sacituzumab govitecan in TNBC.", passages: [
      { text: "The trial that proved sacituzumab govitecan in TNBC.", field: "TL;DR" },
      { text: "ASCENT, overall survival: sacituzumab govitecan 12.1 months versus chemotherapy 6.7 months, hazard ratio 0.48.", field: "outcome" },
    ] },
  ];

  it("copies sentences verbatim with one citation per sentence, ordered by record", () => {
    const a = composeAnswer("What is the survival benefit of sacituzumab govitecan in TNBC?", records);
    expect(a.sentences.length).toBeGreaterThan(1);
    for (const s of a.sentences) expect(records.flatMap((r) => r.passages.map((p) => p.text))).toContain(s.text);
    expect(a.sentences.some((s) => s.text.startsWith("ASCENT, overall survival"))).toBe(true);
    expect(a.sources.map((s) => s.id)).toEqual(["sg", "ascent"]);
    expect(a.sentences.map((s) => s.cite)).toEqual([...a.sentences.map((s) => s.cite)].sort());
    expect(answerText(a)).toContain("[1] Sacituzumab govitecan (https://onco.cc/drugs/sg/)");
  });

  it("falls back to the top TL;DR and says so when nothing matches", () => {
    const a = composeAnswer("quantum chromodynamics", records);
    expect(a.confidence).toBe("low");
    expect(a.note).toBeDefined();
    expect(a.sentences.length).toBe(1);
    expect(a.sentences[0].field).toBe("TL;DR");
  });

  it("returns no sentences for no records", () => {
    expect(composeAnswer("anything", []).sentences).toEqual([]);
  });
});

describe("retrieveIds: a medicine the question names comes first", () => {
  const lookup = namedLookup([
    { id: "trastuzumab-deruxtecan", kind: "drug", name: "Trastuzumab deruxtecan", aka: "Enhertu" },
    { id: "sacituzumab-govitecan", kind: "drug", name: "Sacituzumab govitecan", aliases: ["Trodelvy", "SG"] },
    { id: "inhibitor", kind: "term", name: "Inhibitor" },
    { id: "car-t", kind: "technology", name: "CAR-T" },
    { id: "rejoice-ovarian01", kind: "trial", name: "REJOICE-Ovarian01", aka: "Enhertu" },
  ]);
  const lex = (...ids: string[]) => ids.map((id) => ({ id }));

  it("pins a medicine named by its brand, ahead of better-fused records", () => {
    const q = "What should I ask before starting an ADC such as Enhertu?";
    const ids = retrieveIds(lex("masked-adc", "dxd", "adc-cdmo", "trastuzumab-deruxtecan"), lex("dxd", "rejoice-ovarian01", "masked-adc"), 3, { question: q, lookup });
    expect(ids[0]).toBe("trastuzumab-deruxtecan");
    expect(ids).toHaveLength(3);
    expect(retrieveIds(lex("masked-adc", "dxd", "adc-cdmo", "trastuzumab-deruxtecan"), lex("dxd", "rejoice-ovarian01", "masked-adc"), 3)).not.toContain("trastuzumab-deruxtecan");
  });

  it("matches the generic name and brand word for word, ignoring case and hyphens", () => {
    expect(namedDrugs("Is TRODELVY approved?", lex("sacituzumab-govitecan"), lookup)).toEqual(["sacituzumab-govitecan"]);
    expect(namedDrugs("sacituzumab-govitecan dosing", lex("sacituzumab-govitecan"), lookup)).toEqual(["sacituzumab-govitecan"]);
    expect(namedDrugs("Enhertus are", lex("trastuzumab-deruxtecan"), lookup)).toEqual([]);
  });

  it("does not pin a generic word, a short alias, a non-medicine, or a medicine outside the word search's top twelve", () => {
    expect(namedDrugs("Which menin inhibitor is approved?", lex("inhibitor"), lookup)).toEqual([]);
    expect(namedDrugs("Is SG approved?", lex("sacituzumab-govitecan"), lookup)).toEqual([]);
    expect(namedDrugs("How does CAR-T work, compared with Enhertu?", lex("car-t", "rejoice-ovarian01"), lookup)).toEqual([]);
    const deep = [...Array.from({ length: 12 }, (_, i) => `x${i}`), "trastuzumab-deruxtecan"];
    expect(namedDrugs("Enhertu", lex(...deep), lookup)).toEqual([]);
  });
});

describe("retrieveIds: a technology the question names by its own one-word name comes next", () => {
  const lookup = namedLookup([
    { id: "brachytherapy", kind: "technology", name: "Brachytherapy", aka: "Internal radiotherapy\nSealed source" },
    { id: "brachytherapy-term", kind: "term", name: "Brachytherapy" },
    { id: "theranostics", kind: "term", name: "Theranostics" },
    { id: "chemotherapy-term", kind: "term", name: "Chemotherapy" },
    { id: "bispecific-antibody", kind: "technology", name: "Bispecific antibodies" },
    { id: "car-t", kind: "technology", name: "CAR-T" },
    { id: "inhibitor-tech", kind: "technology", name: "Inhibitor" },
    { id: "therapy-tech", kind: "technology", name: "Therapy" },
    { id: "trial-tech", kind: "technology", name: "Trial" },
    { id: "cancer-tech", kind: "technology", name: "Cancer" },
    { id: "radiotherapy", kind: "technology", name: "Radiotherapy", aka: "Brachytherapy boost" },
    { id: "brachy-company", kind: "company", name: "Brachytherapy" },
    { id: "trastuzumab-deruxtecan", kind: "drug", name: "Trastuzumab deruxtecan", aka: "Enhertu" },
  ]);
  const lex = (...ids: string[]) => ids.map((id) => ({ id }));
  const q = "What is brachytherapy and where is it essential?";

  it("pins the technology the question names, ahead of better-fused records and after a named medicine", () => {
    expect(namedConcepts(q, lex("x1", "brachytherapy-term", "brachytherapy"), lookup)).toEqual(["brachytherapy"]);
    const ids = retrieveIds(lex("x1", "x2", "brachytherapy"), lex("x2", "x3", "x1"), 3, { question: q, lookup });
    expect(ids[0]).toBe("brachytherapy");
    expect(ids).toHaveLength(3);
    expect(retrieveIds(lex("x1", "x2", "brachytherapy"), lex("x2", "x3", "x1"), 2)).not.toContain("brachytherapy");
    const both = retrieveIds(lex("x1", "brachytherapy", "trastuzumab-deruxtecan"), lex("x1"), 3, { question: "Is Enhertu given with brachytherapy?", lookup });
    expect(both.slice(0, 2)).toEqual(["trastuzumab-deruxtecan", "brachytherapy"]);
  });

  it("holds the length rule: one word of at least ten letters, and nothing shorter or longer in words", () => {
    expect(NAMED_CONCEPT_MIN).toBeGreaterThanOrEqual(10);
    for (const name of ["Brachytherapy", "Theranostics", "Radiotherapy", "Cryoablation"]) expect(specificConceptName(name), name).toBe(true);
    // The stop list: ordinary words of a question, each a real record name somewhere in the corpus or a likely one.
    for (const name of ["Inhibitor", "Therapy", "Trial", "Trials", "Cancer", "Tumour", "Treatment", "Screening", "Surgery", "Antibody", "Vaccine", "Biomarker", "Radiation", "CAR-T", "ADC", "PET-CT", "T-cell"]) expect(specificConceptName(name), name).toBe(false);
    // Several words are never pinned, however specific: the question may name them as what it does not want.
    for (const name of ["Bispecific antibodies", "Clinical trial", "Antibody-drug conjugate payloads", "Proton therapy"]) expect(specificConceptName(name), name).toBe(false);
  });

  it("finds no technology in the corpus whose qualifying name is an ordinary word of a question", () => {
    // Length alone lets these through, so no technology record may be called one of them. When this fails, rename
    // the record for its subject or add the word to a stop list in ask.ts; do not shorten this list.
    const GENERIC = new Set(["inhibitors", "chemotherapy", "immunotherapy", "radiotherapy", "treatments", "antibodies", "biomarkers", "diagnostics", "monitoring", "sequencing", "resistance", "metastasis", "metastases", "prevention", "management", "guidelines", "technology", "technologies", "combination", "combinations", "mechanisms", "conjugates", "transplant", "transplantation", "vaccination", "survivorship", "palliative", "recurrence", "progression"]);
    const pinned = graph().kind("technology").map((t) => t.name).filter(specificConceptName);
    // Measured 18 November 2026: 16 of 961 technologies qualify, among them Brachytherapy, Hyperthermia and Ultrasound.
    expect(pinned).toContain("Brachytherapy");
    expect(pinned.filter((n) => GENERIC.has(n.toLowerCase()))).toEqual([]);
    for (const w of GENERIC) expect(w.length, w).toBeGreaterThanOrEqual(NAMED_CONCEPT_MIN);
  });

  it("does not pin a generic word, another kind, an alias, a name of several words, or a record outside the top twelve", () => {
    expect(NAMED_CONCEPT_KINDS).toEqual(["technology"]);
    const none = (question: string, ...ids: string[]) => expect(namedConcepts(question, lex(...ids), lookup), question).toEqual([]);
    none("Which menin inhibitor is approved, and in which cancer trial of the therapy?", "inhibitor-tech", "therapy-tech", "trial-tech", "cancer-tech");
    none("How does CAR-T work?", "car-t");
    none("Name three next-generation ADC concepts beyond bispecific antibodies.", "bispecific-antibody");
    // A term or a company with the same name is left to the fused ranking.
    none(q, "brachytherapy-term", "brachy-company", "theranostics");
    none("What regimen replaced platinum chemotherapy in bladder cancer?", "chemotherapy-term");
    // An alias does not count, only the record's own name; nor does part of a word.
    none("When is a brachytherapy boost used?", "radiotherapy");
    none("What are brachytherapys?", "brachytherapy");
    const deep = [...Array.from({ length: 12 }, (_, i) => `x${i}`), "brachytherapy"];
    none(q, ...deep);
  });
});

describe("retrieveIds: a technology the question names by its abbreviation in capitals comes with the named technologies", () => {
  const lookup = namedLookup([
    { id: "ct", kind: "technology", name: "CT (computed tomography)", aka: "CT scan\ncomputed tomography\nCAT scan" },
    { id: "pet", kind: "technology", name: "PET (positron emission tomography)", aka: "PET scan" },
    { id: "mri", kind: "technology", name: "MRI" },
    { id: "pet-ct", kind: "technology", name: "PET/CT", aka: "PET-CT" },
    { id: "fapi-pet", kind: "technology", name: "FAPI PET" },
    { id: "chief", kind: "technology", name: "CHIEF (Harvard, Yu Lab)" },
    { id: "car-t", kind: "technology", name: "CAR-T" },
    { id: "scan-anxiety", kind: "technology", name: "Scan anxiety", aka: "scanxiety" },
    { id: "imaging", kind: "technology", name: "Imaging", aka: "MRI" },
    { id: "recist", kind: "term", name: "RECIST" },
    { id: "brachytherapy", kind: "technology", name: "Brachytherapy" },
    { id: "trastuzumab-deruxtecan", kind: "drug", name: "Trastuzumab deruxtecan", aka: "Enhertu" },
  ]);
  const lex = (...ids: string[]) => ids.map((id) => ({ id }));
  const q = "What is the difference between a CT scan and a PET scan?";

  it("reads the abbreviation a record is named by, alone or with its expansion in brackets", () => {
    for (const [name, abbr] of [["MRI", "MRI"], ["CT (computed tomography)", "CT"], ["PET (positron emission tomography)", "PET"], ["ESM3 (EvolutionaryScale)", "ESM3"], [" MRI ", "MRI"]] as const) expect(abbreviationOf(name), name).toBe(abbr);
    for (const name of ["PET/CT", "FAPI PET", "CAR-T", "CAR-T cell therapy", "Brachytherapy", "Mri", "mri", "A", "AI in radiology", "MRI scanning", "(MRI)", "T (cell)", ""]) expect(abbreviationOf(name), name).toBeUndefined();
  });

  it("pins the technologies the question names in capitals, in the word search's order, ahead of better-fused records", () => {
    expect(namedAbbreviations(q, lex("scan-anxiety", "pet-ct", "ct", "x1", "pet"), lookup)).toEqual(["ct", "pet"]);
    // The case this was measured on: the word search has both, the concept search neither in its twelve, and a record about scans fuses above them.
    const ids = retrieveIds(lex("scan-anxiety", "pet-ct", "ct", "x1", "pet"), lex("pet-ct", "x2", "x3", "scan-anxiety"), 3, { question: q, lookup });
    expect(ids).toEqual(["ct", "pet", "pet-ct"]);
    expect(retrieveIds(lex("scan-anxiety", "pet-ct", "ct", "x1", "pet"), lex("pet-ct", "x2", "x3", "scan-anxiety"), 3)).toEqual(["pet-ct", "scan-anxiety", "x2"]);
    // A named medicine still comes first, then a technology named by its one-word name, then the abbreviation.
    const all = retrieveIds(lex("x1", "mri", "brachytherapy", "trastuzumab-deruxtecan"), lex("x1"), 4, { question: "Is an MRI needed before brachytherapy while on Enhertu?", lookup });
    expect(all).toEqual(["trastuzumab-deruxtecan", "brachytherapy", "mri", "x1"]);
  });

  it("needs the capitals: an ordinary lower-case word, or a question typed all in capitals, pins nothing", () => {
    const none = (question: string, ...ids: string[]) => expect(namedAbbreviations(question, lex(...ids), lookup), question).toEqual([]);
    none("Can my pet stay with me during chemotherapy?", "pet");
    none("Who is the chief investigator of this trial?", "chief");
    none("What does a ct scan show?", "ct");
    none("WHAT IS THE CHIEF RISK OF A CT SCAN?", "chief", "ct");
    expect(namedAbbreviations("What does CHIEF predict from a slide?", lex("chief"), lookup)).toEqual(["chief"]);
  });

  it("leaves a joined abbreviation and a longer record name to the record the reader named", () => {
    const none = (question: string, ...ids: string[]) => expect(namedAbbreviations(question, lex(...ids), lookup), question).toEqual([]);
    none("How do I prepare for a PET/CT scan?", "pet", "ct", "pet-ct");
    none("How do I prepare for a PET-CT scan?", "pet", "ct", "pet-ct");
    none("Is PET-adapted treatment standard, and when is a CT-guided biopsy used?", "pet", "ct");
    none("What are PETs and CTs?", "pet", "ct");
    // "FAPI PET" is the name of another record among the twelve, so the reader named that one.
    none("What does a FAPI PET scan see that an FDG scan often misses?", "fapi-pet", "pet");
    // Unless PET also stands on its own elsewhere in the question, or the longer name is not among the candidates.
    expect(namedAbbreviations("How does a FAPI PET scan differ from an ordinary PET scan?", lex("fapi-pet", "pet"), lookup)).toEqual(["pet"]);
    expect(namedAbbreviations("What does a FAPI PET scan see?", lex("pet"), lookup)).toEqual(["pet"]);
  });

  it("does not pin another kind, an alias, a name that is not an abbreviation, or a record outside the top twelve", () => {
    const none = (question: string, ...ids: string[]) => expect(namedAbbreviations(question, lex(...ids), lookup), question).toEqual([]);
    none("What does RECIST measure?", "recist");
    none("Do I need an MRI?", "imaging");
    none("How does CAR-T work?", "car-t");
    none("Is Enhertu given by drip?", "trastuzumab-deruxtecan");
    none("Do I need an MRI?", ...Array.from({ length: 12 }, (_, i) => `x${i}`), "mri");
    expect(namedAbbreviations("Do I need an MRI?", lex("x1", "mri"), lookup)).toEqual(["mri"]);
  });

  it("finds no technology in the corpus named by an abbreviation that questions write in capitals for something else", () => {
    // Places, regulators and everyday abbreviations a question types in capitals without meaning a technology. When
    // this fails, give the record a name that says what it is; do not shorten this list.
    const ORDINARY = new Set(["US", "USA", "UK", "EU", "UN", "FDA", "EMA", "NHS", "NICE", "WHO", "NCI", "AI", "IT", "OK", "TV", "ID", "GP", "ER", "IV", "OR", "DNA", "RNA", "HIV", "HPV", "BMI"]);
    const named = graph().kind("technology").map((t) => abbreviationOf(t.name)).filter((a): a is string => !!a);
    // Measured 30 November 2026: 13 technologies qualify, among them CT, MRI and PET.
    for (const a of ["CT", "MRI", "PET"]) expect(named).toContain(a);
    expect(named.filter((a) => ORDINARY.has(a))).toEqual([]);
    expect(new Set(named).size).toBe(named.length);
  });
});

describe("Ask index", () => {
  it("names only records that exist in the lexicon", () => {
    expect(unknownLexiconIds()).toEqual([]);
  });

  it("derives aliases from name, abbreviation, brand and code", () => {
    const a = deriveAliases({ id: "trastuzumab-deruxtecan", kind: "drug", name: "Trastuzumab deruxtecan", brand: "Enhertu", code: "DS-8201, T-DXd" });
    expect(a).toEqual(expect.arrayContaining(["Trastuzumab deruxtecan", "Enhertu", "DS-8201", "T-DXd"]));
    const c = deriveAliases({ id: "tnbc", kind: "cancer", name: "Triple-negative breast cancer (TNBC)" });
    expect(c).toEqual(expect.arrayContaining(["Triple-negative breast cancer", "TNBC", "triple-negative"]));
    expect(deriveAliases({ id: "x", kind: "term", name: "Cancer" })).toEqual([]);
  });

  it("round-trips through the compact wire format and derives routes", { timeout: 120_000 }, () => {
    const { index } = askHarness();
    const back = decodeAskIndex(JSON.parse(JSON.stringify(encodeAskIndex(index))));
    expect(back.entries.length).toBe(index.entries.length);
    const tnbc = back.entries.find((e) => e.id === "tnbc")!;
    expect(tnbc.kind).toBe("cancer");
    expect(tnbc.route).toBe("/cancers/tnbc/");
    expect(tnbc.aliases).toContain("triple-negative");
    expect(back.pairs.length).toBeGreaterThanOrEqual(benchmark.length);
  });

  it("uses the abbreviation as the short name for cancers", () => {
    expect(shortName({ kind: "cancer", name: "Triple-negative breast cancer (TNBC)" })).toBe("TNBC");
    expect(shortName({ kind: "drug", name: "Trastuzumab deruxtecan" })).toBe("Trastuzumab deruxtecan");
    expect(shortName({ kind: "technology", name: "CT (computed tomography)" })).toBe("CT");
  });
});

describe("intent and entity resolution", () => {
  it("classifies the common question shapes", () => {
    expect(classifyIntent("What does 'triple-negative' mean in breast cancer?")).toBe("define");
    expect(classifyIntent("How is TNBC treated?")).toBe("treatments");
    expect(classifyIntent("Is Enhertu approved in the UK?")).toBe("approval");
    expect(classifyIntent("How does trastuzumab deruxtecan work?")).toBe("mechanism");
    expect(classifyIntent("What are the side effects of Trodelvy?")).toBe("side-effects");
    expect(classifyIntent("What trials are open for pancreatic cancer?")).toBe("trials");
    expect(classifyIntent("Enhertu vs Trodelvy")).toBe("compare");
    expect(classifyIntent("Enhertu vs Trodelvy", 1)).not.toBe("compare");
    expect(classifyIntent("What is the survival rate for TNBC?")).toBe("prognosis");
    expect(classifyIntent("Who makes Keytruda?")).toBe("who");
    expect(classifyIntent("How much does Enhertu cost?")).toBe("cost");
    expect(classifyIntent("What did KEYNOTE-522 show?")).toBe("results");
    expect(classifyIntent("What is the standard treatment for stage II-III TNBC today?")).toBe("treatments");
  });

  it("resolves aliases, abbreviations, hyphen and quote variants", () => {
    const { index } = askHarness();
    const ids = (q: string) => analyseQuestion(q, index).entities.filter((e) => e.strong).map((e) => e.entry.id);
    expect(ids("What does 'triple-negative' mean in breast cancer?")[0]).toBe("tnbc");
    expect(ids("What does “triple negative” mean?")[0]).toBe("tnbc");
    expect(ids("Is Enhertu approved in the UK?")).toEqual(["trastuzumab-deruxtecan"]);
    expect(ids("What is HER2-low?")[0]).toBe("her2-low");
    expect(ids("What is HER2 low?")[0]).toBe("her2-low");
    expect(ids("Trodelvy side effects")).toContain("sacituzumab-govitecan");
    expect(ids("What did the VISION trial show?")).toContain("vision");
    expect(ids("What does pCR mean after chemotherapy?")[0]).toBe("pcr");
    expect(ids("Who makes Keytruda?")).toEqual(["pembrolizumab"]);
  });

  it("matches the owner's example to the curated benchmark pair", () => {
    const { index } = askHarness();
    const a = analyseQuestion("What does 'triple-negative' mean in breast cancer?", index);
    expect(a.pair?.pair.ids).toContain("tnbc");
    expect(a.pair?.similarity).toBe(1);
    // A paraphrase still matches.
    const b = analyseQuestion("What does triple-negative mean in breast cancer", index);
    expect(b.pair?.pair.ids).toContain("tnbc");
  });

  it("reads a region named in the question", () => {
    expect(regionFromQuestion("Is Enhertu approved in the UK?")).toBe("UK");
    expect(regionFromQuestion("Is Enhertu approved in Japan?")).toBe("JP");
    expect(regionFromQuestion("Is Enhertu approved?")).toBeUndefined();
  });

  it("suggests follow-ups that skip the current intent", () => {
    const f = followUpsFor({ kind: "cancer", name: "Triple-negative breast cancer (TNBC)" }, "define");
    expect(f).toContain("How is TNBC treated?");
    expect(f).toContain("What trials are open for TNBC?");
    expect(f.some((x) => x.startsWith("What is TNBC"))).toBe(false);
  });
});

describe("September 2026 kinds: intents, aliases, index extras, survival guard", () => {
  it("classifies the new question shapes", () => {
    expect(classifyIntent("Which investors back radioligand startups?")).toBe("investors");
    expect(classifyIntent("Who invests in Arcellx?")).toBe("investors");
    expect(classifyIntent("Which YC companies work on cancer?")).toBe("companies");
    expect(classifyIntent("Which YC W24 companies are working on cancer?")).toBe("companies");
    expect(classifyIntent("What did India approve for CAR-T?")).toBe("regional-approvals");
    expect(classifyIntent("Which drugs did China approve for lung cancer?")).toBe("regional-approvals");
    // No regulator named: an ordinary approval question, not a regional listing.
    expect(classifyIntent("Which TROP2 ADCs are approved for first-line metastatic triple-negative breast cancer?")).toBe("approval");
    expect(classifyIntent("What is the roadmap for radiation therapy?")).toBe("roadmap");
    expect(classifyIntent("Where is cancer surgery heading over the next decade?")).toBe("roadmap");
    expect(classifyIntent("Which journals publish oncology nursing research?")).toBe("journals");
    expect(classifyIntent("Which journals cover radiation oncology?")).toBe("journals");
    expect(classifyIntent("Is scalp cooling worth it for taxane chemo?")).toBe("evidence");
    expect(classifyIntent("Is acupuncture proven for nausea?")).toBe("evidence");
    expect(classifyIntent("Which KEGG pathway covers bladder cancer?")).toBe("define");
  });

  it("drops the evidence reading when nothing graded is named", () => {
    const { index } = askHarness();
    expect(analyseQuestion("Does Enhertu work in HER2-low breast cancer?", index).intent).not.toBe("evidence");
    expect(analyseQuestion("Does ginger help with chemo nausea?", index).intent).toBe("evidence");
  });

  it("resolves the new aliases and kinds", () => {
    const { index } = askHarness();
    const ids = (q: string) => analyseQuestion(q, index).entities.filter((e) => e.strong).map((e) => e.entry.id);
    expect(ids("Which YC companies work on cancer?")).toContain("y-combinator");
    expect(ids("Is the ketogenic diet proven for glioblastoma?")[0]).toBe("ketogenic-diet-glioblastoma");
    expect(ids("What is NexCAR19?")).toEqual(["talicabtagene-autoleucel"]);
    expect(ids("Which KEGG pathway covers bladder cancer?")[0]).toBe("bladder-cancer-signalling");
    expect(ids("What is hsa05214?")).toContain("glioma-signalling");
    expect(ids("What is the Lancet Oncology?")[0]).toBe("lancet-oncology");
    expect(ids("Does fenbendazole cure cancer?")).toContain("fenbendazole-ivermectin-repurposing-claims");
    const tmh = ids("Did low-dose nivolumab work in the Tata Memorial trial?");
    expect(tmh).toContain("low-dose-nivolumab-tmh");
    expect(tmh).not.toContain("elective-neck-dissection-tmh");
  });

  it("carries grade, batch and approved regions in the index and its wire format", () => {
    const { index } = askHarness();
    const by = (id: string) => index.entries.find((e) => e.id === id)!;
    expect(by("scalp-cooling").grade).toBe("strong");
    expect(by("st-johns-wort-interaction").grade).toBe("harm");
    expect(by("ketogenic-diet-glioblastoma").grade).toBe("insufficient");
    expect(by("granza-bio").batch).toBe("W24");
    expect(by("talicabtagene-autoleucel").regions).toContain("IN");
    expect(by("sintilimab").regions).toContain("CN");
    expect(by("tnbc").grade).toBeUndefined();
    const back = decodeAskIndex(JSON.parse(JSON.stringify(encodeAskIndex(index))));
    expect(back.entries.find((e) => e.id === "granza-bio")?.batch).toBe("W24");
    expect(back.entries.find((e) => e.id === "scalp-cooling")?.grade).toBe("strong");
    expect(back.entries.find((e) => e.id === "sintilimab")?.regions).toContain("CN");
  });

  it("treats a bracketed gloss as a gloss, not an abbreviation", () => {
    expect(abbreviation("Low-dose nivolumab plus metronomic chemotherapy (Tata Memorial)")).toBeUndefined();
    expect(abbreviation("Bladder cancer (KEGG map)")).toBeUndefined();
    expect(abbreviation("Triple-negative breast cancer (TNBC)")).toBe("TNBC");
    expect(abbreviation("Cognitive behavioural therapy for insomnia (CBT-I)")).toBe("CBT-I");
  });

  it("recognises survival and mortality figures but not trial medians or toxicity rates", () => {
    expect(hasSurvivalFigure("Five-year survival is 12%.")).toBe(true);
    expect(hasSurvivalFigure("About 2.6 million cancer deaths in 2022.")).toBe(true);
    expect(hasSurvivalFigure("People who chose alternative medicine were two and a half times as likely to die.")).toBe(true);
    expect(hasSurvivalFigure("Mortality was 96 per 100,000.")).toBe(true);
    expect(hasSurvivalFigure("Approved 2020 for pretreated metastatic TNBC (ASCENT: OS 12.1 vs 6.7 months) and 2023 for HR+/HER2- breast cancer.")).toBe(false);
    expect(hasSurvivalFigure("Neutropenia occurred in 49% of patients.")).toBe(false);
  });

  it("reads YC batches and region codes", () => {
    expect(batchFromQuestion("Which YC W24 companies work on cancer?")).toBe("W24");
    expect(batchFromQuestion("What did the S21 trial show?")).toBeUndefined();
    expect(regionCode("China")).toBe("CN");
    expect(regionCode("IN")).toBe("IN");
    expect(regionCode("Japan")).toBe("JP");
    expect(regionCode("Switzerland")).toBeUndefined();
  });
});

describe("Ask OnCo end to end, September 2026 kinds", () => {
  it("states the evidence grade first and never frames a harm-graded approach as an option", async () => {
    const a = await askHarness().ask("Is it safe to use alternative medicine instead of chemotherapy?");
    expect(a.template).toBe("evidence");
    expect(a.sentences[0].field).toBe("evidence grade");
    expect(a.sentences[0].text).toMatch(/evidence of harm or interaction/);
    expect(answerText(a)).toMatch(/does not present it as an option/);
    expect(a.sentences.some((s) => s.field === "strengths")).toBe(false);
    for (const s of a.sentences) expect(hasSurvivalFigure(s.text)).toBe(false);
  });

  it("grades an insufficient approach and says it is not a reason to use it outside a trial", async () => {
    const a = await askHarness().ask("Is the ketogenic diet proven for glioblastoma?");
    expect(a.template).toBe("evidence");
    expect(a.entities[0].id).toBe("ketogenic-diet-glioblastoma");
    expect(answerText(a)).toMatch(/insufficient evidence/);
    expect(answerText(a)).toMatch(/not a reason to use it outside a trial/);
  });

  it("lists what a regulator approved, with brand and year, and reads the drug records", async () => {
    const a = await askHarness().ask("What did India approve for CAR-T?");
    expect(a.template).toBe("regional-approvals");
    const text = answerText(a);
    expect(text).toMatch(/approved in India by the CDSCO/);
    expect(text).toMatch(/NexCAR19, 2023/);
    expect(text).toMatch(/Qartemi/);
    expect(a.consulted.some((s) => s.id === "varnimcabtagene-autoleucel")).toBe(true);
  });

  it("lists one YC batch of an investor's portfolio", async () => {
    const a = await askHarness().ask("Which YC W24 companies are working on cancer?");
    expect(a.template).toBe("companies");
    expect(answerText(a)).toMatch(/Winter 2024 \(W24\)/);
    expect(answerText(a)).toMatch(/Granza Bio/);
  });

  it("aggregates the investors behind a field's companies", async () => {
    const a = await askHarness().ask("Which investors back radioligand startups?");
    expect(a.template).toBe("investors");
    expect(answerText(a)).toMatch(/Investors backing Radioligand therapy companies/);
  });

  it("walks the roadmap built around a front", async () => {
    const a = await askHarness().ask("What is the roadmap for radiation therapy?");
    expect(a.template).toBe("roadmap");
    expect(a.sources.some((s) => s.id === "radiation-roadmap")).toBe(true);
    expect(answerText(a)).toMatch(/Coming next/);
  });

  it("matches journals on a topic and reads them", async () => {
    const a = await askHarness().ask("Which journals publish oncology nursing research?");
    expect(a.template).toBe("journals");
    expect(answerText(a)).toMatch(/Oncology nursing forum/i);
    expect(a.consulted.some((s) => s.id === "cancer-nursing")).toBe(true);
  });
});

describe("Ask OnCo end to end", () => {
  it("answers the owner's example with the TNBC TL;DR and the definition, cited", async () => {
    const a = await askHarness().ask("What does 'triple-negative' mean in breast cancer?", "UK");
    expect(a.intent).toBe("define");
    expect(a.template).toBe("define");
    expect(a.confidence).toBe("high");
    expect(a.entities[0].id).toBe("tnbc");
    expect(a.sources[0].id).toBe("tnbc");
    expect(a.sentences[0].cite).toBe(1);
    // Negative categories are assay interpretations, not proof of zero receptor molecules.
    // The old assertion required that inaccurate absence claim. Keep the diagnostic
    // threshold, named receptors and citation checks while enforcing the distinction.
    expect(a.sentences[0].text).toMatch(/classified as oestrogen receptor-negative, progesterone receptor-negative and HER2-negative/);
    const text = answerText(a).toLowerCase();
    for (const must of ["oestrogen", "progesterone", "her2", "er and pr nuclear staining below 1 percent", "ihc/ish algorithm"]) expect(text).toContain(must);
    expect(text).toContain("negative test categories do not mean that every receptor molecule is absent");
    expect(a.followUps).toContain("How is TNBC treated?");
    expect(a.method).toMatch(/nothing is generated/);
    expect(a.readMore.some((r) => r.href === "/cancers/tnbc/")).toBe(true);
  });

  it("starts approval answers with the region the question names", async () => {
    const a = await askHarness().ask("Is Enhertu approved in the UK?", "US");
    expect(a.template).toBe("approval");
    expect(answerText(a)).toMatch(/In the United Kingdom, Trastuzumab deruxtecan is approved by the MHRA/);
  });

  it("answers prognosis questions with the state of the art first and no bare figure", async () => {
    const a = await askHarness().ask("What is the survival rate for triple negative breast cancer?");
    expect(a.template).toBe("prognosis");
    expect(a.sentences[0].field).toBe("TL;DR");
    expect(a.sentences.some((s) => s.field === "survival disclosure")).toBe(true);
    expect(a.readMore.some((r) => r.href === "/survival/")).toBe(true);
    expect(a.sentences[0].text).not.toMatch(/\d+%/);
  });

  it("compares two products side by side and links the compare page", async () => {
    const a = await askHarness().ask("Enhertu vs Trodelvy");
    expect(a.template).toBe("compare");
    expect(a.entities.map((e) => e.id).sort()).toEqual(["sacituzumab-govitecan", "trastuzumab-deruxtecan"]);
    expect(a.readMore.some((r) => r.href.startsWith("/compare/?ids="))).toBe(true);
  });

  it("falls back to sentence retrieval when nothing is named", async () => {
    const a = await askHarness().ask("Which oncology drugs were approved in the US in July 2026?");
    expect(a.sentences.length).toBeGreaterThan(0);
    for (const s of a.sentences) expect(a.sources[s.cite - 1]).toBeDefined();
  });

  it("clears the floors on the open benchmark and the natural set (before/after measured 2026-09-10)", { timeout: 120_000 }, async () => {
    const h = askHarness();
    // Before (extractive only): benchmark rubric 0.69, recall 0.41; natural rubric 0.59, recall 0.59.
    // After (this pipeline): benchmark rubric 0.83, recall 1.00 (the benchmark questions are curated pairs; with pairs
    // switched off 0.70 and 0.57); natural rubric 1.00, recall 0.93. Floors sit below so regressions fail loudly.
    const recordBenchmark = testMeasurement("benchmark-ask", "Open benchmark");
    const openResults = [];
    let bScore = 0, bRecall = 0;
    for (const q of benchmark) {
      const a = await h.ask(q.question, "US");
      const points = scoreAnswer(q, answerText(a));
      bScore += points.score;
      const ids = a.consulted.map((s) => s.id);
      const retrievalRecall = q.entities.length ? q.entities.filter((id) => ids.includes(id)).length / q.entities.length : 1;
      bRecall += retrievalRecall;
      openResults.push({ ...points, question: q.question, retrievalRecall, retrievedEntities: ids });
    }
    const benchmarkFloors = { rubric: 0.76, recall: 0.9 };
    recordBenchmark({ summary: { meanScore: bScore / benchmark.length, meanRetrievalRecall: bRecall / benchmark.length },
      floors: benchmarkFloors, results: openResults });
    expect(bScore / benchmark.length).toBeGreaterThanOrEqual(benchmarkFloors.rubric);
    expect(bRecall / benchmark.length).toBeGreaterThanOrEqual(benchmarkFloors.recall);
    const recordNatural = testMeasurement("benchmark-ask", "Natural questions");
    const naturalResults = [];
    let nScore = 0, nRecall = 0;
    for (const q of askEval) {
      const a = await h.ask(q.question, "US");
      const s = scoreAskEval(q, answerText(a), a.consulted.map((x) => x.id));
      nScore += s.score; nRecall += s.retrievalRecall;
      naturalResults.push({ ...s, id: q.id, question: q.question, audience: q.audience });
    }
    const naturalFloors = { rubric: 0.88, recall: 0.85 };
    recordNatural({ natural: { summary: { meanScore: nScore / askEval.length, meanRetrievalRecall: nRecall / askEval.length },
      floors: naturalFloors, results: naturalResults } });
    expect(nScore / askEval.length).toBeGreaterThanOrEqual(naturalFloors.rubric);
    expect(nRecall / askEval.length).toBeGreaterThanOrEqual(naturalFloors.recall);
  });

  it("clears the floors on the second natural set (India and China, journals, KEGG, companies, investors, complementary, roadmaps; measured 2026-09-10)", { timeout: 120_000 }, async () => {
    // Before the September 2026 work: rubric 0.74, recall 0.92. After: rubric 1.00, recall 1.00. Floors sit below.
    const h = askHarness();
    const recordSecond = testMeasurement("benchmark-ask", "Second natural set");
    const secondResults = [];
    let score = 0, recall = 0;
    for (const q of askEvalNew) {
      const a = await h.ask(q.question, "US");
      const s = scoreAskEval(q, answerText(a), a.consulted.map((x) => x.id));
      score += s.score; recall += s.retrievalRecall;
      secondResults.push({ ...s, id: q.id, question: q.question, audience: q.audience });
    }
    const secondFloors = { rubric: 0.9, recall: 0.9 };
    recordSecond({ second: { meanScore: score / askEvalNew.length, meanRetrievalRecall: recall / askEvalNew.length,
      floors: secondFloors, results: secondResults } });
    expect(score / askEvalNew.length).toBeGreaterThanOrEqual(secondFloors.rubric);
    expect(recall / askEvalNew.length).toBeGreaterThanOrEqual(secondFloors.recall);
  });

  /**
   * Extractive floor history: recall of the retrieval-only path (word search plus concept search, fused, top six) on the
   * open benchmark, as measured on each date. The floor is the last measured value minus 0.005. Before 24 Sept 2026 the
   * floor was lowered four times in four days as the corpus grew (0.3645, 0.355, 0.35, 0.33); this table exists so a
   * future drop is visible as a row, and EXTRACTIVE_FLOORS below may only go up, so a corpus change that dilutes
   * retrieval is fixed in the ranking, not by lowering the bar.
   */
  const EXTRACTIVE_RECALL_MEASURED: ReadonlyArray<{ date: string; recall: number; note: string }> = [
    { date: "2026-09-10", recall: 0.3645, note: "baseline of the retrieval-only path" },
    { date: "2026-09-17", recall: 0.3595, note: "blood-cancer subtype pages: io-40 lost checkpoint-inhibitor to bosutinib by 0.001 of concept score" },
    { date: "2026-09-23", recall: 0.3526, note: "1,447 cancer gene pages: gene symbols in aliases share the lexical hits on gene-named questions" },
    { date: "2026-09-24", recall: 0.3493, note: "gallbladder deep dive: about 160 biliary trial records repeat the landmark drug names" },
    { date: "2026-09-24", recall: 0.3343, note: "TNBC core layer: twelve subtypes and nineteen terms carry 'triple-negative breast cancer' in their names" },
    { date: "2026-09-24", recall: 0.3376, note: "TNBC deep dive: 229 registry trial records repeat pembrolizumab, sacituzumab and carboplatin" },
    { date: "2026-09-24", recall: 0.329, note: "TNBC molecular and treatment layers plus the CanSim terms, measured before the ranking fix below" },
    // Ranking fix, 24 Sept 2026: Ask's word search drops the question's function words before MiniSearch sees them
    // (semantic.ts contentWords; with prefix and fuzzy matching "what", "which", "the" and "for" out-scored record names
    // on long questions, so 177 of 220 missed records sat past lexical rank 100) and re-weights the hits by kind tier and
    // name match like every other list on the site (search-client.ts askLexical, shared by /ask/, the search page, the
    // harness and this test). Per-kind concept weights for papers, journals and the CanSim terms were measured at the
    // same time and moved recall by at most 0.002 while lowering the rubric score, so they were not added.
    { date: "2026-09-24", recall: 0.416, note: "after the ranking fix: function words dropped, kind tier and name match applied to Ask's word search" },
    { date: "2026-09-25", recall: 0.403, note: "wave 4: 99 cancer subtype pages; lung-16 lost nsclc to large-cell-lung-carcinoma, img-48 and proc-83 lost hand-written records to registry trials and ideas present in both fused lists" },
    // 25 Sept 2026: a subtype whose matched words are all its parent's sits just below the parent (askLexical,
    // SUBTYPE_BELOW_PARENT; a flat penalty on every record with a parent measured 0.401 because tnbc-early and
    // tnbc-metastatic are expected records), and the word stage applies the same provenance weight as the concept
    // index (search-rank.ts recordWeight: registry-ingested 0.6, biomarkers, gene pages and wave 4 0.7). The fusion
    // constant (RRF k 8 to 60) and a term-coverage weight were measured at the same time and changed nothing or lost.
    { date: "2026-09-25", recall: 0.411, note: "subtype capped below its parent; provenance weight shared by both stages; floor held at 0.41" },
    { date: "2026-09-24", recall: 0.408, note: "pancreatic deep dive: 284 registry trial records naming pancreatic cancer flattened the concept index's inverse document frequency for 'pancreatic' and 'locally advanced' (gi-33 lost pancreatic and panova-3), measured before the fix below" },
    // 24 Sept 2026: the concept index computes inverse document frequency over the curated records only (semantic.ts
    // buildSemanticIndex; records with a provenance weight below 1 still get vectors and are still searched). Weighting
    // the counts by provenance instead (0.6 a record) measured 0.407 and a lower registry weight (0.5) 0.408, so neither
    // was kept. Natural set 0.886 to 0.892, natural-2 0.983 to 0.978, pipeline benchmark rubric 0.841 to 0.846.
    { date: "2026-09-24", recall: 0.427, note: "inverse document frequency over curated records only; extractive rubric 0.683" },
    // 25 Sept 2026, lung molecular layer (45 landscape papers, 4 readouts, prevalence rows on 30 targets). Measured
    // 0.419 before the fix below, against 0.421 for the same corpus without the layer. The single lost record was
    // `nsclc` in lung-16: naming three to five lung investigators on each new paper diluted those people's concept
    // vectors (semantic-docs.ts appends every neighbour's name to a record's text), matthew-hellmann fell from 0.212
    // to 0.189 and john-heymach left the concept top twelve, which let ret-fusion-nsclc in, and because it also sits
    // in the word-search list it out-fused nsclc, which only had the word list. Capping the layer's papers at one
    // person each restores 0.421; two people each measured 0.419 again, so the cap is the fix and not a guess.
    { date: "2026-09-25", recall: 0.421, note: "lung molecular layer with one person named per new paper; floor held at 0.42" },
    // 25 Sept 2026, lung deep dive: 323 registry trials and 36 hand-written lung trials measured 0.4193, below the
    // floor, because IALT ("International Adjuvant Lung Cancer Trial") and KEYNOTE-091 out-matched adaura on lung-17,
    // whose name is four letters and whose aka was empty. Fixed in the record, not the bar: adaura gained the aliases
    // "Adjuvant osimertinib after complete resection of EGFR-mutant lung cancer" and "ADAURA trial".
    { date: "2026-09-25", recall: 0.4243, note: "lung deep dive plus the ADAURA aliases; extractive rubric 0.685" },
    // 25 Sept 2026, lung review (docs/LUNG-QA.md): the base records gave up eighteen lines the spikes had written in
    // full (three standard-of-care settings, seven history entries, ten open problems) and three paper records that
    // existed twice under two ids for one DOI became supplements. Removing text removes lexical matches, so the figure
    // moves; it stays above the floor and the floor is not moved.
    { date: "2026-09-25", recall: 0.422, note: "lung review: base one-liners folded into the spike rows, three duplicate paper records merged; extractive rubric 0.688" },
    // 25 Sept 2026, the corpus-wide duplicate merge (docs/DUPLICATE-RECORDS.md): 80 paper records and two trial
    // records that were the same thing under two ids were retired into their survivors. Measured 0.4238 immediately
    // before the merge and 0.4271 after it, with the rubric unchanged at 0.6875. Retiring a record usually costs
    // recall because it removes lexical matches; here it gains, because each retired record was a second index entry
    // carrying the same title and abstract as its survivor and competing with it for the same question. The floor is
    // not moved.
    { date: "2026-09-25", recall: 0.4271, note: "duplicate merge: 80 paper ids and two trial ids retired into their survivors; extractive rubric 0.6875" },
    // 25 Sept 2026, breast family review (docs/BREAST-QA.md): the base records for breast-hr-positive and
    // breast-her2-positive gave up the six and five history entries, the six standard-of-care one-liners, the five
    // open problems and the five state-of-the-art lines their spike files write in full, and three duplicate link
    // URLs came off three records. Removing text removes lexical matches, and the figure still rose, because the
    // lines removed were the short unsourced ones competing with the long sourced ones for the same question. The
    // floor rises with it, to the measurement minus 0.005 (below).
    { date: "2026-09-25", recall: 0.4326, note: "breast family review: duplicated base lines folded into the receptor spikes; extractive rubric 0.6900" },
    // 25 Sept 2026, skin round review (docs/SKIN-QA.md): the base record for skin-cancer gave up three
    // standard-of-care one-liners, seven subtype strings, two melanoma biomarker lines and the registry-counting
    // open problem that skin-core.ts writes in full; six duplicate link URLs came off three records; and one
    // glossary term that existed twice under two ids was merged. Recall rose again, for the same reason as the
    // breast round: each removed line was a second, weaker index entry competing with the long sourced one. The
    // rubric fell slightly and is well above its floor. Neither floor is moved: the measurement is 0.0071 above
    // the recall floor, inside the 0.0101 the ratchet allows.
    { date: "2026-09-25", recall: 0.4346, note: "skin round review: base one-liners folded into the skin spikes, six duplicate link URLs removed, one duplicate glossary term merged; extractive rubric 0.6875" },
    // 25 Sept 2026, the year records (src/data/years.ts): 174 generated records, one per year, each listing every
    // dated fact the corpus holds for it. At full weight they measured 0.4246, below the floor, because a year's
    // text is the names of the groups it holds ("approvals", "papers", "trials reported", "landmarks"), which is
    // the vocabulary of the questions, and 174 records carrying it flattened the concept index's inverse document
    // frequency for those words. Fixed in the ranking, not the bar: a year record now carries a provenance weight
    // of 0.5 in both retrieval stages (search-rank.ts recordWeight), because it is a view of records that are
    // themselves in the index and must never be retrieved instead of one of them. Recall and rubric are back to
    // the figures immediately before the change, so neither floor moves.
    { date: "2026-09-25", recall: 0.4346, note: "year records at a provenance weight of 0.5; extractive rubric 0.6875, both unchanged from before they were added" },
    // 25 Sept 2026, the three dated fields /timeline/ was missing: `firstDescribed` on 1,654 targets, `started` on
    // 5,788 trials, and the accelerated-approval pathway as typed regulatoryEvents on 139 products (238 indications
    // read from the four FDA tables). All three are scalars and dates on records already in the index rather than
    // new records, so nothing new competes for a question and nothing is displaced. Measured immediately before and
    // immediately after at the same figures; neither floor moves.
    { date: "2026-09-25", recall: 0.4346, note: "first-description year on targets, registry start date on trials, accelerated approvals as typed events; extractive rubric 0.6875, both unchanged" },
    // 26 Oct 2026, the precision follow-ups: one duplicate paper record and seven duplicate idea records retired into
    // their survivors. Measured immediately before and after at the same figures.
    { date: "2026-10-26", recall: 0.4301, note: "Paganetti RBE review and seven protocol-upgrade idea duplicates merged; extractive rubric 0.6925, both unchanged by the merge" },
    // 11 Nov 2026, country deep dives waves 5 to 12 (80 countries, about 1,000 records). Measured 0.4259, below the
    // floor, with no country record in any question's top six: the new records shifted word and concept weights by
    // near-tie amounts, and two expected records each slipped one place out of the six. In proc-80 ("before starting
    // an ADC such as Enhertu") trastuzumab deruxtecan went from 12th to 13th in the concept list (0.145 against
    // 0.146); in tnbc-01 sacituzumab govitecan lost its place to an idea that moved from 13th to 12th in the word list.
    // No record ranked for a wrong reason and no duplicate or missing alias was found, so it was fixed in the ranking:
    // a medicine the question names by name or brand, found in the word search's top twelve, is placed first
    // (ask.ts namedDrugs). Measured 0.4343 with it (scripts/ask-recall.ts); proc-80 and who-74 gain, no question loses;
    // the rubric is 0.6825 before and after; the pipeline benchmark and both natural sets are unchanged.
    { date: "2026-11-11", recall: 0.4343, note: "country deep dives waves 5 to 12 (0.4259 alone) plus a named medicine placed first; extractive rubric 0.6825" },
    // 16 Nov 2026, a contributor's teaching-concept batch (pull requests 417, 418, 420 and the data of 375: 215 new
    // records and about 530 revised). No ranking change and no floor change. The rubric falls from 0.6825 and stays
    // above its 0.66 floor; which rewritten answers lost rubric points has not been traced question by question.
    { date: "2026-11-16", recall: 0.4365, note: "contributor teaching-concept batch merged; extractive rubric 0.6765; both floors unchanged" },
    // 16 November 2026, country deep dives wave 16 (sixteen places, 70 records). The corpus before them measured 0.4313;
    // with them 0.4293, a hair under the floor: no new record entered any top six, but 70 more documents moved every
    // inverse document frequency by about 0.005, which swapped selpercatinib and a screening test tied at 0.243 in the
    // concept list for "Which oncology drugs were approved in the US in July 2026?". Concept search now breaks ties at
    // its reported precision by record id (semantic.ts semanticSearch), which restores 0.4313. The floor is unchanged.
    { date: "2026-11-16", recall: 0.4313, note: "country deep dives wave 16; ties at three decimal places in the concept list broken by id; extractive rubric 0.6825" },
    // 16 November 2026, country deep dives waves 13 to 16 merged together (64 places) on top of the teaching-concept
    // batch. Main before them measured 0.4365 with rubric 0.6840. With the four waves and without the tie-break above,
    // 0.4332 and 0.6815: tech-62 ("What is brachytherapy and where is it essential?") lost the brachytherapy record
    // from its top six, and pipe-89 (US approvals in July 2026) lost isatuximab from sixth place to a screening test,
    // which cost rubric points but no expected record. With the tie-break, 0.4365 and 0.6765: tech-62 is restored, so
    // recall equals main's, and tech-55 ("What is the bystander effect in ADCs?") swaps its sixth record, an idea for
    // a term, which lowers its rubric score from 0.75 to 0.25. Ten other questions reorder or swap a record without
    // changing either score. No ranking change was made for this merge and neither floor moves.
    { date: "2026-11-16", recall: 0.4365, note: "country deep dives waves 13 to 16 merged (0.4332 without the id tie-break); extractive rubric 0.6765, down from 0.6840 on tech-55 and pipe-89" },
    // 18 November 2026, the same four waves merged with main after its second accuracy passes, trial refresh and
    // fourteen side-effect protocols. Measured 0.4277 and 0.6895, under the recall floor: tech-62 lost the brachytherapy
    // record again, 13th in the concept list at 0.141 behind two hospitals that provide brachytherapy at 0.142, which
    // is not a tie. Fixed in the ranking (ask.ts namedConcepts): a technology the question names by its own one-word
    // name of ten letters or more, found in the word search's top twelve, is placed after any named medicine. Measured
    // 0.4310 and 0.6895 with it; tech-62 gains and no other question changes in the benchmark, the pipeline
    // benchmark (rubric 0.7925) or either natural set (0.9097 and 0.9889). Wider versions were measured and not
    // taken: names of several words cost pipe-92 its rubric point (0.6870), and terms pinned "Chemotherapy",
    // "Immunotherapy" and "Clinical trial" in questions about something else. The floor is unchanged.
    { date: "2026-11-18", recall: 0.4310, note: "waves 13 to 16 on main of 18 November (0.4277 alone) plus a technology named by its own one-word name placed first; extractive rubric 0.6895" },
    // 20 November 2026, the same waves and rule merged onto the second accuracy pass on drugs and cancers, which
    // carries the two approval rules (ask.ts approvedFirst and approvedThen). That base measured 0.4322 alone. The
    // three rules run in a fixed order in retrieveIds: a named medicine, then a named technology, then the approval
    // rules. Measured 0.4322 and 0.6970 with all three (scripts/ask-recall.ts). The floor is unchanged.
    { date: "2026-11-20", recall: 0.4322, note: "waves 13 to 16 and the named-technology rule on the second accuracy pass with the approval rules; extractive rubric 0.6970" },
    // 20 November 2026, three trial records held twice retired into their survivors (STAR-TREC, CaDAnCe-304, PILDI).
    // Measured immediately before and after at the same figures (scripts/ask-recall.ts).
    { date: "2026-11-20", recall: 0.4322, note: "three duplicate trial records merged; extractive rubric 0.6970, both unchanged by the merge" },
    // 30 November 2026, the diffuse intrinsic pontine glioma deep dive (480 records, about 320 of them trials and
    // papers). Main before it measured 0.4297; sampled commits of main measured 0.4347 on 25 November and 0.4297
    // from 27 November on, through changes that recorded no row here. With the deep dive, 0.4272 and 0.6970, under the
    // floor, and again no new record entered a top six by its own name. Two expected records went and one came:
    // lung-17 lost osimertinib, which tied the LAURA trial at 0.281 in the concept list, fell behind it on the id
    // tie-break, and then lost the sixth place to a record at the same fused score, again by id; img-48 ("What is
    // the difference between a CT scan and a PET scan?") lost the CT record, which went from 12th in the concept
    // list at 0.203 to 14th at 0.201 behind two PET tracers at 0.202 and so out of the twelve that are fused, while
    // staying 4th in the word list; tech-58 gained vepdegestrant. The CT loss is fixed in the ranking (ask.ts
    // namedAbbreviations): a technology named by an abbreviation that the question writes in the same capitals is
    // placed with the named technologies. Measured 0.4297 and 0.6970 with it (scripts/ask-recall.ts); img-48 gains,
    // as does the same wording in the first natural set (p-13), and no other question changes in the benchmark, the
    // pipeline benchmark (rubric 0.8025), either natural set (0.9097 and 0.9944) or the 716 patient questions. Not
    // taken, each measured: fusing sixteen or twenty-four records from each list instead of twelve (0.4050 and
    // 0.3903), and breaking fused ties towards one list (450 questions change, rubric 0.6870). The osimertinib loss
    // has no fix that is not a rule for one question, so it stands. The floor is unchanged and 0.0004 below.
    { date: "2026-11-30", recall: 0.4297, note: "DIPG deep dive (0.4272 alone) plus a technology named by its abbreviation in capitals placed with the named technologies; extractive rubric 0.6970" },
    // 12 December 2026, on f4b8cd1de: 0.4194 and 0.6865, under the floor. Registering the three papers files the
    // registry had missed (ALL, GIST, pleural mesothelioma) changed no question. pipe-90 ("What happened to
    // tazemetostat in 2026?") had lost its one expected record, EZH2: the medicine was placed first as the question
    // names it, and its trial, test and cancer records filled the other five places. Fixed in the ranking (ask.ts
    // namedTarget): when the question names exactly one medicine whose record types exactly one target, and the
    // concept search already holds that target in its twelve, the target follows the named records. The target
    // travels on the medicine's search document (search-index.ts), so nothing in the browser imports the graph.
    // Measured with scripts/ask-recall.ts: pipe-90 gains and no other benchmark question changes; rubric unchanged.
    { date: "2026-12-12", recall: 0.4294, note: "three missing papers files registered (no change) plus a named medicine's one typed target placed after the named records; extractive rubric 0.6865" },
    // 12 December 2026: the 247 ring 2 rare-disease pages alone measured 0.425 (heme-45 lost revumenib on an exact
    // fused tie after the word weights moved). A drug's class indexed with its tags (search-index.ts) restores it and
    // more. The floor is unchanged.
    { date: "2026-12-12", recall: 0.433, note: "ring 2 rare-disease pages plus a drug's class searchable; extractive rubric 0.693" },
    // 15 December 2026, on 70c980c11: 0.4260 and 0.6840, under the floor (0.4227 and 0.6790 before 4960d02f8, as its
    // message records). Against 7a25d605e (0.4294), measured question by question with the same path: three questions
    // lost a record and two gained one, and no new record entered a top six by its own name. tech-58 lost
    // vepdegestrant to the company Arvinas, tied with it at 0.152 in the concept list and ahead on the id; lung-17
    // lost osimertinib to the LAURA trial, tied at 0.281 and ahead on the id, and then lost the sixth place on a fused
    // tie, again by id; tnbc-01 lost ASCENT-04, whose own concept score fell from 0.304 to 0.290, so ASCENT took its
    // place. gi-32 gained DYNAMIC and heme-45 gained revumenib. Fixed in the ranking (semantic.ts semanticSearch): a
    // tie at the reported precision falls to the kind tier before the id, which is the tier's stated purpose. Measured
    // 0.4310 and 0.6840 with it (scripts/ask-recall.ts); tech-58 gains, no question loses a record or a rubric point,
    // and three others change their six without changing either score: io-39 puts TIL therapy above a person, tnbc-01
    // puts the metastatic TNBC page above a trial tied with it at 0.358, and path-70 ("What is oncogene addiction?")
    // takes as its sixth record an idea that now beats a person at 0.129 and so sits in both lists, in place of the
    // proliferative-signalling hallmark.
    // lung-17 is a tie between two tier-2 records and stands, as does tnbc-01. The floor is unchanged.
    { date: "2026-12-15", recall: 0.4310, note: "paper result rows wired into Ask (0.4260) plus concept-search ties broken by kind tier before id; extractive rubric 0.6840" },
    // 23 December 2026: after Convex cutover froze RETIRED_IDS at 970 pre-cutover papers, newly ingested
    // Convex papers carrying reportedResults entered Ask at full weight (1.0) instead of 0.5, crowding out
    // primary records on tnbc-02/05/08/10, lung-17, gi-32/35, io-36/40 and heme-47 (recall 0.4227).
    // Giving all papers with reportedResults the same slicepaper provenance weight (0.5) restores 0.4310.
    { date: "2026-12-23", recall: 0.4310, note: "post-cutover papers with reportedResults carry slicepaper provenance weight (0.5); extractive rubric 0.6780" },
  ];
  /** Floors set since the ratchet began, in order. Each entry must be at least the one before it. */
  const EXTRACTIVE_FLOORS: ReadonlyArray<{ date: string; recall: number; rubric: number; change: string }> = [
    { date: "2026-09-24", recall: 0.41, rubric: 0.62, change: "function words dropped from Ask's word search; kind tier and name match applied (measured 0.416, rubric 0.676)" },
    { date: "2026-09-24", recall: 0.42, rubric: 0.65, change: "concept-index inverse document frequency over curated records only (measured 0.427, rubric 0.683)" },
    // Raised, not lowered, and not by a ranking change: the breast family review folded the short unsourced base
    // lines on the two receptor records into the long sourced spike rows, which stopped a second weak index entry
    // competing with the strong one for the same question. Measured 0.4326 and 0.6900 (scripts/ask-recall.ts), so
    // the floor moves to the measurement minus 0.005 as the note above this table asks. docs/BREAST-QA.md.
    { date: "2026-09-25", recall: 0.4275, rubric: 0.66, change: "breast family review: duplicated base lines folded into the receptor spikes (measured 0.4326, rubric 0.6900)" },
    // Raised by a ranking change (ask.ts namedDrugs): measured 0.4343 and 0.6825, so recall moves to the measurement
    // minus 0.005; the rubric floor stays where it is, below the measurement.
    { date: "2026-11-11", recall: 0.4293, rubric: 0.66, change: "a medicine the question names placed first in retrieval (measured 0.4343, rubric 0.6825)" },
  ];

  it("gives every reasoning slice's evidence papers the reduced provenance weight", () => {
    const files = readdirSync("src/data/spikes").filter((f) => f.endsWith("-papers.ts"));
    expect(EVIDENCE_PAPER_FILES, "a *-papers.ts file is missing from src/lib/evidence-papers.ts").toBe(files.length);
    const registry = readFileSync("src/lib/evidence-papers.ts", "utf8");
    for (const f of files) expect(registry, f).toContain(`from "@/data/spikes/${f.slice(0, -3)}";`);
    expect(isEvidencePaper("paper-pacific-31622733")).toBe(true);
    const docs = searchDocs();
    const doc = docs.find((d) => d.id === "paper-pacific-31622733")!;
    expect(recordWeight(doc.kind, doc.tags)).toBe(0.5);
    const convexPaper = docs.find((d) => d.id === "paper-ascent-initial-subtype");
    expect(convexPaper).toBeDefined();
    expect(recordWeight(convexPaper!.kind, convexPaper!.tags)).toBe(0.5);
  });

  it("only ever raises the extractive floor", () => {
    for (let i = 1; i < EXTRACTIVE_FLOORS.length; i++) {
      expect(EXTRACTIVE_FLOORS[i].recall).toBeGreaterThanOrEqual(EXTRACTIVE_FLOORS[i - 1].recall);
      expect(EXTRACTIVE_FLOORS[i].rubric).toBeGreaterThanOrEqual(EXTRACTIVE_FLOORS[i - 1].rubric);
    }
    const last = EXTRACTIVE_RECALL_MEASURED[EXTRACTIVE_RECALL_MEASURED.length - 1];
    const floor = EXTRACTIVE_FLOORS[EXTRACTIVE_FLOORS.length - 1];
    // The floor sits 0.005 under the last measurement, never above it.
    expect(floor.recall).toBeLessThanOrEqual(last.recall);
    expect(floor.recall).toBeGreaterThanOrEqual(last.recall - 0.0101);
  });

  it("keeps the extractive path at or above its floor", { timeout: 120_000 }, () => {
    const g = graph();
    // The browser's index build and Ask's word search (search-client.ts askLexical), so this measures what /ask/ runs.
    const ms = new MiniSearch<SearchDoc>(SEARCH_INDEX_OPTIONS);
    const docs = searchDocs();
    ms.addAll(docs);
    const lookup = namedLookup(docs);
    const sem = buildSemanticIndex(semanticDocs());
    const recordExtractive = testMeasurement("ask-recall");
    const results = [];
    let score = 0, recall = 0;
    for (const q of benchmark) {
      const ids = retrieveIds(askLexical(ms, q.question, 12).map((id) => ({ id })), semanticSearch(sem, q.question, 12), 6, { question: q.question, lookup });
      const records = ids.map((id) => { const e = g.must(id); return recordFromEntity(e, routeFor(e)); });
      const rubric = scoreAnswer(q, answerText(composeAnswer(q.question, records))).score;
      const found = q.entities.length ? q.entities.filter((id) => ids.includes(id)).length / q.entities.length : 1;
      score += rubric;
      recall += found;
      results.push({ id: q.id, question: q.question, category: q.category, ids, recall: found, rubric });
    }
    const floor = EXTRACTIVE_FLOORS[EXTRACTIVE_FLOORS.length - 1];
    recordExtractive({ recall: recall / benchmark.length, rubric: score / benchmark.length, results, floors: floor });
    // When this fails after a corpus change, run `npx tsx scripts/ask-retrieval-diag.ts` from scripts/ to see which
    // records outrank the expected ones and fix the ranking; then append the new measurement above. Do not lower the floor.
    expect(recall / benchmark.length).toBeGreaterThanOrEqual(floor.recall);
    expect(score / benchmark.length).toBeGreaterThanOrEqual(floor.rubric);
  });
});
