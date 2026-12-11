import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

// Europe PMC abstracts checked 2026-12-11. Milan I already has a paper in italy-entities.ts.
const paper = (p: Omit<PaperInput, "kind" | "asOf" | "links">): PaperInput => ({
  kind: "paper", asOf: "2026-12-11", cancers: ["breast-cancer"], tags: ["reasoning-pilot"], ...p,
  links: [{ label: p.journal, url: `https://doi.org/${p.doi}` }, { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` }],
});

const spike: Spike = {
  cancerId: "breast-cancer", patch: {},
  entities: [
    paper({
      id: "paper-fisher-b06-nejm-2002", name: "NSABP B-06 at twenty years, mastectomy and lumpectomy with or without irradiation",
      journal: "N Engl J Med", year: 2002, authors: "Fisher B, Anderson S, Bryant J, et al.",
      doi: "10.1056/NEJMoa022152", pmid: "12393820", paperType: "rct", studyRole: "updated-analysis", trials: ["nsabp-b06"],
      tldr: "The trial found no significant difference in survival across the three groups. Radiation after lumpectomy reduced recurrence in the treated breast.",
      summary: "The analysis included 1,851 women with follow-up data and known lymph node status. The researchers compared total mastectomy, lumpectomy alone and lumpectomy followed by breast irradiation. They found no significant difference in overall survival or survival free of distant disease.",
      findings: ["Recurrence in the treated breast was 14.3% with irradiation and 39.2% without it."],
      whatItMeans: "The authors supported breast conservation when surgery could leave clear margins and an acceptable breast shape.",
      caveats: ["The survival comparison allows some uncertainty in either direction.", "The recurrence figures compare the two lumpectomy groups."],
    }),
    paper({
      id: "paper-ebctcg-bcs-rt-lancet-2011", name: "Radiotherapy after breast-conserving surgery in 17 randomised trials",
      journal: "Lancet", year: 2011, authors: "Early Breast Cancer Trialists' Collaborative Group (EBCTCG)",
      doi: "10.1016/S0140-6736(11)61629-2", pmid: "22019144", paperType: "meta-analysis", studyRole: "pooled-analysis", participants: 10801,
      tldr: "Radiotherapy after breast conservation lowered both recurrence and death from breast cancer.",
      summary: "The researchers combined individual data from 10,801 women. They compared radiotherapy with no radiotherapy after breast-conserving surgery and counted the first recurrence anywhere, including distant sites.",
      findings: ["At ten years, 19.3% had a recurrence with radiotherapy and 35.0% without it.", "At fifteen years, breast cancer mortality was 21.4% with radiotherapy and 25.2% without it."],
      whatItMeans: "The size of the absolute benefit varied with the underlying risk of recurrence.",
      caveats: ["The comparison includes women from NSABP B-06. Counting both reports as independent would count some women twice."],
      trials: ["nsabp-b06"],
    }),
    paper({
      id: "paper-giuliano-z0011-jama-2017", name: "ACOSOG Z0011 at ten years, sentinel node surgery with or without axillary dissection",
      journal: "JAMA", year: 2017, authors: "Giuliano AE, Ballman KV, McCall L, et al.",
      doi: "10.1001/jama.2017.11470", pmid: "28898379", paperType: "rct", studyRole: "updated-analysis", trials: ["acosog-z0011"],
      tldr: "Sentinel node surgery alone met the study’s survival criterion for leaving out further axillary dissection.",
      summary: "Women had small invasive tumours, no palpable axillary nodes and one or two positive sentinel nodes. The treatment plan included lumpectomy, whole-breast irradiation and systemic therapy. Of 891 women randomly assigned, the report includes 856 in its survival analysis.",
      findings: ["Ten-year overall survival was 86.3% after sentinel node surgery alone and 83.6% with axillary dissection."],
      whatItMeans: "The trial supports discussing whether further dissection adds enough to justify it in this setting.",
      caveats: ["The trial did not test this approach after mastectomy or in women with palpable axillary disease."],
    }),
    paper({
      id: "paper-bartels-amaros-jco-2023", name: "AMAROS at ten years, radiotherapy or dissection after a positive sentinel node",
      journal: "J Clin Oncol", year: 2023, authors: "Bartels SAL, Donker M, Poncet C, et al.",
      doi: "10.1200/JCO.22.01565", pmid: "36383926", paperType: "rct", studyRole: "updated-analysis", trials: ["amaros"],
      tldr: "Axillary recurrence was uncommon in both groups. Fewer people had arm swelling after axillary radiotherapy.",
      summary: "The trial compared two ways of treating the axilla in 1,425 people whose breast cancer appeared node-negative clinically but whose sentinel node contained cancer. The report updates recurrence at ten years and arm swelling at five years.",
      findings: ["Five-year lymphoedema rates were 24.5% with dissection and 11.9% with radiotherapy."],
      whatItMeans: "Arm swelling is one reason to discuss radiotherapy when the axilla needs treatment.",
      caveats: ["Few axillary recurrences occurred, so the difference between treatments remains uncertain."],
    }),
    paper({
      id: "paper-disipio-lymphoedema-lancet-oncol-2013", name: "Arm lymphoedema after breast cancer across 72 studies",
      journal: "Lancet Oncol", year: 2013, authors: "DiSipio T, Rye S, Newman B, Hayes S",
      doi: "10.1016/S1470-2045(13)70076-7", pmid: "23540561", paperType: "meta-analysis", studyRole: "pooled-analysis",
      tldr: "Estimates of arm swelling after breast cancer varied with the method of assessment and the extent of surgery.",
      summary: "The review pooled studies of arm lymphoedema after breast cancer. The authors also examined the group of studies that followed women prospectively and looked at factors associated with arm swelling.",
      findings: ["Pooled incidence was 16.6% overall and 21.4% in the prospective studies."],
      whatItMeans: "An estimate for a mixed group cannot predict the risk after a particular operation.",
      caveats: ["Follow-up and methods for identifying arm swelling varied across studies."],
    }),
  ],
  supplements: [
    { id: "nsabp-b06", keyPapers: ["paper-fisher-b06-nejm-2002", "paper-ebctcg-bcs-rt-lancet-2011"] },
    { id: "acosog-z0011", keyPapers: ["paper-giuliano-z0011-jama-2017"] },
    { id: "amaros", keyPapers: ["paper-bartels-amaros-jco-2023"], related: ["paper-disipio-lymphoedema-lancet-oncol-2013"] },
  ],
};
export default spike;
