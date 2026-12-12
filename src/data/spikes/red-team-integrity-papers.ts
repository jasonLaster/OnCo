import type { PaperInput, TrialInput } from "@/lib/schema";
import { supplement } from "../supplement";
import type { Spike } from "./index";

// Europe PMC, 11 December 2026. All four primary reports already have DOI records.
// Add their PubMed identities there so the result chains resolve to the same pages.
const primary = (id: string, pmid: string, trial: string) =>
  supplement<PaperInput>({ kind: "paper", id, pmid, trials: [trial],
    links: [{ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` }] });

const followUp = (id: string, paper: string) =>
  supplement<TrialInput>({ kind: "trial", id, keyPapers: [paper] });

const spike: Spike = {
  cancerId: "tnbc",
  patch: {},
  entities: [],
  supplements: [
    primary("paper-olympia-nejm-2021", "34081848", "olympia"),
    primary("paper-keynote-522-nejm-2022", "35139274", "keynote-522"),
    primary("paper-solo-1-nejm-2018", "30345884", "solo-1"),
    primary("paper-destiny-breast04-nejm-2022", "35665782", "destiny-breast04"),
    followUp("alex", "paper-alex-final-os-ann-oncol-2026"),
    followUp("crown", "paper-crown-7y-ann-oncol-2026"),
    followUp("enzamet", "paper-zhang-enzamet-eight-year-ann-oncol-2026"),
    followUp("eortc-22881-boost", "paper-eortc-boost-20y"),
    followUp("fast-forward", "paper-fast-forward-10y"),
    followUp("flaura", "paper-osimertinib-nsclc-n-engl-j-med-2020"),
    followUp("keynote-024-189", "paper-keynote-189-5y-jco-2023"),
    followUp("mariposa", "paper-mariposa-os-nejm-2025"),
    followUp("olympiad", "paper-olympiad-extended-os-2023"),
    // Retain navigation by verified PubMed citation or subject after removing
    // obsolete DOI matches. Related papers need not report a trial's results.
    { id: "bystander-effect", related: ["paper-ogitani-cancer-sci"] },
    { id: "blinatumomab", related: ["paper-viardot-blood"] },
    { id: "cl2a", related: ["paper-cardillo-clin-cancer-res"] },
    { id: "adc", related: ["paper-widdison-j-med-chem"] },
    { id: "hcc", related: ["paper-gordan-j-clin-oncol"] },
    { id: "ggfg", related: ["paper-ogitani-clin-cancer-res"] },
    { id: "csf1r", related: ["paper-durham-nat-med"] },
    { id: "hydrophilic-next-gen", related: ["paper-yurkovetskiy-cancer-res"] },
    { id: "bcma", related: ["paper-cowan-lancet-oncol"] },
    { id: "mc-non-cleavable", related: ["paper-doronina-bioconjug-chem"] },
    { id: "mc-vc-pabc", related: ["paper-doronina-nat-biotechnol"] },
    { id: "il13ra2", related: ["paper-brown-nat-med"] },
    { id: "anlotinib", related: ["paper-chen-jama-oncol"] },
    { id: "sulfo-spdb", related: ["paper-kellogg-bioconjug-chem"] },
    { id: "val-ala", related: ["paper-zammarchi-blood"] },
  ],
};

export default spike;
