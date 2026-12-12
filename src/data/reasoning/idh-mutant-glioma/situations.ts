import type { Situation } from "@/lib/reasoning/situation";

/**
 * IDH-mutant glioma evidence is held on `idh-mutant-astrocytoma` (1p/19q intact) and `oligodendroglioma` (1p/19q
 * codeleted), never on `glioblastoma`, although the corpus files both under it. Each result that separated the two
 * tumour types stays with its own type.
 */
export const SUBTYPES = [
  { key: "astrocytoma", cancer: "idh-mutant-astrocytoma", name: "IDH-mutant astrocytoma" },
  { key: "oligodendroglioma", cancer: "oligodendroglioma", name: "oligodendroglioma" },
] as const;
export type Subtype = (typeof SUBTYPES)[number]["cancer"];

const surgeryOnly = { idhgPriorTherapy: ["surgery-only"] } satisfies Partial<Situation>;

/** INDIGO: grade 2 tumour remaining or back after surgery, no radiotherapy or chemotherapy, and none needed yet. */
export const canWait = (cancer: Subtype): Situation =>
  ({ cancer, idhgGrade: ["2"], ...surgeryOnly, idhgTumourRemaining: ["residual-or-recurrent"], idhgTreatmentNeed: ["can-wait"] });
/** Grade 2 needing treatment now, high risk as RTOG 9802 drew it. */
export const highRisk = (cancer: Subtype): Situation =>
  ({ cancer, idhgGrade: ["2"], ...surgeryOnly, idhgTreatmentNeed: ["needed-now"], idhgRisk: ["high-risk"] });
/** EORTC 22033-26033 had its own list of high-risk features, so this does not restrict the RTOG 9802 risk group. */
export const grade2Now = (cancer: Subtype): Situation =>
  ({ cancer, idhgGrade: ["2"], ...surgeryOnly, idhgTreatmentNeed: ["needed-now"] });
export const grade3 = (cancer: Subtype): Situation => ({ cancer, idhgGrade: ["3"], ...surgeryOnly });
