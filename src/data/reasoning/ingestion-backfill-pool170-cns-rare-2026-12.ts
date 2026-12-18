import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool170-cns-rare-2026-12.json";
import { later } from "./gist-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./neuroblastoma-treatment/bindings";
import { immunotherapy } from "./neuroblastoma-treatment/situations";
import { sts } from "./soft-tissue-sarcoma/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing. NCT01271712 specifies the
// randomisation clock for centrally assessed progression-free survival in GRID.
// PMC5313044 ac2c185df4b122169bef6e7fb562990bd4ba359db42c587718b84f0480df6504
// PMC3086629 0c630979dbd82539e35fc4413d35c6e7641bc7c040d5746c38687c9d035986aa
// PMC3819942 cec43e8ad52e054ae3314612cfbf28e8fe68e9083b615c62cfd5c67600d81387
// PMC3517819 37196b96024b086d4b2d33d1d77520a3e4de2bde66074be479155fcfa6e4e876

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const additions: Record<string, SliceAddition> = {
  "neuroblastoma-treatment": addition([
    { id: "p170-nbl-stage4", trial: "anbl0032", containedIn: "nbl-anbl0032", n: 179, description: "Randomised participants aged at least one year with stage 4 neuroblastoma at diagnosis." },
  ]),
  "gist-treatment": addition([
    { id: "p172-grid-kit", containedIn: "gist-grid", trial: "grid", description: "GRID participants with a primary KIT exon 11 or exon 9 mutation." },
    { id: "p170-grid-kit11", trial: "grid", containedIn: "p172-grid-kit", n: 51, description: "GRID participants with a primary KIT exon 11 mutation." },
    { id: "p170-grid-kit9", trial: "grid", containedIn: "p172-grid-kit", n: 15, description: "GRID participants with a primary KIT exon 9 mutation." },
  ]),
  // NCT00003052. Keep the original randomised cohort and the same data cut.
  "soft-tissue-sarcoma": addition([]),
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};

const nbl: Design = {
  slice: "neuroblastoma-treatment", population: immunotherapy,
  intervention: arms.historical, comparator: arms.retinoid, comparatorKind: "active",
};
const grid: Design = {
  slice: "gist-treatment", population: later, intervention: ["regorafenib"], comparator: [], comparatorKind: "placebo",
};
const eia = ["etoposide", "ifosfamide", "doxorubicin"];
const heat: Design = {
  slice: "soft-tissue-sarcoma", population: sts, comparatorKind: "active",
  intervention: [...eia, { kind: "procedure", id: "regional-hyperthermia" }], comparator: eia,
  regimen: "Etoposide, ifosfamide and doxorubicin with or without regional hyperthermia for localised high-risk soft-tissue sarcoma",
};

const pending = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id?.startsWith("p170-") && "endpointType" in r ? [[r.id, r] as const] : []));

function cite(result: string, design: Design, endpoint: Endpoint, statement: string, limit: string) {
  const r = pending.get(result);
  if (!r) throw new Error("Missing or repeated Pool 170 result " + result);
  pending.delete(result);
  const { slice, population, comparatorKind, ...contrast } = design;
  const extra = additions[slice];
  const id = result + "-claim";
  const safety = r.endpointType === "safety";
  const rate = r.kind === "observed-proportion" || r.kind === "reported-percentage" || r.kind === "landmark-rate";
  const applicability: Record<string, string> = {};
  if (r.subgroup) applicability.subgroup = limit;
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, statement, situation: population, ...contrast, kind: safety ? "safety" : rate ? "rate" : "effect",
    outcome: { endpoint, timeOrigin: r.timeOrigin },
    evidence: [{
      result, direction: "supports", applicability,
      inference: r.groupBasis === "received-treatment" ? "observational-comparison" : rate ? "rate-description"
        : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

const ae = "adverse-event";
const os = "overall-survival";
const pfs = "progression-free-survival";
cite("p170-nbl-os", nbl, os,
  "After transplant for high-risk neuroblastoma, estimated survival at 2 years was 86% with immunotherapy plus isotretinoin and 75% with isotretinoin alone.",
  "Randomisation stopped early for event-free survival. The authors did not adjust the overall survival test for interim analyses. Follow-up describes survivors without a study event.");
cite("p170-nbl-stage4-efs", nbl, "event-free-survival",
  "In participants aged at least one year with stage 4 neuroblastoma at diagnosis, estimated event-free survival at 2 years was 63% with added immunotherapy and 42% with isotretinoin alone.",
  "This subgroup overlaps the full trial. The comparison within it cannot establish that age or stage changes the benefit of immunotherapy.");
cite("p170-nbl-stage4-os", nbl, os,
  "In participants aged at least one year with stage 4 neuroblastoma at diagnosis, estimated survival at 2 years was 84% with added immunotherapy and 76% with isotretinoin alone.",
  "The survival difference in this subgroup was not statistically significant. The paper gives no interaction test for age and stage.");

cite("p170-grid-line", grid, pfs,
  "The GRID authors described a similar progression-free survival benefit from regorafenib over placebo in third and later lines of treatment.",
  "Treatment line was a stratification factor. The reported pattern lacks an interaction test and cannot establish equal benefit across lines.");
const kitLimit = "This small subgroup comparison gives no test of whether the treatment effect differs between KIT mutations.";
cite("p170-grid-local", grid, pfs,
  "In GRID for advanced GIST after imatinib and sunitinib, investigators reported a hazard ratio for progression or death of 0.22 (95% CI 0.14 to 0.35) with regorafenib versus placebo.",
  "Investigators assessed the same participants as the independent reviewers. These analyses cannot count as independent trials.");
cite("p170-grid-kit", { ...grid, population: { ...later, gistGenotype: ["kit-exon-11", "kit-exon-9"] } }, pfs,
  "In GRID for advanced GIST, the authors described similar benefits of regorafenib versus placebo for progression-free survival in tumours with primary KIT exon 11 or exon 9 mutations.", kitLimit);
cite("p170-grid-kit11", { ...grid, population: { ...later, gistGenotype: ["kit-exon-11"] } }, pfs,
  "For GIST with a primary KIT exon 11 mutation, the hazard ratio for progression or death with regorafenib versus placebo was 0.212.", kitLimit);
cite("p170-grid-kit9", { ...grid, population: { ...later, gistGenotype: ["kit-exon-9"] } }, pfs,
  "For GIST with a primary KIT exon 9 mutation, the hazard ratio for progression or death with regorafenib versus placebo was 0.239.", kitLimit);
cite("p170-grid-response", grid, "objective-response",
  "In GRID, 6 of 133 people assigned regorafenib and 1 of 66 assigned placebo had a partial response. Neither group had a complete response.",
  "Objective response leaves out stable disease. These counts cannot measure how long treatment kept the cancer from growing.");
cite("p170-grid-serious", grid, ae,
  "During blinded treatment, serious adverse events affected 38 of 132 people on regorafenib and 14 of 66 on placebo.",
  "Participants took regorafenib longer than placebo on average. The counts include events irrespective of cause and do not account for time on treatment.");
cite("p170-grid-stop", grid, "treatment-discontinuation",
  "Adverse events led 8 of 132 people on regorafenib and 5 of 66 on placebo to stop treatment permanently.",
  "This count excludes temporary interruptions and dose reductions, which can also affect daily life.");
cite("p170-grid-fatal", grid, ae,
  "During blinded treatment, 7 of 132 people on regorafenib and 3 of 66 on placebo had a fatal adverse event.",
  "Investigators attributed only some fatal events to study treatment. These counts cannot establish a difference in treatment-related deaths.");

cite("p170-heat-deaths", heat, os,
  "With median follow-up of 34 months, 74 of 169 people assigned chemotherapy with regional hyperthermia and 79 of 172 assigned chemotherapy alone had died.",
  "These counts cover the entire observation period. Follow-up varied, so they cannot estimate the probability of dying by a fixed date.");
cite("p170-heat-site", heat, pfs,
  "The investigators reported better local progression-free survival with added regional hyperthermia for both limb and non-limb sarcomas.",
  "The limb estimate was imprecise. Significance in only one subgroup cannot establish a difference in benefit by tumour site.");
cite("p170-heat-local", heat, "clinical-progression",
  "At 2 years, local progression affected an estimated 19% with chemotherapy plus regional hyperthermia and 30% with chemotherapy alone.",
  "This analysis treats distant failure and death as competing events. It cannot establish that heating reduced distant spread or prolonged life.");
cite("p170-heat-completion", heat, "treatment-received",
  "With added regional hyperthermia, 89 of 169 participants completed all post-induction chemotherapy, compared with 71 of 172 on chemotherapy alone.",
  "Early progression or death could prevent further treatment. Completion alone cannot show which regimen was easier to tolerate.");

if (pending.size) throw new Error("Uncited Pool 170 results " + [...pending.keys()].join(", "));

export function appendPool170(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
