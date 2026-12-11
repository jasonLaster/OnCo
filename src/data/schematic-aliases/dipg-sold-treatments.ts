/** Schematic aliases for the graded records of treatments sold to families of children with DIPG
 * (src/data/complementary-dipg-2026-11.ts): each borrows the drawing of the nearest record that has one. One hop only.
 * The intra-arterial record borrows the general chemotherapy drawing, not the liver chemoembolisation one, whose
 * labels name the wrong organ. */
export const dipgSoldTreatmentSchematicAliases: Record<string, string> = {
  "dipg-unproven-cannabis-oil": "cannabinoids-pain-appetite",
  "dipg-unproven-private-convection-enhanced-delivery": "convection-enhanced-delivery",
  "dipg-unproven-multimodal-immunotherapy-cologne": "cell-vaccine",
  "dipg-unproven-intra-arterial-chemotherapy-monterrey": "cytotoxic-chemotherapy",
  "dipg-unproven-ketogenic-diet": "ketogenic-diet-glioblastoma",
  "dipg-unproven-onc201-bought-outside-a-trial": "kinase-inhibitors",
  "dipg-unproven-repurposed-drug-cocktails": "drug-repurposing",
};
