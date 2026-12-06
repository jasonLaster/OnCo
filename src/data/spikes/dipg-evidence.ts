import type { EntityInput, PaperInput, TrialInput } from "@/lib/schema";
import type { Spike, SpikeSupplement } from "./index";
import { CX, DIPG_ROADMAP } from "./dipg-evidence-shared";
import { dipgEvidencePapers, papersByPmid as pp } from "./dipg-evidence-papers";
import { dipgHandWrittenTrials } from "./dipg-evidence-trials";
import { dipgRegistryTrials } from "./dipg-evidence-registry-trials";
import { DIPG_IDEAS, dipgIdeas, dipgRoadmap, dipgTrialsTerm } from "./dipg-evidence-roadmap";

/**
 * DIFFUSE INTRINSIC PONTINE GLIOMA: THE EVIDENCE. Facet C of the deep dive, 30 November 2026: the trials and the
 * papers.
 *
 * The registry census. ClinicalTrials.gov v2 API, interventional studies of any status, five condition searches
 * (diffuse intrinsic pontine glioma, diffuse midline glioma, H3 K27M, brain stem glioma, pontine glioma) each run
 * against the condition field and the full text and paged to the end: 351 different studies. Fourteen were already
 * in the corpus. Forty-one are written by hand in ./dipg-evidence-trials.ts with their published results. 165 are
 * registry-only records in ./dipg-evidence-registry-trials.ts. 131 were left out: 86 where brain stem glioma is only
 * a registry keyword or a passing mention, 26 multi-tumour trials whose treatment has no record in the corpus, 16
 * imaging, supportive-care, device and interaction studies or trials whose eligibility excludes the tumour, and 3
 * whose record does not mention it. ISRCTN (4 studies), the EU Clinical Trials Register (47 entries) and the EU
 * Clinical Trials Information System (12) were read as well; seven trials found only there are written by hand.
 * The Japanese, Chinese and Indian registries do not permit automated reading and were not read; the Australian and
 * New Zealand registry returned nothing to a program.
 *
 * What is here. 48 hand-written trials, 165 registry-only trials, 108 paper records in three files, the roadmap
 * `dipg-roadmap`, six open questions written as ideas, and one term that indexes every trial so that none is an
 * orphan.
 *
 * What is deliberately not here. No cancer, drug, target or standard-of-care record: other facets own those. Trials
 * are linked only to drug, target and technology records that already existed on 30 November 2026.
 */
export const dipgEvidenceTrials: TrialInput[] = [...dipgHandWrittenTrials, ...dipgRegistryTrials];

/** Records the corpus already held, given their publications, their neighbours and the roadmap. */
const supplements: SpikeSupplement[] = [
  { id: "action-dmg", keyPapers: pp("38445964", "38335473"), related: [DIPG_ROADMAP, "biomede-2", "nct03295396", "nct03416530", DIPG_IDEAS.pons] } satisfies { id: string } & Partial<TrialInput>,
  { id: "nct05009992", aka: ["PNOC022"], keyPapers: pp("38124481", "37195023"), related: [DIPG_ROADMAP, "pnoc023", "action-dmg"] } satisfies { id: string } & Partial<TrialInput>,
  { id: "nct03178032", keyPapers: pp("35767439"), yearReported: 2022,
    result: "Twelve patients with newly diagnosed diffuse intrinsic pontine glioma received one infusion of the virus into the tumour, 11 followed by radiotherapy: median survival 17.8 months, partial response in 3 and stable disease in 8, with hemiparesis in one patient and tetraparesis in another; single arm.",
    related: [DIPG_ROADMAP] } satisfies { id: string } & Partial<TrialInput>,
  { id: "nct02887040", related: [DIPG_ROADMAP, "nct00003459", "nct02864888"] } satisfies { id: string } & Partial<TrialInput>,
  { id: "paper-majzner-nature", cancers: [CX.dipg], trials: ["nct04196413"], related: [DIPG_ROADMAP, ...pp("39537919", "29662203")] } satisfies { id: string } & Partial<PaperInput>,
  { id: "paper-arrillaga-romany-j-clin-oncol", cancers: [CX.dipg], trials: ["nct03295396", "nct02525692", "action-dmg"], related: [DIPG_ROADMAP, DIPG_IDEAS.pons] } satisfies { id: string } & Partial<PaperInput>,
  { id: "paper-mackay-paediatric-hgg-cancer-cell-2017", cancers: [CX.dipg], related: [DIPG_ROADMAP] } satisfies { id: string } & Partial<PaperInput>,
  { id: "paper-jacques-grill-acta-neuropathol-2015", aka: ["Castel 2015"], cancers: [CX.dipg], related: [DIPG_ROADMAP] } satisfies { id: string } & Partial<PaperInput>,
];

const entities: EntityInput[] = [...dipgEvidenceTrials, ...dipgEvidencePapers, dipgRoadmap, ...dipgIdeas, dipgTrialsTerm] as EntityInput[];

const spike: Spike = {
  cancerId: CX.dipg,
  entities,
  supplements,
  patch: {
    trials: ["biomede", "biomede-2", "action-dmg", "nct05009992", "nct01878266", "dipg-bats", "pnoc003", "pnoc015", "nct01502917", "nct04196413", "brainchild-03", "acns0126", "acns0927", "pbtc-033", "nct01469247", "pnoc023"],
    terms: [dipgTrialsTerm.id],
    pipeline: Object.values(DIPG_IDEAS),
    related: [DIPG_ROADMAP],
  },
};

export default spike;
