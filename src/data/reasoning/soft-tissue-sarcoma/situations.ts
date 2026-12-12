import type { Situation } from "@/lib/reasoning/situation";

export const sts: Situation = { cancer: "sarcoma" };
type Histology = NonNullable<Situation["stsHistology"]>[number];
const lipo: Histology[] = ["liposarcoma", "high-grade-myxoid-liposarcoma"];
const nonAdipocytic: Histology[] = ["leiomyosarcoma", "synovial-sarcoma", "undifferentiated-pleomorphic-sarcoma", "malignant-peripheral-nerve-sheath-tumour"];
const all = [...nonAdipocytic, ...lipo];

// High risk here means deep, high grade and at least 5 cm. The later-line
// liposarcoma trials included dedifferentiated, myxoid/round cell or pleomorphic disease.
export const local: Situation = { ...sts, stsSetting: ["high-risk-limb-trunk"], stsHistology: [...nonAdipocytic, "high-grade-myxoid-liposarcoma"] };
export const retro: Situation = { ...sts, stsSetting: ["resectable-retroperitoneal"], stsHistology: all };
export const retroLipo: Situation = { ...retro, stsHistology: lipo };
export const first: Situation = { ...sts, stsSetting: ["advanced-first-line"], stsHistology: all };
export const lms: Situation = { ...first, stsHistology: ["leiomyosarcoma"] };
const later: Situation = { ...sts, stsSetting: ["advanced-after-chemotherapy", "advanced-after-anthracycline-and-another"] };
export const palette: Situation = { ...later, stsHistology: nonAdipocytic, stsAngiogenesisInhibitor: ["naive"] };
export const previouslyTreated: Situation = { ...sts, stsSetting: ["advanced-after-anthracycline-and-another"], stsHistology: ["leiomyosarcoma", ...lipo] };
export const laterLipo: Situation = { ...previouslyTreated, stsHistology: lipo };
export const laterLms: Situation = { ...previouslyTreated, stsHistology: ["leiomyosarcoma"] };
export const spear: Situation = { ...later, stsHistology: ["synovial-sarcoma", "high-grade-myxoid-liposarcoma"],
  stsHla: ["eligible-a02"], stsMageA4: ["positive"], stsPriorBackbone: ["anthracycline-or-ifosfamide"] };
export const synovial: Situation = { ...spear, stsHistology: ["synovial-sarcoma"] };

// The corpus parent also holds bone tumours. Match only a concordant histology or
// an explicit soft-tissue site, even when the patient supplies conflicting fields.
export function branches(s: Situation): Situation[] {
  const byHistology = s.stsHistology!.map(h => ({
    ...s, cancer: h === "high-grade-myxoid-liposarcoma" ? "liposarcoma" : h, stsHistology: [h],
  }));
  const sites = s.stsSetting?.includes("high-risk-limb-trunk") ? ["extremity-soft-tissue-sarcoma"]
    : s.stsSetting?.includes("resectable-retroperitoneal") ? ["retroperitoneal-sarcoma"]
    : ["extremity-soft-tissue-sarcoma", "retroperitoneal-sarcoma"];
  return [...byHistology, ...sites.map(cancer => ({ ...s, cancer }))];
}
