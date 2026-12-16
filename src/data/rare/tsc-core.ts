/**
 * Tuberous sclerosis complex: genetics, diagnosis, epidemiology and the brain, 8 December 2026.
 *
 * Part of the rare-disease round. The canonical syndrome record is `tuberous-sclerosis-complex` in
 * src/data/hereditary-gaps-2026-11.ts, which follows the precedent set there: "Syndromes are term records in the
 * genetics category, the way li-fraumeni and vhl-disease are held." Nothing here redefines it; these records sit
 * beneath it and link to it. There is no rare-disease kind and this file does not add one.
 *
 * What was read, in full text unless stated:
 *  - The 2021 International TSC Consensus Conference diagnostic criteria and surveillance and management
 *    recommendations (Northrup, Pediatric Neurology 2021). The journal article is behind a subscription and Europe
 *    PMC holds only its abstract, which was read. The criteria table and both surveillance tables were read from
 *    the publisher-formatted summary the TSC Alliance hosts
 *    (2021-Updated-TSC-DiagnosticCriteria-Surveillance-and-Management-Recommendations.pdf, read as text with
 *    pdftotext on 8 December 2026). Every feature name and threshold below is from that document.
 *  - Northrup and Krueger, Pediatric Neurology 2013, the 2012 criteria the 2021 revision updates (title and
 *    citation resolved through Crossref; abstract not read, so nothing is attributed to it beyond its existence).
 *  - Tyburczy, PLoS Genetics 2015 (mosaic and intronic variants in people with no mutation identified).
 *  - Treichel, Genetics in Medicine 2019 (phenotypes of mosaic TSC).
 *  - Ebrahimi-Fakhari, Orphanet Journal of Rare Diseases 2018, together with its 2019 correction, which replaced
 *    the published incidence figures. The corrected figures are the ones used here.
 *  - Kingswood, Orphanet Journal of Rare Diseases 2017 (TOSCA registry baseline, 2,093 patients).
 *  - Nabbout, Epilepsia Open 2019 (epilepsy in TOSCA, third interim analysis, 2,216 patients).
 *  - de Vries, Orphanet Journal of Rare Diseases 2018 (TAND in TOSCA) and de Vries, Journal of Neurodevelopmental
 *    Disorders 2020 (the six natural TAND clusters).
 *  - Kotulska, Annals of Neurology 2021 (EPISTOP), read for natural history only. The trial itself belongs to the
 *    treatment facet of this round, so there is no paper or trial record for it here, only its DOI as a link.
 *  - Kidson, Journal of Intellectual Disability Research 2025 (mortality at the Bath TSC clinic, 2016 to 2022).
 *  - Kishida, Orphanet Journal of Rare Diseases 2025 (claims-based prevalence, Shizuoka Prefecture, Japan).
 *  - He, Neuropsychiatric Disease and Treatment 2026 (CT against MRI for the intracranial features, 57 patients).
 *  - OMIM 191100 and 613254, confirmed by title through the NCBI eutils summary service.
 *
 * Every DOI was resolved through Crossref or Europe PMC and the abstract or full text read before any figure from
 * it was used here. No identifier below was written from memory.
 *
 * Sources that refused a script, named because a reader deserves to know what is missing rather than a number
 * standing in for it:
 *  - Orphanet ORPHA:805 served a browser challenge on both the current and the legacy URL, so the Orphanet
 *    prevalence class and clinical description were not read. The ORPHA code is carried on the canonical record
 *    already and is repeated here only as a link.
 *  - GeneReviews (NCBI Bookshelf NBK1220) served a reCAPTCHA challenge and was not read.
 *  - The AACR 2025 childhood cancer predisposition update for PTEN hamartoma tumour syndrome, DICER1 and TSC
 *    (Clinical Cancer Research, doi 10.1158/1078-0432.ccr-24-1947) resolved and its abstract was read, but the full
 *    text is not open and Europe PMC would not serve the author manuscript. Nothing is attributed to its body.
 */
import type { PaperInput, TermInput } from "@/lib/schema";

const asOf = "2026-12-08";
const W = (s: string) => `https://en.wikipedia.org/wiki/${s}`;
const DOI = (label: string, doi: string) => ({ label, url: `https://doi.org/${doi}` });
const ORPHA = (code: string) => ({ label: `Orphanet ORPHA:${code}`, url: `https://www.orpha.net/en/disease/detail/${code}` });
const OMIM = (n: string, label: string) => ({ label: `OMIM ${n}: ${label}`, url: `https://www.omim.org/entry/${n}` });

/** The 2021 consensus document, in the form that could actually be read. */
const NORTHRUP_2021 = DOI("Northrup, Pediatric Neurology 2021: updated international tuberous sclerosis complex diagnostic criteria and surveillance and management recommendations", "10.1016/j.pediatrneurol.2021.07.011");
const NORTHRUP_2021_PDF = {
  label: "2021 Tuberous Sclerosis Complex Diagnostic Criteria, Surveillance and Management Recommendations (the consensus tables, hosted by the TSC Alliance)",
  url: "https://www.tscalliance.org/wp-content/uploads/2022/09/2021-Updated-TSC-DiagnosticCriteria-Surveillance-and-Management-Recommendations.pdf",
};
const NORTHRUP_2013 = DOI("Northrup and Krueger, Pediatric Neurology 2013: tuberous sclerosis complex diagnostic criteria update, recommendations of the 2012 International Tuberous Sclerosis Complex Consensus Conference", "10.1016/j.pediatrneurol.2013.08.001");
const TOSCA_BASELINE = DOI("Kingswood, Orphanet Journal of Rare Diseases 2017: TOSCA registry baseline data on 2,093 patients", "10.1186/s13023-016-0553-5");
const TOSCA_EPILEPSY = DOI("Nabbout, Epilepsia Open 2019: epilepsy in tuberous sclerosis complex, findings from the TOSCA study", "10.1002/epi4.12286");
const TOSCA_TAND = DOI("de Vries, Orphanet Journal of Rare Diseases 2018: TSC-associated neuropsychiatric disorders, findings from the TOSCA natural history study", "10.1186/s13023-018-0901-8");
const TAND_CLUSTERS = DOI("de Vries, Journal of Neurodevelopmental Disorders 2020: natural clusters of TSC-associated neuropsychiatric disorders, the TOSCA TAND research project", "10.1186/s11689-020-09327-0");
const TAND_CHECKLIST = DOI("de Vries, Pediatric Neurology 2015: tuberous sclerosis associated neuropsychiatric disorders (TAND) and the TAND Checklist", "10.1016/j.pediatrneurol.2014.10.004");
const TAND_CONSORTIUM = { label: "TAND Consortium: the TAND Checklist, the screening tool the 2021 consensus names", url: "https://tandconsortium.org/checklists/" };
const EPISTOP = DOI("Kotulska, Annals of Neurology 2021: prevention of epilepsy in infants with tuberous sclerosis complex in the EPISTOP trial", "10.1002/ana.25956");
const TYBURCZY_2015 = DOI("Tyburczy, PLoS Genetics 2015: mosaic and intronic mutations in TSC1 and TSC2 explain the majority of TSC patients with no mutation identified by conventional testing", "10.1371/journal.pgen.1005637");
const TREICHEL_2019 = DOI("Treichel, Genetics in Medicine 2019: phenotypic distinctions between mosaic forms of tuberous sclerosis complex", "10.1038/s41436-019-0520-3");
const ESPED_INCIDENCE = DOI("Ebrahimi-Fakhari, Orphanet Journal of Rare Diseases 2018: incidence of tuberous sclerosis and age at first diagnosis, a national prospective surveillance study in Germany", "10.1186/s13023-018-0870-y");
const ESPED_CORRECTION = DOI("Correction to Ebrahimi-Fakhari 2018, Orphanet Journal of Rare Diseases 2019: the corrected incidence rates", "10.1186/s13023-019-1090-9");
const UK_MORTALITY = DOI("Kidson, Journal of Intellectual Disability Research 2025: mortality in tuberous sclerosis complex in the United Kingdom, 2016 to 2022", "10.1111/jir.13225");
const JAPAN_PREVALENCE = DOI("Kishida, Orphanet Journal of Rare Diseases 2025: epidemiological insights and healthcare challenges of tuberous sclerosis complex in Shizuoka Prefecture", "10.1186/s13023-025-03799-w");
const CT_MRI_2026 = DOI("He, Neuropsychiatric Disease and Treatment 2026: comparative evaluation of CT and MRI in detecting intracranial and extracranial manifestations of tuberous sclerosis complex", "10.2147/ndt.s558051");

const term = (x: Omit<TermInput, "kind" | "asOf">): TermInput => ({
  kind: "term", asOf, ...x,
  tags: ["rare-disease", "tuberous-sclerosis", ...(x.tags ?? [])],
  terms: ["tuberous-sclerosis-complex", ...(x.terms ?? [])],
});
const paper = (x: Omit<PaperInput, "kind" | "asOf">): PaperInput => ({ kind: "paper", asOf, ...x, tags: ["rare-disease", "tuberous-sclerosis", ...(x.tags ?? [])] });

/* ------------------------------------------------------------------------------------------------------------ *
 * Diagnosis
 * ------------------------------------------------------------------------------------------------------------ */

export const tscDiagnosisTerms: TermInput[] = [
  term({
    id: "tsc-diagnostic-criteria",
    name: "Diagnostic criteria for tuberous sclerosis complex (2021)",
    aka: ["2021 International TSC Consensus Conference diagnostic criteria", "TSC major and minor features", "TSC diagnostic criteria", "definite TSC", "possible TSC"],
    category: "Diagnostics & imaging",
    status: "standard-of-care",
    wikipedia: W("Tuberous_sclerosis"),
    tldr: "Tuberous sclerosis is diagnosed from a list of body signs: eleven major and seven minor. Two major signs, or one major with two minor, make the diagnosis certain. Finding a fault in the TSC1 or TSC2 gene is enough on its own, and a gene test that finds nothing does not rule the condition out.",
    simple: "Doctors look for a set of signs in the skin, brain, heart, kidneys, lungs and eyes. Some signs count for more than others. If enough of them are there, or if a gene test shows the change that causes it, the diagnosis is made.",
    summary: "Two routes to a diagnosis, clinical and genetic, set out by the 2021 International TSC Consensus Conference and unchanged in structure since 2012.\n\nThe eleven major features, with the consensus document's own thresholds: \"Hypomelanotic macules (3 or more; at least 5mm diameter)\", \"Angiofibroma (3 or more) or fibrous cephalic plaque\", \"Ungual fibromas (2 or more)\", \"Shagreen patch\", \"Multiple retinal hamartomas\", \"Multiple cortical tubers and/or radial migration lines\", \"Subependymal nodule (2 or more)\", \"Subependymal giant cell astrocytoma\", \"Cardiac rhabdomyoma\", \"Lymphangiomyomatosis (LAM)\" and \"Angiomyolipomas (2 or more)\".\n\nThe seven minor features: \"Confetti\" skin lesions, \"Dental enamel pits (3 or more)\", \"Intraoral fibromas (2 or more)\", \"Retinal achromic patch\", \"Multiple renal cysts\", \"Nonrenal hamartomas\" and \"Sclerotic bone lesions\".\n\nThresholds: definite TSC is \"2 major features or 1 major feature with 2 minor features\"; possible TSC is \"Either 1 major feature or 2 or more minor features\". One pairing is excluded: a combination of the two major features lymphangioleiomyomatosis and angiomyolipomas, with no other feature, does not meet the criteria for a definite diagnosis, because the two co-occur in sporadic lymphangioleiomyomatosis without the syndrome.\n\nThe genetic route, in the consensus document's words: \"A pathogenic variant in TSC1 or TSC2 is diagnostic for TSC. Most TSC-causing variants are sequence variants that clearly prevent TSC1 or TSC2 protein production. Some variants compatible with protein production (e.g., some missense changes) are well established as disease-causing. Other variant types should be considered with caution.\" A gene test that finds nothing does not exclude the diagnosis, and the clinical route stands on its own.\n\nTwo things changed in 2021, and the published abstract names both: \"multiple cortical tubers and/or radial migration lines\" replaced the broader 2013 term \"cortical dysplasias\", and sclerotic bone lesions were reinstated as a minor criterion. The genetic criteria were reaffirmed, with new emphasis on people who are genetically mosaic for a TSC1 or TSC2 variant.",
    notes: [
      "The criteria table, the two surveillance tables and every threshold quoted here were read from the publisher-formatted consensus summary the TSC Alliance hosts, because the Pediatric Neurology article itself is behind a subscription and Europe PMC holds only its abstract. That document spells the lung feature \"Lymphangiomyomatosis (LAM)\" in the major list; the rest of the same document, and the wider literature, use lymphangioleiomyomatosis for the same thing.",
      "The counts are written here as \"3 or more\" and so on. The consensus document uses the symbols for greater than or equal to; nothing else in the wording is altered.",
      "A clinical diagnosis needs features from more than one organ by construction, which is why the criteria are spread across skin, brain, heart, kidney, lung, eye, mouth and bone. A rare-disease page that shows only the brain features cannot carry the diagnosis on its own.",
    ],
    terms: ["tsc-genetics-inheritance", "tsc-mosaicism", "tsc-no-mutation-identified", "tsc-cortical-tubers", "tsc-subependymal-nodules", "tsc-subependymal-giant-cell-astrocytoma", "hereditary-cancer-syndromes"],
    targets: ["tsc1", "tsc2"],
    technologies: ["germline-testing"],
    keyPapers: ["paper-northrup-updated-tsc-diagnostic-criteria-pediatr-neurol-2021"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, NORTHRUP_2013, ORPHA("805")],
  }),

  term({
    id: "tsc-brain-surveillance",
    name: "Brain scans and EEG surveillance in tuberous sclerosis complex",
    aka: ["TSC brain MRI surveillance", "TSC EEG surveillance", "TSC brain monitoring schedule"],
    category: "Diagnostics & imaging",
    status: "standard-of-care",
    tldr: "At diagnosis, everyone with tuberous sclerosis has a brain scan and a brain-wave recording. Under the age of 25 the scan is repeated every one to three years to watch for a tumour called a subependymal giant cell astrocytoma. In babies the brain-wave recording is repeated every six weeks to a year, because the pattern usually changes before the first fit.",
    simple: "A scan of the brain is taken when tuberous sclerosis is first found, then again every one to three years while a person is young. Babies also have regular brain-wave recordings, because the recording often changes before the first seizure happens.",
    summary: "The 2021 consensus sets out what the brain needs at diagnosis and then for life, and the recommendations are quoted here rather than summarised because the intervals are the point.\n\nAt diagnosis or when TSC is suspected: brain magnetic resonance imaging \"to assess for the presence of tubers, subependymal nodules (SEN), migrational defects, and subependymal giant cell astrocytoma (SEGA)\"; a baseline routine electroencephalogram \"while awake and asleep\", followed by an 8 to 24 hour video recording if it is abnormal, \"especially if features of TSC-associated neuropsychiatric disorders (TAND) are also present\"; and education of parents to recognise infantile spasms and focal seizures during infancy, \"even if none have occurred at the time of first diagnosis\".\n\nAfter diagnosis: brain magnetic resonance imaging \"every 1 to 3 years in asymptomatic TSC patients younger than age 25 years to monitor for new occurrence of subependymal giant cell astrocytoma\", more often where a tumour is large, growing, or enlarging the ventricles without yet causing symptoms, and continuing periodically into adult life for anyone who had one in childhood. Electroencephalography in asymptomatic infants \"every 6 weeks up to age 12 months and every 3 months up to age 24 months, as abnormal EEG frequently precedes onset of clinical seizures\". After that, the frequency \"should be determined by clinical need rather than a specific defined interval\".\n\nWhich scan sees what, from a single-centre comparison of 57 patients (He 2026): computed tomography found subependymal calcified nodules in 46 of 46 scanned, against 13 of 19 by routine magnetic resonance imaging; magnetic resonance imaging found cortical and subcortical nodules or radial migration lines in 16 of 19, against 10 of 46 by computed tomography. The two modalities are not interchangeable, and that study is one centre's series rather than a trial.",
    notes: [
      "A six-weekly electroencephalogram through the first year of life is a heavy ask of a family, and the consensus gives its reason plainly: the recording usually changes before the first seizure, and that window is what preventive treatment trials have aimed at.",
      "The 2021 document recommends serial fundus examinations for children on vigabatrin, because visual field loss on that drug appears to correlate with total cumulative dose. The eye facet of this round owns the detail; it is named here because it belongs to the same monitoring schedule a brain clinic sets up.",
      "The surveillance recommendations are consensus, not trial output. The consensus document does not attach an evidence grade to each interval, and none is invented here.",
    ],
    terms: ["tsc-diagnostic-criteria", "tsc-subependymal-giant-cell-astrocytoma", "tsc-epilepsy", "tsc-infantile-spasms", "tsc-tand"],
    technologies: ["mri"],
    keyPapers: ["paper-northrup-updated-tsc-diagnostic-criteria-pediatr-neurol-2021"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, CT_MRI_2026],
  }),
];

/* ------------------------------------------------------------------------------------------------------------ *
 * Genetics and inheritance
 * ------------------------------------------------------------------------------------------------------------ */

export const tscGeneticsTerms: TermInput[] = [
  term({
    id: "tsc-genetics-inheritance",
    name: "TSC1, TSC2 and how tuberous sclerosis is inherited",
    aka: ["TSC genetics", "TSC1 and TSC2 inheritance", "TSC inheritance", "hamartin and tuberin"],
    category: "genetics",
    status: "established",
    wikipedia: W("Tuberous_sclerosis"),
    tldr: "Tuberous sclerosis is caused by a fault in one of two genes, TSC1 or TSC2. A parent who carries the change in all their cells has a one in two chance of passing it on, but in about two-thirds of people the fault is new and neither parent has the condition. TSC2 faults are about three times as common as TSC1 faults and tend to cause more.",
    simple: "One changed gene, either TSC1 or TSC2, causes tuberous sclerosis. Most people with it are the first in their family. If a parent carries the change in all their cells, each child has a one in two chance of having it too.",
    summary: "Autosomal dominant. TSC1 sits on chromosome 9q34 and encodes hamartin; TSC2 sits on chromosome 16p13 and encodes tuberin. The two proteins form a complex that restrains mTORC1, so losing either releases the growth signal, which is why the hamartomas of TSC appear in so many organs at once and why mTOR inhibitors act on several of them. OMIM holds the two as separate entries, 191100 for TSC1 and 613254 for TSC2.\n\nWho carries what. In the TOSCA registry, 1,000 of 2,216 enrolled patients had molecular testing: 644 (64.4%) had a TSC2 variant, 197 (19.7%) a TSC1 variant, 6 (0.6%) variants in both, and no variant was identified in 144 (14.4%). Tyburczy's review of the testing literature gives 75 to 90% as the proportion of people meeting clinical criteria in whom a TSC1 or TSC2 variant is found, and 60 to 70% of cases as sporadic, reflecting a high spontaneous mutation rate in the two genes.\n\nHow it reaches a child. About one-third of people inherit the variant from a parent and two-thirds have a new, post-zygotic or de novo change (Treichel 2019). TOSCA recorded TSC as inherited from one parent in 51 patients and affected relatives in 500 of 2,216 (22.6%). In the small Treichel study, 16 of 26 children (62%) of a germline parent had TSC, against 1 of 12 (8%) children of a mosaic parent.\n\nGenotype and what follows. TSC2 is associated with more of the disease than TSC1, and the association is consistent rather than deterministic. Among TOSCA participants with epilepsy and a known variant, infantile spasms were reported in 47.3% of those with a TSC2 variant against 23% with TSC1. Both genes have been reported across the full range of intellectual ability, from high measured intelligence to profound intellectual disability, and people with no variant identified sit between the two groups. A genotype is therefore useful for counselling and for surveillance intensity, and it is not a forecast for one child.",
    notes: [
      "Two things a family is owed at the point of testing, both in the 2021 consensus: a three-generation family history \"to assess for additional family members at risk of TSC\", and testing offered \"for family counseling or when TSC diagnosis is in question but cannot be clinically confirmed\". Parents of a child with an apparently new variant are examined themselves, because a mildly affected or mosaic parent changes the recurrence figure.",
      "OnCo holds TSC1 and TSC2 as target records already, with their HGNC, Ensembl and UniProt identifiers; this record is about what a variant in either means for a family rather than about the genes themselves.",
      "The TSC1 to TSC2 ratio above is from a registry of people attending specialist TSC clinics, which will over-represent more severely affected people. It is not a population estimate.",
    ],
    targets: ["tsc1", "tsc2", "mtor"],
    terms: ["tsc-diagnostic-criteria", "tsc-mosaicism", "tsc-no-mutation-identified", "germline-vs-somatic", "hereditary-cancer-syndromes"],
    technologies: ["germline-testing", "pi3k-akt-mtor-inhibitors"],
    drugs: ["everolimus", "sirolimus"],
    related: ["li-fraumeni", "vhl-disease", "neurofibromatosis-type-1"],
    keyPapers: ["paper-northrup-updated-tsc-diagnostic-criteria-pediatr-neurol-2021", "paper-kingswood-tosca-baseline-ojrd-2017", "paper-treichel-mosaic-tsc-phenotypes-genet-med-2019", "paper-tyburczy-mosaic-intronic-mutations-tsc-plos-genet-2015"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, TOSCA_BASELINE, TREICHEL_2019, TYBURCZY_2015, OMIM("191100", "tuberous sclerosis 1"), OMIM("613254", "tuberous sclerosis 2")],
  }),

  term({
    id: "tsc-mosaicism",
    name: "Mosaic tuberous sclerosis complex",
    aka: ["mosaic TSC", "low-level mosaicism in TSC", "segmental tuberous sclerosis", "TSC variant allele fraction"],
    category: "genetics",
    status: "established",
    tldr: "In some people the TSC1 or TSC2 change is present in only a fraction of their cells, because it happened after conception rather than in the egg or sperm. A standard blood test can miss it entirely. Some people have fewer signs of the condition, while others are as affected as people who carry the change in all their cells.",
    simple: "Sometimes the gene change is only in some of the body's cells, not all of them. That can make the condition milder and harder to find on a blood test, and a child can still inherit the change.",
    summary: "A post-zygotic TSC1 or TSC2 variant leaves a person made of two cell populations, one normal and one carrying the change. Treichel and colleagues defined mosaicism in this study as a variant allele fraction below 40%, and in practice the fractions are far lower than that: in Treichel's series the median fraction in blood was 1.35% (range 0 to 19%), and none of the 16 patients tested in blood exceeded 20%, the usual limit of detection for Sanger sequencing. Next-generation sequencing detected a variant above 1% in 9 of those 16.\n\nWhere to look. Skin tumours carry the variant at higher fractions than blood or saliva. Across 36 samples from 19 mosaic patients, a variant was found in 31 (86%); cultured fibroblasts from the lesion had a median fraction of 10% against 3.3% in whole tumour tissue, and in one person the mean was 10.8% in the dermis of four angiofibromas and 5.7% in four other whole lesions. Testing a skin lesion may help when a blood test misses the change.\n\nWhat it looks like. Facial angiofibromas distributed asymmetrically or on one side were the marker Treichel tested, and the group with asymmetrical lesions had fewer skin findings, fewer internal findings and fewer findings in total than people with a germline variant. Symmetrical-angiofibroma mosaics were often indistinguishable from germline disease. The brain pattern separated the groups: tubers without subependymal nodules was the commonest brain picture in asymmetrical mosaics (6 of 7, 86%) against 6 of 26 (23%) with germline disease, and no asymmetrical mosaic had both tubers and nodules, a combination seen in 20 of 26 (77%) germline patients. The fraction in blood correlated with the number of major features present, and with having subependymal nodules at all (9.1% against 1.7%). Angiomyolipoma and lymphangioleiomyomatosis rates did not differ between the groups.\n\nIn this study, 1 of 12 children (8%) of a mosaic parent had TSC, against 16 of 26 (62%) of a germline parent. These small groups cannot tell an individual family how likely a child is to inherit the change.",
    notes: [
      "The 2021 consensus reaffirmed the genetic criteria while highlighting \"recent findings that some individuals with TSC are genetically mosaic for variants in TSC1 or TSC2\". A variant found at 1% in blood still makes the diagnosis.",
      "Treichel's cohort of 112 patients was recruited at one centre and enriched for women with lymphangioleiomyomatosis: 50 of the 52 studied were female. The brain and skin comparisons hold within the cohort; the proportions are not population figures.",
      "A separate Genetics in Medicine paper on low-level mosaicism, its prevalence and the risk of disease transmission (Tyburczy 2019, with a 2021 correction) is not open access and was not read, so nothing is attributed to it here. It is the obvious next source for whoever extends this record.",
    ],
    targets: ["tsc1", "tsc2"],
    terms: ["tsc-genetics-inheritance", "tsc-no-mutation-identified", "tsc-diagnostic-criteria", "tsc-subependymal-nodules", "germline-vs-somatic", "vaf"],
    technologies: ["germline-testing"],
    keyPapers: ["paper-treichel-mosaic-tsc-phenotypes-genet-med-2019", "paper-tyburczy-mosaic-intronic-mutations-tsc-plos-genet-2015", "paper-northrup-updated-tsc-diagnostic-criteria-pediatr-neurol-2021"],
    links: [TREICHEL_2019, TYBURCZY_2015, NORTHRUP_2021],
  }),

  term({
    id: "tsc-no-mutation-identified",
    name: "No mutation identified in tuberous sclerosis complex",
    aka: ["NMI TSC", "TSC with no mutation identified", "negative genetic test in TSC"],
    category: "genetics",
    status: "established",
    tldr: "About one person in seven who clearly has tuberous sclerosis gets a negative gene test. That does not mean the diagnosis is wrong. When one research study looked harder, it found the change in 45 of 53 such people: most were mosaic, present in only a fraction of cells, or sat deep inside the gene where routine tests do not read.",
    simple: "Sometimes the gene test comes back normal even though a person plainly has tuberous sclerosis. Better tests usually find the change. A normal result does not undo the diagnosis.",
    summary: "Between 10 and 15% of people who meet the clinical criteria have no TSC1 or TSC2 variant found after exon-based Sanger sequencing and testing for large deletions. TOSCA, which tested 1,000 of 2,216 patients, recorded no variant identified in 144 (14.4%).\n\nTyburczy's study is the one that explains most of it. Fifty-three people with a clinical diagnosis and no mutation identified were sequenced across the whole genomic extent of TSC1 and TSC2, in blood, saliva and biopsies of TSC skin tumours. A pathogenic variant was found in 45 of 53 (85%): in TSC2 in 37 (82%) and TSC1 in 8 (18%), the usual split. Of those 45, 26 (58%) were mosaic, at mutant allele fractions from 0.21% to 34%. Splice site variants accounted for 18 (40%), many of them intronic and well away from the exon boundaries that routine panels read. Six of the 53 (11%) had plain heterozygous coding or consensus splice-site variants that earlier testing had simply missed. Skin tumour biopsies yielded a higher detection rate than blood or saliva.\n\nTwo things follow. First, a negative gene test in someone who meets clinical criteria is a limitation of the assay far more often than a different diagnosis, and the clinical criteria stand alone. Second, there is no good evidence for a third TSC gene: the same study sequenced the coding regions of DEPTOR, PRAS40, TBC1D7, DEPDC5, NPRL2 and NPRL3, the leading candidates on the mTOR pathway, and found no pathogenic variant in any of them.\n\nPhenotype. People with no mutation identified have, as a group, milder features than those with an identified TSC2 variant, and their intellectual profiles sit between the TSC1 and TSC2 groups. Both patterns are consistent with many of them being mosaic.",
    notes: [
      "Eight of Tyburczy's 53 still had no variant found after whole-gene sequencing of both genes in several tissues. The honest statement is that a small group remains unexplained, not that the search is finished.",
      "What this means for a family offered testing: a negative result changes the recurrence conversation very little on its own, because an undetected mosaic variant in a parent and an undetected germline variant carry different risks and the test cannot tell them apart. Examining both parents clinically is what the 2021 consensus asks for.",
      "A 2026 paper in Human Mutation on TSC1 and TSC2 messenger RNA processing alterations in patients with negative conventional testing was found in the literature search but not read in this round. It is named as the next source rather than cited for any figure.",
    ],
    targets: ["tsc1", "tsc2"],
    terms: ["tsc-genetics-inheritance", "tsc-mosaicism", "tsc-diagnostic-criteria", "germline-vs-somatic"],
    technologies: ["germline-testing"],
    keyPapers: ["paper-tyburczy-mosaic-intronic-mutations-tsc-plos-genet-2015", "paper-kingswood-tosca-baseline-ojrd-2017"],
    links: [TYBURCZY_2015, TOSCA_BASELINE, NORTHRUP_2021],
  }),
];

/* ------------------------------------------------------------------------------------------------------------ *
 * Epidemiology
 * ------------------------------------------------------------------------------------------------------------ */

export const tscEpidemiologyTerms: TermInput[] = [
  term({
    id: "tsc-epidemiology",
    name: "How common tuberous sclerosis complex is, and when it is found",
    aka: ["TSC incidence", "TSC prevalence", "TSC epidemiology", "age at diagnosis in TSC"],
    category: "epidemiology",
    status: "established",
    tldr: "Tuberous sclerosis is usually quoted as affecting about one baby in 6,000. The only prospective national count, from Germany, put it between one in 11,180 and one in 22,360 births after correcting for under-reporting. It is most often found in the first year of life, and increasingly before birth, because the heart tumours show on a routine pregnancy scan.",
    simple: "Tuberous sclerosis is rare: roughly one baby in several thousand. It is usually found in the first year of life, and sometimes on a scan before a baby is born.",
    summary: "The figure in general circulation is about 1 in 6,000 live births, which several reviews give and which this record repeats as what the literature quotes rather than as a measurement. The underlying counts are few and they disagree, for the reason every rare-disease count disagrees: a mild case that is never diagnosed is never counted.\n\nThe one prospective national count. A two-year surveillance study across Germany (March 2015 to February 2017) identified 86 children under 18 with a new diagnosis of definite or possible TSC under the 2012 criteria. The published annual incidence figures were wrong and a 2019 correction replaced them: a minimum of 1 in 27,312 live births from the raw notifications, and approximately 1 in 11,180 to 1 in 22,360 after correcting for under-reporting using earlier data from the same surveillance system. The corrected figures, not the originals, are the ones to use.\n\nWhen it is found. In the same German cohort the median age at diagnosis was 6 months, with a range from 5 months before birth to 197 months of age; excluding those diagnosed before birth, the median was 11 months. Cardiac rhabdomyoma was detected by prenatal ultrasound in 22.1%. The three commonest features at diagnosis were central nervous system involvement (73.3%, of whom 95.2% had had seizures), skin involvement (58.1%, most often hypomelanotic macules, in 92%) and cardiac rhabdomyoma (about half). The overall rate of a seizure disorder was 69.8%. In the international TOSCA registry the median age at diagnosis was 1 year, with a range to 69, and 6.5% were diagnosed before birth.\n\nAdults who were never diagnosed as children. A claims-based study of 1,401,399 people covered in Shizuoka Prefecture, Japan in 2019 identified 85 with TSC, an unadjusted prevalence of 6.07 per 100,000 rising to 10.2 per 100,000 after adjustment for the prefecture's age structure. Prevalence was highest at ages 0 to 19 (18.29 per 100,000 in males, 15.38 in females) and lowest at 65 and over (2.37 and 2.24), and 16% of the 125 patients were first diagnosed after the age of 65, at a median age of 74.5. An administrative database counts people in contact with services under a recorded code, so it will sit below a clinical count; the age gradient is the finding worth keeping, and a late first diagnosis is a real event rather than an artefact.\n\nMen and women are affected equally. Germany recorded 55.8% male among new diagnoses, TOSCA 52.1% female of 2,216, and Shizuoka 48.2% male.\n\nSurvival and causes of death. At one United Kingdom specialist clinic in Bath, 19 of 369 people seen between 2016 and 2022 died. Median age at death was 41 years (range 21 to 73); 15 of the 19 (79%) had intellectual disability and 13 (68%) severe intellectual disability. Nine deaths had a TSC-related cause: three from aspiration pneumonia or respiratory failure around seizures, one probable sudden unexpected death in epilepsy, one status epilepticus with sepsis, one fatal bleed after a seizure, one obstructive hydrocephalus caused by a subependymal giant cell astrocytoma, one metastatic pancreatic neuroendocrine tumour and one obstruction of the inferior vena cava by a liver angiomyolipoma. Among those who died, the median age at death was 40 years for the 17 with epilepsy and 70 for the two without. This small group from one specialist clinic cannot tell us how long someone with TSC is likely to live.",
    notes: [
      "The widely repeated range \"1 in 5,800 to 13,520 live births\" needs care. The 13,520 end traces to the Ebrahimi-Fakhari 2018 paper's original incidence calculation, which the authors corrected in 2019 to 1 in 11,180 to 1 in 22,360. Anything still quoting 1 in 6,760 to 1 in 13,520 for Germany is quoting the uncorrected figure.",
      "The 1 in 5,800 end of that range is from Osborne, Fryer and Webb, Annals of the New York Academy of Sciences 1991. That citation resolved, but Europe PMC holds no abstract for it and the full text was not read, so no figure is attributed to it here.",
      "Orphanet ORPHA:805 would give a prevalence class for TSC. Both the current and the legacy Orphanet URLs served a browser challenge to a plain request on 8 December 2026, so the Orphanet figure is a named gap in this record rather than a number.",
      "Three figures a reader may want and this record cannot give: a United Kingdom incidence or prevalence estimate, a life expectancy, and the proportion of people with TSC who are never diagnosed. No source read in this round supports any of the three.",
    ],
    terms: ["tsc-diagnostic-criteria", "tsc-genetics-inheritance", "tsc-epilepsy", "tsc-intellectual-disability-and-autism"],
    keyPapers: ["paper-ebrahimi-fakhari-tsc-incidence-first-diagnosis-ojrd-2018", "paper-kidson-tsc-mortality-uk-jidr-2025", "paper-kingswood-tosca-baseline-ojrd-2017"],
    links: [ESPED_INCIDENCE, ESPED_CORRECTION, JAPAN_PREVALENCE, UK_MORTALITY, TOSCA_BASELINE, ORPHA("805")],
  }),
];

/* ------------------------------------------------------------------------------------------------------------ *
 * The brain: structural lesions
 * ------------------------------------------------------------------------------------------------------------ */

export const tscBrainTerms: TermInput[] = [
  term({
    id: "tsc-cortical-tubers",
    name: "Cortical tubers and radial migration lines",
    aka: ["cortical tuber", "cortical tubers in TSC", "radial migration lines", "cortical dysplasia in TSC", "transmantle sign"],
    category: "Pathology",
    status: "established",
    tldr: "Cortical tubers are firm patches in the outer layer of the brain, formed before birth, where nerve cells did not finish moving to where they were going. Radial migration lines are the trails they left behind. They are not cancers and they do not grow, but they are where most seizures in tuberous sclerosis start.",
    simple: "Tubers are small firm patches in the brain that formed before birth. They are not cancer and they do not get bigger. They are often where seizures begin.",
    summary: "Tubers are developmental malformations of the cortex, present from before birth, in which neurons and glia failed to complete their outward migration and differentiation. Radial migration lines are the linear streaks of the same abnormal tissue running from the ventricle to the cortex along the path those cells took. Together they are a major diagnostic feature, and since 2021 the criteria name them explicitly: \"Multiple cortical tubers and/or radial migration lines\" replaced the broader 2013 wording \"cortical dysplasias\".\n\nHow common. Cortical tubers were the most frequently reported neurological manifestation in the TOSCA registry, in 82.2% of 2,093 patients at baseline. They are present very early: in the EPISTOP cohort of infants enrolled in the first weeks of life, tubers were seen on brain magnetic resonance imaging in 73 to 100% of each treatment group and radial migration lines in 67 to 86%.\n\nHow they are seen. Tubers appear as high-signal lesions on T2-weighted and FLAIR magnetic resonance imaging. Magnetic resonance imaging is much better at finding them than computed tomography: in a 57-patient series, cortical and subcortical nodules or radial migration lines were found in 16 of 19 scanned by magnetic resonance imaging (84.2%) against 10 of 46 by computed tomography (21.7%).\n\nWhat they do. Tubers do not grow and they do not become malignant, which is the thing a parent most needs to hear and the thing most easily lost next to the word \"tumour\". What they do is generate seizures: the tissue is epileptogenic, and identifying which tuber is driving the seizures is the central problem of epilepsy surgery in TSC. Tuber burden has been measured as a volume fraction of the brain in infant cohorts, which is how EPISTOP reported it, and it varies widely between children with the same genotype.",
    notes: [
      "Tubers and radial migration lines are malformations, not neoplasms. They sit on a cancer site because TSC is a tumour predisposition syndrome, and they are the part of the syndrome that is not a tumour.",
      "Which tuber causes which seizure is not answerable from a structural scan alone. The 2021 consensus asks that surgical assessment happen \"at epilepsy surgery centers with expertise in TSC\", and gives \"special consideration\" to children experiencing neurological regression at younger ages.",
      "EPISTOP reported median tuber volume as a proportion of total brain volume by arm, with ranges from 0.000 to 14.43%. No source read in this round relates tuber burden to a later outcome in a way that could be stated as a figure.",
    ],
    terms: ["tsc-diagnostic-criteria", "tsc-subependymal-nodules", "tsc-epilepsy", "tsc-brain-surveillance"],
    technologies: ["mri"],
    keyPapers: ["paper-kingswood-tosca-baseline-ojrd-2017", "paper-northrup-updated-tsc-diagnostic-criteria-pediatr-neurol-2021"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, TOSCA_BASELINE, EPISTOP, CT_MRI_2026],
  }),

  term({
    id: "tsc-subependymal-nodules",
    name: "Subependymal nodules",
    aka: ["subependymal nodule", "SEN", "subependymal nodules in TSC", "candle guttering"],
    category: "Pathology",
    status: "established",
    tldr: "Subependymal nodules are small lumps on the inner lining of the fluid spaces of the brain. Most stay the same size for life and cause nothing at all. A few, those near a narrow channel called the foramen of Monro, can grow into a tumour called a subependymal giant cell astrocytoma, which is why the brain is scanned every one to three years while a person is young.",
    simple: "These are small lumps on the lining of the fluid spaces inside the brain. Nearly all of them never cause any trouble. A few grow, so scans are repeated while a person is young.",
    summary: "Nodules of abnormal glial and neuronal tissue along the wall of the lateral ventricles, usually along the caudothalamic groove, often calcifying with age. Two or more is a major diagnostic feature: \"Subependymal nodule (2 or more)\".\n\nHow common. Subependymal nodules were reported in 78.2% of 2,093 patients at TOSCA baseline, second only to cortical tubers. In infants enrolled in EPISTOP within the first weeks of life, nodules were present in 87 to 100% of each group, so they are there from the beginning rather than appearing later.\n\nHow they are seen. Calcified nodules are a computed tomography finding above all: in a 57-patient series, subependymal calcified nodules were found in 46 of 46 computed tomography scans (100%) against 13 of 19 routine magnetic resonance imaging scans (68.4%), and they measured 2 to 10 mm, mostly in the body, atrium and foramen of Monro regions of the lateral ventricles.\n\nWhy they are followed. A nodule at or near the foramen of Monro, the narrow channel between the lateral and third ventricles, is the lesion that can enlarge into a subependymal giant cell astrocytoma and obstruct the flow of cerebrospinal fluid. Most nodules never do. The surveillance interval of brain magnetic resonance imaging every one to three years under the age of 25 exists for the few that do.\n\nHaving nodules is also a marker of how widely the TSC variant is distributed through the body. In mosaic TSC the average variant fraction in blood was 9.1% in those with nodules against 1.7% in those without, and in the group with asymmetrical facial angiofibromas, the mildest mosaic group, tubers without nodules was the commonest brain picture (6 of 7) and no one had both.",
    notes: [
      "The line between a large subependymal nodule and a small subependymal giant cell astrocytoma is not sharp, and the two are a continuum rather than two diseases. TOSCA used a deliberately broad definition of the tumour, \"the presence of a lesion near the foramen of Monro without specific criteria for size or growth\", which is one reason its 24.4% figure is higher than some others.",
      "Nodules calcify over time, which means an old computed tomography scan can show them clearly while a modern magnetic resonance scan of the same brain shows them poorly. Neither scan is wrong.",
    ],
    terms: ["tsc-diagnostic-criteria", "tsc-cortical-tubers", "tsc-subependymal-giant-cell-astrocytoma", "tsc-mosaicism", "tsc-brain-surveillance"],
    technologies: ["mri"],
    keyPapers: ["paper-kingswood-tosca-baseline-ojrd-2017", "paper-treichel-mosaic-tsc-phenotypes-genet-med-2019"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, TOSCA_BASELINE, CT_MRI_2026, TREICHEL_2019],
  }),

  term({
    id: "tsc-subependymal-giant-cell-astrocytoma",
    name: "Subependymal giant cell astrocytoma (SEGA)",
    aka: ["SEGA", "subependymal giant cell astrocytoma", "SEGA in tuberous sclerosis", "giant cell astrocytoma"],
    category: "Pathology",
    status: "established",
    wikipedia: W("Subependymal_giant_cell_astrocytoma"),
    tldr: "A subependymal giant cell astrocytoma is a slow-growing brain tumour that sits near a narrow channel inside the brain and can block the flow of fluid. It is not a cancer and it does not spread. About one person in four with tuberous sclerosis is found to have one, usually in childhood, and it is treated by surgery or by a tablet that shrinks it.",
    simple: "This is a slow-growing brain growth that can block fluid draining inside the brain. It is not cancer and it does not spread. It can be removed by an operation, or shrunk with a tablet.",
    summary: "A low-grade glial tumour arising at or near the foramen of Monro, typically from a subependymal nodule, with large ganglion-like cells and hyperactive mTORC1. It projects into the lateral ventricle and enhances strongly with contrast; calcification or cystic change makes the enhancement patchy. It does not metastasise. The problem it causes is mechanical: growth at the foramen of Monro obstructs cerebrospinal fluid and raises intracranial pressure.\n\nHow common, and when. In TOSCA, 510 of 2,093 patients (24.4%) had ever been diagnosed with one, using a deliberately broad definition: a lesion near the foramen of Monro with no size or growth criterion. Median age at diagnosis was 8 years (range 0 to 51). It was diagnosed before age 2 in 132 (26.4%), before 18 in 278 (55.6%) and after 18 in 90 (18%). Of the 422 present at enrolment, 195 (46.2%) were bilateral and 155 (36.7%) had grown since the previous scan; growth was recorded in 10 of 93 patients whose tumour was first diagnosed after 18. Growth is commonest between ages 5 and 18 and is not confined to childhood. In a 57-patient imaging series, 11 (19.3%) had a tumour, usually an irregular lobulated mass at the anterior horn or foramen of Monro.\n\nWhat the consensus asks for. Brain magnetic resonance imaging every one to three years while asymptomatic and under 25, more often for a large or growing tumour or one \"causing ventricular enlargement but yet are still asymptomatic\", with patients and families \"educated regarding the potential of new symptoms\", and continued periodic imaging into adult life for anyone who had one as a child. For treatment: \"Surgical resection should be performed for acutely symptomatic SEGA. Cerebral spinal fluid diversion (shunt) may also be necessary. Either surgical resection or medical treatment with mechanistic target of rapamycin inhibitors (mTORi) may be used for growing but otherwise asymptomatic SEGA. For large tumors, if clinical condition enables, neoadjuvant treatment with mTORi may facilitate surgery.\" The choice is explicitly a conversation: the consensus names complication risks, adverse effects, cost, length of treatment and the effect on other TSC problems as things to weigh together. The treatment facet of this round owns the drug and surgical evidence.\n\nHydrocephalus. Obstruction of cerebrospinal fluid flow is how this tumour harms people, and it can be fatal: one of the 19 deaths in the recent United Kingdom clinic series was from obstructive hydrocephalus caused by a subependymal giant cell astrocytoma. New or worsening headache, vomiting, drowsiness, double or blurred vision, or a sudden unexplained change in behaviour in someone with TSC is a reason to contact the treating team the same day. The 2021 consensus makes the behaviour point directly: \"Sudden and unexpected change in behavior should prompt physical evaluation to look at potential medical causes (e.g., SEGA, seizures, renal disease, medications).\"",
    notes: [
      "A reader will meet the word astrocytoma and think of a brain cancer. This is a World Health Organization grade 1 tumour that does not spread; the risk it carries is pressure, not invasion. Saying so first is the whole job of this record's opening.",
      "No source read in this round gives the proportion of people with a subependymal giant cell astrocytoma who develop hydrocephalus. The literature on hydrocephalus in TSC is dominated by case reports. That is a named gap, not a small number.",
      "OnCo already holds a general record for obstructive hydrocephalus, written for diffuse midline glioma. It is linked rather than duplicated here. The TSC-specific point is the site: the foramen of Monro, not the fourth ventricle.",
      "TOSCA's 24.4% is higher than figures from series that require a size or growth criterion. The definition is stated above so the number can be compared rather than quoted bare.",
    ],
    terms: ["tsc-diagnostic-criteria", "tsc-subependymal-nodules", "tsc-brain-surveillance", "hydrocephalus"],
    targets: ["tsc1", "tsc2", "mtor"],
    drugs: ["everolimus", "sirolimus"],
    technologies: ["mri", "pi3k-akt-mtor-inhibitors"],
    keyPapers: ["paper-kingswood-tosca-baseline-ojrd-2017", "paper-northrup-updated-tsc-diagnostic-criteria-pediatr-neurol-2021", "paper-kidson-tsc-mortality-uk-jidr-2025"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, TOSCA_BASELINE, UK_MORTALITY, CT_MRI_2026],
  }),
];

/* ------------------------------------------------------------------------------------------------------------ *
 * The brain: epilepsy and neurodevelopment
 * ------------------------------------------------------------------------------------------------------------ */

export const tscNeurologyTerms: TermInput[] = [
  term({
    id: "tsc-epilepsy",
    name: "Epilepsy in tuberous sclerosis complex",
    aka: ["TSC epilepsy", "seizures in tuberous sclerosis", "TSC-associated epilepsy", "focal seizures in TSC", "drug-resistant epilepsy in TSC"],
    category: "Clinical",
    status: "established",
    tldr: "Most people with tuberous sclerosis have epilepsy. In an international registry, about four in five of those with epilepsy had a diagnosis before their second birthday. About three in five people treated for focal seizures had them under control when they joined the registry.",
    simple: "Most people with tuberous sclerosis have seizures, usually starting as a baby. Medicines stop them for many people but not everyone, so a specialist team is important.",
    summary: "The commonest and earliest problem in TSC, and the one that most shapes development.\n\nHow common, and when. Epilepsy was reported in 1,852 of 2,216 patients (83.6%) at TOSCA baseline, and in about 79% of them it had been diagnosed before the age of 2. Published prevalence across studies runs from 62% to 93%. Within the epilepsy group, 1,250 (67.5%) had a history of focal seizures and 720 (38.9%) of infantile spasms, and the two co-occurred in 380 (20.5%). Mean age at diagnosis of focal seizures was 2.7 years (median 1, range under 1 to 66). Onset later in life happens: seven patients were first diagnosed with focal seizures after the age of 40, so the risk does not close with childhood.\n\nGenotype. Among people with epilepsy and a known variant, infantile spasms were reported in 47.3% of those with a TSC2 variant against 23% with TSC1. Focal seizures were similar between the two (71.9% and 74.3%).\n\nTreatment at registry entry. Of 1,226 TOSCA patients treated for focal seizures, 713 (58.2%) were controlled, 9 (0.7%) resolved spontaneously and 466 (38.0%) were not controlled. Outcomes were missing for 38 people (3.1%). GABAergic drugs were the commonest treatment (65.5%); mTOR inhibitors were used in 7.7%, surgery in 6.9%, the ketogenic diet in 4.7% and vagus nerve stimulation in 3.8%. Despite the high rate of refractory epilepsy, the registry authors noted that the ketogenic diet and epilepsy surgery were not commonly used.\n\nSeizure control and learning. Among those with focal seizures and an assessment of intellectual ability, normal intellectual ability was recorded in 47.5% of those whose seizures were controlled against 26.8% of those whose seizures were not; among those with a history of infantile spasms, 23.5% against 7.9%. Fewer than half of each group had an assessment. These records cannot tell us whether bringing seizures under control improved learning.\n\nWhat the consensus asks for. Antiseizure medication for seizure types other than infantile spasms \"should generally follow that of other epilepsies\". Everolimus and a specific cannabidiol formulation are approved by regulatory authorities for seizures associated with TSC, and the consensus is explicit that \"No comparative effectiveness data exist to recommend ASM, everolimus, cannabidiol, or dietary therapies over one another in specific subsets of patients.\" Epilepsy surgery \"should be considered for medically refractory TSC patients at epilepsy surgery centers with expertise in TSC\", with special consideration for younger children experiencing neurological regression. The treatment facet of this round owns the drugs, the surgery and the trials.",
    notes: [
      "Seizures contributed to some deaths in the Bath clinic review. Among nine deaths classed as TSC-related, the authors described two likely cases of aspiration pneumonia after seizures and a third possible case recorded as respiratory failure. They also reported one probable sudden unexpected death in epilepsy, one death in status epilepticus after sepsis and one fatal bleed after a seizure.",
      "TOSCA recruited through specialist clinics in 31 countries. The epilepsy figures describe the patients who attended those clinics and their most recent records at enrolment.",
      "Only 45% of TOSCA patients with focal seizures had any formal assessment of intellectual ability, and intellectual outcome by seizure control is drawn from that subset.",
    ],
    terms: ["tsc-infantile-spasms", "tsc-cortical-tubers", "tsc-brain-surveillance", "tsc-tand", "tsc-intellectual-disability-and-autism", "tsc-diagnostic-criteria"],
    drugs: ["everolimus"],
    targets: ["tsc1", "tsc2", "mtor"],
    keyPapers: ["paper-nabbout-epilepsy-tosca-epilepsia-open-2019", "paper-northrup-updated-tsc-diagnostic-criteria-pediatr-neurol-2021", "paper-kidson-tsc-mortality-uk-jidr-2025"],
    links: [TOSCA_EPILEPSY, NORTHRUP_2021, NORTHRUP_2021_PDF, UK_MORTALITY],
  }),

  term({
    id: "tsc-infantile-spasms",
    name: "Infantile spasms in tuberous sclerosis complex",
    aka: ["infantile spasms", "epileptic spasms", "West syndrome in TSC", "infantile epileptic spasms syndrome", "hypsarrhythmia"],
    category: "Clinical",
    status: "established",
    tldr: "Infantile spasms are brief clusters of stiffening or jerking in a baby, often as they wake, and they need treatment the same week. About two in five people with tuberous sclerosis and epilepsy in an international registry had a history of spasms. Parents are taught to recognise them at diagnosis, before any have happened, because the first one is usually seen at home.",
    simple: "Infantile spasms are quick clusters of stiffening or jerking in a baby. They need to be seen by a doctor straight away. Parents of babies with tuberous sclerosis are shown what they look like in advance.",
    summary: "The epilepsy of the first year of life in TSC, and the one where timing changes the outcome.\n\nHow common, and when. A history of infantile spasms was reported in 720 of 1,852 TOSCA patients with epilepsy (38.9%), rising to 46.8% in those whose epilepsy was diagnosed before age 2. Mean age at diagnosis was 0.4 years (median under 1, range under 1 to 30 years), and most spasms began before age 2. The paper’s age categories add up to more than the 720 people with spasms. Among participants with epilepsy, spasms were more than twice as common with a TSC2 variant as with TSC1 (47.3% against 23%). Where spasms and focal seizures both occurred, spasms came first in 242 patients and focal seizures first in 63.\n\nWhat the consensus asks for. During infancy, parents are educated \"to recognize infantile spasms and focal seizures, even if none have occurred at the time of first diagnosis\". A routine electroencephalogram is repeated \"every 6 weeks up to age 12 months and every 3 months up to age 24 months, as abnormal EEG frequently precedes onset of clinical seizures\". On treatment: \"Vigabatrin is the recommended first-line therapy for infantile spasms. Adrenocorticotropic hormone (ACTH), synthetic ACTH or prednisolone can be used if treatment with full-dose vigabatrin for 2 weeks has not correlated with clinical and EEG improvement.\"\n\nTreatment at registry entry. In TOSCA, 696 of 720 (96.7%) received treatment. The study reported control in 530 (76.3%), spontaneous resolution in 23 (3.3%), ongoing spasms in 108 (15.5%) and unknown outcomes in 34 (4.9%). Those counts add up to one fewer person than the treatment count. Among those treated, GABAergic drugs were used in 78.7% and adrenocorticotropic hormone in 17.5%. Among those assessed, the study recorded normal intellectual ability in 23.5% of those whose spasms were controlled against 7.9% of those whose spasms continued. These records cannot establish cause and effect.\n\nNatural history and the case for acting before the first seizure. The EPISTOP study followed infants with TSC from the first weeks of life with serial electroencephalography and found that epileptiform activity on the recording usually appeared before any clinical seizure; this is the observation the whole surveillance schedule rests on. In EPISTOP's pooled analysis, no infant who started vigabatrin when epileptiform activity appeared went on to develop infantile spasms, against 10 of 25 (40%) treated conventionally, and drug-resistant epilepsy at 24 months was 28% against 64%. Median time from birth to the first clinical seizure was day 614 with preventive treatment against day 124 with conventional treatment. EPISTOP's own cognitive and autism outcomes at 2 years did not differ significantly between the arms, and its numbers are small, 27 infants randomised and 27 in the open-label arm. The trial itself belongs to the treatment facet of this round; what belongs here is its natural history finding, that the recording changes first.",
    notes: [
      "What a spasm looks like matters more than the word. It is a brief, sudden stiffening or jerk, usually of the neck, trunk and arms, coming in clusters of several over a few minutes, commonly as a baby wakes or falls asleep. A baby may cry afterwards. Parents often film them, and a film is useful to the team.",
      "Vigabatrin can cause permanent loss of peripheral vision, and the loss appears to correlate with total cumulative dose. The 2021 consensus asks that physicians monitoring children on it \"can offer serial fundus examinations to detect retinal changes\". That is why first-line is a decision taken with an eye to how long the drug is continued, not just whether to start it.",
      "EPISTOP enrolled 101 infants, included 94 and randomised 27, so its effect sizes have wide uncertainty. The PREVeNT trial asked a similar question and was not read in this round; the treatment facet owns it.",
    ],
    terms: ["tsc-epilepsy", "tsc-brain-surveillance", "tsc-intellectual-disability-and-autism", "tsc-tand", "tsc-genetics-inheritance"],
    targets: ["tsc1", "tsc2"],
    keyPapers: ["paper-nabbout-epilepsy-tosca-epilepsia-open-2019", "paper-northrup-updated-tsc-diagnostic-criteria-pediatr-neurol-2021"],
    links: [TOSCA_EPILEPSY, NORTHRUP_2021, NORTHRUP_2021_PDF, EPISTOP],
  }),

  term({
    id: "tsc-tand",
    name: "TSC-associated neuropsychiatric disorders (TAND)",
    aka: ["TAND", "TSC-associated neuropsychiatric disorders", "TAND Checklist", "neuropsychiatric manifestations of TSC"],
    category: "Clinical",
    status: "established",
    tldr: "TAND is the umbrella term for the behaviour, learning, mood and social difficulties that come with tuberous sclerosis. About nine in ten people have some of them. In a UK survey in 2010, only one in five had received an assessment or treatment. A short checklist exists so that a yearly conversation happens, and the 2021 guidelines ask for it every year.",
    simple: "TAND is the name for the thinking, learning, behaviour and mood difficulties that come with tuberous sclerosis. Nearly everyone has some. There is a simple checklist so they get asked about every year.",
    summary: "An umbrella term coined by the Neuropsychiatry Panel of the 2012 International Consensus Conference for TSC, covering manifestations at six levels of investigation: behavioural (observed behaviours such as sleep problems or aggression), psychiatric (disorders defined by DSM or ICD, such as autism spectrum disorder or attention deficit hyperactivity disorder), intellectual (measured intellectual ability), academic (learning difficulties in reading, writing or mathematics), neuropsychological (attention, memory, executive and dual-tasking skills) and psychosocial (self-esteem, family and sibling stressors).\n\nHow much there is. About 90% of people with TSC have TAND features at some point. In the TOSCA registry of 2,216 patients, only about a third had information for each behaviour. Among those with records for each item, the commonest behavioural features were overactivity (45.0%), sleep difficulties (43.9%), impulsivity (42.7%), anxiety (33.3%), mood swings (29.8%), severe aggression (24.3%), depressed mood (19.2%), self-injury (15.5%) and obsessions (14.0%). At the psychiatric level, autism spectrum disorder was reported in 21.1% (314 of 1,486 with data), attention deficit hyperactivity disorder in 19.1% (268 of 1,404), anxiety disorder in 9.7% and depressive disorder in 6.1%. Academic difficulties had ever occurred in 58.6% (735 of 1,254), and of those who had any neuropsychological skill assessed, 55.7% scored below the fifth percentile.\n\nThe diagnoses arrive late. Median age at diagnosis was 5 years for autism spectrum disorder, 6 for attention deficit hyperactivity disorder, 13.5 for anxiety disorder and 21 for depressive disorder. The lateness of the mood and anxiety diagnoses, in a condition diagnosed at a median of one year, is the finding the registry authors emphasise.\n\nThe assessment and treatment gap. A 2010 survey of members of the Tuberous Sclerosis Association in the United Kingdom found that only 20% of people with TSC had ever received any assessment or treatment for TAND. In TOSCA, 60.1% had no recorded intelligence assessment. A missing entry could mean that the assessment never happened or that the clinic had no record of it.\n\nStructure within TAND. Hierarchical clustering of TAND Checklist data from 85 individuals in seven countries produced six natural clusters: a scholastic cluster (reading, writing, spelling, mathematics, visuo-spatial tasks, restlessness, disorientation), a dysregulated behaviour cluster (mood swings, aggressive outbursts, temper tantrums), a neuropsychological cluster (attention and concentration, memory, dual and multi-tasking, executive skills), a mood and anxiety cluster (anxiety, depressed mood, sleep difficulties, extreme shyness), a hyperactive and impulsive cluster (self-injurious behaviour, hyperactivity, impulsivity) and an autism-like cluster (delayed language, poor eye contact, repetitive behaviours, unusual use of language, rigidity or inflexibility, eating difficulties). An exploratory factor analysis of the same data mapped reasonably onto those clusters. Eighty-five people is a small sample for this method, and the clusters are a hypothesis about structure rather than a diagnostic scheme.\n\nWhat the consensus asks for. Annual screening with a validated tool, naming the TAND Checklist; comprehensive formal evaluation at six developmental time points, infancy (0 to 3 years), preschool (3 to 6), pre-middle school (6 to 9), adolescence (12 to 16), early adulthood (18 to 25) and as needed thereafter; referral to appropriate professionals with interventions personalised to the individual profile; consideration of an individual educational programme, because \"Many people with TSC have academic/scholastic difficulties\"; physical evaluation for a medical cause when behaviour changes suddenly; and psychological and social support for families and caregivers, with strategies in place to support caregiver wellbeing.",
    notes: [
      "The 2021 consensus lists support for the caregiver as a recommendation in its own right, twice, at diagnosis and thereafter. That is unusual in a surveillance table and it is worth keeping when this record is rendered.",
      "The TAND Checklist is free and designed to be completed with a family rather than by a specialist. The TAND Consortium hosts the versions, including a self-report quantified version validated more recently.",
      "The TOSCA percentages are calculated on those with data, and for most behavioural items that is about a third of the cohort. People with missing records may have had different difficulties from those with recorded assessments.",
      "A number this record cannot give: how many people with TSC in the United Kingdom now get an annual TAND screen. The 20% figure is from a 2010 charity survey, quoted in the 2018 paper, and nothing read in this round updates it.",
    ],
    terms: ["tsc-intellectual-disability-and-autism", "tsc-epilepsy", "tsc-brain-surveillance", "tsc-diagnostic-criteria"],
    keyPapers: ["paper-de-vries-tand-tosca-ojrd-2018", "paper-de-vries-tand-natural-clusters-j-neurodev-disord-2020", "paper-northrup-updated-tsc-diagnostic-criteria-pediatr-neurol-2021"],
    links: [TOSCA_TAND, TAND_CLUSTERS, TAND_CHECKLIST, TAND_CONSORTIUM, NORTHRUP_2021, NORTHRUP_2021_PDF],
  }),

  term({
    id: "tsc-intellectual-disability-and-autism",
    name: "Intellectual ability and autism in tuberous sclerosis complex",
    aka: ["intellectual disability in TSC", "autism in tuberous sclerosis", "TSC intellectual phenotype", "learning disability in TSC"],
    category: "Clinical",
    status: "established",
    tldr: "Around half of people with tuberous sclerosis have intellectual ability in the normal range. Of those assessed in the largest registry, 44 per cent scored normal, 28 per cent in the mild range and 27 per cent lower. Autism is diagnosed in about one person in five. Both are more common with a TSC2 fault and after seizures that treatment did not control.",
    simple: "About half of people with tuberous sclerosis learn at the same pace as other children. Some find learning much harder. About one in five is autistic. Getting seizures under control early seems to help.",
    summary: "The intellectual phenotype of TSC is wide, and it is not bimodal in the largest dataset.\n\nWhat the distribution looks like. Of 885 TOSCA participants with a formal intelligence assessment (39.9% of the cohort), 393 (44.4%) had normal intellectual ability, 249 (28.1%) mild intellectual disability, 134 (15.1%) moderate, 82 (9.3%) severe and 27 (3.1%) profound, using the DSM-5 and ICD-10 bands of above 70, 51 to 70, 36 to 50, 20 to 35 and below 20. The registry authors noted no clear evidence of a bimodal distribution, which earlier and smaller series had reported.\n\nAutism. Autism spectrum disorder was reported in 21.1% of TOSCA participants with data (314 of 1,486), at a median age at diagnosis of 5 years. Other sources place autism and intellectual disability \"in up to 50% of individuals\", and the gap between that and the registry's 21% is partly ascertainment and partly the registry's missing data. In the EPISTOP infant cohort, where autism was assessed prospectively with a standard observation schedule at 2 years, the overall rate of autistic features was 20%.\n\nWhat it tracks with. Among TOSCA participants with focal seizures whose intellectual ability was assessed, normal intellectual ability was recorded in 47.5% of those controlled with treatment against 26.8% of those not controlled; among those with a history of infantile spasms, 23.5% against 7.9%. Among the 279 patients with a history of infantile spasms and a formal assessment, only 61 (21.9%) had normal intellectual ability, against 40.7% of those with focal seizures. Genotype matters too: TSC2 is associated with a greater likelihood of intellectual disability than TSC1, and people with no mutation identified typically sit between the two. Both genes have been reported with the full range of ability.\n\nThese are associations in a registry, not causal estimates, and the direction between early severe epilepsy and later intellectual outcome is not settled by them. They are the reason the 2021 consensus asks for early electroencephalographic surveillance, early intervention and an individual educational programme, rather than waiting to see how a child develops.\n\nWhat the numbers are not. A child's measured ability at two years is not a ceiling, and a registry median is not a forecast for anyone. Even people with intellectual ability in the normal range are at risk of TAND features, particularly at the academic, neuropsychological and psychosocial levels, which is why the screening recommendation applies to everyone with TSC rather than to a subgroup.",
    notes: [
      "The TOSCA bands and labels are the source's, following DSM-5 and ICD-10. OnCo would not otherwise write \"profound\" about a person.",
      "Only 40% of the TOSCA cohort had a formal assessment, and those assessed may differ systematically from those not. The proportions above describe the assessed group.",
      "Nothing read in this round gives an adult employment, independent-living or education outcome for people with TSC in the United Kingdom or anywhere else. That is a named gap and it is probably the figure families most want.",
    ],
    terms: ["tsc-tand", "tsc-epilepsy", "tsc-infantile-spasms", "tsc-genetics-inheritance", "tsc-no-mutation-identified"],
    targets: ["tsc1", "tsc2"],
    keyPapers: ["paper-de-vries-tand-tosca-ojrd-2018", "paper-nabbout-epilepsy-tosca-epilepsia-open-2019"],
    links: [TOSCA_TAND, TOSCA_EPILEPSY, DOI("de Vries, Frontiers in Neurology 2020: TSC-associated neuropsychiatric disorders, new findings on age, sex and genotype in relation to intellectual phenotype", "10.3389/fneur.2020.00603"), EPISTOP, NORTHRUP_2021_PDF],
  }),
];

/* ------------------------------------------------------------------------------------------------------------ *
 * Papers
 * ------------------------------------------------------------------------------------------------------------ */

export const tscPapers: PaperInput[] = [
  paper({
    id: "paper-northrup-updated-tsc-diagnostic-criteria-pediatr-neurol-2021",
    name: "Updated International Tuberous Sclerosis Complex Diagnostic Criteria and Surveillance and Management Recommendations",
    aka: ["Northrup 2021", "2021 International TSC Consensus Conference"],
    tldr: "The international consensus that says how tuberous sclerosis is diagnosed and what should be checked, and how often, from the day of diagnosis onwards. It replaced the 2013 version and changed two things in the diagnostic list.",
    summary: "A consensus revision by the chairs and working group cochairs of the 2012 International TSC Consensus Group, who met over two days at the 2018 World TSC Conference in Dallas, having reviewed the literature published since the 2013 recommendations by e-mail and telephone beforehand.\n\nThe article sets out the diagnostic criteria, eleven major and seven minor features with the thresholds for a definite and a possible diagnosis, the genetic diagnostic criterion, and two surveillance and management tables: one for a newly diagnosed or suspected case and one for a person already diagnosed. The tables cover genetics, brain, TAND, kidney, lung, skin, teeth, heart, eye and, newly, pancreatic neuroendocrine tumours found incidentally on abdominal imaging.",
    journal: "Pediatric Neurology", year: 2021, doi: "10.1016/j.pediatrneurol.2021.07.011", pmid: "34399110",
    authors: "Northrup H, Aronow ME, Bebin EM, et al.", paperType: "guideline",
    findings: [
      "Only two changes were made to the clinical diagnostic criteria published in 2013: \"multiple cortical tubers and/or radial migration lines\" replaced the more general term \"cortical dysplasias\", and sclerotic bone lesions were reinstated as a minor criterion.",
      "The genetic diagnostic criteria were reaffirmed, including recent findings that some individuals with TSC are genetically mosaic for variants in TSC1 or TSC2.",
      "Changes to surveillance and management largely reflected increased emphasis on early screening for electroencephalographic abnormalities, enhanced surveillance and management of TSC-associated neuropsychiatric disorders, and new medication approvals.",
      "Brain magnetic resonance imaging is recommended every one to three years in asymptomatic patients younger than 25 to monitor for new subependymal giant cell astrocytoma, continuing periodically into adult life for anyone affected in childhood.",
      "Routine electroencephalography is recommended in asymptomatic infants every six weeks to age 12 months and every three months to age 24 months, because an abnormal recording frequently precedes the onset of clinical seizures.",
      "Vigabatrin is the recommended first-line therapy for infantile spasms, with adrenocorticotropic hormone, synthetic adrenocorticotropic hormone or prednisolone if two weeks of full-dose vigabatrin has not produced clinical and electroencephalographic improvement.",
      "Annual screening for TSC-associated neuropsychiatric disorders with a validated tool such as the TAND Checklist, with comprehensive formal evaluation at six named developmental time points.",
    ],
    whatItMeans: "This is the document a TSC clinic works from. For a family it answers two practical questions: whether the diagnosis is established, and what is going to be checked and when. Its brain recommendations are the reason a baby with TSC has repeated brain-wave recordings before any seizure has happened, and the reason brain scans continue into early adult life.",
    caveats: [
      "A consensus statement, not a synthesis graded by evidence strength. The intervals are expert agreement, and the article does not attach an evidence grade to each one.",
      "The article is behind a subscription and Europe PMC holds only the abstract. The abstract was read here, and the criteria and surveillance tables were read from the publisher-formatted consensus summary the TSC Alliance hosts rather than from the journal page.",
      "The consensus group met in 2018 and the article appeared in 2021, so treatments approved after the meeting are reflected only where the authors updated the text.",
    ],
    changedPractice: true,
    terms: ["tsc-diagnostic-criteria", "tsc-brain-surveillance", "tuberous-sclerosis-complex"],
    links: [NORTHRUP_2021, NORTHRUP_2021_PDF, NORTHRUP_2013],
  }),

  paper({
    id: "paper-tyburczy-mosaic-intronic-mutations-tsc-plos-genet-2015",
    name: "Mosaic and Intronic Mutations in TSC1/TSC2 Explain the Majority of TSC Patients with No Mutation Identified by Conventional Testing",
    aka: ["Tyburczy 2015"],
    tldr: "When 53 people who clearly had tuberous sclerosis but a negative gene test were sequenced properly, the change was found in 45 of them. Most were present in only a fraction of cells, or sat deep inside the gene. It also looked for a third tuberous sclerosis gene and found no sign of one.",
    summary: "Next-generation sequencing of the entire genomic extent of TSC1 and TSC2 in 53 people with a clinical diagnosis of TSC and no mutation identified by prior exon-based sequencing and deletion analysis, using DNA from blood, saliva and biopsies of TSC skin tumours. Libraries were made both by long-range PCR across the two genes and by hybrid capture of the two genes with 10 kb of flanking sequence, together with the coding regions of six candidate mTOR pathway genes. Variants were validated as real, intronic variants were tested for an effect on splicing, and heterozygous variants in sporadic cases were confirmed as de novo against parental DNA.",
    journal: "PLoS Genetics", year: 2015, doi: "10.1371/journal.pgen.1005637", pmid: "26540169",
    authors: "Tyburczy ME, Dies KA, Glass J, et al.", paperType: "translational",
    participants: 53,
    findings: [
      "Pathogenic variants were identified in 45 of 53 subjects (85%): 37 (82%) in TSC2 and 8 (18%) in TSC1, the same distribution as in TSC generally.",
      "Mosaicism accounted for 26 of the 45 variants (58%), at mutant allele frequencies from 0.21% to 34%.",
      "Splice site variants were identified in 18 subjects (40%), many of them intronic and away from the consensus splice sites that routine panels read.",
      "Six of 53 (11%) had plain heterozygous coding or consensus splice-site variants at 40 to 60% allele frequency that previous testing had missed.",
      "Biopsies of TSC skin tumours yielded a higher rate of mutation detection than blood or saliva.",
      "No pathogenic variant was found in DEPTOR, PRAS40, TBC1D7, DEPDC5, NPRL2 or NPRL3, the leading candidate genes for a third TSC gene.",
      "Eight of the 53 still had no variant identified after this analysis.",
    ],
    whatItMeans: "A negative gene test in someone who meets the clinical criteria for tuberous sclerosis is usually a limit of the test, not a different diagnosis. It also matters for counselling: a mosaic variant in a parent carries a lower, but not zero, chance of passing the condition on, and only a test sensitive enough to see it can tell a family which situation they are in. The absence of findings in six candidate genes is the strongest single argument that there is no third TSC gene.",
    caveats: [
      "Fifty-three people, recruited because conventional testing had failed, so the proportions describe that group rather than everyone with TSC.",
      "Detecting an allele at 0.21% needs deep sequencing of the right tissue; the study shows what is findable in a research laboratory, not what a routine diagnostic service will find.",
      "Six candidate genes were sequenced in their coding regions only, so the paper argues against those genes rather than against any third gene anywhere in the genome.",
    ],
    terms: ["tsc-no-mutation-identified", "tsc-mosaicism", "tsc-genetics-inheritance", "tuberous-sclerosis-complex"],
    targets: ["tsc1", "tsc2"],
    links: [TYBURCZY_2015],
  }),

  paper({
    id: "paper-treichel-mosaic-tsc-phenotypes-genet-med-2019",
    name: "Phenotypic distinctions between mosaic forms of tuberous sclerosis complex",
    aka: ["Treichel 2019"],
    tldr: "Skin growths clustered on one side of the face can be a clue that the gene change behind tuberous sclerosis is present in only some cells. One person with this pattern had the change throughout the body.",
    summary: "A cohort of 112 patients with TSC seen at the National Institutes of Health Clinical Center between 2005 and 2018 was screened for asymmetric or unilateral facial angiofibromas as a candidate marker of mosaicism; those suspected had next-generation sequencing of skin tumour and control tissue. Fifty-two patients were analysed, 50 of them female because the cohort was enriched for lymphangioleiomyomatosis. Newly identified cases were combined with previously reported ones for a genotype and phenotype comparison of germline disease, symmetrical-angiofibroma mosaicism and asymmetrical-angiofibroma mosaicism. Mosaicism was defined as a variant allele fraction below 40%.",
    journal: "Genetics in Medicine", year: 2019, doi: "10.1038/s41436-019-0520-3", pmid: "31114024",
    authors: "Treichel AM, Hamieh L, Nathan NR, et al.", paperType: "observational",
    participants: 52,
    findings: [
      "Of 15 patients biopsied, sequencing identified 11 with mosaicism, 1 with germline disease and 3 with no mutation identified; mosaic variants were detected in 21 of 24 skin tumour samples (88%), at variant allele fractions of 0.7 to 23.7%.",
      "The median number of findings was 4 in 7 people with asymmetric mosaic disease, 8 in 12 with symmetric mosaic disease and 10 in 25 with germline disease. The median ages at which people met diagnostic criteria were 24, 10 and 4 years respectively, based on 7, 11 and 27 people (supplementary Tables S2 and S5).",
      "Brain imaging showed tubers without subependymal nodules in 6 of 7 people with asymmetric mosaic disease, 2 of 12 with symmetric mosaic disease and 6 of 26 with germline disease.",
      "Median variant allele fraction in blood among mosaics was 1.35% (range 0 to 19%); none of the 16 tested exceeded 20%, the usual detection limit of Sanger sequencing, and next-generation sequencing found a variant above 1% in 9 of 16 (56%).",
      "Variant allele fraction in blood correlated with the number of major TSC features present, and was higher in those with subependymal nodules (9.1%) than without (1.7%).",
      "One of 12 children (8%) of a mosaic parent had TSC, against 16 of 26 (62%) of a germline parent.",
      "The researchers found no clear difference between groups in kidney angiomyolipomas, the lung condition lymphangioleiomyomatosis, lung cyst burden or lung function.",
    ],
    whatItMeans: "A pattern of facial growths can prompt testing for mosaic disease. Some people with mosaic disease had as many signs of tuberous sclerosis as people with germline disease. A mosaic parent can pass the condition on, and this small study cannot estimate the chance for an individual family.",
    caveats: [
      "One centre, and a cohort deliberately enriched for women with lymphangioleiomyomatosis: 50 of the 52 analysed were female, so the proportions are not population figures.",
      "The transmission comparison rests on 12 children of mosaic parents and 26 of germline parents, so the 8% has wide uncertainty.",
      "The researchers defined mosaicism as a variant allele fraction below 40%. The clinical comparison included 19 people with mosaic disease and 29 with germline disease. The number assessed varied by finding.",
    ],
    terms: ["tsc-mosaicism", "tsc-genetics-inheritance", "tsc-subependymal-nodules", "tuberous-sclerosis-complex"],
    targets: ["tsc1", "tsc2"],
    links: [TREICHEL_2019],
  }),

  paper({
    id: "paper-ebrahimi-fakhari-tsc-incidence-first-diagnosis-ojrd-2018",
    name: "Incidence of tuberous sclerosis and age at first diagnosis: new data and emerging trends from a national, prospective surveillance study",
    aka: ["Ebrahimi-Fakhari 2018", "ESPED TSC surveillance"],
    tldr: "A two-year count across Germany of every child newly diagnosed with tuberous sclerosis. It found a median age at diagnosis of six months, with one in five found before birth from the heart tumours on a pregnancy scan. The published incidence figures were wrong and the authors corrected them a year later.",
    summary: "A prospective national surveillance study in Germany over two years (March 2015 to February 2017) through the ESPED paediatric surveillance system, using the 2012 revised criteria. Patients up to 18 with a new diagnosis of definite or possible TSC, clinical or genetic, were included. The aims were an up-to-date incidence, the age at first diagnosis, and comparison with earlier epidemiological data.",
    journal: "Orphanet Journal of Rare Diseases", year: 2018, doi: "10.1186/s13023-018-0870-y", pmid: "30016967",
    authors: "Ebrahimi-Fakhari D, Mann LL, Poryo M, et al.", paperType: "observational",
    participants: 86,
    findings: [
      "Eighty-six patients met inclusion criteria, with a median age at diagnosis of 6 months (range: 5 months before birth to 197 months of age).",
      "73.3% met criteria for a definite diagnosis (median age 7 months) and 26.7% for a possible diagnosis (median age 3 months); 55.8% were male.",
      "Excluding those diagnosed before birth, median age at diagnosis was 11 months (range 0 to 197 months).",
      "The three commonest features at diagnosis were central nervous system involvement in 73.3% (of whom 95.2% had experienced seizures), skin involvement in 58.1% (most commonly hypomelanotic macules, in 92%), and cardiac rhabdomyoma in about half.",
      "Cardiac rhabdomyoma was detected by prenatal ultrasonography in 22.1% of patients, and was associated with cardiac arrhythmia in 25.6% of those affected, about 13% of all patients diagnosed.",
      "The overall prevalence of a seizure disorder was 69.8%.",
      "The 2019 correction replaced the published incidence figures: a minimum of 1 in 27,312 live births, and approximately 1 in 11,180 to 1 in 22,360 after correcting for under-reporting using earlier data from the same surveillance system.",
    ],
    whatItMeans: "The first prospective national count of new tuberous sclerosis diagnoses using the modern criteria, and the clearest evidence that the condition is now mostly found in the first year of life, often before birth, because the heart tumours are visible on a routine pregnancy scan. Early diagnosis is what makes the preventive brain-wave monitoring schedule possible at all.",
    caveats: [
      "The published incidence calculation contained an error. The corrected figures, in the 2019 correction, are the ones to quote; anything citing 1 in 6,760 to 1 in 13,520 for Germany is citing the uncorrected version.",
      "A surveillance system that depends on clinicians notifying cases will under-report, which is why the authors applied a correction factor rather than reporting the raw rate as the incidence. The corrected range spans a factor of two.",
      "Children only, so adults first diagnosed later in life are outside the count, and mild cases never diagnosed are outside both.",
      "The 2012 criteria were used; the 2021 revision changed two features, and the effect on a count like this has not been measured.",
    ],
    terms: ["tsc-epidemiology", "tsc-diagnostic-criteria", "tuberous-sclerosis-complex"],
    links: [ESPED_INCIDENCE, ESPED_CORRECTION],
  }),

  paper({
    id: "paper-kingswood-tosca-baseline-ojrd-2017",
    name: "TuberOus SClerosis registry to increase disease Awareness (TOSCA) - baseline data on 2093 patients",
    aka: ["TOSCA baseline", "Kingswood 2017"],
    tldr: "Specialist clinics recorded how often different features of tuberous sclerosis appeared in 2,093 people. The amount of information available varied widely, particularly for learning and behaviour.",
    summary: "The TOSCA registry recruited 2,223 people from 170 centres in 31 countries. People of any age could join if they had a new diagnosis or a visit for tuberous sclerosis in the previous year. By 30 September 2014, 2,093 had baseline records available. Their median age at enrolment was 13 years, and 63.3% were 18 or younger. Among the 2,054 with a recorded age at diagnosis, the median was one year.",
    journal: "Orphanet Journal of Rare Diseases", year: 2017, doi: "10.1186/s13023-016-0553-5", pmid: "28057044",
    authors: "Kingswood JC, d'Augères GB, Belousova E, et al.", paperType: "observational",
    participants: 2093,
    findings: [
      "Cortical tubers (82.2%) and subependymal nodules (78.2%) were the most commonly reported neurological manifestations.",
      "510 patients (24.4%) had ever been diagnosed with a subependymal giant cell astrocytoma, using a broad definition of a lesion near the foramen of Monro with no criteria for size or growth; median age at diagnosis was 8 years (range 0 to 51).",
      "Of the 510 people ever diagnosed with this tumour, 422 still had it at enrolment. Of those, 195 (46.2%) had tumours on both sides and 155 (36.7%) had growth since the previous scan.",
      "The authors report 90 people diagnosed with the tumour after age 18. In a separate count of growth after adult diagnosis they report 10 of 93. The paper does not explain the different totals.",
      "Epilepsy was recorded in 1,748 people (83.5%) and kidney angiomyolipomas in 987 (47.2%).",
      "Among 822 people with IQ test results, 451 (54.9%) had an intellectual disability. Of 1,179 people with information on school performance, 682 had reported difficulties. Of those, 332 had been assessed for them.",
      "Of 902 people who had molecular testing, 571 (63.3%) had a TSC2 mutation and 178 (19.7%) had a TSC1 mutation. Five had both. No mutation was identified in 125 (13.9%).",
    ],
    whatItMeans: "A missing entry leaves open whether someone had a difficulty or was ever assessed for it. The proportion with a recorded difficulty depends on who had information available.",
    caveats: [
      "Specialist clinics may see fewer mild cases. The age mix also affects how often features that appear later in life are recorded. These figures cannot establish rates in the general population.",
      "The registry counted lesions near the foramen of Monro as subependymal giant cell astrocytomas without requiring a minimum size or evidence of growth.",
      "Information on school difficulties was missing for 914 of the 2,093 people. Each behavioural or psychiatric feature had its own denominator.",
    ],
    terms: ["tsc-epidemiology", "tsc-cortical-tubers", "tsc-subependymal-nodules", "tsc-subependymal-giant-cell-astrocytoma", "tsc-genetics-inheritance", "tuberous-sclerosis-complex"],
    links: [TOSCA_BASELINE],
  }),

  paper({
    id: "paper-nabbout-epilepsy-tosca-epilepsia-open-2019",
    name: "Epilepsy in tuberous sclerosis complex: Findings from the TOSCA Study",
    aka: ["Nabbout 2019", "TOSCA epilepsy"],
    tldr: "Most people with tuberous sclerosis in this registry had epilepsy. It was usually diagnosed before age two, although some people first received a diagnosis of focal seizures in adulthood.",
    summary: "The third interim analysis of the TOSCA registry included 2,216 people from 170 sites in 31 countries by 30 September 2015. It used the most recent clinical information available at enrolment. It examined seizure type, age at diagnosis, treatment, genetic findings and intellectual ability. This report excluded later follow-up visits.",
    journal: "Epilepsia Open", year: 2019, doi: "10.1002/epi4.12286", pmid: "30868117",
    authors: "Nabbout R, Belousova E, Benedik MP, et al.", paperType: "observational",
    participants: 2216,
    findings: [
      "Epilepsy was reported in 1,852 patients (83.6%) at baseline; focal seizures in 1,250 (67.5%) and infantile spasms in 720 (38.9%), with both in 380 (20.5%).",
      "About 79% of those with epilepsy received the diagnosis before age 2. The mean age at diagnosis was 2.7 years for focal seizures and 0.4 years for spasms.",
      "Onset later in life occurred: about seven patients were first diagnosed with focal seizures after the age of 40.",
      "Among people with epilepsy, 269 of 569 with a TSC2 variant (47.3%) had infantile spasms, compared with 35 of 152 with a TSC1 variant (23%). The proportions with focal seizures were similar (71.9% and 74.3%).",
      "Of 1,226 treated for focal seizures, 713 (58.2%) had them under control and 466 (38.0%) did not. For infantile spasms the study reported control in 530 (76.3%) and ongoing spasms in 108 (15.5%).",
      "Among those treated, GABAergic drugs were the most common treatment for both seizure types. For focal seizures and infantile spasms respectively, 7.7% and 5.5% received mTOR inhibitors, 6.9% and 4.2% had surgery and 4.7% and 3.9% used a ketogenic diet.",
      "Normal intellectual ability was more common where seizures were controlled: 47.5% against 26.8% for focal seizures, and 23.5% against 7.9% for infantile spasms.",
      "Of 279 patients with a history of infantile spasms and a formal assessment, 61 (21.9%) had normal intellectual ability, against 40.7% of 563 assessed patients with focal seizures.",
    ],
    whatItMeans: "Focal seizures can first appear in adulthood. Among people whose intellectual ability was assessed, those with seizure control more often scored in the range the study classified as normal. The registry cannot tell us whether treatment improved learning.",
    caveats: [
      "A registry of specialist clinic patients, so the 83.6% rate reflects that population; published prevalence across studies runs from 62% to 93%.",
      "The association between seizure control and intellectual ability is observational. Severe epilepsy that resists treatment and poorer intellectual outcome may share a cause, and this design cannot separate the two.",
      "Only 45% of people with focal seizures and 38.8% of those with spasms had an assessment of intellectual ability. For focal seizures this could be a clinical assessment or a standardised test.",
      "The abstract counts 1,469 people diagnosed with epilepsy before age 2. Table 3 uses 1,461. The age categories for spasms also add up to more than the 720 people reported with spasms.",
      "Table 3 lists 696 people treated for spasms, but the outcome categories including unknown outcomes add up to 695. In the early diagnosis group the outcome totals also differ from the treatment counts for both seizure types.",
      "Treatment proportions are as recorded at baseline and include single and combination use, so they do not describe a sequence of treatment choices.",
    ],
    terms: ["tsc-epilepsy", "tsc-infantile-spasms", "tsc-intellectual-disability-and-autism", "tuberous-sclerosis-complex"],
    links: [TOSCA_EPILEPSY],
  }),

  paper({
    id: "paper-de-vries-tand-tosca-ojrd-2018",
    name: "TSC-associated neuropsychiatric disorders (TAND): findings from the TOSCA natural history study",
    aka: ["de Vries 2018", "TOSCA TAND"],
    tldr: "Many children and adults with tuberous sclerosis had difficulties with learning, behaviour or mood. Only about a third had information recorded for each behaviour, so the study cannot tell us how common these difficulties were in the whole registry.",
    summary: "Researchers reviewed the records of 2,216 people with tuberous sclerosis when they joined the TOSCA registry. They compared children and adults, looked at seven age groups and compared people with changes in the TSC1 or TSC2 gene. Each percentage uses the people with information for that question. The study used records available by 30 September 2015.",
    journal: "Orphanet Journal of Rare Diseases", year: 2018, doi: "10.1186/s13023-018-0901-8", pmid: "30201051",
    authors: "de Vries PJ, Belousova E, Benedik MP, et al.", paperType: "observational",
    participants: 2216,
    cohorts: [
      { name: "TOSCA at enrolment", role: "study-cohort", n: 2216, unit: "patients", period: "Records through 30 September 2015",
        subgroups: [{ label: "Age 18 or younger", n: 1410 }, { label: "Over 18", n: 806 }] },
      { name: "Participants with an intelligence assessment", from: "TOSCA at enrolment", role: "study-cohort", n: 885, unit: "patients" },
      { name: "Participants who had genetic testing", from: "TOSCA at enrolment", role: "study-cohort", n: 1000, unit: "patients", subgroups: [
        { label: "TSC1", n: 197 }, { label: "TSC2", n: 644 }, { label: "Both genes", n: 6 },
        { label: "No mutation identified", n: 144 }, { label: "Result unavailable", n: 9 },
      ] },
    ],
    findings: [
      "Among those with information for each behaviour, the commonest features were overactivity (45.0%), sleep difficulties (43.9%), impulsivity (42.7%), anxiety (33.3%), mood swings (29.8%), severe aggression (24.3%), depressed mood (19.2%), self-injury (15.5%) and obsessions (14.0%).",
      "Autism spectrum disorder was reported in 21.1% (314 of 1,486), attention deficit hyperactivity disorder in 19.1% (268 of 1,404), anxiety disorder in 9.7% (133 of 1,365) and depressive disorder in 6.1% (84 of 1,371).",
      "Median age at diagnosis was 5 years for autism spectrum disorder, 6 years for attention deficit hyperactivity disorder, 13.5 years for anxiety disorder and 21 years for depressive disorder.",
      "Of 885 participants with a formal intelligence assessment (39.9%), 393 (44.4%) had normal ability, with mild intellectual disability in 28.1%, moderate in 15.1%, severe in 9.3% and profound in 3.1%.",
      "Of 1,254 people with information about schoolwork, 735 (58.6%) had experienced difficulties. Of those, 359 (48.8%) had an assessment for these difficulties.",
      "Of 1,355 people with records about neuropsychological testing, 564 (41.6%) had been tested. Of those tested, 314 (55.7%) scored below the fifth percentile.",
      "Overactivity was more common in children and anxiety symptoms were more common in adults. The study compared different people at enrolment, so it cannot show how symptoms changed as individuals grew older.",
      "Among those with records for each condition, autism and self-injury were more common in people with a TSC2 mutation than in those with a TSC1 mutation.",
      "A 2010 survey of members of the Tuberous Sclerosis Association in the United Kingdom, quoted in the paper, had found that only 20% of individuals with TSC had ever received any assessment or treatment for TAND.",
    ],
    whatItMeans: "The authors encourage clinicians to ask children and adults with tuberous sclerosis about learning, behaviour and mood. A missing entry in the registry cannot tell a family whether an assessment ever took place.",
    caveats: [
      "Percentages are calculated on those with available data, which for most behavioural items is about a third of the cohort. The missing data is itself one of the findings and it also limits every percentage in the paper.",
      "A registry of specialist clinic patients, so the rates do not describe everyone with TSC.",
      "The number of children with an intelligence assessment in a table note disagrees with the counts by age and ability. The study also reports differences in intellectual ability across age and genetic groups that could affect the comparisons.",
      "No TAND assessments were mandated by the protocol, and what was recorded depended on local practice, so items were not measured the same way everywhere.",
      "Psychosocial characteristics such as self-esteem and family stressors were added to the TAND framework only after the TOSCA database was set up, so that level is not covered.",
    ],
    terms: ["tsc-tand", "tsc-intellectual-disability-and-autism", "tuberous-sclerosis-complex"],
    links: [TOSCA_TAND, TAND_CHECKLIST, TAND_CONSORTIUM],
  }),

  paper({
    id: "paper-de-vries-tand-natural-clusters-j-neurodev-disord-2020",
    name: "Natural clusters of tuberous sclerosis complex (TSC)-associated neuropsychiatric disorders (TAND): new findings from the TOSCA TAND research project",
    aka: ["de Vries 2020", "TAND clusters"],
    tldr: "Rather than treating the behaviour and learning difficulties of tuberous sclerosis as one long list, this study looked for which ones travel together. Six groups emerged, including an autism-like group and a mood and anxiety group.",
    summary: "A research project within the TOSCA registry enrolling 85 individuals, 31 adults and 54 children, from seven countries, with a median age of 14 years (range 2 to 72). TAND Checklist data were analysed by hierarchical cluster analysis using the Ward method and, separately, by exploratory factor analysis, to look for natural structure among the TAND variables rather than imposing one.",
    journal: "Journal of Neurodevelopmental Disorders", year: 2020, doi: "10.1186/s11689-020-09327-0", pmid: "32873244",
    authors: "de Vries PJ, Belousova E, Benedik MP, et al.", paperType: "observational",
    participants: 85,
    findings: [
      "Hierarchical clustering identified six natural clusters as the most parsimonious solution.",
      "A scholastic cluster: reading, writing, spelling, mathematics, visuo-spatial tasks, restlessness and disorientation.",
      "A dysregulated behaviour cluster: mood swings, aggressive outbursts and temper tantrums.",
      "A neuropsychological cluster: attention and concentration, memory deficits, neuropsychological attention deficits, dual and multi-tasking, and executive skills.",
      "A mood and anxiety cluster: anxiety, depressed mood, sleep difficulties and extreme shyness.",
      "A hyperactive and impulsive cluster: self-injurious behaviour, hyperactivity and impulsivity.",
      "An autism-spectrum-like cluster: delayed language, poor eye contact, repetitive behaviours, unusual use of language, rigidity or inflexibility, and difficulties associated with eating.",
      "Exploratory factor analysis of the same data produced six factors that mapped reasonably onto the clusters, with complete overlap for the autism-like cluster apart from poor eye contact.",
    ],
    whatItMeans: "It suggests that TAND is not one thing and not twenty separate things, but a handful of patterns that a clinic could screen for and act on as units. If that holds in larger samples, it would make the difference between handing a family a long checklist and telling them which two or three areas to work on first.",
    caveats: [
      "Eighty-five participants is a small sample for cluster and factor analysis, and the authors present the clusters as natural structure in these data rather than as a validated classification.",
      "Participants came from seven countries within an existing registry of specialist clinic patients, so they are not a representative sample.",
      "Cluster analysis will return clusters whether or not stable ones exist; the agreement with a separate factor analysis is supporting evidence, not proof.",
      "Wide age range, 2 to 72 years, in a condition whose neuropsychiatric profile changes with development.",
      "The abstract reverses the sex counts (reporting female:male 40:45) compared with Table 1 (45 female, 52.9%, and 40 male, 47.1%), and omits restlessness from the scholastic cluster; the results text also omits peer difficulties from the autism-like cluster list shown in Table 2.",
    ],
    terms: ["tsc-tand", "tuberous-sclerosis-complex"],
    links: [TAND_CLUSTERS, TAND_CHECKLIST, TAND_CONSORTIUM],
  }),

  paper({
    id: "paper-kidson-tsc-mortality-uk-jidr-2025",
    name: "Mortality in Tuberous Sclerosis Complex in the United Kingdom, 2016-2022",
    aka: ["Kidson 2025"],
    tldr: "A UK specialist clinic identified 19 deaths among 369 people seen from 2016 to 2022. Doctors linked nine deaths to tuberous sclerosis complex and considered a link possible in three more. These records cannot tell us how long someone with the condition is likely to live.",
    summary: "Researchers reviewed records for 369 people seen at the specialist tuberous sclerosis complex (TSC) clinic in Bath between 2016 and 2022. They used hospital records, GP records and death certificates to classify the causes of the 19 deaths they identified. The people who died had a median of 14 years of clinical follow-up, including care before the review period.",
    journal: "Journal of Intellectual Disability Research", year: 2025, doi: "10.1111/jir.13225", pmid: "40065422",
    authors: "Kidson CRT, Loh NR, Syed YA.", paperType: "observational",
    participants: 369,
    findings: [
      "Nineteen deaths were identified among 369 patients; median age at death was 41 years (range 21 to 73), and those who died were significantly older than the clinic cohort as a whole.",
      "Fifteen of the 19 (79%) had intellectual disabilities and 13 (68%) had severe intellectual disabilities.",
      "Of nine deaths attributed to TSC, two involved aspiration pneumonia likely linked to seizures. A third was recorded as respiratory failure with suspected aspiration pneumonia. The authors also described one probable sudden unexpected death in epilepsy, one death in status epilepticus after sepsis and one fatal traumatic bleed after a seizure. The other causes were obstructive hydrocephalus from a subependymal giant cell astrocytoma, a metastatic pancreatic neuroendocrine tumour and obstruction of the inferior vena cava by a liver angiomyolipoma.",
      "Three deaths were possibly related to TSC. One involved sepsis, another sepsis with kidney failure and the third COVID-19 with kidney failure.",
      "Among the 19 people who died, the median age at death was 40 years for the 17 with epilepsy and 70 years for the two without (P = 0.012).",
      "Median age at death was 40 years for the 15 people with intellectual disabilities and 56.5 years for the four without. The difference was not statistically significant (P = 0.251).",
      "Of seven deaths classified as unrelated to TSC, the full report attributed five to cancer and suspected a sixth. The abstract counts all six as cancer deaths.",
    ],
    whatItMeans: "The review describes how seizures and tumours contributed to some deaths at one specialist clinic. It also found an association between larger kidney angiomyolipomas and younger age at death in the 11 people with complete measurements. The researchers added the diameters of the largest growth in each native kidney before embolisation. The small sample leaves the link uncertain.",
    caveats: [
      "The clinic receives specialist referrals and may see more people with severe TSC. Only two people who died had no epilepsy.",
      "Retrospective, from records and death certificates, with post-mortem data largely unavailable, so some attributions are judgements.",
      "The seven years describe when the researchers looked for deaths. People had different lengths of follow-up. The median age at death cannot be used to estimate life expectancy.",
      "Genetic testing results were available for only 5 of the 19 who died.",
    ],
    terms: ["tsc-epidemiology", "tsc-epilepsy", "tsc-subependymal-giant-cell-astrocytoma", "tuberous-sclerosis-complex"],
    links: [UK_MORTALITY],
  }),
];

/** Everything in this file, for registration in src/data/index.ts. */
export const tscCoreTerms: TermInput[] = [...tscDiagnosisTerms, ...tscGeneticsTerms, ...tscEpidemiologyTerms, ...tscBrainTerms, ...tscNeurologyTerms];
