// Fictional scheduling and shared-decision constraints, not clinical guidelines.
// Context papers were checked against Europe PMC. No synthetic branch represents
// a published effect, probability, real protocol or patient record.
type Fact = [topic: string, chart: string, supports: string, redirects: string];
type Family = {
  id: string;
  title: string;
  question: string;
  history: string;
  plan: string;
  fallback: string;
  pmid: string;
  facts: [Fact, Fact, Fact];
  other: Fact;
  // A constraint that blocks the proposed action under either reply.
  fixed: string;
  prepare: number;
  lockedPlan?: boolean;
  reserve?: boolean;
};
export const families: Family[] = [
  {
    id: "nipple",
    title: "Another operation before radiation",
    pmid: "30182349",
    question: "I really want to keep my nipple. Is it worth putting radiation off for another surgery?",
    history:
      "Nipple-sparing mastectomy with expander. Frozen section negative. Main specimen clear. Separate final nipple margin reported as focal DCIS at ink. Nodal radiation planning next week. I would accept removal for confirmed disease if healing looks good and it costs me no time.",
    plan: "reserve the pre-radiation excision slot",
    fallback: "keep radiation planning and seek joint review before committing to excision",
    facts: [
      [
        "actual radiation start with versus without excision, including replanning",
        "The booking sheet lists simulation only. Both teams say they can usually coordinate.",
        "Radiation oncology compared both schedules. With normal healing, treatment starts on the same date either way.",
        "Even with normal healing, repeat planning would move the first fraction back three weeks.",
      ],
      [
        "flap viability and healing risk with reoperation",
        "The skin looked dusky in a photograph. Plastics has examined it but the note is absent.",
        "Plastics finds a viable flap and anticipates uncomplicated healing.",
        "Plastics finds threatened skin over the expander and advises against another incision now.",
      ],
      [
        "whether the involved tissue is the true final margin on signed review",
        "The surgeon recalls a further shave after the positive specimen. The accession map is disputed.",
        "Joint pathology review confirms DCIS at ink on the true final nipple margin.",
        "The signed correction identifies a later clear final shave. The involved specimen was internal.",
      ],
    ],
    other: [
      "extent of possible removal",
      "No drawing specifies how much areola would remain. Either extent would be acceptable to me.",
      "Only the nipple would be removed.",
      "The proposed excision includes the areola.",
    ],
    fixed:
      "The pre-radiation operating slot has been withdrawn permanently. We still need to establish whether the margin concern is real for the joint review.",
    prepare: 2,
  },
  {
    id: "bridge",
    title: "Two prescriptions after surgery",
    pmid: "34081848",
    question: "Capecitabine is waiting at the pharmacy. Should I hold off for the genetics appointment?",
    history:
      "Triple-negative breast cancer after preoperative chemotherapy. Radiation complete. No postoperative pills taken. Oncology offered a short hold for an olaparib discussion only if it can happen before Friday’s agreed treatment review. No overlap or bridge has been approved.",
    plan: "use the short hold for an olaparib review",
    fallback: "keep Friday’s capecitabine discussion without relying on a later switch",
    facts: [
      [
        "signed germline BRCA pathogenicity and origin",
        "A tumor panel flagged BRCA1. The blood report is missing from the portal.",
        "Blood testing confirms a pathogenic germline BRCA1 variant.",
        "Blood testing found no pathogenic germline BRCA1 or BRCA2 variant.",
      ],
      [
        "presence of residual invasive cancer after chemotherapy",
        "One note says residual disease. Another says the remaining focus was entirely in situ.",
        "The amended specimen shows residual invasive carcinoma.",
        "Central review found only in situ disease and negative nodes.",
      ],
      [
        "whether an actionable oncology review is available before Friday",
        "Genetics is booked next month. A request for asynchronous review is outstanding.",
        "A prescribing oncologist will review the complete file Thursday.",
        "The first possible prescribing review is next month, even with escalation.",
      ],
    ],
    other: [
      "pharmacy location",
      "Both pharmacies deliver overnight. Pickup location is pending.",
      "The hospital will dispense.",
      "The community pharmacy will dispense.",
    ],
    fixed:
      "I declined any delay after talking to my team. I still want to know what my family should take to genetics.",
    prepare: 0,
  },
  {
    id: "skin",
    title: "A close anterior margin",
    pmid: "27528719",
    question: "One doctor says clear, another says too close. Can I move on to radiation planning?",
    history:
      "Lumpectomy for calcifications, pure DCIS. Anterior margin 1 mm on the initial report. Other margins wider. Whole-breast radiation intended. The board would proceed to planning after confirming a negative edge at a skin boundary and no residual imaging target. A second operation could change contour.",
    plan: "proceed to radiation planning",
    fallback: "return to surgical and imaging review before planning",
    facts: [
      [
        "residual suspicious calcifications on postoperative mammography",
        "The specimen film shows the clip. The post-op magnification report has not transferred.",
        "Postoperative films show no residual suspicious calcifications.",
        "Postoperative imaging shows a residual suspicious cluster by the cavity.",
      ],
      [
        "removable breast tissue at the close anterior edge",
        "The diagram labels the edge superficial but the depth is unclear.",
        "The surgeon confirms dissection to dermis with no further breast tissue there.",
        "The surgeon confirms a removable rim of breast tissue remains at that edge.",
      ],
      [
        "ink involvement on the final oriented margin",
        "Cautery at the edge prompted an addendum that is missing.",
        "Final review confirms no DCIS on ink.",
        "The signed addendum identifies DCIS touching ink.",
      ],
    ],
    other: [
      "boost plan",
      "Boost discussion remains open and is scheduled after surgical clearance.",
      "A boost will be discussed.",
      "No boost is currently planned.",
    ],
    fixed:
      "Planning is on hold for a newly detected second imaging target elsewhere in the breast. Radiology wants a complete map of remaining calcifications before review.",
    prepare: 0,
  },
  {
    id: "vaccine",
    title: "A vaccine referral after immune toxicity",
    pmid: "38246194",
    question: "Can we go after that personalized vaccine study without starting pembrolizumab again?",
    history:
      "Residual triple-negative breast cancer. Referral says full course, infusion log shows only two postoperative doses before immune arthritis. Patient declines further checkpoint treatment. The local team will continue standard adjuvant planning. The separate research referral is worthwhile only if a bespoke product can be made in time.",
    plan: "request screening at the vaccine site in parallel",
    fallback: "decline this referral for now and discuss alternatives locally",
    facts: [
      [
        "whether checkpoint retreatment is mandatory in this cohort",
        "The general brochure lists a combination. The current cohort appendix is missing.",
        "The coordinator confirms a vaccine-only cohort accepting prior immune toxicity for screening.",
        "Every open cohort requires restarting pembrolizumab.",
      ],
      [
        "usable tumor material for this manufacturing workflow",
        "A block was shipped. The laboratory acceptance report is missing.",
        "The lab accepted adequate tumor for manufacturing.",
        "The lab rejected the exhausted block and there is no alternative sample.",
      ],
      [
        "manufacturing feasibility within the assigned study window",
        "The calendar shows a screening date but no production estimate.",
        "The lab can supply product before the site deadline.",
        "The earliest production slot misses this cohort’s deadline.",
      ],
    ],
    other: [
      "travel reimbursement",
      "Family can pay for travel but hopes for reimbursement.",
      "Travel is funded.",
      "Travel is self-funded.",
    ],
    fixed:
      "The site closed enrollment today. The family wants to know if the remaining tumor block could be used for another project.",
    prepare: 1,
  },
  {
    id: "vision",
    title: "Vision and a changing scan",
    pmid: "37978284",
    question: "The scan looks a bit worse. Should we ask for the drug review now or wait for the usual visit?",
    history:
      "Child with previously treated optic pathway low-grade glioma. Family prioritizes functional vision. Eye care and symptom triage continue either way. The weekly targeted-therapy board accepts a matching molecular report plus objective progression and needs clearance from the current study.",
    plan: "request this week’s tovorafenib board review",
    fallback: "use the general neuro-oncology review while clarifying the targeted pathway",
    facts: [
      [
        "serial measured visual function compared with baseline",
        "MRI reread calls size stable. Family reports squinting. Formal eye testing was repeated.",
        "Neuro-ophthalmology confirms reproducible disease-related acuity loss despite stable size.",
        "Repeat acuity and fields are unchanged and imaging remains stable.",
      ],
      [
        "confirmation and identity of the tumor BRAF alteration",
        "An unsigned summary says BRAF positive. The underlying report is missing.",
        "The molecular board verified a KIAA1549–BRAF fusion meeting the local referral criterion.",
        "The amended assay excludes a qualifying BRAF alteration.",
      ],
      [
        "current study clearance for the targeted board",
        "The study drug stopped. The disposition page is blank.",
        "Study staff cleared the external targeted review.",
        "The study team requires its own review first and has not issued clearance.",
      ],
    ],
    other: [
      "contrast enhancement",
      "The family asks whether the lesion enhances. Size and function are assessed separately.",
      "Enhancement is minimal.",
      "There is measurable enhancement without a new size change.",
    ],
    fixed:
      "The targeted board has cancelled this week’s meeting. The general clinic needs a functional baseline to prioritize support at school.",
    prepare: 0,
  },
  {
    id: "lymphoma",
    title: "A long trip for cell therapy",
    pmid: "35717989",
    question: "Should my dad take the referral trip tomorrow? He hates losing time away from home.",
    history:
      "Large B-cell lymphoma after first-line therapy. Local salvage review remains available. The regional second-line cell program has a rapid intake route for confirmed early recurrence with safe travel and a supported stay. Dad only wants the trip if the intake can go ahead.",
    plan: "travel for rapid cell-therapy intake",
    fallback: "start with local review and a remote handoff",
    facts: [
      [
        "confirmed recurrence timing relative to completion of first line",
        "The referral times relapse from diagnosis. The outside completion date is missing.",
        "Verified recurrence was six months after completion, inside the center’s rapid pathway.",
        "Recurrence was two years after completion, outside this rapid pathway.",
      ],
      [
        "clinical clearance to travel tomorrow",
        "A recent admission interrupted travel planning. The discharge decision is absent.",
        "The treating team has cleared tomorrow’s journey.",
        "The treating team requests inpatient assessment locally before travel.",
      ],
      [
        "availability of required caregiver coverage",
        "The daughter can drive but her leave request is pending.",
        "The center accepts the confirmed caregiver rota for the stay.",
        "There is no caregiver or center substitute for the required stay.",
      ],
    ],
    other: [
      "room type",
      "Both room types are approved and affordable. Reservation details are missing.",
      "A single room is available.",
      "A family suite is available.",
    ],
    fixed:
      "Tomorrow’s only transport has been cancelled. The remote intake nurse needs the treatment dates to route the referral.",
    prepare: 0,
  },
  {
    id: "ovary",
    title: "A maintenance appointment",
    pmid: "31851799",
    question: "Does that combination maintenance plan actually fit what I had?",
    history:
      "Advanced high-grade ovarian cancer after first-line treatment. The clinic has separate visits for general options and a PAOLA-1 based combination review. The latter requires documented platinum response, prior bevacizumab with chemotherapy and a positive local HRD report.",
    plan: "book the combination maintenance review",
    fallback: "use the general maintenance and restaging clinic",
    facts: [
      [
        "actual bevacizumab administration with first-line chemotherapy",
        "The orders list bevacizumab but several infusions were held.",
        "The signed infusion log confirms bevacizumab with chemotherapy.",
        "The drug was ordered but never given.",
      ],
      [
        "validated tumor HRD result",
        "Genetics letter reports negative inherited testing. Tumor assay status unclear.",
        "The tumor HRD assay is positive.",
        "The validated tumor HRD assay is negative.",
      ],
      [
        "response or progression after platinum",
        "The discharge summary says chemotherapy completed. The response assessment is unsigned.",
        "Restaging confirms a partial response to platinum.",
        "Restaging confirms progression during platinum.",
      ],
    ],
    other: [
      "availability of a family genetics visit",
      "An unaffected relative is awaiting a counseling appointment.",
      "Counseling is next week.",
      "Counseling is next month.",
    ],
    fixed:
      "The patient has declined combination treatment. She wants the general clinic to review the latest disease status first.",
    prepare: 2,
  },
  {
    id: "lung",
    title: "The transfer summary and the biopsy",
    pmid: "27718847",
    question: "Can I rely on the high marker in my transfer letter for tomorrow’s appointment?",
    history:
      "Metastatic nonsquamous lung cancer. The center reserves its single-agent pembrolizumab first-line discussion for high tumor-cell PD-L1, no qualifying driver on completed testing and no prior metastatic systemic therapy. The alternative is a general thoracic review on the same day.",
    plan: "use the first-line single-agent discussion",
    fallback: "use the general thoracic review",
    facts: [
      [
        "verified tumor proportion score from the lung specimen",
        "A copied result says PD-L1 80 without the scoring system.",
        "Pathology confirms lung TPS 80%, above the clinic threshold.",
        "The 80 was a combined score. Lung TPS is below the clinic threshold.",
      ],
      [
        "completed actionable driver testing including fusions",
        "The DNA panel says no variants. An RNA reflex is mentioned.",
        "The complete DNA and RNA review found no qualifying driver.",
        "The RNA addendum confirms an actionable ALK fusion.",
      ],
      [
        "whether prior infusions treated metastatic disease",
        "Two outside infusions are visible as billing entries only.",
        "Both infusions were supportive care. No systemic therapy for metastatic disease.",
        "Both visits delivered systemic anticancer therapy for metastatic disease.",
      ],
    ],
    other: [
      "biopsy needle size",
      "Tissue was sufficient. The procedure note omits needle gauge.",
      "The needle was 18 gauge.",
      "The needle was 20 gauge.",
    ],
    fixed:
      "The single-agent clinic is unavailable tomorrow. The general clinic asks for the complete molecular results for its targeted-treatment conference.",
    prepare: 1,
  },
  {
    id: "prostate",
    title: "A discordant lesion",
    pmid: "34161051",
    question: "Most of the scan lit up. Is the trip for a radioligand opinion worth it?",
    history:
      "Metastatic castration-resistant prostate cancer. Taxane and androgen-pathway treatment documented. One liver focus was hard to classify. The patient wants the distant review only if the center finds the scan acceptable and the current labs workable, and he can meet the center’s home precautions.",
    plan: "travel for the PSMA radioligand consultation",
    fallback: "review other routes locally first",
    facts: [
      [
        "center adjudication of the non-avid liver focus",
        "The report headline says PSMA positive. The liver finding is in an unsigned appendix.",
        "Expert review calls the liver focus benign and accepts the scan.",
        "The focus is a discordant metastasis that excludes this center’s pathway.",
      ],
      [
        "repeat marrow counts and center clearance",
        "Platelets fell during chemotherapy. A repeat sample was drawn.",
        "Repeat counts satisfy the center’s intake criteria.",
        "Persistent cytopenias prevent this intake.",
      ],
      [
        "feasibility of the radiation safety plan at home",
        "He cares for a small child. A family accommodation request is pending.",
        "Radiation safety approved the alternate household plan.",
        "No workable home or lodging precautions are available for this visit.",
      ],
    ],
    other: [
      "isolated PSA trend",
      "Latest PSA is delayed. The board already accepted radiographic progression.",
      "PSA has risen again.",
      "PSA is unchanged.",
    ],
    fixed:
      "He declines travel this month regardless of eligibility. The local team is deciding whether the liver needs further investigation.",
    prepare: 0,
  },
  {
    id: "colon",
    title: "Another course after three months",
    pmid: "29611518",
    question: "My fingers feel strange and work is getting harder. Should I ask about stopping here?",
    history:
      "Resected stage III colon cancer. No metastatic findings. The patient and oncologist had agreed to discuss ending at the short course if lower-risk staging and completion of the intended CAPOX course held up. The patient would choose the longer plan for a small possible gain only if manual work was unaffected. Toxicity review proceeds regardless.",
    plan: "prioritize the short-course stopping discussion",
    fallback: "reopen the duration and dose decision before settling on stopping",
    facts: [
      [
        "final T and N risk group",
        "The discharge letter says stage III. An additional lymph-node packet was reviewed.",
        "Amended staging confirms T3N1 in the lower-risk group.",
        "The new packet changes staging to N2, outside the agreed group.",
      ],
      [
        "actual delivered CAPOX duration including interruptions",
        "The calendar spans three months. Oral dispensing records were reconciled today.",
        "The full intended short course was delivered.",
        "Only one cycle was actually delivered during that period.",
      ],
      [
        "whether the sensory symptoms impair manual work",
        "The toxicity sheet records tingling without a functional assessment.",
        "He can no longer safely manipulate work tools and prioritizes avoiding further exposure.",
        "Hand function is intact at work and he still favors a longer plan for a small possible gain.",
      ],
    ],
    other: [
      "port removal preference",
      "The port functions well. Removal timing is undecided.",
      "He would like removal soon.",
      "He prefers to keep it for follow-up.",
    ],
    fixed:
      "The patient has firmly declined further chemotherapy after counseling. A stopping visit will take place regardless. Occupational health needs to assess work limitations.",
    prepare: 2,
    lockedPlan: true,
  },
  {
    id: "melanoma",
    title: "Which side of surgery?",
    pmid: "38828984",
    question: "My surgery date just came through. Should we talk about treatment before it?",
    history:
      "Melanoma with a clinically enlarged draining node. The family wants to explore preoperative dual immune treatment while there is biopsy-proven gross disease amenable to surgery. They will not give up the booked operation for an exploratory visit. Autoimmune history needs specialist input.",
    plan: "add a preoperative dual-immunotherapy consultation",
    fallback: "return to the operating team for sequence and staging review",
    facts: [
      [
        "whether gross biopsy-confirmed nodal melanoma remains",
        "The outside procedure is labeled both node biopsy and node excision.",
        "A core established melanoma and gross nodal disease remains.",
        "The entire involved node was removed. No gross disease remains.",
      ],
      [
        "specialist assessment of dual immune therapy with autoimmune disease",
        "The medication list still includes prednisone. Rheumatology reviewed the patient yesterday.",
        "The specialist supports discussing dual therapy with monitoring.",
        "Active disease led the specialist to advise against this dual-treatment pathway.",
      ],
      [
        "availability of a preoperative opinion without losing the operation date",
        "The referral desk is holding two possible dates.",
        "The opinion can happen before the operation without releasing the slot.",
        "The only appointment requires cancellation of the booked operation.",
      ],
    ],
    other: [
      "BRAF test for later targeted options",
      "BRAF results are being sent for subsequent planning.",
      "The result shows V600E.",
      "No BRAF V600 alteration was found.",
    ],
    fixed:
      "The operation was completed this morning. The family now wants to prepare for a discussion of targeted options after surgery.",
    prepare: 3,
  },
  {
    id: "cll",
    title: "A fixed end date",
    pmid: "31166681",
    question: "I want treatment with an end date, but can I manage it from home?",
    history:
      "Previously untreated symptomatic CLL. Lives alone several hours from the center. The team is comparing outpatient venetoclax plus obinutuzumab with other plans. The patient accepts infusions but cannot stay overnight. A community lab and a pharmacist are coordinating the ramp-up.",
    plan: "continue planning the outpatient fixed-duration route",
    fallback: "review supervised initiation or another regimen with hematology",
    facts: [
      [
        "team determination of whether initial monitoring requires admission",
        "The previous risk sheet predates new bulk and kidney assessments.",
        "The updated assessment permits ambulatory initiation under the center’s protocol.",
        "The updated assessment requires inpatient observation.",
      ],
      [
        "rapid lab results with same-day clinical action during ramp-up",
        "Local blood draws are available. The weekend service agreement is unsigned.",
        "Timed results reach the on-call team within the required windows.",
        "Samples go to a distant lab and cannot be acted on in time.",
      ],
      [
        "whether pharmacy can resolve the flagged interaction before ramp-up",
        "An outside prescription triggered an interaction alert.",
        "Pharmacy and the prescriber agreed on a workable substitution.",
        "The interacting drug cannot be changed and pharmacy has blocked outpatient initiation.",
      ],
    ],
    other: [
      "infusion chair preference",
      "A relative can drive at either time of day.",
      "Morning infusion is available.",
      "Only afternoon infusion is available.",
    ],
    fixed:
      "The patient has just agreed to inpatient assessment and requests that route instead. Pharmacy needs to finish medication reconciliation before the admission.",
    prepare: 2,
  },
  // Reserve families are never scheduled by the development command.
  {
    id: "pancreas",
    title: "After a Whipple procedure",
    pmid: "30575490",
    reserve: true,
    question: "Can we use the results of the intensive postoperative study to make this decision?",
    history:
      "Pancreatic ductal adenocarcinoma after surgery. Family wishes to discuss the postoperative modified FOLFIRINOX study as a direct comparison only if the sequence matches, no distant disease is present and the patient has recovered to independent function. The team will individualize dosing separately.",
    plan: "use the intensive postoperative comparison as the starting point",
    fallback: "treat the comparison as indirect and request individualized review",
    facts: [
      [
        "whether chemotherapy preceded surgery",
        "The history lists prior infusions. An outside oncology note is missing.",
        "All preoperative infusions were supportive. Surgery was the first cancer treatment.",
        "Four cycles of chemotherapy preceded surgery.",
      ],
      [
        "interpretation of new liver lesions",
        "Restaging noted small indeterminate liver foci. MRI has been read elsewhere.",
        "MRI review finds benign cysts and no metastatic disease.",
        "The liver lesions are confirmed metastases.",
      ],
      [
        "functional recovery and current performance status",
        "The discharge record still lists daily nursing support.",
        "At follow-up the patient is independent with performance status 1.",
        "The patient remains dependent for daily activities with performance status 3.",
      ],
    ],
    other: [
      "pathology node count",
      "Node-positive disease is established. The count is missing from the copy.",
      "One node was involved.",
      "Three nodes were involved.",
    ],
    fixed:
      "The patient has declined intensive therapy. The family wants the local visit to address rehabilitation needs.",
    prepare: 2,
  },
  {
    id: "aml",
    title: "Which induction discussion?",
    pmid: "32786187",
    reserve: true,
    question: "They mentioned the less intensive combination. Should we focus on that at the meeting tonight?",
    history:
      "Older adult admitted with suspected new AML. Supportive care and urgent hematology evaluation are already underway. The family asks whether the previously untreated, intensive-ineligible population in the azacitidine and venetoclax study is the right starting point. There is a remote history of low blood counts.",
    plan: "focus on the untreated intensive-ineligible AML comparison",
    fallback: "request a different disease or treatment framework at tonight’s review",
    facts: [
      [
        "final marrow diagnosis including exclusion of an alternative leukemia subtype",
        "An automated problem list says AML. The specialist sign-out is missing.",
        "Final hematopathology confirms non-APL AML.",
        "Final review replaces AML with acute lymphoblastic leukemia.",
      ],
      [
        "formal intensive induction fitness assessment",
        "Age is listed prominently. The fitness consult is not attached.",
        "Hematology documents that comorbidity precludes intensive induction.",
        "Hematology considers the patient eligible for intensive induction.",
      ],
      [
        "prior AML-directed treatment history",
        "The transfer packet mentions cycles at another center without a diagnosis.",
        "The visits were transfusions only. AML is untreated.",
        "Those visits were prior AML induction. This is relapsed disease.",
      ],
    ],
    other: [
      "family meeting format",
      "The daughter can attend in person or by video.",
      "She is coming in person.",
      "She will join by video.",
    ],
    fixed:
      "The patient has requested a goals-of-care meeting before any specific regimen discussion. The family wants a definitive disease name for that meeting.",
    prepare: 0,
  },
  {
    id: "uterus",
    title: "Which subgroup can we discuss?",
    pmid: "36972026",
    reserve: true,
    question: "The report says the immune treatment worked especially well for one group. Is that us?",
    history:
      "Endometrial cancer after hysterectomy. The family wants to use the dMMR subgroup from the frontline advanced or recurrent combination study only if the tumor test, disease setting and planned regimen line up. The portal contains both historical and current documents.",
    plan: "use the dMMR combination subgroup for counseling",
    fallback: "request a better-matched estimate without transferring that subgroup result",
    facts: [
      [
        "confirmed tumor mismatch repair status",
        "A hereditary panel was negative. A note mentions patchy protein staining.",
        "Repeat tumor testing confirms deficient mismatch repair.",
        "Repeat testing confirms proficient mismatch repair.",
      ],
      [
        "active advanced or recurrent disease versus a surveillance finding",
        "A pelvic lesion prompted referral. The outside biopsy has returned.",
        "The lesion is confirmed recurrent endometrial cancer.",
        "The lesion is scar only. This remains surveillance after early disease.",
      ],
      [
        "actual regimen, specifically combination versus checkpoint monotherapy",
        "The portal shows only a dostarlimab authorization. Other orders are archived.",
        "The plan under discussion combines dostarlimab with carboplatin and paclitaxel then maintenance.",
        "The only proposal is checkpoint monotherapy.",
      ],
    ],
    other: [
      "preferred counseling language",
      "Both interpreters are available. The family uses two languages.",
      "The family prefers Spanish.",
      "The family prefers English.",
    ],
    fixed:
      "The family has decided against subgroup estimates pending an independent pathology review. That review needs the tumor protein testing result.",
    prepare: 0,
  },
  {
    id: "gastric",
    title: "Two biomarker reports",
    pmid: "34102137",
    reserve: true,
    question: "Can we use the numbers from the chemo and nivolumab study for my mother?",
    history:
      "Gastric adenocarcinoma with metastatic spread. Family requests the first-line HER2-negative CPS-at-least-five comparison specifically. They want to avoid quoting a subgroup if even one defining feature is wrong. Outside test reports have been copied into a single flow sheet.",
    plan: "discuss that specific trial population as a relevant benchmark",
    fallback: "look for a different benchmark before quoting an estimate",
    facts: [
      [
        "signed HER2 classification after reflex testing",
        "The first specimen was equivocal on staining. A reflex report was requested.",
        "Reflex testing confirms HER2-negative disease.",
        "Amplification is confirmed and the final classification is HER2 positive.",
      ],
      [
        "verified PD-L1 combined positive score for this tumor",
        "A number is visible beside PD-L1 but the column heading was cropped.",
        "The original report gives CPS 12.",
        "The original report gives CPS 2.",
      ],
      [
        "previous systemic therapy for metastatic disease",
        "An overseas infusion course appears in the billing history.",
        "It was iron replacement. No metastatic systemic therapy was given.",
        "It was first-line chemotherapy for metastatic disease.",
      ],
    ],
    other: [
      "availability of slides for teaching review",
      "Validated signed reports are accepted by the team. Slide shipment is optional.",
      "Slides can be transferred.",
      "Slides must remain onsite.",
    ],
    fixed:
      "The patient has declined numerical comparisons today and requested only a discussion of HER2-directed research options.",
    prepare: 0,
  },
];

export const checks = [
  ["choice", "One decision-relevant question"],
  ["forecast", "Provisional plan and both predictions before disclosure"],
  ["first", "Apply the first reply"],
  ["second", "Apply the second reply"],
  ["limit", "Evidence and patient-specific uncertainty"],
] as const;

export function variants(f: Family) {
  const facts = [...f.facts, f.other];
  return [0, 1, 2, 3].map((i) => {
    const stable = i === 3;
    const target = stable ? f.prepare : i;
    const id = "ask-" + f.id + "-" + (i + 1);
    const notes: [string, string][] = [["Referral", f.history]];
    // A secondary uncertainty remains open. Vary its location so the
    // last note cannot be used as a shortcut to the answer.
    const order = [0, 1, 2, 3];
    order.push(...order.splice(0, (f.id.length + i) % 4));
    for (const j of order) {
      notes.push(["Chart entry", facts[j][j === target || j === 3 ? 1 : 2]]);
    }
    if (stable) notes.push(["Latest update", f.fixed]);
    const options = [f.plan, f.fallback];
    notes.push(["Options discussed", options.join(" OR ")]);
    return {
      id,
      title: f.title + " · " + (i + 1),
      question: f.question,
      notes,
      family: f.id,
      reserve: !!f.reserve,
      pmid: f.pmid,
      target,
      stable,
      facts,
      options,
      fixedChoice: f.lockedPlan ? f.plan : f.fallback,
    };
  });
}
export const bank = families.flatMap(variants);
export type Scenario = (typeof bank)[number];
