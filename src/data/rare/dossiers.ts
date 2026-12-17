/**
 * The structured half of a rare-disease page (/rare/<id>/): what a list of linked records cannot say. Which signs need
 * help now, when things tend to happen, which check is due how often, what each treatment showed, and what to ask.
 * The graph has no field for a recurring check or an age of onset, so this file is where the prototype keeps them.
 * Every row names the source it came from, by key into `sources`; `ref` links the record that says more.
 */
import { dossier as nf1 } from "./hand/neurofibromatosis-type-1";
import { dossier as vhl } from "./hand/von-hippel-lindau-disease";
import { dossier as sm } from "./hand/systemic-mastocytosis";

export type Src = { label: string; url: string };
export type Dossier = {
  facts: Array<{ value: string; label: string; src: string }>;
  urgent: Array<{ sign: string; why: string; src: string }>;
  ages: Array<{ age: string; title: string; text: string; src: string; ref?: string }>;
  body: Array<{ part: string; items: Array<{ name: string; text: string; pct?: number; of?: string; src: string; ref?: string }> }>;
  diagnosis: { intro: string; groups: Array<{ title: string; items: string[] }>; note: string; src: string };
  treatments: Array<{ name: string; use: string; shows: string; watch: string; standing: "Approved" | "In use" | "In trials" | "Stopped"; src: string; ref?: string }>;
  results: Array<{ title: string; what: string; unit: "%"; rows: Array<{ name: string; value: number; control?: boolean }>; src: string }>;
  disputes: Array<{ q: string; a: string; b: string; now: string; srcs: string[] }>;
  ask: Array<{ when: string; qs: string[] }>;
  help: Array<{ name: string; what: string; where: string; url: string }>;
  /** The cause, as a chain of short steps. */
  how: { steps: string[]; src: string };
  family: Array<{ q: string; a: string; src: string }>;
  living: Array<{ title: string; text: string; src: string }>;
  alike: Array<{ name: string; tell: string; src: string }>;
  history: Array<{ year: string; text: string; src: string }>;
  clinics?: { title: string; note: string; src: string; rows: Array<{ place: string; country: string; sees: string }> };
  unknowns: string[];
  sources: Record<string, Src>;
};
const doi = (label: string, d: string): Src => ({ label, url: `https://doi.org/${d}` });

const tsc: Dossier = {
  facts: [
    { value: "1 in 11,180 to 22,360", label: "births, estimated in Germany", src: "incidence" },
    { value: "6 months", label: "median age when children are diagnosed", src: "incidence" },
    { value: "TSC1 or TSC2", label: "the gene at fault", src: "criteria" },
    { value: "84%", label: "of people in the largest registry had epilepsy", src: "epilepsy" },
  ],
  urgent: [
    { sign: "A baby has clusters of brief stiffening or jerking, often on waking", why: "These can be infantile spasms, which are easily mistaken for colic or reflux. Film one and get same-day medical help.", src: "criteria" },
    { sign: "A seizure lasts five minutes or more, or they repeat without recovery", why: "Call an ambulance, and follow the person's own seizure plan.", src: "nhs" },
    { sign: "New headaches with vomiting, sleepiness or changes in sight", why: "A growth in the brain can block fluid and raise pressure.", src: "criteria" },
    { sign: "Sudden pain in the side, blood in the urine, or faintness", why: "A kidney growth can bleed.", src: "kidney" },
    { sign: "Sudden chest pain or breathlessness, above all in a woman", why: "Lung cysts can make a lung collapse.", src: "lam" },
  ],
  ages: [
    { age: "Before birth", title: "Heart growths on a scan", text: "Rhabdomyomas were seen on a pregnancy scan in 22% of newly diagnosed children. They usually shrink.", src: "incidence", ref: "tsc-cardiac-rhabdomyoma" },
    { age: "First two years", title: "Seizures usually begin", text: "About 79% of those with epilepsy had their first seizure before the age of two. The brain trace often changes first.", src: "epilepsy", ref: "tsc-epilepsy" },
    { age: "Childhood", title: "Learning, behaviour and skin", text: "Development needs checking every year. Red bumps on the face tend to appear and grow.", src: "criteria", ref: "tsc-tand" },
    { age: "Around 8", title: "A brain growth may be found", text: "A quarter of the registry had a subependymal giant cell astrocytoma, at a median age of 8. Scans go on until 25.", src: "tosca", ref: "tsc-subependymal-giant-cell-astrocytoma" },
    { age: "Teens onwards", title: "Kidney growths", text: "Angiomyolipomas need watching for life, because large ones can bleed.", src: "kidney", ref: "tsc-renal-angiomyolipoma" },
    { age: "Women from 18", title: "Lung checks", text: "In one clinic, scans found lung cysts in 48 of 101 women, more with age. Many had no symptoms.", src: "lam", ref: "tsc-lymphangioleiomyomatosis" },
  ],
  body: [
    { part: "Brain", items: [
      { name: "Cortical tubers", text: "Areas where the brain formed differently.", pct: 82.2, of: "TOSCA registry", src: "tosca", ref: "tsc-cortical-tubers" },
      { name: "Subependymal nodules", text: "Small lumps lining the fluid spaces.", pct: 78.2, of: "TOSCA registry", src: "tosca", ref: "tsc-subependymal-nodules" },
      { name: "Giant cell astrocytoma (SEGA)", text: "A benign growth that can block fluid.", pct: 24.4, of: "TOSCA registry", src: "tosca", ref: "tsc-subependymal-giant-cell-astrocytoma" },
      { name: "Epilepsy", text: "Often starts in the first two years.", pct: 83.6, of: "TOSCA registry", src: "epilepsy", ref: "tsc-epilepsy" },
    ] },
    { part: "Skin", items: [
      { name: "Pale patches", text: "Often the first visible sign.", pct: 83, of: "US database", src: "features", ref: "tsc-hypomelanotic-macules" },
      { name: "Facial angiofibromas", text: "Red bumps over the nose and cheeks.", pct: 66.6, of: "US database", src: "features", ref: "tsc-facial-angiofibroma" },
      { name: "Shagreen patch", text: "A thick patch, usually on the lower back.", pct: 40.4, of: "US database", src: "features", ref: "tsc-shagreen-patch" },
      { name: "Nail fibromas", text: "Small growths around the nails.", pct: 17.9, of: "US database", src: "features", ref: "tsc-ungual-fibroma" },
    ] },
    { part: "Kidneys", items: [
      { name: "Angiomyolipoma", text: "A benign growth of fat, muscle and vessels.", pct: 51.9, of: "US database", src: "features", ref: "tsc-renal-angiomyolipoma" },
      { name: "Cysts", text: "Fluid-filled spaces in the kidneys.", src: "criteria", ref: "tsc-renal-cysts" },
      { name: "Kidney cancer", text: "Uncommon, and at a younger age than usual.", src: "aacr", ref: "tsc-renal-cell-carcinoma" },
    ] },
    { part: "Heart", items: [{ name: "Rhabdomyoma", text: "A benign growth, commonest in babies.", pct: 56.2, of: "US database", src: "features", ref: "tsc-cardiac-rhabdomyoma" }] },
    { part: "Lungs", items: [{ name: "LAM (lung cysts)", text: "Mostly affects women.", pct: 47.5, of: "101 women, one clinic", src: "lam", ref: "tsc-lymphangioleiomyomatosis" }] },
    { part: "Eyes and mouth", items: [
      { name: "Retinal hamartoma", text: "A benign patch at the back of the eye.", pct: 44, of: "100 people, one study", src: "eye", ref: "tsc-retinal-astrocytic-hamartoma" },
      { name: "Pits in the teeth", text: "Tiny dents in the enamel.", pct: 97, of: "58 people, one study", src: "teeth", ref: "tsc-dental-enamel-pits" },
    ] },
  ],
  diagnosis: {
    intro: "Two major signs, or one major and two minor, make the diagnosis. So does a harmful change in TSC1 or TSC2 on its own. A normal gene test does not rule it out.",
    groups: [
      { title: "Major signs", items: ["Three or more pale skin patches, at least 5 mm", "Three or more facial angiofibromas, or a fibrous plaque on the head", "Two or more nail fibromas", "Shagreen patch", "Several retinal hamartomas", "Several cortical tubers or radial migration lines", "Two or more subependymal nodules", "Subependymal giant cell astrocytoma", "Cardiac rhabdomyoma", "LAM in the lungs", "Two or more angiomyolipomas"] },
      { title: "Minor signs", items: ["Confetti skin lesions", "Three or more pits in tooth enamel", "Two or more fibromas in the mouth", "Pale patch on the retina", "Several kidney cysts", "Hamartomas outside the kidney", "Sclerotic bone lesions"] },
    ],
    note: "LAM and angiomyolipomas together, with nothing else, are not enough.", src: "criteria",
  },
  treatments: [
    { name: "Everolimus", use: "Brain growths (SEGA), kidney growths, focal seizures", shows: "Growths at least halved in 35% (brain) and 42% (kidney); none on placebo", watch: "Mouth ulcers, infections; growths can return on stopping", standing: "Approved", src: "exist1", ref: "tsc-mtor-inhibitor-therapy" },
    { name: "Vigabatrin", use: "Infantile spasms", shows: "Recommended first treatment", watch: "Can permanently damage side vision, so eyes are checked", standing: "Approved", src: "criteria", ref: "vigabatrin" },
    { name: "Cannabidiol (Epidiolex)", use: "Seizures", shows: "Seizures fell 49%, against 27% on placebo", watch: "Liver tests, diarrhoea, sleepiness; raises everolimus levels", standing: "Approved", src: "cbd", ref: "cannabidiol" },
    { name: "Sirolimus gel (Hyftor)", use: "Facial angiofibromas", shows: "60% improved, against none on placebo", watch: "Dry or irritated skin", standing: "Approved", src: "gel", ref: "sirolimus-topical-gel" },
    { name: "Epilepsy surgery", use: "Seizures that medicines do not stop", shows: "For some people with a clear starting point in the brain", watch: "Needs specialist assessment", standing: "In use", src: "surgery", ref: "tsc-epilepsy-surgery" },
    { name: "Ketogenic diet", use: "Seizures that medicines do not stop", shows: "Small studies only", watch: "Needs a specialist dietitian", standing: "In use", src: "diet", ref: "tsc-ketogenic-diet" },
    { name: "Blocking the vessel (embolisation)", use: "A bleeding kidney growth", shows: "First choice for a bleed, saving kidney tissue", watch: "Large kidney operations are avoided where possible", standing: "In use", src: "uk", ref: "tsc-angiomyolipoma-treatment" },
    { name: "AV078", use: "Seizures", shows: "No results yet (RESTOR-1 trial)", watch: "Experimental", standing: "In trials", src: "restor", ref: "restor-1" },
  ],
  results: [
    { title: "Everolimus for brain growths", what: "People whose growth at least halved (EXIST-1)", unit: "%", rows: [{ name: "Everolimus", value: 35 }, { name: "Placebo", value: 0, control: true }], src: "exist1" },
    { title: "Everolimus for kidney growths", what: "People whose growth at least halved (EXIST-2)", unit: "%", rows: [{ name: "Everolimus", value: 42 }, { name: "Placebo", value: 0, control: true }], src: "exist2" },
    { title: "Everolimus for seizures", what: "People whose seizures at least halved (EXIST-3)", unit: "%", rows: [{ name: "Higher level", value: 40 }, { name: "Lower level", value: 28.2 }, { name: "Placebo", value: 15.1, control: true }], src: "exist3" },
    { title: "Cannabidiol for seizures", what: "Fall in seizures (GWPCARE6)", unit: "%", rows: [{ name: "25 mg/kg", value: 48.6 }, { name: "50 mg/kg", value: 47.5 }, { name: "Placebo", value: 26.5, control: true }], src: "cbd" },
  ],
  disputes: [
    { q: "Should babies be treated before their first seizure?", a: "EPISTOP: starting vigabatrin when the brain trace changed delayed seizures, from 124 days to 364.", b: "PREVeNT: no difference in thinking and learning at two, or in overall epilepsy.", now: "Both found fewer infantile spasms. It is a decision to make with a specialist.", srcs: ["epistop", "prevent"] },
    { q: "Ultrasound or MRI for the kidneys?", a: "2021 international advice: MRI, because ultrasound misses growths with little fat.", b: "2025 advice for children: MRI first, then ultrasound.", now: "MRI in young children may need sedation, which is part of the trade-off.", srcs: ["criteria", "aacr"] },
  ],
  ask: [
    { when: "Just diagnosed", qs: ["Which checks are due now, and who will arrange them?", "Can we be referred to a specialist TSC clinic?", "What would a spasm or seizure look like, and what should we do?", "Should parents and siblings be tested?"] },
    { when: "Starting a medicine", qs: ["What should we expect it to do, and by when?", "Which blood tests or eye checks does it need?", "Does it mix with the other medicines?", "What happens if we stop?"] },
    { when: "Growing up", qs: ["When is the next TAND check?", "Who takes over at the adult clinic?", "What support can school or work offer?", "Thinking about pregnancy: what about the lungs, kidneys, medicines and passing it on?"] },
  ],
  help: [
    { name: "Tuberous Sclerosis Association", what: "Support line, plain guides and the list of NHS clinics", where: "UK", url: "https://tuberous-sclerosis.org" },
    { name: "TSC Alliance", what: "Support, clinic directory and research database", where: "US", url: "https://www.tscalliance.org" },
    { name: "NHS TSC clinics", what: "Every specialist clinic, whom it sees and how to be referred", where: "UK", url: "https://tuberous-sclerosis.org/information-and-support/how-to-be-referred-to-an-nhs-tsc-clinic/list-of-nhs-clinics/" },
    { name: "TSC clinic directory", what: "Clinics and centres of excellence", where: "US", url: "https://www.tscalliance.org/find-support/tsc-clinics/" },
  ],
  how: { steps: ["TSC1 and TSC2 make a brake on cell growth", "A fault in either gene weakens the brake", "A growth signal called mTOR stays switched on", "Cells grow into benign lumps in many organs", "mTOR medicines press the brake again, while they are taken"], src: "mosaic" },
  family: [
    { q: "Did a parent pass it on?", a: "Usually not. In about two in three people the change is new.", src: "mosaic" },
    { q: "What is the chance for a child of someone with TSC?", a: "One in two, for each pregnancy. It is much lower when the parent has the change in only some cells: 1 of 12 children in one study.", src: "mosaic" },
    { q: "Could a brother or sister have it?", a: "Parents can be so mildly affected that they do not know. A genetics clinic can check the family.", src: "criteria" },
    { q: "Does the gene predict how severe it will be?", a: "Only loosely. TSC2 changes tend to cause more problems than TSC1, but not in every person.", src: "epilepsy" },
    { q: "The gene test found nothing. Now what?", a: "TSC can still be diagnosed from the signs. Deeper testing found the change in 45 of 53 people with an earlier negative result.", src: "nmi" },
    { q: "Can it be found in pregnancy?", a: "Heart growths may be seen on a scan. If the family's gene change is known, testing is possible.", src: "planning" },
  ],
  living: [
    { title: "Mind, mood and behaviour", text: "About nine in ten people have some TAND difficulty in life, such as sleep, anxiety, attention or learning. Ask for the TAND checklist every year; families can fill in a version themselves.", src: "tand" },
    { title: "School", text: "In the registry, 59% of those with information had difficulty with schoolwork at some point. Early assessment helps a school plan support.", src: "tandtosca" },
    { title: "Work, home and benefits", text: "The UK charity has guides to rights at work, housing and money.", src: "work" },
    { title: "Moving to adult care", text: "In a French survey, adult care was less regular than children's care, and mental health was the biggest unmet need. Plan the move early.", src: "transition" },
    { title: "Pregnancy", text: "Plan ahead. Small studies disagree about the risk: one of 145 women found no rise in kidney or lung problems, while case reports describe serious kidney bleeding.", src: "pregnancy" },
    { title: "Skin and confidence", text: "Facial bumps can be treated with a gel or laser. It is worth asking early.", src: "gel" },
    { title: "Seizure safety", text: "Some deaths in TSC are linked to seizures. Ask for a seizure plan and talk openly about SUDEP, sudden death in epilepsy.", src: "mortality" },
    { title: "Carers", text: "Ask for a carer's assessment, and use the charity's support line.", src: "tsaline" },
  ],
  alike: [
    { name: "LAM without TSC", tell: "Lung cysts and kidney growths, with no other signs.", src: "criteria" },
    { name: "TSC2 and PKD1 together", tell: "Both genes missing: TSC plus many large kidney cysts from early life.", src: "wabik" },
    { name: "Birt-Hogg-Dubé syndrome", tell: "Skin bumps, lung cysts and kidney tumours, usually in adults.", src: "bhd" },
    { name: "Vitiligo and other pale patches", tell: "Pale patches are common. TSC needs three or more, plus other signs.", src: "criteria" },
  ],
  history: [
    { year: "1993", text: "The TSC2 gene is identified.", src: "tsc2" },
    { year: "2010", text: "Everolimus is first approved in the US for a TSC brain growth.", src: "fdaaa" },
    { year: "2012", text: "The term TAND is created, so mind and behaviour are no longer overlooked.", src: "tandtosca" },
    { year: "2018", text: "Everolimus is approved in the US for TSC seizures.", src: "fda18" },
    { year: "2021", text: "EPISTOP reports that treating before the first seizure delayed seizures. World guidelines are updated.", src: "epistop" },
    { year: "2022", text: "The first gel for facial angiofibromas is approved in the US.", src: "hyftor" },
    { year: "2024", text: "PREVeNT reports no gain in learning at two from early vigabatrin.", src: "prevent" },
  ],
  clinics: { title: "NHS specialist TSC clinics", note: "From the Tuberous Sclerosis Association. Ask a GP or specialist to refer you; places are limited.", src: "nhsclinics", rows: [
    { place: "Bath, Royal United Hospital", country: "England", sees: "Adults and children" },
    { place: "Birmingham Children's Hospital", country: "England", sees: "Children" },
    { place: "Birmingham, Queen Elizabeth Hospital", country: "England", sees: "Adults" },
    { place: "Bristol, University Hospitals Bristol and Weston", country: "England", sees: "Children" },
    { place: "Cambridge, Addenbrooke's Hospital", country: "England", sees: "Adults and children" },
    { place: "Leeds Children's Hospital", country: "England", sees: "Children" },
    { place: "Liverpool, Alder Hey", country: "England", sees: "Children" },
    { place: "Liverpool, the Royal Hospital", country: "England", sees: "Adults" },
    { place: "London, Evelina Children's Hospital", country: "England", sees: "Children" },
    { place: "London, King's College Hospital", country: "England", sees: "Adults" },
    { place: "London, Royal Free Hospital", country: "England", sees: "Adults" },
    { place: "London, St George's Hospital", country: "England", sees: "Adults and children" },
    { place: "Manchester, Saint Mary's Hospital", country: "England", sees: "Adults and children" },
    { place: "Newcastle, Royal Victoria Infirmary", country: "England", sees: "Adults and children" },
    { place: "Nottingham City Hospital", country: "England", sees: "Adults and children" },
    { place: "Sheffield, Northern General Hospital", country: "England", sees: "Adults and children" },
    { place: "Truro (outreach from Bath)", country: "England", sees: "Adults and children" },
    { place: "York District Hospital", country: "England", sees: "Adults" },
    { place: "Belfast City Hospital", country: "Northern Ireland", sees: "Adults and children" },
    { place: "Glasgow, Queen Elizabeth University Hospital", country: "Scotland", sees: "Adults and children" },
    { place: "Cardiff, All-Wales TSC Clinic", country: "Wales", sees: "Adults and children" },
  ] },
  unknowns: ["Why two people with the same gene change can be affected so differently.", "How many people with a SEGA go on to have a build-up of fluid.", "How adults fare in education, work and living independently.", "How long people live: studies report ages at death, which is not the same thing."],
  sources: {
    criteria: { label: "2021 international TSC criteria and recommendations (TSC Alliance)", url: "https://www.tscalliance.org/wp-content/uploads/2022/09/2021-Updated-TSC-DiagnosticCriteria-Surveillance-and-Management-Recommendations.pdf" },
    incidence: doi("Ebrahimi-Fakhari 2018, corrected 2019", "10.1186/s13023-019-1090-9"), tosca: doi("TOSCA registry, 2017", "10.1186/s13023-016-0553-5"), epilepsy: doi("TOSCA epilepsy, 2019", "10.1002/epi4.12286"),
    features: doi("Li 2025, 1,300 people in the US database", "10.1212/nxg.0000000000200275"), kidney: doi("Gemander 2026, kidney growths", "10.1093/ckj/sfag072"), lam: doi("Cudzilo 2013, lung screening", "10.1378/chest.12-2813"), eye: doi("Rowley 2001, eyes", "10.1136/bjo.85.4.420"), teeth: doi("Sparling 2007, mouth", "10.1016/j.jaad.2006.11.019"),
    aacr: doi("AACR 2025, children", "10.1158/1078-0432.ccr-24-1947"), exist1: doi("EXIST-1, 2013", "10.1016/s0140-6736(12)61134-9"), exist2: doi("EXIST-2, 2013", "10.1016/s0140-6736(12)61767-x"), exist3: doi("EXIST-3, 2016", "10.1016/s0140-6736(16)31419-2"), cbd: doi("GWPCARE6, 2021", "10.1001/jamaneurol.2020.4607"), gel: doi("Sirolimus gel trial, 2018", "10.1001/jamadermatol.2018.1408"),
    epistop: doi("EPISTOP, 2021", "10.1002/ana.25956"), prevent: doi("PREVeNT, 2024", "10.1002/ana.26778"), surgery: doi("Gupta 2025, epilepsy surgery", "10.1016/j.pediatrneurol.2025.07.004"), diet: doi("Park 2017, ketogenic diet", "10.14581/jer.17008"), uk: doi("Annear 2019, UK care", "10.3389/fneur.2019.01116"),
    mosaic: doi("Treichel 2019, mosaic TSC", "10.1038/s41436-019-0520-3"), nmi: doi("Tyburczy 2015, deeper gene testing", "10.1371/journal.pgen.1005637"), tand: doi("TAND consensus, 2023", "10.1186/s11689-023-09500-1"), tandtosca: doi("TAND in the TOSCA registry, 2018", "10.1186/s13023-018-0901-8"), transition: doi("Bar 2019, moving to adult care", "10.1016/j.yebeh.2019.04.027"), pregnancy: doi("Mitchell 2003, pregnancy", "10.1097/01.gim.0000066795.92152.67"), mortality: doi("Kidson 2025, UK clinic", "10.1111/jir.13225"), wabik: doi("Wabik 2025, kidneys in children", "10.3390/jcm14217805"), bhd: doi("Birt-Hogg-Dubé guideline, 2024", "10.1038/s41431-024-01671-2"),
    planning: { label: "Tuberous Sclerosis Association: family planning", url: "https://tuberous-sclerosis.org/life-with-tsc/family-planning/" }, work: { label: "Tuberous Sclerosis Association: employment", url: "https://tuberous-sclerosis.org/life-with-tsc/employment/" }, tsaline: { label: "Tuberous Sclerosis Association", url: "https://tuberous-sclerosis.org" }, nhsclinics: { label: "Tuberous Sclerosis Association: NHS clinics", url: "https://tuberous-sclerosis.org/information-and-support/how-to-be-referred-to-an-nhs-tsc-clinic/list-of-nhs-clinics/" },
    tsc2: { label: "Nellist 1993, Cell", url: "https://pubmed.ncbi.nlm.nih.gov/8269512/" }, fdaaa: { label: "FDA accelerated approvals", url: "https://www.fda.gov/drugs/resources-information-approved-drugs/verified-clinical-benefit-cancer-accelerated-approvals" }, fda18: { label: "FDA approval letter, 2018", url: "https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2018/022334Orig1s040,203985Orig1s013ltr.pdf" }, hyftor: { label: "FDA approval letter, 2022", url: "https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2022/213478Orig1s000ltr.pdf" },
    restor: { label: "RESTOR-1 on ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT07680322" }, nhs: { label: "NHS: what to do if someone has a seizure", url: "https://www.nhs.uk/symptoms/what-to-do-if-someone-has-a-seizure-fit/" },
  },
};

const cloves: Dossier = {
  facts: [
    { value: "From birth", label: "when the signs are usually present", src: "nord" },
    { value: "PIK3CA", label: "the gene changed, in some cells only", src: "kurek" },
    { value: "Not inherited", label: "the change happens by chance before birth", src: "kurek" },
    { value: "1", label: "medicine approved for severe disease, from age two", src: "label" },
  ],
  urgent: [
    { sign: "Sudden breathlessness, chest pain or coughing blood", why: "A clot may have reached the lungs. The risk is highest around an operation. Call an ambulance.", src: "embolism" },
    { sign: "A leg or arm becomes newly swollen, hot and painful", why: "This can be a clot in a deep vein. Get same-day help.", src: "consensus" },
    { sign: "New weakness or numbness, or loss of bladder or bowel control", why: "Vessels or fatty tissue near the spine can press on the cord. Go to emergency care.", src: "spine" },
    { sign: "A new lump or swelling in a young child's tummy, or blood in the urine", why: "It needs prompt checking, because Wilms tumour is a possible cause.", src: "wilms" },
    { sign: "On alpelisib: great thirst and passing a lot of urine, a spreading or blistering rash, or new breathlessness", why: "These can be serious side effects.", src: "label" },
  ],
  ages: [
    { age: "Before birth", title: "Sometimes seen on a scan", text: "A fluid-filled swelling, or large or extra fingers and toes, may be noticed. Testing the fluid around the baby can miss the gene change.", src: "prenatal", ref: "cloves-diagnosis" },
    { age: "Birth", title: "The signs are usually visible", text: "A soft fatty swelling on the trunk, birthmarks, and wide feet or hands.", src: "alomari", ref: "cloves-truncal-overgrowth" },
    { age: "First two years", title: "When kidney tumours were found", text: "All four Wilms tumours in the Boston group of 122 were diagnosed by the age of two.", src: "wilms", ref: "cloves-wilms-risk" },
    { age: "From two", title: "Alpelisib becomes an option", text: "Approved from this age for severe disease.", src: "label", ref: "pros-medicines" },
    { age: "While growing", title: "Limbs and spine", text: "Leg length and the curve of the spine are checked as a child grows.", src: "consensus", ref: "cloves-truncal-overgrowth" },
    { age: "Any age", title: "Around an operation", text: "The team plans ahead to prevent clots.", src: "embolism", ref: "cloves-blood-clots" },
  ],
  body: [
    { part: "Trunk", items: [{ name: "Fatty overgrowth", text: "A soft swelling on the back, side, chest or tummy, often under a birthmark.", src: "nord", ref: "cloves-truncal-overgrowth" }] },
    { part: "Blood and lymph vessels", items: [
      { name: "Widened veins", text: "Clots can form in them.", src: "embolism", ref: "cloves-blood-clots" },
      { name: "Lymphatic malformations", text: "Fluid-filled spaces, often inside the fatty swelling.", src: "nord" },
      { name: "Fast-flow vessels", text: "In some people, in or beside the spine.", src: "spine", ref: "cloves-spinal-lesions" },
    ] },
    { part: "Skin", items: [{ name: "Birthmarks and epidermal naevi", text: "Red or purple patches, and raised rough patches.", src: "consensus" }] },
    { part: "Hands, feet and spine", items: [
      { name: "Wide feet, large toes, sandal gap", text: "Can make shoes and walking difficult.", src: "alomari", ref: "cloves-truncal-overgrowth" },
      { name: "Scoliosis and uneven legs", text: "Watched during growth.", src: "consensus" },
    ] },
    { part: "Kidneys", items: [
      { name: "Wilms tumour", text: "A childhood kidney cancer. Most children never get it.", pct: 3.3, of: "122 people, one hospital", src: "wilms", ref: "cloves-wilms-risk" },
      { name: "Differences in shape or size", text: "Including a small or absent kidney.", src: "consensus" },
    ] },
    { part: "Brain", items: [{ name: "Brain overgrowth or seizures", text: "Uncommon, and part of the same family of conditions.", src: "consensus" }] },
  ],
  diagnosis: {
    intro: "Doctors recognise the pattern, then look for the gene change in affected tissue. A negative test is found in 15% to 60% of people with this family of conditions, and does not rule it out.",
    groups: [
      { title: "What the name stands for", items: ["Congenital: present at birth", "Lipomatous Overgrowth: extra fatty tissue", "Vascular malformations: unusual blood or lymph vessels", "Epidermal naevi: raised skin patches", "Spinal or skeletal differences, or Scoliosis"] },
      { title: "Getting the best test", items: ["Ask for a sample from an affected area, such as a small skin biopsy", "If an operation is planned, ask for tissue to be kept for testing", "Fresh tissue works better than cells grown in a laboratory", "The laboratory needs deep sequencing, which finds changes in a few cells", "In England, the NHS test is R110, segmental overgrowth disorders"] },
    ],
    note: "Proteus syndrome and Klippel-Trenaunay syndrome can look similar.", src: "consensus",
  },
  treatments: [
    { name: "Alpelisib (Vijoice)", use: "Severe disease, from age two", shows: "Overgrowth shrank by a fifth or more in a minority; some felt better without that", watch: "High blood sugar, diarrhoea, mouth sores; harmful in pregnancy", standing: "Approved", src: "label", ref: "pros-medicines" },
    { name: "Sirolimus", use: "Overgrowth and vessel malformations", shows: "In 23 people, average growth slowed from 7.9% to 0.71% over equal periods", watch: "7 of 39 people stopped because of side effects", standing: "In use", src: "sirolimus", ref: "pros-medicines" },
    { name: "Debulking surgery", use: "Pain or lost movement", shows: "Usually the first choice for fatty masses", watch: "Tissue can grow back; clots need preventing", standing: "In use", src: "consensus" },
    { name: "Sclerotherapy and embolisation", use: "Vein and lymph malformations", shows: "Shrinks vessels without open surgery", watch: "Scarring and swelling", standing: "In use", src: "consensus" },
    { name: "Compression, lymph drainage and laser", use: "Swelling and birthmarks", shows: "Eases symptoms", watch: "Weigh benefit and risk for each person", standing: "In use", src: "consensus" },
    { name: "Zovegalisib (RLY-2608)", use: "Overgrowth, from age two", shows: "Recruiting; no results posted", watch: "Experimental", standing: "In trials", src: "relay", ref: "nct06789913" },
    { name: "Risovalisib (CYH33)", use: "Overgrowth and malformations", shows: "Recruiting; no results posted", watch: "Experimental", standing: "In trials", src: "haihe", ref: "nct06975618" },
    { name: "KP-001", use: "Malformations, including CLOVES", shows: "Recruiting; compared with placebo", watch: "Experimental", standing: "In trials", src: "kaken", ref: "nct07285005" },
    { name: "Taselisib", use: "Overgrowth", shows: "Trial stopped early", watch: "Serious side effects", standing: "Stopped", src: "totem", ref: "nct03290092" },
    { name: "Miransertib", use: "Overgrowth", shows: "Trial ended early", watch: "Business reasons, the registry says", standing: "Stopped", src: "mosaic", ref: "nct03094832" },
  ],
  results: [
    { title: "Alpelisib by week 48", what: "People whose overgrowth responded (EPIK-P2, all PROS)", unit: "%", rows: [{ name: "Ages 6 to 17", value: 23.2 }, { name: "Adults", value: 16.7 }], src: "epikp2" },
    { title: "Alpelisib at week 16: ages 6 to 17", what: "People whose overgrowth responded (EPIK-P2)", unit: "%", rows: [{ name: "Alpelisib", value: 8.9 }, { name: "Placebo", value: 0, control: true }], src: "epikp2" },
    { title: "Alpelisib at week 16: adults", what: "People whose overgrowth responded (EPIK-P2)", unit: "%", rows: [{ name: "Alpelisib", value: 11.1 }, { name: "Placebo", value: 0, control: true }], src: "epikp2" },
    { title: "Alpelisib at week 24, before approval", what: "FDA's count of 37 people, 81% with CLOVES (EPIK-P1, no placebo)", unit: "%", rows: [{ name: "Alpelisib", value: 27 }], src: "fda" },
  ],
  disputes: [
    { q: "Should children have regular kidney ultrasounds?", a: "Boston: 4 of 122 people with CLOVES had Wilms tumour. Consider a scan every three months until seven.", b: "France: across the wider family of conditions, 267 people were studied and the risk judged under 5%, too low for routine scans.", now: "The two studied different groups: CLOVES alone, and all PROS. There is no international agreement, so ask your team what they advise and why.", srcs: ["wilms", "faivre"] },
    { q: "How much does alpelisib help?", a: "Reports by doctors: 111 of 114 people improved in some way.", b: "Placebo-controlled trial: the overgrowth shrank enough to count in about one in five.", now: "They measure different things. Feeling better is not the same as a fifth less volume, and successes are more likely to be reported.", srcs: ["review", "epikp2"] },
  ],
  ask: [
    { when: "Just diagnosed", qs: ["Which tissue will you test, and does the laboratory use deep sequencing?", "Is there a vascular anomalies centre we can be referred to?", "Are any vessels near the spine or in the chest affected?", "Do you advise kidney ultrasounds? How often, and until when?"] },
    { when: "Before an operation", qs: ["What is the clot risk, and how will you prevent one?", "Is there a less invasive option, or a medicine to try first?", "How likely is it to grow back?", "Can tissue be kept for gene testing?"] },
    { when: "Considering a medicine", qs: ["What are we hoping to change: size, pain, bleeding or movement?", "How will blood sugar and growth be checked?", "How will we decide whether to carry on?", "Is there a trial we could join?"] },
  ],
  help: [
    { name: "CLOVES Syndrome Community", what: "Family support, a welcome pack and the patient registry", where: "International", url: "https://clovessyndrome.org" },
    { name: "VASCERN vascular anomalies group", what: "A map of expert centres across Europe", where: "Europe", url: "https://vascern.eu/group/vascular-anomalies/" },
    { name: "K-T Support Group", what: "Support for related conditions, and grants towards gene testing in K-T", where: "US", url: "https://k-t.org/" },
    { name: "NORD", what: "A plain report on CLOVES, written by a Boston specialist", where: "US", url: "https://rarediseases.org/rare-diseases/cloves-syndrome/" },
  ],
  how: { steps: ["Before birth, one cell gains a change in PIK3CA", "Only cells descended from it carry the change", "A growth signal stays switched on in those cells", "Fat, vessels, skin and bone overgrow in patches", "Alpelisib blocks the signal, while it is taken"], src: "review2021" },
  family: [
    { q: "Did a parent pass it on?", a: "No. The change happens by chance after conception. Nothing a parent did caused it.", src: "kurek" },
    { q: "Could a brother or sister have it?", a: "It is not inherited, so it is not expected in other children.", src: "kurek" },
    { q: "Can someone with CLOVES pass it on?", a: "It is described as not hereditary: the change is thought not to be survivable if it were in every cell. Ask a genetics clinic about your own situation.", src: "review2021" },
    { q: "Why is everyone so different?", a: "It depends on when the change happened, which cells carry it and how strong it is.", src: "cohort" },
    { q: "Why was the blood test negative?", a: "Blood usually does not carry the change. Affected skin or tissue gives the best chance.", src: "kuentz" },
    { q: "Does the PIK3CA change mean cancer?", a: "No. Some cancers carry the same change, but most growths in this family of conditions are benign.", src: "consensus" },
  ],
  living: [
    { title: "Pain", text: "In a US study of 77 people with PROS, pain and loss of physical function affected life most, and persisted over the year. Ask for a pain plan.", src: "qol" },
    { title: "Moving and footwear", text: "Uneven legs and wide feet may need orthopaedic care, physiotherapy and adapted shoes.", src: "consensus" },
    { title: "Skin and lymph care", text: "Compression and lymph drainage can ease swelling. Ask what to do if skin becomes hot, red or weeping.", src: "consensus" },
    { title: "Appearance and wellbeing", text: "Psychological support is recommended for the person and the family from diagnosis.", src: "consensus" },
    { title: "School", text: "An individual plan can cover stairs, seating, physical education and time off for treatment.", src: "consensus" },
    { title: "Pregnancy and contraception", text: "Talk to a specialist first: alpelisib can harm a baby in the womb, and clot risk should be considered when choosing contraception.", src: "label" },
    { title: "Operations and anaesthetics", text: "Give every team a letter naming CLOVES, the clot risk and any vessels near the spine.", src: "embolism" },
    { title: "Growing up", text: "Most studies are of children. Ask early who leads care in adulthood.", src: "consensus" },
  ],
  alike: [
    { name: "Proteus syndrome", tell: "A change in AKT1. Overgrowth starts after birth and distorts bone.", src: "sapp" },
    { name: "Klippel-Trenaunay syndrome", tell: "Birthmark, veins and overgrowth, usually of one limb. Often the same gene.", src: "kts" },
    { name: "MCAP", tell: "The same gene, with a large brain and a netlike birthmark.", src: "consensus" },
    { name: "Other vessel conditions", tell: "Some people who look as if they have PROS have changes in GNAQ, GNA11, RASA1 or TEK.", src: "cohort" },
  ],
  history: [
    { year: "1867", text: "A German doctor, Hermann Friedberg, publishes what may be the first description.", src: "nord" },
    { year: "2007", text: "Seven people thought to have Proteus syndrome are recognised as different: CLOVE.", src: "sapp" },
    { year: "2009", text: "Eighteen more are described, and the S is added.", src: "alomari" },
    { year: "2012", text: "The cause is found: PIK3CA.", src: "kurek" },
    { year: "2015", text: "The family name PROS is agreed.", src: "criteria" },
    { year: "2018", text: "Nineteen people improve on alpelisib.", src: "venot" },
    { year: "2022", text: "Alpelisib is approved in the US.", src: "fda" },
    { year: "2026", text: "The European Union authorises it, conditionally.", src: "ema" },
  ],
  unknowns: ["How many people have CLOVES.", "What taking alpelisib for many years does to a growing child.", "Who will respond to a medicine, and who will not.", "Whether regular kidney scans save lives in CLOVES.", "How people fare over a whole lifetime: most studies are of children."],
  sources: {
    kurek: doi("Kurek 2012, the cause of CLOVES", "10.1016/j.ajhg.2012.05.006"), alomari: doi("Alomari 2009, 18 people", "10.1097/mcd.0b013e328317a716"), embolism: doi("Alomari 2010, clots", "10.1016/j.jtcvs.2010.04.023"), spine: doi("Alomari 2011, spine", "10.3174/ajnr.a2349"), wilms: doi("Peterman 2017, Wilms tumour", "10.1002/pbc.26684"), faivre: doi("Faivre 2023, cancer risk in 267 people", "10.1111/cge.14410"),
    consensus: doi("Italian expert consensus, 2023", "10.3390/genes14122134"), prenatal: doi("Henuzet 2025, before birth", "10.7759/cureus.88455"), sirolimus: doi("Parker 2019, sirolimus", "10.1038/s41436-018-0297-9"), fda: doi("FDA review, 2024", "10.1158/1078-0432.ccr-23-1270"), review: doi("Pellegrino 2026, 114 people", "10.3390/cells15090788"),
    review2021: doi("Pagliazzi 2021, review and case", "10.3389/fped.2021.732836"), cohort: doi("Mussa 2023, 1,007 people", "10.1136/jmedgenet-2021-108093"), kuentz: doi("Kuentz 2017, gene testing", "10.1038/gim.2016.220"), qol: doi("Bollu 2026, quality of life", "10.1002/1545-5017.70368"), sapp: doi("Sapp 2007, first description", "10.1002/ajmg.a.32023"), kts: doi("Vahidnezhad 2016, Klippel-Trenaunay and PIK3CA", "10.1111/exd.12826"), criteria: doi("PROS criteria, 2015", "10.1002/ajmg.a.36836"), venot: doi("Venot 2018, alpelisib", "10.1038/s41586-018-0217-9"), ema: { label: "European Medicines Agency: Vijoice", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/vijoice" },
    label: { label: "Vijoice label (FDA, October 2026)", url: "https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=VIJOICE" }, nord: { label: "NORD report on CLOVES", url: "https://rarediseases.org/rare-diseases/cloves-syndrome/" }, epikp2: { label: "EPIK-P2 posted results", url: "https://clinicaltrials.gov/study/NCT04589650" },
    relay: { label: "ReInspire trial", url: "https://clinicaltrials.gov/study/NCT06789913" }, haihe: { label: "CYH33 trial", url: "https://clinicaltrials.gov/study/NCT06975618" }, kaken: { label: "S-KY trial", url: "https://clinicaltrials.gov/study/NCT07285005" }, totem: { label: "TOTEM trial", url: "https://clinicaltrials.gov/study/NCT03290092" }, mosaic: { label: "MOSAIC trial", url: "https://clinicaltrials.gov/study/NCT03094832" },
  },
};

/** Hand-built pages (src/data/rare/hand/) replace what the pipeline wrote for the same disease. */
export const DOSSIERS: Record<string, Dossier> = { "tuberous-sclerosis-complex": tsc, "cloves-syndrome": cloves, "neurofibromatosis-type-1": nf1, "von-hippel-lindau-disease": vhl, "systemic-mastocytosis": sm };
