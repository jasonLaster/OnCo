import { siteContentData } from "@/lib/convex-site";

/**
 * Medical radionuclides used in oncology imaging and therapy, with supply status.
 * `suppliers` mixes entity ids (rendered as links) and free text. Supply statements are
 * editorial summaries with sources; they change quickly.
 */
export type Isotope = {
  id: string; symbol: string; name: string;
  halfLife: string;
  emission: string;
  use: "therapy" | "imaging" | "both";
  production: string;
  supplierIds: string[];
  supplierText: string;
  supply: "adequate" | "tight" | "constrained" | "emerging";
  supplyNote: string;
  sources: Array<{ label: string; url: string }>;
  refs: string[];
};

const _data = siteContentData<{
  isotopes: Isotope[];
}>("catalog/isotopes");

export const isotopes: Isotope[] = _data.isotopes;
