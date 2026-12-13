import type { Cohort } from "@/lib/reasoning/argument";

export const gtn = (id: string) => "gtn-" + id;

function cohort(id: string, description: string, n?: number, trial?: string, parent?: string): Cohort {
  return { id: gtn(id), description, n, trial, ...(parent && { containedIn: gtn(parent) }) };
}

export const cohorts: Cohort[] = [
  cohort("lawrie", "Cochrane review, participants contributing to first-line failure", 577),
  cohort("osborne", "GOG-0174 eligible population", 216, "gog-0174", "lawrie"),
  cohort("yarandi", "Yarandi weekly versus pulsed schedules", 131, undefined, "lawrie"),
  cohort("schink", "GOG-0275 enrolled population", 57, "gog-0275"),
  cohort("jiang", "Chinese randomised study limited to scores of zero to four", 228, "pumch-gtn"),
  cohort("braga", "Single-agent analysis in patients with a score of five or six", 351),
  cohort("branco", "Charing Cross, primary resistance to methotrexate", 30),
  cohort("bower", "High-risk EMA-CO series including previously treated patients", 272),
  { ...cohort("alifrangis", "High-risk cohorts before and after introduction of selective EP induction"), overlapsWith: [gtn("bower")] },
  cohort("mao", "Relapse or resistance after EMA-CO", 18),
  cohort("you", "TROPHIMMUN cohort A", 15, "trophimmun"),
  cohort("ghorani", "International pembrolizumab series", 76),
  cohort("measurable", "Measurable disease at pembrolizumab initiation", 60, undefined, "ghorani"),
  cohort("froeling", "Extended UK series of PSTT and ETT", 125),
  cohort("schmid", "Earlier UK series of PSTT", 62, undefined, "froeling"),
  cohort("schmid-stage-i", "Stage I subset of the earlier PSTT series", undefined, undefined, "schmid"),
];
