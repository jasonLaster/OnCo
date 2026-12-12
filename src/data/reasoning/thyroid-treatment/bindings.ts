import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import {
  estimabl2, hilo, ion, mtc, mtcProgressive, refractory, refractoryAfterTki, refractoryTkiNaive, retMutantAfterTki,
  retMutantTkiNaive,
} from "./situations";

export const noRadioiodine = { kind: "observation", id: "no-postoperative-radioiodine" } as const;
export const lowActivity = { kind: "drug", id: "radioactive-iodine", qualifier: "low-activity" } as const;
export const highActivity = { kind: "drug", id: "radioactive-iodine", qualifier: "high-activity" } as const;
const withdrawal = { kind: "strategy", id: "thyroid-hormone-withdrawal" } as const;
export const physicianChoiceMki = { kind: "strategy", id: "physician-choice-cabozantinib-or-vandetanib" } as const;

type Arms = { intervention: InterventionItem[]; comparator: InterventionItem[] };
export const arms = {
  noAblation: { intervention: [noRadioiodine], comparator: [lowActivity] },
  hiloActivity: { intervention: [lowActivity], comparator: [highActivity] },
  hiloPreparation: { intervention: ["thyrotropin-alfa"], comparator: [withdrawal] },
  select: { intervention: ["lenvatinib"], comparator: [] },
  decision: { intervention: ["sorafenib"], comparator: [] },
  cosmic: { intervention: ["cabozantinib"], comparator: [] },
  libretto531: { intervention: ["selpercatinib"], comparator: [physicianChoiceMki] },
  libretto001: { intervention: ["selpercatinib"], comparator: [] },
  exam: { intervention: ["cabozantinib"], comparator: [] },
  zeta: { intervention: ["vandetanib"], comparator: [] },
} satisfies Record<string, Arms>;

export const os = "overall-survival";
export const pfs = "progression-free-survival";
export const efs = "event-free-survival";
export const rfs = "recurrence-free-survival";
export const recurrence = "time-to-recurrence";
export const ablation = "local-treatment-success";
export const ae = "adverse-event";
export const stop = "treatment-discontinuation";
export const orr = "objective-response";
export const qol = "quality-of-life";
export const received = "treatment-received";

const comparatorKinds: Partial<Record<keyof typeof arms, ResultBindingInput["comparatorKind"]>> = {
  noAblation: "active", select: "placebo", decision: "placebo", cosmic: "placebo", libretto001: "none", exam: "placebo", zeta: "placebo",
};

function bind(arm: keyof typeof arms, population: Situation, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  const comparatorKind = comparatorKinds[arm] ?? "active";
  return ids.map(id => ({ result: "thy-" + id, population, endpoint, comparatorKind, ...arms[arm] }));
}

export const bindings: ResultBindingInput[] = [
  ...bind("noAblation", estimabl2, efs, "estimabl2-3y", "estimabl2-5y"),
  ...bind("noAblation", ion, rfs, "ion-rfs-5y"),
  ...bind("noAblation", ion, ae, "ion-fatigue"),
  ...bind("noAblation", ion, recurrence, "ion-recurrence-t3", "ion-recurrence-n1a"),
  ...bind("hiloActivity", hilo, ablation, "hilo-ablation-activity"),
  ...bind("hiloActivity", hilo, ae, "hilo-adverse-events"),
  ...bind("hiloActivity", hilo, recurrence, "hilo-recurrence-hr", "hilo-recurrence-5y"),
  ...bind("hiloPreparation", hilo, ablation, "hilo-ablation-preparation"),
  ...bind("hiloPreparation", hilo, recurrence, "hilo-rhtsh-recurrence-hr"),
  ...bind("select", refractory, pfs, "select-pfs-hr", "select-pfs-median", "select-older-pfs"),
  ...bind("select", refractory, orr, "select-orr"),
  ...bind("select", refractory, os, "select-os-hr", "select-older-os"),
  ...bind("select", refractory, received, "select-crossover"),
  ...bind("select", refractory, stop, "select-discontinuation"),
  ...bind("select", refractory, ae, "select-drug-deaths", "select-hypertension", "select-proteinuria", "select-age-grade3"),
  ...bind("decision", refractoryTkiNaive, pfs, "decision-pfs-hr", "decision-pfs-median"),
  ...bind("decision", refractoryTkiNaive, os, "decision-os-hr"),
  ...bind("decision", refractoryTkiNaive, received, "decision-crossover"),
  ...bind("decision", refractoryTkiNaive, orr, "decision-orr"),
  ...bind("decision", refractoryTkiNaive, ae, "decision-hfsr", "decision-hfsr-grade3", "decision-dose-reduction"),
  ...bind("cosmic", refractoryAfterTki, pfs, "cosmic-pfs-interim-hr", "cosmic-pfs-interim-median", "cosmic-pfs-hr", "cosmic-pfs-median"),
  ...bind("cosmic", refractoryAfterTki, orr, "cosmic-orr"),
  ...bind("cosmic", refractoryAfterTki, os, "cosmic-os-hr"),
  ...bind("cosmic", refractoryAfterTki, ae, "cosmic-grade34-interim", "cosmic-grade34", "cosmic-serious"),
  ...bind("libretto531", retMutantTkiNaive, pfs, "l531-pfs-hr", "l531-pfs-median", "l531-pfs-12m"),
  ...bind("libretto531", retMutantTkiNaive, efs, "l531-tffs-hr"),
  ...bind("libretto531", retMutantTkiNaive, orr, "l531-orr"),
  ...bind("libretto531", retMutantTkiNaive, os, "l531-os-hr"),
  ...bind("libretto531", retMutantTkiNaive, ae, "l531-dose-reduction"),
  ...bind("libretto531", retMutantTkiNaive, stop, "l531-discontinuation"),
  ...bind("libretto531", retMutantTkiNaive, qol, "l531-tolerability"),
  ...bind("libretto001", retMutantTkiNaive, orr, "l001-orr-naive"),
  ...bind("libretto001", retMutantAfterTki, orr, "l001-orr-pretreated"),
  ...bind("libretto001", retMutantAfterTki, pfs, "l001-pfs-pretreated"),
  ...bind("libretto001", { ...mtc, mtcRetStatus: ["ret-mutant"] }, ae, "l001-hypertension", "l001-qt"),
  ...bind("exam", mtcProgressive, pfs, "exam-pfs-hr", "exam-pfs-median"),
  ...bind("exam", mtcProgressive, orr, "exam-orr"),
  ...bind("exam", mtcProgressive, os, "exam-os-hr", "exam-os-median", "exam-os-m918t-positive", "exam-os-m918t-negative"),
  ...bind("exam", mtcProgressive, ae, "exam-grade34"),
  ...bind("exam", mtcProgressive, stop, "exam-discontinuation"),
  ...bind("zeta", mtc, pfs, "zeta-pfs-hr"),
  ...bind("zeta", mtc, os, "zeta-os-hr"),
  ...bind("zeta", mtc, ae, "zeta-diarrhea", "zeta-qtc"),
  ...bind("zeta", mtc, stop, "zeta-discontinuation"),
];
