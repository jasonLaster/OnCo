import type { ClaimInput } from "@/lib/reasoning/argument";
import { a18, deficient, first, firstYear, later, proficient, ruby } from "./situations";

// Labels quoted as the regulators print them, read on 2026-12-11. The US and EU texts differ for several of these
// regimens, so each is its own claim and a card can say which one it rests on.
export const regulatoryClaims: ClaimInput[] = [
  {
    id: "gyn-us-label-first-line", kind: "practice", situation: first,
    statement: "The US labels for dostarlimab and for pembrolizumab each allow it with carboplatin and paclitaxel for primary advanced or recurrent endometrial cancer, with no mismatch repair requirement.",
    intervention: ["dostarlimab", "pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Jemperli label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=095eab9f-545a-4f12-bfb7-19477fb901a5", checkedOn: "2026-12-11", text: "JEMPERLI, in combination with carboplatin and paclitaxel, followed by JEMPERLI as a single agent, is indicated for the treatment of adult patients with primary advanced or recurrent endometrial cancer (EC)." } },
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Keytruda label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287", checkedOn: "2026-12-11", text: "KEYTRUDA, in combination with carboplatin and paclitaxel, followed by KEYTRUDA as a single agent, is indicated for the treatment of adult patients with primary advanced or recurrent endometrial carcinoma." } },
    ],
  },
  {
    id: "gyn-eu-label-first-line", kind: "practice", situation: first,
    statement: "The EU authorisations of dostarlimab and pembrolizumab each allow it with carboplatin and paclitaxel as first-line treatment of primary advanced or recurrent endometrial cancer for people who can have systemic therapy.",
    intervention: ["dostarlimab", "pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Jemperli EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/jemperli", checkedOn: "2026-12-11", text: "Jemperli is indicated in combination with carboplatin and paclitaxel for the first-line treatment of adult patients with primary advanced or recurrent endometrial cancer (EC) and who are candidates for systemic therapy." } },
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Keytruda EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/keytruda", checkedOn: "2026-12-11", text: "Keytruda, in combination with carboplatin and paclitaxel, is indicated for the first-line treatment of primary advanced or recurrent endometrial carcinoma in adults who are candidates for systemic therapy." } },
    ],
  },
  {
    id: "gyn-us-label-duo", kind: "practice", situation: firstYear,
    statement: "The US label allows durvalumab with carboplatin and paclitaxel, then durvalumab alone, only for primary advanced or recurrent endometrial cancer that is mismatch repair deficient.",
    intervention: ["durvalumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Imfinzi label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8baba4ea-2855-42fa-9bd9-5a7548d4cec3", checkedOn: "2026-12-11", text: "IMFINZI, in combination with carboplatin and paclitaxel followed by IMFINZI as a single agent, is indicated for the treatment of adult patients with primary advanced or recurrent endometrial cancer that is mismatch repair deficient (dMMR) as determined by an FDA-authorized test" } },
    ],
  },
  {
    id: "gyn-eu-label-duo", kind: "practice", situation: firstYear,
    statement: "The EU authorisation allows durvalumab maintenance alone for mismatch repair deficient endometrial cancer and durvalumab with olaparib for mismatch repair proficient endometrial cancer.",
    intervention: ["durvalumab", "olaparib"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Imfinzi EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/imfinzi", checkedOn: "2026-12-11", text: "Imfinzi in combination with carboplatin and paclitaxel is indicated for the first-line treatment of adults with primary advanced or recurrent endometrial cancer who are candidates for systemic therapy, followed by maintenance treatment with: - Imfinzi as monotherapy in endometrial cancer that is mismatch repair deficient (dMMR) - Imfinzi in combination with olaparib in endometrial cancer that is mismatch repair proficient (pMMR)." } },
    ],
  },
  {
    id: "gyn-us-label-k775", kind: "practice", situation: later,
    statement: "The US label allows lenvatinib with pembrolizumab after platinum only for endometrial cancer that is mismatch repair proficient or not microsatellite instability-high.",
    intervention: ["lenvatinib", "pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Keytruda label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287", checkedOn: "2026-12-11", text: "KEYTRUDA, in combination with lenvatinib, is indicated for the treatment of adult patients with advanced endometrial carcinoma that is mismatch repair proficient (pMMR) or not MSI-H as determined by an FDA-authorized test, who have disease progression following prior systemic therapy in any setting and are not candidates for curative surgery or radiation" } },
    ],
  },
  {
    id: "gyn-eu-label-k775", kind: "practice", situation: later,
    statement: "The EU authorisation allows lenvatinib with pembrolizumab after platinum without naming a mismatch repair status.",
    intervention: ["lenvatinib", "pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Keytruda EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/keytruda", checkedOn: "2026-12-11", text: "Keytruda, in combination with lenvatinib, is indicated for the treatment of advanced or recurrent endometrial carcinoma in adults who have disease progression on or following prior treatment with a platinum containing therapy in any setting and who are not candidates for curative surgery or radiation." } },
    ],
  },
  {
    id: "gyn-label-a18-stage", kind: "practice", situation: a18,
    statement: "The US and EU authorisations of pembrolizumab with chemoradiotherapy cover FIGO 2014 stage III to IVA locally advanced cervical cancer, a narrower group than the trial enrolled.",
    intervention: ["pembrolizumab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Keytruda label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287", checkedOn: "2026-12-11", text: "KEYTRUDA, in combination with chemoradiotherapy (CRT), is indicated for the treatment of patients with locally advanced cervical cancer involving the lower third of the vagina, with or without extension to pelvic sidewall, or hydronephrosis/non-functioning kidney, or spread to adjacent pelvic organs (FIGO 2014 Stage III-IVA)." } },
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Keytruda EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/keytruda", checkedOn: "2026-12-11", text: "Keytruda, in combination with chemoradiotherapy (external beam radiation therapy followed by brachytherapy), is indicated for the treatment of FIGO 2014 Stage III - IVA locally advanced cervical cancer in adults who have not received prior definitive therapy." } },
    ],
  },
  {
    id: "gyn-ruby-p-label", kind: "practice", situation: proficient(ruby),
    statement: "In the proficient repair or microsatellite stable group the US label reports separate RUBY estimates, with an upper confidence limit at no difference for progression-free survival and above no difference for overall survival.",
    intervention: ["dostarlimab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Jemperli label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=095eab9f-545a-4f12-bfb7-19477fb901a5", checkedOn: "2026-12-11", text: "In patients with MMRp/MSS EC (n = 372), the OS hazard ratio (HR) was 0.82 (95% CI: 0.62, 1.08) with a median OS of 32.5 (95% CI: 28.6, NR) months for JEMPERLI in combination with carboplatin and paclitaxel versus 28.2 (95% CI: 21.9, 36.1) months for placebo in combination with carboplatin and paclitaxel. The PFS HR was 0.78 (95% CI: 0.60, 1.00) with a median PFS of 9.8 (95% CI: 9.0, 12.6) months for JEMPERLI in combination with carboplatin and paclitaxel (n = 185) versus 7.9 (95% CI: 7.6, 9.8) months for placebo in combination with carboplatin and paclitaxel (n = 187)." } },
    ],
  },
  {
    id: "gyn-label-dmmr-later", kind: "practice", situation: deficient(later),
    statement: "The US and EU labels allow dostarlimab alone for mismatch repair deficient recurrent or advanced endometrial cancer that has progressed on or after platinum.",
    intervention: ["dostarlimab"],
    evidence: [
      { direction: "supports", inference: "regulatory", quote: { label: "FDA, Jemperli label (DailyMed)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=095eab9f-545a-4f12-bfb7-19477fb901a5", checkedOn: "2026-12-11", text: "JEMPERLI, as a single agent, is indicated for the treatment of adult patients with mismatch repair deficient (dMMR) recurrent or advanced EC, as determined by an FDA‑authorized test, that has progressed on or following prior treatment with a platinum‑containing regimen in any setting and are not candidates for curative surgery or radiation" } },
      { direction: "supports", inference: "regulatory", quote: { label: "EMA, Jemperli EPAR, therapeutic indications", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/jemperli", checkedOn: "2026-12-11", text: "Jemperli is indicated as monotherapy for the treatment of adult patients with mismatch repair deficient (dMMR)/ microsatellite instability‑high (MSI‑H) recurrent or advanced EC that has progressed on or following prior treatment with a platinum‑containing regimen." } },
    ],
  },
];
