import type { PaperInput } from "@/lib/schema";
import { dipgFoundationPapers } from "./dipg-evidence-papers-foundations";
import { dipgTrialPapersA } from "./dipg-evidence-papers-trials-a";
import { dipgTrialPapersB } from "./dipg-evidence-papers-trials-b";

/**
 * Every paper record of the DIPG evidence facet, and the lookup the trial records use to cite them.
 *
 * A trial record names its publications by PubMed id, not by a remembered record id: `papersByPmid` resolves the
 * PubMed id against the paper records in this facet or the six the corpus already held, and throws at load if one
 * is missing, so a trial can never point at a paper that is not there or at the wrong one.
 */
export const dipgEvidencePapers: PaperInput[] = [...dipgFoundationPapers, ...dipgTrialPapersA, ...dipgTrialPapersB];

/** Papers on this disease that the corpus held before the deep dive, by PubMed id. */
const EXISTING_BY_PMID: Record<string, string> = {
  "35130560": "paper-majzner-nature",
  "38335473": "paper-arrillaga-romany-j-clin-oncol",
  "28966033": "paper-mackay-paediatric-hgg-cancer-cell-2017",
  "26399631": "paper-jacques-grill-acta-neuropathol-2015",
  "31534222": "paper-venkatesh-nature",
  "34185076": "paper-who-2021-cns-louis-neuro-oncology-2021",
};

const BY_PMID = new Map<string, string>([
  ...Object.entries(EXISTING_BY_PMID),
  ...dipgEvidencePapers.filter((p) => p.pmid).map((p) => [p.pmid as string, p.id] as [string, string]),
]);

export function papersByPmid(...pmids: string[]): string[] {
  return pmids.map((pmid) => {
    const id = BY_PMID.get(pmid);
    if (!id) throw new Error(`dipg-evidence: no paper record carries PubMed id ${pmid}`);
    return id;
  });
}

/** DOIs of the six papers the corpus already held, as their records give them. */
const EXISTING_DOI: Record<string, string> = {
  "35130560": "10.1038/s41586-022-04489-4",
  "38335473": "10.1200/jco.23.01134",
  "28966033": "10.1016/j.ccell.2017.08.017",
  "26399631": "10.1007/s00401-015-1478-0",
};

/** Source links for a record that quotes figures from these papers: one DOI link per PubMed id. */
export function paperLinks(...pmids: string[]): { label: string; url: string }[] {
  return pmids.map((pmid) => {
    const paper = dipgEvidencePapers.find((p) => p.pmid === pmid);
    const doi = paper?.doi ?? EXISTING_DOI[pmid];
    if (!doi) throw new Error(`dipg-evidence: no DOI known for PubMed id ${pmid}`);
    return { label: paper ? `${paper.authors.split(",")[0]} ${paper.year}, ${paper.journal}` : `PubMed ${pmid}`, url: `https://doi.org/${encodeURI(doi)}` };
  });
}
