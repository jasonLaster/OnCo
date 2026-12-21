/**
 * Manufacturing wave (17 Sept 2026, owner request "go super deep on drug, machine manufacturing in oncology"): the supply
 * chains behind cancer medicines and machines. Small-molecule APIs and sterile generics (with the 2023 platinum shortage and
 * the BCG shortage as worked examples), CHO biologics and biosimilars, ADC conjugation, autologous and allogeneic cell
 * therapy, mRNA, reactor and cyclotron isotopes, radiopharmaceutical release, and the factories that build linacs, proton
 * systems and scanners. Regulatory facts follow 21 CFR 210/211/212/600/1271, EudraLex Volume 4 and ICH Q7; shortage facts
 * follow the FDA and ASHP shortage databases linked from each record. Plant locations are named only where the operator has
 * published them. Records that already existed (antibody manufacturing, ADC conjugation, apheresis, cold chain, release
 * testing, closed automated manufacturing, point of care, plasmid and mRNA raw materials, viral vectors, cyclotrons,
 * radiopharmacy networks, the therapeutic isotope chain, sterile fill-finish, shortage response) are linked, not repeated.
 * Every new technology is aliased in src/data/schematics.ts to an existing drawing. Registered in src/data/index.ts as
 * manufacturingTechnologies and manufacturingCompanies. Chinese TL;DRs are exported as tldrZh for the i18n owner to merge.
 */
import { siteContentData } from "@/lib/convex-site";
import type { CompanyInput, TechnologyInput } from "@/lib/schema";

export { manufacturingSchematicAliases } from "./schematic-aliases/manufacturing-wave";

/** One card per supply chain on /manufacturing/: the technologies in order from raw material to product, the makers, and the products at the end. */
export type SupplyChain = { id: string; name: string; sectionId: string; summary: string; technologies: string[]; companies: string[]; products: string[] };

const _data = siteContentData<{
  manufacturingTechnologies: TechnologyInput[];
  manufacturingCompanies: CompanyInput[];
  supplyChains: SupplyChain[];
  tldrZh: Record<string, string>;
}>("catalog/manufacturing-wave");

export const manufacturingTechnologies: TechnologyInput[] = _data.manufacturingTechnologies;
export const manufacturingCompanies: CompanyInput[] = _data.manufacturingCompanies;
export const supplyChains: SupplyChain[] = _data.supplyChains;
/** Chinese TL;DRs for the new records, for the i18n owner to merge into src/data/i18n/zh.ts. */
export const tldrZh: Record<string, string> = _data.tldrZh;
