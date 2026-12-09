/**
 * Tuberous sclerosis complex: treatment and the ecosystem around it. Rare disease prototype round, 8 December 2026.
 *
 * Facet C of a six-agent round testing whether OnCo's existing record kinds can hold a rare disease. Nothing here
 * invents a kind: medicines and the topical gel are `drug`, the trials are `trial`, the registries and the clinic
 * directory are `collection`, the two patient organisations are `company` with companyType "nonprofit", and the
 * treatments themselves are `term` records in categories the glossary already uses.
 *
 * What was read, and where every figure comes from:
 * - ClinicalTrials.gov API v2, study by study. Every NCT number below was resolved through the API and its title,
 *   status, phase, sponsor, enrolment and start date read from the returned record; none was written from memory.
 * - Europe PMC, for each trial's primary publication. Every DOI was resolved by title search and the abstract read
 *   before any number from it was used.
 * - The FDA's own records: openFDA drug label (indications, dosing, warnings, clinical studies tables) for Afinitor
 *   and Afinitor Disperz, Hyftor, Epidiolex and Sabril; the Drugs@FDA submission history for the approval dates; and
 *   the signed supplement approval letters for NDA 22334/S-40 with NDA 203985/S-13 (the TSC seizure indication) and
 *   for NDA 213478 (Hyftor), read as PDFs.
 * - The FDA accelerated-approval tables already in this repository (src/data/accelerated-approvals.ts), for the dates
 *   everolimus's two TSC tumour indications were granted and converted.
 * - The EMA medicine pages for Votubia and Epidyolex, read for the EU authorisation dates and the indication field.
 * - The organisations' own pages, for what they are and what they run.
 *
 * Three things could not be confirmed and the records say so: the exact date the US cannabidiol label gained its
 * tuberous sclerosis indication (Drugs@FDA records the supplements, the FDA's own announcement page could not be
 * found); whether sirolimus gel is separately licensed in Japan, where its trial was run; and the EMA indication
 * field for Epidyolex, which as read names only Lennox-Gastaut and Dravet syndromes while the same page's overview
 * and dosing text describe tuberous sclerosis use.
 *
 * The 2021 International TSC Consensus (Northrup, Pediatric Neurology 2021) is behind a paywall, so only its
 * abstract was read. Where a management recommendation is quoted in substance below, it is cited to Annear 2019
 * (Frontiers in Neurology, CC BY), which reproduces the recommendation tables, and the records say which document
 * the wording belongs to rather than attributing 2013 text to the 2021 revision.
 *
 * Deliberately not written here, because other agents in this round own them: genetics, diagnostic criteria, the
 * brain, kidney, lung, heart and skin manifestations themselves, the surveillance schedule, and TSC-associated
 * neuropsychiatric disorders.
 */
import type { CollectionInput, CompanyInput, DrugInput, TermInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-08";
const editedBy = "rare disease prototype round, facet C (treatment and ecosystem)";

const DOI = (label: string, doi: string) => ({ label, url: `https://doi.org/${doi}` });
const CT = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });
const DAILYMED = (label: string, q: string) => ({ label, url: `https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=${q}` });
const DRUGSFDA = (label: string, app: string) => ({ label, url: `https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=${app}` });

/** The canonical TSC term record, owned by src/data/hereditary-gaps-2026-11.ts. Linked, never redefined. */
const TSC = "tuberous-sclerosis-complex";

/** The 2021 international consensus. Abstract only; see the file header. */
const NORTHRUP_2021 = DOI("Northrup, Pediatric Neurology 2021: updated international TSC diagnostic criteria and surveillance and management recommendations (abstract read; full text paywalled)", "10.1016/j.pediatrneurol.2021.07.011");
/** Open-access UK consensus that reproduces the surveillance and management recommendation tables. */
const ANNEAR_2019 = DOI("Annear, Frontiers in Neurology 2019: tuberous sclerosis complex, expert recommendations for provision of coordinated care (open access, CC BY; reproduces the consensus recommendation tables)", "10.3389/fneur.2019.01116");
const TOSCA_BASELINE = DOI("Kingswood, Orphanet Journal of Rare Diseases 2017: TOSCA baseline data on 2,093 patients", "10.1186/s13023-016-0553-5");
const TOSCA_EPILEPSY = DOI("Nabbout, Frontiers in Neurology 2021: historical patterns of diagnosis, treatment and outcome of epilepsy in TSC, TOSCA registry", "10.3389/fneur.2021.697467");
const FDA_ACCELERATED = { label: "FDA: accelerated approvals, ongoing and completed (the four CDER tables)", url: "https://www.fda.gov/drugs/nda-and-bla-approvals/accelerated-approvals" };

const term = (x: Omit<TermInput, "kind" | "asOf">): TermInput => ({
  kind: "term", asOf, ...x,
  tags: ["rare-disease-prototype", "tsc", ...(x.tags ?? [])],
  provenance: x.provenance ?? { editedBy, editedOn: asOf },
});
const drug = (x: Omit<DrugInput, "kind" | "asOf">): DrugInput => ({
  kind: "drug", asOf, ...x,
  tags: ["rare-disease-prototype", "tsc", ...(x.tags ?? [])],
  provenance: x.provenance ?? { editedBy, editedOn: asOf },
});
const trial = (x: Omit<TrialInput, "kind" | "asOf">): TrialInput => ({
  kind: "trial", asOf, ...x,
  tags: ["rare-disease-prototype", "tsc", ...(x.tags ?? [])],
  provenance: x.provenance ?? { editedBy, editedOn: asOf },
});
const collection = (x: Omit<CollectionInput, "kind" | "asOf">): CollectionInput => ({
  kind: "collection", asOf, ...x,
  tags: ["rare-disease-prototype", "tsc", ...(x.tags ?? [])],
  provenance: x.provenance ?? { editedBy, editedOn: asOf },
});
const org = (x: Omit<CompanyInput, "kind" | "asOf">): CompanyInput => ({
  kind: "company", asOf, ...x,
  tags: ["rare-disease-prototype", "tsc", "patient-organisation", ...(x.tags ?? [])],
  provenance: x.provenance ?? { editedBy, editedOn: asOf },
});

// ===================================================================================================
// MEDICINES
// Everolimus, sirolimus and albumin-bound sirolimus already have records in this corpus and are linked,
// never rewritten. Vigabatrin, cannabidiol and sirolimus topical gel had no record and are written here.
// ===================================================================================================

export const tscCareDrugs: DrugInput[] = [
  drug({
    id: "vigabatrin", name: "Vigabatrin", brand: "Sabril", aka: ["gamma-vinyl GABA", "Vigadrone", "Sabril oral solution"],
    modality: "Oral antiseizure medicine (irreversible GABA transaminase inhibitor)",
    status: "approved",
    wikipedia: "https://en.wikipedia.org/wiki/Vigabatrin",
    mechanism: "Irreversibly inhibits gamma-aminobutyric acid transaminase, the enzyme that breaks down the inhibitory neurotransmitter GABA, so GABA levels in the central nervous system rise. The US label states that the precise mechanism of the antiseizure effect is unknown and that no direct correlation between plasma concentration and efficacy has been established.",
    tldr: "Vigabatrin is a liquid or tablet medicine that stops the infantile spasms which are often the first seizures a baby with tuberous sclerosis has, and it works better in this condition than in other causes of spasms. It can cause permanent loss of side vision, so eyesight is checked before treatment, every three months during it, and after it stops.",
    summary: "Vigabatrin is the first-line medicine for infantile spasms in tuberous sclerosis complex. The recommendation tables reproduced by Annear 2019 state it plainly: \"Vigabatrin is the recommended first-line therapy for infantile spasms. ACTH can be used if treatment with vigabatrin is unsuccessful.\" In the TOSCA registry's epilepsy substudy it was the most commonly used antiseizure medicine overall and the first-line treatment in 45 per cent of people with infantile spasms, and the authors concluded that it \"improved the outcome of infantile spasms and should be used as first-line treatment\".\n\nIn the US it is approved under NDA 020427, originally approved on 21 August 2009 and held by Lundbeck. The label gives two indications: as adjunctive therapy for \"Refractory Complex Partial Seizures\" in patients two years and older \"who have responded inadequately to several alternative treatments\", and as \"monotherapy in infants 1 month to 2 years of age\" with infantile spasms \"for whom the potential benefits outweigh the potential risk of vision loss\". Neither indication names tuberous sclerosis; its use here rests on the consensus recommendations and the trial evidence rather than on label wording.\n\nThe label carries a boxed warning for permanent vision loss. It states that vigabatrin \"can cause permanent bilateral concentric visual field constriction including tunnel vision that can result in disability\", that the onset \"is unpredictable, and can occur within weeks of starting treatment or sooner, or at any time after starting treatment, even after months or years\", that the risk rises with dose and cumulative exposure with \"no dose or exposure known to be free of risk\", and that once detected the loss \"is not reversible\". It recommends vision assessment at baseline no later than four weeks after starting, at least every three months during treatment, and about three to six months after stopping, and withdrawal within two to four weeks in infantile spasms if there is no substantial benefit.\n\nFor infantile spasms the label's dosing starts at 50 mg/kg a day in two divided doses, increased every three days in steps of 25 to 50 mg/kg a day to a maximum of 150 mg/kg a day.",
    dosing: { route: "Oral tablets or solution", schedule: "Infantile spasms: start 50 mg/kg a day in two doses, increase every three days by 25 to 50 mg/kg a day to a maximum of 150 mg/kg a day. Refractory complex partial seizures in adults: start 1,000 mg a day, increase weekly in 500 mg steps to 3,000 mg a day.", monitoring: "Vision assessment at baseline (no later than four weeks after starting), at least every three months during treatment, and about three to six months after stopping. The label states that monitoring plasma concentrations to optimise therapy is not helpful.", source: "https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=SABRIL" },
    approvals: [
      { region: "US", year: 2009, indication: "Infantile Spasms - monotherapy in infants 1 month to 2 years of age for whom the potential benefits outweigh the potential risk of vision loss", note: "Label wording. NDA 020427, original approval recorded in Drugs@FDA on 21 August 2009." },
      { region: "US", year: 2009, indication: "Refractory Complex Partial Seizures as adjunctive therapy in patients 2 years of age and older who have responded inadequately to several alternative treatments", note: "Label wording; the label adds that vigabatrin \"is not indicated as a first line agent\" for complex partial seizures." },
    ],
    terms: ["tsc-infantile-spasms-treatment", "tsc-preventive-antiseizure-treatment", "tsc-antiseizure-medicines", TSC],
    trials: ["epistop", "prevent-tsc", "virap"],
    notes: [
      "No tuberous sclerosis indication appears on the US label. Use in this condition rests on the international consensus recommendations and on the EPISTOP and PREVeNT trials, not on an approved indication.",
      "The vision-loss risk is the reason preventive treatment is a real decision rather than an obvious one: EPISTOP and PREVeNT both gave the drug to babies who had not yet had a seizure, and they reached different conclusions.",
    ],
    links: [
      DAILYMED("FDA label: Sabril (vigabatrin) prescribing information, including the boxed warning on permanent vision loss", "SABRIL"),
      DRUGSFDA("Drugs@FDA: NDA 020427 (Sabril), approval history", "020427"),
      ANNEAR_2019, TOSCA_EPILEPSY,
      { label: "Wikipedia: Vigabatrin", url: "https://en.wikipedia.org/wiki/Vigabatrin" },
    ],
  }),

  drug({
    id: "cannabidiol", name: "Cannabidiol", brand: "Epidiolex", aka: ["CBD", "Epidyolex", "GWP42003-P", "cannabidiol oral solution"],
    modality: "Oral antiseizure medicine (plant-derived cannabidiol oral solution)",
    status: "approved",
    wikipedia: "https://en.wikipedia.org/wiki/Cannabidiol",
    mechanism: "The US label states that \"the precise mechanisms by which EPIDIOLEX exerts its anticonvulsant effect in humans are unknown\" and that \"cannabidiol does not appear to exert its anticonvulsant effects through interaction with cannabinoid receptors\".",
    tldr: "Cannabidiol is a liquid medicine, made from the cannabis plant and free of the ingredient that makes people high, that is added to other treatments for the seizures of tuberous sclerosis. In its trial it cut seizures by about 30 per cent more than placebo, and because it can raise liver enzymes, blood tests are taken before and during treatment.",
    summary: "Cannabidiol oral solution is approved in the US under NDA 210365, held by Jazz Pharmaceuticals, with the indication \"for the treatment of seizures associated with Lennox-Gastaut syndrome (LGS), Dravet syndrome (DS), or tuberous sclerosis complex (TSC) in patients 1 year of age and older\". The original approval was recorded in Drugs@FDA on 25 June 2018 for the first two syndromes; the tuberous sclerosis indication was added later and the label now carries it.\n\nThe evidence in tuberous sclerosis is GWPCARE6, a placebo-controlled randomised trial of 224 people aged 1 to 65 with medication-resistant epilepsy. Reduction in the type of seizure that was the primary endpoint was 48.6 per cent at 25 mg/kg a day, 47.5 per cent at 50 mg/kg a day and 26.5 per cent on placebo; the reduction against placebo was 30.1 per cent for the lower dose (p less than 0.001) and 28.5 per cent for the higher. The trial's authors concluded that \"the 25-mg/kg/day dosage had a better safety profile than the 50-mg/kg/day dosage\", and that is the dose the label recommends for tuberous sclerosis: start at 2.5 mg/kg twice daily and increase weekly to 12.5 mg/kg twice daily, which is 25 mg/kg a day.\n\nThe label's hepatic injury warning gives the rate for this condition specifically: ALT above three times the upper limit of normal in 12 per cent of people on 25 mg/kg a day against 1 per cent on placebo, and it instructs that transaminases and bilirubin be measured before treatment starts. Diarrhoea and somnolence were the commonest side effects in the trial and both were more frequent at the higher dose.\n\nOne interaction matters in this disease because both medicines are used in it: the label states that \"a lower starting dose of orally administered everolimus is recommended\" when cannabidiol is given with it.\n\nIn the EU the product is Epidyolex, authorised on 19 September 2019 and held by Jazz Pharmaceuticals Ireland Limited. The EMA medicine page as read on 8 December 2026 gives a therapeutic indication field naming Lennox-Gastaut syndrome and Dravet syndrome in conjunction with clobazam, while the same page's overview says it \"is also used to treat tuberous sclerosis complex (TSC) with other epilepsy treatments in patients also aged two and above\" and its dosing text gives a maximum of 12.5 mg/kg twice a day for this condition. The page also records an EU orphan designation for tuberous sclerosis, EU/3/17/1959, which is a designation and not an indication.",
    dosing: { route: "Oral solution", schedule: "For seizures associated with tuberous sclerosis complex: start 2.5 mg/kg twice daily (5 mg/kg a day), increase weekly by 2.5 mg/kg twice daily to a recommended maintenance dose of 12.5 mg/kg twice daily (25 mg/kg a day).", modifications: "Dose adjustment is recommended for moderate or severe hepatic impairment; consider an increase of up to twofold with a strong CYP3A4 or CYP2C19 inducer.", monitoring: "Serum transaminases (ALT and AST) and total bilirubin before starting treatment, because of the risk of hepatocellular injury.", source: "https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=EPIDIOLEX" },
    toxicity: [
      { event: "ALT above three times the upper limit of normal (at 25 mg/kg a day, the tuberous sclerosis dose)", anyGradePct: 12, source: "https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=EPIDIOLEX", note: "Against 1 per cent on placebo, as the label states. Concomitant valproate and higher doses increase the risk." },
      { event: "Diarrhoea (25 mg/kg a day arm of GWPCARE6)", anyGradePct: 31, source: "https://doi.org/10.1001/jamaneurol.2020.4607", note: "23 of 75 patients, against 19 of 76 (25 per cent) on placebo and 41 of 73 (56 per cent) at 50 mg/kg a day." },
      { event: "Somnolence (25 mg/kg a day arm of GWPCARE6)", anyGradePct: 13, source: "https://doi.org/10.1001/jamaneurol.2020.4607", note: "10 of 75 patients, against 7 of 76 (9 per cent) on placebo and 19 of 73 (26 per cent) at 50 mg/kg a day." },
    ],
    approvals: [
      { region: "US", year: 2018, indication: "Treatment of seizures associated with Lennox-Gastaut syndrome (LGS), Dravet syndrome (DS), or tuberous sclerosis complex (TSC) in patients 1 year of age and older", note: "The indication wording is from the current label. NDA 210365 was first approved on 25 June 2018 for the first two syndromes; Drugs@FDA records supplements 5, 6 and 7 approved on 31 July 2020, two of them under priority review, which is when the tuberous sclerosis indication was added. The FDA's own announcement page for that supplement could not be located, so the date is given as the Drugs@FDA submission date and not as a separately confirmed indication date." },
      { region: "EU", year: 2019, indication: "Adjunctive therapy of seizures associated with Lennox Gastaut syndrome (LGS) or Dravet syndrome (DS), in conjunction with clobazam, for patients 2 years of age and older", note: "The EMA therapeutic indication field as read on 8 December 2026. Tuberous sclerosis appears in the same page's overview and dosing text but not in the indication field; the discrepancy is unresolved here." },
    ],
    terms: ["tsc-cannabidiol-seizures", "tsc-antiseizure-medicines", TSC],
    trials: ["gwpcare6"],
    companies: ["jazz"],
    related: ["everolimus"],
    notes: [
      "This is a pharmaceutical-grade cannabidiol oral solution with a marketing authorisation and a known dose, not a cannabidiol product bought over a counter. The trial evidence and the label apply only to the licensed product.",
      "The label's interaction advice to lower the everolimus starting dose matters in tuberous sclerosis, where a person may be taking both.",
    ],
    links: [
      DAILYMED("FDA label: Epidiolex (cannabidiol) oral solution prescribing information", "EPIDIOLEX"),
      DRUGSFDA("Drugs@FDA: NDA 210365 (Epidiolex), approval history", "210365"),
      DOI("Thiele, JAMA Neurology 2021: add-on cannabidiol for drug-resistant seizures in tuberous sclerosis complex (GWPCARE6)", "10.1001/jamaneurol.2020.4607"),
      { label: "EMA: Epidyolex (cannabidiol) medicine page", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/epidyolex" },
      { label: "Wikipedia: Cannabidiol", url: "https://en.wikipedia.org/wiki/Cannabidiol" },
    ],
  }),

  drug({
    id: "sirolimus-topical-gel", name: "Sirolimus topical gel 0.2%", brand: "Hyftor", aka: ["topical sirolimus", "sirolimus gel", "Rapalimus Gel", "NPC-12G"],
    modality: "Topical mTOR inhibitor gel applied to the face",
    status: "approved",
    mechanism: "The same molecule as oral sirolimus, delivered to the skin instead of swallowed. Sirolimus binds FKBP12 and the complex inhibits mTOR complex 1, the growth signal that is left switched on when TSC1 or TSC2 is lost, which is what drives the angiofibromas. Each gram of gel contains 2 mg of sirolimus.",
    tldr: "This is a gel containing the same medicine as sirolimus tablets, rubbed twice a day into the facial bumps that tuberous sclerosis causes, so that it works on the skin instead of the whole body. In its trial the bumps shrank and faded in a substantial minority of people over twelve weeks, and the commonest side effects were dry and irritated skin.",
    summary: "Facial angiofibromas are the raised red papules of the central face that appear in childhood and keep growing; they were reported in 57.3 per cent of the 2,093 people in the TOSCA registry at baseline. Before this product the options were surgery and laser. Sirolimus topical gel 0.2 per cent is the first medicine approved for them.\n\nIt was approved in the US on 22 March 2022 under NDA 213478, a 505(b)(2) application from Nobelpharma, for \"the treatment of facial angiofibroma associated with tuberous sclerosis in adults and pediatric patients 6 years of age and older\". It is applied to the affected skin of the face twice daily, up to 600 mg of gel (2 cm) a day for children aged 6 to 11 and 800 mg (2.5 cm) for those 12 and over, and the label says to reconsider continuing if symptoms have not improved within 12 weeks.\n\nThe approval rests on one randomised, double-blind, vehicle-controlled phase 3 trial at nine centres in Japan, NCT02635789, in 62 children and adults. The trial's two readings of the same result differ and both are recorded here, because the difference is in who judged the photographs. The FDA label reports the investigator's live assessment: 23 per cent of the gel group and 6 per cent of the vehicle group were rated \"Improved\" or \"Markedly Improved\" at week 12, where \"Improved\" meant at least a 50 per cent reduction in size with a two-level reduction in redness. The published paper reports the trial's prespecified primary endpoint, assessed from photographs by three blinded dermatologists on an independent committee: a response rate of 60 per cent (95 per cent confidence interval 41 to 77) in the gel group at week 12 against 0 in the placebo group, with 17 per cent rated markedly improved and 43 per cent improved.\n\nSide effects are local. In the randomised trial, dry skin affected 40 per cent on the gel against 13 per cent on vehicle, and application site irritation 37 per cent against 28 per cent; nobody stopped treatment. In a 104-week open-label safety trial the commonest were application site irritation (31 per cent), dry skin (28 per cent) and acne (20 per cent). The label carries the warnings that belong to oral sirolimus, including hypersensitivity reactions, serious infection and malignancy, and tells patients to minimise sun exposure while using it.",
    dosing: { route: "Topical gel, face only", schedule: "Apply to the affected skin of the face twice daily, morning and bedtime. Maximum daily dose of gel: 600 mg (2 cm) for children 6 to 11 years, 800 mg (2.5 cm) for adults and children 12 and over.", modifications: "Reevaluate the need to continue if symptoms have not improved within 12 weeks. Do not use with occlusive dressings. For topical use only.", monitoring: "Complete all age-appropriate vaccinations before starting, and avoid live vaccines during treatment.", source: "https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=HYFTOR" },
    toxicity: [
      { event: "Dry skin", anyGradePct: 40, source: "https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=HYFTOR", note: "12 of 30 patients on the gel, against 4 of 32 (13 per cent) on vehicle, over 12 weeks." },
      { event: "Application site irritation", anyGradePct: 37, source: "https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=HYFTOR", note: "11 of 30 on the gel against 9 of 32 (28 per cent) on vehicle; 31 per cent in the 104-week open-label safety trial." },
      { event: "Pruritus", anyGradePct: 17, source: "https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=HYFTOR", note: "5 of 30 on the gel against 4 of 32 (13 per cent) on vehicle." },
    ],
    approvals: [
      { region: "US", year: 2022, indication: "Treatment of facial angiofibroma associated with tuberous sclerosis in adults and pediatric patients 6 years of age and older", note: "Label wording. NDA 213478, a 505(b)(2) application from Nobelpharma Co., Ltd., approved 22 March 2022 under priority review; the signed approval letter states the indication in the same words." },
    ],
    regulatoryEvents: [
      { date: "2022-03-22", type: "approval", region: "US", note: "NDA 213478 approved for facial angiofibroma associated with tuberous sclerosis in adults and children aged 6 and over. The application was submitted on 18 February 2020 and received a complete response letter on 13 August 2020, answered on 23 December 2020.", indication: "Treatment of facial angiofibroma associated with tuberous sclerosis in adults and pediatric patients 6 years of age and older", source: "https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2022/213478Orig1s000ltr.pdf" },
    ],
    targets: ["mtor", "fkbp12"],
    terms: ["tsc-topical-mtor-skin", "tsc-mtor-inhibitor-therapy", TSC],
    trials: ["tsc-trial-sirolimus-gel-angiofibroma"],
    companies: ["nobelpharma"],
    related: ["sirolimus", "everolimus", "sirolimus-albumin-bound", "temsirolimus"],
    notes: [
      "Written as a separate record from oral sirolimus because it is a separate product with its own application, route, indication and approval, in the way albumin-bound sirolimus already is. It is the same molecule.",
      "The gel's trade name in Japan, where the trial was run and the maker is based, is Rapalimus Gel. Whether and when it was licensed there was not confirmed from a Japanese regulator's own record in this round, so no Japanese approval is recorded.",
      "The investigator's live assessment on the FDA label and the blinded committee's photographic assessment in the paper give different response rates for the same trial. Both are stated with their source rather than one being chosen.",
    ],
    links: [
      DAILYMED("FDA label: Hyftor (sirolimus topical gel) 0.2% prescribing information, including the clinical studies table", "HYFTOR"),
      { label: "FDA approval letter: NDA 213478 (Hyftor), 22 March 2022", url: "https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2022/213478Orig1s000ltr.pdf" },
      DRUGSFDA("Drugs@FDA: NDA 213478 (Hyftor), approval history", "213478"),
      DOI("Wataya-Kaneda, JAMA Dermatology 2018: sirolimus gel versus placebo for facial angiofibromas in tuberous sclerosis complex", "10.1001/jamadermatol.2018.1408"),
      CT("NCT02635789"),
    ],
  }),
];

// ===================================================================================================
// TREATMENTS, AS TERM RECORDS
// ===================================================================================================

export const tscCareTerms: TermInput[] = [
  term({
    id: "tsc-mtor-inhibitor-therapy", name: "mTOR inhibitor treatment in tuberous sclerosis complex", category: "Treatment jargon",
    aka: ["everolimus for TSC", "rapalogues in TSC", "mTOR inhibition in tuberous sclerosis"],
    tldr: "Tuberous sclerosis leaves a growth signal called mTOR permanently switched on, and tablets that block it shrink the tumours it drives in the brain and the kidneys and reduce seizures. Everolimus is approved for all three uses, and the effect lasts only while the tablets are taken.",
    summary: "TSC1 and TSC2 make the brake on mTOR complex 1. When one copy is lost and the second is knocked out in a cell, the brake comes off and that cell grows. A medicine that inhibits mTORC1 puts the brake back, which is why one drug family works across organs that have nothing else in common.\n\nEverolimus is the drug with the approvals, and three placebo-controlled phase 3 trials earned them. EXIST-1 shrank subependymal giant cell astrocytomas by at least half in 35 per cent of patients against none on placebo. EXIST-2 shrank renal angiomyolipomas by at least half in 42 per cent against none on placebo. EXIST-3 reduced treatment-resistant focal seizures by at least half in 40 per cent of patients at the higher blood level and 28.2 per cent at the lower, against 15.1 per cent on placebo. In all three the drug is dosed to a target blood trough concentration rather than to a fixed milligram amount.\n\nIn the US this gives three separate indications across two applications. Afinitor is indicated for \"adults with renal angiomyolipoma and tuberous sclerosis complex (TSC), not requiring immediate surgery\". Afinitor and Afinitor Disperz together are indicated for \"adult and pediatric patients aged 1 year and older with TSC who have subependymal giant cell astrocytoma (SEGA) that requires therapeutic intervention but cannot be curatively resected\". Afinitor Disperz alone is indicated for \"the adjunctive treatment of adult and pediatric patients aged 2 years and older with TSC-associated partial-onset seizures\". The FDA's own accelerated-approval tables record the first tumour indication granted on 29 October 2010 and converted to full approval on 29 January 2016, and the second granted on 26 April 2012 and converted on 18 February 2016. The seizure indication came as a prior-approval supplement, NDA 203985/S-13, whose signed approval letter describes \"a new indication for AFINITOR DISPERZ for the adjunctive treatment of adult and pediatric patients age 2 years and older with tuberous sclerosis complex (TSC)-associated partial-onset seizures\"; Drugs@FDA dates it 10 April 2018.\n\nIn the EU the product is Votubia, authorised conditionally on 2 September 2011 and switched to a full authorisation on 16 November 2015, held by Novartis Europharm.\n\nTwo limits belong on the same page as the response rates. The effect depends on continued treatment: these are not operations and tumours regrow when the drug stops, which is why the recommendation tables set out the trade against surgery for a growing astrocytoma explicitly. And the side effects are real: stomatitis and mouth ulceration were the commonest in EXIST-1 and EXIST-2, and in EXIST-3 grade 3 or 4 events rose with exposure, from 11 per cent on placebo to 18 and 24 per cent.\n\nThe other mTOR inhibitors in this corpus arrive here by different routes. Oral sirolimus is used off label and is the molecule in the facial gel. Albumin-bound sirolimus is approved for malignant perivascular epithelioid cell tumour, which carries the same TSC1 or TSC2 loss without the inherited syndrome, and the PRECISION 1 basket trial tested it in other solid tumours with those alterations. Temsirolimus is its intravenous relative.",
    drugs: ["everolimus", "sirolimus", "sirolimus-topical-gel", "sirolimus-albumin-bound", "temsirolimus"],
    targets: ["mtor", "fkbp12", "tsc1", "tsc2"],
    pathways: ["pi3k-akt-mtor"],
    technologies: ["pi3k-akt-mtor-inhibitors"],
    trials: ["exist-1", "exist-2", "exist-3", "restor-1", "rare-ts", "nct05103358"],
    terms: [TSC, "tsc-angiomyolipoma-treatment", "tsc-antiseizure-medicines", "tsc-topical-mtor-skin", "tsc-specialist-clinics"],
    companies: ["novartis", "aadi-bioscience"],
    cancers: ["pecoma", "rcc"],
    notes: [
      "Everolimus already has a record in this corpus and is linked rather than rewritten. The TSC-specific facts about it are held here because this repository has no way to attach a fact about a drug to a disease that is not a cancer.",
      "Everolimus in this disease is dosed to a blood trough concentration, which is why the two arms of EXIST-3 are described by nanograms per millilitre rather than by dose.",
      "A newer compound, AV078, is a selective mTORC1 inhibitor now in a phase 2 trial in this condition; a selective inhibitor is the stated attempt to keep the effect and lose some of the toxicity.",
    ],
    links: [
      DAILYMED("FDA label: Afinitor and Afinitor Disperz (everolimus) prescribing information, indications 1.4 to 1.6", "AFINITOR"),
      { label: "FDA approval letter: NDA 22334/S-40 and NDA 203985/S-13, the TSC-associated partial-onset seizures indication", url: "https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2018/022334Orig1s040,203985Orig1s013ltr.pdf" },
      FDA_ACCELERATED,
      { label: "EMA: Votubia (everolimus) medicine page", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/votubia" },
      DOI("Franz, Lancet 2013: everolimus for subependymal giant cell astrocytomas in tuberous sclerosis complex (EXIST-1)", "10.1016/s0140-6736(12)61134-9"),
      DOI("Bissler, Lancet 2013: everolimus for angiomyolipoma in tuberous sclerosis complex or sporadic lymphangioleiomyomatosis (EXIST-2)", "10.1016/s0140-6736(12)61767-x"),
      DOI("French, Lancet 2016: adjunctive everolimus for treatment-resistant focal-onset seizures in tuberous sclerosis (EXIST-3)", "10.1016/s0140-6736(16)31419-2"),
      ANNEAR_2019, NORTHRUP_2021,
    ],
  }),

  term({
    id: "tsc-topical-mtor-skin", name: "Topical mTOR inhibitor for the facial angiofibromas of tuberous sclerosis", category: "Treatment jargon",
    aka: ["topical sirolimus for angiofibroma", "sirolimus gel for facial angiofibroma"],
    tldr: "The raised red bumps that tuberous sclerosis causes across the nose and cheeks can now be treated with a gel rubbed in twice a day, rather than only with surgery or laser. A randomised trial showed the bumps got smaller and less red, and the medicine stays mostly in the skin.",
    summary: "Facial angiofibromas appear in childhood, keep growing, bleed when knocked and are on the part of the body a person cannot cover. They were recorded in 57.3 per cent of the 2,093 people enrolled in the TOSCA registry. The recommendation tables reproduced by Annear 2019 say that \"rapidly changing, disfiguring, or symptomatic TSC-associated skin lesions should be treated as appropriate for the lesion and clinical context, using approaches such as surgical excision, laser(s), or possibly topical mTOR inhibitor\", and that facial angiofibromas \"respond to systemic or topical mTOR inhibitor; which can prevent more severe disease later if started early\".\n\nSince 22 March 2022 there has been an approved product in the US: sirolimus topical gel 0.2 per cent, for facial angiofibroma associated with tuberous sclerosis in adults and children aged 6 and over. It is the only approved treatment for a skin feature of this disease. The trial behind it, and the two different response rates its investigators and its blinded photographic committee reported, are on the product's own record.\n\nWhat the gel does not do is settle the question of when to start. The one source read in this round that addresses prevention rather than treatment is a small Japanese report suggesting early treatment may diminish angiofibromas and prevent recurrence in children, and a single small study is not evidence that early treatment prevents them. Laser and surgical excision remain in use, and the choice between them and the gel depends on the lesions.",
    drugs: ["sirolimus-topical-gel", "sirolimus", "everolimus"],
    terms: [TSC, "tsc-mtor-inhibitor-therapy"],
    trials: ["tsc-trial-sirolimus-gel-angiofibroma"],
    companies: ["nobelpharma"],
    targets: ["mtor"],
    notes: [
      "A reader looking for this treatment will meet sellers of unlicensed compounded sirolimus creams. The approved gel is a specific product at a specific strength with a trial behind it; a compounded preparation is not the same thing and has not been tested in the same way.",
    ],
    links: [
      DAILYMED("FDA label: Hyftor (sirolimus topical gel) 0.2% prescribing information", "HYFTOR"),
      DOI("Wataya-Kaneda, JAMA Dermatology 2018: sirolimus gel versus placebo for facial angiofibromas in tuberous sclerosis complex", "10.1001/jamadermatol.2018.1408"),
      DOI("Okanishi, Frontiers in Medicine 2020: early sirolimus gel treatment may diminish angiofibromas and prevent angiofibroma recurrence in children with tuberous sclerosis complex", "10.3389/fmed.2020.00001"),
      ANNEAR_2019, TOSCA_BASELINE,
    ],
  }),

  term({
    id: "tsc-infantile-spasms-treatment", name: "Infantile spasms in tuberous sclerosis complex, and how they are treated", category: "Clinical",
    aka: ["epileptic spasms in TSC", "West syndrome in tuberous sclerosis", "infantile spasms in TSC"],
    tldr: "Infantile spasms are brief clusters of stiffening and jerking in a baby, often mistaken for colic or reflux, and they are one of the commonest first signs of tuberous sclerosis. Vigabatrin is the recommended first treatment, works better in this condition than in other causes, and needs eyesight checks because it can damage side vision.",
    summary: "Epilepsy was reported in 83.5 per cent of the 2,093 people in the TOSCA registry, and in 78 per cent of those with epilepsy it was diagnosed at or before the age of two. Infantile spasms are a large part of that: brief symmetrical contractions of the neck, trunk and limbs, usually in clusters on waking, with a characteristic electroencephalogram.\n\nThe management recommendation is short and unusually definite. In the tables reproduced by Annear 2019: \"Vigabatrin is the recommended first-line therapy for infantile spasms. ACTH can be used if treatment with vigabatrin is unsuccessful. Anticonvulsant therapy of other seizure types in TSC should generally follow that of other epilepsies.\" The same document also tells clinicians, at the point of diagnosis, to \"educate parents to recognize infantile spasms, even if none have occurred at time of first diagnosis\", which is the only instruction in the whole schedule aimed at the family rather than the service.\n\nThe TOSCA epilepsy substudy, 162 people from nine countries, found that 73.2 per cent of those with infantile spasms were started on a single medicine, that vigabatrin was first line in 45 per cent of them, and that treatment response improved over the decades while the use of steroids fell. It also found that in people whose tuberous sclerosis was already diagnosed before seizures began, an electroencephalogram had been done before the first seizure in only 12.5 per cent of those who went on to have infantile spasms, which is the gap preventive treatment is meant to close.\n\nVigabatrin's cost is its boxed warning for permanent loss of peripheral vision, which is why the label tells clinicians to withdraw it within two to four weeks in infantile spasms if there is no substantial benefit, and to check vision at baseline, every three months, and after stopping.",
    drugs: ["vigabatrin"],
    terms: [TSC, "tsc-preventive-antiseizure-treatment", "tsc-antiseizure-medicines", "tsc-specialist-clinics"],
    trials: ["epistop", "prevent-tsc", "virap"],
    related: ["tsc-registry-tosca"],
    notes: [
      "Spasms are frequently mistaken at first for colic, reflux or a startle, and a delay in recognising them is a delay in treatment. That is why the consensus tells services to teach parents the signs before any have occurred.",
      "Adrenocorticotropic hormone, written ACTH, is the second-line option in the recommendation quoted above.",
    ],
    links: [ANNEAR_2019, NORTHRUP_2021, TOSCA_EPILEPSY, TOSCA_BASELINE, DAILYMED("FDA label: Sabril (vigabatrin) prescribing information", "SABRIL")],
  }),

  term({
    id: "tsc-preventive-antiseizure-treatment", name: "Treating before the first seizure in tuberous sclerosis complex", category: "Clinical",
    aka: ["preventive antiepileptic treatment in TSC", "preventative vigabatrin", "EEG-guided treatment in TSC"],
    tldr: "Because most babies with tuberous sclerosis go on to have epilepsy, two trials tested starting medicine when the brain trace first turns abnormal but before any seizure happens. One found that it delayed and reduced epilepsy; the other found no benefit to thinking and learning at two years. Both agreed it reduced infantile spasms.",
    summary: "This is the most genuinely open question in the treatment of this disease, and the honest answer is that two randomised trials asked nearly the same question and came to different conclusions.\n\nEPISTOP followed 94 infants with tuberous sclerosis and no history of seizures with monthly video electroencephalography and gave vigabatrin either conventionally, after the first electrographic or clinical seizure, or preventively, as soon as epileptiform changes appeared. Epileptiform changes were identified before seizures in 54 infants, 27 of whom were randomised and 27 allocated by site. Time to the first clinical seizure was longer with preventive treatment: 364 days against 124 in the randomised part and 426 against 106 in the open-label part. At 24 months the pooled analysis found preventive treatment reduced the risk of clinical seizures (odds ratio 0.21, p equals 0.032), of drug-resistant epilepsy (odds ratio 0.23, p equals 0.022) and of infantile spasms (odds ratio 0, p less than 0.001), with no adverse events attributed to preventive treatment.\n\nPREVeNT enrolled 84 infants and randomised 56 to vigabatrin at the first epileptiform electroencephalogram or to placebo, with the cognitive score at 24 months as its primary endpoint. That score was similar in the two groups. So were overall epilepsy incidence, drug-resistant epilepsy at 24 months, time to first seizure after randomisation and the other developmental outcomes. The one difference was that infantile spasms were less frequent and later in the vigabatrin group. Nineteen of the 27 children assigned placebo moved to open-label vigabatrin, a median of 44 days after randomisation.\n\nThe two trials measured different things. EPISTOP's primary endpoint was time to the first clinical seizure, which preventive treatment changed; PREVeNT's was the cognitive score at two years, which it did not. Read together they say that treating at the first abnormal trace delays seizures and reduces infantile spasms, and that it has not been shown to improve thinking and learning by the age of two. Both findings are needed to make the decision, and both sit against vigabatrin's risk of permanent loss of peripheral vision.\n\nTwo trials are still running. RaRE-TS is testing rapamycin against placebo in drug-resistant epilepsy in this condition, and ViRap compares vigabatrin with rapamycin for preventing seizures in infants, both run in Poland by the group that ran EPISTOP.",
    drugs: ["vigabatrin", "sirolimus"],
    terms: [TSC, "tsc-infantile-spasms-treatment", "tsc-antiseizure-medicines"],
    trials: ["epistop", "prevent-tsc", "virap", "rare-ts"],
    notes: [
      "Preventive treatment requires a diagnosis before the first seizure, which in practice means a baby found through a cardiac rhabdomyoma on a scan before birth or a family history, plus a service willing to do serial electroencephalography. Where that pathway does not exist, the question does not arise.",
      "Neither trial was large. EPISTOP randomised 27 infants in its randomised part and PREVeNT randomised 56; the confidence intervals are wide and the difference between them may be the endpoint rather than the treatment.",
    ],
    links: [
      DOI("Kotulska, Annals of Neurology 2021: prevention of epilepsy in infants with tuberous sclerosis complex in the EPISTOP trial", "10.1002/ana.25956"),
      DOI("Bebin, Annals of Neurology 2024: early treatment with vigabatrin does not decrease focal seizures or improve cognition in tuberous sclerosis complex, the PREVeNT trial", "10.1002/ana.26778"),
      TOSCA_EPILEPSY, NORTHRUP_2021,
    ],
  }),

  term({
    id: "tsc-cannabidiol-seizures", name: "Cannabidiol for the seizures of tuberous sclerosis complex", category: "Treatment jargon",
    aka: ["CBD for TSC seizures", "Epidiolex in TSC", "Epidyolex in tuberous sclerosis"],
    tldr: "A prescription cannabidiol liquid, added to the seizure medicines a person already takes, cut seizures by about 30 per cent more than placebo in its trial in tuberous sclerosis. It is not the same as cannabidiol sold in shops, it needs liver blood tests, and it can raise the level of everolimus in the blood.",
    summary: "GWPCARE6 is the trial that put tuberous sclerosis on the cannabidiol label. It randomised 224 people aged 1 to 65 with medication-resistant epilepsy, median age 11.4 years, at 46 sites in six countries, to cannabidiol at 25 or 50 mg/kg a day or matched placebo for 16 weeks on top of their existing medicines. Reduction in the seizure type that was the primary endpoint was 48.6 per cent at the lower dose, 47.5 per cent at the higher and 26.5 per cent on placebo; the reductions against placebo were 30.1 per cent (p less than 0.001) and 28.5 per cent. The trial's own conclusion names the dose: \"the 25-mg/kg/day dosage had a better safety profile than the 50-mg/kg/day dosage\". The label's recommended maintenance dose for this condition is that lower one.\n\nThe trial was published with the note that efficacy \"appears not yet to have been established in conditions with primarily focal seizures, such as tuberous sclerosis complex (TSC)\" before this result, which is what it changed.\n\nThree practical points matter to someone taking it. Liver transaminases rose above three times the upper limit of normal in 12 per cent on the tuberous sclerosis dose against 1 per cent on placebo, so blood tests are taken before starting and during treatment. Diarrhoea and drowsiness were the commonest side effects and both were worse at the higher dose. And the label advises a lower starting dose of oral everolimus when the two are given together, which in this disease is a combination a person may well be on.\n\nThe approved medicine is a pharmaceutical-grade oral solution with a marketing authorisation, not a cannabidiol product bought over a counter. Nothing in this trial applies to an unlicensed product of unknown content.",
    drugs: ["cannabidiol", "everolimus"],
    terms: [TSC, "tsc-antiseizure-medicines"],
    trials: ["gwpcare6"],
    companies: ["jazz"],
    notes: [
      "Two further Jazz studies are recorded on the registry: a terminated phase 3 in children (NCT04485104, 3 patients) and an active phase 4 study of chronic liver injury in people taking the product (NCT05044819).",
      "An independent trial of a full-spectrum cannabis extract in refractory epilepsy in this condition, NCT07403266, is recruiting in Brazil; it is a different product from the approved oral solution and its result is not known.",
    ],
    links: [
      DOI("Thiele, JAMA Neurology 2021: add-on cannabidiol for drug-resistant seizures in tuberous sclerosis complex, a placebo-controlled randomised clinical trial (GWPCARE6)", "10.1001/jamaneurol.2020.4607"),
      DAILYMED("FDA label: Epidiolex (cannabidiol) oral solution prescribing information", "EPIDIOLEX"),
      { label: "EMA: Epidyolex (cannabidiol) medicine page", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/epidyolex" },
      CT("NCT02544763"),
    ],
  }),

  term({
    id: "tsc-antiseizure-medicines", name: "Antiseizure medicines used in tuberous sclerosis complex", category: "Clinical",
    aka: ["antiepileptic drugs in TSC", "AEDs in tuberous sclerosis", "seizure medicines in TSC"],
    tldr: "Three medicines have evidence specific to tuberous sclerosis: vigabatrin for infantile spasms, everolimus added to other treatment for focal seizures, and prescription cannabidiol. For every other seizure type the consensus says to treat as you would any epilepsy, and about a third to two-fifths of people stay drug-resistant.",
    summary: "The consensus recommendation on the rest of the medicines is one sentence, and it is worth reading for what it does not claim: \"Anticonvulsant therapy of other seizure types in TSC should generally follow that of other epilepsies.\" Only three treatments have evidence specific to this disease.\n\nVigabatrin is first line for infantile spasms, with adrenocorticotropic hormone if it fails. Everolimus is approved in the US as adjunctive treatment for TSC-associated partial-onset seizures in people aged 2 and over, on the strength of EXIST-3. Cannabidiol oral solution is approved for seizures associated with tuberous sclerosis in people aged 1 and over, on the strength of GWPCARE6. Both approved add-ons were tested on top of existing medicines, not instead of them.\n\nThe TOSCA registry's epilepsy substudy describes what is actually prescribed. Vigabatrin was the most commonly used antiseizure medicine across the cohort. Most people were started on one medicine at the onset of epilepsy, 73.2 per cent of those with infantile spasms and 74.5 per cent of those with focal seizures, and changes of the first medicine were commonly recorded for inadequate effect. Drug resistance among people with focal seizures was reported at between 32.5 and 43.3 per cent and did not improve across the decades the registry covered, which is the measured reason the authors wrote that there is \"still a need for improving therapies in focal seizures\".\n\nWhat comes next is in trials rather than in clinics. RESTOR-1 is testing AV078, a selective mTORC1 inhibitor, as an add-on in refractory epilepsy in this condition. RaRE-TS is testing rapamycin against placebo. A phase 1 and 2 study of paxalisib is running in focal cortical dysplasia type II and related conditions.",
    drugs: ["vigabatrin", "cannabidiol", "everolimus", "sirolimus"],
    terms: [TSC, "tsc-infantile-spasms-treatment", "tsc-cannabidiol-seizures", "tsc-mtor-inhibitor-therapy", "tsc-epilepsy-surgery", "tsc-ketogenic-diet", "tsc-vagus-nerve-stimulation"],
    trials: ["exist-3", "gwpcare6", "restor-1", "rare-ts"],
    related: ["tsc-registry-tosca", "tsc-registry-natural-history-database"],
    notes: [
      "The phrase \"drug-resistant epilepsy\" means seizures continuing despite adequate trials of two tolerated and appropriately chosen medicines. It is the point at which surgery, the ketogenic diet and nerve stimulation come into the conversation.",
      "Interactions matter more here than in most epilepsy, because everolimus and sirolimus are metabolised through CYP3A4 and several antiseizure medicines induce it. The cannabidiol label advises a lower starting dose of oral everolimus when the two are combined.",
    ],
    links: [ANNEAR_2019, TOSCA_EPILEPSY, NORTHRUP_2021, DOI("French, Lancet 2016: adjunctive everolimus for treatment-resistant focal-onset seizures in tuberous sclerosis (EXIST-3)", "10.1016/s0140-6736(16)31419-2")],
  }),

  term({
    id: "tsc-epilepsy-surgery", name: "Epilepsy surgery in tuberous sclerosis complex", category: "Procedures",
    aka: ["tuberectomy", "resective epilepsy surgery in TSC", "surgery for TSC epilepsy"],
    tldr: "When seizures do not respond to medicines and they are coming from one identifiable tuber, an operation to remove it can stop or greatly reduce them. The best results in a large American study followed removal of a single tuber or a lobe, and the results across ordinary centres were less good than those reported from specialist ones.",
    summary: "The consensus recommendation is that \"epilepsy surgery should be considered for medically refractory TSC patients, but special consideration should be given to children at younger ages experiencing neurological regression\", and that it \"is best if performed at epilepsy centers with experience and expertise in TSC\". The difficulty is particular to this disease: there are usually many tubers and the task is to show that one of them is generating the seizures.\n\nThe largest real-world description found in this round comes from the TSC Alliance's own natural history database. Of 2,059 people, 229 (13 per cent) had epilepsy surgery, at a mean age of 7.3 years. The operations were mostly tuberectomy or sublobar resection (44 per cent) and lobectomy or multilobar resection (40 per cent). At a mean follow-up of 6.8 years, outcomes were good in 41 per cent, moderate in 24 per cent and poor in 35 per cent. Compared with corpus callosotomy, a palliative operation, tuberectomy or sublobar resection was associated with good outcomes (odds ratio 11.58) as was lobectomy or multilobar resection (odds ratio 5.99), and medicine reduction afterwards was greatest after tuberectomy.\n\nThe same study found that most of these operations in the United States were done without positron emission tomography (24 per cent), single-photon emission computed tomography (20 per cent) or magnetoencephalography (29 per cent), and that invasive long-term video electroencephalography was used in 29 per cent. Its authors state plainly that \"lower rates of 'good' seizure outcomes were observed in this real-world study when compared with previously published outcomes from tertiary care epilepsy centers\". That gap between what specialist series report and what a national database records is the reason the consensus names experience as part of the recommendation.\n\nIn the TOSCA registry, use of surgery, the ketogenic diet and vagus nerve stimulation \"remained low\" across the decades covered.",
    terms: [TSC, "tsc-antiseizure-medicines", "tsc-ketogenic-diet", "tsc-vagus-nerve-stimulation", "tsc-specialist-clinics"],
    related: ["tsc-registry-natural-history-database"],
    notes: [
      "Corpus callosotomy appears in the comparison above as a palliative operation: it aims to reduce falls and the spread of seizures rather than to stop them.",
      "A referral for assessment is not a commitment to an operation. The assessment itself is what establishes whether one tuber can be shown to be the source.",
    ],
    links: [
      DOI("Gupta, Pediatric Neurology 2025: epilepsy surgery in tuberous sclerosis complex, a TSC Natural History Database study", "10.1016/j.pediatrneurol.2025.07.004"),
      ANNEAR_2019, TOSCA_EPILEPSY, NORTHRUP_2021,
    ],
  }),

  term({
    id: "tsc-ketogenic-diet", name: "The ketogenic diet for the epilepsy of tuberous sclerosis complex", category: "Nutrition & lifestyle",
    aka: ["ketogenic diet in TSC", "dietary therapy for TSC epilepsy"],
    tldr: "The ketogenic diet is a strict high-fat, very low-carbohydrate diet, supervised by a dietitian, that is used when seizures do not respond to medicines. The evidence in tuberous sclerosis is one small series of twelve children, in which ten had their seizures at least halved, and registries show the diet is rarely used.",
    summary: "The evidence here is thin and is graded as thin. The only study found in this round that reports ketogenic diet outcomes specifically in this disease is a retrospective series of 12 children with intractable epilepsy treated at one hospital between 2008 and 2015. They had already failed a mean of 4.8 medicines and nine had a history of infantile spasms. Three months after starting the diet, 10 of the 12 (83.3 per cent) had more than a 50 per cent reduction in seizures, and 7 (58.3 per cent) showed improvements in thinking and behaviour as reported by parents and carers. The mean duration of dietary therapy was about 15 months, and half the children eventually had epilepsy surgery for persisting or returning seizures.\n\nTwelve children at one centre, looked at afterwards rather than randomised, is a signal and not a result. There is no randomised trial of the ketogenic diet in this condition. Its place is as one of the options once medicines have failed, alongside surgical assessment and nerve stimulation, and the TOSCA registry found that its use, like that of surgery and vagus nerve stimulation, \"remained low\".\n\nIt is a medical treatment and not a lifestyle choice: it is started and monitored by a service with a specialist dietitian, because the diet has to be calculated, supplemented and withdrawn properly.",
    terms: [TSC, "tsc-antiseizure-medicines", "tsc-epilepsy-surgery", "tsc-vagus-nerve-stimulation"],
    tags: ["evidence:weak"],
    notes: [
      "Graded weak deliberately. A reader who finds nothing here will find a diet plan sold to them instead, so the single small series is recorded with its size stated rather than left out.",
    ],
    links: [
      DOI("Park, Journal of Epilepsy Research 2017: ketogenic diet for the management of epilepsy associated with tuberous sclerosis complex in children (12 children, retrospective)", "10.14581/jer.17008"),
      TOSCA_EPILEPSY,
    ],
  }),

  term({
    id: "tsc-vagus-nerve-stimulation", name: "Vagus nerve stimulation for the epilepsy of tuberous sclerosis complex", category: "Procedures",
    aka: ["VNS in TSC", "vagal nerve stimulation for TSC epilepsy"],
    tldr: "Vagus nerve stimulation is a small implanted device that sends regular pulses to a nerve in the neck, used when seizures resist medicines and no single tuber can be found to remove. In a Chinese study of seventy people, two-thirds to three-quarters of those who had the device responded, against about a third on medicines alone.",
    summary: "Vagus nerve stimulation is the option for someone whose seizures resist medicines and in whom no removable source can be identified, which in this disease is common because there are usually many tubers.\n\nThe largest comparison found in this round is a prospective cohort study across several Chinese epilepsy centres between December 2019 and July 2024. Seventy people with drug-resistant epilepsy from this condition, all judged to have no resectable tuber and ineligible for resective surgery, were followed for up to three years; 20 received the device and 50 continued on medicines alone, by actual treatment received rather than by randomisation. Response rates were 65 to 75 per cent in the stimulation group against 31 to 36 per cent in the medicine group at one, two and three years, with relative risks of response of 1.81 (95 per cent confidence interval 1.22 to 2.67), 2.21 (1.42 to 3.44) and 2.42 (1.49 to 3.93). Medicine use fell, and intelligence quotient and quality of life improved at two years. The device was tolerated with mild surgical complications and no permanent adverse events reported.\n\nThe study's own authors say what its design cannot settle: \"future randomized controlled trials are warranted to further validate these results\". Patients were grouped by the treatment they actually had, so the people who chose or were offered a device may differ from those who did not.\n\nIn the TOSCA registry, use of vagus nerve stimulation \"remained low\" across the decades it covered, alongside surgery and the ketogenic diet.",
    terms: [TSC, "tsc-antiseizure-medicines", "tsc-epilepsy-surgery", "tsc-ketogenic-diet"],
    tags: ["evidence:moderate"],
    links: [
      DOI("Liu, Epilepsia 2026: vagus nerve stimulation for tuberous sclerosis complex-related drug-resistant epilepsy, a prospective cohort study", "10.1002/epi.70350"),
      TOSCA_EPILEPSY,
    ],
  }),

  term({
    id: "tsc-angiomyolipoma-treatment", name: "Treating the kidney angiomyolipomas of tuberous sclerosis complex", category: "Procedures",
    aka: ["embolisation for angiomyolipoma", "nephrectomy in TSC", "renal AML treatment in TSC"],
    tldr: "Angiomyolipomas are benign kidney growths that can bleed heavily once they pass about four centimetres. A growing one over three centimetres is treated first with mTOR inhibitor tablets; one that is bleeding is treated by blocking its blood supply through a catheter, and removing the kidney is avoided where possible because kidney disease is what shortens adult lives in this condition.",
    summary: "Renal angiomyolipomas were recorded in 47.2 per cent of the 2,093 people at TOSCA baseline, and the UK consensus states that they occur in about 80 per cent of patients and that kidney disease is the leading cause of death in adults with this condition. That is the frame for every decision below: the aim is to prevent bleeding and to keep kidney tissue.\n\nThe recommendation tables reproduced by Annear 2019 give two different answers for two different situations. For bleeding: \"first-line therapy for renal AMLs presenting with acute hemorrhage is embolization followed by corticosteroids, with nephrectomy to be avoided if possible.\" Embolisation is done through a catheter threaded into the artery feeding the tumour, which is then blocked; the corticosteroids are for the post-embolisation syndrome that follows. For a tumour that is growing but not bleeding: \"first-line therapy for asymptomatic, growing AMLs measuring larger than 3 cm in diameter is treatment with an mTOR inhibitor. Selective embolization or kidney-sparing resection are acceptable second-line therapy for asymptomatic AMLs.\"\n\nThat first-line place for a tablet is recent and it rests on EXIST-2, which shrank target angiomyolipomas by at least half in 42 per cent of patients against none on placebo and led to everolimus being approved for \"adults with renal angiomyolipoma and tuberous sclerosis complex (TSC), not requiring immediate surgery\". The 2025 AACR paediatric update notes that most guidelines treat angiomyolipomas only when they are larger than 3 cm.\n\nThe ordering matters to a reader because it is the opposite of the intuition that a growth should be cut out. Removing a kidney in a disease that affects both kidneys for life spends something that cannot be got back, which is why nephrectomy sits last.",
    drugs: ["everolimus", "sirolimus"],
    terms: [TSC, "tsc-mtor-inhibitor-therapy", "nephrectomy", "tsc-specialist-clinics"],
    trials: ["exist-2"],
    cancers: ["rcc", "pecoma"],
    targets: ["mtor"],
    notes: [
      "An angiomyolipoma is benign. The reason it is treated is bleeding, not cancer, although this condition does also carry a raised risk of renal cell carcinoma, which other records in this round cover.",
      "Post-embolisation syndrome, the pain and fever that follow the procedure, is what the corticosteroids in the recommendation are for.",
    ],
    links: [
      ANNEAR_2019, NORTHRUP_2021, TOSCA_BASELINE,
      DOI("Bissler, Lancet 2013: everolimus for angiomyolipoma in tuberous sclerosis complex or sporadic lymphangioleiomyomatosis (EXIST-2)", "10.1016/s0140-6736(12)61767-x"),
      DOI("Kingswood, Frontiers in Neurology 2020: renal manifestations of tuberous sclerosis complex, final analysis of the TOSCA study", "10.3389/fneur.2020.00972"),
      DAILYMED("FDA label: Afinitor (everolimus) prescribing information, indication 1.4", "AFINITOR"),
    ],
  }),

  term({
    id: "tsc-specialist-clinics", name: "Specialist tuberous sclerosis clinics and coordinated care", category: "Clinic basics",
    aka: ["TSC clinic", "TSC centre of excellence", "coordinated care in TSC"],
    tldr: "Tuberous sclerosis affects the brain, kidneys, lungs, heart, skin and eyes, so care means many specialties over a lifetime rather than one doctor. Specialist clinics bring them together, the patient organisations publish directories of where they are, and both the UK and US organisations say most people are not seen in one.",
    summary: "The case for a specialist clinic is arithmetic. The UK consensus lists the services involved in this one condition: primary care, paediatrics, genetics, diagnostic and interventional radiology, surgery, cardiology, respiratory medicine, nephrology, dermatology, neurology and paediatric neurology, neurosurgery, oncology, fetal medicine, urology, ophthalmology, psychiatry, psychology and learning disability psychiatry. Nobody coordinates that by accident.\n\nIn the UK the same document records 16 centres hosting specialist clinics, notes that \"most UK TSC patients are not currently managed within them\", and that the clinics \"have often been founded by enthusiastic clinicians but are frequently inadequately funded\". It states that about 1,000 UK families are known to the Tuberous Sclerosis Association and that a similar number, usually the same families, attend specialist clinics, so for everyone else the quality of care is not known. It also records that no national service specification existed for this condition at the time of writing, unlike cystic fibrosis or inherited metabolic disorders, and that the clinic in Northern Ireland has run since 1995. Its authors wrote it as a proposal for a commissioned model of care, not a description of one.\n\nIn the United States the TSC Alliance operates a designation scheme rather than a service: it offers \"TSC Clinic\" and \"TSC Center of Excellence\" designations and, from 2025, an \"Affiliated Providers\" designation for clinicians outside a designated clinic who treat patients in line with consensus guidelines in their own specialty. The Alliance states on the same page that it \"does not accredit any TSC Clinic or TSC Center of Excellence\" and \"does not directly provide or guide any clinical care\", and that the designation \"does not constitute a recommendation or endorsement of any provider of medical care\". It publishes current standards, structure and expertise requirements and standard-of-care metrics for the designation, and runs an experience-of-care survey for people who attend.\n\nThe 2025 AACR paediatric surveillance update recommends referral to a specialist centre for this condition. The practical point for a reader is that the referral is the thing to ask for, and that both organisations publish a directory.",
    terms: [TSC, "tsc-mtor-inhibitor-therapy", "tsc-epilepsy-surgery", "tsc-angiomyolipoma-treatment"],
    companies: ["tsc-alliance", "tuberous-sclerosis-association"],
    institutions: ["cincinnati-childrens-cancer", "great-ormond-street", "st-georges-hospital-london"],
    related: ["tsc-registry-alliance-clinic-directory", "tsc-registry-uk-nhs-clinic-directory", "tsc-registry-natural-history-database"],
    notes: [
      "The three institutions linked here already have records in this corpus and each is named in a source read for this round: Cincinnati Children's and Massachusetts General are sites of the TSC Alliance natural history database, and Great Ormond Street and St George's are among the UK trusts whose clinicians wrote the UK coordinated-care consensus. They are examples rather than a ranking, and no institution record in this corpus records a TSC designation, because there is no field for one.",
      "Transition from paediatric to adult services is named in the UK consensus as particularly difficult in the absence of a systematic service. It is a reasonable thing for a family to ask about years before it happens.",
    ],
    links: [
      ANNEAR_2019,
      { label: "TSC Alliance: TSC clinics, centres of excellence and affiliated providers", url: "https://www.tscalliance.org/find-support/tsc-clinics/" },
      DOI("Clinical Cancer Research 2025: paediatric surveillance for PTEN hamartoma tumour syndrome, DICER1 and tuberous sclerosis complex (AACR update)", "10.1158/1078-0432.ccr-24-1947"),
      NORTHRUP_2021,
    ],
  }),
];

// ===================================================================================================
// TRIALS
// Every NCT number below was resolved through the ClinicalTrials.gov API v2 and every result figure
// read from the primary publication's abstract in Europe PMC.
// ===================================================================================================

export const tscCareTrials: TrialInput[] = [
  trial({
    id: "exist-1", name: "EXIST-1", aka: ["EXIST-1", "CRAD001M2301"], nct: "NCT00789828",
    phase: "3", design: "superiority", status: "positive", sponsor: "Novartis Pharmaceuticals",
    setting: "Patients aged 0 to 65 with a definite diagnosis of tuberous sclerosis complex and at least one subependymal giant cell astrocytoma of 1 cm or greater, with serial growth, a new lesion of 1 cm or greater, or new or worsening hydrocephalus",
    started: "2009-08", yearReported: 2013, enrolled: 117,
    result: "27 of 78 patients on everolimus (35 per cent) had at least a 50 per cent reduction in the volume of their subependymal giant cell astrocytomas, against none of 39 on placebo (difference 35 per cent, 95 per cent confidence interval 15 to 52, p less than 0.0001). Adverse events were mostly grade 1 or 2 and nobody stopped treatment because of them; the commonest were mouth ulceration (32 per cent against 5 per cent) and stomatitis (31 per cent against 21 per cent).",
    tldr: "The trial that showed tablets can shrink the brain tumours of tuberous sclerosis: everolimus halved the volume of a subependymal giant cell astrocytoma in about a third of patients, and placebo did so in none.",
    summary: "A double-blind, placebo-controlled phase 3 trial at 24 centres in Australia, Belgium, Canada, Germany, the UK, Italy, the Netherlands, Poland, the Russian Federation and the USA. Patients were randomised 2:1 to oral everolimus 4.5 mg per square metre a day, titrated to a blood trough concentration of 5 to 15 ng/mL, or placebo. The primary endpoint was the proportion with a confirmed response, meaning a reduction of at least 50 per cent in the target volume of the astrocytomas, analysed by intention to treat.\n\nThe result supported the first of everolimus's tuberous sclerosis indications. The FDA's accelerated-approval tables record the astrocytoma indication granted on 29 October 2010, before this trial reported, and converted to full approval on 29 January 2016.",
    outcomes: [{
      endpoint: "At least 50 per cent reduction in target subependymal giant cell astrocytoma volume (confirmed response)",
      primary: true, unit: "per cent of patients",
      arms: [{ name: "Everolimus", n: 78, value: 35 }, { name: "Placebo", n: 39, value: 0 }],
      p: "<0.0001", source: "https://doi.org/10.1016/s0140-6736(12)61134-9",
    }],
    drugs: ["everolimus"], targets: ["mtor", "tsc1", "tsc2"], companies: ["novartis"],
    terms: [TSC, "tsc-mtor-inhibitor-therapy"],
    links: [CT("NCT00789828"), DOI("Franz, Lancet 2013: efficacy and safety of everolimus for subependymal giant cell astrocytomas associated with tuberous sclerosis complex (EXIST-1)", "10.1016/s0140-6736(12)61134-9"), FDA_ACCELERATED],
  }),

  trial({
    id: "exist-2", name: "EXIST-2", aka: ["EXIST-2", "CRAD001M2302"], nct: "NCT00790400",
    phase: "3", design: "superiority", status: "positive", sponsor: "Novartis Pharmaceuticals",
    setting: "Patients aged 18 and over with a definite diagnosis of tuberous sclerosis complex or sporadic lymphangioleiomyomatosis and at least one angiomyolipoma of 3 cm or more in its longest diameter on radiological assessment",
    started: "2009-04", yearReported: 2013, enrolled: 118,
    result: "The angiomyolipoma response rate, a reduction of at least 50 per cent in total target volume, was 42 per cent (33 of 79, 95 per cent confidence interval 31 to 53) on everolimus and 0 per cent (0 of 39, 0 to 9) on placebo; the difference was 42 per cent (24 to 58), p less than 0.0001. The commonest adverse events on everolimus were stomatitis (48 per cent against 8 per cent), nasopharyngitis (24 per cent against 31 per cent) and acne-like skin lesions (22 per cent against 5 per cent).",
    tldr: "The trial that made a tablet the first treatment for a growing kidney angiomyolipoma: everolimus shrank these growths by at least half in 42 per cent of adults, and placebo in none.",
    summary: "A double-blind, placebo-controlled phase 3 trial of 118 patients, median age 31, at 24 centres in 11 countries, randomised 2:1 to oral everolimus 10 mg a day or placebo. Nine patients on placebo discontinued for disease progression against none for that reason on everolimus.\n\nThis result is why the recommendation tables now put an mTOR inhibitor first for an asymptomatic growing angiomyolipoma larger than 3 cm, ahead of embolisation and kidney-sparing surgery. The FDA's accelerated-approval tables record the angiomyolipoma indication granted on 26 April 2012 and converted to full approval on 18 February 2016.",
    outcomes: [{
      endpoint: "At least 50 per cent reduction in total target angiomyolipoma volume (confirmed response)",
      primary: true, unit: "per cent of patients",
      arms: [{ name: "Everolimus", n: 79, value: 42, note: "33 of 79; 95 per cent confidence interval 31 to 53" }, { name: "Placebo", n: 39, value: 0, note: "0 of 39; 95 per cent confidence interval 0 to 9" }],
      p: "<0.0001", source: "https://doi.org/10.1016/s0140-6736(12)61767-x",
    }],
    drugs: ["everolimus"], targets: ["mtor", "tsc1", "tsc2"], companies: ["novartis"],
    terms: [TSC, "tsc-mtor-inhibitor-therapy", "tsc-angiomyolipoma-treatment"],
    cancers: ["rcc"],
    links: [CT("NCT00790400"), DOI("Bissler, Lancet 2013: everolimus for angiomyolipoma associated with tuberous sclerosis complex or sporadic lymphangioleiomyomatosis (EXIST-2)", "10.1016/s0140-6736(12)61767-x"), FDA_ACCELERATED],
  }),

  trial({
    id: "exist-3", name: "EXIST-3", aka: ["EXIST-3", "CRAD001M2304"], nct: "NCT01713946",
    phase: "3", design: "superiority", status: "positive", sponsor: "Novartis Pharmaceuticals",
    setting: "Patients aged 2 to 65 with tuberous sclerosis complex and treatment-resistant focal-onset seizures, at least 16 in an 8-week baseline, already taking one to three antiepileptic drugs; 99 centres in 25 countries",
    started: "2013-04-29", startedType: "actual", yearReported: 2016, enrolled: 366,
    result: "At least a 50 per cent reduction in seizure frequency was reached by 15.1 per cent on placebo (18 patients, 95 per cent confidence interval 9.2 to 22.8), 28.2 per cent on low-exposure everolimus (33 patients, 20.3 to 37.3, p equals 0.0077) and 40.0 per cent on high-exposure everolimus (52 patients, 31.5 to 49.0, p less than 0.0001). Median percentage reduction in seizure frequency was 14.9 per cent, 29.3 per cent and 39.6 per cent. Grade 3 or 4 adverse events occurred in 11 per cent, 18 per cent and 24 per cent.",
    tldr: "The trial that turned a tumour drug into a seizure drug: adding everolimus to existing medicines halved seizures in 40 per cent of people with treatment-resistant focal seizures from tuberous sclerosis, against 15 per cent on placebo, with more side effects at the higher blood level.",
    summary: "A phase 3, randomised, double-blind, placebo-controlled study comparing two target blood trough concentrations of everolimus, 3 to 7 ng/mL (low exposure) and 9 to 15 ng/mL (high exposure), with placebo, added to existing treatment. 366 patients were randomised 1:1:1 between 3 July 2013 and 29 May 2015, stratified by age band, with a 6-week titration and a 12-week maintenance period. Patients or carers recorded seizures in a diary.\n\nThe dose-response across the two exposure ranges is what makes this trial unusual: more drug worked better and cost more in toxicity, and the label that followed dosed to a trough concentration rather than to a milligram amount. The result led to the US indication for Afinitor Disperz as adjunctive treatment of TSC-associated partial-onset seizures in patients aged 2 and over, approved as NDA 203985/S-13 and dated 10 April 2018 in Drugs@FDA.",
    outcomes: [
      {
        endpoint: "Response rate, at least 50 per cent reduction in seizure frequency during maintenance",
        primary: true, unit: "per cent of patients",
        arms: [{ name: "Placebo", n: 119, value: 15.1 }, { name: "Everolimus, trough 3 to 7 ng/mL", n: 117, value: 28.2, note: "p equals 0.0077 against placebo" }, { name: "Everolimus, trough 9 to 15 ng/mL", n: 130, value: 40.0, note: "p less than 0.0001 against placebo" }],
        source: "https://doi.org/10.1016/s0140-6736(16)31419-2",
      },
      {
        endpoint: "Median percentage reduction in seizure frequency",
        primary: true, unit: "per cent",
        arms: [{ name: "Placebo", n: 119, value: 14.9 }, { name: "Everolimus, trough 3 to 7 ng/mL", n: 117, value: 29.3, note: "p equals 0.0028 against placebo" }, { name: "Everolimus, trough 9 to 15 ng/mL", n: 130, value: 39.6, note: "p less than 0.0001 against placebo" }],
        source: "https://doi.org/10.1016/s0140-6736(16)31419-2",
      },
    ],
    drugs: ["everolimus"], targets: ["mtor", "tsc1", "tsc2"], companies: ["novartis"],
    terms: [TSC, "tsc-mtor-inhibitor-therapy", "tsc-antiseizure-medicines"],
    links: [
      CT("NCT01713946"),
      DOI("French, Lancet 2016: adjunctive everolimus therapy for treatment-resistant focal-onset seizures associated with tuberous sclerosis (EXIST-3)", "10.1016/s0140-6736(16)31419-2"),
      { label: "FDA approval letter: NDA 22334/S-40 and NDA 203985/S-13", url: "https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2018/022334Orig1s040,203985Orig1s013ltr.pdf" },
      DOI("Franz, Epilepsia 2018: everolimus dosing recommendations for tuberous sclerosis complex-associated refractory seizures", "10.1111/epi.14085"),
    ],
  }),

  trial({
    id: "gwpcare6", name: "GWPCARE6", aka: ["GWPCARE6", "GWEP1521"], nct: "NCT02544763",
    phase: "3", design: "superiority", status: "positive", sponsor: "Jazz Pharmaceuticals",
    setting: "Patients aged 1 to 65 with a clinical diagnosis of tuberous sclerosis complex and medication-resistant epilepsy, at least 8 TSC-associated seizures in a 4-week baseline with at least one seizure in at least 3 of the 4 weeks, already taking at least one antiepileptic medicine; 46 sites in Australia, Poland, Spain, the Netherlands, the UK and the USA",
    started: "2016-04-06", startedType: "actual", yearReported: 2021, enrolled: 224,
    result: "Reduction from baseline in the seizure type that was the primary endpoint was 48.6 per cent (95 per cent confidence interval 40.4 to 55.8) at 25 mg/kg a day, 47.5 per cent (39.0 to 54.8) at 50 mg/kg a day and 26.5 per cent (14.9 to 36.5) on placebo. The reduction against placebo was 30.1 per cent (13.9 to 43.3, p less than 0.001) for the lower dose and 28.5 per cent (11.9 to 42.0) for the higher. Diarrhoea and somnolence were commoner on cannabidiol and worse at the higher dose, and 28 patients on cannabidiol (18.9 per cent) had raised liver transaminases against none on placebo.",
    tldr: "The trial that added tuberous sclerosis to the cannabidiol label: a prescription cannabidiol liquid, on top of existing medicines, cut seizures by about 30 per cent more than placebo, and the lower of the two doses had the better safety profile.",
    summary: "A double-blind, placebo-controlled randomised clinical trial that enrolled between 6 April 2016 and 4 October 2018, with follow-up completed on 15 February 2019. Of 255 patients screened, 224 were randomised: 75 to 25 mg/kg a day, 73 to 50 mg/kg a day and 76 to placebo, for 16 weeks, and 201 completed treatment. Median age was 11.4 years and 41.5 per cent were female.\n\nThe trial was designed against a stated gap: efficacy of cannabidiol had been shown in Lennox-Gastaut and Dravet syndromes but \"appears not yet to have been established in conditions with primarily focal seizures, such as tuberous sclerosis complex (TSC)\". Its conclusion that the 25 mg/kg a day dose had the better safety profile is the dose the US label now recommends for this condition.",
    outcomes: [{
      endpoint: "Percentage reduction from baseline in TSC-associated seizures over the treatment period",
      primary: true, unit: "per cent reduction",
      arms: [{ name: "Placebo", n: 76, value: 26.5, note: "95 per cent confidence interval 14.9 to 36.5" }, { name: "Cannabidiol 25 mg/kg a day", n: 75, value: 48.6, note: "95 per cent confidence interval 40.4 to 55.8; 30.1 per cent reduction from placebo, p less than 0.001" }, { name: "Cannabidiol 50 mg/kg a day", n: 73, value: 47.5, note: "95 per cent confidence interval 39.0 to 54.8; 28.5 per cent reduction from placebo, nominal p equals 0.002" }],
      source: "https://doi.org/10.1001/jamaneurol.2020.4607",
    }],
    drugs: ["cannabidiol"], companies: ["jazz"],
    terms: [TSC, "tsc-cannabidiol-seizures", "tsc-antiseizure-medicines"],
    links: [CT("NCT02544763"), DOI("Thiele, JAMA Neurology 2021: add-on cannabidiol treatment for drug-resistant seizures in tuberous sclerosis complex (GWPCARE6)", "10.1001/jamaneurol.2020.4607"), CT("NCT02544750")],
  }),

  trial({
    id: "epistop", name: "EPISTOP", aka: ["EPISTOP"], nct: "NCT02098759",
    phase: "observational", design: "superiority", status: "positive", sponsor: "Sergiusz Jozwiak",
    setting: "Infants with tuberous sclerosis complex and no history of seizures, followed with monthly video electroencephalography from diagnosis to 2 years of age, at sites in Austria, Belgium, Czechia, France, Germany, Italy, the Netherlands and Poland",
    started: "2013-11", yearReported: 2021, enrolled: 94, enrolledBasis: "registered",
    enrolledNote: "The registry records an estimated enrolment of 100 and a study type of not-applicable phase. The publication reports 94 infants followed, of whom 54 developed epileptiform electroencephalographic changes before any seizure and were allocated to preventive or conventional vigabatrin: 27 by randomisation at six sites and 27 by fixed allocation at four sites.",
    result: "Time to the first clinical seizure was longer with preventive vigabatrin than with conventional treatment: 364 days (95 per cent confidence interval 223 to 535) against 124 days (33 to 149) in the randomised part, and 426 days (258 to 628) against 106 days (11 to 149) in the open-label part. At 24 months the pooled analysis found preventive treatment reduced the risk of clinical seizures (odds ratio 0.21, p equals 0.032), of drug-resistant epilepsy (odds ratio 0.23, p equals 0.022) and of infantile spasms (odds ratio 0, p less than 0.001). No adverse events were attributed to preventive treatment.",
    tldr: "The trial that showed treating a baby with tuberous sclerosis at the first abnormal brain trace, before any seizure, delayed the first seizure by about eight months and reduced drug-resistant epilepsy and infantile spasms.",
    summary: "A multicentre study with a randomised controlled part at six sites and a fixed-allocation open-label part at four. All infants were followed with monthly video electroencephalography; vigabatrin was given either after the first electrographic or clinical seizure (conventional) or as soon as epileptiform activity appeared before seizures (preventive). The primary endpoint of the published treatment comparison was time to first clinical seizure, and infants were followed to the age of two. The registry entry frames the project differently: its stated primary objective is \"to identify the clinical and molecular biomarkers of epileptogenesis\" and the treatment comparison is its secondary objective, which is why its study type is recorded as not applicable rather than as a phase.\n\nThe authors concluded that \"preventive treatment with vigabatrin was safe and modified the natural history of seizures in TSC, reducing the risk and severity of epilepsy\". PREVeNT, which tested a similar strategy with a cognitive primary endpoint, did not find a benefit on that endpoint; the two trials are read together on the term record for preventive treatment.",
    drugs: ["vigabatrin"],
    terms: [TSC, "tsc-preventive-antiseizure-treatment", "tsc-infantile-spasms-treatment"],
    trials: ["prevent-tsc", "virap"],
    links: [CT("NCT02098759"), DOI("Kotulska, Annals of Neurology 2021: prevention of epilepsy in infants with tuberous sclerosis complex in the EPISTOP trial", "10.1002/ana.25956")],
  }),

  trial({
    id: "prevent-tsc", name: "PREVeNT", aka: ["PREVeNT", "PREVeNT trial"], nct: "NCT02849457",
    phase: "2", design: "superiority", status: "mixed", sponsor: "Martina Bebin, University of Alabama at Birmingham",
    setting: "Infants with tuberous sclerosis complex randomised to vigabatrin at the first epileptiform electroencephalogram or to placebo until seizure onset, at 13 sites in the United States",
    started: "2016-12", yearReported: 2024, enrolled: 84,
    result: "Bayley-III cognitive composite scores at 24 months were similar in infants randomised to vigabatrin (29) and placebo (27). There were no significant differences in overall epilepsy incidence, drug-resistant epilepsy at 24 months, time to first seizure after randomisation or the secondary developmental outcomes. The incidence of infantile spasms was lower and the time to spasms later in the vigabatrin group. Adverse events were similar across groups.",
    tldr: "The trial that tested whether treating before the first seizure improves a child's thinking and learning, and found it did not by the age of two, although infantile spasms were fewer and later.",
    summary: "A phase 2b multicentre randomised double-blind placebo-controlled trial of vigabatrin started at the first epileptiform electroencephalogram against vigabatrin started at seizure onset. Of 84 infants enrolled, 12 were screen failures, 4 went straight to open-label vigabatrin and 12 were not randomised because their electroencephalogram stayed normal; 56 were randomised, 29 to early vigabatrin and 27 to placebo. Nineteen of the 27 on placebo moved to open-label vigabatrin, a median of 44 days after randomisation. The primary outcome was the Bayley Scales of Infant and Toddler Development, third edition, cognitive assessment score at 24 months.\n\nThe authors concluded that preventive treatment based on electroencephalographic activity before seizure onset \"does not improve neurocognitive outcome at 24 months in TSC children, nor does it delay onset or lower the incidence of focal seizures and drug-resistant epilepsy at 24 months\", and that it \"was associated with later time to onset and lower incidence of infantile spasms\". The status on this record is mixed because the primary endpoint was not met and one secondary endpoint was.",
    drugs: ["vigabatrin"],
    terms: [TSC, "tsc-preventive-antiseizure-treatment", "tsc-infantile-spasms-treatment"],
    trials: ["epistop"],
    notes: ["The crossover of 19 of 27 placebo infants to open-label vigabatrin a median of 44 days after randomisation means the comparison is between earlier and later treatment rather than between treatment and none."],
    links: [CT("NCT02849457"), DOI("Bebin, Annals of Neurology 2024: early treatment with vigabatrin does not decrease focal seizures or improve cognition in tuberous sclerosis complex, the PREVeNT trial", "10.1002/ana.26778")],
  }),

  trial({
    id: "tsc-trial-sirolimus-gel-angiofibroma", name: "Sirolimus gel 0.2 per cent for facial angiofibroma, phase 3", aka: ["NPC-12G phase 3", "sirolimus gel randomised trial"], nct: "NCT02635789",
    phase: "3", design: "superiority", status: "positive", sponsor: "Nobelpharma",
    setting: "62 children and adults in Japan with tuberous sclerosis complex and three or more facial angiofibromas at least 2 mm in diameter with redness, randomised 1:1 to sirolimus gel 0.2 per cent or placebo applied twice daily for 12 weeks at 9 centres",
    started: "2015-12", startedType: "actual", yearReported: 2018, enrolled: 62,
    result: "By the trial's prespecified primary endpoint, a composite improvement in the size and colour of angiofibromas on photographs judged by three blinded dermatologists, the response rate at week 12 was 60 per cent on the gel (95 per cent confidence interval 41 to 77, p less than 0.001) against 0 on placebo; 17 per cent were rated markedly improved and 43 per cent improved. The FDA label reports the investigator's live assessment of the same trial: 23 per cent on the gel and 6 per cent on vehicle were rated \"Improved\" or \"Markedly Improved\" at week 12. Adverse events were mild to moderate, in 90 per cent on the gel and 69 per cent on placebo, and nobody discontinued; one patient on the gel developed acute pancreatitis and recovered without stopping treatment.",
    tldr: "The trial behind the first approved medicine for the facial bumps of tuberous sclerosis: a sirolimus gel rubbed in twice a day for twelve weeks improved them in a substantial share of patients, and placebo in none.",
    summary: "A multicentre, randomised, double-blind, vehicle-controlled trial at nine centres in Japan from December 2015 to October 2016, in 62 patients (27 children and 35 adults, 34 of them female, mean age 22.5 years). Patients applied sirolimus gel 0.2 per cent or placebo topically twice daily for 12 weeks.\n\nTwo response rates are recorded above because the trial was read twice by different assessors with different definitions: the independent blinded committee's photographic assessment in the publication, and the investigator's live assessment in the FDA's own table on the label, where \"Improved\" required at least a 50 per cent reduction in size with a two-level reduction in redness and \"Markedly Improved\" at least 75 per cent with a three-level reduction. This trial is the basis for the US approval of Hyftor on 22 March 2022.",
    outcomes: [{
      endpoint: "Composite improvement in size and colour of facial angiofibromas at week 12, blinded independent photographic committee",
      primary: true, unit: "per cent of patients responding",
      arms: [{ name: "Sirolimus gel 0.2 per cent", n: 30, value: 60, note: "95 per cent confidence interval 41 to 77" }, { name: "Placebo", n: 32, value: 0, note: "None of 31 assessable patients rated improved or better; 26 of 31 (84 per cent) unchanged" }],
      p: "<0.001", source: "https://doi.org/10.1001/jamadermatol.2018.1408",
    }],
    drugs: ["sirolimus-topical-gel"], companies: ["nobelpharma"], targets: ["mtor"],
    terms: [TSC, "tsc-topical-mtor-skin"],
    links: [CT("NCT02635789"), DOI("Wataya-Kaneda, JAMA Dermatology 2018: sirolimus gel treatment versus placebo for facial angiofibromas in patients with tuberous sclerosis complex", "10.1001/jamadermatol.2018.1408"), DAILYMED("FDA label: Hyftor (sirolimus topical gel) 0.2%, clinical studies", "HYFTOR"), CT("NCT02634931")],
  }),

  trial({
    id: "restor-1", name: "RESTOR-1", aka: ["RESTOR-1", "CL-078-201"], nct: "NCT07680322",
    phase: "2", design: "superiority", status: "recruiting", sponsor: "Aeovian Pharmaceuticals, Inc.",
    setting: "Participants with refractory epilepsy due to tuberous sclerosis complex, randomised 5:1 to oral AV078 or matching placebo once daily on top of a stable background antiseizure regimen, after a 4-week baseline seizure diary and for 12 weeks of treatment",
    started: "2026-10-05", startedType: "actual", enrolled: 42,
    result: "No result. The registry records the trial as recruiting with an estimated primary completion on 1 September 2027.",
    tldr: "A trial now recruiting of AV078, a tablet designed to block only one of the two mTOR complexes, added to existing seizure medicines for the seizures of tuberous sclerosis that other treatments have not controlled.",
    summary: "A parallel-group, phase 2, double-blind, placebo-controlled randomised study of oral AV078, which the registry describes as \"a selective inhibitor of mammalian target of rapamycin complex 1 (mTORC1) administered orally once daily\", with the dose titrated by measured drug concentration to a target exposure. About 42 participants are to be randomised 5:1 to AV078 or placebo, with quadruple masking, after a 4-week baseline period recording seizure frequency and for a 12-week treatment period. The primary endpoints are change from baseline in seizure frequency recorded in a diary and the Clinical Global Impression of Change.\n\nThe interest in a selective inhibitor is the explicit attempt to keep the effect of mTOR inhibition and lose some of its cost: everolimus and sirolimus inhibit mTORC1 through FKBP12 and bring stomatitis, infection risk and dose-dependent toxicity with them. Whether a selective compound does better is what this trial will say. The registry lists Canada as the only country with a site, and the trial started on 5 October 2026.",
    terms: [TSC, "tsc-antiseizure-medicines", "tsc-mtor-inhibitor-therapy"],
    targets: ["mtor"],
    notes: ["The sponsor, Aeovian Pharmaceuticals, has no company record in this corpus: its own website gives no headquarters location, and a company record requires one."],
    links: [CT("NCT07680322"), { label: "Aeovian Pharmaceuticals", url: "https://www.aeovian.com/" }],
  }),

  trial({
    id: "rare-ts", name: "RaRE-TS", aka: ["RaRE-TS"], nct: "NCT05534672",
    phase: "3", design: "superiority", status: "recruiting", sponsor: "Katarzyna Kotulska, Children's Memorial Health Institute, Poland",
    setting: "Rapamycin (sirolimus) against placebo in drug-resistant epilepsy associated with tuberous sclerosis complex, at two sites in Poland",
    started: "2023-01-23", startedType: "actual", enrolled: 200,
    result: "No result. The registry records the trial as recruiting with an estimated enrolment of 200.",
    tldr: "A trial now recruiting of rapamycin, the original mTOR-blocking medicine, against placebo for the seizures of tuberous sclerosis that other medicines have not controlled. Of the trials in this condition found to be enrolling, it plans the largest number of participants.",
    summary: "A phase 3 study whose stated purpose on the registry is \"to determine safety, tolerability and efficacy of rapamycin versus placebo in a drug resistant epilepsy associated with tuberous sclerosis complex (TSC)\", run at two sites in Poland by the group that ran EPISTOP. Everolimus already has an approved adjunctive seizure indication on the strength of EXIST-3; rapamycin, which is sirolimus, is the older and cheaper molecule and has no such indication, so a positive result would matter for access as well as for effect. Its estimated enrolment of 200 is larger than that of any other trial recruiting in this condition that was found in this round.",
    drugs: ["sirolimus"],
    terms: [TSC, "tsc-antiseizure-medicines", "tsc-mtor-inhibitor-therapy"],
    trials: ["virap"],
    links: [CT("NCT05534672")],
  }),

  trial({
    id: "virap", name: "ViRap", aka: ["ViRap"], nct: "NCT04987463",
    phase: "2/3", design: "superiority", status: "recruiting", sponsor: "Katarzyna Kotulska, Children's Memorial Health Institute, Poland",
    setting: "Vigabatrin against rapamycin as preventive treatment in infants with tuberous sclerosis complex, at two sites in Poland",
    started: "2021-05-07", startedType: "actual", enrolled: 60,
    result: "No result. The registry records the trial as recruiting with an estimated enrolment of 60.",
    tldr: "A trial now recruiting that compares two ways of preventing the seizures of tuberous sclerosis in babies: rapamycin, which blocks the growth signal the condition leaves switched on, against vigabatrin, the medicine used today.",
    summary: "A phase 2 and 3 study whose stated purpose on the registry is \"to evaluate the efficacy, tolerability, and safety of vigabatrin versus rapamycin as a preventive treatment in infants with Tuberous Sclerosis Complex (TSC)\", run at two sites in Poland by the group that ran EPISTOP. The question it asks follows directly from EPISTOP and PREVeNT: those trials tested when to start vigabatrin, and this one tests whether a different medicine, aimed at the underlying signal rather than at the seizure, would be better. Vigabatrin's boxed warning for permanent loss of peripheral vision is part of why the comparison is worth making.",
    drugs: ["sirolimus", "vigabatrin"],
    terms: [TSC, "tsc-preventive-antiseizure-treatment", "tsc-infantile-spasms-treatment"],
    trials: ["epistop", "rare-ts"],
    links: [CT("NCT04987463")],
  }),
];

// ===================================================================================================
// REGISTRIES AND DIRECTORIES
// ===================================================================================================

export const tscCareCollections: CollectionInput[] = [
  collection({
    id: "tsc-registry-natural-history-database", name: "TSC Natural History Database and Biosample Repository",
    aka: ["TSC Alliance Natural History Database", "TSCNHD", "TSC Biosample Repository"],
    url: "https://www.tscalliance.org/research-strategy/natural-history-database/",
    holds: "Clinical data over a lifetime from people with tuberous sclerosis complex at participating US clinics, with a linked repository of biological samples. More than 2,700 people are enrolled across 22 US clinical sites; some sites contribute data only and others also collect samples.",
    maintainer: "TSC Alliance (registered as the National Tuberous Sclerosis Association)",
    status: "active",
    tldr: "A database, run by the American patient organisation since 2006, that records what happens to more than 2,700 people with tuberous sclerosis across their lives, with a linked store of blood and tissue samples. Researchers apply to use it, and it has already answered questions no single clinic could.",
    summary: "The database was implemented in 2006 and collects clinical information to document the impact of the disease on a person's health over their lifetime. The TSC Alliance funds participating clinics to do the data entry, monitors the integrity of the data, and makes it available to investigators to answer research questions and to identify potential participants for trials and studies. It runs on the StudyTRAX platform and is linked to the Alliance's Biosample Repository; applications for data are reviewed by a steering committee. It is registered on ClinicalTrials.gov as NCT05676099, an observational study with an estimated enrolment of 5,000, recruiting since 2016 under the sponsor name National Tuberous Sclerosis Association.\n\nWhat it is for shows in what it has produced. The epilepsy surgery analysis published in 2025 drew on 2,059 patients, found that 229 of them (13 per cent) had surgery at a mean age of 7.3 years, and reported outcomes that were less good than the figures published from specialist centres. Its authors wrote that the database \"provides a proof of concept in studying surgery outcomes in rare genetic diseases\", which is the argument for a patient organisation running a registry at all: no single clinic sees enough people with a rare disease to answer the question.\n\nParticipating sites named by the Alliance include Boston Children's Hospital, Children's Mercy Kansas City, Children's Hospital Colorado, Children's National Medical Center, Cincinnati Children's Hospital Medical Center, Cleveland Clinic, Le Bonheur Children's Hospital, Loma Linda University Medical Center, Massachusetts General Hospital, Minnesota Epilepsy Group, NYU Langone and Nicklaus Children's Hospital, among others.",
    companies: ["tsc-alliance"],
    institutions: ["cincinnati-childrens-cancer"],
    terms: [TSC, "tsc-epilepsy-surgery", "tsc-specialist-clinics"],
    notes: ["Only Cincinnati Children's is linked to an institution record, because it is the one listed site whose record in this corpus is the hospital itself. The records for Massachusetts General and Children's Hospital Colorado are their cancer centres, not the hospitals that host the database sites, so linking them here would say something the sources do not."],
    links: [
      { label: "TSC Alliance: Natural History Database", url: "https://www.tscalliance.org/research-strategy/natural-history-database/" },
      { label: "TSC Alliance: Biosample Repository", url: "https://www.tscalliance.org/research-strategy/biosample-repository/" },
      CT("NCT05676099"),
      DOI("Gupta, Pediatric Neurology 2025: epilepsy surgery in tuberous sclerosis complex, a TSC Natural History Database study", "10.1016/j.pediatrneurol.2025.07.004"),
    ],
  }),

  collection({
    id: "tsc-registry-tosca", name: "TOSCA, the TuberOus SClerosis registry to increase disease Awareness",
    aka: ["TOSCA", "TOSCA registry"],
    url: "https://doi.org/10.1186/s13023-016-0553-5",
    holds: "Baseline and annual data on the manifestations, interventions and outcomes of tuberous sclerosis complex in 2,093 patients enrolled at 170 sites across 31 countries, with six substudies on specific features of the disease. The registry is closed; its database was locked in August 2017 and its findings are in its publications.",
    maintainer: "Novartis Pharmaceuticals (closed registry)",
    status: "completed",
    tldr: "Records on 2,093 people with tuberous sclerosis at 170 clinics in 31 countries, showing how common each feature of the condition was and what was done about it. Its authors called it the largest clinical case series of the condition published to that point. It closed in 2017 and its papers are still the reference for how often things happen.",
    summary: "TOSCA was an international multicentre patient registry. Planning began in 2011, enrolment opened in August 2012 and the final analysis database was locked in August 2017. It had a core section recording background, manifestations, interventions and outcomes at baseline and annually, and six substudies on specific features of the disease. Its baseline publication describes 2,093 patients from 170 sites across 31 countries at the cut-off of 30 September 2014, with a median age at enrolment of 13 years and at diagnosis of 1 year.\n\nIts occurrence rates are the figures most often quoted for how common each feature is: cortical tubers 82.2 per cent, subependymal nodules 78.2 per cent, subependymal giant cell astrocytomas 24.4 per cent, renal angiomyolipomas 47.2 per cent, lymphangioleiomyomatosis 6.9 per cent, cardiac rhabdomyomas 34.3 per cent, facial angiofibromas 57.3 per cent, forehead plaque 14.1 per cent, three or more hypomelanotic macules 66.8 per cent and shagreen patches 27.4 per cent. Epilepsy was reported in 1,748 patients (83.5 per cent), of whom 1,372 (78 per cent) were diagnosed at or before two years of age. The authors note that these rates \"reflect the age range and referral patterns of clinics contributing patients to the cohort\", which is the limit of any registry built from specialist clinics.\n\nIts own authors also named what it did badly: \"documentation of TAND and LAM was poor\", with the neuropsychiatric disorders diagnosed late and not evaluated in 30 to 50 per cent of patients. A later paper tested the registry point by point against the European Medicines Agency's 2018 draft guidance on disease registries and recorded where it complied and where it deviated, as a lesson for the next rare disease registry.\n\nTOSCA also carried a post-authorisation safety substudy of everolimus in patients treated for its licensed European indications: 179 patients in the first five years of observation, with adverse events in 118 of them, dose adjustments in 31.3 per cent and discontinuation in 5 per cent; the commonest were stomatitis and headache.",
    companies: ["novartis"],
    terms: [TSC, "tsc-antiseizure-medicines", "tsc-infantile-spasms-treatment", "tsc-angiomyolipoma-treatment", "tsc-mtor-inhibitor-therapy"],
    drugs: ["everolimus"],
    notes: [
      "A registry run by the maker of the drug used for the condition is a design worth naming: the post-authorisation safety substudy was a regulatory commitment, and the authors of the compliance review were themselves from the registry.",
      "TOSCA is not on ClinicalTrials.gov under that acronym; searches of the registry in this round returned ten unrelated trials called TOSCA and none of them this one. Its record is its publications.",
    ],
    links: [
      TOSCA_BASELINE, TOSCA_EPILEPSY,
      DOI("Kingswood, Frontiers in Neurology 2020: renal manifestations of tuberous sclerosis complex, final analysis of the TOSCA study", "10.3389/fneur.2020.00972"),
      DOI("Sauter, Orphanet Journal of Rare Diseases 2021: rare manifestations and malignancies in tuberous sclerosis complex, findings from TOSCA", "10.1186/s13023-021-01917-y"),
      DOI("Frontiers in Neurology 2020: TOSCA reviewed against European Medicines Agency guidance on disease registries", "10.3389/fneur.2020.00365"),
      DOI("Frontiers in Neurology 2021: TOSCA post-authorisation safety study of everolimus in patients with tuberous sclerosis complex", "10.3389/fneur.2021.630378"),
    ],
  }),

  collection({
    id: "tsc-registry-alliance-clinic-directory", name: "TSC Alliance directory of TSC clinics and centres of excellence",
    aka: ["Find a TSC clinic", "TSC Alliance clinic directory"],
    url: "https://www.tscalliance.org/find-support/tsc-clinics/",
    holds: "A public directory of institutions the TSC Alliance has given a TSC Clinic or TSC Center of Excellence designation, and, since 2025, of Affiliated Providers outside those clinics, with contact details for each. The Alliance publishes the standards, structure and expertise requirements and standard-of-care metrics the designations use.",
    maintainer: "TSC Alliance",
    license: "Published for public use; no data licence stated",
    status: "active",
    tldr: "The American patient organisation's list of clinics that offer comprehensive care for tuberous sclerosis, with the standards it uses and a survey where patients report their experience. The organisation is explicit that it does not accredit these clinics and does not endorse any provider.",
    summary: "The directory exists because, as the organisation puts it, it wants to \"help serve as a resource for the TSC community to identify where comprehensive clinical care for people with TSC is available\". It lists institutions with a TSC Clinic designation and those with a TSC Center of Excellence designation, and from 2025 a third category, Affiliated Providers: \"providers outside of designated Clinics/COEs who treat TSC patients and provide care consistent with the latest consensus guidelines in their specialty\", intended to \"expand access to care, making providers in under-resourced areas or in high-demand specialties more readily accessible\".\n\nThe disclaimers are part of the record, because they tell a reader what the designation does and does not mean. The Alliance states that it \"does not accredit any TSC Clinic or TSC Center of Excellence\", that it \"does not directly provide or guide any clinical care or medical decision-making\", and that identifying a clinic \"does not constitute a recommendation or endorsement of any provider of medical care\". It publishes current standards for the designations, a scope of relationship policy, clinic structure and expertise requirements and standard-of-care metrics, and runs an anonymous experience-of-care survey for people who attend.\n\nThe UK has no equivalent directory of designated centres from a single body; the UK coordinated-care consensus recorded 16 centres hosting specialist clinics and proposed a commissioned service specification that did not then exist.",
    companies: ["tsc-alliance"],
    terms: [TSC, "tsc-specialist-clinics"],
    related: ["tsc-registry-uk-nhs-clinic-directory"],
    links: [
      { label: "TSC Alliance: TSC clinics, centres of excellence and affiliated providers", url: "https://www.tscalliance.org/find-support/tsc-clinics/" },
      ANNEAR_2019,
    ],
  }),

  collection({
    id: "tsc-registry-uk-nhs-clinic-directory", name: "Directory of NHS tuberous sclerosis clinics in the UK",
    aka: ["Find a local NHS TSC clinic", "UK NHS TSC clinic list"],
    url: "https://tuberous-sclerosis.org/information-and-support/how-to-be-referred-to-an-nhs-tsc-clinic/list-of-nhs-clinics/",
    holds: "Every NHS clinic in the UK that runs a specialist tuberous sclerosis service, with its location, whether it sees adults, children or both, the clinic lead, and how a referral is made. Twenty-two entries are listed: nineteen in England including one outreach clinic, one in Northern Ireland, one in Scotland and one all-Wales clinic with peripheral clinics in west and north Wales.",
    maintainer: "Tuberous Sclerosis Association",
    status: "active",
    tldr: "The UK charity's list of every NHS clinic that runs a specialist tuberous sclerosis service, what age group each one sees and how to be referred to it. The charity says plainly that the doctors and nurses who run them volunteer on top of their ordinary jobs and that appointments each month are limited.",
    summary: "This is the thing a UK reader most needs and the hardest to find anywhere else. The directory lists, by nation, each NHS clinic with a specialist tuberous sclerosis service: in England, Royal United Hospital Bath (with an outreach clinic in Truro), Birmingham Children's Hospital, Queen Elizabeth Hospital Birmingham, University Hospitals Bristol and Weston, Addenbrooke's in Cambridge (separate child and adult clinics), Leeds Children's Hospital, Alder Hey in Liverpool, the Royal Liverpool Hospital, Evelina Children's Hospital, King's College Hospital, the Royal Free and St George's in London, Saint Mary's in Manchester, the Royal Victoria Infirmary in Newcastle, Nottingham City Hospital, Sheffield Northern General and York District Hospital; in Northern Ireland, Belfast City Hospital; in Scotland, the Queen Elizabeth University Hospital in Glasgow; and in Wales, the all-Wales clinic in Cardiff. Each entry says whether the clinic sees adults, children or both, names the clinic lead, and sets out the referral route, which in several places includes self-referral.\n\nThe charity attaches its own caveat to the list, and it is the most useful sentence on the page: \"NHS TSC clinics are run by TSC specialist doctors and nurses who volunteer to work at their NHS TSC clinics in addition to their day jobs. Each NHS TSC clinic depends on funding from specialised services. Each clinic will have a limited number of appointments each month. What you experience at an NHS TSC clinic will vary depending on which clinic you are referred to.\"\n\nThat matches what the UK coordinated-care consensus recorded in 2019: 16 centres hosting specialist clinics, most patients not managed within them, clinics \"often been founded by enthusiastic clinicians but are frequently inadequately funded\", and no national service specification for the condition of the kind that exists for cystic fibrosis or inherited metabolic disorders.",
    companies: ["tuberous-sclerosis-association"],
    institutions: ["great-ormond-street", "st-georges-hospital-london"],
    terms: [TSC, "tsc-specialist-clinics"],
    notes: [
      "The directory gives named clinicians' NHS email addresses and direct telephone numbers. Those are deliberately not copied here; the link is to the charity's own page, which keeps them current.",
      "Great Ormond Street is linked because its clinicians co-authored the UK coordinated-care consensus, not because it appears in this directory; the London entries in the directory are Evelina, King's College, the Royal Free and St George's.",
    ],
    links: [
      { label: "Tuberous Sclerosis Association: find a local NHS TSC clinic", url: "https://tuberous-sclerosis.org/information-and-support/how-to-be-referred-to-an-nhs-tsc-clinic/list-of-nhs-clinics/" },
      { label: "Tuberous Sclerosis Association: how to be referred to an NHS TSC clinic", url: "https://tuberous-sclerosis.org/information-and-support/how-to-be-referred-to-an-nhs-tsc-clinic/" },
      ANNEAR_2019,
    ],
  }),
];

// ===================================================================================================
// PATIENT ORGANISATIONS
// ===================================================================================================

export const tscCareOrganisations: CompanyInput[] = [
  org({
    id: "tsc-alliance", name: "TSC Alliance", aka: ["Tuberous Sclerosis Alliance", "National Tuberous Sclerosis Association", "TS Alliance"],
    hq: "Silver Spring, Maryland", country: "US", companyType: "nonprofit",
    website: "https://www.tscalliance.org",
    status: "active",
    tldr: "The American charity for tuberous sclerosis. It funds research, runs the natural history database and biosample repository that research in this condition depends on, designates the clinics that offer comprehensive care, and connects families to support.",
    summary: "The TSC Alliance describes itself as \"an internationally recognized nonprofit that does everything it takes to improve the lives of people with TSC\", driving research, improving quality of and access to care, and advocating on healthcare access and federal research funding. Its registered legal name, as it appears as the sponsor of its own registry on ClinicalTrials.gov, is the National Tuberous Sclerosis Association.\n\nThree of its activities matter to anyone trying to understand how a rare disease gets researched at all. It runs the TSC Natural History Database, implemented in 2006 and now holding data on more than 2,700 people across 22 US clinical sites, linked to a Biosample Repository, and it funds participating clinics to do the data entry. It operates a Preclinical Consortium that brings industry and academia together to make preclinical testing resources available. And it designates TSC Clinics and TSC Centers of Excellence and publishes the standards they are designated against, while stating that it does not accredit them and does not endorse any provider.\n\nIt also funds investigators directly, including early-career researchers, often supporting the preliminary work that larger funders will not. Its address is 8737 Colesville Road, Suite 400, Silver Spring, Maryland 20910-3921, and its employer identification number is 95-3018799.",
    terms: [TSC, "tsc-specialist-clinics"],
    related: ["tsc-registry-natural-history-database", "tsc-registry-alliance-clinic-directory"],
    notes: ["The year of founding is not stated on the pages read for this round, so none is recorded here."],
    links: [
      { label: "TSC Alliance: about us", url: "https://www.tscalliance.org/about-tsc/about-the-tsc-alliance/" },
      { label: "TSC Alliance: Natural History Database", url: "https://www.tscalliance.org/research-strategy/natural-history-database/" },
      { label: "TSC Alliance: TSC clinics", url: "https://www.tscalliance.org/find-support/tsc-clinics/" },
    ],
  }),

  org({
    id: "tuberous-sclerosis-association", name: "Tuberous Sclerosis Association", aka: ["TSA", "The TSA", "UK Tuberous Sclerosis Association"],
    hq: "Exeter", country: "GB", companyType: "nonprofit",
    website: "https://tuberous-sclerosis.org",
    founded: 1977,
    status: "active",
    tldr: "The UK charity for tuberous sclerosis, started in 1977 by three mothers writing to each other. It runs a support line, publishes the UK clinical guidelines in plain language, funds research and helps families get referred to an NHS specialist clinic.",
    summary: "The Tuberous Sclerosis Association began in 1976 as a round-robin letter between three mothers of children with the condition, Ann Hunt, Esther Galbraith and Jean Willson, writing to each other from different parts of the UK at a time when, as the charity's own history puts it, \"TSC is not well understood and no UK family representation exists\". They led the formal launch of the TSA in November 1977 and it gained charity status the following year. Its first newsletter appeared in 1978, its first research fund in 1979, its first family conference in 1980 and its first research grants in 1982.\n\nWhat it does now: a support line staffed by advisers, information for families and for healthcare, social care and education professionals, a summary of the UK clinical guidelines aimed at patients and general physicians, help with referral to an NHS specialist clinic and a directory of where those clinics are, a clinical trial recruitment portal, and a research grant programme with its own committee. It also runs a long-running cohort study tracking people with the condition through life.\n\nIts scale is worth knowing because the UK consensus used it as a denominator: about 1,000 UK families are known to the TSA, and a similar number, usually the same families, attend specialist clinics, which is why the authors wrote that for most other patients \"the quality of care delivered is unknown\". The charity is a company limited by guarantee registered in England and Wales, number 2900107, and a registered charity, number 1039549 in England and Wales and SC042780 in Scotland. Its office is at Courtenay House, Pynes Hill, Exeter.",
    terms: [TSC, "tsc-specialist-clinics"],
    related: ["tsc-registry-uk-nhs-clinic-directory"],
    notes: ["A member of staff of the Tuberous Sclerosis Association is among the authors of the UK coordinated-care consensus cited on the specialist clinics record, which is how a patient organisation comes to be a co-author of a service proposal."],
    links: [
      { label: "Tuberous Sclerosis Association: history of the TSA", url: "https://tuberous-sclerosis.org/about-the-tsa/history-of-the-tsa/" },
      { label: "Tuberous Sclerosis Association: UK clinical guidelines for TSC", url: "https://tuberous-sclerosis.org/for-professionals/healthcare-professionals/uk-clinical-guidelines-for-tsc/" },
      { label: "Tuberous Sclerosis Association: find a local NHS TSC clinic", url: "https://tuberous-sclerosis.org/information-and-support/how-to-be-referred-to-an-nhs-tsc-clinic/list-of-nhs-clinics/" },
      ANNEAR_2019,
    ],
  }),
];

/** Everything in this file, for the lead session to register in src/data/index.ts. */
export const tscCareEntities = [...tscCareDrugs, ...tscCareTerms, ...tscCareTrials, ...tscCareCollections, ...tscCareOrganisations];

/** The ids written here, in order, for the prototype page. */
export const TSC_CARE_IDS = tscCareEntities.map((e) => e.id);
