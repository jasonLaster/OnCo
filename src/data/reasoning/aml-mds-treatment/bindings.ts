import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { SituationOrUnion } from "@/lib/reasoning/situation";
import {
  fitFlt3, fitFlt3Itd, fitFlt3WildType, fitHighRisk, relapsedFlt3, relapsedKmt2a, relapsedNpm1, remissionNoTransplant, unfit, unfitIdh1,
} from "./situations";

const seven3 = "cytarabine-7-3";
const venAza = ["venetoclax", "azacitidine"];
const inductionChemotherapy: InterventionItem = { kind: "strategy", id: "induction-chemotherapy" };
const salvageChemotherapy: InterventionItem = { kind: "strategy", id: "salvage-chemotherapy" };

type Arm = { intervention: InterventionItem[]; comparator: InterventionItem[]; comparatorKind?: "placebo" | "active"; regimen?: string };
export const arms = {
  vialeA: { intervention: venAza, comparator: ["azacitidine"] },
  agile: { intervention: ["ivosidenib", "azacitidine"], comparator: ["azacitidine"] },
  vialeC: { intervention: ["venetoclax", "cytarabine"], comparator: ["cytarabine"] },
  ratify: { intervention: ["midostaurin", seven3], comparator: [seven3] },
  quantum: { intervention: ["quizartinib", seven3], comparator: [seven3] },
  cpx: { intervention: ["cpx-351"], comparator: [seven3] },
  // QUAZAR's comparator was placebo, and oral azacitidine is not bioequivalent to the injectable drug.
  quazar: { intervention: ["azacitidine"], comparator: [] as string[], comparatorKind: "placebo" as const, regimen: "oral-azacitidine-maintenance" },
  admiral: { intervention: ["gilteritinib"], comparator: [salvageChemotherapy] },
  paradigm: { intervention: venAza, comparator: [inductionChemotherapy] },
  revumenib: { intervention: ["revumenib"], comparator: [] as string[] },
} satisfies Record<string, Arm>;

function comparison(arm: keyof typeof arms) {
  return (population: SituationOrUnion, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] =>
    ids.map(id => ({ result: "aml-" + id, population, endpoint, comparatorKind: "active" as const, ...arms[arm] }));
}
const vialeA = comparison("vialeA");
const agile = comparison("agile");
const vialeC = comparison("vialeC");
const ratify = comparison("ratify");
const quantum = comparison("quantum");
const cpx = comparison("cpx");
const admiral = comparison("admiral");
const paradigm = comparison("paradigm");
const quazar = (population: SituationOrUnion, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] =>
  ids.map(id => ({ result: "aml-" + id, population, endpoint, ...arms.quazar }));
const single = (population: SituationOrUnion, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] =>
  ids.map(id => ({ result: "aml-" + id, population, endpoint, ...arms.revumenib }));
const os = "overall-survival";
const efs = "event-free-survival";
const rfs = "recurrence-free-survival";
const cr = "complete-response";
const orr = "objective-response";
const ae = "adverse-event";

export const bindings: ResultBindingInput[] = [
  { result: "mds-aza-001-os", population: { cancer: "mds-higher-risk" }, endpoint: os, comparatorKind: "active",
    intervention: ["azacitidine"], comparator: [{ kind: "strategy", id: "preselected-conventional-care" }] },
  ...vialeA(unfit, os, "viale-a-os-hr-2020", "viale-a-os-median-2020", "viale-a-os-hr-2024", "viale-a-os-median-2024", "viale-a-os-24m-2024"),
  ...vialeA(unfit, cr, "viale-a-cr-2020", "viale-a-crc-2020"),
  ...vialeA(unfit, ae, "viale-a-febrile-neutropenia-2020"),

  ...agile(unfitIdh1, efs, "agile-efs-hr-2022", "agile-efs-12m-2022"),
  ...agile(unfitIdh1, os, "agile-os-hr-2022", "agile-os-median-2022", "agile-os-hr-2025", "agile-os-median-2025"),
  ...agile(unfitIdh1, ae, "agile-neutropenia-2022", "agile-febrile-neutropenia-2022", "agile-differentiation-syndrome-2022"),

  ...vialeC(unfit, os, "viale-c-os-hr-2020", "viale-c-os-median-2020", "viale-c-os-hr-2020-unplanned", "viale-c-os-hr-2021", "viale-c-os-median-2021"),
  ...vialeC(unfit, efs, "viale-c-efs-hr-2021"),
  ...vialeC(unfit, cr, "viale-c-crc-2020", "viale-c-crc-2021"),
  ...vialeC(unfit, ae, "viale-c-neutropenia-2020"),

  ...ratify(fitFlt3, os, "ratify-os-hr-2017", "ratify-flt3-subtypes-2017"),
  ...ratify(fitFlt3, efs, "ratify-efs-hr-2017"),
  ...ratify(fitFlt3, ae, "ratify-severe-ae-2017"),

  ...quantum(fitFlt3Itd, os, "quantum-first-os-hr-2023", "quantum-first-os-median-2023"),
  ...quantum(fitFlt3Itd, ae, "quantum-first-grade3-ae-2023"),

  ...cpx(fitHighRisk, os, "cpx-351-os-hr-2018", "cpx-351-os-median-2018", "cpx-351-os-hr-2021", "cpx-351-os-median-2021", "cpx-351-os-5y-2021"),
  ...cpx(fitHighRisk, cr, "cpx-351-remission-2018"),
  ...cpx(fitHighRisk, ae, "cpx-351-early-mortality-30d-2018", "cpx-351-early-mortality-60d-2018"),

  ...quazar(remissionNoTransplant, os, "quazar-os-median-2020"),
  ...quazar(remissionNoTransplant, rfs, "quazar-rfs-median-2020"),
  ...quazar(remissionNoTransplant, ae, "quazar-neutropenia-2020"),

  ...admiral(relapsedFlt3, os, "admiral-os-hr-2019", "admiral-os-median-2019"),
  ...admiral(relapsedFlt3, efs, "admiral-efs-hr-2019"),
  ...admiral(relapsedFlt3, cr, "admiral-crh-2019"),
  ...admiral(relapsedFlt3, ae, "admiral-grade3-ae-adjusted-2019", "admiral-febrile-neutropenia-2019"),

  ...single(relapsedKmt2a, cr, "augment-kmt2ar-crh-2025"),
  ...single(relapsedKmt2a, orr, "augment-kmt2ar-orr-2025"),
  ...single(relapsedKmt2a, "mrd-negativity", "augment-kmt2ar-mrd-2025"),
  ...single(relapsedKmt2a, ae, "augment-kmt2ar-differentiation-syndrome-2025"),
  ...single(relapsedKmt2a, "cardiac-event", "augment-kmt2ar-qtc-2025"),
  ...single(relapsedNpm1, cr, "augment-npm1-crh-2025", "augment-npm1-duration-2025"),
  ...single(relapsedNpm1, orr, "augment-npm1-orr-2025"),
  ...single(relapsedNpm1, "treatment-discontinuation", "augment-npm1-discontinuation-2025"),

  ...paradigm(fitFlt3WildType, efs, "paradigm-efs-hr-2026", "paradigm-efs-median-2026"),
  ...paradigm(fitFlt3WildType, ae, "paradigm-infection-2026", "paradigm-hemorrhage-2026"),
];
