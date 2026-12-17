import type { Schedule } from "@/lib/surveillance";
import { schedule as nf1 } from "./rare/hand/neurofibromatosis-type-1";
import { schedule as vhl } from "./rare/hand/von-hippel-lindau-disease";
import { schedule as sm } from "./rare/hand/systemic-mastocytosis";

/**
 * Check-up schedules by record (see src/lib/surveillance.ts). The first two are rare diseases; a cancer's follow-up goes
 * in the same list, keyed by the cancer's id.
 */
export const SCHEDULES: Schedule[] = [
  { subject: "tuberous-sclerosis-complex", note: "From the 2021 international recommendations, for people without symptoms. A specialist may advise more or fewer.",
  checks: [
    { organ: "Brain", test: "MRI scan", who: "Everyone", start: "At diagnosis", every: [12, 36], until: "until 25", src: "criteria" },
    { organ: "Brain", test: "EEG (brain trace)", who: "Babies without seizures", start: "At diagnosis", repeat: "Every 6 weeks to 12 months of age, then every 3 months to 24 months", src: "criteria" },
    { organ: "Mind and learning", test: "TAND check", who: "Everyone", start: "At diagnosis", every: 12, until: "for life, with fuller reviews at key ages", src: "criteria" },
    { organ: "Kidneys", test: "MRI of the abdomen", who: "Everyone", start: "At diagnosis", every: [12, 36], until: "for life", src: "criteria" },
    { organ: "Kidneys", test: "Blood pressure and kidney function", who: "Everyone", start: "At diagnosis", repeat: "At least every year", src: "criteria" },
    { organ: "Lungs", test: "CT scan", who: "Women from 18; men with symptoms", start: "From 18", repeat: "Women with a clear scan: every 5 years through menopause", src: "criteria" },
    { organ: "Heart", test: "Echocardiogram", who: "Children", start: "At diagnosis, especially under 3", every: [12, 36], until: "until the growths have shrunk", src: "criteria" },
    { organ: "Heart", test: "ECG (heart trace)", who: "Everyone", start: "At diagnosis", every: [36, 60], src: "criteria" },
    { organ: "Skin", test: "Skin examination", who: "Everyone", start: "At diagnosis", repeat: "Every year in children; as needed in adults", src: "criteria" },
    { organ: "Eyes", test: "Eye examination", who: "Everyone", start: "At diagnosis", every: 12, src: "criteria" },
    { organ: "Teeth", test: "Dental check", who: "Everyone", start: "At diagnosis", repeat: "At least every 6 months", src: "criteria" },
  ],
  sources: { criteria: { label: "2021 international TSC recommendations (TSC Alliance)", url: "https://www.tscalliance.org/wp-content/uploads/2022/09/2021-Updated-TSC-DiagnosticCriteria-Surveillance-and-Management-Recommendations.pdf" } } },
  { subject: "cloves-syndrome", note: "From an Italian expert consensus (2023). There is no single agreed international timetable, so follow-up is tailored.",
  checks: [
    { organ: "Whole body", test: "Specialist team review", who: "Complex cases", start: "At diagnosis", every: [6, 12], src: "consensus" },
    { organ: "Vessels", test: "MR scan of the vessels", who: "Where areas are overgrown", start: "At diagnosis", repeat: "As the team advises", src: "consensus" },
    { organ: "Vessels", test: "Doppler ultrasound", who: "Arm or leg vessels affected", start: "At diagnosis", repeat: "As the team advises", src: "consensus" },
    { organ: "Blood", test: "Clot-risk review", who: "Large vein malformations", start: "At diagnosis", repeat: "Before every operation", src: "consensus" },
    { organ: "Spine and limbs", test: "Posture, spine and leg length", who: "Children", start: "At diagnosis", repeat: "At every visit", src: "consensus" },
    { organ: "Brain and spine", test: "MRI", who: "Symptoms, a fast-growing head, or overgrowth there", start: "When these appear", repeat: "As the team advises", src: "consensus" },
    { organ: "Kidneys", test: "Ultrasound", who: "Young children", start: "Experts disagree", repeat: "From every 3 months to none: see where experts differ", disputed: true, src: "consensus" },
    { organ: "Wellbeing", test: "Psychological support", who: "Person and family", start: "At diagnosis", repeat: "As needed", src: "consensus" },
  ],
  sources: { consensus: { label: "Italian expert consensus on PIK3CA-related disorders, 2023", url: "https://doi.org/10.3390/genes14122134" } } },
  nf1,
  vhl,
  sm,
];

export const scheduleFor = (id: string): Schedule | undefined => SCHEDULES.find((s) => s.subject === id);
