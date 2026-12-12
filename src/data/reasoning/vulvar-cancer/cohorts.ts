import type { Cohort } from "@/lib/reasoning/argument";

export const vul = (id: string) => `vul-${id}`;

function cohort(id: string, n: number, description: string, trial?: string, parent?: string): Cohort {
  return { id: vul(id), description, n, ...(trial && { trial }), ...(parent && { containedIn: vul(parent) }) };
}

export const cohorts: Cohort[] = [
  cohort("groinss-v", 403, "GROINSS-V I assessable patients with a sentinel node procedure"),
  cohort("groinss-v-negative-unifocal", 259, "Unifocal disease with a negative sentinel node", undefined, "groinss-v"),
  cohort("groinss-v-long", 377, "GROINSS-V I long-term follow-up, unifocal disease", undefined, "groinss-v"),
  cohort("groinss-v2", 1535, "GROINSS-V II eligible patients"),
  cohort("groinss-v2-positive", 322, "Patients with a metastatic sentinel node", undefined, "groinss-v2"),
  cohort("groinss-v2-micro-rt", 126, "Micrometastasis treated with inguinofemoral radiotherapy", undefined, "groinss-v2-positive"),
  cohort("groinss-v2-macro", 162, "Sentinel node macrometastasis", undefined, "groinss-v2-positive"),
  cohort("gog37", 114, "GOG 37 randomised patients with positive groin nodes"),
  cohort("gog101", 73, "GOG 101 evaluable patients"),
  cohort("gog205", 58, "GOG 205 evaluable patients"),
  cohort("gog279", 52, "GOG 279 evaluable patients"),
  cohort("ago", 447, "AGO-CaRE-1 node-positive patients"),
  cohort("keynote158", 101, "KEYNOTE-158 vulvar squamous cell carcinoma cohort", "keynote-158"),
  cohort("keynote158-tested", 91, "KEYNOTE-158 vulvar patients with a PD-L1 result by score group", "keynote-158", "keynote158"),
  cohort("checkmate-vv", 5, "CheckMate 358 vaginal and vulvar cohort", "checkmate-358"),
  cohort("eortc-paclitaxel", 31, "EORTC paclitaxel study"),
  cohort("cormio", 16, "Cisplatin and vinorelbine phase II series"),
  cohort("han", 6, "Weekly paclitaxel and carboplatin pilot study"),
  cohort("gog-cisplatin", 24, "Gynecologic Oncology Group cisplatin phase II study"),
];
