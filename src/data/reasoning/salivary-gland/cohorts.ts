import type { Cohort } from "@/lib/reasoning/argument";

export const sg = (id: string) => "sgc-" + id;

function cohort(id: string, description: string, n?: number, trial?: string, parent?: string): Cohort {
  return { id: sg(id), description, n, trial, ...(parent && { containedIn: sg(parent) }) };
}

export const cohorts: Cohort[] = [
  cohort("dutch", "Dutch cooperative group salivary gland cohort", 538),
  cohort("advanced", "Operated T3–4 tumours in the Dutch series", undefined, undefined, "dutch"),
  cohort("fushimi", "Androgen receptor positive, predominantly duct carcinoma", 36),
  cohort("alliance", "Alliance A091404 including previously treated patients", 46, "alliance-a091404"),
  cohort("duct", "HER2-positive duct carcinoma in the Japanese single-centre trial", 57),
  cohort("li", "Li basket trial, salivary subset with HER2 amplification", 10, "sgc-tdm1-basket"),
  cohort("pooled", "HER2-expressing salivary tumours across two early deruxtecan studies", 17),
  cohort("le", "Salivary cancers with ETV6-NTRK3 in two larotrectinib trials", 24),
  cohort("demetri", "Adults evaluable for entrectinib efficacy across tumour types", 121),
  cohort("masc", "Salivary secretory carcinoma in the integrated analysis", 24, undefined, "demetri"),
  cohort("len", "Progressive adenoid cystic carcinoma, enrolled", 33, "sgc-lenvatinib"),
  cohort("len-evaluable", "Evaluable for the lenvatinib primary endpoint", 32, undefined, "len"),
  cohort("ho", "Incurable progressive or symptomatic adenoid cystic carcinoma", 33, "sgc-axitinib"),
  cohort("kang", "Recent progression, randomised to axitinib or observation", 60, "sgc-axitinib-observation"),
];
