/** The page reader the live model may call: public medical records, papers, labels and agencies only. */
import { plainText, type FetchText, type SourceReader } from "./sources";

/** A page can carry text that tells a model to open another address. A fixed list keeps a question from leaving that way. */
const HOSTS = [
  "nih.gov", "clinicaltrials.gov", "fda.gov", "cancer.gov", "ema.europa.eu", "europepmc.org", "ebi.ac.uk", "nice.org.uk", "nhs.uk", "who.int",
  "nejm.org", "thelancet.com", "jamanetwork.com", "ascopubs.org", "asco.org", "esmo.org", "annalsofoncology.org", "nature.com", "bmj.com", "cochranelibrary.com",
  "aacrjournals.org", "ashpublications.org", "sciencedirect.com", "springer.com", "biomedcentral.com", "wiley.com", "oup.com", "frontiersin.org", "mdpi.com", "plos.org",
  "nccn.org", "cancer.org", "cancerresearchuk.org", "macmillan.org.uk", "lls.org",
];
export function allowedPage(raw: string): URL | undefined {
  let url: URL;
  try { url = new URL(raw); } catch { return undefined; }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return undefined;
  return HOSTS.some(h => url.hostname === h || url.hostname.endsWith("." + h)) ? url : undefined;
}

/** The passages around the words asked for, so a long paper costs a page of reading rather than fifty. */
export function passages(text: string, find: string, limit = 7000): string {
  if (text.length <= limit) return text;
  const words = [...new Set(find.toLowerCase().match(/[a-z0-9][a-z0-9.-]{2,}/g) ?? [])];
  const size = 700;
  const chunks = Array.from({ length: Math.ceil(text.length / size) }, (_, i) => text.slice(i * size, (i + 1) * size));
  const score = (c: string) => { const low = c.toLowerCase(); return words.reduce((n, w) => n + (low.includes(w) ? 1 : 0), 0); };
  const best = chunks.map((c, i) => ({ i, s: i === 0 ? Infinity : score(c) })).filter(c => c.s > 0).sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, Math.floor(limit / size)).sort((a, b) => a.i - b.i);
  return best.map((c, n) => (n && c.i !== best[n - 1]!.i + 1 ? "\n[…]\n" : "") + chunks[c.i]).join("");
}

export const READ_PAGE_TOOL = {
  name: "read_page",
  description: "Open a public medical page and return the passages that match your words. Works for PubMed, PMC, ClinicalTrials.gov, DailyMed, FDA, EMA, cancer.gov and major journals. For a paper or trial you can pass just its identifier, such as PMID 12345678, PMC1234567 or NCT01234567. Use it to check every number and identifier before you cite it.",
  input_schema: {
    type: "object" as const,
    properties: {
      page: { type: "string", description: "An https address, or a PMID, PMC, NCT or DOI identifier" },
      find: { type: "string", description: "Words to look for, such as an outcome, a drug and a number" },
    },
    required: ["page", "find"],
    additionalProperties: false,
  },
};

const idOf = (page: string): string | undefined => {
  const nct = page.match(/\bNCT\d{8}\b/i)?.[0];
  if (nct) return nct.toUpperCase();
  const set = page.match(/dailymed\.nlm\.nih\.gov\/.*setid=([0-9a-f-]{36})/i)?.[1];
  if (set) return `LABEL:${set.toLowerCase()}`;
  const pmc = page.match(/\bPMC\d{5,9}\b/i)?.[0];
  if (pmc) return pmc.toUpperCase();
  const pmid = page.match(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d{6,9})/)?.[1] ?? page.match(/^\s*(?:PMID:?\s*)?(\d{6,9})\s*$/i)?.[1];
  if (pmid) return `PMID:${pmid}`;
  const doi = page.match(/^(?:https:\/\/doi\.org\/|doi:?\s*)?(10\.\d{4,9}\/\S+)$/i)?.[1];
  return doi ? `DOI:${doi.toLowerCase()}` : undefined;
};

export async function readPage(input: unknown, read: SourceReader, fetchText: FetchText): Promise<string> {
  const { page, find } = (input ?? {}) as { page?: unknown; find?: unknown };
  if (typeof page !== "string" || typeof find !== "string") return "Give a page and the words to find.";
  const id = idOf(page);
  if (id) {
    const r = await read(id);
    if (r.state === "missing") return `No public record has the identifier ${id}.`;
    if (r.state === "found") {
      const head = [r.title, r.journal, r.year, r.trialStatus && `registry status: ${r.trialStatus}`, r.retracted && "RETRACTED", r.url].filter(Boolean).join(" | ");
      return `${head}\n\n${passages(r.texts.filter(t => t.part !== "title").map(t => t.text).join("\n\n"), find)}`;
    }
  }
  const url = allowedPage(page);
  if (!url) return "This reader opens only public medical sources. Try PubMed, ClinicalTrials.gov, DailyMed, FDA, EMA, cancer.gov or the journal.";
  try {
    const r = await fetchText(url.href);
    if (r.status !== 200) return `The page answered with status ${r.status}. Try the PubMed record instead.`;
    if (r.body.startsWith("%PDF")) return "This is a PDF, which the reader cannot open. Try the web page or PubMed record.";
    return passages(plainText(r.body.replace(/<(script|style|nav|header|footer|svg)\b[\s\S]*?<\/\1>/gi, " ")), find);
  } catch {
    return "The page could not be reached. Try the PubMed record instead.";
  }
}
