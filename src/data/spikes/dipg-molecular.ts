import type { BiomarkerInput, BottleneckInput, CollectionInput, EntityInput, IdeaInput, PathwayInput, TargetInput, TechnologyInput, TermInput } from "@/lib/schema";
import type { Spike, SpikeSupplement } from "./index";

/**
 * DIFFUSE MIDLINE GLIOMA, THE BIOLOGY LAYER. Facts checked 30 November 2026.
 *
 * The biology under the rest of the deep dive on `dipg-dmg`: the histone lesion and what it does to the Polycomb
 * repressive complex, the two histone variants and their different programmes, the EZHIP tumours that reach the same
 * state without a histone mutation, the cell the tumour appears to come from, the synapses neurons make onto glioma
 * cells, the barrier in the pons and the efflux pumps behind it, a microenvironment with almost no T cells in it,
 * the two readouts that are measured in tissue and in spinal fluid, what is known about escape from the two
 * therapies that have produced responses, the models and the open data.
 *
 * How this file was written. Every figure names its cohort and the paper it was read from, and every DOI below was
 * resolved through the Europe PMC REST API and its abstract read as raw text before the number was written down;
 * first authors and journals come from the same records rather than from memory. Where a figure is not in the
 * abstract it is not given: the receptor-tyrosine-kinase amplification frequency belongs to a pathway rather than
 * to one gene, and it is written as the paper writes it. Two claims that could not be verified are named as gaps in
 * `notes` rather than estimated: the mutation burden of this tumour specifically, and the H3.1 K27M share of
 * biopsied cases.
 *
 * What this file does not create, because other facets of the same round own them: the cancer record itself and the
 * taxonomy (facet A), standard-of-care rows, drugs and delivery technologies (facet B), trial and paper records
 * (facet C), institutions, consortia and people (facet E), the patient layer and the graded unproven treatments
 * (facet F). Sources are therefore carried as links on the records here, not as paper entities, and nothing below
 * references an id another facet has not yet written.
 *
 * Ids created here: one pathway (`h3-k27m-prc2`), four targets (`ezhip`, `il13ra2`, `clpp`, `nlgn3`), eight glossary
 * terms prefixed `dipg-bio-`, two biomarker readouts, four open-data collections, four ideas and one bottleneck.
 * Every target, pathway, term, biomarker, technology and bottleneck that already exists is supplemented through
 * SpikeSupplement rather than duplicated.
 */

export const asOf = "2026-11-30";

const doi = (d: string) => `https://doi.org/${d}`;
const link = (label: string, url: string) => ({ label, url });
/** A partial record for an entity another file owns; arrays append, scalars fill gaps only (see applySpikeSupplements). */
const sup = <T extends EntityInput>(x: { id: string } & Partial<Omit<T, "id" | "kind">>): SpikeSupplement => x as SpikeSupplement;

const CX = { dmg: "dipg-dmg", phgg: "paediatric-high-grade-glioma" } as const;

// ======================= SOURCES =======================
/** Each entry was resolved by DOI through Europe PMC and its abstract read; the figures quoted below come from that text. */
const SRC = {
  // The histone lesion.
  wu2012: link("Wu et al., Nature Genetics 2012: somatic histone H3 alterations in paediatric diffuse intrinsic pontine gliomas and non-brainstem glioblastomas (7 genomes, 43 further DIPG, 36 non-brainstem tumours)", doi("10.1038/ng.1102")),
  khuongQuang2012: link("Khuong-Quang et al., Acta Neuropathologica 2012: K27M in histone H3.3 defines clinically and biologically distinct subgroups of paediatric diffuse intrinsic pontine gliomas (42 tumours)", doi("10.1007/s00401-012-0998-0")),
  lewis2013: link("Lewis et al., Science 2013: inhibition of PRC2 activity by a gain-of-function H3 mutation found in paediatric glioblastoma", doi("10.1126/science.1232245")),
  jain2020: link("Jain et al., Molecular Cell 2020: H3 K27M and EZHIP impede H3K27-methylation spreading by inhibiting allosterically stimulated PRC2", doi("10.1016/j.molcel.2020.09.028")),
  venneti2013: link("Venneti et al., Brain Pathology 2013: H3K27 trimethylation and EZH2 staining in 76 paediatric glial and glioneuronal tumours", doi("10.1111/bpa.12042")),
  castel2015: link("Castel et al., Acta Neuropathologica 2015: H3F3A and HIST1H3B K27M mutations define two subgroups of diffuse intrinsic pontine gliomas with different prognosis and phenotypes (91 biopsied patients)", doi("10.1007/s00401-015-1478-0")),
  // The co-alterations.
  fontebasso2014: link("Fontebasso et al., Nature Genetics 2014: recurrent somatic ACVR1 mutations in paediatric midline high-grade astrocytoma (40 treatment-naive tumours)", doi("10.1038/ng.2950")),
  buczkowicz2014: link("Buczkowicz et al., Nature Genetics 2014: genomic analysis of diffuse intrinsic pontine gliomas identifies three molecular subgroups and recurrent activating ACVR1 mutations", doi("10.1038/ng.2936")),
  taylor2014: link("Taylor et al., Nature Genetics 2014: recurrent activating ACVR1 mutations in diffuse intrinsic pontine glioma", doi("10.1038/ng.2925")),
  zhang2014: link("Zhang et al., Nature Genetics 2014: exome sequencing identifies somatic gain-of-function PPM1D mutations in brainstem gliomas (14 brainstem and 12 thalamic exomes, 24 further tumours)", doi("10.1038/ng.2995")),
  paugh2011: link("Paugh et al., Journal of Clinical Oncology 2011: recurrent amplifications of receptor tyrosine kinases and cell-cycle regulatory genes in 43 diffuse intrinsic pontine gliomas", doi("10.1200/jco.2011.35.5677")),
  mackay2017: link("Mackay et al., Cancer Cell 2017: integrated molecular meta-analysis of more than 1,000 paediatric high-grade and diffuse intrinsic pontine gliomas", doi("10.1016/j.ccell.2017.08.017")),
  sievers2021: link("Sievers et al., Neuro-Oncology 2021: a subset of paediatric-type thalamic gliomas share a DNA methylation profile, H3K27me3 loss and frequent EGFR alteration (58 tumours)", doi("10.1093/neuonc/noaa251")),
  grobner2018: link("Grobner et al., Nature 2018: the landscape of genomic alterations across childhood cancers (961 tumours, 24 molecular types)", doi("10.1038/nature25480")),
  // Cell of origin and transcriptional dependence.
  monje2011: link("Monje et al., PNAS 2011: a Hedgehog-responsive candidate cell of origin for diffuse intrinsic pontine glioma", doi("10.1073/pnas.1101657108")),
  filbin2018: link("Filbin et al., Science 2018: developmental and oncogenic programmes in H3K27M glioma dissected by single-cell RNA sequencing (3,321 cells, 6 primary tumours)", doi("10.1126/science.aao4750")),
  nagaraja2017: link("Nagaraja et al., Cancer Cell 2017: transcriptional dependencies in diffuse intrinsic pontine glioma", doi("10.1016/j.ccell.2017.03.011")),
  grasso2015: link("Grasso et al., Nature Medicine 2015: functionally defined therapeutic targets in diffuse intrinsic pontine glioma (chemical screen in patient-derived cultures)", doi("10.1038/nm.3855")),
  // Cancer neuroscience.
  venkatesh2015: link("Venkatesh et al., Cell 2015: neuronal activity promotes glioma growth through neuroligin-3 secretion", doi("10.1016/j.cell.2015.04.012")),
  venkatesh2019: link("Venkatesh et al., Nature 2019: electrical and synaptic integration of glioma into neural circuits", doi("10.1038/s41586-019-1563-y")),
  venkataramani2019: link("Venkataramani et al., Nature 2019: glutamatergic synaptic input to glioma cells drives brain tumour progression", doi("10.1038/s41586-019-1564-x")),
  // The barrier and the microenvironment.
  chaves2020: link("Chaves et al., Pharmaceutics 2020: blood-brain barrier integrity and the brain transport of SN-38 in an orthotopic xenograft rat model of diffuse intrinsic pontine glioma", doi("10.3390/pharmaceutics12050399")),
  veringa2013: link("Veringa et al., PLoS One 2013: in vitro drug response and efflux transporters associated with drug resistance in paediatric high-grade glioma and diffuse intrinsic pontine glioma", doi("10.1371/journal.pone.0061512")),
  wu2025fus: link("Wu et al., Science Translational Medicine 2025: blood-brain barrier opening with neuronavigation-guided focused ultrasound in paediatric patients with diffuse midline glioma (3 patients)", doi("10.1126/scitranslmed.adq6645")),
  lin2018: link("Lin et al., Acta Neuropathologica Communications 2018: the non-inflammatory tumour microenvironment of diffuse intrinsic pontine glioma", doi("10.1186/s40478-018-0553-x")),
  // Antigens and the therapies that produced responses.
  mount2018: link("Mount et al., Nature Medicine 2018: potent antitumour efficacy of anti-GD2 CAR T cells in H3-K27M diffuse midline gliomas (5 patient-derived xenograft models)", doi("10.1038/s41591-018-0006-x")),
  majzner2022: link("Majzner et al., Nature 2022: GD2-CAR T cell therapy for H3K27M-mutated diffuse midline gliomas (first 4 patients)", doi("10.1038/s41586-022-04489-4")),
  monje2025: link("Monje et al., Nature 2025: intravenous and intracranial GD2-CAR T cells for H3K27M diffuse midline gliomas (13 enrolled, 11 treated)", doi("10.1038/s41586-024-08171-9")),
  vitanza2023: link("Vitanza et al., Cancer Discovery 2023: intraventricular B7-H3 CAR T cells for diffuse intrinsic pontine glioma, first-in-human bioactivity and safety (first 3 evaluable patients)", doi("10.1158/2159-8290.cd-22-0750")),
  grassl2023: link("Grassl et al., Nature Medicine 2023: a H3K27M-targeted vaccine in 8 adults with diffuse midline glioma", doi("10.1038/s41591-023-02555-6")),
  il13ra2Brainstem: link("Li et al., Cancers 2024: expression of interleukin-13 receptor alpha 2 in 80 brainstem gliomas", doi("10.3390/cancers16010228")),
  // The readouts.
  panditharatna2018: link("Panditharatna et al., Clinical Cancer Research 2018: tumour surveillance of paediatric diffuse midline glioma using patient-derived liquid biopsy (48 subjects, 110 specimens)", doi("10.1158/1078-0432.ccr-18-1345")),
  // What dordaviprone binds.
  madhukar2019: link("Madhukar et al., Nature Communications 2019: a Bayesian machine-learning approach for drug target identification, which identified and validated DRD2 as the target of ONC201", doi("10.1038/s41467-019-12928-6")),
  free2021: link("Free et al., Molecular Pharmacology 2021: ONC201 is a negative allosteric antagonist at the D2 dopamine receptor", doi("10.1124/molpharm.121.000336")),
  graves2019: link("Graves et al., ACS Chemical Biology 2019: the mitochondrial protease ClpP is a target for ONC201 and related analogues", doi("10.1021/acschembio.9b00222")),
  // Open data and models.
  cbtn: link("Children's Brain Tumor Network", "https://cbtn.org/"),
  pedcbioportal: link("PedcBioPortal for Childhood Cancer", "https://pedcbioportal.kidsfirstdrc.org/"),
  cavatica: link("CAVATICA", "https://www.cavatica.org/"),
  dipgRegistry: link("International DIPG/DMG Registry", "https://dipgregistry.org/"),
  dipgRegistryData: link("International DIPG/DMG Registry: data request and research proposals", "https://dipgregistry.org/research/data-request-and-research-proposals/"),
  cellosaurusSuDipg6: link("Cellosaurus SU-DIPG-VI (CVCL_IT40)", "https://www.cellosaurus.org/CVCL_IT40"),
  cellosaurusHsjd7: link("Cellosaurus HSJD-DIPG-007 (CVCL_VU70)", "https://www.cellosaurus.org/CVCL_VU70"),
} as const;

// ======================= THE PATHWAY: H3 K27M AND PRC2 =======================
const h3k27mPathway: PathwayInput = {
  kind: "pathway", asOf, id: "h3-k27m-prc2",
  name: "H3 K27M and the collapse of H3K27 trimethylation",
  aka: ["H3 K27M-PRC2", "Oncohistone-PRC2 axis", "H3K27me3 loss in diffuse midline glioma"],
  tldr: "One letter changes in one histone protein, and the enzyme that puts the main silencing mark on DNA packaging stops working across the whole genome. Genes that should be switched off in a maturing brain cell stay available, and the cell stays immature and dividing.",
  summary: "The substitution occurs in the gene for the H3.3 variant, H3-3A, less often in H3-3B, and in the H3.1 and H3.2 genes, H3C2 and H3C14, which is the difference that splits this tumour into two subgroups.\n\nHistone H3 is one of the proteins DNA is wound around, and the amino acid at position 27 of its tail carries a chemical mark, three methyl groups, that keeps the nearby genes silent. The enzyme that writes that mark is the Polycomb repressive complex 2, whose catalytic subunit is EZH2. In diffuse midline glioma one copy of a histone H3 gene carries a substitution of lysine by methionine at that position: the mutant histone cannot be marked, and, more consequentially, it binds EZH2 and inhibits the complex, so trimethylation falls across the genome and not only at the mutant histone's own position. Lewis and colleagues showed in 2013 that tumours carrying K27M have much less trimethylated H3K27 than tumours without it, that the transgene alone is enough to lower the mark in cells and in mice, and that inhibition runs through an interaction with EZH2; the same paper showed that lysine-to-methionine substitutions at two other marked positions inhibit their own writers in the same way.\n\nThe mark does not vanish everywhere. Residual peaks remain at CpG islands, and Jain and colleagues showed in 2020 why: K27M, and the protein EZHIP, preferentially engage the form of the complex that has been switched on by the mark it has already laid down, so what they block is the spreading of trimethylation rather than its initiation. The mutant histone also lowers the mark in trans, without being built into the chromatin itself.\n\nTwo consequences are used in the clinic. The first is diagnostic: the mutant protein can be stained with a mutation-specific antibody, and the loss of trimethylation can be stained alongside it, which is how the WHO 2021 entity is recognised in tissue. The second is a set of attempts on the state itself. Blocking the demethylase that removes the mark, inhibiting histone deacetylases, inhibiting the transcriptional machinery the tumour depends on, and blocking EZH2 have all been tried; panobinostat with the demethylase inhibitor GSK-J4 was synergistic in patient-derived cultures, and bromodomain or CDK7 blockade killed cells that had become resistant to histone deacetylase inhibition. None of these has yet changed survival in a randomised trial.",
  analogy: "The genome is a book whose finished chapters are stapled shut. The mutant histone is a jammed staple: it does not just fail to hold its own page, it blocks the stapler, so chapters all over the book stay open, including the ones about growing up.",
  nodes: [
    { id: "h3", label: "Mutant histone H3 K27M (H3.3, H3.1 or H3.2)", x: 10, y: 30, targetId: "h3-3a" },
    { id: "ezhip", label: "EZHIP, in tumours with no histone mutation", x: 10, y: 72, targetId: "ezhip" },
    { id: "prc2", label: "PRC2 (EZH2, EED, SUZ12)", x: 40, y: 50, targetId: "ezh2" },
    { id: "me3", label: "H3K27 trimethylation across the genome", x: 68, y: 28 },
    { id: "cgi", label: "Residual trimethylation at CpG islands", x: 68, y: 64 },
    { id: "prog", label: "Precursor programme stays available", x: 90, y: 45, targetId: "olig2" },
    { id: "kdm", label: "KDM6 demethylases remove the mark", x: 40, y: 12 },
  ],
  edges: [
    { from: "h3", to: "prc2", type: "inhibits" },
    { from: "ezhip", to: "prc2", type: "inhibits" },
    { from: "prc2", to: "me3" },
    { from: "prc2", to: "cgi" },
    { from: "kdm", to: "me3", type: "inhibits" },
    { from: "me3", to: "prog", type: "inhibits" },
    { from: "h3", to: "prog" },
  ],
  interventions: [
    "Histone deacetylase inhibition (panobinostat), which was the strongest hit in a chemical screen of patient-derived cultures and was synergistic with the demethylase inhibitor GSK-J4",
    "Blocking the transcription the tumour depends on: bromodomain inhibition of BRD4, or CDK7 blockade, which killed cells resistant to histone deacetylase inhibition in those same cultures",
    "EZH2 inhibition, which is counter-intuitive here because the complex is already inhibited, and which has not been shown to work in this tumour",
    "Staining the loss of the mark, and the mutant protein, to make the diagnosis in a small stereotactic biopsy",
  ],
  cancers: [CX.dmg, CX.phgg],
  targets: ["h3-3a", "h3-3b", "h3c2", "h3c14", "ezh2", "eed", "suz12", "ezhip", "hdac", "brd4", "olig2"],
  pathways: ["epigenetic-reprogramming", "cancer-stem-cells-plasticity", "glioma-signalling"],
  terms: ["h3k27m", "dipg-bio-oncohistone", "dipg-bio-h3-variant-programmes", "dipg-bio-ezhip-phenocopy"],
  technologies: ["histopathology-ihc", "methylation-profiling", "epigenetic-drugs"],
  drugs: ["panobinostat", "tazemetostat"],
  related: ["h3-k27m", "h3k27me3-loss", "epigenetic-progenitor-theory"],
  links: [SRC.lewis2013, SRC.jain2020, SRC.venneti2013, SRC.grasso2015, SRC.nagaraja2017],
  tags: ["mechanism", "paediatric", "cns"],
};

// ======================= NEW TARGETS =======================
const targets: TargetInput[] = [
  {
    kind: "target", asOf, id: "ezhip", name: "EZHIP (EZH inhibitory protein)", symbol: "EZHIP",
    aka: ["CXorf67", "CATACOMB", "EZH inhibitory protein"],
    hgnc: "HGNC:33738", ensembl: "ENSG00000187690", uniprot: "Q86X51", entrez: "340602",
    targetClass: "transcription", role: ["oncogene-driver", "biomarker"], evidenceTier: "cohort-driver",
    tldr: "EZHIP is a protein that blocks the same enzyme the mutant histone blocks. A midline glioma that overexpresses it reaches the same state, with the same loss of the silencing mark, without carrying a histone mutation at all.",
    summary: "EZHIP, previously called CXorf67, inhibits the Polycomb repressive complex 2. Jain and colleagues showed in 2020 that EZHIP and the H3 K27M histone are competitive inhibitors of the complex that work the same way: both preferentially engage the form of the complex that the trimethyl mark itself has switched on, so both block the spreading of trimethylation while leaving residual peaks at CpG islands, and human EZHIP lowers the mark even when expressed in the fruit fly. In practice EZHIP overexpression is how a diffuse midline glioma with no histone mutation can still show complete loss of H3K27 trimethylation; in the thalamic methylation class described by Sievers and colleagues in 2021, every tumour tested had lost the mark, and the histone-wild-type cases showed EZHIP overexpression instead. The same protein is the reason posterior fossa group A ependymoma shares the epigenetic state. No drug is directed at EZHIP.",
    biology: "An inhibitor of PRC2 that binds the allosterically activated complex, mimicking the H3 K27M histone and collapsing the spread of H3K27 trimethylation; overexpressed rather than mutated.",
    whereFound: [
      "Diffuse midline glioma with no histone H3 mutation, where loss of H3K27 trimethylation is explained by EZHIP overexpression (Sievers 2021)",
      "Posterior fossa group A ependymoma, which reaches the same epigenetic state through the same protein (Jain 2020)",
    ],
    cancers: [CX.dmg, CX.phgg],
    targets: ["ezh2", "eed", "suz12"],
    pathways: ["h3-k27m-prc2", "epigenetic-reprogramming"],
    terms: ["dipg-bio-ezhip-phenocopy", "h3k27m"],
    related: ["h3-3a", "h3k27me3-loss"],
    links: [SRC.jain2020, SRC.sievers2021, link("HGNC HGNC:33738", "https://www.genenames.org/data/gene-symbol-report/#!/hgnc_id/HGNC:33738"), link("UniProt Q86X51", "https://www.uniprot.org/uniprotkb/Q86X51/entry")],
    notes: ["No frequency is given for EZHIP overexpression across diffuse midline glioma as a whole: the papers read here report it within defined methylation classes, not as a share of all cases."],
    tags: ["paediatric", "cns", "epigenetics"],
  },
  {
    kind: "target", asOf, id: "clpp", name: "ClpP (mitochondrial caseinolytic protease)", symbol: "CLPP",
    aka: ["CLPP", "caseinolytic mitochondrial matrix peptidase proteolytic subunit", "ClpP protease"],
    hgnc: "HGNC:2084", ensembl: "ENSG00000125656", uniprot: "Q16740", entrez: "8192",
    targetClass: "enzyme", role: ["drug-target"], evidenceTier: "approved-drug",
    tldr: "ClpP is a protein-shredding enzyme inside mitochondria. Dordaviprone, the first drug approved for diffuse midline glioma, switches it on rather than blocking it, which makes the cell destroy parts of its own power supply.",
    summary: "ClpP is the proteolytic subunit of the mitochondrial matrix protease that clears damaged or misfolded proteins. Graves and colleagues showed in 2019 that ONC201, now dordaviprone, binds ClpP directly: immobilised analogues pulled the protein out of cell extracts, the analogues bound it with roughly ten-fold higher affinity than ONC201 itself, the peptidase activity of the recombinant enzyme was strongly activated rather than inhibited in a dose- and time-dependent way, and knocking the gene down reduced the cellular response to the compound, including the loss of mitochondrial proteins. Hyperactivating the protease degrades mitochondrial substrates and triggers the integrated stress response. This is one of two mechanisms attributed to the same drug, the other being antagonism of the dopamine D2 receptor, and the label does not state which produces the clinical effect.",
    biology: "A mitochondrial serine protease whose activity is switched on, not off, by the imipridone class; hyperactivation degrades mitochondrial proteins and induces the integrated stress response.",
    whereFound: [
      "Expressed in mitochondria in normal tissue; the target is the enzyme's activity rather than a cancer-specific alteration",
      "Named as a mechanism of dordaviprone, which has accelerated US approval in H3 K27M-mutant diffuse midline glioma",
    ],
    cancers: [CX.dmg],
    drugs: ["dordaviprone"],
    targets: ["drd2"],
    terms: ["h3k27m"],
    links: [SRC.graves2019, link("HGNC HGNC:2084", "https://www.genenames.org/data/gene-symbol-report/#!/hgnc_id/HGNC:2084"), link("UniProt Q16740", "https://www.uniprot.org/uniprotkb/Q16740/entry")],
    notes: ["Which of the two proposed mechanisms of dordaviprone, ClpP hyperactivation or D2 receptor antagonism, accounts for the responses seen in patients is not settled in the sources read here."],
    tags: ["cns", "mitochondria"],
  },
  {
    kind: "target", asOf, id: "il13ra2", name: "IL13RA2 (interleukin 13 receptor subunit alpha 2)", symbol: "IL13RA2",
    aka: ["IL13RA2", "IL-13 receptor alpha 2", "CD213a2", "IL13BP"],
    hgnc: "HGNC:5975", ensembl: "ENSG00000123496", uniprot: "Q14627", entrez: "3598",
    targetClass: "surface-antigen", role: ["drug-target", "antigen"], evidenceTier: "clinical-evidence",
    tldr: "IL13RA2 is a decoy receptor carried on the surface of many high-grade brain tumours and on very little normal brain, which is why engineered T cells have been aimed at it.",
    summary: "IL13RA2 binds interleukin 13 without transmitting its usual signal, and it is carried by glioma cells while being largely absent from normal brain, which is the property a cell-therapy target needs. In 80 brainstem glioma samples stained by multiplex immunofluorescence, nearly all showed some IL13RA2, and 45.0 per cent, 36 of 80, showed it on more than a fifth of cells; the higher levels were in pontine tumours, in diffuse intrinsic pontine glioma and in H3F3A-mutant tumours, and expression correlated with the mutant histone protein, with Ki67 and with CD133. Patients above that threshold had shorter overall survival, although in the same analysis the histone mutation rather than IL13RA2 was the independent prognostic factor. It is one of the antigens of the glioma cell-therapy programmes: an interleukin-13-based receptor was used in the first intracranial CAR-T trials in adult high-grade glioma, and the antigen is one of those being combined in multi-antigen receptors for this tumour.",
    biology: "A decoy receptor for interleukin 13 with high affinity and no classical signalling; a surface antigen for CAR-T rather than a driver.",
    whereFound: [
      "Brainstem glioma: detectable in nearly all of 80 samples, on more than a fifth of cells in 45.0 per cent, with the highest levels in pontine and H3F3A-mutant tumours (Li 2024)",
      "Glioma, including adult high-grade glioma, where it was the antigen of the first intracranial CAR-T trials",
    ],
    cancers: [CX.dmg, CX.phgg, "glioblastoma"],
    technologies: ["glioma-car-t", "car-t"],
    related: ["gd2", "b7h3"],
    links: [
      SRC.il13ra2Brainstem,
      SRC.vitanza2023,
      link("Interleukin 13 receptor subunit alpha 2, HGNC HGNC:5975", "https://www.genenames.org/data/gene-symbol-report/#!/hgnc_id/HGNC:5975"),
      link("UniProt Q14627", "https://www.uniprot.org/uniprotkb/Q14627/entry"),
    ],
    prevalence: [{ cancerId: "dipg-dmg", pct: "45", measure: "IL13RA2 on more than 20 per cent of cells by multiplex immunofluorescence in 36 of 80 brainstem glioma samples, with nearly all samples showing some expression", source: "https://doi.org/10.3390/cancers16010228" }],
    notes: ["The multi-antigen receptor combinations that include this antigen for diffuse midline glioma are reported in conference abstracts rather than in a full paper, so no result from them is given here."],
    tags: ["cns", "paediatric", "car-t-antigen"],
  },
  {
    kind: "target", asOf, id: "nlgn3", name: "Neuroligin-3 (NLGN3)", symbol: "NLGN3",
    aka: ["NLGN3", "neuroligin 3"],
    hgnc: "HGNC:14289", ensembl: "ENSG00000196338", uniprot: "Q9NZ94", entrez: "54413",
    targetClass: "other", role: ["drug-target"], evidenceTier: "association-only",
    tldr: "Neuroligin-3 is a protein that holds synapses together. Active neurons shed it, and the shed protein makes high-grade glioma cells divide, which is one of the ways brain activity feeds a brain tumour.",
    summary: "Neuroligin-3 is an adhesion protein on the receiving side of a synapse. Venkatesh and colleagues showed in 2015 that stimulating cortical neurons made high-grade glioma cells proliferate, that the medium from stimulated brain slices was enough to do it, and that the leading candidate mitogen in that medium was soluble neuroligin-3: the soluble protein was both sufficient and necessary for the effect, it switched on PI3K and mTOR signalling, and it drove expression of more neuroligin-3 in the glioma cells themselves. In human high-grade glioma, expression was inversely associated with overall survival. The experiments were done in patient-derived paediatric and adult high-grade glioma models; the papers read here do not report the same experiment in a pontine model, so neuroligin-3 is recorded as a mechanism of activity-driven glioma growth rather than a demonstrated mechanism in diffuse intrinsic pontine glioma. No drug against it is in clinical use.",
    biology: "A synaptic adhesion protein shed by active neurons; the soluble form acts as a mitogen on glioma cells through PI3K and mTOR, with feed-forward expression in the tumour.",
    whereFound: [
      "Secreted by active neurons in cortex; the soluble form drives proliferation of patient-derived high-grade glioma cells (Venkatesh 2015)",
      "Expression in human high-grade glioma, inversely associated with overall survival in the same paper",
    ],
    cancers: ["glioblastoma", CX.phgg, CX.dmg],
    pathways: ["cancer-neuroscience", "pi3k-akt-mtor"],
    terms: ["dipg-bio-neuron-glioma-synapse"],
    links: [SRC.venkatesh2015, SRC.venkatesh2019, link("HGNC HGNC:14289", "https://www.genenames.org/data/gene-symbol-report/#!/hgnc_id/HGNC:14289"), link("UniProt Q9NZ94", "https://www.uniprot.org/uniprotkb/Q9NZ94/entry")],
    notes: ["The mitogen experiments used patient-derived paediatric and adult high-grade glioma xenografts. Whether the same mechanism operates in the pons is not established in the papers read here."],
    tags: ["cns", "cancer-neuroscience"],
  },
];

// ======================= NEW GLOSSARY TERMS =======================
const term = (x: Omit<TermInput, "kind" | "asOf">): TermInput => ({ kind: "term", asOf, ...x });

const terms: TermInput[] = [
  term({
    id: "dipg-bio-oncohistone", name: "Oncohistone", category: "Cancer biology",
    aka: ["Oncohistone mutation", "Histone mutation in cancer"],
    tldr: "A cancer caused by a change in one of the proteins DNA is wrapped around, rather than in a gene that tells a cell to grow. Diffuse midline glioma was the tumour that showed this was possible.",
    summary: "Most cancer mutations hit a gene whose protein pushes a cell to divide or fails to stop it. An oncohistone hits the packaging instead. In diffuse midline glioma one copy of a histone H3 gene carries a lysine-to-methionine change at position 27, and the mutant protein inhibits the enzyme that writes the main silencing mark on chromatin, so the effect is felt across the genome rather than at one gene. Sequencing of brainstem tumours found the change in 78 per cent of diffuse intrinsic pontine gliomas in one 2012 series, and the mechanism was shown the following year. The term has since been extended to the equivalent changes at other marked positions on the histone tail and to the H3 G34 substitutions of hemispheric paediatric high-grade glioma.",
    cancers: [CX.dmg, CX.phgg],
    targets: ["h3-3a", "h3c2", "h3-3b", "ezh2"],
    pathways: ["h3-k27m-prc2", "epigenetic-reprogramming"],
    related: ["h3k27m", "h3-k27m"],
    links: [SRC.wu2012, SRC.lewis2013],
    tags: ["paediatric", "cns"],
  }),
  term({
    id: "dipg-bio-h3-variant-programmes", name: "H3.1 and H3.3 K27M: one mutation, two diseases", category: "Cancer biology",
    aka: ["H3.1 K27M versus H3.3 K27M", "Histone variant subgroups of diffuse midline glioma"],
    tldr: "The same change at the same position, in two different histone genes, behaves differently: the H3.3 tumours come back sooner and spread more often, the H3.1 tumours occur in younger children and carry mutations in a bone-development receptor.",
    summary: "Castel and colleagues biopsied 91 children with classically defined diffuse intrinsic pontine glioma and compared the two histone variants. All but one tumour carried a K27M mutation, a loss of H3K27 trimethylation, or both. The H3.3 tumours did not respond as well to radiotherapy, relapsed significantly earlier and had more metastatic recurrences; their expression profile was proneural and oligodendroglial with PDGFRA activation and a pro-metastatic signature. The H3.1 tumours had a mesenchymal and astrocytic profile with a pro-angiogenic and hypoxic signature. The same paper found a K27M mutation in a third histone gene and a lysine-to-isoleucine substitution that also abolishes trimethylation. The co-alterations split the same way: the activating ACVR1 mutations of the bone disorder fibrodysplasia ossificans progressiva occur in pontine tumours with H3.1 K27M, while FGFR1 lesions occur in thalamic tumours with H3.3 K27M, and BCOR mutations track with H3.1 while TOP3A rearrangements track with H3.3 in the thousand-case meta-analysis.",
    cancers: [CX.dmg, CX.phgg],
    targets: ["h3-3a", "h3c2", "h3c14", "acvr1", "fgfr1", "pdgfra", "bcor", "top3a"],
    pathways: ["h3-k27m-prc2"],
    related: ["h3k27m", "dipg-bio-oncohistone"],
    links: [SRC.castel2015, SRC.fontebasso2014, SRC.mackay2017],
    tags: ["paediatric", "cns"],
  }),
  term({
    id: "dipg-bio-ezhip-phenocopy", name: "The same collapse without the mutation: EZHIP", category: "Cancer biology",
    aka: ["EZHIP overexpression", "H3-wild-type diffuse midline glioma"],
    tldr: "Some midline gliomas have no histone mutation and still show the same loss of the silencing mark, because they overexpress a protein that blocks the same enzyme. The WHO's name for the group, H3 K27-altered, was written to include them.",
    summary: "EZHIP, once called CXorf67, inhibits the Polycomb repressive complex 2 in the same way the mutant histone does, by engaging the form of the complex that its own mark has switched on, so the spread of trimethylation is blocked while residual peaks survive at CpG islands. That is why a tumour with two normal histone genes can still show complete loss of H3K27 trimethylation on staining. In the thalamic methylation class of 58 malignant gliomas described in 2021, every tumour tested had lost the mark, and the histone-wild-type cases showed EZHIP overexpression; 8 of 30 sequenced tumours in that series carried an H3.1 or H3.3 K27M mutation instead. The same protein explains the shared epigenetic state of posterior fossa group A ependymoma.",
    cancers: [CX.dmg, CX.phgg, "ependymoma"],
    targets: ["ezhip", "ezh2", "egfr"],
    pathways: ["h3-k27m-prc2"],
    related: ["h3k27me3-loss", "ependymoma-molecular-groups"],
    links: [SRC.jain2020, SRC.sievers2021],
    tags: ["paediatric", "cns"],
  }),
  term({
    id: "dipg-bio-cell-of-origin", name: "Where diffuse midline glioma starts", category: "Cancer biology",
    aka: ["Cell of origin of diffuse intrinsic pontine glioma", "Oligodendrocyte precursor cell origin"],
    tldr: "The tumour appears to begin in an immature cell that is briefly abundant in the pons during middle childhood, and the cells that keep the tumour growing look like the precursors of the cells that insulate nerve fibres.",
    summary: "Two observations frame the question: the tumour is restricted to the midline, and it occurs in a narrow window of childhood. Monje and colleagues reported in 2011 a population of neural precursor cells in the human and mouse brainstem whose location and timing track the incidence of the disease, and showed that Hedgehog signalling is active in tumour cells and affects their self-renewal in culture. Filbin and colleagues sequenced 3,321 single cells from six primary tumours in 2018 and found that the bulk of the malignant cells resemble oligodendrocyte precursor cells, that these are the proliferating and tumour-propagating fraction, that more differentiated malignant cells are a minority, and that the precursor-like state is sustained in part by PDGFRA signalling. The super-enhancers mapped in patient-derived cultures point the same way, to oligodendroglial lineage genes. Taken together this is a tumour of an arrested precursor rather than of a mature cell, which is also why the epigenetic lesion and the developmental window matter more here than the number of mutations.",
    cancers: [CX.dmg, CX.phgg],
    targets: ["pdgfra", "olig2", "h3-3a"],
    pathways: ["cancer-stem-cells-plasticity", "hedgehog", "h3-k27m-prc2"],
    technologies: ["single-cell-spatial"],
    related: ["dipg-bio-oncohistone"],
    links: [SRC.monje2011, SRC.filbin2018, SRC.nagaraja2017],
    tags: ["paediatric", "cns"],
  }),
  term({
    id: "dipg-bio-neuron-glioma-synapse", name: "Neuron-glioma synapses", category: "Cancer biology",
    aka: ["Neurogliomal synapse", "Cancer neuroscience in glioma", "Activity-regulated glioma growth"],
    tldr: "Neurons form real synapses onto glioma cells and the electrical signal makes them divide and invade. In mice, blocking the signal slowed tumours and lengthened survival, which is why antiepileptic drugs that block the same receptor are being looked at as cancer treatments.",
    summary: "Two 2019 papers in the same issue of Nature described the same thing from different directions. Venkatesh and colleagues found electrochemical communication through AMPA-receptor-dependent neuron-glioma synapses, together with non-synaptic potassium currents amplified by gap junctions between tumour cells so that the tumour behaves as an electrically coupled network; depolarising the membranes with optogenetics promoted proliferation, and blocking the signalling pharmacologically or genetically slowed xenograft growth and lengthened mouse survival. In human brain infiltrated by glioma, recordings during surgery showed increased cortical excitability, so the loop runs both ways. Venkataramani and colleagues described synapses with ordinary synaptic ultrastructure sitting on tumour microtubes, postsynaptic currents carried by AMPA receptors, calcium transients synchronised across the connected network, and reduced invasion and growth when the receptor was disrupted, under anaesthesia, or with the AMPA receptor antagonist perampanel. The earlier mechanism in the same field is paracrine rather than synaptic: active neurons shed neuroligin-3, which drives glioma proliferation. These experiments used patient-derived paediatric and adult high-grade glioma models; a pontine model is not reported in the papers read here, so for diffuse midline glioma this is a strong mechanism in the same lineage rather than a demonstrated one in the brainstem.",
    cancers: ["glioblastoma", CX.phgg, CX.dmg],
    targets: ["nlgn3", "kcnd2"],
    pathways: ["cancer-neuroscience", "pi3k-akt-mtor"],
    related: ["dipg-bio-cell-of-origin"],
    links: [SRC.venkatesh2019, SRC.venkataramani2019, SRC.venkatesh2015],
    tags: ["cns", "cancer-neuroscience"],
  }),
  term({
    id: "dipg-bio-pontine-barrier", name: "The blood-brain barrier in the pons", category: "Anatomy",
    aka: ["Blood-brain barrier in diffuse intrinsic pontine glioma", "Why drugs do not reach the brainstem"],
    tldr: "Unlike many brain tumours, this one does not break the barrier that keeps drugs out of the brain, so a drug that works in a dish may never reach the tumour at the dose that worked. The pumps in the barrier wall are part of the reason.",
    summary: "A tumour that leaks on a scan has a damaged barrier, and a damaged barrier lets drugs in. Diffuse intrinsic pontine glioma mostly does not. In an orthotopic rat model, the distribution of two tracers in the cerebrum, cerebellum and brainstem was unchanged in tumour-bearing animals, which is evidence of an intact barrier, and targeted proteomics found no change in the four main efflux transporters. Those transporters still do their job: inhibiting two of them raised the brain delivery of the irinotecan metabolite SN-38 by 8.3-fold in the cerebrum, 4.2-fold in the cerebellum and 2.6-fold in the brainstem, and a dual inhibitor raised it further, which means a further unidentified transporter is also pumping it out. An earlier screen made the same point from the other side: patient-derived cells, including three cultures from this tumour, were sensitive to several cytotoxic drugs in vitro, with the efflux transporters found in the tumour vasculature, so the clinical failure of those drugs is a delivery problem rather than proof that the cells are resistant. This is the reasoning behind convection-enhanced delivery, intra-arterial delivery and focused-ultrasound opening of the barrier, the last of which has now been done repeatedly in children in a three-patient trial without sedation.",
    cancers: [CX.dmg, CX.phgg],
    targets: ["abcb1", "abcg2", "abcc1"],
    pathways: ["drug-efflux-pumps"],
    technologies: ["hifu-histotripsy", "transcranial-focused-ultrasound-systems"],
    bottlenecks: ["b-brain-delivery"],
    related: ["blood-brain-barrier"],
    links: [SRC.chaves2020, SRC.veringa2013, SRC.wu2025fus],
    tags: ["cns", "paediatric", "delivery"],
  }),
  term({
    id: "dipg-bio-immune-cold", name: "Why immunotherapy is hard in the brainstem", category: "Immunology",
    aka: ["Non-inflammatory microenvironment of diffuse intrinsic pontine glioma", "Immune microenvironment of diffuse midline glioma"],
    tldr: "The tumour is full of macrophages and almost empty of T cells, and the tumour cells themselves release very few of the signals that would call immune cells in. Swelling from an immune attack is also more dangerous here than anywhere else in the brain.",
    summary: "Lin and colleagues compared primary tissue from this tumour with adult glioblastoma. The immune compartment was made up predominantly of CD11b-positive macrophages with very few CD3-positive T cells, while T cells were more abundant in the adult tumours. Macrophages from both expressed matrix-remodelling and angiogenesis programmes, but those from the childhood tumour expressed substantially fewer inflammatory factors; patient-derived tumour cultures secreted markedly fewer cytokines and chemokines than adult glioblastoma cultures, and bulk and single-cell data agreed. The authors read the quiet microenvironment as a consequence of how little the tumour cells themselves signal. Two further facts shape what immunotherapy can do here. Childhood cancers in general carry far fewer mutations than adult cancers, which limits the neoantigens an immune response can find, although no mutation burden specific to this tumour was found in the papers read here. And the anatomy punishes success: in the mouse work behind GD2 CAR-T, inflammation around the tumour caused hydrocephalus that was lethal in a fraction of animals, and in the first-in-human trial every patient developed tumour inflammation-associated neurotoxicity, managed with intensive monitoring. The engineered-cell and vaccine results that do exist are therefore reported alongside the care needed to survive them.",
    cancers: [CX.dmg, CX.phgg],
    targets: ["gd2", "b7h3", "csf1r", "il13ra2"],
    pathways: ["tumor-microenvironment", "immune-desert-exclusion", "myeloid-suppression-axis"],
    technologies: ["glioma-car-t", "car-t"],
    bottlenecks: ["b-tme-immunosuppression"],
    links: [SRC.lin2018, SRC.mount2018, SRC.monje2025, SRC.grassl2023, SRC.grobner2018],
    tags: ["cns", "paediatric", "immunology"],
  }),
  term({
    id: "dipg-bio-autopsy-models", name: "Models made from donated tissue", category: "Methods and models",
    aka: ["Autopsy-derived diffuse intrinsic pontine glioma models", "SU-DIPG and HSJD-DIPG cultures"],
    tldr: "Almost everything known about this tumour in the laboratory rests on tissue families chose to donate, at biopsy or after death. The cultures and mouse models made from it are why there is anything to test.",
    summary: "For most of the history of this disease there was no tissue: the tumour was diagnosed on a scan, not biopsied, so there was nothing to grow. The first models were made from early post-mortem tissue, and the cultures that followed carry the names of the hospitals that established them. The chemical screen that identified panobinostat was run in patient-derived cultures and confirmed in orthotopic xenografts; the GD2 CAR-T work was done in five patient-derived xenograft models; the rat model used for barrier and imaging studies uses a culture that carries both the common histone mutation and an ACVR1 mutation, so the two defining lesions of the pontine H3.1 subgroup are present together. The limits are real and are stated in the papers themselves: serum-grown glioma lines lose the tumour's transcriptional programme, mouse models immunologically overstate immunotherapy, and models from post-mortem tissue are models of treated, end-stage disease. Tissue donation is a decision families are asked to make at the worst moment, and it is the reason the models exist.",
    cancers: [CX.dmg, CX.phgg],
    technologies: ["pdx-models", "organoids", "crispr-screens"],
    bottlenecks: ["b-preclinical-models"],
    links: [SRC.monje2011, SRC.grasso2015, SRC.mount2018, SRC.chaves2020, SRC.cellosaurusSuDipg6, SRC.cellosaurusHsjd7],
    related: ["childrens-brain-tumor-network", "dipg-dmg-registry-data"],
    tags: ["paediatric", "cns", "models"],
  }),
];

// ======================= NEW BIOMARKER READOUTS =======================
const readouts: BiomarkerInput[] = [
  {
    kind: "biomarker", asOf, id: "h3k27me3-loss", name: "Loss of H3K27 trimethylation",
    aka: ["H3K27me3 loss", "H3K27me3 immunohistochemistry", "Loss of H3K27me3 staining"],
    target: "h3-3a", measurement: "ihc-score",
    tldr: "A stain that shows the silencing mark has gone from the tumour cells while it is still present in the normal cells beside them. It is how the diagnosis is confirmed in tumours with no histone mutation to find.",
    summary: "The antibody stains trimethylated lysine 27 of histone H3. In a tumour driven by the K27M histone, or by EZHIP overexpression, the mark is lost or much reduced in the tumour nuclei while it is retained in endothelial cells and in infiltrating lymphocytes in the same section, which gives the pathologist an internal control. Venneti and colleagues stained 76 paediatric glial and glioneuronal tumours in 2013: the mark was lowered or absent in tumour cells but preserved in those normal cells in 6 of 20 glioblastomas, every one of which proved to carry the K27M mutation on sequencing, while all other tumour types stained strongly. The stain is used alongside the mutation-specific antibody rather than instead of it, because the two answer different questions: one shows the mutation, the other shows the epigenetic state, and the state can be reached without the mutation. In the thalamic series described in 2021 every tumour tested had lost the mark, with EZHIP overexpression in the histone-wild-type cases.",
    scoringRule: {
      text: "Loss or marked reduction of nuclear H3K27me3 staining in tumour cells, read against retained staining in endothelial cells and infiltrating lymphocytes in the same section.",
      quote: "H3K27me3 was lowered/absent in tumor cells but preserved in endothelial cells and infiltrating lymphocytes in six out of 20 GBMs.",
      source: doi("10.1111/bpa.12042"),
      sourceLabel: "Venneti et al., Brain Pathology 2013",
    },
    definedBy: { label: "Venneti et al., Brain Pathology 2013: decreased H3K27me3 in H3F3A K27M mutant glioblastoma", url: doi("10.1111/bpa.12042") },
    cancers: [CX.dmg, CX.phgg],
    drugs: ["dordaviprone"],
    targets: ["ezhip", "ezh2"],
    technologies: ["histopathology-ihc"],
    terms: ["h3k27m", "dipg-bio-ezhip-phenocopy"],
    pathways: ["h3-k27m-prc2"],
    related: ["h3-k27m"],
    forPatient: "This is part of the pathology report on the biopsy. Loss of the mark supports the diagnosis of a diffuse midline glioma, and it can be present when no histone mutation is found, so it does not mean a different tumour. It does not by itself say which treatments are available: that follows from the H3 K27M result and from what trials are open.",
    links: [SRC.venneti2013, SRC.sievers2021, SRC.jain2020],
    tags: ["biomarker", "paediatric", "cns"],
  },
  {
    kind: "biomarker", asOf, id: "h3-k27m-csf-ctdna", name: "H3 K27M in spinal fluid and blood",
    aka: ["H3K27M ctDNA", "H3 K27M cerebrospinal fluid liquid biopsy", "H3K27M droplet digital PCR"],
    target: "h3-3a", measurement: "ctdna-detection",
    tldr: "The mutation can be found in cell-free tumour DNA in spinal fluid, and less reliably in blood, which makes it possible to follow a tumour nobody can biopsy again.",
    summary: "Panditharatna and colleagues built a droplet digital PCR assay for the common driver mutations of this tumour and ran it across 48 subjects and 110 specimens. The H3 K27M mutation was found in cerebrospinal fluid and plasma in 88 per cent of patients with a diffuse midline glioma, with the spinal fluid the most enriched source of circulating tumour DNA; the assay could be multiplexed to detect further driver mutations in the same specimen. Following the plasma level over time, a significant fall agreed with the radiological assessment of response to radiotherapy in 10 of 12 patients. This is a research assay rather than an approved test: no regulator has set a threshold for it, there is no companion diagnostic, and the clinical decisions it might support, declaring a response, declaring progression, or confirming the diagnosis without tissue, have not been tested in a randomised trial. Its appeal is exactly the problem it addresses: re-biopsy at progression is rare, so without it the tumour is followed on imaging alone, in a region where swelling and response look alike.",
    scoringRule: {
      text: "Detection and quantification of the H3 K27M variant in cell-free DNA by droplet digital PCR, in cerebrospinal fluid or plasma, with the change over time read against imaging.",
      quote: "H3K27M was identified in cerebrospinal fluid (CSF) and plasma in 88% of patients with DMG, with CSF being the most enriched for ctDNA.",
      source: doi("10.1158/1078-0432.ccr-18-1345"),
      sourceLabel: "Panditharatna et al., Clinical Cancer Research 2018",
    },
    definedBy: { label: "Panditharatna et al., Clinical Cancer Research 2018: tumour surveillance of paediatric diffuse midline glioma using patient-derived liquid biopsy", url: doi("10.1158/1078-0432.ccr-18-1345") },
    cancers: [CX.dmg, CX.phgg],
    targets: ["h3-3a", "h3c2"],
    technologies: ["liquid-biopsy", "cfdna-methylation-testing"],
    terms: ["h3k27m", "ctdna"],
    related: ["h3-k27m", "idea-bio2-csf-ctdna-monitoring"],
    forPatient: "If your child's team offers a spinal fluid or blood test for the H3 K27M mutation, it is a research test. It can show the mutation in most children who have it and can be repeated without another operation, but no treatment decision has yet been shown to be improved by it, so it is used alongside scans rather than instead of them.",
    links: [SRC.panditharatna2018],
    tags: ["biomarker", "paediatric", "cns", "liquid-biopsy"],
  },
];

// ======================= OPEN DATA =======================
const collections: CollectionInput[] = [
  {
    kind: "collection", asOf, id: "childrens-brain-tumor-network", name: "Children's Brain Tumor Network (CBTN)",
    aka: ["CBTN", "Children's Brain Tumor Tissue Consortium"],
    url: "https://cbtn.org/",
    holds: "Tissue, matched clinical data and whole-genome, transcriptome and proteomic data from children with brain tumours, contributed by member institutions and released for analysis through PedcBioPortal and the CAVATICA cloud platform.",
    maintainer: "Children's Brain Tumor Network",
    tldr: "A network of hospitals that pools tissue and genomic data from children with brain tumours and makes it available to any researcher who applies, rather than keeping it for the hospital that collected it.",
    summary: "CBTN describes itself as accelerating discovery through open science, with a network of more than three dozen member institutions, and it partners with Gift From a Child to support families who choose to donate brain tumour tissue after a child's death. For diffuse midline glioma this matters more than for most cancers: the tumour is small, hard to biopsy and rarely re-biopsied, so the available tissue is scattered across many hospitals and only becomes a usable series when it is pooled. The data are analysed through PedcBioPortal and the CAVATICA platform rather than downloaded in bulk, and access is controlled rather than open to anyone: what is open is the right to apply, not the right to take.",
    cancers: [CX.dmg, CX.phgg, "brain-tumours", "childhood-cancers"],
    technologies: ["cgp", "methylation-profiling", "single-cell-spatial", "proteomics"],
    related: ["pedcbioportal", "cavatica", "ccdi", "nci-target", "dipg-bio-autopsy-models"],
    links: [SRC.cbtn],
    tags: ["open-data", "paediatric", "cns"],
  },
  {
    kind: "collection", asOf, id: "pedcbioportal", name: "PedcBioPortal for Childhood Cancer",
    aka: ["PedcBioPortal", "Pediatric cBioPortal"],
    url: "https://pedcbioportal.kidsfirstdrc.org/",
    holds: "Childhood cancer genomic studies, including paediatric brain tumour cohorts, in the cBioPortal interface: mutations, copy number, expression and clinical annotation, queryable by gene and by study.",
    maintainer: "Children's Hospital of Philadelphia with the Kids First Data Resource Center",
    tldr: "The childhood version of the cBioPortal: a browser where a researcher, or a clinician with a question, can look up what is altered in published paediatric brain tumour cohorts gene by gene.",
    summary: "PedcBioPortal applies the cBioPortal interface to paediatric cancer cohorts, so the H3 K27M and co-alteration frequencies reported in the primary papers can be looked at in the underlying data rather than taken from an abstract. It is hosted with the Kids First Data Resource Center and is the analysis front end for several Children's Brain Tumor Network studies. The landing page asked for a sign-in when it was read for this record, so the study list and counts could not be checked from outside an account, and no figure is given here for them.",
    cancers: [CX.dmg, CX.phgg, "brain-tumours", "childhood-cancers"],
    technologies: ["cgp", "methylation-profiling"],
    related: ["childrens-brain-tumor-network", "cbioportal", "cavatica"],
    links: [SRC.pedcbioportal],
    notes: ["Read on 30 November 2026: the portal returned a sign-in page, so nothing is stated here about how many studies or samples it holds."],
    tags: ["open-data", "paediatric", "cns"],
  },
  {
    kind: "collection", asOf, id: "cavatica", name: "CAVATICA",
    aka: ["Cavatica cloud platform"],
    url: "https://www.cavatica.org/",
    holds: "Paediatric tumour genomic data and the pipelines to analyse it, in cloud workspaces that integrate with the Kids First Portal and the INCLUDE Data Hub.",
    maintainer: "Children's Hospital of Philadelphia with Seven Bridges",
    tldr: "A cloud workspace where paediatric tumour genomic data can be analysed where it sits, instead of being downloaded, which is how controlled data can be shared without being copied.",
    summary: "CAVATICA describes itself as a storage, sharing and analysis platform for large volumes of paediatric tumour genomic data, built on the Seven Bridges platform, and says it generates private workspaces holding genomic data from selected cohorts, integrating with the Kids First Portal and the INCLUDE Data Hub. For a tumour as rare as diffuse midline glioma the model matters: a reanalysis needs many small cohorts at once, and bringing the analysis to the data is what makes that practical under the access agreements the tissue was donated under.",
    cancers: [CX.dmg, CX.phgg, "childhood-cancers"],
    technologies: ["cgp"],
    related: ["childrens-brain-tumor-network", "pedcbioportal", "ccdi"],
    links: [SRC.cavatica],
    tags: ["open-data", "paediatric", "infrastructure"],
  },
  {
    kind: "collection", asOf, id: "dipg-dmg-registry-data", name: "International DIPG/DMG Registry: data and tissue access",
    aka: ["DIPG Registry data request", "International DIPG/DMG Registry research proposals"],
    url: "https://dipgregistry.org/research/data-request-and-research-proposals/",
    holds: "Centralised clinical data, imaging and tumour samples from children with diffuse intrinsic pontine glioma and diffuse midline glioma, pooled across institutions and released to investigators through a data request and research proposal route.",
    maintainer: "International DIPG/DMG Registry",
    tldr: "The pooled clinical and tissue record of children with this tumour, built because no single hospital sees enough of them, and open to researchers who submit a proposal.",
    summary: "The registry describes itself as a collaborative effort to centralise and standardise the collection of clinical data and tumour samples from patients with diffuse intrinsic pontine glioma and diffuse midline glioma. Its own site reported more than 1,100 patients from more than 115 institutions across 15 countries when it was read for this record. For researchers the route in is a data request and research proposal rather than an open download. For families the registry is also the place that explains tumour donation, and the two are connected: the sample that makes a laboratory finding possible and the clinical record that makes it interpretable come from the same child.",
    cancers: [CX.dmg, CX.phgg],
    institutions: ["chadtough-defeat-dipg-foundation"],
    related: ["childrens-brain-tumor-network", "dipg-bio-autopsy-models"],
    links: [SRC.dipgRegistry, SRC.dipgRegistryData],
    tags: ["open-data", "registry", "paediatric", "cns"],
  },
];

// ======================= IDEAS =======================
const idea = (x: Omit<IdeaInput, "kind" | "asOf">): IdeaInput => ({ kind: "idea", asOf, ...x });

const ideas: IdeaInput[] = [
  idea({
    id: "idea-dmg-restore-h3k27me3", name: "Put the silencing mark back rather than attack the cell that lost it",
    tldr: "Every treatment that has worked at all in this tumour kills cells. The lesion itself is a reversible chemical state, so the other approach is to restore the mark the mutant histone prevents, and let the cell finish growing up.",
    summary: "The defining lesion of diffuse midline glioma is not a broken gene but a blocked enzyme, and the mark it writes can in principle be put back. The pieces exist: the demethylase inhibitor GSK-J4 raises the mark and was synergistic with panobinostat in patient-derived cultures, residual trimethylation survives at CpG islands so the machinery is not destroyed, and the inhibition is competitive rather than permanent. Nothing on this route has reached a randomised trial, and a drug that changes chromatin in a developing brain carries risks that a cytotoxic drug does not.",
    hypothesis: "Restoring H3K27 trimethylation in tumour cells, rather than killing them, releases the arrested precursor programme and slows growth, and does so with less harm than cytotoxic treatment because the cells differentiate instead of dying.",
    rationale: "K27M and EZHIP inhibit the allosterically stimulated complex and block the spreading of the mark rather than abolishing the enzyme (Jain 2020), so the writer is available. Inhibiting the KDM6 demethylases raises the mark, and GSK-J4 with panobinostat was synergistic in patient-derived cultures (Grasso 2015). The super-enhancer map in the same cells points at an oligodendroglial differentiation programme that is held open rather than deleted (Nagaraja 2017).",
    test: "In at least three patient-derived models including one H3.1 and one EZHIP tumour, show that a tolerable schedule restores H3K27 trimethylation measurably in vivo, that the precursor programme closes on single-cell sequencing, and that survival lengthens; then a phase 1 with the mark in tumour tissue or spinal fluid as the pharmacodynamic endpoint, not response rate.",
    maturity: "preclinical-evidence", actor: "research", cost: "medium", horizonYears: 6,
    cancers: [CX.dmg, CX.phgg],
    targets: ["ezh2", "ezhip", "h3-3a", "hdac"],
    pathways: ["h3-k27m-prc2", "epigenetic-reprogramming"],
    drugs: ["panobinostat"],
    technologies: ["epigenetic-drugs"],
    bottlenecks: ["b-brain-delivery", "b-undruggable-targets"],
    terms: ["dipg-bio-oncohistone"],
    links: [SRC.jain2020, SRC.grasso2015, SRC.nagaraja2017],
    tags: ["paediatric", "cns"],
  }),
  idea({
    id: "idea-dmg-synaptic-blockade", name: "Treat the circuit the tumour has joined, alongside the radiotherapy",
    tldr: "Glioma cells receive real synapses from neurons, and in mice blocking that signal slowed tumours and lengthened survival. Drugs that block the same receptor are already licensed for epilepsy, which makes this testable in a way most ideas are not.",
    summary: "The cancer-neuroscience work of the past decade showed that high-grade glioma is electrically and synaptically integrated into brain circuits, and that interrupting the connection slows growth in animals. The licensed AMPA receptor antagonist perampanel reduced growth in one of the 2019 experiments, and gabapentinoids act on a related activity-dependent route, so a trial does not need a new molecule. The gap is specific: these experiments were done in cortical and hemispheric models, not in the pons, and the pons is the place where even a wanted effect on excitability has consequences for breathing and swallowing.",
    hypothesis: "Blocking activity-driven neuron-glioma signalling, with an AMPA receptor antagonist or an equivalent, added to radiotherapy, slows progression of diffuse midline glioma without adding neurological harm.",
    rationale: "Neuron-glioma synapses are AMPA-receptor dependent and the tumour forms an electrically coupled network (Venkatesh 2019); synaptic input drives invasion and growth, and perampanel reduced growth (Venkataramani 2019); activity-regulated neuroligin-3 is mitogenic through PI3K and mTOR, and its expression is inversely associated with survival in human high-grade glioma (Venkatesh 2015). The drugs are licensed, so the question is effect and tolerability in this site, not availability.",
    test: "First, reproduce the synaptic findings in at least two pontine patient-derived models and show that blockade lengthens survival. Then a phase 1 adding the antagonist to standard radiotherapy in newly diagnosed disease, powered for tolerability and with neurological function, not response rate, as the primary measure, in a disease where swelling and progression are hard to tell apart.",
    maturity: "preclinical-evidence", actor: "research", cost: "medium", horizonYears: 5,
    cancers: [CX.dmg, CX.phgg, "glioblastoma"],
    targets: ["nlgn3", "kcnd2"],
    pathways: ["cancer-neuroscience"],
    terms: ["dipg-bio-neuron-glioma-synapse"],
    bottlenecks: ["b-brain-delivery"],
    links: [SRC.venkatesh2019, SRC.venkataramani2019, SRC.venkatesh2015],
    tags: ["paediatric", "cns", "cancer-neuroscience"],
  }),
  idea({
    id: "idea-dmg-dual-antigen-car", name: "Aim engineered cells at two antigens before the tumour loses one",
    tldr: "In the mouse work behind GD2 CAR-T, what survived treatment were the cells with the least antigen on them. Hitting two antigens at once, rather than waiting for the first to fail, is the obvious answer and is now being built.",
    summary: "Two antigens have produced responses in children with this tumour: GD2, with four major volumetric reductions and one complete response beyond 30 months in the first 11 patients treated, and B7-H3, with one sustained improvement through 12 months in the first three evaluable patients. Both single-antigen products leave the same escape route. In the preclinical GD2 work, systemic CAR-T cleared engrafted tumours in five patient-derived models except for a small number of residual antigen-low cells. Groups are now building receptors against several antigens at once, including GD2, B7-H3 and IL13RA2, and reporting preclinical results in conference abstracts.",
    hypothesis: "Engineered T cells directed at two or more antigens, given before progression rather than after, prevent the antigen-low escape seen with single-antigen products and lengthen the responses already observed.",
    rationale: "Residual GD2-low cells survived treatment in five patient-derived xenograft models (Mount 2018). The clinical responses so far are real but mostly short (Monje 2025, Vitanza 2023). Multi-antigen constructs against GD2, B7-H3 and IL13RA2 are in preclinical development and reported in conference abstracts, and the intraventricular route is already in use.",
    test: "A phase 1 of a two-antigen product given by the intraventricular route, with antigen density measured on tissue before treatment and on any accessible tumour afterwards, and with the antigen profile of progressing disease reported whether or not responses occur; a negative result is informative only if antigen loss is measured.",
    maturity: "early-clinical", actor: "industry", cost: "large", horizonYears: 6,
    cancers: [CX.dmg, CX.phgg],
    targets: ["gd2", "b7h3", "il13ra2"],
    technologies: ["glioma-car-t", "car-t"],
    terms: ["dipg-bio-immune-cold"],
    bottlenecks: ["b-manufacturing-cell-therapy", "b-tme-immunosuppression"],
    links: [SRC.mount2018, SRC.monje2025, SRC.vitanza2023],
    tags: ["paediatric", "cns", "car-t"],
  }),
  idea({
    id: "idea-dmg-model-panel-before-child", name: "Run every candidate through a shared model panel before a child is enrolled",
    tldr: "A 2020 review counted over 200 clinical trials in this tumour, with no drug shown to prolong survival. The models that would have predicted some of those failures now exist, and using them as a gate before a trial opens is a decision, not a discovery.",
    summary: "Patient-derived cultures and orthotopic xenografts of this tumour exist, cover the histone variants and the main co-alterations, and have already selected agents that went on to clinical testing. They also expose the commonest reason a drug fails here: a compound that kills cells in a dish may never cross an intact barrier at the dose that worked. A shared, standing panel with published results for every agent tested, positive or negative, would let the rare children available for trials be offered the candidates that passed it. The cost is coordination rather than invention.",
    hypothesis: "Requiring that a candidate show activity in a shared, pre-registered panel of patient-derived diffuse midline glioma models, with measured brain exposure, before it is given to children raises the share of trials that produce an informative result.",
    rationale: "A chemical screen in patient-derived cultures identified panobinostat and its synergy with a demethylase inhibitor (Grasso 2015); barrier work in an orthotopic model shows the barrier stays intact and the efflux transporters remain active, which is the usual gap between a dish and a child (Chaves 2020); and in vitro sensitivity to several cytotoxic drugs coexists with their clinical failure (Veringa 2013). Models and registries already pool tissue and data, so the panel can be built on existing networks.",
    test: "Define the panel and the pass criteria in public, including measured brain and tumour exposure. Register every agent run through it and publish the negative results. Then compare the informativeness of trials opened after a pass with the historical record of agents tested without one.",
    maturity: "speculative", actor: "research", cost: "medium", horizonYears: 4,
    cancers: [CX.dmg, CX.phgg],
    technologies: ["pdx-models", "crispr-screens", "organoids"],
    terms: ["dipg-bio-autopsy-models", "dipg-bio-pontine-barrier"],
    bottlenecks: ["b-preclinical-models", "b-negative-results", "b-brain-delivery"],
    related: ["childrens-brain-tumor-network", "dipg-dmg-registry-data"],
    links: [SRC.grasso2015, SRC.chaves2020, SRC.veringa2013, { label: "Kluiver et al., invaders exposed: invasion in diffuse intrinsic pontine glioma, the source of the trial count (Frontiers in Oncology 2020)", url: doi("10.3389/fonc.2020.00092") }],
    tags: ["paediatric", "cns", "models"],
  }),
];

// ======================= BOTTLENECK =======================
const bottleneck: BottleneckInput = {
  kind: "bottleneck", asOf, id: "b-dipg-brainstem-readout",
  name: "Reading a treatment effect in the brainstem",
  stage: "trials", severity: "major",
  tldr: "In the pons, a tumour that is being killed and a tumour that is growing can look the same on a scan and feel the same to the child, because both swell in a place with no room. That makes it hard to tell a working treatment from a failing one, which is one reason so many trials have been uninformative.",
  summary: "Every measurement this disease needs is hard to make. The tumour infiltrates rather than forms a ball, so its edges are indistinct on imaging and volume change is a blunt endpoint; the pons has no space, so swelling from an immune response produces exactly the symptoms progression produces; and steroids, which are given for those symptoms, change both the scan and the examination. In the first-in-human GD2 CAR-T trial every patient developed tumour inflammation-associated neurotoxicity, and the trial reported a protocol-directed clinical improvement score alongside volumetric change because neither alone would have shown what happened. Re-biopsy at progression is rare, so the molecular state at the end is usually unknown. A spinal fluid test for the driver mutation exists and tracked radiological response in 10 of 12 patients in its first series, but it is a research assay with no agreed threshold. The consequence is not only scientific: a family is asked to decide whether to continue a treatment on evidence that cannot yet distinguish the two things they most need to tell apart.",
  metrics: [
    { label: "Patients developing tumour inflammation-associated neurotoxicity in the first GD2 CAR-T trial", value: "all 11 treated", source: "Monje et al., Nature 2025", url: doi("10.1038/s41586-024-08171-9") },
    { label: "Agreement between a fall in plasma circulating tumour DNA and the imaging assessment of response to radiotherapy", value: "10 of 12 patients", source: "Panditharatna et al., Clinical Cancer Research 2018", url: doi("10.1158/1078-0432.ccr-18-1345") },
    { label: "Patients in whom the driver mutation was detectable in spinal fluid or plasma", value: "88%", source: "Panditharatna et al., Clinical Cancer Research 2018", url: doi("10.1158/1078-0432.ccr-18-1345") },
  ],
  causes: [
    "The tumour infiltrates rather than displaces, so its boundary on imaging is a judgement and volume change is insensitive.",
    "The pons cannot accommodate swelling, so an immune response and progression produce the same clinical picture.",
    "Steroids given for symptoms alter both the examination and the appearance on imaging.",
    "Re-biopsy at progression is rare, so what changed in the tumour is usually unmeasured.",
    "The liquid-biopsy assay that would supply an objective measure is a research test with no agreed threshold and no regulatory status.",
  ],
  currentEfforts: [
    "Protocol-directed clinical improvement scores reported alongside volumetric response in the cell-therapy trials.",
    "Droplet digital PCR for the driver mutation in spinal fluid and plasma, tracked against imaging.",
    "Centralised imaging review through the international registry, which pools scans as well as clinical data.",
    "Advanced imaging sequences and tracer imaging in patient-derived animal models, where tumour extent can be checked against pathology.",
  ],
  successLooksLike: "A measure, agreed across the consortia, that separates inflammation from progression in the pons within weeks rather than months, so that a trial can stop a treatment that is not working and a family is not asked to choose on an ambiguous scan.",
  cancers: [CX.dmg, CX.phgg],
  technologies: ["liquid-biopsy", "histopathology-ihc"],
  terms: ["dipg-bio-immune-cold", "dipg-bio-pontine-barrier"],
  related: ["h3-k27m-csf-ctdna", "b-brain-delivery", "b-biomarker-validation"],
  links: [SRC.monje2025, SRC.panditharatna2018, SRC.vitanza2023],
  tags: ["paediatric", "cns"],
};

// ======================= SUPPLEMENTS =======================
/** Records other files own, given their diffuse midline glioma facts. Arrays append; scalars are left to the owner. */
const supplements: SpikeSupplement[] = [
  // ---- The histone genes themselves ----
  sup<TargetInput>({
    id: "h3-3a",
    prevalence: [{ cancerId: CX.dmg, pct: "71", measure: "H3.3 K27M by immunochemistry and sequencing in 42 biopsied diffuse intrinsic pontine gliomas", source: doi("10.1007/s00401-012-0998-0"), note: "In a separate series, 78 per cent of diffuse intrinsic pontine gliomas carried a K27M substitution in either H3.3 or H3.1 (Wu 2012)." }],
    whereFound: [
      "Diffuse intrinsic pontine glioma: K27M in H3.3 in 71 per cent of 42 biopsied tumours, with no IDH1 or IDH2 mutation found (Khuong-Quang 2012)",
      "H3.3 K27M tumours carry a proneural and oligodendroglial programme with PDGFRA activation and a pro-metastatic signature (Castel 2015)",
    ],
    pathways: ["h3-k27m-prc2"],
    terms: ["dipg-bio-oncohistone", "dipg-bio-h3-variant-programmes", "dipg-bio-cell-of-origin"],
    related: ["h3k27me3-loss", "h3-k27m-csf-ctdna", "ezhip"],
    links: [SRC.wu2012, SRC.khuongQuang2012, SRC.lewis2013, SRC.castel2015],
    notes: ["The mechanism is inhibition of PRC2 through an interaction with EZH2, shown by Lewis and colleagues in 2013: tumours carrying K27M have significantly less trimethylated H3K27, and the transgene alone lowers the mark in cells and in mice."],
  }),
  sup<TargetInput>({
    id: "h3c2",
    cancers: [CX.dmg],
    whereFound: [
      "Diffuse intrinsic pontine glioma: the H3.1 K27M subgroup, which occurs in younger children, carries activating ACVR1 mutations and shows a mesenchymal and astrocytic, pro-angiogenic profile (Castel 2015, Fontebasso 2014)",
      "BCOR mutations co-segregate with H3.1 K27M in the meta-analysis of more than 1,000 paediatric high-grade gliomas (Mackay 2017)",
    ],
    pathways: ["h3-k27m-prc2"],
    terms: ["dipg-bio-h3-variant-programmes", "dipg-bio-oncohistone"],
    related: ["h3-k27m", "h3-k27m-csf-ctdna", "acvr1"],
    links: [SRC.castel2015, SRC.fontebasso2014, SRC.mackay2017],
    notes: ["No share of biopsied cases is given for H3.1 K27M: the abstracts read for this record report the combined H3.3 and H3.1 figure, or report the subgroups without a denominator."],
  }),
  sup<TargetInput>({
    id: "h3c14",
    cancers: [CX.dmg],
    whereFound: ["Diffuse intrinsic pontine glioma: a K27M mutation in this gene was reported in the series of 91 biopsied patients, alongside a lysine-to-isoleucine substitution in H3.3 that also abolishes trimethylation (Castel 2015)"],
    pathways: ["h3-k27m-prc2"],
    terms: ["dipg-bio-h3-variant-programmes"],
    links: [SRC.castel2015],
  }),
  sup<TargetInput>({
    id: "h3-3b",
    cancers: [CX.dmg],
    whereFound: ["Diffuse midline glioma: the same K27M substitution occurs in this gene as in H3-3A, less often"],
    pathways: ["h3-k27m-prc2"],
    terms: ["dipg-bio-oncohistone"],
    links: [SRC.wu2012],
  }),
  // ---- PRC2 ----
  sup<TargetInput>({
    id: "ezh2",
    cancers: [CX.dmg],
    whereFound: ["Diffuse midline glioma: not mutated, but inhibited by the K27M histone through a direct interaction, which collapses H3K27 trimethylation across the genome (Lewis 2013)"],
    pathways: ["h3-k27m-prc2"],
    terms: ["dipg-bio-oncohistone", "dipg-bio-ezhip-phenocopy"],
    related: ["ezhip", "h3k27me3-loss"],
    links: [SRC.lewis2013, SRC.jain2020],
  }),
  sup<TargetInput>({ id: "eed", cancers: [CX.dmg], pathways: ["h3-k27m-prc2"], whereFound: ["Diffuse midline glioma: a subunit of the complex the mutant histone inhibits"], links: [SRC.jain2020] }),
  sup<TargetInput>({ id: "suz12", cancers: [CX.dmg], pathways: ["h3-k27m-prc2"], whereFound: ["Diffuse midline glioma: a subunit of the complex the mutant histone inhibits"], links: [SRC.jain2020] }),
  // ---- The co-alterations ----
  sup<TargetInput>({
    id: "acvr1",
    cancers: [CX.dmg],
    prevalence: [{ cancerId: CX.dmg, pct: "20 to 21", measure: "activating ACVR1 mutations in diffuse intrinsic pontine glioma, 20 per cent in one genomic series and 21 per cent in another", source: doi("10.1038/ng.2936"), note: "The second figure is from Taylor and colleagues, Nature Genetics 2014 (10.1038/ng.2925)." }],
    whereFound: [
      "Diffuse intrinsic pontine glioma: activating mutations in 20 to 21 per cent, occurring in pontine tumours with H3.1 K27M and raising phosphorylated SMAD1, SMAD5 and SMAD8 with the downstream genes ID1 and ID2 (Buczkowicz 2014, Taylor 2014, Fontebasso 2014)",
      "The substitutions are identical to the germline mutations of fibrodysplasia ossificans progressiva, a congenital disorder of bone formation, and had not been reported in cancer before 2014 (Taylor 2014)",
    ],
    pathways: ["h3-k27m-prc2"],
    terms: ["dipg-bio-h3-variant-programmes"],
    related: ["h3c2", "h3-3a"],
    links: [SRC.buczkowicz2014, SRC.taylor2014, SRC.fontebasso2014],
  }),
  sup<TargetInput>({
    id: "tp53",
    prevalence: [{ cancerId: CX.dmg, pct: "77", measure: "TP53 mutation in 42 biopsied diffuse intrinsic pontine gliomas", source: doi("10.1007/s00401-012-0998-0") }],
    whereFound: ["Diffuse intrinsic pontine glioma: mutated in 77 per cent of 42 biopsied tumours, and mutually exclusive with PPM1D mutation in brainstem glioma (Khuong-Quang 2012, Zhang 2014)"],
    cancers: [CX.dmg],
    terms: ["dipg-bio-h3-variant-programmes"],
    related: ["ppm1d"],
    links: [SRC.khuongQuang2012, SRC.zhang2014],
  }),
  sup<TargetInput>({
    id: "ppm1d",
    prevalence: [{ cancerId: CX.dmg, pct: "37.5", measure: "truncating exon 6 PPM1D mutations in brainstem gliomas carrying H3F3A K27M", source: doi("10.1038/ng.2995") }],
    whereFound: ["Brainstem glioma: tumour-specific truncating mutations in 37.5 per cent of those carrying the K27M histone mutation, mutually exclusive with TP53 mutation, attenuating p53 activation and enhancing suppression of the damage-response checkpoint protein CHK2 (Zhang 2014)"],
    cancers: [CX.dmg],
    related: ["tp53", "chek1"],
    links: [SRC.zhang2014],
  }),
  sup<TargetInput>({
    id: "pdgfra",
    cancers: [CX.dmg],
    whereFound: [
      "Diffuse intrinsic pontine glioma: focal amplification of a gene in the receptor tyrosine kinase, Ras and PI3K pathway was found in 47 per cent of 43 tumours, most commonly involving PDGFRA or MET; amplification of cell-cycle regulators in 30 per cent, and both in 21 per cent (Paugh 2011)",
      "The precursor-like malignant cells that propagate the tumour are sustained in part by PDGFRA signalling (Filbin 2018)",
    ],
    pathways: ["h3-k27m-prc2"],
    terms: ["dipg-bio-cell-of-origin", "dipg-bio-h3-variant-programmes"],
    links: [SRC.paugh2011, SRC.filbin2018, SRC.castel2015],
  }),
  sup<TargetInput>({
    id: "met",
    cancers: [CX.dmg],
    whereFound: ["Diffuse intrinsic pontine glioma: one of the two commonest receptor tyrosine kinases in the focal amplifications found in 47 per cent of 43 tumours (Paugh 2011)"],
    links: [SRC.paugh2011],
  }),
  sup<TargetInput>({
    id: "atrx",
    prevalence: [{ cancerId: CX.dmg, pct: "9", measure: "ATRX mutation in 42 biopsied diffuse intrinsic pontine gliomas, more frequent in older children", source: doi("10.1007/s00401-012-0998-0") }],
    whereFound: ["Diffuse intrinsic pontine glioma: mutated in 9 per cent of 42 biopsied tumours, significantly more often in older children (Khuong-Quang 2012)"],
    cancers: [CX.dmg],
    links: [SRC.khuongQuang2012],
  }),
  sup<TargetInput>({
    id: "egfr",
    cancers: [CX.dmg],
    prevalence: [{ cancerId: CX.dmg, pct: "27", measure: "EGFR amplification in 16 of 58 tumours of a paediatric-type thalamic methylation class; missense mutations or small in-frame insertions in 20 of 30 with sequencing data", source: doi("10.1093/neuonc/noaa251"), note: "A defined methylation class enriched for thalamic tumours, not a share of all diffuse midline glioma." }],
    whereFound: ["Paediatric-type thalamic glioma: a methylation class in which all tumours tested had lost H3K27 trimethylation, with EGFR amplification in 27 per cent and EGFR missense or in-frame insertion in 67 per cent of those sequenced, and EZHIP overexpression in the histone-wild-type cases (Sievers 2021)"],
    terms: ["dipg-bio-ezhip-phenocopy"],
    related: ["ezhip"],
    links: [SRC.sievers2021],
  }),
  sup<TargetInput>({
    id: "fgfr1",
    cancers: [CX.dmg],
    whereFound: ["Paediatric midline high-grade astrocytoma: FGFR1 mutations or fusions occur in thalamic tumours with H3.3 K27M, where the pontine tumours instead carry ACVR1 mutations with H3.1 K27M (Fontebasso 2014)"],
    terms: ["dipg-bio-h3-variant-programmes"],
    links: [SRC.fontebasso2014],
  }),
  sup<TargetInput>({
    id: "top3a",
    cancers: [CX.dmg],
    whereFound: ["Paediatric high-grade glioma and diffuse intrinsic pontine glioma: TOP3A rearrangements co-segregate with H3.3 K27M in the meta-analysis of more than 1,000 cases (Mackay 2017)"],
    terms: ["dipg-bio-h3-variant-programmes"],
    links: [SRC.mackay2017],
  }),
  sup<TargetInput>({
    id: "bcor",
    cancers: [CX.dmg],
    whereFound: ["Paediatric high-grade glioma and diffuse intrinsic pontine glioma: BCOR mutations co-segregate with H3.1 K27M in the meta-analysis of more than 1,000 cases (Mackay 2017)"],
    terms: ["dipg-bio-h3-variant-programmes"],
    links: [SRC.mackay2017],
  }),
  sup<TargetInput>({
    id: "mycn",
    cancers: [CX.dmg],
    whereFound: ["Diffuse intrinsic pontine glioma: one of the three molecular subgroups described in 2014 was defined by MYCN, alongside the H3-K27M and silent subgroups (Buczkowicz 2014)"],
    links: [SRC.buczkowicz2014],
  }),
  sup<TargetInput>({
    id: "olig2",
    cancers: [CX.dmg],
    whereFound: ["Diffuse intrinsic pontine glioma: the super-enhancers mapped in patient-derived cultures highlight oligodendroglial lineage genes, pointing at the lineage the tumour comes from (Nagaraja 2017)"],
    terms: ["dipg-bio-cell-of-origin"],
    links: [SRC.nagaraja2017, SRC.filbin2018],
  }),
  sup<TargetInput>({
    id: "kcnd2",
    cancers: [CX.dmg],
    whereFound: ["Diffuse intrinsic pontine glioma: potassium channel function was one of the unexpected dependencies revealed by the super-enhancer and transcriptional screen in patient-derived cultures (Nagaraja 2017)"],
    terms: ["dipg-bio-neuron-glioma-synapse"],
    pathways: ["cancer-neuroscience"],
    links: [SRC.nagaraja2017],
  }),
  sup<TargetInput>({
    id: "epha2",
    cancers: [CX.dmg],
    whereFound: ["Diffuse intrinsic pontine glioma: EPH receptor signalling emerged from the same transcriptional screen as a mechanism of tumour viability and invasion (Nagaraja 2017)"],
    links: [SRC.nagaraja2017],
  }),
  sup<TargetInput>({
    id: "brd4",
    cancers: [CX.dmg],
    whereFound: ["Diffuse intrinsic pontine glioma: bromodomain inhibition disrupted the transcription the tumour depends on, synergised with histone deacetylase inhibition, and still worked in cells resistant to it (Nagaraja 2017)"],
    pathways: ["h3-k27m-prc2"],
    links: [SRC.nagaraja2017],
  }),
  sup<TargetInput>({
    id: "hdac",
    cancers: [CX.dmg],
    whereFound: ["Diffuse intrinsic pontine glioma: panobinostat was the strongest hit in a chemical screen of patient-derived cultures, worked in orthotopic xenografts, and was synergistic with the histone demethylase inhibitor GSK-J4 (Grasso 2015)"],
    pathways: ["h3-k27m-prc2"],
    drugs: ["panobinostat"],
    links: [SRC.grasso2015],
  }),
  // ---- The antigens ----
  sup<TargetInput>({
    id: "gd2",
    cancers: [CX.dmg, CX.phgg],
    whereFound: [
      "Diffuse midline glioma: patient-derived H3 K27M-mutant glioma cultures showed uniform, high expression, which is the basis of the CAR-T programme (Mount 2018)",
      "In five patient-derived xenograft models, systemic GD2-directed CAR-T cleared engrafted tumours except for a small number of residual antigen-low cells (Mount 2018)",
    ],
    terms: ["dipg-bio-immune-cold"],
    technologies: ["glioma-car-t"],
    related: ["il13ra2", "b7h3"],
    links: [SRC.mount2018, SRC.majzner2022, SRC.monje2025],
    notes: ["No positivity rate across unselected tumours is given: the 2018 paper reports uniform high expression in patient-derived cultures rather than a share of cases."],
  }),
  sup<TargetInput>({
    id: "b7h3",
    cancers: [CX.dmg, CX.phgg],
    whereFound: ["Diffuse intrinsic pontine glioma: the antigen of the first repeatedly dosed intraventricular CAR-T programme in this tumour, in which the first three evaluable patients received 40 infusions with no dose-limiting toxicity and one had sustained clinical and radiographic improvement through 12 months (Vitanza 2023)"],
    terms: ["dipg-bio-immune-cold"],
    technologies: ["glioma-car-t"],
    related: ["gd2", "il13ra2"],
    links: [SRC.vitanza2023],
  }),
  sup<TargetInput>({
    id: "drd2",
    cancers: [CX.dmg],
    whereFound: ["Diffuse midline glioma: the receptor identified and validated as the target of ONC201, now dordaviprone, which is a full antagonist of the D2 and D3 receptors at low micromolar potency and acts through a bitopic, negative allosteric mechanism (Madhukar 2019, Free 2021)"],
    related: ["clpp"],
    drugs: ["dordaviprone"],
    links: [SRC.madhukar2019, SRC.free2021],
  }),
  sup<TargetInput>({
    id: "abcb1",
    cancers: [CX.dmg],
    whereFound: ["Diffuse intrinsic pontine glioma: present in the tumour vasculature, and inhibiting it together with the second transporter raised brain delivery of the irinotecan metabolite SN-38 by 8.3-fold in the cerebrum and 2.6-fold in the brainstem of tumour-bearing rats (Veringa 2013, Chaves 2020)"],
    terms: ["dipg-bio-pontine-barrier"],
    links: [SRC.veringa2013, SRC.chaves2020],
  }),
  sup<TargetInput>({
    id: "abcg2",
    cancers: [CX.dmg],
    whereFound: ["Diffuse intrinsic pontine glioma: expressed by the tumour cells themselves in culture as well as in the barrier, and one of the two transporters whose inhibition raised brain delivery of SN-38 in an orthotopic rat model (Chaves 2020)"],
    terms: ["dipg-bio-pontine-barrier"],
    links: [SRC.chaves2020],
  }),
  sup<TargetInput>({
    id: "abcc1",
    cancers: [CX.dmg],
    whereFound: ["Diffuse intrinsic pontine glioma: found in the tumour vasculature and in the glioma cells themselves in primary cultures (Veringa 2013)"],
    terms: ["dipg-bio-pontine-barrier"],
    links: [SRC.veringa2013],
  }),
  // ---- Pathways, terms, readouts and bottlenecks other files own ----
  sup<PathwayInput>({
    id: "epigenetic-reprogramming",
    cancers: [CX.dmg],
    pathways: ["h3-k27m-prc2"],
    targets: ["ezhip", "h3-3a"],
    related: ["h3k27me3-loss", "dipg-bio-oncohistone"],
    notes: ["Diffuse midline glioma is the clearest case in the corpus of a cancer defined by an epigenetic state rather than by a growth-driving mutation: the mutant H3.3 histone, encoded by H3-3A, inhibits PRC2 directly, and EZHIP overexpression reaches the same state without a histone mutation (Lewis 2013, Jain 2020)."],
    links: [SRC.lewis2013, SRC.jain2020],
  }),
  sup<PathwayInput>({
    id: "cancer-neuroscience",
    cancers: [CX.dmg, CX.phgg],
    targets: ["nlgn3", "kcnd2"],
    terms: ["dipg-bio-neuron-glioma-synapse"],
    notes: ["In glioma the communication is synaptic as well as paracrine: AMPA-receptor-dependent neuron-glioma synapses, potassium currents, in which the channel KCND2 is one of the dependencies found in diffuse intrinsic pontine glioma, amplified by gap junctions into an electrically coupled network, and growth that follows neuronal activity (Venkatesh 2019, Venkataramani 2019). The experiments used patient-derived paediatric and adult high-grade glioma models; a pontine model is not reported in those papers."],
    links: [SRC.venkatesh2019, SRC.venkataramani2019],
  }),
  sup<PathwayInput>({
    id: "tumor-microenvironment",
    cancers: [CX.dmg],
    terms: ["dipg-bio-immune-cold"],
    notes: ["Diffuse intrinsic pontine glioma is the corpus's example of a microenvironment that is quiet rather than actively hostile: predominantly CD11b-positive macrophages with very few T cells, macrophages expressing substantially fewer inflammatory factors than in adult glioblastoma, and tumour cultures secreting markedly fewer cytokines and chemokines (Lin 2018)."],
    links: [SRC.lin2018],
  }),
  sup<TermInput>({
    id: "h3k27m",
    cancers: [CX.dmg, CX.phgg],
    targets: ["ezhip", "h3c2", "h3-3a"],
    pathways: ["h3-k27m-prc2"],
    related: ["h3k27me3-loss", "h3-k27m-csf-ctdna", "dipg-bio-oncohistone"],
    links: [SRC.lewis2013, SRC.castel2015],
  }),
  sup<TermInput>({
    id: "blood-brain-barrier",
    cancers: [CX.dmg],
    related: ["dipg-bio-pontine-barrier"],
    notes: ["In diffuse intrinsic pontine glioma the barrier is largely intact: tracer distribution was unchanged in tumour-bearing rats and the efflux transporters remained active, which is why a drug that kills these cells in culture may never reach them in a child (Chaves 2020)."],
    links: [SRC.chaves2020],
  }),
  sup<BiomarkerInput>({
    id: "h3-k27m",
    related: ["h3k27me3-loss", "h3-k27m-csf-ctdna", "ezhip"],
    terms: ["dipg-bio-oncohistone", "dipg-bio-h3-variant-programmes", "dipg-bio-ezhip-phenocopy"],
    pathways: ["h3-k27m-prc2"],
    links: [SRC.lewis2013, SRC.castel2015, SRC.panditharatna2018],
    notes: ["A tumour can show the same loss of H3K27 trimethylation with no histone mutation, through EZHIP overexpression, which is why the WHO group is named H3 K27-altered rather than H3 K27M-mutant (Jain 2020, Sievers 2021)."],
  }),
  sup<BottleneckInput>({
    id: "b-brain-delivery",
    cancers: [CX.dmg],
    terms: ["dipg-bio-pontine-barrier"],
    related: ["b-dipg-brainstem-readout"],
    causes: ["In diffuse intrinsic pontine glioma the barrier is not broken by the tumour, so unlike a contrast-enhancing metastasis it offers no leak to exploit; the efflux transporters stay active and the cells are not intrinsically drug-resistant in culture (Chaves 2020, Veringa 2013)."],
    links: [SRC.chaves2020, SRC.veringa2013, SRC.wu2025fus],
  }),
  sup<BottleneckInput>({
    id: "b-preclinical-models",
    cancers: [CX.dmg],
    terms: ["dipg-bio-autopsy-models"],
    notes: ["Diffuse midline glioma is the case where the models exist only because families donated tissue, at biopsy or after death, and where models from post-mortem tissue are models of treated, end-stage disease."],
    links: [SRC.monje2011, SRC.grasso2015],
  }),
  sup<IdeaInput>({
    id: "idea-bio2-csf-ctdna-monitoring",
    cancers: [CX.dmg],
    related: ["h3-k27m-csf-ctdna"],
    links: [SRC.panditharatna2018],
    notes: ["The clearest existing evidence is in diffuse midline glioma: the driver mutation was detectable in spinal fluid or plasma in 88 per cent of patients, spinal fluid was the richer source, and a fall in the plasma level agreed with imaging in 10 of 12 patients (Panditharatna 2018)."],
  }),
  sup<TechnologyInput>({
    id: "glioma-car-t",
    cancers: [CX.dmg, CX.phgg],
    targets: ["il13ra2", "gd2", "b7h3"],
    terms: ["dipg-bio-immune-cold"],
    links: [SRC.mount2018, SRC.monje2025, SRC.vitanza2023],
  }),
  sup<TechnologyInput>({
    id: "pdx-models",
    cancers: [CX.dmg],
    terms: ["dipg-bio-autopsy-models"],
    links: [SRC.mount2018, SRC.chaves2020],
  }),
];

// ======================= THE SPIKE =======================
const entities: EntityInput[] = [h3k27mPathway, ...targets, ...terms, ...readouts, ...collections, ...ideas, bottleneck];

const dipgMolecular: Spike = {
  cancerId: CX.dmg,
  entities,
  supplements,
  patch: {
    stateOfArt: [
      "The defining lesion is a change in the packaging of DNA rather than in a growth gene. One copy of a histone H3 gene carries a lysine-to-methionine substitution at position 27, and the mutant protein binds and inhibits the enzyme that writes the main silencing mark, so trimethylation of H3K27 collapses across the genome. Sequencing found the substitution in 78 per cent of diffuse intrinsic pontine gliomas in one 2012 series, and in a series of 91 biopsied children every tumour but one carried the mutation, the loss of the mark, or both.",
      "The same mutation in two different histone genes behaves like two diseases. Tumours with H3.3 K27M responded less well to radiotherapy, relapsed earlier and recurred with metastases more often, and carry a precursor-like programme with PDGFRA activation; tumours with H3.1 K27M occur in younger children, carry activating ACVR1 mutations of the kind otherwise seen in a congenital bone disorder, and look mesenchymal and hypoxic. The co-alterations follow the same split, with FGFR1 in thalamic H3.3 tumours and BCOR with H3.1.",
      "A tumour can reach the same epigenetic state with no histone mutation at all, by overexpressing the protein EZHIP, which inhibits the same enzyme in the same way. That is why the WHO name for the group is H3 K27-altered, and why pathologists stain the loss of the mark as well as the mutant protein.",
      "The cells that keep the tumour growing look like the precursors of the cells that insulate nerve fibres. A population of precursor cells in the brainstem matches the disease in place and in time, and single-cell sequencing of 3,321 cells from six tumours found that most malignant cells resemble oligodendrocyte precursors, that these are the dividing, tumour-propagating fraction, and that they depend in part on PDGFRA signalling.",
      "The co-alterations are specific enough to be useful. TP53 was mutated in 77 per cent and ATRX in 9 per cent of 42 biopsied tumours; PPM1D was truncated in 37.5 per cent of brainstem gliomas carrying the histone mutation, mutually exclusive with TP53; and focal amplification of a receptor tyrosine kinase, Ras or PI3K gene was found in 47 per cent of 43 tumours, most often PDGFRA or MET.",
      "Unlike most brain tumours, this one does not break the barrier that keeps drugs out. In an orthotopic rat model the distribution of two tracers was unchanged in tumour-bearing animals and the efflux transporters were unaltered, while inhibiting two of them raised brain delivery of a chemotherapy metabolite several-fold. Patient-derived cells are sensitive to several cytotoxic drugs in culture, so the long history of negative chemotherapy trials is in part a delivery problem rather than proof that the cells cannot be killed.",
      "The microenvironment is quiet rather than hostile. The immune cells present are predominantly macrophages with very few T cells, those macrophages express substantially fewer inflammatory factors than their adult glioblastoma counterparts, and the tumour cells themselves secrete markedly fewer cytokines and chemokines. The anatomy then punishes a successful immune attack: swelling in the pons has nowhere to go, and every patient in the first GD2 CAR-T trial developed tumour inflammation-associated neurotoxicity.",
      "Two surface antigens have produced measurable responses in children. Patient-derived H3 K27M cultures carry GD2 uniformly and at high levels, and in the first-in-human trial of GD2-directed CAR-T, 4 of 11 treated patients had major volumetric reductions of 52, 54, 91 and 100 per cent, one complete response continuing beyond 30 months, and 9 showed neurological benefit. B7-H3 CAR-T given repeatedly into the ventricles produced one sustained improvement through 12 months in the first three evaluable patients. In the mouse work, what survived GD2 CAR-T was the antigen-low cells.",
      "Glioma cells receive real synapses from neurons, and the signal makes them grow. Two 2019 papers described AMPA-receptor-dependent neuron-glioma synapses, potassium currents amplified by gap junctions into an electrically coupled network, growth that follows neuronal activity, and slower growth with longer survival in mice when the signalling was blocked, including with the licensed antiepileptic perampanel. Those experiments used hemispheric and cortical models, so for the brainstem this is a mechanism in the same lineage rather than a demonstrated one.",
      "The driver mutation can be measured without another operation. In 48 subjects, H3 K27M was detectable in spinal fluid or plasma in 88 per cent of patients, spinal fluid being the richer source, and a fall in the plasma level agreed with the imaging assessment of response to radiotherapy in 10 of 12 patients. It remains a research assay with no agreed threshold, which matters because in the pons swelling from a working treatment and growth of the tumour can look the same.",
    ],
    openProblems: [
      "Nothing restores the silencing mark in a child. The lesion is a reversible chemical state and the writer enzyme is intact, but the only agents that raise the mark in the laboratory, a demethylase inhibitor and the histone deacetylase inhibitor it synergised with, have not been shown to lengthen survival in a randomised trial.",
      "There is no agreed way to tell a working treatment from a failing one in the pons within weeks. Volume change is blunt in an infiltrating tumour, inflammation and progression produce the same symptoms, steroids change both the scan and the examination, and the spinal fluid assay that would settle it has no threshold and no regulatory status.",
      "The single-antigen cell therapies leave the escape route visible in the mouse data: the cells that survive are the ones with the least antigen. Multi-antigen products are in preclinical development, and the trials that would show whether hitting two antigens before progression prevents escape have not reported.",
      "Which of the two proposed mechanisms of dordaviprone, hyperactivation of the mitochondrial protease ClpP or antagonism of the dopamine D2 receptor, produces its effect is unsettled, so there is no biomarker to select the children most likely to benefit.",
      "No mutation burden for this tumour specifically was found in the papers read for these records. Childhood cancers in general carry far fewer mutations than adult cancers, which limits what a neoantigen vaccine can find, but the figure that would quantify it here is a named gap rather than a number.",
    ],
    biomarkers: [
      "Loss of H3K27 trimethylation on staining, read against retained staining in endothelial cells and lymphocytes in the same section",
      "EZHIP overexpression in tumours with no histone mutation, which explains the same loss of the mark",
      "H3 K27M in cell-free tumour DNA in spinal fluid or plasma, a research assay with no agreed threshold",
    ],
    targets: ["h3-3a", "h3-3b", "h3c2", "h3c14", "ezhip", "ezh2", "eed", "suz12", "acvr1", "tp53", "ppm1d", "pdgfra", "met", "atrx", "egfr", "fgfr1", "top3a", "bcor", "mycn", "olig2", "kcnd2", "epha2", "brd4", "hdac", "gd2", "b7h3", "il13ra2", "drd2", "clpp", "nlgn3", "abcb1", "abcg2", "abcc1"],
    pathways: ["h3-k27m-prc2", "epigenetic-reprogramming", "cancer-neuroscience", "tumor-microenvironment", "immune-desert-exclusion", "cancer-stem-cells-plasticity", "drug-efflux-pumps"],
    terms: ["h3k27m", "dipg-bio-oncohistone", "dipg-bio-h3-variant-programmes", "dipg-bio-ezhip-phenocopy", "dipg-bio-cell-of-origin", "dipg-bio-neuron-glioma-synapse", "dipg-bio-pontine-barrier", "dipg-bio-immune-cold", "dipg-bio-autopsy-models"],
    technologies: ["histopathology-ihc", "methylation-profiling", "liquid-biopsy", "single-cell-spatial", "pdx-models", "crispr-screens", "glioma-car-t", "epigenetic-drugs"],
    bottlenecks: ["b-dipg-brainstem-readout", "b-brain-delivery", "b-tme-immunosuppression", "b-preclinical-models"],
    pipeline: ["idea-dmg-restore-h3k27me3", "idea-dmg-synaptic-blockade", "idea-dmg-dual-antigen-car", "idea-dmg-model-panel-before-child"],
    related: ["h3-k27m", "h3k27me3-loss", "h3-k27m-csf-ctdna", "childrens-brain-tumor-network", "pedcbioportal", "cavatica", "dipg-dmg-registry-data", "idea-bio2-csf-ctdna-monitoring"],
    links: [
      SRC.wu2012, SRC.lewis2013, SRC.jain2020, SRC.castel2015, SRC.taylor2014, SRC.zhang2014, SRC.paugh2011,
      SRC.mackay2017, SRC.monje2011, SRC.filbin2018, SRC.nagaraja2017, SRC.lin2018, SRC.chaves2020,
      SRC.mount2018, SRC.monje2025, SRC.vitanza2023, SRC.panditharatna2018, SRC.venkatesh2019,
    ],
  },
};

export default dipgMolecular;
