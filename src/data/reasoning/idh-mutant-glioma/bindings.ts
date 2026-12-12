import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { SituationOrUnion } from "@/lib/reasoning/situation";
import { idhgId } from "./cohorts";
import * as s from "./situations";

export const surveillance: InterventionItem = { kind: "observation", id: "active-surveillance" };
export const radiotherapy: InterventionItem = { kind: "radiotherapy", id: "brain-radiotherapy" };
export const vorasidenib: InterventionItem[] = ["vorasidenib"];
export const rt: InterventionItem[] = [radiotherapy];
export const tmz: InterventionItem[] = ["temozolomide"];
export const rtTmz: InterventionItem[] = [radiotherapy, "temozolomide"];
export const rtPcv: InterventionItem[] = [radiotherapy, "procarbazine", "lomustine", "vincristine"];

type Arm = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
const active = (intervention: InterventionItem[], comparator: InterventionItem[], regimen?: string): Arm =>
  ({ intervention, comparator, comparatorKind: "active", ...(regimen && { regimen }) });

export const arms = {
  // The INDIGO control arm was a placebo with scans, which is what active surveillance is in this slice.
  indigo: { intervention: vorasidenib, comparator: [surveillance], comparatorKind: "placebo" } as Arm,
  r9802: active(rtPcv, rt),
  e22033: active(tmz, rt),
  e22033Rt: active(rt, tmz),
  catnonAdjuvant: active(rtTmz, rt, "adjuvant-temozolomide-vs-none"),
  catnonConcurrent: active(rtTmz, rt, "concurrent-temozolomide-vs-none"),
  pcvAnaplastic: active(rtPcv, rt),
  codel: active(tmz, rt, "temozolomide-alone-vs-radiotherapy-with-or-without-temozolomide"),
};

const both = <T,>(f: (cancer: s.Subtype) => T): T[] => s.SUBTYPES.map(t => f(t.cancer));

function bind(arm: keyof typeof arms, population: SituationOrUnion, endpoint: Endpoint, ...ids: string[]) {
  return ids.map(id => ({ result: idhgId(id), population, endpoint, ...arms[arm] }));
}

export const bindings = [
  ...bind("indigo", both(s.canWait), "progression-free-survival",
    "indigo-pfs-median", "indigo-pfs-hr", "indigo-update-pfs-hr"),
  // Time to the next anticancer treatment has no endpoint of its own; "treatment-received" is the nearest.
  ...bind("indigo", both(s.canWait), "treatment-received", "indigo-ttni-hr", "indigo-update-ttni-hr"),
  ...bind("indigo", both(s.canWait), "adverse-event", "indigo-ae-grade3", "indigo-alt-grade3"),
  ...bind("r9802", both(s.highRisk), "overall-survival", "r9802-os-median", "r9802-os-hr"),
  ...bind("r9802", s.highRisk("idh-mutant-astrocytoma"), "overall-survival", "r9802-os-noncodel"),
  ...bind("r9802", s.highRisk("oligodendroglioma"), "overall-survival", "r9802-os-codel"),
  ...bind("e22033", both(s.grade2Now), "progression-free-survival", "e22033-pfs-hr"),
  // The publication prints this ratio with temozolomide against radiotherapy; the claim reads it from radiotherapy's side.
  ...bind("e22033Rt", s.grade2Now("idh-mutant-astrocytoma"), "progression-free-survival", "e22033-pfs-noncodel-hr"),
  ...bind("catnonAdjuvant", s.grade3("idh-mutant-astrocytoma"), "overall-survival",
    "catnon-interim-adj-hr", "catnon-interim-adj-5y", "catnon-adj-os-median", "catnon-adj-os-hr"),
  ...bind("catnonAdjuvant", s.grade3("idh-mutant-astrocytoma"), "adverse-event", "catnon-adj-haem-tox"),
  ...bind("catnonConcurrent", s.grade3("idh-mutant-astrocytoma"), "overall-survival", "catnon-concurrent-os-hr"),
  ...bind("pcvAnaplastic", s.grade3("oligodendroglioma"), "overall-survival",
    "r9402-codel-os-2013", "e26951-codel-os-2013", "r9402-codel-os-final", "r9402-codel-os-median", "e26951-codel-os-final", "e26951-codel-os-median"),
  ...bind("codel", s.grade3("oligodendroglioma"), "progression-free-survival", "codel-tmz-pfs-hr"),
] satisfies ResultBindingInput[];
