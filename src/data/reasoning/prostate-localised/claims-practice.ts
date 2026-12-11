import type { ClaimInput } from "@/lib/reasoning/argument";
import { BOX_TWO, HIGH, PROSTATE, WATCHFUL_WAITING, WITH_ADT, cpg } from "./situations";

// Independent transcription from NICE, with list items in source order. Box 2 gives rounded
// figures per hundred people offered each option. Do not reconstruct them from crude trial counts.
const ng = (section: string, text: string, chapter = "Recommendations") => ({
  label: `NICE NG131, ${section}`, url: `https://www.nice.org.uk/guidance/ng131/chapter/${chapter}`,
  checkedOn: "2026-12-11", text,
});
const line = (quote: ReturnType<typeof ng>) => ({ quote, direction: "supports" as const, inference: "guideline" as const });

export const riskBands = ng("Impact on other recommendations", "Under the 5‑tier CPG risk stratification model more people would be in the lowest risk group (CPG 1) than were previously categorised as 'low risk'. The previous 'intermediate-risk' group now consists of some people in CPG 1, and all people in CPG 2 and CPG 3, and recommendations that were previously for people at 'intermediate risk' would now apply to a smaller group. Most people in CPG 4 and CPG 5 align to the previous 'high-risk' group, so the number of people in this category would not substantially change. These changes are not expected to affect treatment choices in a way that would have a significant resource impact.");
export const limitedCpg3 = ng("Rationale for treatment options", "The committee agreed that active surveillance, radical radiotherapy and radical prostatectomy may be suitable for different people. Therefore, it included a preference decision box for clinicians to use to help people with prostate cancer make the right choice for themselves. The information in the box comes from the UK ProtecT trial, which included people with CPG 1 to 3 prostate cancer. However, the committee noted that people with CPG 3 prostate cancer comprised a small proportion of the people in this trial. Therefore, the information in the box might not directly apply to this group, but may still be useful when discussing the risk of side effects for different treatment options.");

export const practiceClaims: ClaimInput[] = [
  {
    id: "prostate-risk", kind: "practice", situation: PROSTATE,
    statement: "The urology team assigns CPG using Gleason score, PSA and T stage, with one qualifying high-risk feature for CPG 4 and multiple features, Gleason 9 to 10 or T4 for CPG 5.",
    evidence: [
      line(ng("1.2.15", "Urological cancer MDTs should assign a risk category (see table 1) to all people with newly diagnosed localised or locally advanced prostate cancer.")),
      line(ng("Table 1", "Table 1 Risk stratification for people with localised or locally advanced prostate cancer Cambridge Prognostic Group Criteria 1 Gleason score 6 (grade group 1) and prostate-specific antigen (PSA) less than 10 microgram/litre and Stages T1–T2 2 Gleason score 3 + 4 = 7 (grade group 2) or PSA 10 microgram/litre to 20 microgram/litre and Stages T1–T2 3 Gleason score 3 + 4 = 7 (grade group 2) and PSA 10 microgram/litre to 20 microgram/litre and Stages T1–T2 or Gleason 4 + 3 = 7 (grade group 3) and Stages T1–T2")),
      line(ng("Table 1 continued", "4 One of: Gleason score 8 (grade group 4), PSA more than 20 microgram/litre, Stage T3 5 Two or more of: Gleason score 8 (grade group 4), PSA more than 20 microgram/litre, Stage T3 or Gleason score 9 to 10 (grade group 5) or Stage T4")),
    ],
  },
  {
    id: "prostate-cpg1", kind: "practice", situation: cpg("1"),
    statement: "For CPG 1 offer active surveillance and consider radical surgery or radiotherapy if surveillance is unsuitable or unacceptable.",
    evidence: [
      line(ng("1.3.8", "For people with CPG 1 localised prostate cancer: offer active surveillance consider radical prostatectomy or radical radiotherapy if active surveillance is not suitable or acceptable to the person.")),
      line(ng("Active surveillance", "This is part of a 'curative' strategy and is aimed at people with localised prostate cancer for whom radical treatments are suitable, keeping them within a 'window of curability' whereby only those whose tumours are showing signs of progressing, or those with a preference for intervention are considered for radical treatment. Active surveillance may thus avoid or delay the need for radiotherapy or surgery.", "terms-used-in-this-guideline")),
    ],
  },
  {
    id: "prostate-cpg2", kind: "practice", situation: cpg("2"),
    statement: "For CPG 2 offer surveillance, surgery or radiotherapy as a choice if radical treatment is suitable.",
    evidence: [
      line(ng("1.3.9", "For people with CPG 2 localised prostate cancer, offer a choice between active surveillance, radical prostatectomy or radical radiotherapy if radical treatment is suitable.")),
    ],
  },
  {
    id: "prostate-cpg3", kind: "practice", situation: cpg("3"),
    statement: "For CPG 3 offer surgery or radiotherapy and consider surveillance if the person declines immediate radical treatment.",
    evidence: [
      line(ng("1.3.10", "For people with CPG 3 localised prostate cancer: offer radical prostatectomy or radical radiotherapy and consider active surveillance (in line with recommendation 1.3.14) for people who choose not to have immediate radical treatment.")),
    ],
  },
  {
    id: "prostate-high", kind: "practice", situation: HIGH,
    statement: "For CPG 4 and 5 offer surgery or radical radiotherapy when long-term control is likely and do not offer active surveillance or brachytherapy alone.",
    evidence: [
      line(ng("1.3.11", "Do not offer active surveillance to people with CPG 4 and 5 localised and locally advanced prostate cancer.")),
      line(ng("1.3.12", "Offer radical prostatectomy or radical radiotherapy to people with CPG 4 and 5 localised and locally advanced prostate cancer when it is likely the person's cancer can be controlled in the long term.")),
      line(ng("1.3.25", "Do not offer brachytherapy alone to people with CPG 4 and 5 localised or locally advanced prostate cancer.")),
    ],
  },
  {
    id: "prostate-waiting", kind: "practice", situation: WATCHFUL_WAITING,
    statement: "Watchful waiting forgoes curative treatment and requires at least annual PSA testing, with specialist review for significant progression.",
    evidence: [
      line(ng("Watchful waiting", "This is part of a strategy for 'controlling' rather than 'curing' prostate cancer and is aimed at people with localised prostate cancer who do not ever wish to have curative treatment, or it is not suitable for them. Instead, it involves the deferred use of hormone therapy. Watchful waiting avoids the use of surgery or radiation, but implies that curative treatment will not be attempted.", "terms-used-in-this-guideline")),
      line(ng("1.3.29", "People with localised prostate cancer who have chosen watchful waiting and who have evidence of significant disease progression (that is, rapidly rising PSA level or bone pain) should have their situation reviewed by a member of the urological cancer MDT.")),
      line(ng("1.3.50", "Follow up people with prostate cancer who have chosen a watchful waiting regimen with no curative intent in primary care only if protocols for this have been agreed between the local urological cancer MDT and the relevant primary care organisation(s). Measure their PSA at least once a year.")),
    ],
  },
  {
    id: "prostate-box", kind: "practice", situation: BOX_TWO,
    statement: "NICE uses box 2 to discuss benefits and harms for CPG 1, 2 and 3.",
    evidence: [
      line(ng("1.3.7", "When discussing treatment options with people with CPG 1, 2 and 3 localised prostate cancer, use box 2 to discuss the benefits and harms with them and refer to the NICE guideline on shared decision making.")),
      line(ng("Box 2", "Box 2 Factors to consider when discussing active surveillance, radical prostatectomy or radical radiotherapy as treatment options for people with CPG 1, 2 and 3 localised prostate cancer, using evidence from a large UK trial What are the treatment options for people with localised prostate cancer? There are 3 options for treatment: active surveillance (the trial used the intention-to-treat method of analysis and some of the patients in the active surveillance arm may therefore have undergone prostatectomy or radiotherapy during the follow-up period) radical prostatectomy radical radiotherapy.")),
    ],
  },
  {
    id: "prostate-box-survival", kind: "rate", situation: BOX_TWO,
    statement: "At 10 years, 98, 99 and 99 per 100 offered surveillance, surgery and radiotherapy respectively had avoided death from prostate cancer.",
    premises: ["prostate-box", "prostate-protect-deaths"],
    evidence: [
      line(ng("Box 2", "What effect does each treatment option have on survival at 10 years? The evidence does not show a difference in the number of deaths from prostate cancer among people offered active surveillance, prostatectomy or radical radiotherapy. People who had not died of prostate cancer were: 98 out of 100 patients offered active surveillance 99 out of 100 patients offered radical prostatectomy 99 out of 100 patients offered radical radiotherapy.")),
    ],
  },
  {
    id: "prostate-box-progression", kind: "rate", situation: BOX_TWO,
    statement: "NICE reports progression at 10 years in 21, 8 and 8 per 100 offered surveillance, surgery and radiotherapy respectively.",
    premises: ["prostate-box", "prostate-protect-progression"],
    evidence: [
      line(ng("Box 2", "What effect does each treatment option have on disease progression at 10 years? There is good evidence that both prostatectomy and radiotherapy reduce disease progression compared with active surveillance. Signs of disease progression were reported in: 21 out of 100 patients offered active surveillance 8 out of 100 patients offered radical prostatectomy 8 out of 100 patients offered radical radiotherapy.")),
    ],
  },
  {
    id: "prostate-box-urinary", kind: "rate", situation: BOX_TWO,
    statement: "Moderate to severe incontinence problems affected 4, 19 and 6 per 100 at 6 months and 8, 13 and 5 at 6 years in surveillance, surgery and radiotherapy order.",
    premises: ["prostate-box"],
    evidence: [
      line(ng("Box 2", "At 6 months, moderate to severe urinary incontinence problems were reported in: 4 out of 100 patients offered active surveillance 19 out of 100 patients offered radical prostatectomy 6 out of 100 patients offered radical radiotherapy. At 6 years, moderate to severe urinary incontinence problems were reported in: 8 out of 100 patients offered active surveillance 13 out of 100 patients offered radical prostatectomy 5 out of 100 patients offered radical radiotherapy.")),
    ],
  },
  {
    id: "prostate-box-sexual", kind: "rate", situation: BOX_TWO,
    statement: "Moderate or severe erection problems affected 29, 66 and 48 per 100 at 6 months and 40, 50 and 36 at 6 years in surveillance, surgery and radiotherapy order.",
    premises: ["prostate-box"],
    evidence: [
      line(ng("Box 2", "At 6 months, moderate or severe problems with erectile dysfunction were reported in: 29 out of 100 patients offered active surveillance 66 out of 100 patients offered radical prostatectomy 48 out of 100 patients offered radical radiotherapy. At 6 years, moderate or severe problems with erectile dysfunction were reported in: 40 out of 100 patients offered active surveillance 50 out of 100 patients offered radical prostatectomy 36 out of 100 patients offered radical radiotherapy.")),
    ],
  },
  {
    id: "prostate-box-bowel", kind: "rate", situation: BOX_TWO,
    statement: "At 6 months, bowel habits had a moderate to severe impact on quality of life for 3, 3 and 10 per 100 offered surveillance, surgery and radiotherapy respectively.",
    premises: ["prostate-box"],
    evidence: [
      line(ng("Box 2", "At 6 months, moderate to severe impact of bowel habits on quality of life was reported in: 3 out of 100 patients offered active surveillance 3 out of 100 patients offered radical prostatectomy 10 out of 100 patients offered radical radiotherapy. At 6 years, moderate to severe impact of bowel habits on quality of life was reported in: 4 out of 100 patients offered active surveillance 3 out of 100 patients offered radical prostatectomy 2 out of 100 patients offered radical radiotherapy.")),
    ],
  },
  {
    id: "prostate-schedule", kind: "practice", situation: PROSTATE,
    statement: "For localised disease NICE offers image-guided intensity modulated radiotherapy at 60 Gy in 20 fractions, or 74 Gy in 37 fractions if the shorter course is unsuitable.",
    premises: ["prostate-chhip"],
    evidence: [
      line(ng("1.3.19", "For people having radical external beam radiotherapy for localised prostate cancer: offer hypofractionated radiotherapy (60 Gy in 20 fractions) using image-guided intensity modulated radiation therapy (IMRT), unless contraindicated or offer conventional radiotherapy (74 Gy in 37 fractions) to people who cannot have hypofractionated radiotherapy.")),
    ],
  },
  {
    id: "prostate-boost", kind: "practice", situation: WITH_ADT,
    statement: "Consider adding brachytherapy to external beam radiotherapy in CPG 2 to 5.",
    evidence: [
      line(ng("1.3.24", "Consider brachytherapy in combination with external beam radiotherapy for people with CPG 2, 3, 4 and 5 localised or locally advanced prostate cancer.")),
    ],
  },
  {
    id: "prostate-adt", kind: "practice", situation: WITH_ADT,
    statement: "For CPG 2 to 5 offer radical radiotherapy with androgen deprivation, including 6 months before, during or after external beam treatment.",
    evidence: [
      line(ng("1.3.21", "Offer people with CPG 2, 3, 4 and 5 localised or locally advanced prostate cancer a combination of radical radiotherapy and androgen deprivation therapy, rather than radical radiotherapy or androgen deprivation therapy alone.")),
      line(ng("1.3.22", "Offer people with CPG 2, 3, 4 and 5 localised or locally advanced prostate cancer 6 months of androgen deprivation therapy before, during or after radical external beam radiotherapy.")),
    ],
  },
  {
    id: "prostate-extension", kind: "practice", situation: HIGH,
    statement: "For CPG 4 and 5 discuss the benefits and risks of extending androgen deprivation to as long as 3 years.",
    evidence: [
      line(ng("1.3.23", "Consider continuing androgen deprivation therapy for up to 3 years for people with CPG 4 and 5 localised or locally advanced prostate cancer, and discuss the benefits and risks of this option with them.")),
    ],
  },
  {
    id: "prostate-surveillance", kind: "practice", situation: BOX_TWO,
    statement: "Consider PSA every 3 to 4 months in year 1 and every 6 months thereafter, annual rectal examination and MRI at 12 to 18 months, with reassessment for concerning changes.",
    evidence: [
      line(ng("1.3.13", "Offer multiparametric MRI to people having active surveillance who have not had an MRI previously. If the MRI results do not agree with the biopsy findings, offer a new MRI-influenced biopsy.")),
      line(ng("1.3.14", "Consider using the protocol in table 2 for people who have chosen active surveillance.")),
      line(ng("Table 2", "Tests (if there is concern about clinical or prostate-specific antigen changes at any time during active surveillance, reassess with multiparametric MRI and/or re‑biopsy)")),
      line(ng("Table 2, first year", "Year 1 of active surveillance Every 3 to 4 months: measure prostate-specific antigen (PSA; could be carried out in primary care if there are agreed shared-care protocols and recall systems) Throughout active surveillance: monitor PSA kinetics (could include PSA density and velocity) At 12 months: digital rectal examination (DRE; should be done by a healthcare professional with expertise and confidence in performing DRE. In a large UK trial that informed this protocol, DREs were carried out by a urologist or a nurse specialist) At 12 to 18 months: multiparametric MRI")),
      line(ng("Table 2, later years", "Year 2 and every year thereafter until active surveillance ends Every 6 months: measure PSA (could be carried out in primary care if there are agreed shared-care protocols and recall systems) Throughout active surveillance: monitor PSA kinetics (could include PSA density and velocity) Every 12 months: DRE (should be done by a healthcare professional with expertise and confidence in performing DRE. In a large UK trial that informed this protocol, DREs were carried out by a urologist or a nurse specialist)")),
    ],
  },
  {
    id: "prostate-switch", kind: "practice", situation: BOX_TWO,
    statement: "Offer radical treatment on evidence of progression and discuss changing strategy at any point based on preference, life expectancy and other illnesses.",
    evidence: [
      line(ng("1.3.15", "If a person wishes to move from active surveillance to radical treatment at any stage in their care, make a shared decision to do so based on the person's preferences, comorbidities and life expectancy.")),
      line(ng("1.3.16", "Offer radical treatment to people with localised prostate cancer who had chosen an active surveillance regimen and who now have evidence of disease progression.")),
    ],
  },
  {
    id: "prostate-docetaxel", kind: "practice", situation: HIGH,
    statement: "Discuss docetaxel for newly diagnosed nonmetastatic disease starting long-term hormone therapy without significant comorbidities if stage is T3 or T4, Gleason score 8 to 10 or PSA above 40 micrograms per litre.",
    evidence: [
      line(ng("1.3.26", "Discuss the option of docetaxel chemotherapy with people who have newly diagnosed non‑metastatic prostate cancer who: are starting long-term androgen deprivation therapy and have no significant comorbidities and have high-risk disease, as shown by: T3/T4 staging or Gleason score 8 to 10 or PSA greater than 40 microgram/litre. Explain the benefits and harms (see box 3) and make a shared decision about whether the person should have this treatment.")),
      line(ng("1.3.27", "For people having docetaxel chemotherapy: start treatment within 12 weeks of starting androgen deprivation therapy use six 3‑weekly cycles at a dose of 75 mg/m2 (with or without daily prednisolone).")),
      line(ng("Box 3", "Docetaxel chemotherapy is given at 6 appointments, each 3 weeks apart. It is given as an intravenous infusion that takes about 1 hour.")),
    ],
  },
  {
    id: "prostate-docetaxel-box", kind: "rate", situation: HIGH,
    statement: "NICE describes roughly a year of delayed progression and uncertain survival benefit at 5 years (80 versus 84 per 100 alive without versus with docetaxel).",
    premises: ["prostate-docetaxel-os"],
    evidence: [
      line(ng("Box 3", "There is clear, high-quality evidence that docetaxel chemotherapy delays disease progression in people with high-risk, non-metastatic disease. In a large UK randomised trial (James et al. 2016), the average person who did not receive docetaxel experienced disease progression about 5 years after the start of the trial, whereas the average person receiving docetaxel experienced disease progression after about 6 years.")),
      line(ng("Box 3", "We do not yet know whether docetaxel improves survival in people with high-risk, non-metastatic disease and we will only be confident about whether it does when trials have been running for longer. In a large UK randomised trial, 80 out of 100 people with high-risk disease who did not receive docetaxel were still alive after 5 years compared with 84 out of 100 people who did. However, this difference could be because of chance.")),
    ],
  },
  {
    id: "prostate-docetaxel-harms", kind: "safety", intervention: ["docetaxel"], situation: HIGH,
    statement: "NICE reports febrile neutropenia in 15 per 100 and potentially treatment-related fatal infection in 1 per 100 taking docetaxel.",
    evidence: [
      line(ng("Box 3", "A large UK randomised trial found that: 15 out of 100 people who took docetaxel developed febrile neutropenia (that is, they got a fever because the chemotherapy had reduced their white blood cells' ability to fight infection). 1 out of 100 people who took docetaxel died because of infections that, in the opinion of the investigators, they might not have developed if they had not received docetaxel.")),
    ],
  },
  {
    id: "prostate-counselling", kind: "practice", situation: PROSTATE,
    statement: "Discuss sexual, urinary and other quality of life effects, offer sperm storage and provide access to both specialist surgical and clinical oncology opinions.",
    evidence: [
      line(ng("1.1.12", "Tell people with prostate cancer and their partners or carers about the effects of prostate cancer and the treatment options on their: sexual function physical appearance continence other aspects of masculinity. Support people and their partners or carers in making treatment decisions, taking into account the effects on quality of life as well as survival.")),
      line(ng("1.3.1", "Before radical treatment, explain to people and, if they wish, their partner, that radical treatment for prostate cancer will result in an alteration of sexual experience, and may result in loss of sexual function.")),
      line(ng("1.3.2", "Explain to people and, if they wish, their partner, about the potential loss of ejaculation and fertility associated with radical treatment for prostate cancer. Offer sperm storage.")),
      line(ng("1.3.3", "Warn people undergoing radical treatment for prostate cancer of the likely effects of the treatment on their urinary function.")),
      line(ng("1.3.5", "People with prostate cancer who are candidates for radical treatment should have the opportunity to discuss the range of treatment modalities and their serious side effects in relation to their treatment options with a specialist surgical oncologist and a specialist clinical oncologist.")),
      line(ng("1.3.6", "Explain to people that there is a small increase in the risk of colorectal cancer after radical external beam radiotherapy for prostate cancer.")),
    ],
  },
  {
    id: "prostate-focal", kind: "practice", situation: PROSTATE,
    statement: "NG131 restricts high-intensity focused ultrasound and cryotherapy to controlled trials against established interventions.",
    evidence: [
      line(ng("1.3.28", "Do not offer high-intensity focused ultrasound and cryotherapy to people with localised prostate cancer, other than in the context of controlled clinical trials comparing their use with established interventions.")),
    ],
  },
  {
    id: "prostate-continence", kind: "practice", situation: PROSTATE,
    statement: "Offer urological assessment before treatment for troublesome symptoms and access to specialist continence care afterwards, with surgical referral for persistent severe stress incontinence.",
    evidence: [
      line(ng("1.3.4", "Offer a urological assessment to people who have troublesome urinary symptoms before treatment.")),
      line(ng("1.3.39", "Ensure that people with prostate cancer who have troublesome urinary symptoms after treatment have access to specialist continence services for assessment, diagnosis and conservative treatment. This could include coping strategies, pelvic floor muscle re-education, bladder retraining and pharmacotherapy.")),
      line(ng("1.3.40", "Refer people with prostate cancer who have intractable stress incontinence to a specialist surgeon for consideration of an artificial urinary sphincter.")),
      line(ng("1.3.41", "Do not offer injection of bulking agents into the distal urinary sphincter to treat stress incontinence in people with prostate cancer.")),
    ],
  },
  {
    id: "prostate-sexual", kind: "practice", situation: PROSTATE,
    statement: "Offer specialist erectile dysfunction services after radical treatment, PDE5 inhibitors for lost erectile function and alternatives if unsuitable or ineffective.",
    evidence: [
      line(ng("1.1.13", "Offer people with prostate cancer, and their partners or carers, the opportunity to talk to a healthcare professional experienced in dealing with psychosexual issues at any stage of the condition and its treatment.")),
      line(ng("1.3.36", "Offer people who have had radical treatment for prostate cancer access to specialist erectile dysfunction services.")),
      line(ng("1.3.37", "Offer people with prostate cancer who experience loss of erectile function phosphodiesterase type 5 (PDE5) inhibitors to improve their chance of spontaneous erections.")),
      line(ng("1.3.38", "If PDE5 inhibitors do not restore erectile function or are contraindicated, offer people vacuum devices, intraurethral inserts or penile injections, or penile prostheses as an alternative.")),
    ],
  },
  {
    id: "prostate-follow-up", kind: "practice", situation: PROSTATE,
    statement: "After radical treatment check PSA no earlier than 6 weeks, at least every 6 months for 2 years and at least annually thereafter.",
    evidence: [
      line(ng("1.3.47", "Check PSA levels for all people with prostate cancer who are having radical treatment no earlier than 6 weeks after treatment, at least every 6 months for the first 2 years, and then at least once a year after that.")),
    ],
  },
  {
    id: "prostate-relapse", kind: "practice", situation: PROSTATE,
    statement: "On biochemical relapse estimate doubling time from at least 3 measurements over at least 6 months and offer prostate bed radiation after prostatectomy if there are no known metastases.",
    evidence: [
      line(ng("1.3.55", "Take into account that biochemical relapse (a rising PSA) alone should not mean an immediate change in treatment is needed.")),
      line(ng("1.3.56", "Estimate PSA doubling time if biochemical relapse occurs. Base this on a minimum of 3 measurements over at least a 6‑month period.")),
      line(ng("1.3.57", "Offer people with biochemical relapse after radical prostatectomy, with no known metastases, radical radiotherapy to the prostatic bed.")),
    ],
  },
  {
    id: "prostate-aid", kind: "practice", situation: PROSTATE,
    statement: "Offer an up-to-date decision aid and explain the limits of any nomogram predictions.",
    evidence: [
      line(ng("1.1.6", "Use an up-to-date decision aid in all urological cancer multidisciplinary teams (MDTs). Healthcare professionals trained in its use should offer it to people with localised prostate cancer when making treatment decisions.")),
      line(ng("1.1.7", "Use nomograms together with people with prostate cancer to help: with decision making predict biopsy results predict pathological stage predict risk of treatment failure.")),
      line(ng("1.1.8", "Explain the reliability, validity and limitations of any predictions made using nomograms.")),
    ],
  },
];
