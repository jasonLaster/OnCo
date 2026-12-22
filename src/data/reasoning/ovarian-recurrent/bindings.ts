import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import {
  afterBev, brcaRelapse, frHigh, frHighAfterBev, germlineBrca, her2Expressing, her2High, noGermlineBrca, parpNaive,
  parpNaiveBrca, parpNaiveHrd, rechallengeBrca, rechallengeNonBrca, resistant, sensitive,
} from "./situations";

const chemo = { kind: "strategy", id: "investigator-choice-single-agent-chemotherapy" } as const;
const platinumChemo = { kind: "strategy", id: "platinum-based-combination-chemotherapy" } as const;
/** ARIEL4's control was chosen by platinum status: weekly paclitaxel for platinum-resistant and partially platinum-sensitive
 * disease, platinum-based chemotherapy (a single agent or a doublet) for fully sensitive disease (PMID 39914419). It is neither
 * platinum-based nor a combination in general, so it does not share the id of GOG-0213 and DESKTOP III's platinum combination. */
const platinumStatusChemo = { kind: "strategy", id: "weekly-paclitaxel-or-platinum-chemotherapy-by-platinum-status" } as const;
const surgery = { kind: "procedure", id: "secondary-cytoreductive-surgery" } as const;

type Arms = { intervention: InterventionItem[]; comparator: InterventionItem[] };
export const arms = {
  mirasol: { intervention: ["mirvetuximab-soravtansine"], comparator: [chemo] },
  soraya: { intervention: ["mirvetuximab-soravtansine"], comparator: [] },
  aurelia: { intervention: ["bevacizumab", chemo], comparator: [chemo] },
  rosella: { intervention: ["relacorilant", "nab-paclitaxel"], comparator: ["nab-paclitaxel"] },
  oceans: { intervention: ["bevacizumab", "gemcitabine", "carboplatin"], comparator: ["gemcitabine", "carboplatin"] },
  gog213Bev: { intervention: ["bevacizumab", platinumChemo], comparator: [platinumChemo] },
  surgery: { intervention: [surgery, platinumChemo], comparator: [platinumChemo] },
  olaparib: { intervention: ["olaparib"], comparator: [] },
  rucaparibMaintenance: { intervention: ["rucaparib"], comparator: [] },
  niraparib: { intervention: ["niraparib"], comparator: [] },
  ariel4: { intervention: ["rucaparib"], comparator: [platinumStatusChemo] },
  trastuzumabDeruxtecan: { intervention: ["trastuzumab-deruxtecan"], comparator: [] },
} satisfies Record<string, Arms>;

export const os = "overall-survival";
export const pfs = "progression-free-survival";
export const ae = "adverse-event";
export const stop = "treatment-discontinuation";
export const orr = "objective-response";
export const received = "treatment-received";

const comparatorKinds: Partial<Record<keyof typeof arms, ResultBindingInput["comparatorKind"]>> = {
  soraya: "none", olaparib: "placebo", rucaparibMaintenance: "placebo", niraparib: "placebo", oceans: "placebo",
  trastuzumabDeruxtecan: "none",
};

function bind(arm: keyof typeof arms, population: Situation, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  const comparatorKind = comparatorKinds[arm] ?? "active";
  return ids.map(id => ({ result: "ovrec-" + id, population, endpoint, comparatorKind, ...arms[arm] }));
}

/** NOVA gave maintenance after a platinum-sensitive recurrence, not after first-line treatment. */
export const recurrenceRegimen = "maintenance-after-recurrence";

export const bindings: ResultBindingInput[] = [
  ...bind("mirasol", frHigh, pfs, "mirasol-pfs-median", "mirasol-pfs-test"),
  ...bind("mirasol", frHigh, os, "mirasol-os-hr", "mirasol-os-median"),
  ...bind("mirasol", frHigh, orr, "mirasol-orr"),
  ...bind("mirasol", frHigh, ae, "mirasol-grade3", "mirasol-ocular"),
  ...bind("mirasol", frHigh, stop, "mirasol-ocular-stop"),
  ...bind("mirasol", frHighAfterBev, pfs, "mirasol-prior-bev-pfs"),
  ...bind("mirasol", frHighAfterBev, os, "mirasol-prior-bev-os"),
  ...bind("soraya", frHighAfterBev, orr, "soraya-orr"),
  ...bind("soraya", frHighAfterBev, ae, "soraya-ocular"),
  ...bind("soraya", frHighAfterBev, stop, "soraya-stop"),
  ...bind("aurelia", resistant, pfs, "aurelia-pfs-hr", "aurelia-pfs-median"),
  ...bind("aurelia", resistant, os, "aurelia-os-hr", "aurelia-os-median"),
  ...bind("aurelia", resistant, orr, "aurelia-orr"),
  ...bind("aurelia", resistant, ae, "aurelia-gi-perforation"),
  ...bind("rosella", afterBev, pfs, "rosella-pfs-hr", "rosella-pfs-median"),
  ...bind("rosella", afterBev, os, "rosella-os-interim-hr", "rosella-os-interim-median", "rosella-os-final-hr",
    "rosella-os-final-median", "rosella-os-final-18m"),
  ...bind("rosella", afterBev, ae, "rosella-neutropenia"),
  ...bind("rosella", afterBev, received, "rosella-prior-parp"),
  ...bind("oceans", sensitive, pfs, "oceans-pfs-hr", "oceans-pfs-median"),
  ...bind("oceans", sensitive, os, "oceans-os-hr", "oceans-os-median"),
  ...bind("oceans", sensitive, orr, "oceans-orr"),
  ...bind("gog213Bev", sensitive, os, "gog213-bev-os-hr", "gog213-bev-os-median", "gog213-bev-os-audited"),
  ...bind("gog213Bev", sensitive, ae, "gog213-bev-hypertension"),
  ...bind("surgery", sensitive, os, "gog213-surgery-os-hr", "gog213-surgery-os-median", "desktop3-os-hr", "desktop3-os-median"),
  ...bind("olaparib", germlineBrca, pfs, "solo2-pfs-hr", "solo2-pfs-median"),
  ...bind("olaparib", germlineBrca, os, "solo2-os-hr", "solo2-os-median"),
  ...bind("olaparib", germlineBrca, received, "solo2-subsequent-parp"),
  ...bind("olaparib", germlineBrca, ae, "solo2-anaemia", "solo2-fatal-mds-aml"),
  ...bind("rucaparibMaintenance", parpNaive, pfs, "ariel3-pfs-itt-hr", "ariel3-pfs-itt-median"),
  ...bind("rucaparibMaintenance", parpNaiveBrca, pfs, "ariel3-pfs-brca-hr", "ariel3-pfs-brca-median"),
  ...bind("rucaparibMaintenance", parpNaiveHrd, pfs, "ariel3-pfs-hrd-hr"),
  ...bind("rucaparibMaintenance", parpNaive, ae, "ariel3-grade3"),
  ...bind("niraparib", germlineBrca, pfs, "nova-pfs-gbrca-hr"),
  ...bind("niraparib", germlineBrca, os, "nova-os-gbrca-hr").map(b => ({ ...b, regimen: recurrenceRegimen })),
  ...bind("niraparib", noGermlineBrca, pfs, "nova-pfs-nongbrca-hr"),
  ...bind("niraparib", noGermlineBrca, os, "nova-os-nongbrca-hr", "nova-os-nongbrca-median").map(b => ({ ...b, regimen: recurrenceRegimen })),
  ...bind("olaparib", rechallengeBrca, pfs, "oreo-pfs-brca-hr", "oreo-pfs-brca-median"),
  ...bind("olaparib", rechallengeNonBrca, pfs, "oreo-pfs-nonbrca-hr", "oreo-pfs-nonbrca-median"),
  ...bind("ariel4", brcaRelapse, pfs, "ariel4-pfs-hr", "ariel4-pfs-median"),
  ...bind("ariel4", brcaRelapse, os, "ariel4-os-hr", "ariel4-os-median"),
  ...bind("ariel4", brcaRelapse, received, "ariel4-crossover"),
  ...bind("trastuzumabDeruxtecan", her2Expressing, orr, "dpt02-ovarian-orr"),
  ...bind("trastuzumabDeruxtecan", her2High, orr, "dpt02-ovarian-ihc3-orr"),
  ...bind("trastuzumabDeruxtecan", her2Expressing, ae, "dpt02-ild", "dpt02-gyn-ild"),
];
