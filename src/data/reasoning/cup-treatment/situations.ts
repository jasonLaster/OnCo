import type { Situation } from "@/lib/reasoning/situation";

export const cancer = "cancer-of-unknown-primary";
export const all: Situation = { cancer };
const pattern = (...cupPattern: NonNullable<Situation["cupPattern"]>): Situation => ({ cancer, cupPattern });
export const workup = pattern("workup");
export const breast = pattern("axillary");
export const ovary = pattern("peritoneal");
export const neck = pattern("neck");
export const colon = pattern("colon");
export const local = pattern("local");
export const midline = pattern("midline");
export const nec = pattern("nec");
export const net = pattern("net");
export const unfavourable = pattern("non-squamous", "other-unfavourable");
export const first: Situation = { ...unfavourable, cupCourse: ["first"] };
export const support: Situation = { ...unfavourable, cupCourse: ["unfit"] };
export const controlled: Situation = { ...pattern("non-squamous"), cupCourse: ["controlled"] };
export const protocol: Situation = { ...controlled, cupMarker: ["protocol"] };
export const progressed: Situation = { ...unfavourable, cupChemotherapy: ["yes"], cupCourse: ["progression", "progression-no-alternative"] };

// The US labels differ on whether prior treatment and no satisfactory alternative must both hold.
const match = (marker: NonNullable<Situation["cupMarker"]>[number], ...cupCourse: NonNullable<Situation["cupCourse"]>): Situation =>
  ({ ...unfavourable, cupMarker: [marker], cupCourse });
const either = ["progression", "progression-no-alternative", "prior-no-alternative", "no-alternative"] as const;
export const ntrk = match("ntrk", ...either);
export const ret = match("ret", ...either);
export const msi = match("msi", "progression-no-alternative");
export const tmb = match("tmb-high", "progression-no-alternative");
export const braf = match("braf", "progression-no-alternative");
export const her2 = match("her2", "progression-no-alternative", "prior-no-alternative");
