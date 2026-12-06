import type { PathwayInput } from "@/lib/schema";

const asOf = "2026-09-04";
type P = Omit<PathwayInput, "kind" | "asOf"> & { asOf?: string };
const p = (x: P): PathwayInput => ({ kind: "pathway", asOf, ...x });
const W = (s: string) => `https://en.wikipedia.org/wiki/${s}`;

// Node coordinates are on a 0-100 grid (x left→right, y top→bottom).
export const pathways: PathwayInput[] = [
  p({
    id: "pi3k-akt-mtor", name: "PI3K / AKT / mTOR", wikipedia: W("PI3K/AKT/mTOR_pathway"),
    tldr: "This network links growth signals and nutrients to protein production, metabolism and recycling. Different branches can respond differently to an intervention.",
    summary: "Class I PI3K phosphorylates a membrane lipid, producing PIP3; PTEN removes its position-3 phosphate. AKT and mTOR are protein kinases. A PIP3 lipid result and an AKT1 Ser473 phosphosite result are therefore different molecular measurements. Document specimen preservation, cell mixture, protein site, timing, exposure, comparator and total-protein normalization before interpreting a change as activity or dependence.\n\nMembrane recruitment helps organize AKT activation. PDK1 phosphorylates AKT1 Thr308, whereas the rictor-mTOR complex supplies Ser473 phosphorylation in the defined experimental route. AKT can inhibit TSC2, relieving the TSC1/2 brake on RHEB, which promotes mTORC1 signaling. The diagram's indirect AKT-to-mTORC1 connection stands for these regulatory steps; it is not direct phosphorylation of mTORC1 by AKT.\n\nRaptor-containing mTORC1 and rictor-containing mTORC2 are distinct complexes. mTORC1 regulates protein production and autophagy-initiation machinery; releasing initiation restraint is not proof of completed recycling flux. Harrington linked S6K activity to reduced IRS-1 function, and O'Reilly observed increased IRS-1 and AKT signaling after RAD001 in cell models and treated tumors. Feedback release can change an output without proving that a combination improves outcomes in every setting.\n\nIn a fictional mTORC1 perturbation, lower production-regulator phosphorylation followed by higher AKT1 Ser473 and unchanged growth supports biochemical changes, not essentiality or failed engagement; timing alone does not prove the feedback connection. Test the proposed wiring and functional outcome independently. The FDA's 2023 capivasertib-with-fulvestrant approval specified adults with hormone-receptor-positive, HER2-negative advanced breast cancer, qualifying PIK3CA/AKT1/PTEN alterations on an approved test and specified prior endocrine treatment or early recurrence. It is not a TNBC indication inferred from a pathway label.",
    analogy: "Think of a factory: the receptor is the order desk, PI3K and AKT are the managers relaying the order, PTEN is the accountant cancelling orders, and mTOR is the assembly line. Cancer forges orders (PIK3CA mutation) or fires the accountant (PTEN loss).",
    nodes: [
      { id: "rtk", label: "RTK (HER2, EGFR)", x: 50, y: 5, targetId: "her2" },
      { id: "pi3k", label: "PI3K (PIK3CA)", x: 50, y: 25, targetId: "pik3ca" },
      { id: "pten", label: "PTEN", x: 15, y: 40 },
      { id: "pip3", label: "PIP3", x: 50, y: 42 },
      { id: "akt", label: "AKT", x: 50, y: 58, targetId: "akt" },
      { id: "tsc", label: "TSC1/2", x: 25, y: 74 },
      { id: "mtor", label: "mTORC1", x: 50, y: 82 },
      { id: "foxo", label: "FOXO / BAD (apoptosis)", x: 85, y: 74 },
      { id: "growth", label: "Protein synthesis, growth", x: 50, y: 97 },
    ],
    edges: [
      { from: "rtk", to: "pi3k" }, { from: "pi3k", to: "pip3" }, { from: "pten", to: "pip3", type: "inhibits" },
      { from: "pip3", to: "akt" }, { from: "akt", to: "tsc", type: "inhibits" }, { from: "tsc", to: "mtor", type: "inhibits" },
      { from: "akt", to: "foxo", type: "inhibits" }, { from: "mtor", to: "growth" },
    ],
    interventions: ["PI3Kα inhibitors (alpelisib, inavolisib) for PIK3CA-mutant HR+ breast cancer", "AKT inhibitor capivasertib for PIK3CA/AKT1/PTEN-altered breast and PTEN-deficient prostate cancer", "mTOR inhibitor everolimus", "Dual PI3K/mTOR gedatolisib (2026)", "Upstream: anti-HER2, anti-EGFR"],
    targets: ["pik3ca", "akt", "her2", "egfr"], drugs: ["capivasertib", "inavolisib", "gedatolisib"], cancers: ["breast-hr-positive", "endometrial", "prostate"], links: [
  {
    "label": "Wikipedia",
    "url": "https://en.wikipedia.org/wiki/PI3K/AKT/mTOR_pathway"
  },
  {
    "label": "The tumor suppressor, PTEN/MMAC1, dephosphorylates the lipid second messenger, phosphatidylinositol 3,4,5-trisphosphate. (primary abstract; 1998)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/9593664/"
  },
  {
    "label": "mTOR inhibition induces upstream receptor tyrosine kinase signaling and activates Akt. (primary abstract; 2006)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/16452206/"
  },
  {
    "label": "3-Phosphoinositide-dependent protein kinase-1 (PDK1): structural and functional homology with the Drosophila DSTPK61 kinase. (1997; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/9368760/"
  },
  {
    "label": "Phosphorylation and regulation of Akt/PKB by the rictor-mTOR complex. (2005; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/15718470/"
  },
  {
    "label": "TSC2 is phosphorylated and inhibited by Akt and suppresses mTOR signalling. (2002; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/12172553/"
  },
  {
    "label": "Rheb GTPase is a direct target of TSC2 GAP activity and regulates mTOR signaling. (2003; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/12869586/"
  },
  {
    "label": "Raptor, a binding partner of target of rapamycin (TOR), mediates TOR action. (2002; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/12150926/"
  },
  {
    "label": "ULK1.ATG13.FIP200 complex mediates mTOR signaling and is essential for autophagy. (2009; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/19258318/"
  },
  {
    "label": "The TSC1-2 tumor suppressor controls insulin-PI3K signaling via regulation of IRS proteins. (2004; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/15249583/"
  },
  {
    "label": "FDA 2023 capivasertib with fulvestrant approval population",
    "url": "https://www.fda.gov/drugs/cancer-approvals/fda-approves-capivasertib-fulvestrant-breast-cancer"
  },

  {"label":"PI3K inhibition impairs BRCA1/2 expression and sensitizes BRCA-proficient triple-negative breast cancer to PARP inhibition (2012)","url":"https://pubmed.ncbi.nlm.nih.gov/22915752/"},
  {"label":"AMPK and mTOR regulate autophagy through direct phosphorylation of Ulk1 (2011)","url":"https://pubmed.ncbi.nlm.nih.gov/21258367/"},
  {"label":"mTOR kinase inhibition causes feedback-dependent biphasic regulation of AKT signaling (2011)","url":"https://pubmed.ncbi.nlm.nih.gov/22140653/"},
  {"label":"AMPK phosphorylation of raptor mediates a metabolic checkpoint (2008)","url":"https://pubmed.ncbi.nlm.nih.gov/18439900/"},
      {"label":"UniProt P42336: human PI3K-alpha catalytic subunit, encoded by PIK3CA","url":"https://www.uniprot.org/uniprotkb/P42336/entry"},
      {"label":"UniProt Q9Y2I7: human PIKFYVE, a distinct phosphoinositide kinase","url":"https://www.uniprot.org/uniprotkb/Q9Y2I7/entry"},
],

"asOf": "2026-11-14",

  "notes": ["PI3K means phosphoinositide 3-kinase; AKT is also called protein kinase B. Mechanistic target of rapamycin complex 1, mTORC1, integrates growth and nutrient inputs. PTEN, phosphatase and tensin homolog, removes a phosphate from a PI3K-generated lipid signal. These protein and lipid reactions need their own readouts. Ibrahim 2012 found that PI3K inhibition reduced BRCA1/2 expression and increased PARP-inhibitor sensitivity in the BRCA-proficient triple-negative breast cancer models studied. A second branch concerns mTORC1 restraint of ULK1-associated autophagy initiation, studied by Kim 2011. Releasing an initiation brake does not establish completed cargo degradation or protective recycling. The two branches can change together without revealing the net survival effect. A model already lacking the relevant repair function cannot be assumed to gain the same vulnerability as one in which that function is newly reduced; measure protein and repair function, flux and survival under the actual compound, dose and schedule.","Rapalogs, PI3K or AKT inhibitors and ATP-site mTOR kinase inhibitors are different interventions. In Rodrik-Outmezguine's 2011 models, inhibiting both mTOR complexes initially reduced AKT Ser473 and Thr308 phosphorylation, but relief of receptor feedback later restored Thr308 phosphorylation and AKT signalling while Ser473 remained suppressed. A Ser473 result therefore did not measure all AKT activity. O'Reilly's rapalog study and Harrington's IRS feedback work likewise explain why lower mTORC1 output can coexist with increased upstream signalling. These are measured responses in specified systems, not inevitable behaviour or a universal combination prescription.","In a fictional experiment, repair RNA falls, an mTORC1-associated phosphosite falls, AKT phosphorylation rises and more autophagosomes appear. The RNA concerns messages; confirm the proposed protein and repair consequence. A validated site change concerns that output at that time, while the AKT change may fit feedback without proving every downstream effect. Autophagosome amount does not establish completed flux, and no survival conclusion has yet been supplied. Growth and energy inputs also differ: Gwinn 2008 linked AMPK phosphorylation of raptor to mTORC1 restraint during energy stress. Slower costly building work and better survival can coexist. Named S6, 4E-BP1, AKT and AMPK-target sites need their own controls, total-protein context and timing; bulk RNA is not a kinase-activity meter.",
      "PIK3CA encodes the PI3K-alpha catalytic subunit. PIKFYVE is a different lipid kinase involved in endolysosomal regulation. Similar names do not make them the same target, and evidence about one does not automatically describe the other."],
}),
  p({
    id: "ras-mapk", keyPapers: ["paper-desaunay-elv-3111-type-1-raf-inhibitor-science-2026"], name: "RAS / RAF / MEK / ERK (MAPK)", wikipedia: W("MAPK/ERK_pathway"), asOf: "2026-11-10",
    tldr: "A signalling network in which RAS proteins act as molecular switches and RAF, MEK and ERK relay signals. A gene alteration or downstream signal alone does not establish dependence or treatment benefit.",
    summary: "A measured downstream signal does not uniquely identify its upstream driver, survival dependence or clinical benefit. Particular alleles and drug mechanisms matter: Poulikakos found RAS-dependent RAF-dimer transactivation and increased ERK signaling in wild-type-BRAF cell settings exposed to certain ATP-competitive RAF inhibitors. This is an experimental context-dependent effect, not a direction assigned to every RAF drug or RAS alteration.\n\nThis MAPK branch relays signals from receptor and other inputs through the GDP/GTP RAS switch to RAF kinases, MEK and ERK. RAS is a GTP-binding switch; RAF, MEK and ERK are protein kinases. Moodie examined active-RAS complexes, and Kyriakis tested Raf-1 activation of MAP kinase kinase. These defined experiments support steps in the relay; other MAPK branches exist and the simplified map omits regulators.\n\nA fictional compound that lowers phospho-ERK within an hour without changing growth has demonstrated a sampled downstream biochemical effect, subject to assay controls. It has not alone proved direct target binding, attributed growth dependence or patient benefit. Specify the allele, protein site, total-protein normalization, preservation, exposure, timing and cell population, then confirm engagement and functional effects with independent perturbations and appropriate controls.\n\nShared inputs, branches and feedback can alter the magnitude or even direction of a perturbation response over time. High pathway-associated RNA is not a universal activity meter, and a changed ERK site cannot identify a sole upstream receptor. Davies' BRAF work established transforming activity for specific mutations in defined models, not a common effect for every uncertain BRAF variant. Drug selection still needs its own allele-, disease- and setting-specific evidence.",
    analogy: "A relay race: receptor hands the baton to RAS, RAS to RAF, RAF to MEK, MEK to ERK, ERK runs into the nucleus and shouts 'divide'. A KRAS mutation is a runner who never stops running whether or not anyone handed them the baton.",
    nodes: [
      { id: "rtk", label: "RTK (EGFR, ALK, RET, MET)", x: 50, y: 5, targetId: "egfr" },
      { id: "sos", label: "GRB2 / SOS1", x: 50, y: 20 },
      { id: "ras", label: "RAS (KRAS)", x: 50, y: 36, targetId: "kras" },
      { id: "nf1", label: "NF1 (GAP)", x: 15, y: 36 },
      { id: "raf", label: "RAF (BRAF, CRAF)", x: 50, y: 52, targetId: "braf" },
      { id: "mek", label: "MEK1/2", x: 50, y: 68 },
      { id: "erk", label: "ERK1/2", x: 50, y: 82 },
      { id: "out", label: "Cyclin D1, MYC → proliferation", x: 50, y: 97 },
      { id: "fb", label: "DUSP / SPRY feedback", x: 85, y: 60 },
    ],
    edges: [
      { from: "rtk", to: "sos" }, { from: "sos", to: "ras" }, { from: "nf1", to: "ras", type: "inhibits" }, { from: "ras", to: "raf" },
      { from: "raf", to: "mek", evidence: [{
        basis: "observed", context: "Recombinant Raf-1 (CRAF) and Mek1 proteins produced in Sf9 insect cells; association and phosphorylation experiments.",
        statement: "The study reported that Raf-1 and Mek1 form a stable complex, and that Mek1 was activated, with serine phosphorylation, when it was produced together with Raf-1.",
        limitation: "This experiment concerns CRAF and MEK1 in a recombinant system. It does not establish the same behaviour for every RAF isoform or show patient benefit from a drug combination.",
        sources: [{ label: "Huang et al., PNAS 1993 (primary experiment)", url: "https://doi.org/10.1073/pnas.90.23.10947" }],
        sourceDate: "1993-12-01", checkedOn: "2026-11-08",
      }] },
      { from: "mek", to: "erk" }, { from: "erk", to: "out" }, { from: "erk", to: "fb" }, { from: "fb", to: "rtk", type: "inhibits" },
    ],
    interventions: ["KRAS G12C inhibitors (sotorasib, adagrasib); sotorasib with anti-EGFR in colorectal cancer (adagrasib's US colorectal approval was removed in August 2026)", "Pan-RAS(ON) inhibitor daraxonrasib (phase 3, pancreatic)", "BRAF + MEK inhibitors (dabrafenib/trametinib, encorafenib/binimetinib)", "Encorafenib + cetuximab (+ chemo) in BRAF V600E CRC", "Upstream: EGFR, ALK, RET, MET, NTRK inhibitors and bispecifics"],
    targets: ["kras", "braf", "egfr", "alk", "ret", "met", "ntrk", "fgfr2", "kit", "nras", "shp2", "nf1"], drugs: ["sotorasib", "adagrasib", "daraxonrasib", "encorafenib", "osimertinib", "lorlatinib"], cancers: ["pancreatic", "colorectal", "nsclc", "melanoma"], links: [
  {
    "label": "Wikipedia",
    "url": "https://en.wikipedia.org/wiki/MAPK/ERK_pathway"
  },
  {
    "label": "RAF inhibitors transactivate RAF dimers and ERK signalling in cells with wild-type BRAF. (2010; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/20179705/"
  },
  {
    "label": "Complexes of Ras.GTP with Raf-1 and mitogen-activated protein kinase kinase. (1993; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/8503013/"
  },
  {
    "label": "Raf-1 activates MAP kinase-kinase. (1992; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/1322500/"
  },
  {
    "label": "Mutations of the BRAF gene in human cancer. (2002; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/12068308/"
  }
],
  }),
  p({
    id: "p53-cell-cycle", name: "p53 / RB / cell-cycle checkpoint", wikipedia: W("Cell_cycle_checkpoint"),
    tldr: "The p53 and RB checkpoints are the cell's brakes. p53 senses damage and stops the cell from copying itself; RB holds the cell at the G1 gate until CDK4/6 unlocks it. Cancers cut these brakes.",
    summary: "DNA damage activates ATM/ATR → CHK2/CHK1 → p53 stabilisation (MDM2 degrades p53 normally). p53 induces p21, which inhibits CDK4/6-cyclin D and CDK2-cyclin E, keeping RB bound to E2F and the cell in G1. Cyclin D1 amplification, CDK4 amplification, CDKN2A (p16) loss, RB loss, and TP53 mutation (50% of cancers) each release the brake. CDK4/6 inhibitors re-impose it in RB-intact HR+ breast cancer; WEE1 and PLK1 inhibitors exploit G2/M dependence in TP53-mutant cells; MDM2 inhibitors reactivate wild-type p53.",
    analogy: "A checkpoint at a border: p53 is the inspector who halts traffic when something looks wrong, MDM2 is the manager who keeps sending the inspector home, RB is the barrier arm, and CDK4/6 is the motor that lifts it. Cancers bribe the inspector (TP53 mutation) or hot-wire the motor (cyclin D amplification).",
    nodes: [
      { id: "dmg", label: "DNA damage", x: 20, y: 5 },
      { id: "atm", label: "ATM / ATR", x: 20, y: 20, targetId: "atr" },
      { id: "p53", label: "p53", x: 20, y: 40, targetId: "tp53" },
      { id: "mdm2", label: "MDM2", x: 50, y: 30 },
      { id: "p21", label: "p21", x: 20, y: 58 },
      { id: "cdk46", label: "CDK4/6-cyclin D", x: 65, y: 58, targetId: "cdk4-6" },
      { id: "rb", label: "RB", x: 65, y: 75 },
      { id: "e2f", label: "E2F", x: 65, y: 90 },
      { id: "s", label: "S phase (DNA replication)", x: 90, y: 97 },
      { id: "wee1", label: "WEE1 (G2/M)", x: 90, y: 40, targetId: "wee1" },
    ],
    edges: [
      { from: "dmg", to: "atm" }, { from: "atm", to: "p53" }, { from: "mdm2", to: "p53", type: "inhibits" }, { from: "p53", to: "p21" }, { from: "p21", to: "cdk46", type: "inhibits" }, { from: "cdk46", to: "rb", type: "inhibits" }, { from: "rb", to: "e2f", type: "inhibits" }, { from: "e2f", to: "s" }, { from: "atm", to: "wee1" },
    ],
    interventions: ["CDK4/6 inhibitors (palbociclib, ribociclib, abemaciclib)", "WEE1 inhibitors (azenosertib) and PLK1 inhibitors in TP53-mutant tumours", "MDM2 inhibitors (brigimadlin) in TP53-wild-type tumours", "p53 Y220C reactivator rezatapopt", "CDK2 inhibitors for CCNE1-amplified and CDK4/6-resistant disease"],
    targets: ["tp53", "cdk4-6", "wee1", "atr"], drugs: ["palbociclib", "ribociclib", "abemaciclib"], cancers: ["breast-hr-positive", "tnbc", "ovarian", "sarcoma"], links: [{ label: "Wikipedia", url: W("Cell_cycle_checkpoint") }],
  }),
  p({
    id: "ddr", name: "DNA damage response & homologous recombination", wikipedia: W("DNA_repair"),
    tldr: "Cells detect DNA damage, coordinate repair and adjust their cell cycle. A damage signal is different from completed repair, and a repair-gene finding alone does not predict treatment benefit.",
    summary: "A DNA lesion is a physical or chemical problem; a mutation is a lasting sequence change. Repair can remove damage before a mutation is fixed. Recognition and checkpoint signaling are responses to the problem, whereas successful repair, tolerated damage, arrest and death are separate outcomes. The lesson map therefore ends by measuring the outcome instead of assuming that the alarm completed the repair.\n\nSelected repair jobs address different problems: base excision begins by removing a damaged base, nucleotide excision removes a lesion-containing stretch, and mismatch repair corrects copying mismatches. Lindahl purified an E. coli enzyme that released uracil without cutting the DNA backbone, a specific early base-excision step rather than proof of all human repair routes. Double-strand breaks can use matching-template homologous repair or end joining. These are selected jobs, not exclusive assignments of every lesion to one pathway.\n\nGamma-H2AX is histone H2AX phosphorylated at serine 139. Rogakou 1998 observed a rapid response after experimentally induced double-strand breaks in mammalian systems. A microscopy focus is a response around damage, not direct sequencing of a break or a universal repair-failure test. In a fictional culture with a bulky lesion and increased gamma-H2AX, measure lesion removal over time with suitable controls before claiming nucleotide-excision failure, homologous repair deficiency or drug sensitivity.\n\nPlatinum agents can form DNA crosslinks; interstrand links block strand separation and require coordinated repair machinery. The Fanconi pathway links DNA-processing activities, and homologous repair can contribute to resolving replication-associated damage. This does not mean every platinum lesion is an interstrand link or that every HR-deficient tumor responds. A repair mechanism, an observed drug effect and clinical benefit in a defined population need separate evidence.",
    analogy: "Two repair crews for a road: PARP fixes potholes, BRCA rebuilds collapsed bridges. A town that has lost its bridge crew (BRCA mutation) survives as long as potholes are fixed before they become bridge collapses. Block the pothole crew (PARP inhibitor) and the bridges fall.",
    nodes: [
      { id: "ssb", label: "Single-strand break", x: 20, y: 8 },
      { id: "parp", label: "PARP1", x: 20, y: 28, targetId: "parp" },
      { id: "fork", label: "Replication fork collapse", x: 50, y: 45 },
      { id: "atr", label: "ATR / CHK1", x: 80, y: 30, targetId: "atr" },
      { id: "dsb", label: "Double-strand break", x: 50, y: 62 },
      { id: "brca", label: "BRCA1/2-RAD51 (HR)", x: 25, y: 82, targetId: "brca" },
      { id: "nhej", label: "NHEJ / POLQ (error-prone)", x: 75, y: 82 },
      { id: "fix", label: "Accurate repair", x: 25, y: 97 },
      { id: "death", label: "Genomic collapse / death", x: 75, y: 97 },
    ],
    edges: [
      { from: "ssb", to: "parp" }, { from: "parp", to: "fork", type: "inhibits" }, { from: "ssb", to: "fork" }, { from: "fork", to: "dsb" }, { from: "atr", to: "fork", type: "inhibits" }, { from: "dsb", to: "brca" }, { from: "dsb", to: "nhej" }, { from: "brca", to: "fix" }, { from: "nhej", to: "death" },
    ],
    interventions: ["PARP inhibitors in BRCA/HRD ovarian, breast, prostate, pancreatic cancer", "Platinum chemotherapy (crosslinks) in HRD tumours", "ATR inhibitors (ceralasertib) in ATM-deficient or PARP-resistant tumours", "POLQ inhibitors (novobiocin analogues) in HRD", "PARP1-selective saruparib to widen therapeutic window"],
    targets: ["parp", "brca", "atr", "wee1", "tp53"], drugs: ["olaparib", "niraparib", "talazoparib", "carboplatin"], technologies: ["parp-inhibitor", "hrd-testing", "synthetic-lethality-approaches", "platinum", "parp-pet"], cancers: ["ovarian", "tnbc", "prostate", "pancreatic"], links: [
  {
    "label": "Wikipedia",
    "url": "https://en.wikipedia.org/wiki/DNA_repair"
  },
  {
    "label": "OpenStax Biology 2e, section 14.6: DNA repair",
    "url": "https://openstax.org/books/biology-2e/pages/14-6-dna-repair"
  },
  {
    "label": "Sensing DNA damage through ATRIP recognition of RPA-ssDNA complexes. (2003; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/12791985/"
  },
  {
    "label": "An N-glycosidase from Escherichia coli that releases free uracil from DNA containing deaminated cytosine residues. (1974; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/4610583/"
  },
  {
    "label": "Sister chromatid gene conversion is a prominent double-strand break repair pathway in mammalian cells. (2000; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/10880452/"
  },
  {
    "label": "Mechanism of microhomology-mediated end-joining promoted by human DNA polymerase θ. (2015; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/25643323/"
  },
  {
    "label": "DNA double-stranded breaks induce histone H2AX phosphorylation on serine 139. (1998; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/9488723/"
  },
  {
    "label": "DNA interstrand crosslink repair and cancer. (2011; review)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/21701511/"
  },
  {
    "label": "Homologous Recombination Deficiency (HRD) Score Predicts Response to Platinum-Containing Neoadjuvant Chemotherapy in Patients with Triple-Negative Breast Cancer. (2016; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/26957554/"
  },
      {"label":"Nobel chemistry committee 2015: selected base, nucleotide and mismatch repair mechanisms","url":"https://www.nobelprize.org/uploads/2018/06/advanced-chemistryprize2015-1.pdf"}
],

"asOf": "2026-11-14",
 notes: ["Removing a lesion starts a repair job; synthesis and sealing complete it. In a selected base-excision route, a damaged base is removed, the backbone is processed and the gap is rebuilt and sealed. Nucleotide-excision repair cuts out a lesion-containing stretch, then fills and seals the patch. Mismatch repair replaces the incorrectly copied strand segment using the other strand as a template. These are different repair jobs; detecting a checkpoint signal does not demonstrate that any was completed."]
}),
  p({
    id: "pd1-checkpoint", name: "PD-1 / PD-L1 immune checkpoint & T-cell activation", wikipedia: W("Immune_checkpoint"),
    tldr: "PD-1 and CTLA-4 help regulate T-cell responses. Changing their signals does not by itself establish cancer recognition, killing or benefit.",
    summary: "Dendritic cells prime T cells in lymph nodes via peptide-MHC to TCR (signal 1) plus B7 to CD28 (signal 2); CTLA-4 competes for B7 and terminates priming. In the tumour, interferon-gamma from activated T cells induces PD-L1 on tumour and myeloid cells, which engages PD-1 on T cells and inhibits their effector function (adaptive resistance). LAG-3, TIM-3, TIGIT are further exhaustion checkpoints. Anti-CTLA-4 acts at priming; anti-PD-1/PD-L1 in the tumour. Predictors: PD-L1, TMB, MSI, TILs, interferon signatures. Resistance: loss of MHC-I/B2M, JAK1/2, antigen loss, immunosuppressive myeloid cells, TGF-β exclusion.",
    analogy: "A soldier needs a target in the sights (TCR) and an order to fire (CD28). CTLA-4 is a commander revoking orders during training; PD-1 is a white flag the enemy waves on the battlefield that makes the soldier lower their weapon. Checkpoint inhibitors tear up the white flag.",
    nodes: [
      { id: "dc", label: "Dendritic cell (antigen + B7)", x: 20, y: 8 },
      { id: "tcr", label: "TCR-peptide/MHC", x: 20, y: 28 },
      { id: "cd28", label: "CD28-B7 (go)", x: 50, y: 28 },
      { id: "ctla4", label: "CTLA-4 (stop)", x: 80, y: 28, targetId: "ctla4" },
      { id: "tcell", label: "Activated CD8 T cell", x: 50, y: 50 },
      { id: "ifn", label: "IFN-γ", x: 80, y: 62 },
      { id: "pdl1", label: "PD-L1 on tumour", x: 80, y: 80, targetId: "pdl1" },
      { id: "pd1", label: "PD-1 on T cell", x: 50, y: 70, targetId: "pd1" },
      { id: "lag3", label: "LAG-3 / TIGIT", x: 20, y: 70, targetId: "lag3" },
      { id: "kill", label: "Tumour cell killing", x: 50, y: 95 },
    ],
    edges: [
      { from: "dc", to: "tcr" }, { from: "dc", to: "cd28" }, { from: "tcr", to: "tcell" }, { from: "cd28", to: "tcell" }, { from: "ctla4", to: "cd28", type: "inhibits" }, { from: "tcell", to: "ifn" }, { from: "ifn", to: "pdl1" }, { from: "pdl1", to: "pd1" }, { from: "pd1", to: "tcell", type: "inhibits" }, { from: "lag3", to: "tcell", type: "inhibits" }, { from: "tcell", to: "kill" },
    ],
    interventions: ["Anti-PD-1 (pembrolizumab, nivolumab), anti-PD-L1 (atezolizumab, durvalumab)", "Anti-CTLA-4 (ipilimumab) ± anti-PD-1", "Anti-LAG-3 (relatlimab) + nivolumab", "PD-1×VEGF bispecifics (ivonescimab)", "Vaccines, T-cell engagers, and CAR-T supply signal 1 by other means"],
    targets: ["pd1", "pdl1", "ctla4", "lag3", "tigit", "cd3", "cd80", "cd28", "b7h4"], drugs: ["pembrolizumab", "nivolumab", "ipilimumab", "atezolizumab", "durvalumab", "relatlimab-nivolumab", "ivonescimab"], technologies: ["checkpoint-inhibitor", "t-cell-engager", "neoantigen-mrna-vaccine"], cancers: ["melanoma", "nsclc", "tnbc", "rcc", "urothelial"], links: [{"label":"Wikipedia","url":"https://en.wikipedia.org/wiki/Immune_checkpoint"},{"label":"Green et al., Blood 2010: selective 9p24.1 amplification and PD-1 ligand induction through JAK2 in Hodgkin lymphoma and mediastinal large B-cell lymphoma","url":"https://doi.org/10.1182/blood-2010-05-282780"},{"label":"Roemer et al., J Clin Oncol 2016: PD-L1 and PD-L2 genetic alterations in 108 classical Hodgkin lymphomas","url":"https://doi.org/10.1200/JCO.2016.66.4482"},{"label":"PubMed 21474713","url":"https://pubmed.ncbi.nlm.nih.gov/21474713/"},{"label":"PubMed 28280249","url":"https://pubmed.ncbi.nlm.nih.gov/28280249/"},{"label":"PubMed 31359002","url":"https://pubmed.ncbi.nlm.nih.gov/31359002/"}],

    asOf: "2026-11-09",
    notes: ["Lymphoma: Hodgkin lymphoma and primary mediastinal B-cell lymphoma are the two diseases in which the checkpoint is switched on by a copy-number event rather than by the microenvironment. The 9p24.1 amplicon carries CD274, PDCD1LG2 and JAK2, so the ligands rise by gene dose and by transcription at once (Green 2010), and 97% of 108 classical Hodgkin lymphomas carried concordant alterations of the two ligand loci (Roemer 2016).","The recognition, supporting-signal and inhibitory framework is a teaching model. CTLA-4 can remove shared CD80/CD86 ligands, and CD28 support was required for PD-1 rescue in defined experiments. Priming and later target encounters have different requirements; these pathway roles are not exclusive anatomical compartments or a guarantee that checkpoint blockade restores every inactive cell."]
  }),
  p({
    id: "cgas-sting", name: "cGAS-STING innate sensing", wikipedia: W("Stimulator_of_interferon_genes"),
    tldr: "cGAS is a DNA sensor that can activate signalling through STING. The measured signal and immune outcome depend on the cell and context.",
    summary: "Sensor and messenger are separate steps: in cell experiments cGAS bound DNA in the cytoplasm and made the second messenger cGAMP, which binds and activates STING (Sun et al., 2013), and the presence of DNA does not by itself measure cGAS activity.\n\nSTING normally sits in the endoplasmic reticulum; in the cells tested it moved to perinuclear compartments on activation, and palmitoylation at the Golgi was essential for activation (Mukai et al., 2016). That is intracellular trafficking, not release of STING as a circulating messenger.\n\nThe consequence depends on the cell. Host STING was needed for spontaneous CD8 T-cell priming against tumours in mice (Woo et al., 2014). In chromosomally unstable tumour models, ruptured micronuclei spilled DNA into the cytosol and activated cGAS and STING, and continuing chromosome segregation errors promoted invasion and metastasis in a STING-dependent manner (Bakhoum et al., 2018). A later study reported interferon tachyphylaxis and an endoplasmic reticulum stress response downstream of chronic STING activation in such cells, and an association of chromosomal instability and cGAS activation in micronuclei with immune suppression and metastasis in human triple-negative breast cancer (Li et al., 2023). An interferon RNA signal in a tumour sample cannot identify the producing cell or the sensor behind it, and acute and repeated stimulation can differ, which is not a rule that short stimulation helps and long stimulation harms.",
    analogy: "A smoke detector is a limited analogy: cGAS senses DNA and STING carries a downstream signal. Detecting a signal does not show that useful antitumour immunity followed.",
    nodes: [
      { id: "dmg", label: "Radiation, chemo, ADC payload", x: 50, y: 5 },
      { id: "dna", label: "Cytosolic dsDNA / micronuclei", x: 50, y: 22 },
      { id: "cgas", label: "cGAS", x: 50, y: 38 },
      { id: "cgamp", label: "cGAMP", x: 50, y: 52 },
      { id: "enpp1", label: "ENPP1", x: 85, y: 52 },
      { id: "sting", label: "STING", x: 50, y: 66 },
      { id: "tbk1", label: "TBK1 → IRF3 / NF-κB", x: 50, y: 80 },
      { id: "ifn", label: "Type I IFN, CXCL10 → T-cell recruitment", x: 50, y: 95 },
    ],
    edges: [
      { from: "dmg", to: "dna" }, { from: "dna", to: "cgas" }, { from: "cgas", to: "cgamp" }, { from: "enpp1", to: "cgamp", type: "inhibits" }, { from: "cgamp", to: "sting" }, { from: "sting", to: "tbk1" }, { from: "tbk1", to: "ifn" },
    ],
    interventions: ["Radiotherapy (especially hypofractionated) + checkpoint inhibitors", "PARP inhibitor + PD-1 combinations", "STING agonists (intratumoural, systemic, antibody-conjugated)", "ENPP1 inhibitors", "TOP1-payload ADCs + IO (ASCENT-04, EV-302 analogues)"],
    targets: ["parp", "pd1"], technologies: ["sbrt", "sting-agonist", "immune-stimulating-adc", "parp-inhibitor", "adc"], terms: ["abscopal-effect", "immunogenic-cell-death"], links: [
  {
    "label": "Wikipedia",
    "url": "https://en.wikipedia.org/wiki/Stimulator_of_interferon_genes"
  },
  {
    "label": "Cyclic GMP-AMP Synthase Is a Cytosolic DNA Sensor That Activates the Type I Interferon Pathway.",
    "url": "https://doi.org/10.1126/science.1232458"
  },
  {
    "label": "Activation of STING requires palmitoylation at the Golgi.",
    "url": "https://doi.org/10.1038/ncomms11932"
  },
  {
    "label": "STING-Dependent Cytosolic DNA Sensing Mediates Innate Immune Recognition of Immunogenic Tumors.",
    "url": "https://doi.org/10.1016/j.immuni.2014.10.017"
  },
  {
    "label": "Chromosomal instability drives metastasis through a cytosolic DNA response.",
    "url": "https://doi.org/10.1038/nature25432"
  },
  {
    "label": "Non-cell-autonomous cancer progression from chromosomal instability.",
    "url": "https://doi.org/10.1038/s41586-023-06464-z"
  },
  {
    "label": "Vanpouille-Box et al.: TREX1, experimental radiation dose and immune sensing (2017)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/28598415/"
  },
  {
    "label": "Cryo-EM structures of STING reveal its mechanism of activation by cyclic GMP-AMP.",
    "url": "https://doi.org/10.1038/s41586-019-0998-5"
  }
],

"asOf": "2026-11-12",
"related": [
  "pattern-recognition-damps-and-pamps"
],

  "notes": [
  "Vanpouille-Box's 2017 experiments found that sufficiently high single radiation doses induced the DNA-degrading enzyme TREX1, reducing cytosolic DNA and interferon signalling. The threshold sufficient to clear cytosolic DNA varied from twelve to eighteen gray across the tested mouse and human carcinoma cell lines; a patient-derived lung-cancer xenograft was also examined. The work connected repeated lower-dose irradiation, type I interferon and dendritic-cell-dependent T-cell effects in defined models with checkpoint blockade. It does not supply a universal human dose ceiling, show that more physical injury always gives more useful immunity or select an individual radiation schedule.",
  "A cell cutaway is a qualitative example, not evidence about a particular patient, immune subtype or molecule count. A cGAMP symbol is not an atomic structure or DNA changing into a messenger. The cytosolic sensing experiments do not establish that all cGAS is confined to that compartment. The ligand-binding face and the trafficking route are separate parts of this mechanism. Shang et al. (2019) describe STING as an endoplasmic-reticulum membrane protein with four membrane-spanning helices and a cytoplasmic ligand-binding domain; their full-length structures include human and chicken STING. cGAMP reaches that cytosolic domain rather than an ER or Golgi lumen. A simplified stem or repeated molecule icon in a diagram does not depict the full structure, count molecules or show secretion. An arrow toward a nuclear gene response represents intervening signals, not physical delivery of STING or cGAMP into the nucleus. Trafficking is also distinct from a measured response: Mukai et al.'s C88/91S mutant still moved from ER to Golgi after DMXAA stimulation but failed to induce the measured downstream genes in their cell model. Thus, localization, ligand sensing and gene output need separate evidence."
],
}),
  p({
    id: "er-signaling", name: "Oestrogen receptor signalling", wikipedia: W("Estrogen_receptor"),
    tldr: "In hormone-positive breast cancer, oestrogen binds its receptor, which switches on genes that make the cell divide. Every endocrine therapy cuts this chain somewhere.",
    summary: "Aromatase converts androgens to oestradiol (in ovaries pre-menopause, fat and tumour post-menopause). Oestradiol binds ERα (ESR1), which dimerises, recruits co-activators, and drives transcription of cyclin D1, MYC, PGR, and growth factors, activating CDK4/6 and cross-talking with PI3K and HER2. Tamoxifen (SERM) competes; aromatase inhibitors deplete ligand; fulvestrant and oral SERDs degrade ER; vepdegestrant (PROTAC) degrades it via cereblon. Resistance: ESR1 ligand-binding-domain mutations (ligand-independent, ~30% after AI), cyclin D1/CDK4 amplification, PI3K activation, lineage switch.",
    analogy: "A key (oestrogen) turns a lock (ER) that opens a gate to the division machinery. Aromatase inhibitors stop making keys, tamoxifen jams a fake key in the lock, SERDs and PROTACs remove the lock from the door, and ESR1 mutations are a lock that opens without any key.",
    nodes: [
      { id: "andro", label: "Androgens", x: 20, y: 8 },
      { id: "arom", label: "Aromatase", x: 20, y: 25 },
      { id: "e2", label: "Oestradiol", x: 20, y: 42 },
      { id: "er", label: "ERα (ESR1)", x: 50, y: 42, targetId: "estrogen-receptor" },
      { id: "esr1mut", label: "ESR1 Y537S / D538G", x: 80, y: 25 },
      { id: "coact", label: "Co-activators, FOXA1", x: 80, y: 55 },
      { id: "ccnd1", label: "Cyclin D1, MYC, PGR", x: 50, y: 65 },
      { id: "cdk", label: "CDK4/6", x: 50, y: 82, targetId: "cdk4-6" },
      { id: "prol", label: "Proliferation", x: 50, y: 97 },
    ],
    edges: [
      { from: "andro", to: "arom" }, { from: "arom", to: "e2" }, { from: "e2", to: "er" }, { from: "esr1mut", to: "er" }, { from: "coact", to: "er" }, { from: "er", to: "ccnd1" }, { from: "ccnd1", to: "cdk" }, { from: "cdk", to: "prol" },
    ],
    interventions: ["Aromatase inhibitors (letrozole, anastrozole, exemestane) ± ovarian suppression", "SERMs (tamoxifen)", "SERDs: fulvestrant, elacestrant, imlunestrant, camizestrant", "PROTAC degrader vepdegestrant (2026)", "CDK4/6 inhibitors downstream; PI3K/AKT inhibitors for cross-talk"],
    targets: ["estrogen-receptor", "cdk4-6", "pik3ca"], drugs: ["vepdegestrant", "elacestrant", "palbociclib", "ribociclib", "abemaciclib"], technologies: ["endocrine-therapy", "protac-degrader", "cdk46-inhibitor"], cancers: ["breast-hr-positive"], links: [{ label: "Wikipedia", url: W("Estrogen_receptor") }],
  }),
  p({
    id: "ar-signaling", name: "Androgen receptor signalling", wikipedia: W("Androgen_receptor"),
    tldr: "Androgen receptor signalling is prostate cancer's engine. Testosterone becomes DHT, binds the androgen receptor, and drives growth genes. Castration removes the fuel; newer pills block the receptor or the enzyme that makes fuel inside the tumour.",
    summary: "Testicular testosterone (and adrenal precursors converted intratumourally via CYP17A1) is reduced to DHT by 5α-reductase and binds AR, which translocates to the nucleus and drives PSA, TMPRSS2-ERG, and proliferation genes. GnRH agonists/antagonists shut testicular production; abiraterone blocks CYP17A1; enzalutamide, apalutamide, darolutamide block AR. Castration resistance arises via AR amplification, ligand-binding mutations, splice variants (AR-V7 lacks the ligand domain), glucocorticoid receptor substitution, and lineage plasticity to neuroendocrine phenotype.",
    analogy: "Same key-and-lock idea as oestrogen: castration stops making keys, abiraterone shuts the tumour's own key factory, enzalutamide blocks the lock. AR-V7 is a lock with no keyhole that is permanently open.",
    nodes: [
      { id: "gnrh", label: "GnRH → LH → testis", x: 20, y: 8 },
      { id: "testo", label: "Testosterone", x: 20, y: 28 },
      { id: "cyp17", label: "CYP17A1 (adrenal/intratumoural)", x: 65, y: 15 },
      { id: "dht", label: "DHT", x: 40, y: 45 },
      { id: "ar", label: "Androgen receptor", x: 40, y: 62, targetId: "androgen-receptor" },
      { id: "arv7", label: "AR-V7 / amplification", x: 80, y: 55 },
      { id: "genes", label: "PSA, TMPRSS2-ERG, growth genes", x: 40, y: 80 },
      { id: "prol", label: "Proliferation", x: 40, y: 96 },
    ],
    edges: [
      { from: "gnrh", to: "testo" }, { from: "cyp17", to: "testo" }, { from: "testo", to: "dht" }, { from: "dht", to: "ar" }, { from: "arv7", to: "ar" }, { from: "ar", to: "genes" }, { from: "genes", to: "prol" },
    ],
    interventions: ["GnRH agonists/antagonists (leuprolide, relugolix)", "CYP17A1 inhibitor abiraterone", "AR antagonists enzalutamide, apalutamide, darolutamide", "PARP inhibitors + ARPI in HRR-mutant disease; capivasertib + abiraterone in PTEN-deficient", "AR degraders, N-terminal domain inhibitors (trials)"],
    targets: ["androgen-receptor", "parp", "akt", "psma"], drugs: ["capivasertib", "olaparib", "talazoparib", "niraparib"], technologies: ["androgen-deprivation"], cancers: ["prostate"], links: [{ label: "Wikipedia", url: W("Androgen_receptor") }],
  }),
  p({
    id: "apoptosis-bcl2", name: "Intrinsic apoptosis (BCL-2 family)", wikipedia: W("Bcl-2_family"),
    tldr: "Intrinsic apoptosis is the cell's self-destruct switch. BCL-2 holds it shut; BAX and BAK pull it open. Venetoclax pries BCL-2 off so the switch can fire.",
    summary: "Stress signals induce BH3-only proteins (BIM, PUMA, NOXA, BAD) that either inhibit anti-apoptotic BCL-2, BCL-XL, MCL-1 or directly activate BAX/BAK, which permeabilise the mitochondrial outer membrane, releasing cytochrome c to activate caspase-9 and executioner caspases. Cancers overexpress BCL-2 (t(14;18) in follicular lymphoma; CLL), MCL-1 (myeloma, AML), or BCL-XL (solid tumours, platelets). Venetoclax (BCL-2) transformed CLL and AML; MCL-1 inhibitors have cardiac toxicity; BCL-XL degraders and platelet-sparing PROTACs are in development.",
    analogy: "A dam (mitochondrial membrane) held by guards (BCL-2, MCL-1) against demolition crews (BAX/BAK). Cancer hires extra guards. Venetoclax fires the BCL-2 guards, and the dam breaks.",
    nodes: [
      { id: "stress", label: "DNA damage, oncogene stress, p53", x: 50, y: 5 },
      { id: "bh3", label: "BH3-only (BIM, PUMA, NOXA)", x: 50, y: 22 },
      { id: "bcl2", label: "BCL-2 / BCL-XL / MCL-1", x: 20, y: 42, targetId: "bcl2" },
      { id: "bax", label: "BAX / BAK", x: 65, y: 45 },
      { id: "momp", label: "Mitochondrial permeabilisation", x: 65, y: 62 },
      { id: "cytc", label: "Cytochrome c → caspase-9", x: 65, y: 78 },
      { id: "casp", label: "Caspase-3/7 → apoptosis", x: 65, y: 95 },
    ],
    edges: [
      { from: "stress", to: "bh3" }, { from: "bh3", to: "bcl2", type: "inhibits" }, { from: "bh3", to: "bax" }, { from: "bcl2", to: "bax", type: "inhibits" }, { from: "bax", to: "momp" }, { from: "momp", to: "cytc" }, { from: "cytc", to: "casp" },
    ],
    interventions: ["Venetoclax (BCL-2) in CLL, AML, mantle cell lymphoma", "Next-generation BCL-2 inhibitors sonrotoclax, lisaftoclax", "MCL-1 inhibitors (limited by cardiotoxicity)", "BCL-XL PROTACs sparing platelets", "Combinations with hypomethylating agents, BTK inhibitors, menin inhibitors"],
    targets: ["bcl2", "tp53", "menin", "bim", "bax"], drugs: ["venetoclax"], cancers: ["cll", "aml", "dlbcl"], links: [{ label: "Wikipedia", url: W("Bcl-2_family") }],
  }),
  p({
    id: "vegf-angiogenesis", name: "VEGF angiogenesis", wikipedia: W("Angiogenesis"),
    tldr: "How tumours grow their own blood supply. Low oxygen makes cells release VEGF, which tells blood-vessel cells to sprout toward the tumour.",
    summary: "Hypoxia stabilises HIF-1α/HIF-2α, which induce VEGF-A. VEGF-A binds VEGFR2 on endothelial cells → PLCγ/PKC/MAPK and PI3K/AKT → proliferation, migration, and permeability. Tumour vessels are chaotic and leaky, causing hypoxia and impaired drug and immune-cell delivery. Bevacizumab neutralises VEGF-A; VEGFR TKIs (axitinib, cabozantinib, lenvatinib) block the receptor; 'vascular normalisation' at moderate doses improves immune infiltration, the rationale for IO-VEGF combinations and PD-1×VEGF bispecifics. VEGF also suppresses dendritic cell maturation and expands Tregs.",
    analogy: "A growing town (tumour) that keeps sending out road-building orders (VEGF). Anti-angiogenic drugs cancel the orders; at the right dose the roads that remain are straighter and better, so police (immune cells) and supplies (drugs) get in.",
    nodes: [
      { id: "hyp", label: "Hypoxia", x: 50, y: 5 },
      { id: "hif", label: "HIF-1α / HIF-2α", x: 50, y: 22, targetId: "hif2a" },
      { id: "vegf", label: "VEGF-A", x: 50, y: 40, targetId: "vegf" },
      { id: "vegfr", label: "VEGFR2 (endothelium)", x: 50, y: 58 },
      { id: "sig", label: "PLCγ / MAPK / PI3K", x: 50, y: 74 },
      { id: "ang", label: "Angiogenesis, permeability", x: 25, y: 92 },
      { id: "imm", label: "Immune suppression (DC, Treg)", x: 75, y: 92 },
    ],
    edges: [
      { from: "hyp", to: "hif" }, { from: "hif", to: "vegf" }, { from: "vegf", to: "vegfr" }, { from: "vegfr", to: "sig" }, { from: "sig", to: "ang" }, { from: "vegf", to: "imm" },
    ],
    interventions: ["Bevacizumab, ramucirumab (antibodies)", "VEGFR TKIs: axitinib, cabozantinib, lenvatinib, sunitinib", "IO + VEGF combinations in RCC, HCC, endometrial cancer", "PD-1×VEGF bispecifics: ivonescimab and successors", "HIF-2α inhibitor belzutifan upstream in VHL-deficient RCC"],
    targets: ["vegf", "hif2a", "pd1"], drugs: ["ivonescimab", "belzutifan", "atezolizumab"], technologies: ["antiangiogenic"], cancers: ["rcc", "hcc", "colorectal", "nsclc"], links: [{ label: "Wikipedia", url: W("Angiogenesis") }],
  }),
  p({
    id: "hif-vhl", name: "VHL / HIF oxygen sensing", wikipedia: W("Hypoxia-inducible_factor"),
    tldr: "The VHL/HIF pathway is how cells sense oxygen (the 2019 Nobel Prize). VHL destroys HIF when oxygen is present. Kidney cancers lose VHL, so HIF-2α is permanently on and drives blood vessel growth and proliferation.",
    summary: "In normoxia, prolyl hydroxylases (PHD) hydroxylate HIF-α, allowing the VHL E3 ligase to ubiquitinate it for proteasomal degradation. In hypoxia (or with VHL loss in ~90% of clear-cell RCC), HIF-α accumulates, dimerises with HIF-1β (ARNT), and transcribes VEGF, PDGF, GLUT1, CAIX, cyclin D1, and EPO. HIF-2α is the oncogenic paralogue in RCC; belzutifan blocks its dimerisation. CAIX is a PET and radioligand target (89Zr-girentuximab).",
    analogy: "VHL is the shredder that destroys the 'we are suffocating' memo whenever there is oxygen around. Kidney cancer breaks the shredder, so the memo piles up and the cell keeps ordering new blood vessels and sugar.",
    nodes: [
      { id: "o2", label: "Oxygen", x: 20, y: 8 },
      { id: "phd", label: "PHD hydroxylases", x: 20, y: 28 },
      { id: "vhl", label: "VHL E3 ligase", x: 20, y: 48 },
      { id: "hif", label: "HIF-2α", x: 55, y: 48, targetId: "hif2a" },
      { id: "arnt", label: "HIF-1β (ARNT)", x: 85, y: 35 },
      { id: "genes", label: "VEGF, CAIX, GLUT1, cyclin D1", x: 55, y: 72, targetId: "vegf" },
      { id: "out", label: "Angiogenesis, glycolysis, growth", x: 55, y: 92 },
    ],
    edges: [
      { from: "o2", to: "phd" }, { from: "phd", to: "vhl" }, { from: "vhl", to: "hif", type: "inhibits" }, { from: "arnt", to: "hif" }, { from: "hif", to: "genes" }, { from: "genes", to: "out" },
    ],
    interventions: ["Belzutifan (HIF-2α) in VHL disease and RCC, adjuvant with pembrolizumab (2026)", "VEGF-directed therapy downstream", "CAIX-targeted imaging (89Zr-girentuximab) and radioligands in development"],
    targets: ["hif2a", "vegf", "hif1a"], drugs: ["belzutifan"], cancers: ["rcc"], links: [{ label: "Wikipedia", url: W("Hypoxia-inducible_factor") }],
  }),
  p({
    id: "wnt", name: "Wnt / β-catenin", wikipedia: W("Wnt_signaling_pathway"),
    tldr: "Canonical Wnt signalling regulates beta-catenin and gene activity. Its output, dependence on a Wnt ligand and effects on cell growth are separate questions.",
    summary: "Canonical pathway output, dependence on secreted Wnt, growth dependence and clinical response are separate claims. Nuclear beta-catenin can reflect pathway signaling, whereas total beta-catenin also includes adhesion functions. Lower AXIN2 RNA supports an output effect with suitable controls, not selective killing or patient benefit. Wnt routes that do not use beta-catenin are outside this canonical readout.\n\nCanonical Wnt uses Frizzled with LRP5/6 co-receptor machinery. Without an effective signal, the Axin/APC-organized destruction machinery and sequential kinase steps promote beta-catenin degradation; signaling can change that control and allow nuclear regulation with partners. PORCN supplies a lipid modification required for proper Wnt secretion in the studied systems. Blocking that upstream step need not overcome a downstream escape from destruction control.\n\nTwo fictional cultures have nuclear beta-catenin. Secretion blockade reduces the nuclear signal in culture A but not in culture B, where downstream bypass is stipulated. A supports a ligand-dependent hypothesis; B illustrates how an upstream block can leave a downstream output intact. The symbols represent qualitative readouts, not protein counts or a real drug dataset. Neither pattern alone establishes selective killing; measure viability and control intervention specificity.\n\nAssays can measure localization, AXIN2 RNA or a defined transcriptional reporter, before and after a specified perturbation. Preservation, composition, global transcription effects, model validation and tissue consumption matter; there is no universal Wnt-high treatment cutoff. In Rodon's phase 1 WNT974 study of 94 people with advanced solid tumors, AXIN2 fell in many paired biopsies while no RECIST responses were observed. Target-related output and tumor response must therefore be reported separately, alongside safety rather than a claim of demonstrated benefit.",
    analogy: "β-catenin is a messenger constantly being shredded by a committee (APC and friends). A Wnt signal tells the committee to stand down. Colorectal cancer fires the committee (APC loss), so the messenger runs unchecked into the nucleus.",
    nodes: [
      { id: "wnt", label: "Wnt ligand", x: 20, y: 8 },
      { id: "fzd", label: "Frizzled / LRP5/6", x: 20, y: 26 },
      { id: "rnf43", label: "RNF43 / RSPO", x: 60, y: 12 },
      { id: "dc", label: "Destruction complex (APC, AXIN, GSK3β)", x: 55, y: 45 },
      { id: "bcat", label: "β-catenin", x: 55, y: 65 },
      { id: "tcf", label: "TCF/LEF", x: 55, y: 82 },
      { id: "genes", label: "MYC, cyclin D1, LGR5", x: 55, y: 97 },
    ],
    edges: [
      { from: "wnt", to: "fzd" }, { from: "rnf43", to: "fzd", type: "inhibits" }, { from: "fzd", to: "dc", type: "inhibits" }, { from: "dc", to: "bcat", type: "inhibits" }, { from: "bcat", to: "tcf" }, { from: "tcf", to: "genes" },
    ],
    interventions: ["Porcupine inhibitors (RSPO-fusion / RNF43-mutant tumours, trials)", "Gamma-secretase inhibitor nirogacestat in desmoid tumours (approved 2023)", "Tankyrase inhibitors (preclinical/early)", "Indirect: chemoprevention with aspirin/COX-2 in Lynch and FAP"],
    targets: ["gpc3"], cancers: ["colorectal", "hcc", "endometrial"], technologies: ["chemoprevention"], links: [
  {
    "label": "Wikipedia",
    "url": "https://en.wikipedia.org/wiki/Wnt_signaling_pathway"
  },
  {
    "label": "Phase 1 study of single-agent WNT974, a first-in-class Porcupine inhibitor, in patients with advanced solid tumours. (primary abstract; 2021)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/33941878/"
  },
  {
    "label": "LDL-receptor-related proteins in Wnt signal transduction. (2000; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/11029007/"
  },
  {
    "label": "Control of beta-catenin phosphorylation/degradation by a dual-kinase mechanism. (2002; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/11955436/"
  },
  {
    "label": "Wnt signaling controls the phosphorylation status of beta-catenin. (2002; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/11834740/"
  },
  {
    "label": "Monounsaturated fatty acid modification of Wnt protein: its role in Wnt secretion. (2006; primary evidence)",
    "url": "https://pubmed.ncbi.nlm.nih.gov/17141155/"
  },

  {"label":"Inactivating mutations of RNF43 confer Wnt dependency in pancreatic ductal adenocarcinoma (2013)","url":"https://pubmed.ncbi.nlm.nih.gov/23847203/"},
  {"label":"Activation of beta-catenin-Tcf signaling in colon cancer by mutations in beta-catenin or APC (1997)","url":"https://pubmed.ncbi.nlm.nih.gov/9065402/"},{"label":"Gong et al., LDL receptor-related protein 5 affects bone accrual and eye development (Cell 2001)","url":"https://pubmed.ncbi.nlm.nih.gov/11719191/"},
      {"label":"UniProt Q9H9Z2: reviewed human LIN28A RNA-binding function","url":"https://www.uniprot.org/uniprotkb/Q9H9Z2/entry"},
],

"asOf": "2026-11-14",

  "notes": ["Jiang 2013 screened 39 pancreatic cancer lines: the lines sensitive to the tested PORCN inhibitor carried inactivating RNF43 changes. This does not mean every RNF43 variant predicts sensitivity. The reported RNF43-loss models depended on secreted Wnt, whereas a downstream escape from beta-catenin destruction can maintain output despite blocking ligand preparation upstream. Morin's colorectal work linked stabilising beta-catenin changes to this distinction. In a fictional nuclear-beta-catenin culture with such a bypass stipulated, an upstream PORCN block is not expected to remove that particular output. Actual engagement, output and growth still need testing; pathway position is a mechanistic hypothesis, not proof that a drug has no effect through any route.","Rodon's phase 1 WNT974 study treated 94 people with advanced solid tumours. AXIN2 RNA decreased in 94 per cent of 52 paired skin-biopsy comparisons and 74 per cent of 35 paired tumour-biopsy comparisons; no RECIST responses were observed. These denominators are paired-sample groups, not response fractions out of all 94 participants. A downstream output change supports a pharmacodynamic effect without directly measuring receptor occupancy, selective growth dependence or tumour shrinkage. Dysgeusia occurred in 50 per cent, illustrating that normal-tissue effects also matter. This trial does not justify transferring a target-output change to benefit or a treatment recommendation.",
      "Normal bone also uses Wnt-related signalling. Gong and colleagues linked LRP5 mutations to osteoporosis-pseudoglioma syndrome, found reduced bone mass in carriers, detected LRP5 in osteoblasts and demonstrated canonical Wnt signalling through it in culture. A mutant secreted LRP5 construct reduced bone thickness in mouse calvarial explants. These genetic and experimental findings concern bone accrual; they do not estimate the fracture risk of every Wnt inhibitor. In the WNT974 trial, the authors considered dysgeusia likely to result from on-target Wnt inhibition, but a maximum tolerated dose was not established. Safety findings, pathway-output changes and antitumour benefit remain distinct.",
      "LIN28A is an RNA-binding regulator of microRNA processing and translation, as described in its reviewed human UniProt entry. It is not a Wnt ligand or Frizzled receptor. A list containing these different gene products does not establish coordinated activity or their presence in one genetic clone. Assign an intercellular signal to its sender and receiver; shared malignant ancestry is a separate claim."],
}),
  p({
    asOf:"2026-11-08", notes:["Use multiple cellular properties, suitable spatial attribution and, when testing a transition, time or lineage evidence. Bulk mesenchymal RNA can reflect nonmalignant stromal cells. Mouse lineage-tracing experiments that examined metastasis and chemotherapy resistance support conclusions within their reporter/model settings; an EMT label alone does not establish sensitivity or select treatment."],
    id: "emt", related: ["theories-of-cancer","cancer-stem-cell-theory","cell-lineage-and-state","epithelium-and-stroma","cell-composition-confound"], name: "Epithelial-mesenchymal transition & drug efflux", keyPapers: ["paper-lamouille-emt-molecular-mechanisms-nrmcb-2014"], wikipedia: W("Epithelial–mesenchymal_transition"),
    tldr: "Epithelial cells can change a coordinated set of properties, sometimes entering intermediate states. The consequences depend on the cells and the experimental or clinical context.",
    summary: "Epithelial-mesenchymal transition describes coordinated changes in cellular organization and programs, occurring in development, repair and disease. It is not a binary switch defined by one marker. Primary skin and mammary tumor studies identified intermediate epithelial/mesenchymal states with differing properties. Associations with migration, stem-like features, immune effects or drug resistance require context-specific evidence; they should not all be assigned automatically to every mesenchymal signal.",
    analogy: "A brick in a wall (epithelial cell) turning into a nomad: it lets go of its neighbours, packs pumps to spit out poison, and puts on camouflage. The wall-brick was easy to hit; the nomad is not.",
    nodes: [
      { id: "tgf", label: "TGF-β, Wnt, Notch, hypoxia", x: 50, y: 5 },
      { id: "tf", label: "ZEB1/2, SNAIL, TWIST", x: 50, y: 25 },
      { id: "ecad", label: "E-cadherin, claudins", x: 20, y: 48 },
      { id: "vim", label: "Vimentin, N-cadherin, MMPs", x: 80, y: 48 },
      { id: "abc", label: "ABCB1 / ABCG2 efflux", x: 20, y: 72 },
      { id: "stem", label: "Stemness, apoptosis resistance", x: 50, y: 72 },
      { id: "imm", label: "Immune exclusion", x: 80, y: 72 },
      { id: "out", label: "Invasion, metastasis, drug resistance", x: 50, y: 95 },
    ],
    edges: [
      { from: "tgf", to: "tf" }, { from: "tf", to: "ecad", type: "inhibits" }, { from: "tf", to: "vim" }, { from: "tf", to: "abc" }, { from: "tf", to: "stem" }, { from: "tf", to: "imm" }, { from: "vim", to: "out" }, { from: "abc", to: "out" }, { from: "stem", to: "out" },
    ],
    interventions: ["No approved direct EMT inhibitor", "Payloads with low efflux susceptibility (sac-TMT's belotecan derivative claims this) and radiation (efflux-independent)", "TGF-β pathway blockade (mostly failed so far)", "Ferroptosis inducers for mesenchymal-state cells (preclinical)", "Immune approaches to overcome exclusion (STING, radiation)"],
    targets: ["trop2"], technologies: ["adc", "radioligand-therapy", "single-cell-spatial"], cancers: ["tnbc", "nsclc"], terms: ["efflux-pump", "resistance"], links: [{"label":"Wikipedia","url":"https://en.wikipedia.org/wiki/Epithelial–mesenchymal_transition"},{"label":"Guidelines and definitions for research on epithelial-mesenchymal transition.","url":"https://pubmed.ncbi.nlm.nih.gov/32300252/"},{"label":"Identification of the tumour transition states occurring during EMT.","url":"https://pubmed.ncbi.nlm.nih.gov/29670281/"},{"label":"Epithelial-to-mesenchymal transition is not required for lung metastasis but contributes to chemoresistance.","url":"https://pubmed.ncbi.nlm.nih.gov/26560033/"}],
  }),
  p({
    id: "bcr-signalling", name: "B-cell receptor / BTK signalling (to NF-κB)", wikipedia: W("B-cell_receptor"),
    tldr: "The B-cell receptor is the survival switch of B cells. Signals from it pass through BTK to free NF-kappa-B, which keeps the cell alive. B-cell cancers hold it on; BTK inhibitors, proteasome inhibitors and lenalidomide each cut the line at a different point.",
    summary: "Antigen binding to the B-cell receptor activates SYK and BTK, then PLCγ2 and PKCβ, which assemble the CARD11-BCL10-MALT1 complex and activate the IKK kinases. IKK phosphorylates IκB, the protein that holds NF-κB (p65/p50) in the cytoplasm; IκB is ubiquitinated and destroyed by the proteasome, and NF-κB enters the nucleus to switch on BCL2, BCL-XL, IL-6, IL-10 and cyclin D. Toll-like receptors feed the same hub through MYD88 (MYD88 L265P in Waldenström macroglobulinaemia and ABC-type DLBCL), and BAFF and CD40 signals activate the alternative (NIK-dependent) branch, which matters in multiple myeloma. Activated B-cell DLBCL, chronic lymphocytic leukaemia, mantle cell lymphoma and Waldenström macroglobulinaemia depend on this circuit. Ibrutinib and the later BTK inhibitors (acalabrutinib, zanubrutinib, pirtobrutinib) block the receptor arm; bortezomib and carfilzomib stop the proteasome from destroying IκB; lenalidomide and its successors degrade IKZF1/3 and cut IRF4-driven NF-κB output in myeloma and ABC-DLBCL. Resistance comes from BTK C481S mutations, PLCγ2 mutations and CARD11 or MYD88 lesions downstream of BTK.",
    analogy: "A guard (IκB) holds a prisoner (NF-kappa-B) who, once free, orders the cell to survive. The B-cell receptor sends a runner (BTK) to hand the guard to the shredder (proteasome). BTK inhibitors stop the runner, proteasome inhibitors jam the shredder, and lenalidomide removes the clerks (IKZF1/3) who file the survival orders.",
    nodes: [
      { id: "bcr", label: "B-cell receptor / antigen", x: 30, y: 5 },
      { id: "tlr", label: "TLR → MYD88 (L265P)", x: 70, y: 5 },
      { id: "btk", label: "SYK → BTK → PLCγ2", x: 30, y: 24 },
      { id: "cbm", label: "CARD11 / BCL10 / MALT1", x: 50, y: 42 },
      { id: "ikk", label: "IKK complex", x: 50, y: 58 },
      { id: "ikb", label: "IκB (destroyed by proteasome)", x: 18, y: 74 },
      { id: "nfkb", label: "NF-κB (p65 / p50)", x: 50, y: 74 },
      { id: "irf4", label: "IRF4 / IKZF1-3 (lenalidomide)", x: 82, y: 74 },
      { id: "out", label: "BCL2, IL-6, IL-10, cyclin D → survival", x: 50, y: 95, targetId: "bcl2" },
    ],
    edges: [
      { from: "bcr", to: "btk" }, { from: "btk", to: "cbm" }, { from: "tlr", to: "cbm" }, { from: "cbm", to: "ikk" }, { from: "ikk", to: "ikb", type: "inhibits" }, { from: "ikb", to: "nfkb", type: "inhibits" }, { from: "nfkb", to: "out" }, { from: "irf4", to: "nfkb" }, { from: "nfkb", to: "irf4" },
    ],
    interventions: ["Covalent BTK inhibitors ibrutinib, acalabrutinib, zanubrutinib; non-covalent pirtobrutinib after BTK C481S resistance; BTK degraders in trials", "Proteasome inhibitors bortezomib, carfilzomib and ixazomib block IκB degradation in multiple myeloma and mantle cell lymphoma", "Lenalidomide and the CELMoDs degrade IKZF1/3, cutting IRF4 and NF-κB output", "BCL2 inhibition (venetoclax) removes the main survival gene NF-κB switches on"],
    drugs: ["ibrutinib", "bortezomib", "lenalidomide", "venetoclax"], cancers: ["dlbcl", "cll", "mantle-cell-lymphoma", "waldenstrom", "multiple-myeloma"], targets: ["bcl2"], pathways: ["inflammation-nfkb", "apoptosis-bcl2"], links: [{ label: "Wikipedia", url: W("B-cell_receptor") }],
  }),
  p({
    id: "idh-2hg", name: "Mutant IDH / 2-hydroxyglutarate", wikipedia: W("Isocitrate_dehydrogenase"),
    tldr: "A single mutation in a metabolic enzyme (IDH1 or IDH2) makes cells pour out a molecule they should never make, 2-hydroxyglutarate. It jams the machinery that erases chemical marks on DNA and histones, so blood and brain cells get stuck before they mature. Pills that block the mutant enzyme let them mature again.",
    summary: "Wild-type IDH1 (cytoplasm) and IDH2 (mitochondria) convert isocitrate to α-ketoglutarate. Hotspot mutations (IDH1 R132, IDH2 R140/R172) give the enzyme a new activity: reducing α-ketoglutarate to the oncometabolite (R)-2-hydroxyglutarate, which reaches millimolar levels. 2-HG competitively inhibits α-ketoglutarate-dependent dioxygenases: the TET family of DNA demethylases (producing the CpG island hypermethylator phenotype, G-CIMP, in glioma and a TET2-like phenotype in AML), the JmjC histone demethylases and prolyl hydroxylases. The result is a block in differentiation rather than fast proliferation, which is why IDH-mutant gliomas are slow-growing and why the drugs work by differentiation. Mutant-selective inhibitors ivosidenib (IDH1), olutasidenib (IDH1), enasidenib (IDH2) and the brain-penetrant dual inhibitor vorasidenib are approved: ivosidenib in AML, cholangiocarcinoma and MDS; vorasidenib for grade 2 IDH-mutant glioma after the INDIGO trial. Differentiation syndrome is the class toxicity; resistance arises through second-site IDH mutations and switching from IDH1 to IDH2 (or back).",
    analogy: "A factory machine (IDH) that is supposed to make one part is bent so it makes a rogue part (2-HG) that gums up the erasers (TET, histone demethylases) which normally wipe old instructions off the blueprint. Cells cannot read the 'grow up' instructions and stay immature. The inhibitors straighten the machine; the erasers work again and the cells mature.",
    nodes: [
      { id: "idh", label: "Mutant IDH1 / IDH2 (R132, R140, R172)", x: 50, y: 5, targetId: "idh" },
      { id: "akg", label: "α-ketoglutarate", x: 22, y: 24 },
      { id: "hg", label: "2-hydroxyglutarate (oncometabolite)", x: 50, y: 30 },
      { id: "tet", label: "TET2 DNA demethylase", x: 22, y: 54 },
      { id: "kdm", label: "JmjC histone demethylases", x: 78, y: 54 },
      { id: "meth", label: "DNA and histone hypermethylation (G-CIMP)", x: 50, y: 74 },
      { id: "block", label: "Differentiation block → leukaemia, glioma", x: 50, y: 95 },
    ],
    edges: [
      { from: "idh", to: "hg" }, { from: "akg", to: "hg" }, { from: "hg", to: "tet", type: "inhibits" }, { from: "hg", to: "kdm", type: "inhibits" }, { from: "tet", to: "meth", type: "inhibits" }, { from: "kdm", to: "meth", type: "inhibits" }, { from: "meth", to: "block" },
    ],
    interventions: ["Ivosidenib (IDH1) for relapsed AML, first-line AML with azacitidine (AGILE), IDH1-mutant cholangiocarcinoma and MDS", "Olutasidenib (IDH1) and enasidenib (IDH2) for relapsed or refractory AML", "Vorasidenib (dual IDH1/2, brain-penetrant) for residual or recurrent grade 2 IDH-mutant astrocytoma and oligodendroglioma (INDIGO)", "Differentiation syndrome is the class toxicity; steroids and hydroxyurea manage it", "Combination with venetoclax and azacitidine, and with PARP inhibitors (2-HG induces a homologous-recombination defect), under study"],
    drugs: ["ivosidenib", "olutasidenib", "enasidenib", "vorasidenib"], cancers: ["aml", "glioblastoma", "cholangiocarcinoma", "mds"], targets: ["idh"], trials: ["indigo"], pathways: ["epigenetic-reprogramming"], links: [{ label: "Wikipedia", url: W("Isocitrate_dehydrogenase") }],
  }),
  p({
    id: "fgfr-signalling", name: "FGF / FGFR signalling", wikipedia: W("Fibroblast_growth_factor_receptor"),
    tldr: "Fibroblast growth factor receptors are growth antennas on the cell surface. Bladder cancer mutates FGFR3, bile duct cancer fuses FGFR2 to other genes, and stomach cancer overproduces FGFR2b; each has its own drug, and each brings a tell-tale side effect (high phosphate) because the same receptors control phosphate in the kidney.",
    summary: "Twenty-two FGF ligands bind four receptor tyrosine kinases (FGFR1-4) with heparan sulphate or, for the endocrine FGFs, with Klotho co-receptors. Dimerised receptors phosphorylate FRS2, which recruits GRB2/SOS to activate RAS-MAPK and GAB1 to activate PI3K-AKT; PLCγ and STAT branches add to the output. Oncogenic alterations: FGFR3 point mutations (S249C, Y373C) and FGFR3-TACC3 fusions in urothelial carcinoma (about 20% of advanced disease, more in upper tract); FGFR2 fusions and rearrangements in 10-15% of intrahepatic cholangiocarcinoma; FGFR2 amplification or FGFR2b overexpression in gastric cancer; FGFR1 amplification in squamous lung and luminal breast cancer. Erdafitinib (pan-FGFR) is approved for FGFR3-altered urothelial cancer after the THOR trial; pemigatinib and futibatinib (covalent, active against gatekeeper mutations) for FGFR2-fusion cholangiocarcinoma; bemarituzumab, an anti-FGFR2b antibody, is in phase 3 in gastric cancer. Hyperphosphataemia (FGF23-FGFR1 in the kidney), nail and skin changes and central serous retinopathy are class effects. Resistance arises through gatekeeper (V564) and molecular-brake mutations and through MAPK or PI3K bypass.",
    analogy: "Four aerials (FGFR1-4) tuned to growth-factor broadcasts. Bladder cancer bends an aerial so it hears a signal that is not there; bile duct cancer welds it to a foreign mast (fusion) that keeps it switched on. The inhibitors mute the aerial, but the same aerials manage phosphate in the kidney, so phosphate rises as the price.",
    nodes: [
      { id: "fgf", label: "FGF ligands (+ heparan sulphate / Klotho)", x: 50, y: 5 },
      { id: "fgfr", label: "FGFR1-4 (FGFR2 fusions, FGFR3 mutations)", x: 50, y: 24, targetId: "fgfr2" },
      { id: "frs2", label: "FRS2", x: 50, y: 42 },
      { id: "ras", label: "GRB2 / SOS → RAS → MAPK", x: 22, y: 62, targetId: "kras" },
      { id: "pi3k", label: "GAB1 → PI3K → AKT", x: 50, y: 62, targetId: "pik3ca" },
      { id: "plc", label: "PLCγ / STAT", x: 78, y: 62 },
      { id: "out", label: "Proliferation, survival, angiogenesis", x: 50, y: 88 },
      { id: "phos", label: "FGF23 → FGFR1 (kidney phosphate; drug side effect)", x: 84, y: 24 },
    ],
    edges: [
      { from: "fgf", to: "fgfr" }, { from: "fgfr", to: "frs2" }, { from: "frs2", to: "ras" }, { from: "frs2", to: "pi3k" }, { from: "fgfr", to: "plc" }, { from: "ras", to: "out" }, { from: "pi3k", to: "out" }, { from: "plc", to: "out" }, { from: "phos", to: "fgfr" },
    ],
    interventions: ["Erdafitinib for FGFR3-altered advanced urothelial cancer after platinum and PD-1/PD-L1 therapy (THOR)", "Pemigatinib and futibatinib for FGFR2-fusion cholangiocarcinoma; futibatinib's covalent binding keeps activity against gatekeeper mutations", "Bemarituzumab (anti-FGFR2b) with chemotherapy in FGFR2b-overexpressing gastric cancer (FORTITUDE-101)", "Phosphate binders and diet for hyperphosphataemia; eye examinations for central serous retinopathy", "Selective FGFR2 and FGFR3 inhibitors under development to widen the therapeutic window"],
    drugs: ["erdafitinib", "pemigatinib", "futibatinib", "bemarituzumab"], cancers: ["urothelial", "cholangiocarcinoma", "gastric"], targets: ["fgfr2", "kras", "pik3ca"], pathways: ["ras-mapk", "pi3k-akt-mtor"], links: [{ label: "Wikipedia", url: W("Fibroblast_growth_factor_receptor") }],
  }),
  p({
    id: "menin-kmt2a", name: "Menin / KMT2A (HOXA9-MEIS1 axis)", wikipedia: W("KMT2A"),
    tldr: "In some leukaemias a broken chromatin protein (KMT2A, once called MLL) or a mutant NPM1 keeps embryonic growth genes (HOXA9, MEIS1) switched on, so blood cells never mature. Both need a partner called menin to stay on the DNA. Menin inhibitors pull the plug and the cells mature; the first was approved in 2024.",
    summary: "KMT2A (MLL1) is a histone H3K4 methyltransferase that, fused to one of more than 80 partner genes by chromosomal translocation, becomes a leukaemia driver in infant ALL and in about 10% of adult AML (often therapy-related). The fusion protein is tethered to chromatin through menin (MEN1) and LEDGF, and recruits DOT1L (H3K79 methylation) to keep HOXA9 and MEIS1 transcribed; these homeobox genes hold the cell in a stem-like, undifferentiated state. Mutant NPM1 (about 30% of adult AML), mislocalised to the cytoplasm, drives the same HOX programme and is equally menin-dependent. Small molecules that occupy the KMT2A-binding pocket of menin (revumenib, ziftomenib, bleximenib, enzomenib) release the complex from chromatin, HOXA9 and MEIS1 fall, and the blasts differentiate. Revumenib was approved in 2024 for relapsed or refractory KMT2A-rearranged acute leukaemia (AUGMENT-101) and ziftomenib in 2025 for NPM1-mutant AML (KOMET-001). Differentiation syndrome and QT prolongation are the class toxicities; acquired MEN1 mutations at the drug-binding site are the resistance mechanism.",
    analogy: "Two hands are needed to hold a switch down: KMT2A (or mutant NPM1) is one hand and menin is the other. As long as both hold, the 'stay immature' genes stay on. Menin inhibitors slip a wedge under menin's hand, the switch springs up and the leukaemia cells finish growing up into normal blood cells.",
    nodes: [
      { id: "kmt2a", label: "KMT2A fusion (MLL-r)", x: 25, y: 5 },
      { id: "npm1", label: "Mutant NPM1 (cytoplasmic)", x: 75, y: 5 },
      { id: "menin", label: "Menin (MEN1) + LEDGF", x: 50, y: 28, targetId: "menin" },
      { id: "dot1l", label: "DOT1L (H3K79me)", x: 82, y: 46 },
      { id: "chrom", label: "Complex bound at chromatin", x: 50, y: 48 },
      { id: "hox", label: "HOXA9 / MEIS1 transcription", x: 50, y: 70 },
      { id: "flt3", label: "FLT3 (co-mutated; co-target)", x: 18, y: 70, targetId: "flt3" },
      { id: "out", label: "Differentiation block → acute leukaemia", x: 50, y: 93 },
    ],
    edges: [
      { from: "kmt2a", to: "menin" }, { from: "npm1", to: "menin" }, { from: "menin", to: "chrom" }, { from: "dot1l", to: "chrom" }, { from: "chrom", to: "hox" }, { from: "hox", to: "out" }, { from: "flt3", to: "out" },
    ],
    interventions: ["Revumenib for relapsed or refractory KMT2A-rearranged acute leukaemia (approved 2024) and NPM1-mutant AML", "Ziftomenib for relapsed or refractory NPM1-mutant AML (approved 2025)", "Combinations with venetoclax plus azacitidine and with FLT3 inhibitors in front-line trials", "Differentiation syndrome and QT prolongation need monitoring; MEN1 pocket mutations cause resistance", "DOT1L inhibition (pinometostat) showed limited single-agent activity"],
    drugs: ["revumenib", "ziftomenib", "venetoclax", "azacitidine"], cancers: ["aml", "all-leukemia"], targets: ["menin", "flt3", "hoxa9", "meis1"], pathways: ["epigenetic-reprogramming"], links: [{ label: "Wikipedia", url: W("KMT2A") }],
  }),
  p({
    id: "bcr-abl1-signalling", name: "BCR::ABL1 (Philadelphia chromosome)", wikipedia: W("Philadelphia_chromosome"),
    tldr: "Chronic myeloid leukaemia is caused by one broken gene: two chromosomes swap pieces and glue a kinase (ABL1) to a protein that forces it permanently on. Imatinib, the first drug to target it, turned a fatal disease into a manageable one, and later drugs cover the mutations that escape it.",
    summary: "The t(9;22) translocation fuses BCR to ABL1, producing a constitutively active cytoplasmic tyrosine kinase (p210 in CML, p190 in most Ph-positive ALL). BCR::ABL1 autophosphorylates and recruits GRB2/GAB2 to activate RAS-MAPK and PI3K-AKT, phosphorylates STAT5 for survival and CRKL for adhesion changes, and raises reactive oxygen species that drive further mutations (blast crisis). Imatinib (2001) binds the inactive kinase conformation; dasatinib, nilotinib and bosutinib are more potent second-generation ATP-site inhibitors; ponatinib covers the T315I gatekeeper mutation; asciminib (2021) binds the myristoyl pocket (STAMP) and works with ATP-site drugs against compound mutations. Response is tracked by BCR::ABL1 transcript levels (major molecular response, MR4.5), and about half of patients with sustained deep response can stop treatment in treatment-free remission. Ph-positive ALL is treated with TKIs plus chemotherapy or blinatumomab.",
    analogy: "A car accelerator pedal welded to the floor (BCR::ABL1). Imatinib wedges a block under the pedal so it cannot be pressed; some engines change the pedal's shape (T315I) so the block no longer fits, and ponatinib or asciminib are blocks cut for the new shape.",
    nodes: [
      { id: "t922", label: "t(9;22) translocation", x: 50, y: 5 },
      { id: "bcrabl", label: "BCR::ABL1 kinase (p210 / p190)", x: 50, y: 25 },
      { id: "grb2", label: "GRB2 / GAB2", x: 25, y: 45 },
      { id: "stat5", label: "STAT5", x: 75, y: 45 },
      { id: "ras", label: "RAS → MAPK", x: 15, y: 65, targetId: "kras" },
      { id: "pi3k", label: "PI3K → AKT", x: 40, y: 65, targetId: "pik3ca" },
      { id: "ros", label: "Reactive oxygen species → new mutations", x: 80, y: 65 },
      { id: "out", label: "Proliferation, survival, genomic instability → CML, Ph+ ALL", x: 50, y: 92 },
    ],
    edges: [
      { from: "t922", to: "bcrabl" }, { from: "bcrabl", to: "grb2" }, { from: "bcrabl", to: "stat5" }, { from: "grb2", to: "ras" }, { from: "grb2", to: "pi3k" }, { from: "bcrabl", to: "ros" }, { from: "ras", to: "out" }, { from: "pi3k", to: "out" }, { from: "stat5", to: "out" }, { from: "ros", to: "out" },
    ],
    interventions: ["Imatinib, the first-generation ATP-site inhibitor; dasatinib, nilotinib, bosutinib as more potent second-generation options", "Ponatinib for the T315I gatekeeper mutation", "Asciminib, an allosteric STAMP inhibitor, alone or with an ATP-site inhibitor against compound mutations", "Molecular monitoring (BCR::ABL1 transcripts) to guide treatment-free remission attempts", "In Ph-positive ALL: TKI with chemotherapy or with blinatumomab, and transplant for high-risk disease"],
    drugs: ["imatinib", "dasatinib", "nilotinib", "bosutinib", "ponatinib", "asciminib"], cancers: ["cml", "all-leukemia"], targets: ["kras", "pik3ca", "abl1"], pathways: ["ras-mapk", "pi3k-akt-mtor", "jak-stat"], links: [{ label: "Wikipedia", url: W("Philadelphia_chromosome") }],
  }),
  p({
    id: "cd47-sirpa", name: "CD47 / SIRPα (the 'don't eat me' signal)", wikipedia: W("CD47"),
    tldr: "Macrophages eat cells that look wrong unless the cell shows CD47, a 'don't eat me' badge that binds SIRP-alpha. Leukaemias, myelodysplastic syndromes, lymphomas and carcinomas overproduce CD47 to escape being eaten; antibodies that cover the badge work in the lab, but the leading drug, magrolimab, failed in blood cancers because red cells wear the same badge and lose it too.",
    summary: "CD47 on a cell binds SIRPα on macrophages and dendritic cells; SIRPα's ITIM motifs recruit SHP-1 and SHP-2, which stop the myosin-driven engulfment programme. Healthy cells, including red cells and platelets, rely on it; tumours (AML, MDS, lymphoma, many carcinomas) express high CD47 to defeat the 'eat me' signals (calreticulin, phosphatidylserine, antibody Fc bound to the cell) that would otherwise trigger phagocytosis. Blocking CD47 or SIRPα therefore synergises with opsonising antibodies (rituximab) and with agents that expose calreticulin (azacitidine). Magrolimab, the first anti-CD47 antibody, showed early promise with azacitidine in MDS and AML but the phase 3 ENHANCE trials were stopped in 2023-2024 for futility and excess deaths, and the programme was discontinued; on-target anaemia (red cells express CD47) limits every agent in the class. Newer designs try to reduce red-cell binding (low-affinity or Fc-silent antibodies, SIRPα-Fc fusion proteins such as evorpacept, CD47 × tumour-antigen bispecifics) and the checkpoint is being explored in solid tumours with anti-EGFR and anti-HER2 antibodies.",
    analogy: "Macrophages are security guards who remove anyone without a staff badge. Cancer cells forge the badge (CD47) so the guards wave them through. Anti-CD47 drugs cover the forged badges, but every red blood cell carries a genuine badge too, so covering them all makes the guards remove red cells as well: anaemia.",
    nodes: [
      { id: "cd47", label: "CD47 on tumour (and red) cells", x: 50, y: 5, targetId: "cd47" },
      { id: "sirpa", label: "SIRPα on macrophage", x: 50, y: 26 },
      { id: "shp", label: "SHP-1 / SHP-2", x: 50, y: 46 },
      { id: "eat", label: "Pro-phagocytic signals: calreticulin, antibody Fc (rituximab)", x: 16, y: 46 },
      { id: "phago", label: "Phagocytosis of the tumour cell", x: 50, y: 68 },
      { id: "present", label: "Antigen presentation → T-cell priming", x: 50, y: 92 },
      { id: "rbc", label: "Red cells (on-target anaemia)", x: 84, y: 26 },
    ],
    edges: [
      { from: "cd47", to: "sirpa" }, { from: "sirpa", to: "shp" }, { from: "shp", to: "phago", type: "inhibits" }, { from: "eat", to: "phago" }, { from: "phago", to: "present" }, { from: "rbc", to: "sirpa" },
    ],
    interventions: ["Anti-CD47 magrolimab with azacitidine: phase 3 ENHANCE, ENHANCE-2 and ENHANCE-3 stopped for futility or harm; programme discontinued (2024)", "SIRPα-Fc fusions (evorpacept) and Fc-silent or low-affinity anti-CD47 antibodies designed to spare red cells", "CD47 × CD19 or CD20 bispecifics to confine blockade to B-cell tumours", "Combination with opsonising antibodies (rituximab, cetuximab, trastuzumab) to supply the 'eat me' signal"],
    drugs: ["magrolimab"], cancers: ["aml", "mds", "dlbcl"], targets: ["cd47"], trials: ["magrolimab"], pathways: ["antigen-presentation-immunoediting", "tumor-microenvironment"], links: [{ label: "Wikipedia", url: W("CD47") }],
  }),
];
