import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms as cll } from "./cll-treatment/bindings";
import { olderFirst } from "./cll-treatment/situations";
import { arms as cml } from "./cml-treatment/bindings";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as lung } from "./nsclc-stage3/bindings";
import { concurrent } from "./nsclc-stage3/situations";

// SHA-256 of the source JATS. Europe PMC fullTextXML for the first three,
// NCBI PMC efetch for PANOVA-3. Registry outcomes confirm the survival clocks.
// PMC9252917  NCT02130557 587bb5f26628726ef69b08de35ad81999057111838ca02756c0becb1819b6bd2
// PMC10918565 NCT02125461 54eebb5e9ce6250a545b65c34af043ab71930cf7facd90c72a861e505195de14
// PMC11551846 NCT02242942 a189bbe37fc7b1ca1655b1cca22d0846f5d3491dc55bc1b54948dec2bbd4815c
// PMC13472160 NCT03377491 24b2d275743abab69621104a141b2231457babb879aacf183d5e5256ab99dd25

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & { population: Situation };
const designs = {
  "cml-treatment": cml.bfore,
  "nsclc-stage3": { population: concurrent, ...lung.pacific, comparatorKind: "placebo" },
  "cll-treatment": { population: olderFirst, ...cll.cll14, comparatorKind: "active" },
} satisfies Record<string, Design>;

const additions: Record<string, SliceAddition> = {};
type Reading = { result: string; limit: string; overlapNote?: string; doubt?: "analysis" | "imprecise" };

function add(name: keyof typeof designs, endpoint: Endpoint, statement: string, ...lines: Reading[]) {
  const { population, comparatorKind, ...arms }: Design = designs[name];
  const extra: SliceAddition = additions[name] ??= { cohorts: [], bindings: [], claims: [], defeaters: [] };
  const id = lines[0].result + "-claim";
  const safety = endpoint === "adverse-event";
  for (const { result, limit } of lines) {
    extra.bindings.push({ result, population, endpoint, comparatorKind, ...arms });
    extra.defeaters.push({
      id: result + "-limit", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "residual", statement: limit,
    });
  }
  extra.claims.push({
    id, statement, situation: population, ...arms, kind: safety ? "safety" : "effect",
    outcome: { endpoint, timeOrigin: safety || endpoint === "objective-response" ? undefined : "randomization" },
    evidence: lines.map<NonNullable<ClaimInput["evidence"]>[number]>(({ result, limit, doubt, overlapNote }) => ({
      result, direction: "supports", inference: safety ? "observational-comparison" : "randomized-comparison",
      applicability: doubt ? { [doubt]: limit } : {}, overlapNote,
    })),
  });
}

add("cml-treatment", "objective-response",
  "By 18 months the odds ratio for a major molecular response with bosutinib versus imatinib was 1.47, but the comparison missed its prespecified threshold.",
  { result: "p157-bfore-mmr", limit: "The one-sided P value of 0.014 exceeded the trial threshold of 0.0125. A molecular response alone cannot show whether people live longer." });
add("cml-treatment", "event-free-survival",
  "For on-treatment event-free survival, the hazard ratio with bosutinib versus imatinib was 0.70 (95% CI 0.38 to 1.27).",
  { result: "p157-bfore-efs", doubt: "imprecise", limit: "The interval includes both benefit and harm. Follow-up for this endpoint stopped shortly after the last dose, so later events may be missed." });

// Table 1 uses the original ITT estimate as the reference for two sensitivity
// analyses of the same deaths. Keep them together, outside the later OS cuts.
add("nsclc-stage3", "overall-survival",
  "In PACIFIC, the original hazard ratio for death with durvalumab versus placebo was 0.68. It was 0.67 after accounting for when pneumonitis developed and 0.63 with further adjustment for baseline factors.",
  { result: "p157-pacific-itt", limit: "This comparison uses the original survival analysis after concurrent chemoradiotherapy. Longer follow-up is available from the same trial." },
  { result: "p157-pacific-model-1", doubt: "analysis", overlapNote: "The same participants were analysed with pneumonitis as a time-dependent variable.",
    limit: "Pneumonitis developed after randomisation. This post hoc adjustment cannot establish the effect of treatment specifically in people who develop pneumonitis." },
  { result: "p157-pacific-model-2", doubt: "analysis", overlapNote: "The second model adds baseline factors to the same analysis.",
    limit: "The additional adjustment was post hoc. It cannot separate lung inflammation caused by radiation from inflammation caused by durvalumab." });

add("cll-treatment", "time-to-treatment",
  "With obinutuzumab in both groups, the hazard ratio for starting another leukaemia treatment or dying was 0.44 with venetoclax versus chlorambucil.",
  { result: "p157-cll14-ttnt", limit: "The decision to start another treatment can vary between clinicians. The authors treated the follow-up P values as descriptive because formal testing had ended." });
add("cll-treatment", "adverse-event",
  "Serious adverse events were reported in 133 of 212 people treated with venetoclax and obinutuzumab and 101 of 214 treated with chlorambucil and obinutuzumab.",
  { result: "p157-cll14-serious", limit: "Reporting requirements narrowed after the next treatment began. More people in the chlorambucil group started another treatment or died, which could reduce the number of events recorded there." });
additions["cll-treatment"].cohorts.push({
  id: "p157-cll14-treated", trial: "cll14", containedIn: "cll-cll14", description: "CLL14 safety population treated with venetoclax or chlorambucil plus obinutuzumab.",
});

export function appendPool157(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
