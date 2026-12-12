import type { ClaimInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { ALTERNATIVE, BCC, HIGH, LOW } from "./situations";

const source = (label: string, url: string) => (text: string, checkedOn = "2026-12-11") => ({
  quote: { label, url, text, checkedOn }, direction: "supports" as const, inference: "guideline" as const,
});
const guideline = source("Nasr et al., BAD guideline for adults with BCC, 2021", "https://www.baoms.org.uk/_userfiles/pages/files/standards__guidance/bad_guideline_basal_cell_carcinoma_2021.pdf");
const nice = source("NICE CSG8, Box 1, community excision by GPs under DES/LES", "https://www.nice.org.uk/guidance/csg8/resources/improving-outcomes-for-people-with-skin-tumours-including-melanoma-2010-partial-update-pdf-773380189");
const leaflet = (label: string, slug: string) => source("BAD patient leaflet, " + label, `https://www.skinhealthinfo.org.uk/condition/${slug}/`);
const bcc = leaflet("basal cell carcinoma", "basal-cell-carcinoma");
const mohs = leaflet("Mohs surgery", "mohs-micrographic-surgery");
const transplant = leaflet("organ transplant recipients", "skin-cancer-in-organ-transplant-recipients");
const surgery = source("Cancer Research UK, types of surgery", "https://www.cancerresearchuk.org/about-cancer/skin-cancer/treatment/surgery/treatment-surgery-types");
const follow = source("Cancer Research UK, follow-up", "https://www.cancerresearchuk.org/about-cancer/skin-cancer/treatment/follow-up-appointments");
const practice = (id: string, situation: Situation, statement: string, ...evidence: ReturnType<typeof guideline>[]): ClaimInput =>
  ({ id: "bcc-" + id, situation, statement, kind: "practice", evidence });

export const practiceClaims: ClaimInput[] = [
  practice("risk", BCC, "Site and size both matter to BAD risk classification, with low-risk size limits of 20 mm in area L and 10 mm in area M and other risk features assessed separately.",
    guideline("Area Lb ≤ 20 mm (maximum clinical diameter) Area Mc ≤ 10 mm (maximum clinical diameter)"),
    guideline("Area M (see Figure 1) = cheeks, forehead, scalp, neck and pretibia."),
    guideline("Area L = trunk and extremities but excluding hands, nail units, genitals, pretibia, ankles and feet."),
    bcc("‘High risk’ BCCs are more likely to come back after treatment. They include BCCs that are large, have unclear edges, have grown back despite previous treatment, or are classified as ‘infiltrative’ or 'morphoeic' sub-type."),
    bcc("For high risk BCCs, the following treatments are most likely to be offered: Surgery (excision) - the BCC is cut out with a surrounding area (margin) of normal skin, as described above. The margins of the skin sample can be tested to confirm whether the BCC has been fully removed.", "2026-12-12")),
  practice("community", LOW, "NICE criteria for community excision by non-specialist GPs include a clearly defined primary low-risk nodular lesion below the clavicle under 1 cm across, among other restrictions.",
    nice("there is no diagnostic uncertainty that the lesion is a primary nodular low-risk BCC and it meets the following criteria:"),
    nice("is located below the clavicle (that is, not on the head or neck)"), nice("is less than 1 cm in diameter with clearly defined margins")),
  practice("excision", LOW, "BAD recommends standard excision as a first-line option with a 4 mm peripheral clinical margin for low-risk BCC.",
    guideline("Offer* standard surgical excision as a first-line treatment option to adults with low-risk† BCC."),
    guideline("Excise* low-risk† BCC using a 4 mm peripheral clinical surgical margin.")),
  practice("margin", HIGH, "BAD recommends at least a 5 mm peripheral clinical margin for standard excision of a primary BCC with a high-risk factor.",
    guideline("Offer* standard surgical excision with immediate reconstruction as a first-line treatment option to adults with primary BCC with a high-risk factor,† if the BCC has well-defined clinical margins under bright lighting and magnification or dermoscopy."),
    guideline("Excise* primary BCC with a high-risk factor† using at least a 5 mm peripheral clinical surgical margin (see also R4 and R5)."),
    guideline("Offer* standard surgical excision with delayed definitive reconstruction, or Mohs micrographic surgery, as the first-line treatment option to adults with high-risk† BCC within a high-risk anatomical site if the BCC has poorly defined clinical margins under bright lighting and magnification or dermoscopy.")),
  practice("mohs-selection", HIGH, "BAD advises considering Mohs for high-risk primary disease and offering it first line for recurrent disease with an additional high-risk feature.",
    guideline("Consider Mohs micrographic surgery in adults with primary BCC with at least one high-risk factor.†"),
    guideline("Offer* Mohs micrographic surgery as a first-line treatment option to adults with recurrent BCC with at least one other high-risk factor,† especially if the tumour is at a high-risk site."),
    guideline("Following discussion at an MDT, consider standard surgical excision with at least a 5 mm margin and delayed definitive reconstruction as a treatment option to adults with recurrent BCC with at least one other high-risk factor.†"),
    mohs("You may be recommended Mohs surgery if: It is difficult to see the edges of the skin cancer and so there would be a chance of not removing it fully if a standard surgical removal was performed. You have a skin cancer in an area where it is important to try and preserve unaffected skin and deeper tissue, if possible (for example, on eyelids, nose, ears, lips and around the mouth).", "2026-12-12")),
  practice("alternatives", ALTERNATIVE, "BAD offers topical imiquimod, fluorouracil, freezing or topical PDT for low-risk BCC when excision is unsuitable or declined.",
    guideline("Offer* topical imiquimod, topical 5-fluorouracil, cryosurgery or topical PDT as treatment options to adults with low-risk† BCC who are unsuitable for or decline§ standard surgical excision."),
    bcc("Cryotherapy – ‘superficial’ type BCCs can be frozen with liquid nitrogen. This will generate a wound that will usually heal with a scar. Creams – these can be applied to the skin to destroy ‘superficial’ type BCCs. The two commonly used are imiquimod cream and 5-fluorouracil cream.", "2026-12-12"),
    bcc("PDT is not commonly available and is mostly used for ‘superficial’ type BCCs.")),
  practice("avoid-topicals", HIGH, "BAD advises against creams, freezing, curettage and cautery or topical PDT for high-risk disease even if surgery is unsuitable or declined.",
    guideline("Do not offer* topical imiquimod, topical 5-fluorouracil, cryosurgery, curettage and cautery, or topical PDT as treatment options to adults with high-risk† BCC who are unsuitable for or decline§ Mohs micrographic surgery or standard surgical excision.")),
  practice("mohs-time", BCC, "BAD describes half a day on average for Mohs, sometimes a full day, with most skin cancers removed in one or two stages.",
    mohs("Mohs surgery takes longer to do (half a day on average) than standard excision."),
    mohs("In 90% of cases the skin cancer is removed after 1-2 stages of Mohs surgery. Some people may need more stages.", "2026-12-12"),
    mohs("It can take up to 3 hours to get your result. You may need another stage of surgery if any skin cancer was left behind. This means that you could be in hospital for up to a day, although this can vary.", "2026-12-12"),
    mohs("More than one set of local anaesthetic injections are often needed for Mohs. It can be a long and tiring day.", "2026-12-12"),
    mohs("There are usually longer waiting lists for Mohs surgery compared to standard excision.", "2026-12-12")),
  practice("curettage", LOW, "Curettage and cautery usually leaves no specimen for reliable margin testing and needs no stitches.",
    bcc("Surgery (curettage and cautery) - the BCC is scraped off (a process known as curettage) and then the skin surface is sealed using heat (cautery). Often the curettage and cautery are repeated a few times back-to-back to clear all the affected skin. Although it is usually not possible to test the edges of the sample to confirm that the BCC has been fully removed (such as with an excision), this procedure is generally considered effective for treating a low-risk BCC.", "2026-12-12"),
    surgery("You don’t have any stitches with this type of surgery. The area will scab over. Your doctor will tell you how to look after your wound and when to remove the dressing.", "2026-12-12")),
  practice("stitches", BCC, "Non-dissolvable stitches are usually removed after one or two weeks.",
    surgery("Your nurse removes the stitches after one or two weeks if they are non-dissolvable.")),
  practice("rt-exclusions", BCC, "Genetic skin cancer syndromes can make radiotherapy unsuitable.",
    bcc("Radiotherapy– X-ray radiation is projected onto the BCC, and this treatment is repeated over a number of days/weeks. This treatment is usually delivered by the oncology team. Radiotherapy is not suitable for people with genetic skin cancer syndromes as it can increase the number of BCCs.", "2026-12-12")),
  practice("observation", LOW, "Slow growth at a non-critical site or poor tolerance of treatment can justify discussing observation.",
    bcc("In some cases, it may be reasonable not to treat the BCC at all – for example, if the BCC is growing slowly on a non-critical area of the body or if the person would be unable to tolerate or recover from treatment due to other health issues."),
    bcc("BCCs very rarely spread to other parts of the body and are almost never a danger to life.", "2026-12-12")),
  practice("immune", HIGH, "Impaired immunity increases the importance of confirming complete removal.",
    bcc("BCCs are also more likely to come back in people with weak immune systems. In these cases, it is important to make sure that the BCC has been completely removed.")),
  practice("transplant", BCC, "BAD describes higher skin cancer incidence and advises year-round SPF 50 for organ transplant recipients.",
    transplant("BCCs are up to 10 times more common in organ transplant recipients compared with the general population."),
    transplant("SCC is 150 times more common in transplant recipients than in the general population and is the most frequent type of skin cancer in organ transplant patients."),
    transplant("However, if you have an organ transplant, it is recommended to use SPF  50, which has both UVB and UVA protection all year round.")),
  practice("follow", LOW, "An early BCC may need only a single follow-up appointment with monthly skin checks at home.",
    follow("Some skin cancers have a low risk of coming back. For example, if you have an early stage basal cell carcinoma (BCC) or a low risk squamous cell carcinoma (SCC) you might have: a single follow up appointment and then no further follow up appointments", "2026-12-12"),
    bcc("Because of this, it is advisable to check your skin for changes once a month.")),
];
