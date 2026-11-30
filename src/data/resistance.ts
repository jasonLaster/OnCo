/**
 * Resistance mechanism atlas: for each drug class, how tumours escape and what closes the route.
 * `refs` are entity ids (targets, drugs, technologies, terms, trials, ideas).
 * `category` places each escape route in the fixed taxonomy in `src/lib/resistance-categories.ts`.
 */
import type { MechanismCategory } from "@/lib/resistance-categories";

export type Countermeasure = { text: string; refs: string[] };
export type Mechanism = { name: string; category: MechanismCategory; how: string; frequency?: string; countermeasures: Countermeasure[]; refs: string[] };
export type ResistanceClass = { id: string; drugClass: string; tldr: string; exemplars: string[]; mechanisms: Mechanism[]; sources: Array<{ label: string; url: string }> };

export const resistance: ResistanceClass[] = [
  {
    id: "egfr-tki", drugClass: "EGFR tyrosine kinase inhibitors (osimertinib)", exemplars: ["osimertinib", "amivantamab"],
    tldr: "Lung cancers on osimertinib escape by mutating the drug's binding site, switching on a bypass receptor (MET), or changing cell type entirely.",
    mechanisms: [
      { name: "On-target EGFR C797S", category: "on-target", how: "Mutation of the cysteine that osimertinib binds covalently; abolishes drug binding while EGFR stays active.", frequency: "~7 to 15% after first-line osimertinib", refs: ["egfr"],
        countermeasures: [{ text: "Fourth-generation allosteric EGFR inhibitors (in trials); amivantamab-based regimens", refs: ["amivantamab"] }, { text: "ADCs that bypass genotype: Dato-DXd, HER3-DXd, iza-bren", refs: ["datopotamab-deruxtecan", "patritumab-deruxtecan", "izalontamab-brengitecan", "tki-then-adc-lung"] }] },
      { name: "MET amplification / bypass", category: "bypass", how: "Amplified MET signals to PI3K/MAPK independently of EGFR.", frequency: "~15 to 20%", refs: ["met"],
        countermeasures: [{ text: "EGFR×MET bispecific amivantamab; MET TKI + osimertinib combinations", refs: ["amivantamab"] }, { text: "c-MET-directed and EGFR×c-MET bispecific ADCs", refs: ["telisotuzumab-vedotin", "tilatamig-samrotecan"] }] },
      { name: "Histologic transformation", category: "lineage", how: "Conversion to small-cell lung cancer (RB1/TP53 co-loss) or squamous histology; EGFR mutation persists but the cell no longer depends on it.", frequency: "~5 to 15%", refs: ["sclc", "tp53"],
        countermeasures: [{ text: "Re-biopsy at progression; platinum-etoposide for SCLC transformation", refs: ["cytotoxic-chemotherapy"] }] },
      { name: "Pre-existing minor resistant clones", category: "other", how: "Small subclones that already carry a resistance route expand under single-agent TKI; adding chemotherapy up front kills them before they take over.", refs: ["flaura2"],
        countermeasures: [{ text: "Osimertinib + platinum-pemetrexed (FLAURA2) or amivantamab-lazertinib (MARIPOSA) in first line", refs: ["flaura2", "mariposa"] }] },
    ],
    sources: [{ label: "FLAURA2 (NEJM 2023)", url: "https://www.nejm.org/doi/full/10.1056/NEJMoa2306434" }],
  },
  {
    id: "alk-tki", drugClass: "ALK tyrosine kinase inhibitors", exemplars: ["lorlatinib"],
    tldr: "Each ALK drug generation was beaten by a new mutation in the kinase; lorlatinib covers nearly all of them, so resistance now runs through other pathways.",
    mechanisms: [
      { name: "Solvent-front G1202R and compound mutations", category: "on-target", how: "Steric clash blocks first- and second-generation inhibitors; compound mutations (G1202R + L1196M etc.) emerge after lorlatinib.", frequency: "G1202R in ~40% after second-generation TKIs", refs: ["alk"],
        countermeasures: [{ text: "Lorlatinib covers G1202R; fourth-generation neladalkib for compound mutations", refs: ["lorlatinib", "nuvalent"] }] },
      { name: "Bypass signalling (MET, EGFR, KRAS)", category: "bypass", how: "Alternative receptors or downstream mutations re-activate MAPK/PI3K.", refs: ["met", "kras"],
        countermeasures: [{ text: "Combination with MET or MEK inhibitors (trials); chemotherapy; ADCs", refs: ["kinase-inhibitors"] }] },
    ],
    sources: [{ label: "CROWN 5-year (J Clin Oncol 2024)", url: "https://ascopubs.org/doi/10.1200/JCO.24.00581" }],
  },
  {
    id: "top1-adc", drugClass: "Topoisomerase-I payload ADCs (T-DXd, sacituzumab govitecan, Dato-DXd)", exemplars: ["trastuzumab-deruxtecan", "sacituzumab-govitecan", "datopotamab-deruxtecan"],
    tldr: "Resistance can be to the address (antigen) or to the poison (payload). Payload resistance is shared across every TOP1 ADC regardless of target, which is why a second one often fails.",
    mechanisms: [
      { name: "Payload resistance: TOP1 mutation or loss", category: "payload", how: "TOP1 mutations (e.g., E418K) or reduced expression prevent trapping of the cleavage complex.", refs: ["topoisomerase-inhibitors", "adc-sequencing"],
        countermeasures: [{ text: "Switch payload class (tubulin, DNA-crosslinking, degrader) rather than antigen", refs: ["idea-payload-switching", "dual-payload-adc"] }, { text: "Radioconjugates against the same antigen", refs: ["idea-alpha-after-adc", "radioimmunotherapy"] }] },
      { name: "SLFN11 loss", category: "payload", how: "Schlafen-11 is required for replication-stress-induced death; its epigenetic silencing confers resistance to TOP1 (and platinum) agents.", refs: ["topoisomerase-inhibitors"],
        countermeasures: [{ text: "ATR/CHK1 inhibitors re-sensitise SLFN11-low cells preclinically", refs: ["atr"] }, { text: "EZH2 inhibition to restore SLFN11 (preclinical)", refs: ["ezh2"] }] },
      { name: "Efflux pump upregulation (ABCG2, ABCB1)", category: "payload", how: "SN-38 is an ABCG2 substrate; DXd and MMAE are ABCB1 substrates; mesenchymal states upregulate both.", refs: ["efflux-pump", "emt"],
        countermeasures: [{ text: "Payloads reported to be weaker efflux substrates (sac-TMT's belotecan derivative)", refs: ["sacituzumab-tirumotecan"] }, { text: "Efflux-agnostic modalities: radiation, T-cell engagers", refs: ["idea-efflux-agnostic"] }] },
      { name: "Antigen loss or downregulation", category: "antigen", how: "Reduced HER2 or TROP2 surface expression after treatment; less frequent than payload resistance for HER2-low disease.", refs: ["her2", "trop2"],
        countermeasures: [{ text: "Antigen PET to detect loss and pick the next target", refs: ["trop2-pet", "her2-pet", "idea-trop2-pet-selection"] }, { text: "Bispecific ADCs hitting two antigens", refs: ["bispecific-adc"] }] },
      { name: "Impaired internalisation / lysosomal processing", category: "pharmacology", how: "Defective endocytosis or lysosomal cathepsin activity limits payload release.", refs: ["adc", "linker"],
        countermeasures: [{ text: "Biparatopic antibodies that force receptor clustering (zanidatamab-type)", refs: ["zanidatamab"] }] },
    ],
    sources: [{ label: "ADC sequencing series, ESMO Breast 2026", url: "https://oncbrothers.com/esmobreast26" }],
  },
  {
    id: "pd1-blockade", drugClass: "PD-1 / PD-L1 checkpoint inhibitors", exemplars: ["pembrolizumab", "nivolumab", "atezolizumab"],
    tldr: "Most patients never respond (primary resistance) and some responders relapse (acquired). The routes are loss of antigen presentation, no T cells in the tumour, and a suppressive microenvironment.",
    mechanisms: [
      { name: "Loss of antigen presentation (B2M, HLA, JAK1/2)", category: "immune-evasion", how: "Mutations in B2M or HLA class I stop tumour cells displaying antigen; JAK1/2 loss removes interferon responsiveness (and PD-L1 induction).", frequency: "Acquired resistance in melanoma: ~25% JAK/B2M", refs: ["pd1-checkpoint"],
        countermeasures: [{ text: "NK-cell and CAR-based approaches that do not need MHC; T-cell engagers", refs: ["car-nk-macrophage", "t-cell-engager"] }] },
      { name: "Immune-desert / excluded tumours", category: "immune-evasion", how: "No pre-existing T-cell infiltrate (cold tumour) or T cells held at the margin by TGF-β and stroma.", refs: ["cold-vs-hot", "fap"],
        countermeasures: [{ text: "Radiation, oncolytic viruses, ADC + IO to prime", refs: ["radiation-plus-io", "oncolytic-plus-pd1", "adc-plus-io"] }, { text: "Personalised neoantigen vaccines to supply T cells", refs: ["neoantigen-mrna-vaccine", "vaccine-plus-pd1"] }, { text: "TIL therapy after PD-1 failure", refs: ["io-then-til", "lifileucel"] }] },
      { name: "Alternative checkpoints (LAG-3, TIM-3, TIGIT)", category: "bypass", how: "Exhausted T cells co-express other inhibitory receptors.", refs: ["lag3", "tigit"],
        countermeasures: [{ text: "Relatlimab + nivolumab (LAG-3) works; TIGIT combinations failed", refs: ["relatlimab-nivolumab", "tigit-plus-pd1-caution"] }] },
      { name: "Immunosuppressive myeloid cells and VEGF", category: "immune-evasion", how: "MDSCs, M2 macrophages, and VEGF suppress T-cell function and dendritic-cell maturation.", refs: ["vegf"],
        countermeasures: [{ text: "PD-1 + VEGF blockade; PD-1×VEGF bispecifics", refs: ["io-plus-vegf", "ivonescimab"] }] },
      { name: "Loss of neoantigens / low TMB", category: "antigen", how: "Immunoediting removes the clones that carried immunogenic mutations.", refs: ["neoantigen", "tmb"],
        countermeasures: [{ text: "Vaccines against shared antigens (KRAS)", refs: ["shared-antigen-vaccine"] }] },
    ],
    sources: [{ label: "CheckMate 067 10-year (NEJM 2024)", url: "https://www.nejm.org/doi/full/10.1056/NEJMoa2407417" }],
  },
  {
    id: "cdk46-endocrine", drugClass: "CDK4/6 inhibitor + endocrine therapy", exemplars: ["palbociclib", "ribociclib", "abemaciclib", "elacestrant", "vepdegestrant"],
    tldr: "Hormone-positive breast cancer escapes either by mutating the oestrogen receptor so it no longer needs oestrogen, or by rewiring the cell-cycle engine (RB loss, cyclin E) so CDK4/6 no longer matters.",
    mechanisms: [
      { name: "ESR1 ligand-binding-domain mutations", category: "on-target", how: "Y537S/D538G render ER constitutively active; arise under aromatase-inhibitor pressure, detectable in ctDNA.", frequency: "~30 to 40% after AI progression", refs: ["estrogen-receptor", "liquid-biopsy"],
        countermeasures: [{ text: "Oral SERDs (elacestrant, imlunestrant, camizestrant) and PROTAC vepdegestrant; ctDNA-guided early switch (SERENA-6)", refs: ["elacestrant", "vepdegestrant", "protac-degrader"] }] },
      { name: "RB1 loss", category: "bypass", how: "Without RB, CDK4/6 inhibition cannot arrest the cell cycle.", frequency: "~5 to 10% acquired", refs: ["p53-cell-cycle"],
        countermeasures: [{ text: "Switch to chemotherapy or ADCs (T-DXd for HER2-low, sacituzumab, Dato-DXd)", refs: ["trastuzumab-deruxtecan", "sacituzumab-govitecan", "datopotamab-deruxtecan"] }] },
      { name: "Cyclin E / CDK2 activation", category: "bypass", how: "CCNE1 amplification or CDK2 activity bypasses the G1 block.", refs: ["cdk4-6"],
        countermeasures: [{ text: "CDK2 inhibitors (AVZO-021 and others) and CDK4-selective inhibitors in trials", refs: ["avenzo"] }] },
      { name: "PI3K/AKT/mTOR activation", category: "bypass", how: "PIK3CA mutation, PTEN loss, or AKT1 E17K sustain growth independent of ER.", frequency: "PIK3CA ~40% of HR+ disease", refs: ["pi3k-akt-mtor", "pik3ca", "akt"],
        countermeasures: [{ text: "Capivasertib, inavolisib, alpelisib, everolimus, gedatolisib by genotype", refs: ["capivasertib", "inavolisib", "gedatolisib"] }] },
    ],
    sources: [{ label: "SERENA-6 (ASCO 2026 coverage, BCRF)", url: "https://www.bcrf.org/blog/asco-2026-key-takeaways/" }],
  },
  {
    id: "parp-inhibitor", drugClass: "PARP inhibitors", exemplars: ["olaparib", "niraparib", "talazoparib"],
    tldr: "Tumours that lost BRCA can regain repair by re-mutating BRCA back into working order, or by finding another way to protect their DNA.",
    mechanisms: [
      { name: "BRCA1/2 reversion mutations", category: "bypass", how: "Secondary mutations restore the open reading frame and homologous recombination; also confers platinum resistance.", frequency: "~20 to 40% of PARPi-resistant ovarian cancer", refs: ["brca", "ddr"],
        countermeasures: [{ text: "ctDNA detection of reversions to avoid futile re-challenge; switch to non-DDR agents (ADCs such as mirvetuximab)", refs: ["liquid-biopsy", "mirvetuximab-soravtansine"] }] },
      { name: "Restoration of HR via 53BP1/Shieldin loss", category: "bypass", how: "Loss of end-protection factors lets BRCA1-deficient cells resect DNA ends and repair by HR.", refs: ["ddr"],
        countermeasures: [{ text: "ATR inhibitors; POLQ inhibitors (trials)", refs: ["atr", "synthetic-lethality-approaches"] }] },
      { name: "Replication fork protection and PARP1 loss", category: "on-target", how: "Stabilised forks tolerate PARP trapping; PARP1 mutations abolish trapping.", refs: ["parp"],
        countermeasures: [{ text: "PARP1-selective saruparib for a wider window; PARP PET to confirm target", refs: ["parp-pet"] }] },
      { name: "Drug efflux (ABCB1)", category: "pharmacology", how: "Olaparib and rucaparib are P-gp substrates.", refs: ["efflux-pump"],
        countermeasures: [{ text: "Talazoparib and niraparib are weaker substrates", refs: ["talazoparib", "niraparib"] }] },
    ],
    sources: [{ label: "SOLO-1 7-year OS (J Clin Oncol 2023)", url: "https://ascopubs.org/doi/10.1200/JCO.22.01549" }],
  },
  {
    id: "kras-g12c", drugClass: "KRAS G12C inhibitors", exemplars: ["sotorasib", "adagrasib"],
    tldr: "Blocking one RAS mutant makes the cell turn up every upstream receptor and often mutate KRAS again; that is why responses are short and why combinations and pan-RAS drugs followed.",
    mechanisms: [
      { name: "Adaptive RTK feedback (EGFR, others)", category: "bypass", how: "Relief of ERK-mediated negative feedback re-activates receptors within hours, producing new wild-type KRAS-GTP the drug cannot bind.", frequency: "Universal, especially in colorectal cancer", refs: ["ras-mapk", "egfr"],
        countermeasures: [{ text: "Add anti-EGFR antibody in colorectal cancer (CodeBreaK 300, KRYSTAL-1)", refs: ["kras-plus-egfr-crc", "codebreak-300"] }, { text: "SHP2 or SOS1 inhibitor combinations (trials)", refs: ["kras-inhibitors"] }] },
      { name: "Secondary KRAS mutations (Y96D, R68S, H95) and amplification", category: "on-target", how: "Alter the switch-II pocket or overwhelm the drug.", refs: ["kras"],
        countermeasures: [{ text: "Pan-RAS(ON) tri-complex inhibitors (daraxonrasib) bind a different site", refs: ["daraxonrasib"] }] },
      { name: "Bypass alterations (MET amplification, NRAS/BRAF mutations, RTK fusions)", category: "bypass", how: "Alternative MAPK activation.", refs: ["met", "braf"],
        countermeasures: [{ text: "Combination with MEK/ERK inhibitors; re-biopsy-guided therapy", refs: ["kinase-inhibitors"] }] },
    ],
    sources: [{ label: "CodeBreaK 300 (NEJM 2023)", url: "https://www.nejm.org/doi/full/10.1056/NEJMoa2308795" }],
  },
  {
    id: "bcma-directed", drugClass: "BCMA-directed therapy (CAR-T, bispecifics, ADC)", exemplars: ["ciltacabtagene-autoleucel", "teclistamab", "belantamab-mafodotin"],
    tldr: "Myeloma escapes BCMA drugs by deleting or mutating the target, or by exhausting the T cells that were supposed to do the killing.",
    mechanisms: [
      { name: "BCMA antigen loss (biallelic TNFRSF17 deletion, extracellular mutations)", category: "antigen", how: "Deletion or mutation removes or alters the epitope; more common after bispecifics than CAR-T.", frequency: "~10 to 30% after bispecifics", refs: ["bcma"],
        countermeasures: [{ text: "Switch to GPRC5D-directed therapy (talquetamab, GPRC5D CAR-T) or FcRH5", refs: ["gprc5d"] }] },
      { name: "T-cell exhaustion and low fitness", category: "immune-evasion", how: "Prior lines, high tumour burden, and continuous bispecific dosing exhaust T cells; CAR-T products from heavily pretreated patients expand poorly.", refs: ["t-cell-engager", "car-t"],
        countermeasures: [{ text: "Earlier-line use (CARTITUDE-4, MajesTEC-3); fixed-duration or less frequent bispecific dosing", refs: ["ciltacabtagene-autoleucel", "teclistamab"] }] },
      { name: "Soluble BCMA decoy", category: "pharmacology", how: "Shed BCMA binds drug in circulation.", refs: ["bcma"],
        countermeasures: [{ text: "Gamma-secretase inhibitors to reduce shedding (trials)", refs: ["bcma"] }] },
    ],
    sources: [{ label: "CARTITUDE-4 (NEJM 2023)", url: "https://www.nejm.org/doi/full/10.1056/NEJMoa2303379" }],
  },
  {
    id: "cd19-car-t", drugClass: "CD19 CAR-T", exemplars: ["axicabtagene-ciloleucel", "blinatumomab"],
    tldr: "Leukaemia and lymphoma relapse after CD19 CAR-T either without CD19 (the target is gone) or with it (the CAR-T cells are gone or exhausted).",
    mechanisms: [
      { name: "CD19-negative relapse", category: "antigen", how: "Alternative splicing, mutation, or lineage switch (to myeloid) removes the CD19 epitope.", frequency: "~30 to 50% of relapses in ALL, less in lymphoma", refs: ["cd19"],
        countermeasures: [{ text: "CD22 CAR-T, CD20 bispecifics, dual-target CARs", refs: ["cd20", "glofitamab"] }] },
      { name: "CD19-positive relapse from poor CAR-T persistence", category: "pharmacology", how: "Limited expansion or early loss of CAR-T cells; 4-1BB products persist longer than CD28.", refs: ["car-t"],
        countermeasures: [{ text: "Allogeneic or in vivo re-dosing; armoured CARs", refs: ["in-vivo-car-t", "allogeneic-cell-therapy", "armored-car"] }] },
      { name: "Immunosuppressive microenvironment and T-cell exhaustion", category: "immune-evasion", how: "PD-1 upregulation, TGF-β, and myeloid suppression in lymphoma.", refs: ["pd1-checkpoint"],
        countermeasures: [{ text: "PD-1 knockout or blockade with CAR-T (trials)", refs: ["checkpoint-inhibitor"] }] },
    ],
    sources: [{ label: "ZUMA-7 OS (NEJM 2023)", url: "https://www.nejm.org/doi/full/10.1056/NEJMoa2301665" }],
  },
  {
    id: "ar-pathway", drugClass: "Androgen receptor pathway inhibitors (abiraterone, enzalutamide)", exemplars: ["capivasertib", "pluvicto", "olaparib"],
    tldr: "Prostate cancer keeps the androgen receptor working without hormones (amplification, splice variants), or abandons it and becomes a neuroendocrine cancer.",
    mechanisms: [
      { name: "AR amplification and ligand-binding-domain mutations", category: "on-target", how: "More receptor, or mutations (F877L, T878A) that turn antagonists into agonists.", frequency: "AR amplification ~30 to 50% of CRPC", refs: ["androgen-receptor", "ar-signaling"],
        countermeasures: [{ text: "AR degraders and N-terminal-domain inhibitors (trials); PSMA radioligand therapy", refs: ["protac-degrader", "pluvicto"] }] },
      { name: "AR splice variants (AR-V7)", category: "on-target", how: "Truncated receptor lacking the ligand-binding domain is constitutively active and invisible to enzalutamide.", refs: ["androgen-receptor"],
        countermeasures: [{ text: "Taxanes retain activity; N-terminal-domain inhibitors", refs: ["cytotoxic-chemotherapy"] }] },
      { name: "Lineage plasticity to neuroendocrine prostate cancer", category: "lineage", how: "RB1/TP53 loss enables transdifferentiation; AR-indifferent, DLL3-positive, PSMA-negative.", frequency: "~15 to 20% of CRPC", refs: ["dll3", "tp53"],
        countermeasures: [{ text: "Platinum-etoposide; DLL3 engagers (tarlatamab) and B7-H3 ADCs in trials", refs: ["tarlatamab", "ifinatamab-deruxtecan"] }] },
      { name: "PI3K/AKT activation via PTEN loss", category: "bypass", how: "Reciprocal feedback between AR and PI3K pathways.", frequency: "PTEN loss ~40% of mCRPC", refs: ["akt", "pi3k-akt-mtor"],
        countermeasures: [{ text: "Capivasertib + abiraterone (approved 2026 for PTEN-deficient disease)", refs: ["capivasertib"] }] },
      { name: "Glucocorticoid receptor substitution", category: "bypass", how: "GR drives an AR-like transcriptional programme under enzalutamide.", refs: ["relacorilant"],
        countermeasures: [{ text: "GR antagonists (relacorilant tested in prostate cancer)", refs: ["relacorilant"] }] },
    ],
    sources: [{ label: "CAPItello-281 (FDA approval Q2 2026, AACR digest)", url: "https://www.aacr.org/blog/2026/07/02/fda-approvals-in-oncology-april-june-2026/" }],
  },
  {
    id: "anti-cd20", drugClass: "Anti-CD20 antibodies (rituximab, obinutuzumab)", exemplars: ["rituximab", "obinutuzumab", "glofitamab"],
    tldr: "B-cell lymphomas escape rituximab either by stopping making CD20, which a report will only show if the relapse is rebiopsied, or by exhausting the complement and effector cells the antibody has to borrow in order to kill.",
    mechanisms: [
      { name: "Loss or down-regulation of CD20", category: "antigen", how: "Transcriptional down-regulation of MS4A1 rather than deletion: CD20 messenger RNA is lower in the negative cells than in the positive cells from the same patient.", frequency: "5 of 19 rebiopsied relapses (26.3%) in a 124-patient series; the denominator for everyone else is unknown because most relapses are not rebiopsied", refs: ["cd20", "cd20-expression", "lymphoma-bio-antigen-escape"],
        countermeasures: [{ text: "Rebiopsy and restain before giving another CD20-directed drug", refs: ["histopathology-ihc", "cd20-expression"] }, { text: "Change the address: CD19 (tafasitamab, CAR-T), CD79b (polatuzumab vedotin), CD30 where expressed", refs: ["cd19", "cd79b", "polatuzumab-vedotin", "tafasitamab"] }] },
      { name: "Trogocytosis (antigen shaving)", category: "antigen", how: "Macrophages strip antibody-CD20 complexes off a living cell, lowering surface antigen without any change to the gene.", refs: ["cd20", "monoclonal-antibody"],
        countermeasures: [{ text: "Lower, more frequent dosing to reduce shaving; type II antibodies with more direct cell death", refs: ["obinutuzumab"] }] },
      { name: "Effector and complement exhaustion", category: "pharmacology", how: "The antibody kills by borrowing complement, natural killer cells and macrophages; repeated dosing depletes complement locally and leaves the effectors refractory, so retreatment works less well even where the antigen is intact.", refs: ["monoclonal-antibody"],
        countermeasures: [{ text: "Glycoengineered antibodies with higher Fc receptor affinity (obinutuzumab)", refs: ["obinutuzumab"] }, { text: "Formats that do not need the patient's own effectors: CD3 bispecifics and CAR-T", refs: ["bispecific-antibody", "car-t", "glofitamab"] }] },
    ],
    sources: [{ label: "Hiraga et al., Blood 2009: CD20-negative transformation after rituximab-containing chemotherapy", url: "https://doi.org/10.1182/blood-2008-08-175208" }],
  },
  {
    id: "btk-inhibitor", drugClass: "BTK inhibitors (ibrutinib, acalabrutinib, zanubrutinib, pirtobrutinib)", exemplars: ["ibrutinib", "acalabrutinib", "zanubrutinib", "pirtobrutinib"],
    tldr: "Covalent BTK inhibitors are usually defeated by a change at the single cysteine they grip. A non-covalent inhibitor answers that, and is in turn defeated by changes elsewhere in the pocket; a mutation below the kinase is beyond all of them.",
    mechanisms: [
      { name: "BTK C481S", category: "on-target", how: "Substituting the cysteine the drug binds covalently leaves the kinase active and makes inhibition reversible, so the drug no longer holds.", frequency: "5 of 6 patients with acquired ibrutinib resistance in the series that first described it, and absent from 9 patients still responding", refs: ["btk", "btk-c481s"],
        countermeasures: [{ text: "Non-covalent BTK inhibitor: pirtobrutinib gave 73.3% responses in 247 patients with chronic lymphocytic leukaemia or small lymphocytic lymphoma after a covalent inhibitor", refs: ["pirtobrutinib", "btk-c481s"] }, { text: "Venetoclax, CAR-T or a CD20 bispecific after that", refs: ["venetoclax", "glofitamab", "car-t"] }] },
      { name: "BTK L528W and T474I after a non-covalent inhibitor", category: "on-target", how: "The kinase-dead L528W substitution and the gatekeeper T474I change the pocket rather than the covalent cysteine, so they defeat reversible inhibitors too.", frequency: "L528W in 7 of 13 patients progressing on zanubrutinib against 1 of 24 on ibrutinib, and enriched further under pirtobrutinib", refs: ["btk", "btk-c481s"],
        countermeasures: [{ text: "Venetoclax-based treatment, which both reported patients responded to", refs: ["venetoclax"] }, { text: "BTK degraders, which remove the protein rather than inhibit it, in trials", refs: ["protac-degrader"] }] },
      { name: "PLCG2 gain of function", category: "bypass", how: "R665W and L845F make B-cell receptor signalling autonomous below the kinase, so blocking BTK above them achieves nothing.", frequency: "2 of 6 patients with acquired ibrutinib resistance carried one of three distinct PLCG2 mutations", refs: ["plcg2", "bcr-signalling"],
        countermeasures: [{ text: "Change mechanism entirely: venetoclax, CAR-T or a bispecific antibody", refs: ["venetoclax", "car-t", "bispecific-antibody"] }] },
    ],
    sources: [{ label: "Woyach et al., N Engl J Med 2014: resistance mechanisms for ibrutinib", url: "https://doi.org/10.1056/NEJMoa1400029" }],
  },
  {
    id: "bcl2-inhibitor", drugClass: "BCL-2 inhibitors (venetoclax)", exemplars: ["venetoclax", "sonrotoclax"],
    tldr: "Venetoclax is escaped either by a change in the groove it has to fit into, which can be seen in blood months before the disease grows again, or by the cell switching its dependence to BCL-2's relatives.",
    mechanisms: [
      { name: "BCL2 G101V and other binding-groove mutations", category: "on-target", how: "The valine substitution at glycine 101 reduces BCL-2 affinity for venetoclax about 180-fold, so the drug can no longer displace the pro-apoptotic proteins while BCL-2 keeps working.", frequency: "7 of 15 paired patients with chronic lymphocytic leukaemia at progression and none at study entry, first detectable 19 to 42 months into treatment", refs: ["bcl2", "bcl2-g101v"],
        countermeasures: [{ text: "Serial deep sequencing gives months of warning before clinical progression", refs: ["bcl2-g101v", "liquid-biopsy"] }, { text: "Change mechanism: a BTK inhibitor if unused, CAR-T or a bispecific antibody", refs: ["pirtobrutinib", "car-t", "bispecific-antibody"] }] },
      { name: "Dependence shifts to MCL1 or BCL-xL", category: "bypass", how: "A cell that needed BCL-2 can be made to need its relatives instead, which is the main reason venetoclax has not repeated its chronic lymphocytic leukaemia result in follicular and large B-cell lymphoma.", refs: ["mcl1", "apoptosis-bcl2"],
        countermeasures: [{ text: "MCL1 inhibitors, held back by cardiac toxicity; combinations that lower MCL1 indirectly", refs: ["mcl1"] }, { text: "Newer BCL-2 inhibitors such as sonrotoclax", refs: ["sonrotoclax"] }] },
    ],
    sources: [{ label: "Blombery et al., Cancer Discov 2019: BCL2 Gly101Val confers venetoclax resistance", url: "https://doi.org/10.1158/2159-8290.CD-18-1119" }],
  },
  {
    id: "pd1-hodgkin", drugClass: "PD-1 blockade in Hodgkin lymphoma", exemplars: ["nivolumab", "pembrolizumab"],
    tldr: "Hodgkin lymphoma answers PD-1 blockade because it has genetically amplified the brake. When it stops answering, the usual explanation is not the brake but what the Reed-Sternberg cell presents to a T cell.",
    mechanisms: [
      { name: "Loss of MHC class II on the Reed-Sternberg cell", category: "immune-evasion", how: "Hodgkin lymphoma responds despite deficient MHC class I. Across the CheckMate 205 biopsies, class I and beta-2-microglobulin did not predict complete remission but class II did, which points at a CD4 T cell as the effector and makes class II loss the escape route.", refs: ["ciita", "antigen-presentation-immunoediting", "pd-ligand-9p24-alteration"],
        countermeasures: [{ text: "Brentuximab vedotin, which needs no antigen presentation at all", refs: ["brentuximab-vedotin", "cd30"] }, { text: "Checkpoint inhibitor with chemotherapy, which is where first-line Hodgkin treatment has gone", refs: ["checkpoint-inhibitor"] }] },
      { name: "CIITA rearrangement", category: "immune-evasion", how: "Fusions of the master transactivator of MHC class II lower class II on the tumour cell and in the same event place the PD-1 ligands under new promoters, so one rearrangement both hides the tumour and raises the brake.", frequency: "15% of classical Hodgkin lymphomas and 38% of primary mediastinal B-cell lymphomas across 263 B-cell lymphomas", refs: ["ciita", "pd-ligand-9p24-alteration"],
        countermeasures: [{ text: "Antibody-drug conjugates and chemotherapy, which do not depend on antigen presentation", refs: ["adc", "brentuximab-vedotin"] }] },
      { name: "Low-level 9p24.1 gain", category: "other", how: "The alteration is near-universal but graded, and higher-level copy gain predicted longer progression-free survival, so the patients with least of it do least well.", frequency: "Of 108 cases, polysomy in 5, copy gain in 61 and amplification in 39", refs: ["pd-ligand-9p24-alteration", "jak2"],
        countermeasures: [{ text: "Combination rather than single-agent checkpoint blockade", refs: ["checkpoint-inhibitor", "brentuximab-vedotin"] }] },
    ],
    sources: [{ label: "Roemer et al., J Clin Oncol 2018: MHC class II and PD-L1 predict outcome after PD-1 blockade in classical Hodgkin lymphoma", url: "https://doi.org/10.1200/JCO.2017.77.3994" }],
  },
  {
    id: "cd3-bispecific", drugClass: "CD3-engaging bispecific antibodies in lymphoma", exemplars: ["glofitamab", "mosunetuzumab", "epcoritamab", "odronextamab"],
    tldr: "A bispecific needs the target on the tumour and a working T cell in the lymph node, so it is exposed to both failures at once: the antigen can go, and the patient's T cells can be worn out by the treatments that came before.",
    mechanisms: [
      { name: "Loss of the tumour-side antigen", category: "antigen", how: "The CD20 arm fails for the same reasons rituximab does: transcriptional down-regulation and shaving.", refs: ["cd20", "cd20-expression", "lymphoma-bio-antigen-escape"],
        countermeasures: [{ text: "Change the tumour-side antigen: CD19 or CD79b directed treatment", refs: ["cd19", "cd79b", "polatuzumab-vedotin"] }] },
      { name: "T-cell exhaustion and depletion", category: "pharmacology", how: "Patients who have had several lines of treatment, and especially those who have had CD19 CAR-T, bring a depleted and exhausted T-cell compartment to a drug that is entirely dependent on it.", refs: ["t-cell-exhaustion", "cd3"],
        countermeasures: [{ text: "Use the engager while the T-cell compartment is intact rather than after it is not", refs: ["t-cell-engager"] }, { text: "Combination with lenalidomide or with a checkpoint inhibitor, in trials", refs: ["lenalidomide", "checkpoint-inhibitor"] }] },
      { name: "Immunosuppressive node", category: "immune-evasion", how: "Suppressive myeloid cells, PD-L1 on the tumour and the stroma, and fibrosis can switch off a synapse the drug has successfully formed.", refs: ["myeloid-suppression-axis"],
        countermeasures: [{ text: "Checkpoint blockade alongside the engager, in trials", refs: ["checkpoint-inhibitor"] }] },
    ],
    sources: [{ label: "Sotillo et al., Cancer Discov 2015: CD19 epitope loss after CAR-19, the model for antigen escape in lymphoma", url: "https://doi.org/10.1158/2159-8290.CD-15-1020" }],
  },
  // Diffuse midline glioma, added 30 November 2026 with src/data/spikes/dipg-molecular.ts. Only two treatments have
  // produced measurable responses in this tumour, so what is known about escape from them is early and is said to be.
  {
    id: "gd2-car-t-dmg", drugClass: "GD2-directed CAR T cells in diffuse midline glioma", exemplars: ["gd2", "glioma-car-t"],
    tldr: "The cells that survived GD2 CAR-T in the mouse models were the ones carrying least antigen, and in children the responses have so far been real but mostly short. The limits here are antigen level, where the cells can reach, and how much inflammation the brainstem can take.",
    mechanisms: [
      { name: "Antigen-low cells survive", category: "antigen", how: "In five patient-derived xenograft models, systemic GD2-directed CAR T cells cleared the engrafted tumour except for a small number of residual GD2-low glioma cells, so the surviving population is selected for low antigen rather than for a new mutation.", frequency: "Reported in all five xenograft models; not yet measured in children at progression", refs: ["gd2", "glioma-car-t", "dipg-dmg"],
        countermeasures: [{ text: "Receptors against more than one antigen, with GD2, B7-H3 and IL13RA2 in preclinical development", refs: ["b7h3", "il13ra2", "idea-dmg-dual-antigen-car"] }, { text: "Treat before progression rather than after, which is what the responses so far suggest", refs: ["glioma-car-t"] }] },
      { name: "Reaching the tumour at all", category: "pharmacology", how: "The barrier in the pons is largely intact and the efflux transporters stay active, so systemic dosing alone has limited access; the trial that produced responses gave cells intravenously and then directly into the ventricles.", refs: ["abcb1", "abcg2", "dipg-bio-pontine-barrier"],
        countermeasures: [{ text: "Intraventricular and locoregional delivery, used in both the GD2 and the B7-H3 programmes", refs: ["glioma-car-t", "b7h3"] }, { text: "Focused-ultrasound opening of the barrier, done repeatedly in children in a three-patient trial", refs: ["transcranial-focused-ultrasound-systems", "hifu-histotripsy"] }] },
      { name: "Inflammation the anatomy cannot absorb", category: "other", how: "A working immune attack swells a tumour in a place with no room. In the mouse work, peritumoral neuroinflammation caused hydrocephalus that was lethal in a fraction of animals; every patient in the first-in-human trial developed tumour inflammation-associated neurotoxicity, and dose-limiting cytokine release syndrome occurred in three patients at the higher dose, which set the lower one as the maximum tolerated intravenous dose.", frequency: "Tumour inflammation-associated neurotoxicity in all 11 patients treated intravenously", refs: ["dipg-bio-immune-cold", "dipg-dmg"],
        countermeasures: [{ text: "Protocol-driven neurocritical care, with intensive monitoring and a management algorithm, which is how the trial proceeded", refs: ["glioma-car-t"] }, { text: "Dose and route chosen for the site: the lower intravenous dose with subsequent intraventricular infusions", refs: ["car-t"] }] },
      { name: "Immunity against the receptor itself", category: "immune-evasion", how: "A humanised receptor can itself be recognised, and anti-CAR antibodies affecting the durability of response in this disease have been reported in a conference abstract rather than a full paper, so the size of the effect is not established.", refs: ["glioma-car-t"],
        countermeasures: [{ text: "Fully human binding domains and lymphodepletion schedules, in development", refs: ["car-t"] }] },
    ],
    sources: [
      { label: "Mount et al., Nature Medicine 2018: anti-GD2 CAR T cells in H3-K27M diffuse midline glioma, with residual antigen-low cells in five xenograft models", url: "https://doi.org/10.1038/s41591-018-0006-x" },
      { label: "Monje et al., Nature 2025: intravenous and intracranial GD2-CAR T cells for H3K27M diffuse midline glioma", url: "https://doi.org/10.1038/s41586-024-08171-9" },
    ],
  },
  {
    id: "imipridone-dmg", drugClass: "Imipridones in diffuse midline glioma (dordaviprone)", exemplars: ["dordaviprone"],
    tldr: "Dordaviprone is the first drug approved for this tumour, and almost nothing is published about how tumours escape it: the mechanism it works through is itself unsettled, so there is no marker to say who it will help or when it has stopped helping.",
    mechanisms: [
      { name: "The mechanism is not agreed, so resistance cannot be defined", category: "other", how: "Two mechanisms are attributed to the same molecule: hyperactivation of the mitochondrial protease ClpP, shown by direct binding and activation of the recombinant enzyme, and antagonism of the D2 and D3 dopamine receptors, identified computationally and then validated and characterised as a bitopic, negative allosteric mechanism. Without knowing which produces the clinical effect, there is no pharmacodynamic marker to follow and no definition of escape.", refs: ["clpp", "drd2", "dordaviprone"],
        countermeasures: [{ text: "Measure the proposed mechanism in the clinic: the integrated stress response and mitochondrial substrates for ClpP, receptor occupancy for the dopamine route", refs: ["clpp", "drd2"] }, { text: "The confirmatory phase 3 trial, which tests the drug after radiotherapy in newly diagnosed tumours outside the pons and excludes diffuse intrinsic pontine glioma", refs: ["action-dmg"] }] },
      { name: "No way to tell a response from inflammation in the pons", category: "pharmacology", how: "Even where a drug is working, the readout is ambiguous: volume change is blunt in an infiltrating tumour, swelling and progression produce the same symptoms, and steroids alter both the examination and the scan, so a drug can be continued or stopped on the wrong evidence.", refs: ["b-dipg-brainstem-readout", "h3-k27m-csf-ctdna"],
        countermeasures: [{ text: "Driver-mutation circulating tumour DNA in spinal fluid or plasma, which tracked radiological response in 10 of 12 patients in its first series and remains a research assay", refs: ["h3-k27m-csf-ctdna", "liquid-biopsy"] }] },
      { name: "Getting the drug to the pons", category: "pharmacology", how: "The barrier is intact in this tumour and the efflux transporters are active, which is the general reason systemic agents have failed here; it is not established for this drug in particular, which does reach the brain enough to produce responses.", refs: ["dipg-bio-pontine-barrier", "abcb1", "abcg2"],
        countermeasures: [{ text: "Delivery technologies tested with other agents: convection-enhanced delivery and focused-ultrasound opening of the barrier", refs: ["transcranial-focused-ultrasound-systems", "hifu-histotripsy"] }] },
    ],
    sources: [
      { label: "Graves et al., ACS Chemical Biology 2019: ClpP is a target for ONC201 and related analogues", url: "https://doi.org/10.1021/acschembio.9b00222" },
      { label: "Free et al., Molecular Pharmacology 2021: ONC201 is a negative allosteric antagonist at the D2 dopamine receptor", url: "https://doi.org/10.1124/molpharm.121.000336" },
    ],
  },
];
