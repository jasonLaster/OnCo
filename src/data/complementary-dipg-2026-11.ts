import type { TechnologyInput } from "@/lib/schema";
import type { EvidenceGrade } from "@/lib/complementary";
import type { ComplementaryEntry } from "./complementary";

/**
 * DIFFUSE INTRINSIC PONTINE GLIOMA: WHAT IS SOLD TO FAMILIES, GRADED. Facet F of the DIPG deep dive, 30 November 2026.
 *
 * Seven records for treatments that families of a child with DIPG are offered for payment or find online, each
 * graded the way src/data/complementary.ts grades (a tag `evidence:<grade>`, a number only where the linked source
 * states it). They are spread into `complementary` and COMPLEMENTARY_INDEX in ../complementary.ts so the hub at
 * /live/complementary/ and the complementary tests cover them. A parent who finds nothing here finds the seller's
 * page instead, so nothing is left out for being uncomfortable, and nothing is said that a source does not say.
 *
 * How each was read. Sellers' own claims come from their own pages (the Monterrey clinic's live domains did not
 * answer on 30 November 2026, so its words are from Internet Archive captures dated 2018 to 2021, and are labelled
 * as archived). Published data were found through Europe PMC and the abstract or open full text read as raw text.
 * Registration was checked against the ClinicalTrials.gov API. Prices are given only where a named source prints
 * one, with whose figure it is. Blogs were used to find primary documents and are never cited.
 *
 * The comparison every one of these records has to make honestly: in 1,008 children and young adults in the
 * International and European DIPG registries, median survival was 11 months and 9.6 percent were alive at two years
 * (Hoffman 2018). A single clinic's series cannot be set against that figure when its families had to be well
 * enough to travel and to pay, and when survival was counted from diagnosis but treatment began months later.
 */

const asOf = "2026-11-30";
const CANCER = "dipg-dmg";
const SEC = "supportive-care";
const T = (grade: EvidenceGrade) => ["complementary", "supportive-care", `evidence:${grade}`, "dipg-sold-treatment"];
const tech = (x: Omit<TechnologyInput, "kind" | "asOf" | "cancers" | "sections">): TechnologyInput => ({ kind: "technology", asOf, cancers: [CANCER], sections: [SEC], ...x });
const doi = (label: string, d: string) => ({ label, url: `https://doi.org/${d}` });
const L = (label: string, url: string) => ({ label, url });

const HOFFMAN = doi("Hoffman et al., long-term survivors of DIPG, International and European DIPG registries, 1,008 patients (Journal of Clinical Oncology 2018)", "10.1200/JCO.2017.75.9308");
const EL_KHOULY = doi("El-Khouly et al., complementary and alternative medicine in children with DIPG, SIOPE DIPG Network and Registry survey (Pediatric Blood & Cancer 2021)", "10.1002/pbc.29061");
const ANZCHOG_MJA = L("ANZCHOG position statement: management of patients with diffuse intrinsic pontine glioma in Australia and New Zealand (Medical Journal of Australia 2024)", "https://www.mja.com.au/journal/2024/220/10/management-patients-diffuse-intrinsic-pontine-glioma-australia-and-new-zealand");
const FDA_MODEYSO = L("FDA: accelerated approval of dordaviprone for diffuse midline glioma (6 August 2025)", "https://www.fda.gov/drugs/resources-information-approved-drugs/fda-grants-accelerated-approval-dordaviprone-diffuse-midline-glioma");
const NCI_CANNABIS_HP = L("NCI PDQ: Cannabis and Cannabinoids, health professional version", "https://www.cancer.gov/about-cancer/treatment/cam/hp/cannabis-pdq");
const NCI_CANNABIS_PT = L("NCI PDQ: Cannabis and Cannabinoids, patient version", "https://www.cancer.gov/about-cancer/treatment/cam/patient/cannabis-pdq");
const CRUK_CANNABIS = L("Cancer Research UK: cannabis and CBD oil", "https://www.cancerresearchuk.org/about-cancer/treatment/complementary-alternative-therapies/individual-therapies/cannabis");
const BTC_CANNABIS = L("The Brain Tumour Charity: cannabis derivatives", "https://www.thebraintumourcharity.org/brain-tumour-diagnosis-treatment/treating-brain-tumours/emerging-treatments/cannabis-derivatives/");
const BTC_KETO = L("The Brain Tumour Charity: ketogenic diet and brain tumours", "https://www.thebraintumourcharity.org/living-with-a-brain-tumour/health-fitness/diet/ketogenic-diet/");
const CCLG_COMPLEMENTARY = L("CCLG: complementary and natural therapies (May 2024)", "https://www.cclg.org.uk/sites/default/files/2025-02/cclg-complementary-therapies-2024.pdf");

export const dipgUnprovenTreatments: TechnologyInput[] = [
  tech({
    id: "dipg-unproven-intra-arterial-chemotherapy-monterrey",
    name: "Intra-arterial chemotherapy with immunotherapy for DIPG sold in Monterrey, Mexico",
    aka: ["Clinica 0-19", "Instituto de Oncologia Intervencionista", "IDOI", "IDOI-1", "Monterrey DIPG treatment", "Mexico DIPG treatment"],
    tags: T("insufficient"),
    tldr: "A private clinic in Monterrey gives children with DIPG a mixture of chemotherapy drugs into the arteries supplying the brainstem, every three to five weeks, for payment. Its results have been shown on its own website and a congress poster. OnCo found no peer-reviewed report and no registered trial, so nobody outside the clinic has been able to check them.",
    summary: `What is offered. The clinic (Clínica 0-19, later the Instituto de Oncología Intervencionista, IDOI) describes a catheter passed from the groin to give drugs into the arteries of the brainstem, with further drugs into the spinal fluid and what it calls immunotherapy. Its own congress poster, dated November 2019, lists the intra-arterial drugs as "mannitol, bevacizumab, cabazitaxel, cisplatin, liposomal doxorubicin, irinotecan, gemcitabine, nimotuzumab, temsirolimus" and the spinal drugs as "cytarabine, methotrexate, topotecan and dexamethasone", given "every 3 to 5 weeks until the therapeutic failure or abandonment of the treatment", a median of 9 treatments per child. The poster gives no doses and reports no side effects. An archived copy of the clinic's question page describes the immunotherapy as "patient's own immunological cells extracted previously and \"activated\"".

What the clinic itself says about results. The poster reports 69 children treated between February 2016 and July 2019, with a median survival after diagnosis of 590 days (19.4 months), 23 of 69 (33.4 percent) alive two years after diagnosis, and 56 of 69 dead by 31 July 2019. An earlier page on the same website gave different figures (a median of 24 months and "50 percent more than 2 years"). The clinic's archived home page says: "The truth is we have not found a cure yet, but that is our goal."

Why those figures cannot be compared with anyone else's. The poster says "63 of the 69 patients (91.3%) were accepted while the disease was already in progression" and that treatment "started between day 7 and day 1537 after the initial diagnosis with a median of 215 days", yet survival was counted from diagnosis. A child who had already lived seven months and could still fly to Mexico is not comparable with all children at diagnosis, among whom median survival in the international registries was 11 months (Hoffman 2018). There was no comparison group, and the clinic's archived question page says of publication: "At the moment the results can be considered preliminary."

What has been published and registered. Searching Europe PMC by clinic name, city and the doctors' names found no peer-reviewed report from the clinic, and ClinicalTrials.gov lists no trial from it. Five authors wrote about the clinic in The Lancet Oncology in 2021 under the title "Diffuse intrinsic pontine glioma: a clinic in Mexico, social media, and unpublishable data" (OnCo could not read the full text, which is behind a paywall); the Anticancer Fund's summary of the article says: "Each treatment cycle cost between US$20,000 and 30,000. It had to be renewed every 4 weeks." Australia's Cure Brain Cancer Foundation said in 2018 that "it is not possible for us to recommend that clinic's approach given that Doctors Siller and Garcia have not yet published any data for critical review about their treatments". The paediatric oncologists of Australia and New Zealand, without naming any clinic, state: "Access to investigational drugs without biological rationale outside the clinical trial setting is not supported."

The idea is being tested properly elsewhere. Giving drugs into the brain's arteries is a real research question. A registered phase 1 trial at Weill Cornell in New York (NCT01884740) gave two antibody drugs this way to 13 children, 10 with DIPG, without dose-limiting side effects; its authors wrote that the results "warrant further study to determine efficacy" (McCrea 2021), and a further trial is recruiting in Miami (NCT05956821). A registered trial records what happens to every child, including the side effects.`,
    principle: "Drugs injected through a catheter into the arteries feeding the brainstem reach the tumour at a higher concentration than the same dose given into a vein, and mannitol briefly opens the blood-brain barrier. Whether that changes survival in DIPG has not been tested in a controlled study.",
    strengths: ["Intra-arterial delivery is a legitimate research question, with a published phase 1 trial in children (McCrea 2021) and a recruiting registered trial", "The clinic's own page says it has not found a cure"],
    limitations: ["No peer-reviewed report from the clinic and no registered trial were found", "The clinic's survival figures are counted from diagnosis although treatment began a median of 215 days later, and 91.3 percent of children were already progressing", "Its poster gives no doses and no side effects", "The Anticancer Fund reports a cost of US$20,000 to 30,000 a cycle, repeated every 4 weeks", "Travel takes a child away from the home team, and from home, during a short illness"],
    technologies: ["alternative-medicine-instead-of-treatment"], terms: ["clinical-trial", "median-survival", "expanded-access"], drugs: ["bevacizumab"],
    related: ["dipg-decision-treatment-abroad", "dipg-living-claims-of-a-cure", "dipg-unproven-private-convection-enhanced-delivery"],
    links: [
      L("Clinic poster, English text on the clinic's site (Internet Archive capture of 17 January 2021; congress poster, not peer reviewed)", "http://web.archive.org/web/20210117151249/https://idoimexico.com/news/superselective-intraarterial-and-intrathecal-co"),
      L("Clinic page on DIPG (Internet Archive capture of 24 July 2019)", "http://web.archive.org/web/20190724030126/https://idoimexico.com/dipg"),
      L("Clinic questions page (Internet Archive capture of 26 June 2018)", "http://web.archive.org/web/20180626145147/https://www.idoimexico.com/faq"),
      doi("Bouche et al., Diffuse intrinsic pontine glioma: a clinic in Mexico, social media, and unpublishable data (Lancet Oncology 2021; title and authors verified, full text not read)", "10.1016/S1470-2045(21)00009-7"),
      L("Anticancer Fund: summary of the Lancet Oncology article (1 May 2021)", "https://www.anticancerfund.org/en/news/diffuse-intrinsic-pontine-glioma-clinic-mexico-social-media-and-unpublishable-data"),
      L("Cure Brain Cancer Foundation: transparency key to helping Aussie kids with DIPG (26 February 2018, Internet Archive)", "https://web.archive.org/web/20190130050459/https://www.curebraincancer.org.au/news/1576/transparency-key-to-helping-aussie-kids-with-dipg"),
      ANZCHOG_MJA,
      doi("McCrea et al., intraarterial bevacizumab and cetuximab in children with high-grade glioma and DIPG, phase 1 (Journal of Neurosurgery: Pediatrics 2021)", "10.3171/2021.3.PEDS20738"),
      HOFFMAN,
    ],
  }),

  tech({
    id: "dipg-unproven-private-convection-enhanced-delivery",
    name: "Convection-enhanced delivery for DIPG given outside a trial in London",
    aka: ["Private CED for DIPG", "Harley Street CED", "Carboplatin and sodium valproate CED", "Compassionate CED"],
    tags: T("insufficient"),
    tldr: "From 2017 a London team infused chemotherapy straight into the pons through implanted tubes, on a compassionate basis that families paid for. Its published series is 13 children with no comparison group. NHS England does not fund the treatment and calls it experimental, and the planned UK trial had not opened when its funding charity last reported.",
    summary: `What it is. Convection-enhanced delivery (CED) pushes a drug slowly through fine tubes placed in the tumour, so that it does not have to cross the blood-brain barrier. In the London programme children had a device implanted and then repeated infusions of carboplatin and sodium valproate into the pons after radiotherapy.

What has been published. The team's series (Szychot 2021) is a "Retrospective review (2017-2020) of children with DIPG, who following radiotherapy, received compassionate treatment". Thirteen children aged 3 to 19 years started 3.3 to 10 months after diagnosis and had up to 7 cycles. The abstract reports median progression-free survival of 13.0 months and median overall survival of 15.3 months, with the conclusion that the treatment "merits further evaluation in a clinical trial". There was no comparison group, and children who start a treatment a median of 4.9 months after diagnosis have by definition already lived that long. On harms, the same abstract says: "Two patients developed persistent 6th nerve palsies, which led to drug concentration reduction in the combination therapy." A second paper on 55 infusions in 8 children treated on compassionate grounds counted "One hundred and fifty-seven infusion-related side-effects" including "headache (33/157) and limb weakness (49/157)" (Hollingworth 2022).

What the NHS says. NHS England's urgent policy statement of December 2018 reads: "Convection enhanced delivery is not recommended as a treatment option for diffuse intrinsic glioma in children", because it "is considered to be an experimental treatment". That statement was written before the 2021 paper and without a full evidence review.

What it cost, as families tell it. No provider price list was found. A parent writing for Brain Tumour Research describes raising "the £80,000 we needed" after "the programme was being transferred away from the NHS into the private sector and based in Harley Street"; Kent Online reported in another child's case that "The experimental procedure would have cost £120,000". Both are single accounts, not a tariff.

Where it stands. A phase 2 trial at the Harley Street Children's Hospital received a research ethics opinion in February 2020 (Health Research Authority summary). In April 2022 the charity funding the work reported that the device's owner was "unwilling to provide free use of the CED device rendering a full clinical trial uneconomic at this time". No later statement saying whether the service is running was found. CED is being tested in registered trials in the United States, where every child's outcome and side effects are recorded, and a registered NHS research trial is planned in the UK: DELIVERY (ISRCTN16699902), registered on 2 November 2026 and funded by the Medical Research Council, will give the drug MTX110 this way to nine children aged 3 to 16 with newly diagnosed, biopsy-proven DIPG at Great Ormond Street Hospital, with recruitment dated from January 2027.`,
    principle: "A pump drives drug solution through catheters placed in the pons under positive pressure, so the drug spreads through the tissue by bulk flow at concentrations a tablet or drip cannot reach across the blood-brain barrier.",
    strengths: ["Bypasses the blood-brain barrier, the main reason drugs fail in this tumour", "A published series from the team itself, with harms reported", "Under study in registered trials in the United States, and in a registered UK trial due to open in 2027"],
    limitations: ["One uncontrolled series of 13 children, treated from a median of 4.9 months after diagnosis", "Two persistent sixth nerve palsies in 13 children, and frequent infusion-related side effects in a second report", "Needs neurosurgery to implant the device", "Not funded by NHS England, which classes it as experimental", "The planned UK trial was reported uneconomic in April 2022"],
    terms: ["clinical-trial", "median-survival", "pfs"],
    related: ["dipg-decision-treatment-abroad", "dipg-decision-trial", "dipg-living-claims-of-a-cure"],
    links: [
      doi("Szychot et al., convection-enhanced delivery of carboplatin and sodium valproate into the pons, 13 children (International Journal of Clinical Oncology 2021)", "10.1007/s10147-020-01853-0"),
      doi("Hollingworth and Zacharoulis, infusion-related side-effects during convection enhanced delivery for brainstem diffuse midline glioma (Journal of Neuro-Oncology 2022)", "10.1007/s11060-022-04077-6"),
      L("NHS England: clinical commissioning urgent policy statement 170097P, convection enhanced delivery for diffuse intrinsic glioma (December 2018)", "https://www.england.nhs.uk/wp-content/uploads/2018/12/Convection-enhanced-delivery-for-diffuse-intrinsic-glioma.pdf"),
      L("Health Research Authority: research summary, CED of carboplatin and valproate into the pons for children with DIPG", "https://www.hra.nhs.uk/planning-and-improving-research/application-summaries/research-summaries/ced-of-carboplatin-valproate-into-pons-for-children-with-dipg-001/"),
      L("Funding Neuro: Bristol CED DIPG trial (14 April 2022, Internet Archive)", "https://web.archive.org/web/20240721091517/https://fundingneuro.com/bristol-ced-dipg-trial/"),
      L("Brain Tumour Research: a parent's account of raising the money for the treatment", "https://braintumourresearch.org/blogs/in-our-hearts/eva-giles"),
      L("Kent Online: news report giving the cost a family was quoted for the procedure (20 October 2017)", "https://www.kentonline.co.uk/sittingbourne/news/dying-teen-lizzy-adams-cannot-have-treatment-in-uk-133973/"),
      L("ISRCTN16699902: DELIVERY, MTX110 by convection-enhanced delivery in pontine diffuse midline glioma", "https://www.isrctn.com/ISRCTN16699902"),
    ],
  }),

  tech({
    id: "dipg-unproven-multimodal-immunotherapy-cologne",
    name: "Dendritic cell vaccine, Newcastle disease virus and hyperthermia for DIPG sold in Cologne",
    aka: ["IOZK", "Immun-Onkologisches Zentrum Köln", "IO-VAC", "Multimodal immunotherapy for DIPG", "Individueller Heilversuch"],
    tags: T("insufficient"),
    tldr: "A private clinic in Cologne sells a vaccine made from a child's own immune cells, with a virus infusion and heat treatment. Its own published review of 41 children with DIPG found every child had died, and its authors wrote that the group was highly selected and that no firm conclusions can be drawn. The clinic lists a vaccination cycle at 23,000 to 26,000 euros, with at least two needed.",
    summary: `What is offered. The Immun-Onkologisches Zentrum Köln (IOZK) combines infusions of Newcastle disease virus, modulated electrohyperthermia and a vaccine of the patient's own dendritic cells (sold as IO-VAC), given as an individual treatment attempt outside a trial.

What the clinic has published. Its paper (Van Gool 2020) is "A retrospective analysis for feasibility, immune responsiveness, and OS" in "41 children treated in compassionate use". The 41 were 29 percent of 142 children with DIPG on the clinic's records, from at least 33 countries. "When immunotherapy was part of primary treatment, median PFS and OS were 8.4 m and 14.4 m from the time of diagnosis, respectively, with a 2-year OS of 10.7%. When immunotherapy was given at the time of progression, median PFS and OS were 6.5 m and 9.1 m, respectively." The paper states: "Data from all children were available, and all had an event."

What its authors say about those numbers. "We recognized that our patient group was highly biased with children still being able to travel, and with parents putting maximal effort and resources for treatment." And elsewhere: "As such, the data should be taken with great caution, and no firm conclusions can be drawn." The diagnosis was not reviewed centrally, molecular support for it "was present in 16/41 patients", and "Treatment-induced side effects were not systematically screened using questionnaires." The two-year figure of 10.7 percent sits beside 9.6 percent in the registries of 1,008 unselected patients (Hoffman 2018); the paper does not claim a difference.

What it costs. The clinic's costs page gives "between €6,800 and €8,500 for the laboratory tests required prior to treatment" and "Between €23,000 and €26,000 for an IO-VAC® vaccination cycle, excluding any additional antibody therapy (at least two vaccination cycles are required for treatment)", and states: "The patient agrees to cover the treatment costs, regardless of any reimbursement from insurance companies." Another page of the same site gives slightly different ranges. These prices are for the clinic's treatment in general, not a DIPG tariff.

Registration. No trial from the clinic was found on ClinicalTrials.gov; the German and European registers were not searched. The authors themselves write that a phase 1 or 2 trial is the appropriate next step. The record on finding a trial explains how to look for registered vaccine and immunotherapy trials.`,
    principle: "Newcastle disease virus and heating are intended to kill tumour cells in a way the immune system notices, and dendritic cells loaded with tumour antigens are injected to prime T cells against the tumour. No controlled study has shown that this changes survival in DIPG.",
    strengths: ["The clinic has published its own series, including the fact that every child died", "Its authors state the selection bias and call for a trial"],
    limitations: ["A retrospective series of 41 selected children with no comparison group", "Diagnosis not centrally reviewed; molecular support in 16 of 41", "Side effects not systematically collected", "At least two vaccination cycles at 23,000 to 26,000 euros each on the clinic's own costs page, paid by the family", "No registered trial found"],
    technologies: ["dendritic-cell-vaccines", "newcastle-disease-virus-alternative", "hyperthermia"], terms: ["clinical-trial", "median-survival"],
    related: ["dipg-decision-treatment-abroad", "dipg-living-claims-of-a-cure"],
    links: [
      doi("Van Gool et al., addition of multimodal immunotherapy to combination treatment strategies for children with DIPG, a single institution experience (Medicines 2020, open access)", "10.3390/medicines7050029"),
      L("IOZK: therapy costs (the clinic's own page)", "https://www.iozk.de/en/immunotherapy-against-cancer/therapy-costs/"),
      HOFFMAN,
    ],
  }),

  tech({
    id: "dipg-unproven-onc201-bought-outside-a-trial",
    name: "ONC201 bought from pharmacies outside a trial (German-sourced ONC201)",
    aka: ["German-sourced ONC201", "GsONC201", "Compounded ONC201", "Imported ONC201"],
    tags: T("insufficient"),
    tldr: "Before dordaviprone was approved in the United States, families bought capsules of the same molecule, ONC201, from pharmacies in Germany. Laboratory tests found the real compound in a different chemical form from the trial drug. Children who took it lived longer in two small reports, but they also had other treatments, so the reports cannot show that the capsules were the reason.",
    summary: `What it is. ONC201 is the laboratory name of dordaviprone. Before it was licensed, some families bought capsules of it in Germany rather than receive it in a trial.

What was in the capsules. Researchers tested twenty unopened capsules "donated by 8 families of children diagnosed with DIPG" and bought in Germany and found that the product "harbored the authentic structure, however, was formulated as a free base rather than the dihydrochloride salt used in clinical trials" (Duchatel 2021). They note a practical problem: "if parents were to administer the contents of the GsONC201 capsule in water, it would be almost impossible to deliver the entire contents."

What happened to the children. The same paper documents 28 patients, with a median survival of 18 months, and states the limit plainly: "many other concomitant anticancer and complementary therapies were also used by these patients, therefore survival cannot be attributed to GsONC201 alone". A second report compared 18 children who obtained it with 9 who did not (median survival 19.9 against 10.9 months); the groups were not randomised, and who received it depended on who could acquire it (Tanrıkulu 2023). The Australian authors add that their findings are "not presented as a justification for the purchase or the synthesis of GsONC201".

What has changed. On 6 August 2025 the FDA gave dordaviprone accelerated approval for diffuse midline glioma with an H3 K27M mutation that has progressed after earlier treatment, in patients aged one year and older. The FDA's announcement says of the patients the approval rests on: "Patients with diffuse intrinsic pontine glioma, primary spinal tumors, atypical histologies, or cerebrospinal fluid dissemination were excluded." So the licensed drug exists in the United States, but the evidence behind the licence does not come from tumours of the pons. Elsewhere, the child's oncologist is the person to ask about a trial or an access programme run by the manufacturer.

Paediatric oncologists in Australia and New Zealand cite this experience when they write that seeking new medicines outside trials comes "often at great personal cost to families".`,
    principle: "ONC201 blocks the dopamine receptor D2 and switches on the mitochondrial protease ClpP in tumour cells. A pharmacy-made capsule contains the same active molecule but not the tested salt form, dose form or quality controls.",
    strengths: ["Laboratory testing found the authentic molecule in the capsules examined", "The licensed form, dordaviprone, now has accelerated approval in the United States for progressive H3 K27M diffuse midline glioma"],
    limitations: ["A different chemical form from the trial drug, hard to give in full when mixed with water", "The two reports of longer survival are not randomised and the children had other treatments as well", "No regulator checks an imported pharmacy product", "The approval's own evidence excluded tumours of the pons"],
    drugs: ["dordaviprone"], terms: ["expanded-access", "clinical-trial"],
    related: ["dipg-decision-treatment-abroad", "dipg-decision-trial", "dipg-living-finding-a-trial"],
    links: [
      doi("Duchatel et al., preclinical and clinical evaluation of German-sourced ONC201 for H3K27M-mutant DIPG (Neuro-Oncology Advances 2021, open access)", "10.1093/noajnl/vdab169"),
      doi("Tanrıkulu et al., preliminary findings of German-sourced ONC201 treatment in H3K27 altered pediatric pontine diffuse midline gliomas (Journal of Neuro-Oncology 2023)", "10.1007/s11060-023-04347-x"),
      FDA_MODEYSO, ANZCHOG_MJA,
    ],
  }),

  tech({
    id: "dipg-unproven-cannabis-oil",
    name: "Cannabis oil and CBD for DIPG",
    aka: ["CBD oil for DIPG", "Cannabidiol for DIPG", "THC oil for brain tumours in children", "Medical cannabis for DIPG"],
    status: "preclinical", tags: T("insufficient"),
    tldr: "Cannabis products are the complementary treatment parents of children with DIPG report using most. Cannabidiol slowed tumour growth in mice in one laboratory study. No study has tested whether cannabis or CBD shrinks DIPG or lengthens life in a child, and concentrated oils can interact with other medicines, so the team needs to know if one is being given.",
    summary: `How widely it is used. In a survey through the European DIPG network, "69% of the parents reported using CAM to treat their child during time of illness. Cannabis was the most frequently used form of CAM, followed by vitamins and minerals, melatonin, curcumin, and boswellic acid", and it "was mainly used with the intention of direct antitumor effect" (El-Khouly 2021; 120 parents and 75 physicians). The same survey found that almost half the physicians did not regularly ask.

What the evidence is. In the laboratory, a study in Neuro-Oncology reported that suppressing a protein called ID1, either genetically or with cannabidiol, reduced tumour cell invasion and tumour growth in mouse models of the tumour (Messinger 2023). That is animal work, not a trial; a study of cannabidiol and THC in mouse models of two other childhood brain tumours found the effect seen in the dish "did not translate to increased survival" (Andradas 2021). In people, the US National Cancer Institute's summary says: "Clinical data regarding Cannabis as an anticancer agent in pediatric use are limited to a few case reports." Searches of Europe PMC and ClinicalTrials.gov found no trial of a cannabinoid as a treatment for DIPG.

What the authorities say. The National Cancer Institute: "The U.S. Food and Drug Administration (FDA) has not approved Cannabis or cannabinoids for use as a cancer treatment", and "The American Academy of Pediatrics has not endorsed Cannabis and cannabinoid use because of concerns about its effect on brain development." Cancer Research UK: "The scientific research done so far has been laboratory research, with mixed results, so we do not know if cannabinoids can treat cancer in people." It adds that "Cannabis oil is illegal in the UK" and that "There are internet scams where people offer to sell cannabis preparations to people with cancer."

What can go wrong. The National Cancer Institute notes that "The potential for cytochrome P450 interactions with highly concentrated oil preparations of delta-9-tetrahydrocannabinol and/or cannabidiol is a concern", and The Brain Tumour Charity warns that such products "could interact with other medications, such as anti-epileptic medicines, steroids or chemotherapy". Cannabinoid medicines do have a licensed place for sickness and some symptoms; that is a different use, covered in the site's general records.`,
    principle: "Cannabidiol and THC act on cannabinoid and other receptors; in DIPG cell and mouse models cannabidiol lowered the activity of ID1, a protein linked to tumour cell invasion. Doses reached in those models have not been matched to any dose studied in children.",
    strengths: ["A plausible laboratory mechanism in DIPG models (Messinger 2023)", "Licensed cannabinoid medicines have a recognised role in nausea"],
    limitations: ["No human trial as a treatment for DIPG", "Paediatric anticancer data limited to a few case reports (NCI)", "Concentrated oils can interact with other medicines, such as anti-epileptic medicines, steroids or chemotherapy (The Brain Tumour Charity)", "Unregulated products vary in content; cannabis oil is illegal in the UK", "The American Academy of Pediatrics has not endorsed use, citing brain development"],
    technologies: ["cannabinoids-pain-appetite", "cannabinoids-nausea", "integrative-oncology"], targets: ["cnr1"], terms: ["clinical-trial"],
    related: ["dipg-living-claims-of-a-cure", "dipg-unproven-ketogenic-diet"],
    links: [EL_KHOULY, doi("Messinger et al., therapeutic targeting of prenatal pontine ID1 signaling in diffuse midline glioma (Neuro-Oncology 2023; laboratory study)", "10.1093/neuonc/noac141"), doi("Andradas et al., cannabidiol and THC in mouse models of medulloblastoma and ependymoma (Cancers 2021; laboratory study)", "10.3390/cancers13020330"), NCI_CANNABIS_HP, NCI_CANNABIS_PT, CRUK_CANNABIS, BTC_CANNABIS],
  }),

  tech({
    id: "dipg-unproven-ketogenic-diet",
    name: "Ketogenic diet for DIPG",
    aka: ["Keto diet for DIPG", "Ketogenic diet in diffuse midline glioma"],
    tags: T("insufficient"),
    tldr: "A very low carbohydrate diet has been studied in a handful of children with DIPG. The studies show that some children can keep to it for three months with mild side effects. None was designed to show whether it lengthens life, and none does. It needs a dietitian, and it restricts food at a time when steroids make a child very hungry.",
    summary: `What has been studied. A Dutch study offered the diet to children with DIPG that had come back and who had no other treatment options: "Three of 14 children referred to our hospital between 2010 and 2015 were included. Two patients completed the study, and one died before the end of the study." Hospital stays were needed "for placing a nasogastric tube (n = 1) and epileptic seizures (n = 1)", side effects of the diet were "mild and transient", and the authors concluded it "is safe and feasible, but the effect on survival has to be proven in a larger cohort" (van der Louw 2019). A later review gathered every published case it could find: six children, five of whom kept to the diet for at least three months. It reports a median survival of 18.7 months in those five and concludes only that the outcome appeared "not to be impacted in a negative way" (Perez 2021). Five children chosen because they stayed on a diet for three months cannot be compared with all children at diagnosis.

What has not been done. ClinicalTrials.gov lists no ketogenic diet trial in DIPG. Two trials of the diet in other childhood brain tumours ended early or never started (NCT03328858 terminated with 2 children; NCT03955068 withdrawn).

What the charities say. The Brain Tumour Charity: "There is currently no clinical evidence to support ketogenic diet for brain tumours. And, no clinical evidence to suggest this diet can cure or control any type of tumour." The Children's Cancer and Leukaemia Group, on special diets in general: "there is no medical evidence such diets can cure or help patients with cancer and some can even interfere with medical treatment."

What it asks of a child. The diet is extremely restricted in carbohydrate, and the published studies were run by hospital teams who monitored the children. Dexamethasone causes constant hunger (see the record on steroid effects), and swallowing often becomes harder as the illness goes on, so a restrictive diet can take away one of the pleasures a child has left. A family that wants to try it should do so with the hospital dietitian, who can also say when to stop.`,
    principle: "Glioma cells in the laboratory rely heavily on glucose; a diet of mostly fat makes the body produce ketones and lowers blood sugar. Whether the tumour in the pons is starved by this in a child has not been shown.",
    strengths: ["Feasible for three months in the few children studied, with mild side effects", "Dietitians already run the diet for childhood epilepsy"],
    limitations: ["Fewer than ten children with DIPG reported in total; no study designed to measure survival", "No registered trial in DIPG", "Restricts food while steroids drive hunger and while swallowing is failing", "One child in the Dutch study needed a feeding tube placed in hospital"],
    technologies: ["ketogenic-diet-glioblastoma", "integrative-oncology"], terms: ["clinical-trial", "median-survival"],
    related: ["dipg-living-claims-of-a-cure", "dipg-living-steroid-effects", "dipg-unproven-cannabis-oil"],
    links: [doi("van der Louw et al., ketogenic diet treatment in recurrent DIPG in children, a safety and feasibility study (Pediatric Blood & Cancer 2019)", "10.1002/pbc.27561"), doi("Perez et al., ketogenic diet treatment in DIPG in children, retrospective analysis of feasibility, safety and survival data (Cancer Reports 2021)", "10.1002/cnr2.1383"), BTC_KETO, CCLG_COMPLEMENTARY],
  }),

  tech({
    id: "dipg-unproven-repurposed-drug-cocktails",
    name: "Repurposed drug combinations for DIPG (mebendazole, metformin and others)",
    aka: ["Repurposed drugs for DIPG", "Off-label drug cocktail for DIPG", "Mebendazole for DIPG", "Metabolic protocol for DIPG"],
    status: "phase-1", tags: T("insufficient"),
    tldr: "Cheap medicines licensed for other illnesses, such as the worm treatment mebendazole, are promoted online and by some private clinics as cancer treatments. The one trial that included children with DIPG found mebendazole safe but with limited evidence that it worked on its own. No combination of repurposed drugs has been tested in DIPG.",
    summary: `What is on offer. Lists of old drugs said to starve or stress tumours circulate among brain tumour families: mebendazole, metformin, statins, doxycycline, chloroquine, high-dose vitamin C. One private clinic group sells a fixed four-drug combination to adults and describes it as "an individualized therapeutic approach which seeks to simultaneously target multiple cancer pathways"; its published glioblastoma study in adults is described by its own authors as participant-funded, open-label, non-randomised and single-arm, and its ClinicalTrials.gov registration (NCT02201381) is marked withdrawn. Nothing on the pages read concerns children or DIPG.

What has been tested in children. A phase 1 trial gave mebendazole to children whose brain tumours had come back or kept growing: "There were 17 patients enrolled between 2017 and 2022 with diffuse intrinsic pontine gliomas, high-grade astrocytomas, diffuse midline gliomas, glioblastoma multiform, ependymoma, and nonspecific gliomas." The mean time before the tumour grew again was 7.6 weeks (range 2 to 24), and the authors concluded that mebendazole "is safe and tolerable" and that "There was limited evidence of single-agent efficacy" (Phan 2025). In cell cultures mebendazole added to the effect of ONC201 (Gentile 2025); that is laboratory work.

What was not found. No human data in DIPG for the four-drug combination, chloroquine, high-dose vitamin C or boswellia, and no registered DIPG trial of vitamin C, boswellia or curcumin on ClinicalTrials.gov. In the European survey of parents, vitamins and minerals, melatonin, curcumin and boswellic acid were the most used after cannabis (El-Khouly 2021).

Why the team needs to know. These are real medicines with side effects and interactions of their own. A paediatric oncologist can say whether a given drug is safe alongside radiotherapy and dexamethasone, and whether taking it would affect eligibility for a trial. The site's general record on internet repurposing claims covers fenbendazole and ivermectin.`,
    principle: "Each drug has a laboratory rationale (mebendazole disrupts microtubules, metformin lowers insulin signalling, chloroquine blocks autophagy). Combinations are assembled by reasoning from cell experiments rather than from trials of the combination.",
    strengths: ["Mebendazole has a completed phase 1 trial that included children with DIPG and found it tolerable", "The drugs are cheap and their side effects in other uses are well known"],
    limitations: ["Limited evidence of efficacy for mebendazole alone; mean time to progression 7.6 weeks in the phase 1 trial", "No combination tested in DIPG", "Possible interactions with other medicines, which the team should check", "May affect eligibility for a trial; ask before starting"],
    technologies: ["drug-repurposing", "fenbendazole-ivermectin-repurposing-claims", "boswellia", "melatonin-cancer", "curcumin-turmeric", "high-dose-vitamin-c"], terms: ["clinical-trial"],
    related: ["dipg-living-claims-of-a-cure", "dipg-decision-trial", "dipg-unproven-onc201-bought-outside-a-trial"],
    links: [doi("Phan et al., phase 1 study of mebendazole therapy for refractory, progressive or recurrent pediatric brain tumors (Neuro-Oncology Practice 2025)", "10.1093/nop/npaf060"), doi("Gentile et al., mebendazole and ONC201 in diffuse midline glioma cell cultures (American Journal of Cancer Research 2025; laboratory study)", "10.62347/mxzh5646"), doi("Agrawal et al., the METRICS study of a repurposed drug combination in glioblastoma (Frontiers in Pharmacology 2019; adults)", "10.3389/fphar.2019.00681"), EL_KHOULY],
  }),
];

export const dipgUnprovenIndex: ComplementaryEntry[] = [
  { id: "dipg-unproven-intra-arterial-chemotherapy-monterrey", grade: "insufficient", uses: ["cancer-control"], line: "DIPG: the clinic's own poster only, survival counted from diagnosis though treatment began a median of 215 days later; no peer-reviewed report or registered trial found." },
  { id: "dipg-unproven-private-convection-enhanced-delivery", grade: "insufficient", uses: ["cancer-control"], line: "DIPG: one uncontrolled series of 13 children, two persistent nerve palsies; NHS England classes it as experimental." },
  { id: "dipg-unproven-multimodal-immunotherapy-cologne", grade: "insufficient", uses: ["cancer-control"], line: "DIPG: the clinic's own series of 41 selected children, all of whom died; its authors say no firm conclusions can be drawn." },
  { id: "dipg-unproven-onc201-bought-outside-a-trial", grade: "insufficient", uses: ["cancer-control"], line: "DIPG: the real molecule in an untested form; longer survival in two small reports cannot be attributed to it." },
  { id: "dipg-unproven-cannabis-oil", grade: "insufficient", uses: ["cancer-control"], line: "DIPG: the most used complementary treatment; mouse data only, no human trial, interactions with other medicines." },
  { id: "dipg-unproven-ketogenic-diet", grade: "insufficient", uses: ["cancer-control"], line: "DIPG: feasible for three months in a handful of children; no study measures survival." },
  { id: "dipg-unproven-repurposed-drug-cocktails", grade: "insufficient", uses: ["cancer-control"], line: "DIPG: mebendazole tolerable with limited evidence of efficacy in a phase 1 trial; no combination tested." },
];
