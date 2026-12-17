import type { Dossier, Src } from "../dossiers";
import type { Schedule } from "@/lib/surveillance";

/**
 * Systemic mastocytosis (ORPHA:2467), written by hand. Every figure below was read in the abstract, full text, label or
 * regulator page named in `sources`; identifiers were resolved through Europe PMC, openFDA and ClinicalTrials.gov.
 * Survival and life expectancy are left out on purpose, as for every rare-disease page.
 */
const doi = (label: string, d: string): Src => ({ label, url: `https://doi.org/${d}` });
const dailymed = (label: string, setid: string): Src => ({ label, url: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setid}` });
const ctgov = (label: string, nct: string): Src => ({ label, url: `https://clinicaltrials.gov/study/${nct}` });

export const dossier: Dossier = {
  facts: [
    { value: "0.89 in 100,000", label: "adults diagnosed each year in Denmark's national registries, 1997 to 2010", src: "cohen" },
    { value: "82%", label: "of the people in that registry had the indolent form", src: "cohen" },
    { value: "93%", label: "of adults carry the KIT D816V change in their mast cells, in one prospective study of 113", src: "garcia" },
    { value: "25 mg or 200 mg", label: "the daily avapritinib dose for indolent and for advanced disease: one medicine, two different uses", src: "ayvakit" },
  ],
  urgent: [
    { sign: "Swelling of the lips, mouth or throat, struggling to breathe, or feeling faint after flushing", why: "This can be anaphylaxis. Use an adrenaline auto-injector if you have one, call 999 and lie down.", src: "nhsana" },
    { sign: "Feeling faint or unwell after a bee or wasp sting", why: "Stings were the commonest trigger of anaphylaxis in people with SM in one centre. Treat it as anaphylaxis.", src: "gulen" },
    { sign: "On avapritinib: a sudden severe headache, vomiting, a change in sight or new confusion", why: "These can be signs of bleeding in the brain. The label says to seek medical help immediately.", src: "ayvakit" },
    { sign: "On midostaurin: a new cough or breathlessness", why: "The label warns of lung inflammation, which has been fatal, and says to stop the medicine if signs appear. Tell the team the same day.", src: "rydapt" },
  ],
  ages: [
    { age: "Childhood", title: "Usually skin only, and it often clears", text: "In 272 children followed for at least eight years, the skin form cleared in 210 (77%), after about six years on average.", src: "children" },
    { age: "Adulthood", title: "Severe allergic reactions become commoner", text: "In 120 people with mastocytosis, 49% of adults had had anaphylaxis, against 9% of children.", src: "brockow" },
    { age: "Around 50", title: "Indolent and smouldering SM are usually found", text: "The median age was 49 among the 518 people with these forms in a Mayo Clinic series of 910.", src: "aperna", ref: "indolent-systemic-mastocytosis" },
    { age: "Over 60", title: "Advanced forms are more common", text: "At the Mayo Clinic the median age was 63 with aggressive SM and 67 with SM and an associated blood cancer.", src: "aperna", ref: "advanced-systemic-mastocytosis" },
    { age: "From 18", title: "The approved medicines are for adults", text: "Avapritinib, midostaurin and imatinib are licensed for adults with SM, and the main trials enrol from 18.", src: "ayvakit", ref: "avapritinib" },
    { age: "Any adult age", title: "Bones thin, in men as well as women", text: "In one cohort of 82 people with indolent SM, a fifth had osteoporosis and 17 had broken a bone in the spine.", src: "rossini" },
  ],
  body: [
    { part: "Skin", items: [
      { name: "Brownish spots (urticaria pigmentosa)", text: "Spots that swell or itch when rubbed. Their absence does not rule out SM.", pct: 70.2, of: "84 adults with SM, one centre", src: "gulen" },
      { name: "Flushing and itching", text: "Often in episodes, with triggers such as exertion or stress.", src: "nhs" },
    ] },
    { part: "Immune system", items: [
      { name: "Anaphylaxis", text: "Most often after a bee or wasp sting; in 14 of 36 no cause was found.", pct: 42.9, of: "84 adults with SM, one centre", src: "gulen" },
      { name: "Hereditary alpha-tryptasaemia as well", text: "An inherited extra copy of a tryptase gene, more often found alongside SM and linked to more anaphylaxis.", pct: 12.6, of: "556 people with mastocytosis, French registry", src: "polivka" },
    ] },
    { part: "Gut", items: [
      { name: "Diarrhoea", text: "Can look like irritable bowel syndrome.", pct: 33.9, of: "83 people with mastocytosis, one French study", src: "sokol" },
      { name: "Bloating", text: "Against 7.2% of matched healthy people.", pct: 33, of: "83 people with mastocytosis, one French study", src: "sokol" },
      { name: "Abdominal pain", text: "Against 4.8% of matched healthy people.", pct: 27.3, of: "83 people with mastocytosis, one French study", src: "sokol" },
      { name: "Nausea", text: "Against 8.4% of matched healthy people.", pct: 23, of: "83 people with mastocytosis, one French study", src: "sokol" },
    ] },
    { part: "Bones", items: [
      { name: "Osteoporosis", text: "Found in men as well as women: 9 of the 16 were men. Some spine fractures happened with a near-normal scan.", pct: 20, of: "a cohort of people with indolent SM", src: "rossini" },
      { name: "Large bone holes with a fracture", text: "Only holes of 2 cm or more with a fracture count as organ damage.", src: "valent" },
    ] },
    { part: "Bone marrow and blood", items: [
      { name: "KIT D816V in mast cells", text: "The change that drives most SM. Rarely absent, more often in the well-differentiated form.", pct: 93, of: "113 adults, Spanish network", src: "garcia", ref: "kit-d816v" },
      { name: "Clusters of mast cells", text: "The major sign on a marrow biopsy.", pct: 71.4, of: "84 adults with SM, one centre", src: "gulen" },
      { name: "Anaemia in SM with a myeloid neoplasm", text: "Far more common than in the milder forms.", pct: 75, of: "235 people, Mayo Clinic", src: "aperna", ref: "advanced-systemic-mastocytosis" },
      { name: "Anaemia in indolent or smouldering SM", text: "For comparison, in the same series.", pct: 13, of: "552 people, Mayo Clinic", src: "aperna", ref: "indolent-systemic-mastocytosis" },
    ] },
    { part: "Liver, spleen and gut wall", items: [
      { name: "Raised alkaline phosphatase", text: "A liver and bone blood test, more often raised in the advanced forms.", pct: 45, of: "910 people, Mayo Clinic", src: "aperna" },
      { name: "Organ damage (C-findings)", text: "Fluid in the abdomen with liver damage, a large spleen with low counts, or poor absorption with low albumin. Any one makes the disease advanced.", src: "valent", ref: "advanced-systemic-mastocytosis" },
    ] },
  ],
  diagnosis: {
    intro: "SM is diagnosed when the major sign and at least one minor sign, or three minor signs, are found. Most of the evidence comes from a bone marrow biopsy. The form is then set by the B-findings (a heavy load of mast cells without damage) and C-findings (damage to organs).",
    groups: [
      { title: "The major sign", items: ["Dense clusters of at least 15 mast cells in the bone marrow, or in another organ outside the skin"] },
      { title: "Minor signs", items: ["At least 25% of mast cells are spindle-shaped or unusual", "A KIT change at codon 816, or another change known to switch KIT on", "Mast cells carry CD2, CD25 or CD30", "Basal tryptase above 20 ng/mL, measured when well, adjusted for hereditary alpha-tryptasaemia, and not counted if another myeloid blood cancer is present"] },
      { title: "Tests usually done", items: ["Basal serum tryptase", "A very sensitive KIT D816V test on blood (ASO-qPCR or digital PCR)", "Bone marrow biopsy and aspirate, stained for CD117, CD25, CD2 and CD30", "In advanced disease, a gene panel including SRSF2, ASXL1 and RUNX1", "Bone density scan"] },
      { title: "B-findings: heavy load, no damage", items: ["Marrow 30% or more mast cells, tryptase 200 ng/mL or more, or KIT D816V in 10% or more of blood or marrow cells", "Signs of over-production or dysplasia in the marrow that fall short of another cancer", "A large liver or spleen, or lymph nodes over 2 cm, without damage"] },
      { title: "C-findings: damage caused by mast cells", items: ["Neutrophils below 1, haemoglobin below 10 g/dL, or platelets below 100", "Liver damage with fluid in the abdomen", "A large spleen with low blood counts", "Poor absorption from the gut with low albumin", "A bone hole of 2 cm or more with a fracture"] },
      { title: "The forms", items: ["Bone marrow mastocytosis (WHO only): no skin spots, no B-findings, tryptase below 125", "Indolent SM: no more than one B-finding, no C-finding", "Smouldering SM: two or three B-findings, no C-finding", "Aggressive SM: at least one C-finding", "SM with an associated blood cancer (WHO) or myeloid neoplasm (ICC)", "Mast cell leukaemia: 20% or more mast cells on the marrow smear"] },
    ],
    note: "The WHO 5th edition and the International Consensus Classification, both 2022, mostly agree. They differ on bone marrow mastocytosis, on whether a lymphoid cancer counts alongside SM, and on mast cell leukaemia, where the ICC also requires immature mast cells. See where experts differ.",
    src: "valent",
  },
  treatments: [
    { name: "Avapritinib (Ayvakit), 200 mg", use: "Advanced SM: aggressive SM, SM with a blood cancer, mast cell leukaemia", shows: "Remission in 57% of 53 people by the FDA's count; median time to response 2.1 months", watch: "Not advised if platelets are below 50; bleeding in the brain (2.7% with platelets above 50), memory and thinking effects, swelling. In the EU, only after one earlier treatment", standing: "Approved", src: "ayvakit", ref: "avapritinib" },
    { name: "Avapritinib (Ayvakit), 25 mg", use: "Indolent SM with symptoms not controlled by other medicines", shows: "Symptom score fell 15.6 points, against 9.2 on placebo; tryptase halved in 54%, against none", watch: "Swelling round the eyes, dizziness, flushing. The dose can rise to 50 mg after six months. NICE has not yet decided", standing: "Approved", src: "pioneer", ref: "avapritinib" },
    { name: "Midostaurin (Rydapt)", use: "Aggressive SM, SM with a blood cancer, mast cell leukaemia", shows: "Responses in 60% by the trial's own measure; 17% to 28% by stricter ones", watch: "Nausea, vomiting and diarrhoea; dose cut in 56%; lung inflammation; can harm an unborn baby", standing: "Approved", src: "gotlib", ref: "midostaurin" },
    { name: "Imatinib (Gleevec)", use: "Aggressive SM without KIT D816V, or with the KIT status unknown (US)", shows: "Responses mainly in people without D816V, in 28 people pooled from a small trial and case reports", watch: "The label says people with D816V should not take it, and it is not advised for indolent SM", standing: "Approved", src: "gleevec", ref: "imatinib" },
    { name: "Oral cromolyn (Gastrocrom)", use: "Mastocytosis symptoms", shows: "Less diarrhoea, flushing, headache, itching and stomach pain in some people", watch: "Approved in the US; in France it is made up specially and used off-label", standing: "Approved", src: "gastrocrom" },
    { name: "Antihistamines (H1 and H2)", use: "Itching, flushing and gut symptoms", shows: "The first treatment for symptoms; it often takes three to six months to settle them", watch: "Off-label for SM; some cause drowsiness", standing: "In use", src: "french" },
    { name: "Montelukast", use: "Itching, flushing, bladder and gut symptoms", shows: "Can ease itching and flushing, and bladder or gut symptoms", watch: "Off-label for SM", standing: "In use", src: "french" },
    { name: "Omalizumab", use: "Mast cell symptoms in indolent mastocytosis", shows: "Helped in retrospective studies", watch: "Off-label; the first two injections are usually given in hospital", standing: "In use", src: "french" },
    { name: "Adrenaline auto-injector", use: "Anaphylaxis", shows: "The emergency treatment; carry two", watch: "Who should carry one is debated: see where experts differ", standing: "In use", src: "french" },
    { name: "Venom immunotherapy", use: "Proven bee or wasp venom allergy", shows: "The only proven protection against a reaction to a new sting", watch: "May protect less in SM; how long to continue is not known", standing: "In use", src: "french" },
    { name: "Bone treatment", use: "Osteoporosis or spine fractures", shows: "Calcium and vitamin D for all; bisphosphonates such as zoledronic acid for severe bone loss", watch: "If denosumab is stopped, bone loss can rebound", standing: "In use", src: "french", ref: "zoledronic-acid" },
    { name: "Cladribine", use: "Advanced SM", shows: "Responses in 41% first line and 35% second line in a German registry", watch: "Given in cycles; fewer than three cycles went with poorer results in the registry", standing: "In use", src: "cladribine", ref: "cladribine" },
    { name: "Interferon alfa", use: "Advanced SM", shows: "An older option", watch: "A shrinking role since KIT-blocking pills arrived", standing: "In use", src: "pardanani", ref: "interferon-alfa" },
    { name: "Stem cell transplant from a donor", use: "Selected people with advanced SM, above all with acute myeloid leukaemia", shows: "In a European registry, a benefit was seen only with SM and acute myeloid leukaemia", watch: "Serious risks; in the same registry, response to KIT-blocking pills mattered more", standing: "In use", src: "haug", ref: "allogeneic-hsct" },
    { name: "Bezuclastinib", use: "Non-advanced SM (Summit); advanced SM (Apex)", shows: "Summit: symptoms fell 24.3 points, against 15.4 on placebo; tryptase halved in 87%", watch: "Hair colour change in 70%; raised liver tests made 6% stop", standing: "In trials", src: "summit", ref: "nct05186753" },
    { name: "Elenestinib", use: "Indolent SM (HARBOR, against placebo)", shows: "Recruiting; no results posted", watch: "Experimental", standing: "In trials", src: "harbor", ref: "nct04910685" },
    { name: "Avapritinib with decitabine", use: "SM with an associated blood cancer", shows: "Phase 1, recruiting", watch: "Experimental", standing: "In trials", src: "moffitt" },
  ],
  results: [
    { title: "Avapritinib in indolent SM", what: "People whose tryptase at least halved by week 24 (PIONEER)", unit: "%", rows: [{ name: "Avapritinib 25 mg", value: 54 }, { name: "Placebo", value: 0, control: true }], src: "pioneer" },
    { title: "Bezuclastinib in non-advanced SM", what: "People whose tryptase at least halved by week 24 (Summit)", unit: "%", rows: [{ name: "Bezuclastinib 100 mg", value: 87.4 }, { name: "Placebo", value: 0, control: true }], src: "summit" },
    { title: "Avapritinib in advanced SM, by form", what: "Remission, counted by the FDA from EXPLORER and PATHFINDER (no comparison group)", unit: "%", rows: [{ name: "All 53 people", value: 57 }, { name: "SM with a blood cancer (40)", value: 58 }, { name: "Mast cell leukaemia (11)", value: 45 }], src: "ayvakit" },
    { title: "Avapritinib in advanced SM, counted by the trials", what: "Response including clinical improvement, as each paper reported it", unit: "%", rows: [{ name: "EXPLORER (53 people)", value: 75 }, { name: "PATHFINDER (32 people)", value: 75 }], src: "pathfinder" },
    { title: "Midostaurin, as the FDA counts it", what: "The same single-arm trial, by two yardsticks (the paper reported 60% by its own)", unit: "%", rows: [{ name: "Remission by 6 cycles (89 people)", value: 21 }, { name: "International criteria (115 people)", value: 17 }], src: "rydapt" },
    { title: "Cladribine in advanced SM", what: "Response in a German registry (46 people)", unit: "%", rows: [{ name: "First line", value: 41 }, { name: "Second line", value: 35 }], src: "cladribine" },
  ],
  disputes: [
    { q: "How well does midostaurin work?", a: "The 2016 trial: 60% of 89 people responded, judged by the trial's own criteria.", b: "Stricter international criteria applied to the same trial: 17% (FDA) or 28% (EMA).", now: "The numbers measure different things. Ask which yardstick a figure uses before comparing medicines.", srcs: ["gotlib", "rydapt", "emarydapt"] },
    { q: "Avapritinib first, or only after another medicine?", a: "US label: any adult with advanced SM. NICE recommends it, and a comparison with past patients given midostaurin or cladribine favoured avapritinib.", b: "EU licence: only after at least one earlier treatment. No randomised trial has compared the medicines.", now: "The evidence is single-arm trials and comparisons with past patients. Ask your team which they advise, and why.", srcs: ["ayvakit", "emaayvakyt", "nice1012", "reiter"] },
    { q: "Is a KIT-blocking pill worth taking for indolent SM?", a: "In two placebo trials, symptoms and the mast cell load fell more with avapritinib (PIONEER) and bezuclastinib (Summit).", b: "Symptoms also improved on placebo, by 9.2 and 15.4 points. Long-term safety is still being studied, and how long to take them is not known.", now: "Approved in the US and the EU. NICE could not make a recommendation and expects to restart in April 2027.", srcs: ["pioneer", "summit", "french", "emaayvakyt", "niceism"] },
    { q: "WHO or ICC: which classification?", a: "WHO 5th edition: keeps bone marrow mastocytosis as its own form, and counts lymphoid as well as myeloid cancers alongside SM.", b: "ICC: no separate bone marrow form, only myeloid cancers alongside SM, and immature cells needed for mast cell leukaemia.", now: "A Mayo study of 910 people found the ICC groups separated more clearly. Experts have proposed harmonising the two.", srcs: ["aperna", "harmonise"] },
    { q: "Who should have a stem cell transplant?", a: "A European registry of 631 people: a benefit was seen only in SM with acute myeloid leukaemia.", b: "A German registry: results depended on how well the disease responded before transplant, more than on the transplant itself.", now: "Transplant is for selected people with advanced SM. Ask whether you are a candidate, and when.", srcs: ["haug", "lubkehct"] },
    { q: "Who should carry adrenaline?", a: "A German study of 120 people: recommends an emergency kit including adrenaline for adults with mastocytosis.", b: "French guidelines: suggested for people who have already had a severe reaction.", now: "Ask your team whether you should carry it. The NHS advises carrying two once one is prescribed.", srcs: ["brockow", "french", "nhsana"] },
    { q: "How common is each form?", a: "Denmark's national registry: 82% indolent, 4% with an associated blood cancer.", b: "Mayo Clinic: 46% indolent and 40% with an associated blood cancer.", now: "One counts a whole country; the other, people seen at one specialist centre.", srcs: ["cohen", "lim"] },
  ],
  ask: [
    { when: "Just diagnosed", qs: ["Which form do I have, under WHO and under ICC?", "Was my tryptase checked for hereditary alpha-tryptasaemia?", "Do I need a bone density scan?", "Should I carry adrenaline, and who will show me how to use it?", "Can I be seen at a mastocytosis centre?"] },
    { when: "Choosing a treatment for advanced SM", qs: ["Which medicine first, and why that one?", "What is my platelet count, and does it rule anything out?", "Which tests will show whether it is working, and how often?", "Should I be assessed for a transplant?", "Is there a trial I could join?"] },
    { when: "Indolent SM with symptoms", qs: ["Which symptom medicines have we not yet tried?", "Would avapritinib or a trial be an option, and is it funded here?", "How will we judge if it helps, and when could I stop?", "What should I avoid, and what triggered my reactions?"] },
    { when: "Before an operation, a sting season or a pregnancy", qs: ["Has the anaesthetist been told I have SM?", "Should I have venom immunotherapy, and for how long?", "Which of my medicines are safe in pregnancy?", "What should I do if I react during labour or a procedure?"] },
  ],
  help: [
    { name: "UK Mastocytosis Support Group", what: "Support, and information on triggers, self-care and anaesthesia", where: "UK", url: "https://ukmasto.org" },
    { name: "The Mast Cell Disease Society (TMS)", what: "Patient support, education and research for mast cell diseases", where: "US", url: "https://tmsforacure.org" },
    { name: "NHS: mastocytosis", what: "A plain overview of symptoms and treatment", where: "UK", url: "https://www.nhs.uk/conditions/mastocytosis/" },
    { name: "NORD: mastocytosis", what: "A plain report on the disease and its forms", where: "US", url: "https://rarediseases.org/rare-diseases/mastocytosis/" },
  ],
  how: { steps: ["KIT is a switch on mast cells, normally turned on by a signal called stem cell factor", "A change called D816V jams the switch on, with no signal needed", "The change arises in a blood-forming cell in the bone marrow", "Mast cells build up in the marrow, skin, bones, gut, liver or spleen", "They release histamine and other chemicals: flushing, itching, gut upset and sometimes collapse", "KIT-blocking pills such as avapritinib target the jammed switch"], src: "french" },
  family: [
    { q: "Did I inherit it?", a: "Usually not. The KIT change is acquired during life, in blood-forming cells, and is not present from conception.", src: "nedoszytko" },
    { q: "Is anything inherited?", a: "Hereditary alpha-tryptasaemia, an extra copy of a tryptase gene, runs in families. It was found in 12.6% of people with mastocytosis, against 5.7% of the general population, and was linked to more anaphylaxis.", src: "polivka" },
    { q: "A relative has a raised tryptase. Do they have SM?", a: "Not necessarily. A raised basal tryptase is found in 4% to 6% of people, and is usually explained by the inherited extra gene copy.", src: "lyons" },
    { q: "Will a child's skin mastocytosis become SM?", a: "Usually not. In 272 children followed for at least eight years, the skin form cleared in 77%. KIT D816V is found in only about half of affected children.", src: "children" },
    { q: "Will indolent SM turn into advanced SM?", a: "Uncommonly: fewer than 5% of people with indolent SM progress, according to a 2021 review.", src: "nedoszytko" },
    { q: "Can I have a baby?", a: "In 23 pregnancies in 17 women in Poland, symptoms worsened in four women and none had anaphylaxis. The authors found no reason against pregnancy when the disease is controlled.", src: "pregnancy" },
  ],
  living: [
    { title: "Triggers", text: "Certain foods and medicines, hard exercise and sudden heat or cold can set off symptoms, especially together. Avoid only what has caused a reaction before.", src: "french" },
    { title: "Operations and anaesthetics", text: "Tell the anaesthetist in advance. Published plans cover premedication, which drugs to avoid and watching for low blood pressure.", src: "french" },
    { title: "Stings", text: "Venom immunotherapy is the only proven protection for people with bee or wasp venom allergy. It may need to continue for longer in SM.", src: "french" },
    { title: "Bones", text: "Calcium, vitamin D, exercise, not smoking and preventing falls all help. A bone scan every two to three years is advised.", src: "french" },
    { title: "Vaccines", text: "Mastocytosis itself does not rule out vaccines. After cladribine, live vaccines are avoided for at least 18 months.", src: "french" },
    { title: "Tiredness, memory and mood", text: "Fatigue, bone and joint pain, memory problems, anxiety and poor sleep are recognised. Treatment can add side effects of its own.", src: "french" },
    { title: "Pregnancy", text: "Plan ahead with the team. In one Polish series, one woman had a caesarean because of mastocytosis and two had an epidural, without anaesthetic problems.", src: "pregnancy" },
    { title: "Support", text: "The UK charity has information on mast cell diseases, triggers, self-care and anaesthesia.", src: "ukmasto" },
  ],
  alike: [
    { name: "Hereditary alpha-tryptasaemia", tell: "Raised tryptase, flushing and gut symptoms from an inherited gene copy, without clusters of abnormal mast cells.", src: "lyons" },
    { name: "Mast cell activation syndrome", tell: "Episodes of mast cell symptoms. It can be clonal, linked to an allergy, or have no cause found.", src: "valent" },
    { name: "Cutaneous mastocytosis", tell: "Mast cells in the skin only; most common in children.", src: "valent" },
    { name: "Irritable bowel syndrome", tell: "The gut symptoms of mastocytosis can look just like it.", src: "sokol" },
    { name: "Well-differentiated SM", tell: "Round, well-filled mast cells, usually without KIT D816V or CD25, but with CD30. Some respond to imatinib.", src: "valent" },
    { name: "Other myeloid blood cancers", tell: "They can raise tryptase too, which is why it does not count towards SM when one is present.", src: "valent" },
  ],
  history: [
    { year: "1995", text: "The KIT D816V change is found in the blood of people with mastocytosis.", src: "nagata" },
    { year: "2006", text: "A Spanish study finds the change in 93% of adults with SM.", src: "garcia" },
    { year: "2014", text: "The first population-based count, from Denmark.", src: "cohen" },
    { year: "2016", text: "The midostaurin trial in advanced SM is published.", src: "gotlib" },
    { year: "2016", text: "Extra copies of a tryptase gene are found to explain hereditary alpha-tryptasaemia.", src: "lyons" },
    { year: "2017", text: "Midostaurin is approved for advanced SM in the US, in April.", src: "kasamon" },
    { year: "2017", text: "The EU authorises midostaurin, in September.", src: "emarydapt" },
    { year: "2021", text: "Avapritinib is approved in the US for advanced SM.", src: "fda21" },
    { year: "2021", text: "NICE recommends midostaurin for advanced SM.", src: "nice728" },
    { year: "2022", text: "The WHO 5th edition and the ICC publish their classifications.", src: "who5" },
    { year: "2023", text: "Avapritinib is approved in the US for indolent SM, the first medicine for that form.", src: "fda23" },
    { year: "2024", text: "NICE recommends avapritinib for advanced SM.", src: "nice1012" },
    { year: "2026", text: "Summit reports bezuclastinib against placebo in non-advanced SM.", src: "summit" },
    { year: "2026", text: "The US allows the indolent SM dose of avapritinib to rise to 50 mg.", src: "fda26" },
  ],
  unknowns: [
    "How long KIT-blocking pills should be taken, and whether they can be stopped.",
    "The long-term safety of taking avapritinib for years in indolent SM.",
    "Whether treating indolent SM early changes its long-term course.",
    "Which medicine is best first in advanced SM: none has been compared in a randomised trial.",
    "Who gains from a stem cell transplant, beyond SM with acute myeloid leukaemia.",
    "The best way to adjust tryptase for hereditary alpha-tryptasaemia.",
    "Whether venom immunotherapy must continue for life.",
    "The right dose of midostaurin.",
  ],
  sources: {
    pioneer: doi("PIONEER, avapritinib in indolent SM, 2023", "10.1056/EVIDoa2200339"), pathfinder: doi("PATHFINDER, avapritinib in advanced SM, 2021", "10.1038/s41591-021-01539-8"), explorer: doi("EXPLORER, avapritinib in advanced SM, 2021", "10.1038/s41591-021-01538-9"),
    gotlib: doi("Gotlib 2016, midostaurin in advanced SM", "10.1056/NEJMoa1513098"), kasamon: doi("FDA approval summary, midostaurin, 2018", "10.1634/theoncologist.2018-0222"), summit: doi("Summit, bezuclastinib in non-advanced SM, 2026", "10.1182/blood.2026035031"),
    cladribine: doi("Lübke 2023, cladribine in a German registry", "10.1007/s00277-023-05180-y"), reiter: doi("Reiter 2025, avapritinib against past patients", "10.1016/j.leukres.2025.107919"), haug: doi("Haug 2026, transplant in a European registry", "10.1186/s40164-026-00819-8"), lubkehct: doi("Lübke 2024, transplant in German registries", "10.1038/s41375-024-02186-x"),
    who5: doi("WHO 5th edition, myeloid neoplasms, 2022", "10.1038/s41375-022-01613-1"), icc: doi("International Consensus Classification, 2022", "10.1182/blood.2022015850"), valent: doi("Valent 2021, updated criteria (EU/US consensus)", "10.1097/hs9.0000000000000646"), harmonise: doi("Valent 2024, harmonising WHO, ICC and consensus criteria", "10.1016/j.jaip.2024.08.044"),
    aperna: doi("Aperna 2025, 910 people at the Mayo Clinic", "10.1002/ajh.27764"), lim: doi("Lim 2009, 342 adults at the Mayo Clinic", "10.1182/blood-2009-02-205237"), pardanani: doi("Pardanani 2026, annual review", "10.1002/ajh.70395"), cohen: doi("Cohen 2014, SM in Denmark", "10.1111/bjh.12916"),
    garcia: doi("Garcia-Montero 2006, KIT in 113 adults", "10.1182/blood-2006-04-015545"), nagata: doi("Nagata 1995, KIT D816V found", "10.1073/pnas.92.23.10560"), nedoszytko: doi("Nedoszytko 2021, inherited and acquired variants", "10.3390/ijms22010411"),
    lyons: doi("Lyons 2016, hereditary alpha-tryptasaemia", "10.1038/ng.3696"), polivka: doi("Polivka 2024, alpha-tryptasaemia in mastocytosis", "10.1016/j.jaci.2023.08.015"), children: doi("Polivka 2021, children followed for eight years", "10.1016/j.jaip.2020.12.019"),
    gulen: doi("Gülen 2013, anaphylaxis in 84 adults", "10.1111/cea.12225"), brockow: doi("Brockow 2008, anaphylaxis in 120 people", "10.1111/j.1398-9995.2007.01569.x"), rossini: doi("Rossini 2011, bones in indolent SM", "10.1016/j.bone.2011.07.004"), sokol: doi("Sokol 2013, gut symptoms in 83 people", "10.1016/j.jaci.2013.05.026"),
    pregnancy: doi("Ciach 2016, 23 pregnancies", "10.1371/journal.pone.0146924"), french: doi("French guidelines for non-advanced mastocytosis, 2025", "10.1186/s13023-025-03764-7"),
    ayvakit: dailymed("Ayvakit label (FDA, October 2026)", "645c887c-8cd4-4623-8da9-ac223d71a8b9"), rydapt: dailymed("Rydapt label (FDA, June 2026)", "11fa3fc9-6776-49a6-b1c1-653f627c3e58"), gleevec: dailymed("Gleevec label (FDA, July 2026)", "211ef2da-2868-4a77-8055-1cb2cd78e24b"), gastrocrom: dailymed("Gastrocrom label (FDA)", "00623958-a8fe-47d1-a0d2-0aa4e2f7966e"),
    fda21: { label: "FDA approval letter, advanced SM, 2021", url: "https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2021/212608Orig1s006ltr.pdf" }, fda23: { label: "FDA approval letter, indolent SM, 2023", url: "https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2023/212608Orig1s013ltr.pdf" }, fda26: { label: "FDA approval letter, 50 mg dose, 2026", url: "https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2026/212608Orig1s021ltr.pdf" },
    emaayvakyt: { label: "European Medicines Agency: Ayvakyt", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/ayvakyt" }, emarydapt: { label: "European Medicines Agency: Rydapt", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/rydapt" },
    nice1012: { label: "NICE TA1012: avapritinib for advanced SM", url: "https://www.nice.org.uk/guidance/ta1012" }, nice728: { label: "NICE TA728: midostaurin for advanced SM", url: "https://www.nice.org.uk/guidance/ta728" }, niceism: { label: "NICE: avapritinib for indolent SM (deferred)", url: "https://www.nice.org.uk/guidance/deferred/gid-ta11772" },
    nhs: { label: "NHS: mastocytosis", url: "https://www.nhs.uk/conditions/mastocytosis/" }, nhsana: { label: "NHS: anaphylaxis", url: "https://www.nhs.uk/conditions/anaphylaxis/" }, ukmasto: { label: "UK Mastocytosis Support Group", url: "https://ukmasto.org" },
    harbor: ctgov("HARBOR trial", "NCT04910685"), apex: ctgov("Apex trial", "NCT04996875"), moffitt: ctgov("Avapritinib with decitabine trial", "NCT06327685"),
  },
};

export const schedule: Schedule = {
  subject: "systemic-mastocytosis",
  note: "From the 2025 French guidelines for non-advanced mastocytosis in adults, and the US avapritinib label. Advanced SM is followed more closely, as the specialist team advises.",
  checks: [
    { organ: "Symptoms", test: "Review of symptoms and side effects", who: "Starting or changing symptom treatment", start: "At diagnosis", every: 3, until: "until symptoms are controlled", src: "french" },
    { organ: "Blood", test: "Tryptase, blood count, liver tests and albumin", who: "Indolent, smouldering and bone marrow forms", start: "At diagnosis", repeat: "Tryptase every 6 to 12 months at first, then every year; the other tests at least every year", src: "french" },
    { organ: "Bones", test: "Bone density scan", who: "Indolent and bone marrow forms", start: "At diagnosis", every: [24, 36], src: "french" },
    { organ: "Spine", test: "MRI of the spine", who: "Non-advanced forms", start: "At the start", repeat: "Once at the start; not done routinely at every centre", disputed: true, src: "french" },
    { organ: "Bone marrow", test: "Repeat marrow biopsy and imaging", who: "Anyone whose blood count, liver tests or albumin change, or whose tryptase rises", start: "When tests change", repeat: "When these change", src: "french" },
    { organ: "Blood", test: "Tryptase, alkaline phosphatase and KIT D816V level", who: "Smouldering SM", start: "At diagnosis", repeat: "Closely; the consensus gives no interval", src: "valent" },
    { organ: "Blood", test: "Platelet count", who: "Advanced SM on avapritinib", start: "Before the first dose", repeat: "Every 2 weeks for 8 weeks, then every 2 to 4 weeks if platelets are below 100", src: "ayvakit" },
  ],
  sources: {
    french: { label: "French guidelines for non-advanced mastocytosis in adults, 2025", url: "https://doi.org/10.1186/s13023-025-03764-7" },
    valent: { label: "Valent 2021, updated criteria (EU/US consensus)", url: "https://doi.org/10.1097/hs9.0000000000000646" },
    ayvakit: { label: "Ayvakit label (FDA, October 2026)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=645c887c-8cd4-4623-8da9-ac223d71a8b9" },
  },
};
