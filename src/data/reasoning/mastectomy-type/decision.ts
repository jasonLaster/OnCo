import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { bct, cpm, nipple, skin } from "./bindings";
import { clear, local } from "./situations";

const skinLimit = { claim: "mst-skin-assessment", summary: "Assess skin preservation separately. The panel excludes inflammatory breast cancer even after a clinical response." };
const gap = ["mst-no-direct-trial"];

// The first three options concern the affected breast. Removing an unaffected breast is a separate choice.
// No result for the 40-or-younger subgroup or Z11102 is used as an age-based eligibility rule.
export const decisions: DecisionModelInput[] = [{
  id: "mastectomy-type-decision",
  title: "Surgery for unilateral breast cancer and risk reduction on the other side",
  situation: local,
  options: [
    {
      id: "mst-nsm", label: "Nipple-sparing mastectomy if skin preservation is suitable and the nipple margin is clear",
      appliesTo: { ...local, tumourToNippleDistance: clear.tumourToNippleDistance, nippleMargin: clear.nippleMargin },
      intervention: nipple, conflictsWith: ["mst-ssm", "mst-bct"], uncertainties: gap,
      argumentsFor: [
        { claim: "mst-brca-nipple", summary: "The guideline includes eligible BRCA carriers." },
        { claim: "mst-close", summary: "Even a nearby tumour may allow preservation after examination, imaging and margin assessment." },
        { claim: "mst-review-nipple", summary: "Recurrence in the nipple itself was uncommon in selected series." },
      ],
      argumentsAgainst: [
        skinLimit,
        { claim: "mst-nipple-margin", summary: "An involved nipple or positive margin argues against preservation. Check final pathology." },
        { claim: "mst-cochrane-os", summary: "The survival comparison with skin preservation is very uncertain." },
        { claim: "mst-review-local", summary: "Recurrence elsewhere in the operated area still counts toward local risk." },
        { claim: "mst-milan-local", summary: "The large invasive series recorded local failures without a comparison operation." },
        { claim: "mst-asan-nipple", summary: "The immediate reconstruction series excluded preoperative systemic treatment." },
        { claim: "mst-focality", summary: "Multiple sites of disease were associated with higher nipple recurrence." },
        { claim: "mst-pretreated-nipple", summary: "Recurrence at the nipple also occurred after preoperative chemotherapy." },
        { claim: "mst-pretreated-regional", summary: "The wider local and regional risk after chemotherapy includes events outside the nipple." },
        { claim: "mst-explant", summary: "If radiation is needed after mastectomy, discuss implant loss and reconstruction timing." },
      ],
    },
    {
      id: "mst-ssm", label: "Skin-sparing mastectomy with removal of the nipple, if the skin can be preserved",
      appliesTo: local, intervention: skin, conflictsWith: ["mst-nsm", "mst-bct"], uncertainties: gap,
      argumentsFor: [
        { claim: "mst-nipple-margin", summary: "Removal avoids retaining an involved nipple when skin preservation is otherwise suitable." },
        { claim: "mst-skin-local", summary: "The review detected no clear local recurrence difference compared with conventional mastectomy." },
      ],
      argumentsAgainst: [
        skinLimit,
        { claim: "mst-cochrane-os", summary: "Removing an uninvolved nipple has no established survival advantage in the comparison." },
      ],
    },
    {
      id: "mst-bct", label: "Breast-conserving surgery with radiotherapy",
      appliesTo: { ...local, conservationWithRt: ["feasible"] }, intervention: bct, conflictsWith: ["mst-nsm", "mst-ssm"], uncertainties: gap,
      argumentsFor: [
        { claim: "mst-young", summary: "The young-onset review found no clear survival advantage for mastectomy through age 40." },
        { claim: "mst-tnbc", summary: "Selected patients with triple-negative disease had no excess local or regional recurrence with conservation." },
        { claim: "mst-brca-guideline", summary: "BRCA carriers can discuss conservation alongside their risk of new cancers." },
        { claim: "mst-multiple", summary: "Z11102 studied two or three sites, age 40 or older, cN0–1, clear margins and boosts. It excluded known BRCA mutations and preoperative systemic therapy." },
      ],
      argumentsAgainst: [
        { claim: "mst-brca-local", summary: "In carriers, later same-breast events can include new primaries as well as true recurrences." },
        { claim: "mst-direct", summary: "The direct endoscopic comparison recorded few deaths and used different selection criteria for each operation." },
        { claim: "mst-selection", summary: "Registry survival differences may reflect who was offered each operation." },
        { claim: "mst-posh", summary: "POSH compared carrier status and cannot settle the choice of surgery." },
      ],
    },
    {
      id: "mst-cpm", label: "Discuss contralateral prophylactic mastectomy for elevated inherited or clinical risk",
      appliesTo: [{ ...local, contralateralRisk: ["germline-brca-or-high-risk"] }, { ...local, germlineBrca: ["pathogenic-variant"] }],
      intervention: cpm,
      argumentsFor: [
        { claim: "p298-ca-os-bilateral-vs-unilateral-claim", summary: "In California, people who had both breasts removed had lower mortality from all causes than those who had one removed. Differences between the groups could explain the finding." },
        { claim: "mst-opposite", summary: "Fewer cancers arose in the other breast after bilateral surgery in the matched registry." },
        { claim: "mst-prevention", summary: "Preventive nipple preservation in carriers had limited follow-up and counts only the unaffected side." },
        { claim: "mst-carrier-cpm", summary: "Carrier cohorts show a breast cancer survival association that remains vulnerable to selection bias." },
      ],
      argumentsAgainst: [
        { claim: "mst-cpm-balance", summary: "A lower incidence of new cancers does not establish fewer breast cancer deaths." },
        { claim: "mst-mortality", summary: "Breast cancer mortality was similar in the general registry groups." },
        { claim: "mst-california", summary: "The California study found no clear overall survival advantage over conservation with radiation." },
      ],
    },
  ],
}];
