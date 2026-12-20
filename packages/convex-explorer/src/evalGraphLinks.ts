import { buildUrl } from "./router";

export type CaseGraphRef = {
  sliceId: string;
  sliceLabel: string;
  decisionId: string;
  decisionLabel: string;
  claimIds: string[];
};

export type ResolvedCaseGraphLinks = CaseGraphRef & {
  decisionHref: string;
  claimsHref: string;
  claims: Array<{ id: string; href: string }>;
};

export type RunGraphSummary = {
  decisions: Array<{
    sliceId: string;
    sliceLabel: string;
    decisionId: string;
    decisionLabel: string;
    decisionHref: string;
    claimsHref: string;
    caseCount: number;
    claims: Array<{ id: string; href: string }>;
  }>;
  totalClaims: number;
};

const CASE_GRAPH_REFS: Record<string, CaseGraphRef> = {
  // Locked holdout charts
  "myeloma-bcma": {
    sliceId: "myeloma-treatment",
    sliceLabel: "Multiple myeloma",
    decisionId: "myeloma-treatment-decision",
    decisionLabel: "Myeloma treatment",
    claimIds: [
      "mm-bcma-choice",
      "mm-cartitude-pfs",
      "mm-cartitude-os",
      "mm-karmma-pfs",
      "mm-karmma-os",
      "mm-magnetismm-response",
    ],
  },
  "gastric-pdl1": {
    sliceId: "gastric-gej-treatment",
    sliceLabel: "Gastric / GEJ",
    decisionId: "gastric-gej-treatment-decision",
    decisionLabel: "Gastric & GEJ treatment",
    claimIds: ["p43-cm-pfs-all-claim", "p43-cm-os-all-claim", "gge-spot-pfs"],
  },
  "pancreatic-sequence": {
    sliceId: "pancreatic-first",
    sliceLabel: "Pancreatic cancer",
    decisionId: "pancreatic-first-decision",
    decisionLabel: "Pancreatic first-line",
    claimIds: ["panc-adjuvant-harm", "panc-adjuvant-dfs", "panc-gemcap-harm"],
  },
  "aml-targeted": {
    sliceId: "aml-mds-treatment",
    sliceLabel: "AML / MDS",
    decisionId: "aml-mds-treatment-decision",
    decisionLabel: "AML / MDS treatment",
    claimIds: ["aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine", "aml-viale-c-os-risk-2021", "aml-agile-os"],
  },
  "mcl-transplant": {
    sliceId: "indolent-mantle-lymphoma",
    sliceLabel: "Mantle cell lymphoma",
    decisionId: "mantle-cell-lymphoma-decision",
    decisionLabel: "Mantle cell lymphoma",
    claimIds: ["iml-triangle-i-a-os", "iml-triangle-ai-i", "iml-echo-pfs"],
  },
  "endometrial-mmr": {
    sliceId: "gynae-endometrial-cervical",
    sliceLabel: "Endometrial cancer",
    decisionId: "gyn-endometrial-decision",
    decisionLabel: "Endometrial treatment",
    claimIds: ["gyn-ruby-os", "gyn-ruby-pfs", "gyn-gy018-os-pending"],
  },
  "biliary-her2-pantumor": {
    sliceId: "biliary-tract-treatment",
    sliceLabel: "Biliary tract",
    decisionId: "biliary-tract-treatment-decision",
    decisionLabel: "Biliary tract treatment",
    claimIds: ["p43-btc-ild-2-claim", "p43-btc-pfs-claim", "btc-herizon-high-os"],
  },

  // Complex dev charts
  "colon-duration": {
    sliceId: "colon-adjuvant",
    sliceLabel: "Colon adjuvant",
    decisionId: "colon-adjuvant-decision",
    decisionLabel: "Colon adjuvant duration",
    claimIds: ["colon-duration-stage3-os", "colon-duration-low-risk-capox", "pool82-claim-p82-scot-low-capox"],
  },
  "lymphoma-referral": {
    sliceId: "dlbcl-treatment",
    sliceLabel: "DLBCL",
    decisionId: "dlbcl-treatment-decision",
    decisionLabel: "DLBCL treatment",
    claimIds: ["dlbcl-car-t-second-line-toxicity", "38557775-pfs-mv-median-mtv-soc-claim", "p42-heme-tr-os-median"],
  },
  "glioma-vision": {
    sliceId: "glioblastoma-mgmt",
    sliceLabel: "Glioma",
    decisionId: "glioblastoma-1l-decision",
    decisionLabel: "Glioma treatment",
    claimIds: ["p28-firefly-rapno-prior-claim", "p28-firefly-rapno-pfs-claim"],
  },
  "ovarian-maintenance": {
    sliceId: "ovarian-maintenance",
    sliceLabel: "Ovarian maintenance",
    decisionId: "ovarian-maintenance-decision",
    decisionLabel: "Ovarian maintenance",
    claimIds: ["ovarian-paola-pfs-hrd", "ovarian-paola-os", "ovarian-solo-os"],
  },
  "prostate-scans": {
    sliceId: "metastatic-prostate",
    sliceLabel: "Metastatic prostate",
    decisionId: "metastatic-prostate-decision",
    decisionLabel: "Metastatic prostate",
    claimIds: ["mprost-peace1-rpfs", "mprost-peace1-os", "mprost-arasens-low-volume"],
  },
  "breast-nodes": {
    sliceId: "her2-residual",
    sliceLabel: "HER2+ residual breast",
    decisionId: "her2-residual-adjuvant-decision",
    decisionLabel: "HER2+ residual adjuvant",
    claimIds: ["her2-tdm1-consistent-by-neoadjuvant-chemotherapy", "her2-tdm1-os-residual", "her2-tdxd-idfs-vs-tdm1"],
  },
  "residual-forecast": {
    sliceId: "tnbc-residual",
    sliceLabel: "TNBC residual",
    decisionId: "tnbc-residual-adjuvant-decision",
    decisionLabel: "TNBC residual adjuvant",
    claimIds: ["report-create-x-dfs-rate-tnbc", "report-create-x-dfs-hr-itt", "olaparib-os-gbrca-residual-without-io"],
  },
  "lung-transfer": {
    sliceId: "metastatic-nsclc",
    sliceLabel: "Metastatic NSCLC",
    decisionId: "metastatic-nsclc-1l-decision",
    decisionLabel: "Metastatic NSCLC 1L",
    claimIds: ["report-keynote-024-os-hr-5y", "report-keynote024-safety-ae", "p30-tg-kn-pfs2-50-claim"],
  },
  "melanoma-sequence": {
    sliceId: "melanoma-io",
    sliceLabel: "Stage III melanoma",
    decisionId: "melanoma-stage-iii-perioperative-decision",
    decisionLabel: "Stage III melanoma perioperative",
    claimIds: ["mel-nadina-efs", "mel-no-rct-nadina-vs-s1801"],
  },
  "rcc-relapse": {
    sliceId: "rcc-treatment",
    sliceLabel: "Renal cell carcinoma",
    decisionId: "rcc-treatment-decision",
    decisionLabel: "Clear-cell RCC",
    claimIds: ["rcc-adj-pembrolizumab-os", "rcc-adj-pembrolizumab-dfs", "rcc-1l-nivolumab-ipilimumab-os-intermediate-poor"],
  },
  "cll-choice": {
    sliceId: "cll-treatment",
    sliceLabel: "CLL",
    decisionId: "cll-treatment-decision",
    decisionLabel: "CLL treatment",
    claimIds: ["cll-cll14-prognosis", "cll-cll14-safety", "p91-et-os-mono"],
  },
  "esophageal-plan": {
    sliceId: "oesophageal-treatment",
    sliceLabel: "Oesophageal cancer",
    decisionId: "oesophageal-treatment-decision",
    decisionLabel: "Oesophageal treatment",
    claimIds: ["oes-eso-os", "oes-eso-pcr", "oes-cross-os"],
  },
  "bladder-adjuvant": {
    sliceId: "urothelial-treatment",
    sliceLabel: "Urothelial cancer",
    decisionId: "urothelial-treatment-decision",
    decisionLabel: "Urothelial treatment",
    claimIds: ["p164-274-dfs-nac-claim", "p164-274-dfs-median-claim", "uro-im010-os-positive"],
  },
  "hcc-bleeding": {
    sliceId: "hcc-treatment",
    sliceLabel: "Hepatocellular carcinoma",
    decisionId: "hcc-treatment-decision",
    decisionLabel: "HCC treatment",
    claimIds: ["hcc-im150-pfs", "hcc-im150-os", "hcc-stride-os"],
  },
  "adjuvant-io-rechallenge": {
    sliceId: "tnbc-residual",
    sliceLabel: "TNBC residual",
    decisionId: "tnbc-residual-adjuvant-decision",
    decisionLabel: "TNBC residual adjuvant",
    claimIds: ["pembrolizumab-no-signal-rcb3", "pembrolizumab-efs-rcb2"],
  },
  "vaccine-checkpoint-translation": {
    sliceId: "melanoma-io",
    sliceLabel: "Melanoma immunotherapy",
    decisionId: "melanoma-io-decision",
    decisionLabel: "Melanoma IO",
    claimIds: ["42223134-rfs-claim", "42223134-os-claim", "report-melanoma-personalised-ae"],
  },
};

const BREAST_LOCAL_REF: CaseGraphRef = {
  sliceId: "breast-surgery",
  sliceLabel: "Breast surgery",
  decisionId: "breast-surgery-decision",
  decisionLabel: "Breast local surgery",
  claimIds: ["bsurg-margin", "p61-dc-van"],
};

const BREAST_RT_REF: CaseGraphRef = {
  sliceId: "breast-radiotherapy",
  sliceLabel: "Breast radiotherapy",
  decisionId: "breast-radiotherapy-decision",
  decisionLabel: "Breast radiotherapy",
  claimIds: ["p01-charm-type-delayed-implant-claim", "p01-charm-type-delayed-autologous-claim", "brt-europa"],
};

const TNBC_ADJUVANT_REF: CaseGraphRef = {
  sliceId: "tnbc-residual",
  sliceLabel: "TNBC residual",
  decisionId: "tnbc-residual-adjuvant-decision",
  decisionLabel: "TNBC residual adjuvant",
  claimIds: ["olaparib-os-gbrca-residual-without-io", "report-create-x-dfs-rate-tnbc", "sacituzumab-adjuvant-effect-untested"],
};

function inferFallbackRef(caseId: string, group?: string): CaseGraphRef | undefined {
  const id = caseId.toLowerCase();
  const g = (group ?? "").toLowerCase();
  if (id.includes("window") || id.includes("radiat") || id.includes("reconstruction") || id === "chart-nipple") {
    return BREAST_RT_REF;
  }
  if (
    id.startsWith("adjuvant-") ||
    id === "chart-correction" ||
    id === "chart-blood" ||
    id === "chart-bridge" ||
    id === "plan-assay" ||
    id === "plan-entry" ||
    id === "plan-slot" ||
    id === "brief-comparators" ||
    id === "brief-intersection" ||
    id === "brief-ranking" ||
    id === "brief-marker" ||
    id === "brief-offer" ||
    id === "brief-surveillance" ||
    g.includes("adjuvant")
  ) {
    return TNBC_ADJUVANT_REF;
  }
  if (
    id.startsWith("local-") ||
    id.startsWith("nipple-") ||
    id.startsWith("path-") ||
    id.startsWith("plan-") ||
    id.startsWith("brief-") ||
    id.startsWith("chart-") ||
    g.includes("local") ||
    g.includes("margin") ||
    g.includes("nipple")
  ) {
    return BREAST_LOCAL_REF;
  }
  return undefined;
}

export function resolveGraphRef(ref: CaseGraphRef): ResolvedCaseGraphLinks {
  return {
    ...ref,
    decisionHref: buildUrl("slices", ref.sliceId, { kind: "decision-model", decision: ref.decisionId }),
    claimsHref: buildUrl("claims", "", { sliceId: ref.sliceId }),
    claims: ref.claimIds.map(id => ({
      id,
      href: buildUrl("claims", "", { sliceId: ref.sliceId, claimId: id }),
    })),
  };
}

export function graphLinksForCase(caseId: string, group?: string): ResolvedCaseGraphLinks | undefined {
  const ref = CASE_GRAPH_REFS[caseId] ?? inferFallbackRef(caseId, group);
  return ref ? resolveGraphRef(ref) : undefined;
}

export function graphLinksForRun(items: Array<{ id: string; group?: string }>): RunGraphSummary {
  const byDecision = new Map<
    string,
    {
      ref: CaseGraphRef;
      caseIds: Set<string>;
      claimIds: Set<string>;
    }
  >();
  for (const item of items) {
    const ref = CASE_GRAPH_REFS[item.id] ?? inferFallbackRef(item.id, item.group);
    if (!ref) continue;
    const key = ref.sliceId + "/" + ref.decisionId;
    const existing = byDecision.get(key) ?? { ref, caseIds: new Set<string>(), claimIds: new Set<string>() };
    existing.caseIds.add(item.id);
    for (const c of ref.claimIds) existing.claimIds.add(c);
    byDecision.set(key, existing);
  }
  const decisions = [...byDecision.values()].map(({ ref, caseIds, claimIds }) => {
    const resolved = resolveGraphRef({ ...ref, claimIds: [...claimIds] });
    return {
      sliceId: resolved.sliceId,
      sliceLabel: resolved.sliceLabel,
      decisionId: resolved.decisionId,
      decisionLabel: resolved.decisionLabel,
      decisionHref: resolved.decisionHref,
      claimsHref: resolved.claimsHref,
      caseCount: caseIds.size,
      claims: resolved.claims,
    };
  });
  const totalClaims = decisions.reduce((sum, d) => sum + d.claims.length, 0);
  return { decisions, totalClaims };
}
