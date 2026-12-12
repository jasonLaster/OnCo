import type { ClaimInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";

const tnbc: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"] };
const q = (guidance: "TA851" | "TA886" | "NG101", section: string, text: string) => ({
  quote: {
    label: `NICE ${guidance}, recommendation ${section}`,
    url: `https://www.nice.org.uk/guidance/${guidance.toLowerCase()}/chapter/${guidance === "NG101" ? "Recommendations" : "1-Recommendations"}`,
    text, checkedOn: "2026-12-12",
  },
  direction: "supports" as const, inference: "guideline" as const,
});

export const practiceClaims: ClaimInput[] = [
  {
    id: "tnbc-ta851-pembrolizumab", kind: "practice", situation: tnbc,
    statement: "For adults with high-risk early or locally advanced triple-negative breast cancer, NICE lists pembrolizumab with chemotherapy before surgery and continued alone afterwards, subject to the commercial arrangement.",
    evidence: [
      q("TA851", "1.1", "Pembrolizumab is recommended, within its marketing authorisation, as an option with chemotherapy for neoadjuvant treatment and then continued alone as adjuvant treatment after surgery for adults with triple-negative: early breast cancer at high risk of recurrence or locally advanced breast cancer."),
      q("TA851", "1.1", "It is recommended only if the company provides pembrolizumab according to the commercial arrangement."),
    ],
  },
  {
    id: "tnbc-ta886-olaparib", kind: "practice", situation: { ...tnbc, germlineBrca: ["pathogenic-variant"] },
    statement: "NICE lists adjuvant olaparib for adults with a germline BRCA mutation and high-risk early HER2-negative breast cancer treated with chemotherapy, subject to the commercial arrangement.",
    evidence: [
      q("TA886", "1.1", "Olaparib (alone or with endocrine therapy) is recommended, within its marketing authorisation, as an option for the adjuvant treatment of HER2‑negative high-risk early breast cancer that has been treated with neoadjuvant or adjuvant chemotherapy in adults with germline BRCA1 or 2 mutations."),
      q("TA886", "1.1", "It is only recommended if the company provides it according to the commercial arrangement."),
    ],
  },
  {
    id: "tnbc-ng101-brca-testing", kind: "practice", situation: tnbc,
    statement: "NICE offers BRCA testing to women under 50 with triple-negative disease even without a family history of breast or ovarian cancer.",
    evidence: [q("NG101", "1.3.6", "Offer genetic testing for BRCA1 and BRCA2 mutations to women under 50 years with triple-negative breast cancer , including those with no family history of breast or ovarian cancer")],
  },
  {
    id: "tnbc-ng101-follow-up", kind: "practice", situation: tnbc,
    statement: "NICE calls for a written care plan and annual mammography for 5 years, excluding the side of a mastectomy.",
    evidence: [
      q("NG101", "1.15.1", "Offer annual mammography for 5 years to all people who have had or are being treated for breast cancer, including DCIS."),
      q("NG101", "1.15.4", "Ensure all people who have had treatment for breast cancer have an agreed, written care plan, recorded in their notes by a named healthcare professional (or professionals) from the multidisciplinary team. Give a copy to the person and to their GP."),
      q("NG101", "1.15.2", "Do not perform mammography of the ipsilateral soft tissues after mastectomy."),
    ],
  },
];
