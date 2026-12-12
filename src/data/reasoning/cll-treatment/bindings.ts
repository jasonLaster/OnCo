import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { SituationOrUnion } from "@/lib/reasoning/situation";
import {
  anyFirst, fitFirst, fitIntactFirst, olderFirst, olderIntactFirst, olderIntactMutatedFirst, olderIntactUnmutatedFirst, olderTp53First,
  olderUnmutatedFirst, postBtk, relapsedBtkNaive, relapsedBtkNaiveTp53, relapsedVenetoclaxNaive, relapsedVenetoclaxNaiveTp53,
} from "./situations";

const venObi = ["venetoclax", "obinutuzumab"];
const obiClb = ["obinutuzumab", "chlorambucil"];
const acaObi = ["acalabrutinib", "obinutuzumab"];
const bendamustineRituximab = ["bendamustine", "rituximab"];
const ibrVen = ["ibrutinib", "venetoclax"];
const fcr = ["fludarabine", "cyclophosphamide", "rituximab"];
// CLL13's comparator was fludarabine-cyclophosphamide-rituximab up to age 65 and bendamustine-rituximab above it
// (ClinicalTrials.gov NCT02950051), and the reports pool both as "chemoimmunotherapy", so the union is listed. A defeater
// on each CLL13 progression claim records that the control is not the fludarabine regimen alone.
const cit = ["fludarabine", "cyclophosphamide", "rituximab", "bendamustine"];
const venObiIbr = ["venetoclax", "obinutuzumab", "ibrutinib"];
const venRit = ["venetoclax", "rituximab"];
const mrdGuided: InterventionItem = { kind: "strategy", id: "mrd-guided-duration" };

export const arms = {
  cll14: { intervention: venObi, comparator: obiClb },
  etAo: { intervention: acaObi, comparator: obiClb },
  etA: { intervention: ["acalabrutinib"], comparator: obiClb },
  etAoVsA: { intervention: acaObi, comparator: ["acalabrutinib"] },
  sequoia: { intervention: ["zanubrutinib"], comparator: bendamustineRituximab },
  sequoiaSingle: { intervention: ["zanubrutinib"], comparator: [] as string[] },
  glow: { intervention: ibrVen, comparator: obiClb },
  flair: { intervention: [...ibrVen, mrdGuided], comparator: fcr },
  gv: { intervention: venObi, comparator: cit },
  giv: { intervention: venObiIbr, comparator: cit },
  rv: { intervention: venRit, comparator: cit },
  givVsGv: { intervention: venObiIbr, comparator: venObi },
  vo17: { intervention: venObi, comparator: ["ibrutinib"] },
  vi17: { intervention: ibrVen, comparator: ["ibrutinib"] },
  alpine: { intervention: ["zanubrutinib"], comparator: ["ibrutinib"] },
  rr: { intervention: ["acalabrutinib"], comparator: ["ibrutinib"] },
  murano: { intervention: venRit, comparator: bendamustineRituximab },
  bruin: { intervention: ["pirtobrutinib", "venetoclax", "rituximab"], comparator: venRit },
};

function comparison(arm: keyof typeof arms) {
  return (population: SituationOrUnion, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] =>
    ids.map(id => ({ result: "cll-" + id, population, endpoint, comparatorKind: "active" as const, ...arms[arm] }));
}
const cll14 = comparison("cll14");
const etAo = comparison("etAo");
const etA = comparison("etA");
const etAoVsA = comparison("etAoVsA");
const sequoia = comparison("sequoia");
const glow = comparison("glow");
const flair = comparison("flair");
const gv = comparison("gv");
const giv = comparison("giv");
const rv = comparison("rv");
const givVsGv = comparison("givVsGv");
const vo17 = comparison("vo17");
const vi17 = comparison("vi17");
const alpine = comparison("alpine");
const rr = comparison("rr");
const murano = comparison("murano");
const bruin = comparison("bruin");
const single = (population: SituationOrUnion, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] =>
  ids.map(id => ({ result: "cll-" + id, population, endpoint, ...arms.sequoiaSingle }));
const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const cardiac = "cardiac-event";
const mrd = "mrd-negativity";

export const bindings: ResultBindingInput[] = [
  ...cll14(olderFirst, pfs, "cll14-pfs-hr-2019", "cll14-pfs-hr-2020", "cll14-pfs-hr-2024", "cll14-pfs-median-2024"),
  ...cll14(olderFirst, os, "cll14-os-6y-2024", "cll14-os-hr-2024"),
  ...cll14(olderFirst, ae, "cll14-neutropenia-2019", "cll14-infection-2019"),
  ...cll14(olderTp53First, pfs, "cll14-pfs-tp53-2019"),
  ...cll14(olderUnmutatedFirst, pfs, "cll14-pfs-uighv-2019"),
  ...single(olderFirst, pfs, "cll14-prognostic-venobi-2024").map(b => ({ ...b, intervention: venObi })),

  ...etAo(olderFirst, pfs, "elevate-tn-pfs-hr-ao-2020", "elevate-tn-pfs-24m-ao-2020", "elevate-tn-pfs-72m-ao-2025"),
  ...etAo(olderFirst, os, "elevate-tn-os-hr-ao-2025", "elevate-tn-os-72m-ao-2025"),
  ...etAo(olderFirst, ae, "elevate-tn-neutropenia-2020"),
  ...etA(olderFirst, pfs, "elevate-tn-pfs-hr-a-2020", "elevate-tn-pfs-24m-a-2020", "elevate-tn-pfs-72m-a-2025"),
  ...etAoVsA(olderFirst, pfs, "elevate-tn-pfs-hr-ao-vs-a-2025"),
  ...etA(olderUnmutatedFirst, pfs, "elevate-tn-pfs-uighv-2025"),
  ...etA(olderTp53First, pfs, "elevate-tn-pfs-tp53-2025"),

  ...sequoia(olderIntactFirst, pfs, "sequoia-pfs-hr-2022", "sequoia-pfs-hr-2025", "sequoia-pfs-median-2025"),
  ...sequoia(olderIntactFirst, os, "sequoia-os-60m-2025"),
  ...sequoia(olderIntactFirst, ae, "sequoia-neutropenia-2022", "sequoia-ae-death-2022"),
  ...sequoia(olderIntactMutatedFirst, pfs, "sequoia-pfs-hr-mutated-2025"),
  ...sequoia(olderIntactUnmutatedFirst, pfs, "sequoia-pfs-hr-unmutated-2025"),
  // The 7.1% rate is for all 590 zanubrutinib-treated patients, including the separate del(17p) group, so it is bound to the wider population.
  ...single(olderFirst, ae, "sequoia-af-2025"),
  ...single(olderTp53First, ae, "sequoia-c-neutropenia-2022", "sequoia-c-ae-death-2022"),
  ...single(olderTp53First, pfs, "sequoia-tp53-pfs-60m-2026"),
  ...single(olderTp53First, os, "sequoia-tp53-os-60m-2026"),
  ...single(olderTp53First, "objective-response", "sequoia-tp53-response-2026"),
  ...alpine(relapsedBtkNaiveTp53, pfs, "alpine-tp53-pfs-36m-2026", "alpine-pfs-hr-tp53-2023", "alpine-pfs-hr-tp53-2024"),
  ...alpine(relapsedBtkNaiveTp53, os, "alpine-tp53-os-36m-2026"),

  ...glow(olderIntactFirst, pfs, "glow-pfs-hr-2022", "glow-pfs-hr-2023", "glow-pfs-42m-2023", "glow-pfs-66m-2026"),
  ...glow(olderIntactFirst, os, "glow-os-66m-2026", "glow-deaths-2022", "glow-deaths-2023"),
  ...glow(olderIntactFirst, mrd, "glow-umrd-marrow-2022"),
  ...glow(olderIntactFirst, ae, "glow-ae-grade3-2022", "glow-neutropenia-2022", "glow-treatment-related-deaths-2023"),

  ...flair(fitFirst, pfs, "flair-pfs-hr-2024"),
  ...flair(fitFirst, os, "flair-os-hr-2024"),
  ...flair(fitFirst, cardiac, "flair-cardiac-sae-2024"),

  ...giv(fitIntactFirst, pfs, "cll13-pfs-hr-giv-2023", "cll13-pfs-3y-giv-2023", "cll13-pfs-5y-giv-2026"),
  ...giv(fitIntactFirst, mrd, "cll13-umrd-m15-giv-2023"),
  ...giv(fitIntactFirst, os, "cll13-os-5y-giv-vs-cit-2026"),
  ...gv(fitIntactFirst, pfs, "cll13-pfs-hr-gv-2023", "cll13-pfs-3y-gv-2023", "cll13-pfs-5y-gv-2026"),
  ...gv(fitIntactFirst, mrd, "cll13-umrd-m15-gv-2023"),
  ...gv(fitIntactFirst, os, "cll13-os-5y-gv-vs-cit-2026"),
  ...rv(fitIntactFirst, pfs, "cll13-pfs-hr-rv-2023", "cll13-pfs-3y-rv-2023", "cll13-pfs-5y-rv-2026"),
  ...rv(fitIntactFirst, mrd, "cll13-umrd-m15-rv-2023"),
  ...givVsGv(fitIntactFirst, pfs, "cll13-pfs-5y-giv-vs-gv-2026", "cll13-pfs-giv-vs-gv-2026"),
  ...givVsGv(fitIntactFirst, os, "cll13-os-5y-giv-vs-gv-2026"),
  ...givVsGv(fitIntactFirst, ae, "cll13-infection-2023"),

  ...vo17(anyFirst, pfs, "cll17-pfs-hr-vo-2026", "cll17-pfs-3y-vo-2026"),
  ...vo17(anyFirst, mrd, "cll17-umrd-vo-2026"),
  ...vo17(anyFirst, os, "cll17-os-3y-vo-2026"),
  ...vi17(anyFirst, pfs, "cll17-pfs-hr-vi-2026", "cll17-pfs-3y-vi-2026"),
  ...vi17(anyFirst, mrd, "cll17-umrd-vi-2026"),
  ...vi17(anyFirst, os, "cll17-os-3y-vi-2026"),

  ...alpine(relapsedBtkNaive, pfs, "alpine-pfs-hr-2023", "alpine-pfs-24m-2023", "alpine-pfs-hr-2024"),
  ...alpine(relapsedBtkNaive, "objective-response", "alpine-orr-2024"),
  ...alpine(relapsedBtkNaive, os, "alpine-os-hr-2024"),
  ...alpine(relapsedBtkNaive, cardiac, "alpine-cardiac-2024", "alpine-af-2024", "alpine-cardiac-deaths-2024"),
  ...rr(relapsedBtkNaive, pfs, "elevate-rr-pfs-hr-2021", "elevate-rr-pfs-median-2021"),
  ...rr(relapsedBtkNaive, os, "elevate-rr-os-hr-2021"),
  ...rr(relapsedBtkNaive, cardiac, "elevate-rr-af-2021"),
  ...rr(relapsedBtkNaive, "treatment-discontinuation", "elevate-rr-discontinuation-2021"),

  ...murano(relapsedVenetoclaxNaive, pfs, "murano-pfs-hr-2018", "murano-pfs-24m-2018", "murano-pfs-median-2022", "murano-pfs-median-2025"),
  ...murano(relapsedVenetoclaxNaive, os, "murano-os-5y-2022", "murano-os-7y-2025"),
  ...murano(relapsedVenetoclaxNaive, ae, "murano-tls-2018"),
  ...murano(relapsedVenetoclaxNaiveTp53, pfs, "murano-pfs-hr-17p-2018", "murano-pfs-24m-17p-2018"),
  ...bruin(relapsedVenetoclaxNaive, pfs, "bruin-322-pfs-hr-2026", "bruin-322-pfs-24m-2026", "bruin-322-pfs-median-2026"),
  ...bruin(postBtk, pfs, "bruin-322-pfs-prior-btk-2026"),
  ...bruin(relapsedVenetoclaxNaive, ae, "bruin-322-tls-2026", "bruin-322-ae-grade3-2026"),
  ...bruin(relapsedVenetoclaxNaive, cardiac, "bruin-322-af-2026"),
];
