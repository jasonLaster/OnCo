import type { CompanyInput, DrugInput, PaperInput } from "@/lib/schema";

/**
 * Records written on 8 December 2026, from a check of two companies the corpus was missing or had out of date.
 *
 * Genomic Expression and its OneRNA test: new. Every claim about the test is the company's own and is attributed
 * to it, because no validation paper for OneRNA was found: an author search of Europe PMC on 8 December 2026
 * returned nothing for the assay. What could be checked independently was checked. The NCI small-business award
 * is in NIH RePORTER with its abstract, amount and dates. The laboratory is in the CMS Provider of Services file
 * for clinical laboratories with its CLIA number and address, which is also how the postcode printed in the
 * company's own footer was found to be wrong. The AMA proprietary laboratory analyses list was read as text and
 * holds no code for the test, so the company's "RNA-seq specific payor code" is recorded as its own statement.
 *
 * Genezen: the viral vector contract manufacturer taking Humane Genomics' hepatoblastoma candidate to a
 * clinical-grade batch. Facts from its own website.
 *
 * The two Humane Genomics papers: the company's own publications page prints every identifier as the placeholder
 * "doi:10.xxxx/xxxxx", so both were resolved by title through Europe PMC on 8 December 2026 and their abstracts
 * read before anything was taken from them.
 */

const asOf = "2026-12-08";
const doiUrl = (d: string) => `https://doi.org/${d}`;
const pubmed = (p: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p}/` });
const co = (x: Omit<CompanyInput, "kind" | "asOf">): CompanyInput => ({ kind: "company", asOf, ...x });
const test = (x: Omit<DrugInput, "kind" | "asOf">): DrugInput => ({ kind: "drug", asOf, ...x, tags: ["test", "rna", ...(x.tags ?? [])] });
const p = (x: Omit<PaperInput, "kind" | "asOf">): PaperInput => ({ kind: "paper", asOf, ...x });

/** CMS publishes the clinical-laboratory file quarterly; the release read here is the one dated 1 July 2026. */
const CMS_POS = { label: "CMS Provider of Services file, clinical laboratories", url: "https://data.cms.gov/provider-characteristics/hospitals-and-other-facilities/provider-of-services-file-clinical-laboratories" };

export const companies202612: CompanyInput[] = [
  co({ id: "genomic-expression", name: "Genomic Expression", aka: ["Genomic Expression, Inc.", "Genomic Expression Inc"],
    hq: "Beverly, MA", country: "US", companyType: "diagnostics", stage: "startup", website: "https://www.genomicexpression.com",
    sections: ["diagnostics", "drug-discovery"], technologies: ["rna-seq", "liquid-biopsy"], cancers: ["ovarian"], drugs: ["onerna"],
    bottlenecks: ["b-biomarker-validation"],
    provenance: { editedBy: "OnCo (genomicexpression.com, NIH RePORTER, CMS Provider of Services file, Europe PMC, AMA proprietary laboratory analyses list)", editedOn: "2026-12-08" },
    tldr: "Genomic Expression is a small laboratory company in Beverly, Massachusetts that sequences all the RNA in a tumour sample rather than a fixed list of genes, and matches what it finds to drugs. It says almost every patient it tests is matched to an approved drug, a claim it has not published.",
    summary: "Genomic Expression runs a certified clinical laboratory at 100 Cummings Center in Beverly, Massachusetts, and sells one product, the OneRNA platform. Its argument is that DNA panels read the wrong layer: a tumour's RNA shows which genes are switched on and how strongly, which a mutation list cannot. The company was founded by Gitte Pedersen, its chief executive and a former executive at Novo Nordisk, and Morten Pedersen, its chief science officer, whom the company credits as the inventor of its sample preparation methods. Jesper Zeuthen is chief medical officer; the company says he co-founded GeneMap and Topotarget, both of which listed, and earlier established one of the laboratories that became part of the Danish Cancer Society.\n\nThe company states that it has reached commercialisation through grants, revenue and angel funding, naming grants from the Danish Innovation Fund, Horizon Europe, EuroStars and the US National Cancer Institute, and angel investors from Pipeline Angels and Harvard Business Angels. Its investor page states 6.5 million dollars of grants raised and a 2026 grant pipeline of 50 million dollars, and lists recognitions including a place in the top ten of the Extreme Tech Challenge, MedTech Innovator, Europe Top 50, the EIC Life Science award and the semi-finals of the XPRIZE rapid COVID testing competition. One of those grants can be checked: NIH RePORTER records a National Cancer Institute small-business contract of 340,334 dollars for the year to February 2024, with Gitte Pedersen as principal investigator, to validate OneRNA analytically in 30 ovarian tumours against reverse transcriptase PCR and against approved immunohistochemistry assays. The proposal's stated expectation was at least one clinically actionable abnormally expressed gene in over 90 per cent of tumours; no publication of the result was found.\n\nWhat the company sells beyond the test is a route for drug developers: validating targets in real patient samples rather than cell lines, choosing trial arms, deriving a companion diagnostic from whole-transcriptome RNA as an algorithm rather than a single marker, extending an approved drug's label to responder populations found in other tumour types, and looking for signals that a shelved drug helped some patients. To hospitals it offers to install the platform in their own certified laboratory, connected to the medical record. The company's own framing of the hospital case is that more than 350,000 published RNA algorithms have never reached the clinic because each would have to be rebuilt on a smaller platform and revalidated, and that an algorithm can be loaded onto a whole-transcriptome platform directly because that is the kind of platform on which it was discovered. That argument is the company's and has not been tested in a published study.\n\nOnly one publication by the company was found in Europe PMC: a short 2016 piece in Personalized Medicine by the chief executive with Tanya Kanigan, \"Clinical RNA sequencing in oncology: where are we?\" (PubMed 29767613, doi 10.2217/pme-2016-0010). PubMed indexes no abstract for it, so it was not read and nothing is taken from it here. There is no clinical validation paper for the test, no trial with the company as a sponsor in the ClinicalTrials.gov registry, and no regulatory authorisation; the test is offered as a laboratory-developed test, which in the United States does not require one.",
    notes: [
      "Address. The footer of every page of the company's website reads \"100 Cummings Center, Suite 451C, Beverly, MA 11954\". 11954 is not a Beverly, Massachusetts postcode. The CMS Provider of Services file for clinical laboratories holds a laboratory called GENOMIC EXPRESSION at \"100 CUMMINGS CENTER STE 451C\", Beverly, Massachusetts 01915, which is the correct postcode for that address, so OnCo records the city and state and not the number the company prints.",
      "NIH RePORTER registers the company's address as New York, New York, while its website and its CLIA record give Beverly, Massachusetts. The reason for the difference was not established. OnCo uses the laboratory address, because that is where the testing is done.",
      "Certification. The CMS file gives CLIA number 22D2179488, an independent laboratory first participating on 25 February 2020, with a certificate of compliance certified on 8 January 2024 and effective from 1 February 2024. Through the release dated 1 April 2026 the record carried termination code 00, which the CMS record layout defines as an active provider, with an expiry date that rolled forward each quarter. In the release dated 1 July 2026, the most recent published when this record was written, the code is 01, which the same layout defines as \"VOLUNTARY-MERGER, CLOSURE\", with a termination or expiry date of 6 January 2026. OnCo has not established what that change means, and the company's website on 8 December 2026 still states that the test is validated under CLIA and that the laboratory is in network with Medicare. The company was not contacted.",
      "Reimbursement. The company states that it has an \"RNA-seq specific payor code\" and is \"In network with Medicare and some private payors\", and names no code. The AMA list of proprietary laboratory analyses codes with long descriptors was read as text on 8 December 2026 and contains neither the test's name nor the company's, so no proprietary code exists for it and which code it bills under is not established here.",
      "Figures the company states and OnCo has not checked: close to 100 per cent diagnostic yield; 40 per cent of patients matched to one drug by a typical 500-gene DNA panel, falling to 26 per cent in tumours with few mutations; about 20,000 RNAs measured; 6.5 million dollars of grants and a 50 million dollar grant pipeline; the awards and the Forbes mention.",
      "The two patient accounts on the company's investor page are its own unpublished case reports, each describing one person: a metastatic thyroid cancer in which the test found RET overexpression, after which the patient joined a phase 2 trial of a RET-targeted drug later approved as Retevmo (selpercatinib) and has been in remission for more than five years; and a follicular lymphoma in which the test identified two approved drugs that had not been combined before, with remission for more than two years. Neither is published, neither has a comparison group, and a result in one patient does not show that a test works.",
      "No founding year is stated by the company. Danish roots are evident from the grant funders and the team's history, but no Danish entity is named on the website, so none is recorded.",
    ],
    funding: [
      { round: "Grant (NCI small-business contract 75N91023C00007)", year: 2023, amountUsd: 340334, source: "https://reporter.nih.gov/project-details/10931987", note: "Twelve months from 28 February 2023. Titled \"SBIR Diagnostic Method to Identify approved drugs as treatment options in individuals with rare cancer\"; principal investigator Gitte Pedersen. Analytical validation of OneRNA in 30 annotated ovarian tumours." },
    ],
    links: [
      { label: "Official website", url: "https://www.genomicexpression.com" },
      { label: "Team and funders", url: "https://www.genomicexpression.com/about-us" },
      { label: "The OneRNA platform, for clinicians", url: "https://www.genomicexpression.com/clinicians" },
      { label: "For drug developers", url: "https://www.genomicexpression.com/pharma" },
      { label: "For hospitals", url: "https://www.genomicexpression.com/hospitals" },
      { label: "Investor page, with the company's claims and case reports", url: "https://www.genomicexpression.com/invest" },
      { label: "NIH RePORTER: NCI small-business contract 75N91023C00007", url: "https://reporter.nih.gov/project-details/10931987" },
      CMS_POS,
      { label: "AMA proprietary laboratory analyses codes, long descriptors", url: "https://www.ama-assn.org/system/files/cpt-pla-codes-long.pdf" },
    ] }),

  co({ id: "genezen", name: "Genezen", aka: ["Genezen Laboratories"],
    hq: "Fishers, IN", country: "US", companyType: "cro-services", website: "https://www.genezen.com",
    sections: ["cell-therapy"], technologies: ["oncolytic-virus"], cancers: ["hepatoblastoma"], companies: ["humane-genomics"],
    bottlenecks: ["b-manufacturing-cell-therapy"],
    provenance: { editedBy: "OnCo (genezen.com, humanegenomics.com)", editedOn: "2026-12-08" },
    tldr: "Genezen is a contract manufacturer that makes the viruses other companies use as medicines, to the standard a regulator requires before a drug can be given to a patient. It is making the engineered virus that Humane Genomics wants to test in children with hepatoblastoma.",
    summary: "Genezen describes itself as \"a technical and quality-focused CDMO dedicated to advancing gene and cell therapies by providing cutting-edge viral vector services and manufacturing solutions\". It offers process development and clinical-grade manufacture of adeno-associated virus, lentivirus, retrovirus and plasmids, together with the release and characterisation testing a regulatory submission needs. Its website states more than twelve years of cell and gene therapy experience, a 60,000 square foot facility built to good manufacturing practice in Fishers, Indiana, and 100,000 square feet of commercially licensed viral vector manufacturing in Lexington, Massachusetts.\n\nIt appears in OnCo because of one programme. On 12 November 2025 Humane Genomics announced that it had partnered with Genezen \"to begin process transfer and cGMP ... manufacturing of our lead oncolytic virus candidate for hepatoblastoma\", describing Genezen as \"a leading viral vector CDMO with state-of-the-art facilities in Indianapolis and Lexington\", and set the goal as a clinical-grade batch suitable for toxicology studies and then a first trial in people, pending regulatory approval. That step is where a laboratory result either becomes a medicine a regulator will let into a trial or does not, and for a rare childhood cancer with a very small market it is the step that is hardest to fund.",
    notes: [
      "Genezen's own pages name its Indiana site as Fishers, which is in the Indianapolis metropolitan area; the Humane Genomics announcement calls the facilities \"Indianapolis and Lexington\". The company's website does not state which site is its registered head office, nor a founding year, so neither is recorded.",
      "Genezen's news page lists gene therapy partnerships outside cancer as well as one in cancer, an adeno-associated virus gene therapy for liver-dominant metastatic breast cancer with InterAct Therapeutics. Only the Humane Genomics programme is linked here, because it is the one whose details were read in a primary announcement.",
    ],
    links: [
      { label: "Official website", url: "https://www.genezen.com" },
      { label: "Humane Genomics: manufacturing partnership with Genezen, 12 November 2025", url: "https://humanegenomics.com/news/announcing-manufacturing-partnership-with-genezen/" },
    ] }),
];

export const tests202612: DrugInput[] = [
  test({ id: "onerna", name: "OneRNA", brand: "OneRNA", aka: ["OneRNA platform", "OneRNA test"],
    modality: "Whole-transcriptome RNA sequencing test (laboratory-developed test, tumour tissue and liquid biopsy)",
    status: "emerging",
    mechanism: "Messenger RNA is extracted and sequenced from a clinical sample, including stored formalin-fixed paraffin-embedded tissue, circulating tumour cells and blood, saliva or urine. Expression of around 20,000 transcripts is reported quantitatively rather than as a yes or no answer, compared against a reference set of normal tissue to judge which genes are abnormally high or low, and the most abnormal genes are matched against a curated database linking drugs to their targets and ligands.",
    tldr: "A laboratory test that reads how strongly all of a tumour's genes are switched on, rather than looking for mutations in a fixed list, and matches the most abnormal ones to drugs. Its maker says it matches almost every patient to an approved drug; that has not been published or checked by anyone else.",
    summary: "OneRNA is sold by Genomic Expression under the line \"One assay. All mRNAs. Every disease.\" Its maker gives it three parts: sequencing that works in degraded clinical material, where most RNA methods fail; comparison against what it calls a database of true normal, to say how abnormal a gene's expression is; and a curated database that connects a very abnormal gene to drugs that act on it. The case the company makes is a gap in DNA testing. A mutation panel reads sequence, so it cannot see a gene that is simply switched on too hard, and the company states that a typical 500-gene DNA panel matches 40 per cent of patients to one drug, falling to 26 per cent in tumours with few mutations, while RNA also reports overexpression, fusions, immunotherapy targets and the make-up of the tissue around the tumour.\n\nAgainst that it claims close to 100 per cent diagnostic yield, usually to more than one option. Nothing in that paragraph has been shown outside the company. No validation paper for the test was found in Europe PMC on 8 December 2026, no trial lists Genomic Expression as a sponsor in the ClinicalTrials.gov registry, and the test carries no regulatory authorisation, being offered as a laboratory-developed test. The one piece of independent record is a National Cancer Institute small-business contract, which funded analytical validation in 30 annotated ovarian tumours against reverse transcriptase PCR and approved immunohistochemistry assays for the year to February 2024; the result has not been published. So the test is linked here to ovarian cancer, the population of that funded validation, and to no other cancer.\n\nFor a reader deciding whether to pay for a test, the distinction that matters is between analytical validity, meaning the test measures what it says it measures, and clinical utility, meaning that acting on the answer makes people live longer or better. A high match rate is not clinical utility: matching a patient to a drug on the strength of an overexpressed gene is a hypothesis, and only a trial that treats on the answer and counts what happens can show whether it helps. That trial has not been run for this test. RNA expression does guide treatment in cancer where it has been validated for one question at a time, which is what Oncotype DX, Decipher Prostate and Afirma do.",
    cancers: ["ovarian"], technologies: ["rna-seq", "liquid-biopsy", "gene-expression-prognostic-assays"], companies: ["genomic-expression"],
    bottlenecks: ["b-biomarker-validation"], related: ["foundationone-rna", "caris-mi-profile"],
    provenance: { editedBy: "OnCo (genomicexpression.com, NIH RePORTER, Europe PMC, ClinicalTrials.gov v2)", editedOn: "2026-12-08" },
    notes: [
      "Every performance figure on this record is the maker's, taken from its clinicians, hospitals and investor pages read on 8 December 2026, and none has been published in a peer-reviewed paper or confirmed by an independent laboratory.",
      "The comparison with DNA panels is also the maker's framing. The 40 per cent and 26 per cent figures for a 500-gene panel are stated on its pages without a citation, and OnCo has not traced them to a study.",
      "The two patient accounts the company publishes, in metastatic thyroid cancer and in follicular lymphoma, are unpublished single-patient case reports and are recorded on the company record rather than counted as evidence here.",
    ],
    links: [
      { label: "Genomic Expression: the OneRNA platform", url: "https://www.genomicexpression.com/clinicians" },
      { label: "Genomic Expression: for hospitals", url: "https://www.genomicexpression.com/hospitals" },
      { label: "NIH RePORTER: the funded analytical validation in ovarian tumours", url: "https://reporter.nih.gov/project-details/10931987" },
    ] }),
];

export const papers202612: PaperInput[] = [
  p({ id: "paper-moles-synthetic-vsv-genome-viruses-2024",
    name: "Leveraging Synthetic Virology for the Rapid Engineering of Vesicular Stomatitis Virus (VSV)",
    tldr: "A team at Humane Genomics built the whole genome of a virus from synthetic DNA, rescued a live virus from it that behaved like the natural one, and then redesigned it in ways the off-the-shelf tools do not allow.",
    summary: "The paper reports the design and construction of a full-length vesicular stomatitis virus genome, 11,161 base pairs, assembled from four modularised DNA fragments. After rescue and titration the authors report that phenotypic analysis showed no significant differences between the natural and the synthetic virus. They then demonstrate two things the usual ready-made genome plasmids cannot do, because those restrict changes to predefined cloning sites: swapping in a foreign glycoprotein, the common way to study how a virus enters cells and to develop antivirals, and rearranging the gene order of the genome by switching the positions of the P and M genes. The authors present the work as a flexible and cost-efficient platform for building these genomes quickly.",
    journal: "Viruses", year: 2024, doi: "10.3390/v16101641", pmid: "39459973",
    authors: "Moles CM, Basu R, Weijmarshausen P, et al.", paperType: "methods",
    findings: [
      "A complete synthetic vesicular stomatitis virus genome of 11,161 base pairs was assembled from four modularised DNA fragments.",
      "After rescue and titration, the authors report no significant phenotypic differences between the natural and the synthetic virus.",
      "The platform was used to replace the viral glycoprotein with a foreign one, and separately to switch the genome positions of the P and M genes.",
    ],
    whatItMeans: "This is a laboratory methods paper, not a treatment. It matters because it is the engineering step behind the company's cancer programme: if a whole viral genome can be written from a computer file and rebuilt freely, then a virus can be retargeted at a tumour and rebuilt again when the design needs changing, instead of being limited to the few edits a commercial plasmid allows. Nothing here was tested in an animal with cancer or in a person.",
    caveats: [
      "The work is in cells. The paper reports no animal or human data and no cancer model.",
      "The authors are the company's own staff and an adviser, and the work was done to support its platform.",
      "\"No significant differences\" between natural and synthetic virus is a statement about the phenotypic assays reported, not a guarantee of equivalence in every setting.",
    ],
    companies: ["humane-genomics"], technologies: ["oncolytic-virus"], sections: ["immunotherapy"],
    tags: ["synthetic-biology", "oncolytic-virus"],
    links: [{ label: "Moles et al., Viruses 2024", url: doiUrl("10.3390/v16101641") }, pubmed("39459973")] }),

  p({ id: "paper-basu-ideal-oncolytic-virus-selection-int-rev-cell-mol-biol-2023",
    name: "Rational selection of an ideal oncolytic virus to address current limitations in clinical translation",
    tldr: "A review that asks which virus is the right starting point for a cancer-killing virus therapy, sets out five properties it should have, and argues for vesicular stomatitis virus.",
    summary: "The review takes stock of oncolytic virus therapy, which uses natural or engineered viruses that replicate in and kill cancer cells. The authors note that a decade of preclinical and clinical work has concentrated on adenovirus, herpes simplex virus and vaccinia virus, and that those studies have exposed the barriers the field keeps running into. They then propose a set of selection criteria for a successful oncolytic virus: lack of pathogenicity, low seroprevalence so that existing immunity does not neutralise the dose, selectivity in both infection and replication, enough capacity to carry added genes, and genome stability. Applying those criteria across the landscape of candidate viruses, they identify vesicular stomatitis virus as a potentially optimal species on which to build a platform.",
    journal: "International Review of Cell and Molecular Biology", year: 2023, doi: "10.1016/bs.ircmb.2023.03.004", pmid: "37541726",
    authors: "Basu R, Moles CM", paperType: "review",
    findings: [
      "Five proposed criteria for an oncolytic virus: lack of pathogenicity, low seroprevalence, selectivity of both infection and replication, transgene carrying capacity, and genome stability.",
      "The authors conclude that vesicular stomatitis virus is a potentially optimal species for platform development, in preference to the adenovirus, herpes simplex virus and vaccinia virus vectors most work has used.",
    ],
    whatItMeans: "A review states a case rather than reporting a result, and this one is the published argument for the choice Humane Genomics has made. It is useful to a reader as a map of why oncolytic viruses have so often disappointed in trials, and of what the field thinks the next generation has to get right. It is not evidence that any particular virus works in patients.",
    caveats: [
      "A narrative review, not a systematic one: no search strategy or quantitative synthesis is described in the abstract.",
      "Both authors work for a company building a platform on the virus the review recommends.",
      "The criteria are proposed by the authors; the review does not report an outcome in patients.",
    ],
    companies: ["humane-genomics"], technologies: ["oncolytic-virus"], sections: ["immunotherapy"],
    tags: ["oncolytic-virus"],
    links: [{ label: "Basu and Moles, Int Rev Cell Mol Biol 2023", url: doiUrl("10.1016/bs.ircmb.2023.03.004") }, pubmed("37541726")] }),
];
