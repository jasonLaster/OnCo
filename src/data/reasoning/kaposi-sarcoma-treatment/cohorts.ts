import type { Cohort } from "@/lib/reasoning/argument";

export const ksId = (id: string) => `ks-${id}`;

function cohort(id: string, n: number, description: string, trial?: string, parent?: string): Cohort {
  return { id: ksId(id), description, n, ...(trial && { trial }), ...(parent && { containedIn: ksId(parent) }) };
}

export const cohorts: Cohort[] = [
  cohort("northfelt-itt", 258, "Randomised patients, liposomal doxorubicin against ABV", "northfelt-pld-abv-kaposi"),
  cohort("stewart-itt", 241, "Randomised patients, liposomal doxorubicin against bleomycin and vincristine", "stewart-pld-bv-kaposi"),
  cohort("gill-itt", 232, "Randomised patients, liposomal daunorubicin against ABV", "gill-daunoxome-abv-kaposi"),
  cohort("cianfrocca-itt", 73, "Analysable patients, paclitaxel against liposomal doxorubicin", "e1d96-paclitaxel-pld-kaposi"),
  cohort("a5263-etoposide", 118, "Paclitaxel and oral etoposide arms of A5263", "actg-a5263"),
  cohort("a5263-bv", 270, "Paclitaxel and bleomycin with vincristine arms of A5263", "actg-a5263"),
  cohort("a5264-itt", 190, "A5264 randomised patients", "actg-a5264"),
  cohort("kaart-itt", 112, "KAART randomised patients", "kaart"),
  cohort("martin-itt", 28, "Randomised patients, liposomal doxorubicin added to antiretroviral therapy", "martin-carbonero-pld-kaposi"),
  cohort("pom-full", 28, "Full pomalidomide phase 1/2 cohort", "nci-pomalidomide-kaposi"),
  cohort("pom-full-hiv", 18, "Pomalidomide participants with HIV", "nci-pomalidomide-kaposi", "pom-full"),
  cohort("pom-full-hivneg", 10, "Pomalidomide participants without HIV", "nci-pomalidomide-kaposi", "pom-full"),
  cohort("delyon-itt", 17, "Pembrolizumab classic and endemic phase 2 patients", "kapkey"),
  cohort("zer-itt", 18, "Nivolumab and ipilimumab classic phase 2 patients", "zer-nivolumab-ipilimumab-kaposi"),
  cohort("stallone", 15, "Kidney transplant recipients switched to sirolimus", "stallone-sirolimus-kaposi"),
];
