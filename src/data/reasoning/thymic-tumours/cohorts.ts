import type { Cohort } from "@/lib/reasoning/argument";

export const tet = (id: string) => `tet-${id}`;

function cohort(id: string, n: number, description: string, trial?: string, parent?: string): Cohort {
  return { id: tet(id), description, n, ...(trial && { trial }), ...(parent && { containedIn: tet(parent) }) };
}

export const cohorts: Cohort[] = [
  cohort("cap", 30, "Intergroup CAP study, 29 thymomas and one carcinoma assessed"),
  cohort("adoc", 37, "Padova invasive thymoma series"),
  cohort("lemma-safety", 45, "E1C99 toxicity analysis", "e1c99"),
  cohort("lemma-t", 21, "E1C99 thymoma group excluding B3", "e1c99", "lemma-safety"),
  cohort("lemma-c", 23, "E1C99 historical carcinoma group including B3 thymoma", "e1c99", "lemma-safety"),
  cohort("remora", 42, "REMORA activity and safety population"),
  cohort("thomas-treated", 40, "Sunitinib recipients in the first report", "sunitinib-thymic"),
  cohort("thomas-t", 16, "Thymomas assessed for response", "sunitinib-thymic", "thomas-treated"),
  cohort("thomas-c", 23, "Carcinomas assessed for response", "sunitinib-thymic", "thomas-treated"),
  cohort("giaccone", 40, "Eligible patients with carcinoma receiving pembrolizumab alone"),
  cohort("cho", 33, "Cho pembrolizumab trial"),
  cohort("cho-t", 7, "Thymoma group", undefined, "cho"),
  cohort("cho-c", 26, "Thymic carcinoma group", undefined, "cho"),
  cohort("zucali", 51, "Everolimus enrolment as reported in the paper", "everolimus-thymic"),
  cohort("zucali-t", 32, "Thymoma enrolment", "everolimus-thymic", "zucali"),
  cohort("zucali-c", 19, "Thymic carcinoma enrolment", "everolimus-thymic", "zucali"),
  cohort("octreotide", 38, "Assessable patients with a positive octreotide scan", "e1c97"),
  cohort("itmig", 1263, "ITMIG registry, completely resected stage II or III thymoma"),
];
