// Regimen names expanded to the drugs they contain, and the names each drug goes by. A regimen can hide the drug that
// needs a safety check (fluorouracil inside FOLFIRINOX), so every tool that checks safety expands names here first.

/** drug id -> other names. The id itself, with spaces for hyphens, always matches. Names are matched whole, ignoring case. */
export const DRUG_NAMES = {
  fluorouracil: ["5-FU", "5FU", "5-fluorouracil", "Adrucil"], capecitabine: ["Xeloda"], leucovorin: ["folinic acid", "levoleucovorin"],
  oxaliplatin: ["Eloxatin"], irinotecan: ["Camptosar", "Onivyde", "liposomal irinotecan"], cisplatin: ["Platinol"], carboplatin: ["Paraplatin"],
  gemcitabine: ["Gemzar"], paclitaxel: ["Taxol", "nab-paclitaxel", "Abraxane"], docetaxel: ["Taxotere"], cabazitaxel: ["Jevtana"],
  doxorubicin: ["Adriamycin"], epirubicin: ["Ellence"], cyclophosphamide: ["Cytoxan"], ifosfamide: ["Ifex"], etoposide: ["VP-16"],
  vincristine: ["Oncovin"], vinblastine: [], dacarbazine: [], bleomycin: [], methotrexate: [], cytarabine: ["Ara-C"], daunorubicin: [], fludarabine: [],
  bendamustine: ["Bendeka", "Treanda"], pemetrexed: ["Alimta", "Pemfexy"], temozolomide: ["Temodar"], prednisone: ["prednisolone"], dexamethasone: [],
  rituximab: ["Rituxan", "MabThera", "Truxima", "Ruxience", "Riabni"], obinutuzumab: ["Gazyva"], venetoclax: ["Venclexta"],
  ibrutinib: ["Imbruvica"], acalabrutinib: ["Calquence"], zanubrutinib: ["Brukinsa"], pirtobrutinib: ["Jaypirca"],
  "polatuzumab-vedotin": ["polatuzumab", "Polivy"], "brentuximab-vedotin": ["brentuximab", "Adcetris"],
  trastuzumab: ["Herceptin", "Phesgo", "Ogivri", "Kanjinti"], pertuzumab: ["Perjeta", "Phesgo"],
  "trastuzumab-emtansine": ["T-DM1", "Kadcyla", "ado-trastuzumab emtansine"],
  "trastuzumab-deruxtecan": ["T-DXd", "Enhertu", "fam-trastuzumab deruxtecan"], "datopotamab-deruxtecan": ["Dato-DXd", "Datroway"],
  "sacituzumab-govitecan": ["sacituzumab", "Trodelvy"], "enfortumab-vedotin": ["enfortumab", "Padcev"], "tisotumab-vedotin": ["Tivdak"],
  "mirvetuximab-soravtansine": ["mirvetuximab", "Elahere"], "belantamab-mafodotin": ["belantamab", "Blenrep"],
  pembrolizumab: ["Keytruda", "pembro"], nivolumab: ["Opdivo", "nivo"], ipilimumab: ["Yervoy", "ipi"], durvalumab: ["Imfinzi", "durva"],
  atezolizumab: ["Tecentriq"], cemiplimab: ["Libtayo"], dostarlimab: ["Jemperli"], tebentafusp: ["Kimmtrak", "tebe"],
  osimertinib: ["Tagrisso"], amivantamab: ["Rybrevant"], lorlatinib: ["Lorbrena"], alectinib: ["Alecensa"], brigatinib: ["Alunbrig"], sotorasib: ["Lumakras"],
  selpercatinib: ["Retevmo"], capivasertib: ["Truqap"], alpelisib: ["Piqray"], inavolisib: ["Itovebi"], everolimus: ["Afinitor"], fulvestrant: ["Faslodex"],
  ribociclib: ["Kisqali"], abemaciclib: ["Verzenio"], palbociclib: ["Ibrance"], letrozole: ["Femara"], tamoxifen: ["Nolvadex"], lapatinib: ["Tykerb"],
  ponatinib: ["Iclusig"], asciminib: ["Scemblix"], nilotinib: ["Tasigna"], dasatinib: ["Sprycel"], bosutinib: ["Bosulif"], imatinib: ["Gleevec"],
  abiraterone: ["Zytiga"], enzalutamide: ["Xtandi"], apalutamide: ["Erleada"], darolutamide: ["Nubeqa"],
  bevacizumab: ["Avastin"], ramucirumab: ["Cyramza"], cetuximab: ["Erbitux"], panitumumab: ["Vectibix"], encorafenib: ["Braftovi"], binimetinib: ["Mektovi"],
  trametinib: ["Mekinist"], dabrafenib: ["Tafinlar"], pazopanib: ["Votrient"], vandetanib: ["Caprelsa"], lenvatinib: ["Lenvima"], cabozantinib: ["Cabometyx"],
  axitinib: ["Inlyta"], sunitinib: ["Sutent"], sorafenib: ["Nexavar"], regorafenib: ["Stivarga"], fruquintinib: ["Fruzaqla"],
  pemigatinib: ["Pemazyre"], futibatinib: ["Lytgobi"], ivosidenib: ["Tibsovo"], vorasidenib: ["Voranigo"], idelalisib: ["Zydelig"], quizartinib: ["Vanflyta"],
  olaparib: ["Lynparza"], niraparib: ["Zejula"], talazoparib: ["Talzenna"], rucaparib: ["Rubraca"],
  lenalidomide: ["Revlimid"], pomalidomide: ["Pomalyst"], thalidomide: ["Thalomid"], bortezomib: ["Velcade"], carfilzomib: ["Kyprolis"],
  daratumumab: ["Darzalex"], isatuximab: ["Sarclisa"], teclistamab: ["Tecvayli"], epcoritamab: ["Epkinly"], glofitamab: ["Columvi"],
  blinatumomab: ["Blincyto"], tarlatamab: ["Imdelltra"], "axicabtagene-ciloleucel": ["axi-cel", "Yescarta"],
  denosumab: ["Xgeva"], "zoledronic-acid": ["zoledronate", "Zometa"], danazol: [], "ropeginterferon-alfa-2b": ["Besremi"],
  "melphalan-hepatic": ["Hepzato", "percutaneous hepatic perfusion", "melphalan perfusion", "hepatic perfusion", "liver perfusion", "melphalan/HDS", "melphalan PHP"],
};

const FU = ["fluorouracil", "leucovorin"];
const RCHP = ["rituximab", "cyclophosphamide", "doxorubicin", "prednisone"];
/** [pattern, drugs]. Patterns are matched whole against the text; the first that fits a span wins, so put longer names first. */
const REGIMENS = [
  ["(?:m|modified )?FOLFOXIRI", [...FU, "oxaliplatin", "irinotecan"]],
  ["(?:m|modified )?FOLFIRINOX", [...FU, "oxaliplatin", "irinotecan"]],
  ["NALIRIFOX", [...FU, "oxaliplatin", "irinotecan"]],
  ["(?:m|modified )?FOLFOX-?[467]?", [...FU, "oxaliplatin"]],
  ["FOLFIRI", [...FU, "irinotecan"]],
  ["CAPOX|XELOX|CAPEOX", ["capecitabine", "oxaliplatin"]],
  ["CAPIRI|XELIRI", ["capecitabine", "irinotecan"]],
  ["CAPTEM", ["capecitabine", "temozolomide"]],
  ["FLOT", [...FU, "oxaliplatin", "docetaxel"]],
  ["fluoropyrimidine(?:-based)?|chemoradiation with 5-?FU", ["fluorouracil", "capecitabine"]],
  ["Pola(?:tuzumab)?(?:[- ]vedotin)?(?:[- +]*| plus | with | and )R-?CHP", ["polatuzumab-vedotin", ...RCHP]],
  ["R-?CHP", RCHP],
  ["Pola-?BR", ["polatuzumab-vedotin", "bendamustine", "rituximab"]],
  ["(?:DA-)?(?:EPOCH-R|R-EPOCH)", [...RCHP, "vincristine", "etoposide"]],
  ["R-?(?:mini-?)?CHOP(?:-?(?:14|21))?", [...RCHP, "vincristine"]],
  ["CHOP", ["cyclophosphamide", "doxorubicin", "vincristine", "prednisone"]],
  ["BV[+ -]?CHP", ["brentuximab-vedotin", "cyclophosphamide", "doxorubicin", "prednisone"]],
  ["(?:A|BV)[+ -]?AVD", ["brentuximab-vedotin", "doxorubicin", "vinblastine", "dacarbazine"]],
  ["N(?:ivo)?[+ -]?AVD", ["nivolumab", "doxorubicin", "vinblastine", "dacarbazine"]],
  ["ABVD", ["doxorubicin", "bleomycin", "vinblastine", "dacarbazine"]],
  ["FCR", ["fludarabine", "cyclophosphamide", "rituximab"]],
  ["Ven(?:[- +]?| \\+ )O(?:bi)?(?![- ]?occlu)|venetoclax[- ]obinutuzumab", ["venetoclax", "obinutuzumab"]],
  ["D-?VRd", ["daratumumab", "bortezomib", "lenalidomide", "dexamethasone"]],
  ["VRd|RVd", ["bortezomib", "lenalidomide", "dexamethasone"]],
  ["KRd", ["carfilzomib", "lenalidomide", "dexamethasone"]],
  ["D-?Rd|DRd", ["daratumumab", "lenalidomide", "dexamethasone"]],
  ["(?:dd|dose-dense )?MVAC", ["methotrexate", "vinblastine", "doxorubicin", "cisplatin"]],
  ["gem(?:citabine)?[ /+-]?cis(?:platin)?", ["gemcitabine", "cisplatin"]],
  ["TCHP", ["docetaxel", "carboplatin", "trastuzumab", "pertuzumab"]],
  ["(?:dd)?AC[- ]?T", ["doxorubicin", "cyclophosphamide", "paclitaxel"]],
  ["EV(?:[- +/]*| plus | with | and )P(?:embro(?:lizumab)?)?", ["enfortumab-vedotin", "pembrolizumab"]],
  ["ipi(?:limumab)?[ /+-]{1,3}nivo(?:lumab)?|nivo(?:lumab)?[ /+-]{1,3}ipi(?:limumab)?", ["ipilimumab", "nivolumab"]],
];

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const whole = source => new RegExp("(?<![A-Za-z0-9])(?:" + source + ")(?![A-Za-z0-9])", "gi");
const REGIMEN_RE = REGIMENS.map(([source, drugs]) => [whole(source), drugs]);
const DRUG_RE = Object.entries(DRUG_NAMES).map(([id, names]) =>
  [id, whole([id, id.replace(/-/g, " "), ...names].sort((a, b) => b.length - a.length).map(n => escape(n).replace(/[- ]/g, "[- ]")).join("|"))]);

/** Every drug named in free text, alone or inside a regimen name. */
export function drugsInText(value) {
  let text = String(value ?? "");
  const drugs = new Set();
  for (const [re, ids] of REGIMEN_RE) {
    text = text.replace(re, () => { ids.forEach(id => drugs.add(id)); return " ; "; });
  }
  // A conjugate contains its antibody's name; blank each longer name before looking for the shorter one.
  for (const [id, re] of [...DRUG_RE].sort((a, b) => b[0].length - a[0].length)) {
    let hit = false;
    text = text.replace(re, m => { hit = true; return id === "trastuzumab" || id === "pertuzumab" ? m : " ; "; });
    if (hit) drugs.add(id);
  }
  return [...drugs];
}

/** Expand each regimen entry; `unrecognised` lists entries that named no known drug. */
export function expandRegimen(entries = []) {
  const drugs = new Set();
  const unrecognised = [];
  const expanded = entries.map(input => {
    const found = drugsInText(input);
    found.forEach(d => drugs.add(d));
    if (!found.length) unrecognised.push(input);
    return { input, drugs: found };
  });
  return { drugs: [...drugs], expanded, unrecognised };
}
