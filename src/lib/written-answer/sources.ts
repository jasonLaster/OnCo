/**
 * Reads the public record behind each identifier: Europe PMC (title, abstract, open full text), ClinicalTrials.gov
 * (status and posted results) and, when a caller supplies them, OnCo's own rows for the paper. No model is involved.
 */
import type { SourceRecord, SourceText } from "./types";

export type FetchText = (url: string) => Promise<{ status: number; body: string }>;
/** OnCo's reviewed rows for a PMID, as text. Optional: the live page has none. */
export type EditionRows = (pmid: string) => Promise<string | undefined>;

const EPMC = "https://www.ebi.ac.uk/europepmc/webservices/rest";
const CTGOV = "https://clinicaltrials.gov/api/v2/studies";

const ENTITIES: Record<string, string> = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'", nbsp: " ", thinsp: " ", middot: "·", ndash: "-", mdash: "-", minus: "-" };
export function plainText(markup: string): string {
  return markup
    .replace(/<(?:ref-list|back|journal-meta)\b[\s\S]*?<\/(?:ref-list|back|journal-meta)>/g, " ")
    // A tag starts with a letter. "p<0.001 ... age >80" is text, and stripping it deleted real figures.
    .replace(/<!--[\s\S]*?-->|<[/!?]?[a-z][^>]*>/gi, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&(\w+);/g, (m, n: string) => ENTITIES[n] ?? m)
    .replace(/[\u00a0\u2009\u202f\u2007\u2002\u2003]/g, " ")
    .replace(/·(?=\d)/g, ".")
    .replace(/[‐‑‒–—−]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/** Posted registry results, flattened so a value sits beside its outcome title and unit. */
export function registryText(study: any): string {
  const out: string[] = [];
  const p = study?.protocolSection ?? {};
  out.push(p.identificationModule?.briefTitle, p.identificationModule?.officialTitle, p.identificationModule?.acronym,
    ...(p.identificationModule?.secondaryIdInfos ?? []).map((s: any) => s.id),
    p.descriptionModule?.briefSummary, `Enrollment ${p.designModule?.enrollmentInfo?.count ?? ""} participants`,
    p.eligibilityModule?.eligibilityCriteria);
  for (const o of study?.resultsSection?.outcomeMeasuresModule?.outcomeMeasures ?? []) {
    const unit = /percent/i.test(o.unitOfMeasure ?? "") ? "%" : ` ${(o.unitOfMeasure ?? "").toLowerCase()}`;
    const cells: string[] = [];
    for (const c of o.classes ?? []) for (const g of c.categories ?? []) for (const m of g.measurements ?? [])
      cells.push(`${m.value ?? ""}${unit}${m.lowerLimit ? ` (95% CI ${m.lowerLimit}${unit} to ${m.upperLimit}${unit})` : ""}`);
    for (const a of o.analyses ?? [])
      if (a.paramValue) cells.push(`${a.paramType ?? ""} ${a.paramValue} (95% CI ${a.ciLowerLimit ?? ""} to ${a.ciUpperLimit ?? ""})`);
    out.push(`${o.title}: ${cells.join("; ")}`);
  }
  return out.filter(Boolean).join(". ").replace(/\s+/g, " ");
}

type Epmc = { id: string; pmid?: string; pmcid?: string; doi?: string; title?: string; pubYear?: string; abstractText?: string; inEPMC?: string;
  journalInfo?: { journal?: { title?: string } }; pubTypeList?: { pubType?: string[] } };

export function createSourceReader(fetchText: FetchText, edition?: EditionRows) {
  const seen = new Map<string, Promise<SourceRecord>>();
  const missing = (id: string, state: "missing" | "unreachable", url: string): SourceRecord =>
    ({ id, state, linkedTrials: [], texts: [], readInFull: false, url });

  async function trial(nct: string): Promise<SourceRecord> {
    const url = `https://clinicaltrials.gov/study/${nct}`;
    const r = await fetchText(`${CTGOV}/${nct}`);
    if (r.status === 404 || r.status === 400) return missing(nct, "missing", url);
    if (r.status !== 200) return missing(nct, "unreachable", url);
    const s = JSON.parse(r.body);
    const p = s.protocolSection;
    return {
      id: nct, state: "found", title: p.identificationModule.briefTitle, year: p.statusModule?.startDateStruct?.date?.slice(0, 4),
      journal: "ClinicalTrials.gov", trialStatus: p.statusModule?.overallStatus, linkedTrials: [], url,
      texts: [{ part: "title", text: [p.identificationModule.briefTitle, p.identificationModule.officialTitle, p.identificationModule.acronym].filter(Boolean).join(" ") },
        { part: "registry", text: registryText(s) }],
      readInFull: false,
    };
  }

  async function paper(id: string): Promise<SourceRecord> {
    const [kind, value] = id.startsWith("PMC") ? ["PMCID", id] : id.startsWith("DOI:") ? ["DOI", `"${id.slice(4)}"`] : ["EXT_ID", id.slice(5)];
    const url = urlOf(id);
    const query = `${kind}:${value}${kind === "EXT_ID" ? " AND SRC:MED" : ""}`;
    const r = await fetchText(`${EPMC}/search?query=${encodeURIComponent(query)}&format=json&resultType=core&pageSize=1`);
    if (r.status !== 200) return missing(id, "unreachable", url);
    const hit = JSON.parse(r.body).resultList?.result?.[0] as Epmc | undefined;
    if (!hit) return missing(id, "missing", url);
    const texts: SourceText[] = [{ part: "title", text: plainText(hit.title ?? "") }];
    if (hit.abstractText) texts.push({ part: "abstract", text: plainText(hit.abstractText) });
    let readInFull = false;
    if (hit.pmcid) {
      // NCBI answers in about a second and also holds author manuscripts; Europe PMC's copy can take most of a minute.
      const full = await fetchText(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&id=${hit.pmcid.slice(3)}&rettype=xml`).catch(() => ({ status: 0, body: "" }));
      if (full.status === 200 && /<body[\s>]/.test(full.body)) { texts.push({ part: "full-text", text: plainText(full.body) }); readInFull = true; }
    }
    const rows = hit.pmid && edition ? await edition(hit.pmid) : undefined;
    if (rows) texts.push({ part: "edition", text: plainText(rows) });
    const linkedTrials = [...new Set(texts.filter(t => t.part === "abstract").flatMap(t => t.text.match(/NCT\d{8}/g) ?? []))];
    return {
      id, state: "found", title: plainText(hit.title ?? ""), year: hit.pubYear, journal: hit.journalInfo?.journal?.title,
      retracted: (hit.pubTypeList?.pubType ?? []).some(t => /retracted publication/i.test(t)), linkedTrials, texts, readInFull, url,
    };
  }

  async function label(id: string): Promise<SourceRecord> {
    const set = id.slice(6);
    const url = `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${set}`;
    const r = await fetchText(`https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/${set}.xml`);
    if (r.status === 404) return missing(id, "missing", url);
    if (r.status !== 200) return missing(id, "unreachable", url);
    const title = plainText(r.body.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] ?? "Drug label");
    // A label's own title is a page of boilerplate; the product's name is what a reader can recognise.
    const drug = plainText(r.body.match(/<manufacturedProduct\b[^>]*>(?:\s*<code\b[^>]*\/>)?\s*<name>([^<]+)/)?.[1] ?? "");
    return { id, state: "found", title: drug || title.slice(0, 160), journal: "US drug label (DailyMed)", year: r.body.match(/<effectiveTime value="(\d{4})/)?.[1],
      linkedTrials: [], url, readInFull: true, texts: [{ part: "title", text: title }, { part: "full-text", text: plainText(r.body) }] };
  }

  const urlOf = (id: string) => id.startsWith("NCT") ? `https://clinicaltrials.gov/study/${id}` : id.startsWith("LABEL:") ? `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${id.slice(6)}`
    : id.startsWith("DOI:") ? `https://doi.org/${id.slice(4)}` : id.startsWith("PMC") ? `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` : `https://pubmed.ncbi.nlm.nih.gov/${id.replace(/^PMID:/, "")}/`;

  return (id: string): Promise<SourceRecord> => {
    let p = seen.get(id);
    if (!p) {
      p = (id.startsWith("NCT") ? trial(id) : id.startsWith("LABEL:") ? label(id) : paper(id)).catch(() => missing(id, "unreachable", urlOf(id)));
      seen.set(id, p);
    }
    return p;
  };
}
export type SourceReader = ReturnType<typeof createSourceReader>;

/** Bounded retries for a busy or briefly failing public API. */
export const politeFetch: FetchText = async url => {
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { "User-Agent": "citation-check/1.0" } });
      if (r.status !== 429 && r.status < 500) return { status: r.status, body: await r.text() };
      if (attempt >= 2) return { status: r.status, body: "" };
    } catch (e) {
      if (attempt >= 2) throw e;
    }
    await new Promise(done => setTimeout(done, 700 * (attempt + 1)));
  }
};
