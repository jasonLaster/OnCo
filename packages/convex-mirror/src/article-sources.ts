import { parseJats, parsePubmed } from "../convex/lib/jats.js";

export type Paper = {
  pmid: string;
  pmcid?: string;
  doi?: string;
  title?: string;
  year?: number;
  journal?: string;
};
type Link = {
  url: string;
  site?: string;
  availabilityCode?: string;
  availability?: string;
  documentStyle?: string;
};
type Citation = {
  pubYear?: string;
  journalInfo?: { journal: { title?: string } };
  pmid: string;
  pmcid?: string;
  doi?: string;
  title?: string;
  isOpenAccess?: string;
  abstractText?: string;
  fullTextUrlList?: { fullTextUrl?: Link[] };
};

const europe = "https://www.ebi.ac.uk/europepmc/webservices/rest";
const efetch = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi";
const cloud = "https://pmc-oa-opendata.s3.amazonaws.com";
const maxBytes = 40 * 1024 * 1024;
const decoder = new TextDecoder();
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
export type Download = (url: string) => Promise<Uint8Array<ArrayBuffer> | undefined>;

export function pmcHint(url?: string) {
  if (!url || !/^https?:\/\/(?:(?:www|pmc)\.ncbi\.nlm\.nih\.gov|(?:www\.)?europepmc\.org)\//i.test(url)) return;
  return url.match(/\bPMC\d{1,10}\b/i)?.[0].toUpperCase();
}

export function validPdf(bytes: Uint8Array, status = 200) {
  return (
    status === 200 &&
    bytes.length >= 4096 &&
    bytes.length <= maxBytes &&
    decoder.decode(bytes.subarray(0, 5)) === "%PDF-"
  );
}

export function pdfUrls(record: Citation): string[] {
  const urls = new Set<string>();
  for (const link of record.fullTextUrlList?.fullTextUrl ?? []) {
    if (link.documentStyle?.toLowerCase() !== "pdf") continue;
    const explicitOA = link.availabilityCode === "OA" || link.availability?.toLowerCase() === "open access";
    if (!explicitOA && !(link.site === "Europe_PMC" && record.isOpenAccess === "Y" && !link.availabilityCode))
      continue;
    if (!URL.canParse(link.url)) continue;
    const url = new URL(link.url);
    if (
      url.protocol !== "https:" ||
      url.port ||
      url.username ||
      url.password ||
      !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) ||
      /\.(local|localhost|internal)$/i.test(url.hostname)
    )
      continue;
    const id = link.url.match(/\bPMC\d+\b/i)?.[0].toUpperCase();
    if (id && id !== record.pmcid) continue;
    urls.add(url.href);
  }
  if (record.isOpenAccess === "Y" && record.pmcid) {
    urls.add(`https://europepmc.org/backend/ptpmcrender.fcgi?accid=${record.pmcid}&blobtype=pdf`);
  }
  return [...urls];
}

// Check both the advertised size and the decoded stream. Never buffer an
// unbounded response, even for chunked or compressed transfers.
async function readBytes(response: Response) {
  if (!response.body || Number(response.headers.get("content-length")) > maxBytes) {
    await response.body?.cancel();
    return;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks, size);
    size += value.length;
    if (size > maxBytes) {
      await reader.cancel();
      return;
    }
    chunks.push(value);
  }
}

// Share start times across workers, including retries. No cookies, browser
// impersonation, or redirects to sign-in pages or unrelated hosts.
export function downloader(
  request: Fetch = fetch,
  sleep = (ms: number) => Bun.sleep(ms),
  cooldownMs = 60_000,
): Download {
  const next = new Map<string, number>();
  const outageCount = new Map<string, number>();
  const coolUntil = new Map<string, number>();
  return async url => {
    const host = new URL(url).hostname;
    if (Date.now() < (coolUntil.get(host) ?? 0)) return;
    const spacing = host === "pmc-oa-opendata.s3.amazonaws.com" ? 50 : host.endsWith("ncbi.nlm.nih.gov") ? 360 : 250;
    let sawOutage = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      const start = Math.max(Date.now(), next.get(host) ?? 0);
      next.set(host, start + spacing);
      await sleep(Math.max(0, start - Date.now()));
      try {
        const res = await request(url, {
          headers: { "User-Agent": "OnCo/1.0 (https://github.com/judegomila/OnCo; article archive)" },
          redirect: "error",
          signal: AbortSignal.timeout(30_000),
        });
        if (res.status === 200) {
          outageCount.set(host, 0);
          return await readBytes(res);
        }
        await res.body?.cancel();
        if (![429, 502, 503, 504].includes(res.status)) {
          outageCount.set(host, 0);
          return;
        }
        sawOutage = true;
        const retry = res.headers.get("retry-after");
        const delay = retry ? Number(retry) * 1000 || Date.parse(retry) - Date.now() : 0;
        if (delay > 0) next.set(host, Math.max(next.get(host)!, Date.now() + delay));
      } catch {
        // A blocked or failed source may still have an independent OA copy.
        return;
      }
      if (attempt < 2) await sleep(750 * 2 ** attempt + Math.random() * 400);
    }
    if (sawOutage) {
      const strikes = (outageCount.get(host) ?? 0) + 1;
      outageCount.set(host, strikes);
      if (strikes >= 2) coolUntil.set(host, Date.now() + cooldownMs);
    }
  };
}

async function json(get: Download, url: string) {
  const bytes = await get(url);
  if (!bytes) return;
  try {
    return JSON.parse(decoder.decode(bytes));
  } catch {
    return;
  }
}

// The current PMC Cloud service replaced the legacy FTP and OA endpoints.
// A PMCID from a result URL is only a hint (it can cite another paper).
async function cloudCopy(get: Download, pmid: string, pmcid: string) {
  const prefix = `${cloud}/${pmcid}.1/${pmcid}.1`;
  const meta = await json(get, prefix + ".json");
  if (String(meta?.pmid) !== pmid || meta.pmcid !== pmcid || meta.is_pmc_openaccess !== true) return;
  return {
    xml: prefix + ".xml",
    pdf:
      meta.pdf_url?.split("?")[0] === `s3://pmc-oa-opendata/${pmcid}.1/${pmcid}.1.pdf`
        ? prefix + ".pdf"
        : undefined,
  };
}

export async function metadata(paper: Paper, get: Download) {
  const { pmid } = paper;
  const result = await json(
    get,
    `${europe}/search?query=EXT_ID:${pmid}%20AND%20SRC:MED&format=json&resultType=core`,
  );
  const match: Citation | undefined = result?.resultList?.result?.find((r: Citation) => r.pmid === pmid);
  const citation =
    match ?? parsePubmed(decoder.decode(await get(`${efetch}?db=pubmed&id=${pmid}&retmode=xml`)), pmid);
  if (!citation && !paper.title && !paper.pmcid) throw Error("No matching metadata");
  const record: Citation = {
    title: paper.title,
    pubYear: paper.year?.toString(),
    journalInfo: { journal: { title: paper.journal } },
    ...citation,
    pmid,
    doi: citation?.doi || paper.doi,
  };
  if (!/^PMC\d{1,10}$/.test(record.pmcid ?? "")) delete record.pmcid;
  const candidate = record.pmcid || paper.pmcid;
  const copy =
    candidate && /^PMC\d{1,10}$/.test(candidate) && (!record.pmcid || !record.isOpenAccess)
      ? await cloudCopy(get, pmid, candidate)
      : undefined;
  if (copy) {
    record.pmcid = candidate;
    record.isOpenAccess = "Y";
  }
  return { record, copy };
}

type Source = Awaited<ReturnType<typeof metadata>>;

export async function fullText({ record, copy }: Source, get: Download) {
  const { pmid, pmcid } = record;
  if (!pmcid || record.isOpenAccess !== "Y") return;
  for (const url of [
    copy?.xml,
    `${europe}/${pmcid}/fullTextXML`,
    `${efetch}?db=pmc&id=${pmcid.slice(3)}&retmode=xml`,
  ]) {
    if (!url) continue;
    const bytes = await get(url);
    if (!bytes) continue;
    const parsed = parseJats(decoder.decode(bytes));
    if ((parsed.pmid && parsed.pmid !== pmid) || (parsed.pmcid && parsed.pmcid !== pmcid)) continue;
    if (!parsed.pmid && !parsed.pmcid) continue;
    if (parsed.title || parsed.sections.length) return { bytes, parsed };
  }
}

export async function findPdf({ record, copy }: Source, get: Download) {
  const download = async (url: string) => {
    const bytes = await get(url);
    if (bytes && validPdf(bytes)) return { bytes, url };
  };
  if (copy?.pdf) {
    const pdf = await download(copy.pdf);
    if (pdf) return pdf;
  }
  const urls = pdfUrls(record);
  for (const url of urls) {
    const pdf = await download(url);
    if (pdf) return pdf;
  }
  const { pmcid, pmid } = record;
  if (pmcid && record.isOpenAccess === "Y") {
    if (!copy) {
      const open = await cloudCopy(get, pmid, pmcid);
      if (open?.pdf) {
        const pdf = await download(open.pdf);
        if (pdf) return pdf;
      }
    }
    const oa = decoder.decode(await get(`https://www.ncbi.nlm.nih.gov/pmc/utils/oa/oa.fcgi?id=${pmcid}`));
    for (const [tag] of oa.matchAll(/<link\b[^>]*>/gi)) {
      if (!/\bformat=["']pdf["']/i.test(tag)) continue;
      const href = tag.match(/\bhref=["']((?:ftp|https):\/\/ftp\.ncbi\.nlm\.nih\.gov\/[^"']+)["']/i)?.[1];
      if (!href || !href.includes(pmcid + ".")) continue;
      const pdf = await download(href.replace(/^ftp:/, "https:"));
      if (pdf) return pdf;
    }
  }
}
