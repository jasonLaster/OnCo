import type { ClaimInput, Defeater, Endpoint } from "@/lib/reasoning/argument";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Reviewed claims only. One limitation follows a claim wherever it is used. A new
// comparison needs its own review of the population, arms and survival evidence.
const reviewed: Record<string, string[]> = {
  "tnbc-residual": [
    "pembrolizumab-efs-rcb2", "geparnuevo-neoadjuvant-only-after-pcr", "geparnuevo-neoadjuvant-only-survival",
    "neopact-anthracycline-free",
  ],
  "metastatic-tnbc": ["mtnbc-ascent-04-pfs", "mtnbc-ascent-03-pfs"],
  "her2-residual": ["her2-tdxd-idfs-vs-tdm1", "her2-tdxd-after-dual-blockade", "her2-pertuzumab-node-positive-not-residual"],
  "metastatic-her2": ["mher2-db09-pfs", "mher2-db12-active", "mher2-db12-brain", "mher2-post-tdxd"],
  "nsclc-resected": ["nsclc-alectinib-dfs-alk"],
  "metastatic-nsclc": ["mnsclc-crown-pfs"],
  "metastatic-hrpos": ["mhrpos-elacestrant-pfs", "mhrpos-capivasertib-pfs", "mhrpos-tdxd-ultralow-before-chemo"],
  "colon-adjuvant": ["colon-duration-low-risk-capox", "colon-stage2-dynamic-rfs-os"],
  "rectal-neoadjuvant": ["rectal-opra-dfs", "rectal-prospect-dfs"],
  "melanoma-io": ["mel-nadina-efs", "mel-s1801-efs", "mel-adjuvant-pembrolizumab-rfs", "melanoma-kn716-rfs"],
  "dlbcl-treatment": [
    "dlbcl-belinda-efs", "dlbcl-epcoritamab-single-arm", "dlbcl-glofitamab-single-arm",
    "dlbcl-bispecific-after-car-t",
  ],
  "gynae-endometrial-cervical": ["gyn-gy018-d-pfs", "gyn-gy018-p-pfs"],
  "urothelial-treatment": ["uro-ambassador-dfs"],
  "myeloma-treatment": [
    "mm-perseus-pfs", "mm-perseus-response", "mm-perseus-mrd-negative", "mm-imroz-pfs", "mm-imroz-response",
    "mm-cepheus-pfs", "mm-cepheus-response", "mm-dreamm-8-pfs", "mm-dreamm-8-response", "mm-majestec-response",
    "mm-magnetismm-response", "mm-majestec-c-response",
  ],
  "hcc-treatment": ["hcc-emerald-pfs"],
  "breast-survivorship": ["bsurv-combined-dfs"],
  "hnscc-treatment": ["hn-k689-cps10", "hn-k689-cps1", "hn-k689-total"],
  "oesophageal-treatment": ["oes-adj-dfs"],
  "cll-treatment": [
    "cll-elevate-tn-a-pfs", "cll-elevate-tn-uighv", "cll-elevate-tn-tp53", "cll-bruin-322-pfs",
    "cll-bruin-322-prior-btk",
  ],
  "metastatic-colorectal": ["mcrc-cm-first-pfs", "mcrc-cm-all-pfs", "mcrc-tribe-pfs"],
  "aml-mds-treatment": ["aml-paradigm-efs", "aml-augment-kmt2ar", "aml-augment-npm1"],
  "sclc-treatment": ["sclc-dellphi301-response", "sclc-basket-response"],
  "nsclc-stage3": ["siii-gem-pfs", "siii-alk-tki-rwpfs"],
  "ovarian-recurrent": [
    "ovrec-dpt02-ovarian-ihc3-orr", "ovrec-dpt02-ovarian-orr", "ovrec-oceans-pfs", "ovrec-oceans-orr",
    "ovrec-ariel4-pfs", "ovrec-ariel3-pfs", "ovrec-oreo-pfs-brca", "ovrec-oreo-pfs-nonbrca",
  ],
  "indolent-mantle-lymphoma": [
    "iml-zuma5-orr", "iml-zuma5-fl-lymphoma-pfs", "iml-elara-cr", "iml-mosun-cr", "iml-shine-pfs",
    "iml-mcl-acalabrutinib-response", "iml-mcl-zanubrutinib-response", "iml-mcl-ibrutinib-pfs", "iml-zuma2-orr",
    "iml-bruin-orr",
  ],
  "hodgkin-lymphoma": ["chl-h10-f", "chl-h10-u", "chl-h10-pos", "chl-aethera-pfs", "chl-keynote-pfs"],
  "thyroid-treatment": ["thy-estimabl2-noninferior", "thy-ion-noninferior"],
  "neuroendocrine-treatment": ["net-clarinet-pfs", "net-oclurandom-dotatate-pfs", "net-radiant4-pfs"],
  "all-treatment": ["all-a2820-efs", "all-a2820-mrdfree", "all-aall0434-dfs"],
  "gist-treatment": ["gist-meta-exon9"],
  "mpn-treatment": [
    "mpn-manifest-spleen", "mpn-jakarta-spleen", "mpn-jakarta2-spleen", "mpn-simplify1-spleen",
    "mpn-persist2-spleen", "mpn-cytopv-target", "mpn-proud-36m", "mpn-proud-60m-molecular", "mpn-proud-12m",
    "mpn-majic-complete-response", "mpn-majic-event-free", "mpn-verify-response",
  ],
  "soft-tissue-sarcoma": ["sts-strass-rfs"],
  "cutaneous-scc-merkel": [
    "csccm-cpost-dfs", "csccm-neo-efs-54m", "csccm-emp-mets-orr", "csccm-emp-la-orr", "csccm-emp-final-orr",
    "csccm-kn629-rm-orr", "csccm-kn629-la-orr",
  ],
  "cml-treatment": [
    "cml-optic-response", "cml-optic-t315i", "cml-asciminib-t315i", "cml-stim1-remission", "cml-euro-ski-36m",
  ],
  "anal-scc": ["anal-scc-nci-orr", "anal-scc-keynote-orr"],
  "testicular-gct": [
    "tgct-te19-rfr-hr", "tgct-sems-rfs-2y", "tgct-sakk-pfs-3y", "tgct-dewit-pfs-2y", "tgct-tip-cr",
    "tgct-tip-pfs-2y",
  ],
  "idh-mutant-glioma": ["idhg-indigo-pfs-astrocytoma", "idhg-e22033-pfs-astrocytoma", "idhg-indigo-pfs-oligodendroglioma"],
};

const endpoints: Partial<Record<Endpoint, string>> = {
  "progression-free-survival": "Progression-free survival",
  "disease-free-survival": "Disease-free survival",
  "invasive-disease-free-survival": "Invasive disease-free survival",
  "recurrence-free-survival": "Recurrence-free survival",
  "event-free-survival": "Event-free survival",
  "pathologic-complete-response": "A complete response at surgery",
  "objective-response": "An objective response",
  "complete-response": "A complete response",
  "complete-response-or-better": "A complete response or better",
  "mrd-negativity": "A test showing no measurable residual disease",
  "mrd-negative-complete-response": "A complete response with no measurable residual disease",
  "stringent-complete-response": "A stringent complete response",
};

// Some slices use a response or event family for quite different measurements.
const measures: Record<string, string> = {
  "aml-augment-kmt2ar": "The remission rate",
  "aml-augment-npm1": "The remission rate",
  "all-a2820-mrdfree": "Survival without measurable residual disease",
  "mpn-manifest-spleen": "A reduction in spleen volume",
  "mpn-jakarta-spleen": "A reduction in spleen volume",
  "mpn-jakarta2-spleen": "A reduction in spleen volume",
  "mpn-simplify1-spleen": "A reduction in spleen volume",
  "mpn-persist2-spleen": "A reduction in spleen volume",
  "mpn-cytopv-target": "The combined risk of cardiovascular death or a major clot",
  "mpn-proud-60m-molecular": "A molecular response",
  "mpn-verify-response": "Freedom from the need for phlebotomy",
  "cml-optic-response": "A molecular response",
  "cml-optic-t315i": "A molecular response",
  "cml-asciminib-t315i": "A major molecular response",
  "cml-stim1-remission": "Molecular recurrence-free survival",
  "cml-euro-ski-36m": "Maintaining a major molecular response after stopping treatment",
};

// The objection resolved here is reliance on a surrogate alone. A direct
// survival analysis can answer it even if it shows harm or remains imprecise.
// Preserve the original limitations on the analysis itself.
type Resolution = NonNullable<Defeater["resolution"]>;
const oceans: Resolution = {
  basis: { claim: "ovrec-oceans-os" },
  statement: "OCEANS measured overall survival separately and found no clear difference between groups.",
};
const a2820: Resolution = {
  basis: { result: "all-a2820-os" },
  statement: "The trial also reported overall survival in both groups. The reported percentages alone do not establish a survival advantage.",
};
const breast12: Resolution = {
  basis: { quote: {
    label: "DESTINY-Breast12, Table 2. Brain metastases overall, stable, active, then no brain metastases",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11645283/", checkedOn: "2026-12-12",
    text: "12-month OS, % (95% CI) 90.3 (85.9–93.4) 93.2 (87.7–96.3) 86.1 (77.6–91.5) 90.6 (86.0–93.8)",
  } },
  statement: "DESTINY-Breast12 reported overall survival for people with brain metastases and for the subgroup with active disease. Follow-up was immature and without a comparison group the study cannot establish a survival benefit.",
};
const imroz: Resolution = {
  basis: { quote: {
    label: "IMROZ overall survival estimate in the systematic review, Results",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12681503/", checkedOn: "2026-12-12",
    text: "IMROZ study, HR 0.78 (99.97% CI, 0.41-1.48)",
  } },
  statement: "The interval for overall survival in IMROZ includes both benefit and harm.",
};
const cepheus: Resolution = {
  basis: { quote: {
    label: "CEPHEUS, overall survival analysis",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12003169/", checkedOn: "2026-12-12",
    text: "The overall survival hazard ratio trended in favor of D-VRd versus VRd (hazard ratio, 0.85; 95% CI, 0.58–1.24; Extended Data Fig. 4).",
  } },
  statement: "CEPHEUS reported an immature overall survival comparison. The confidence interval includes no difference.",
};
const direct: Record<string, Resolution> = {
  "mher2-db12-brain": breast12,
  "mher2-db12-active": breast12,
  "mm-imroz-pfs": imroz,
  "mm-imroz-response": imroz,
  "mm-cepheus-pfs": cepheus,
  "mm-cepheus-response": cepheus,
  "rectal-prospect-dfs": {
    basis: { quote: {
      label: "PROSPECT, Results", url: "https://pubmed.ncbi.nlm.nih.gov/37272534/", checkedOn: "2026-12-12",
      text: "The groups were similar with respect to overall survival",
    } },
    statement: "PROSPECT reported similar overall survival in the two groups. The disease-free survival analysis did not establish equivalence for overall survival.",
  },
  "rectal-opra-dfs": {
    basis: { quote: {
      label: "OPRA, long-term results", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11578087/", checkedOn: "2026-12-12",
      text: "The estimated 5-year OS rates were also similar in both groups",
    } },
    statement: "OPRA reported similar overall survival estimates with the two treatment sequences. This does not prove equivalence.",
  },
  "geparnuevo-neoadjuvant-only-survival": {
    basis: { result: "geparnuevo-os-hr-itt-2026" },
    statement: "GeparNuevo also measured overall survival across the trial. It favoured durvalumab, but the trial did not test stopping treatment after a complete response.",
  },
  "colon-stage2-dynamic-rfs-os": {
    basis: { result: "dynamic-os-hr-itt-2025" },
    statement: "DYNAMIC also measured overall survival. The wide interval leaves a difference in either direction possible.",
  },
  "colon-duration-low-risk-capox": {
    basis: { result: "idea-os-hr-low-risk-capox-2020" },
    statement: "The exploratory low-risk CAPOX analysis also reported overall survival. Its interval includes no difference.",
  },
  "bsurv-combined-dfs": {
    basis: { claim: "bsurv-combined-os" },
    statement: "The combined analysis did not establish an overall survival advantage with exemestane.",
  },
  "uro-ambassador-dfs": {
    basis: { claim: "uro-ambassador-os" },
    statement: "The interim overall survival analysis did not show a clear difference between pembrolizumab and observation.",
  },
  "ovrec-oceans-pfs": oceans,
  "ovrec-oceans-orr": oceans,
  "ovrec-ariel4-pfs": {
    basis: { claim: "ovrec-ariel4-os" },
    statement: "In ARIEL4, median overall survival was shorter with rucaparib than with chemotherapy.",
  },
  "iml-shine-pfs": {
    basis: { claim: "iml-shine-survival-limit" },
    statement: "SHINE found similar overall survival in the two groups.",
  },
  "net-radiant4-pfs": {
    basis: { claim: "net-radiant4-os" },
    statement: "The final overall survival analysis did not show a statistically significant difference.",
  },
  "all-a2820-efs": a2820,
  "all-a2820-mrdfree": a2820,
};

// These existing limitations already quote the separate survival analysis.
const reports: Record<string, string> = {
  "oes-adj-dfs": "oes-adj-survival",
  "gyn-gy018-d-pfs": "gyn-gy018-os-d",
  "gyn-gy018-p-pfs": "gyn-gy018-os-p",
};

const singleArmSurvival = "A single-arm study can describe survival but cannot establish an overall survival benefit over another treatment.";
const scope: Record<string, string> = {
  "neopact-anthracycline-free": singleArmSurvival,
  "dlbcl-epcoritamab-single-arm": singleArmSurvival,
  "mm-magnetismm-response": singleArmSurvival,
  "iml-zuma2-orr": singleArmSurvival,
  "csccm-neo-efs-54m": singleArmSurvival,
  "pembrolizumab-efs-rcb2": "The whole trial's overall survival result does not isolate the effect of continuing treatment after surgery in this subgroup.",
  "geparnuevo-neoadjuvant-only-after-pcr": "The trial's overall survival result covers the whole study population. It does not answer the question for people with a complete response alone.",
  "gist-meta-exon9": "The pooled overall survival result does not settle the question for the KIT exon 9 subgroup.",
  "mpn-majic-complete-response": "The overall survival estimates from the separate RESPONSE trials do not answer this question in MAJIC.",
  "mpn-majic-event-free": "The overall survival estimates from the separate RESPONSE trials do not answer this question in MAJIC.",
};

export function surrogateClosureBackfill(name: string, claims: readonly ClaimInput[], existing: readonly Defeater[]): SliceAddition | undefined {
  if (!reviewed[name]) return;
  const byId = new Map(claims.map(c => [c.id, c]));
  const defeaters = reviewed[name].map((id): Defeater => {
    const claim = byId.get(id);
    const measure = measures[id] ?? (claim?.outcome && endpoints[claim.outcome.endpoint]);
    if (!claim || !measure) throw new Error(`Review the survival limitation for ${id} in ${name}`);
    const support = claim.evidence?.filter(l => l.direction === "supports") ?? [];
    const line = support.find(l => !l.applicability?.endpoint) ?? support[0];
    const basis = line?.result ? { result: line.result } : line?.quote ? { quote: line.quote } : undefined;
    if (!basis) throw new Error(`Missing supporting evidence for ${id}`);
    const limit = `${measure} alone does not establish that people live longer.`;
    const common = { id: `${id}-survival-limit`, kind: "undermining", target: { claim: id }, basis } as const;

    if (id === "nsclc-alectinib-dfs-alk") return {
      ...common, status: "open", statement: `Overall survival data were immature in the ALINA report. ${limit}`,
      basis: { quote: {
        label: "ALINA, Results", url: "https://pubmed.ncbi.nlm.nih.gov/38598794/", checkedOn: "2026-12-12",
        text: "Data for overall survival were immature.",
      } },
    };
    let resolution = direct[id];
    if (reports[id]) {
      const report = existing.find(d => d.id === reports[id]);
      if (!report) throw new Error(`Missing survival report for ${id}`);
      resolution = { basis: report.basis, statement: report.statement };
    }
    if (resolution) return { ...common, status: "resolved", statement: `${measure} needs to be read alongside the separate assessment of overall survival.`, resolution };

    const detail = scope[id] ?? (support.some(l => l.inference === "single-arm")
      ? "Without a comparison group, this study cannot show an overall survival benefit over another treatment."
      : "This claim gives no overall survival comparison for this group.");
    return { ...common, status: "open", statement: `${detail} ${limit}` };
  });
  return { claims: [], cohorts: [], bindings: [], defeaters };
}
