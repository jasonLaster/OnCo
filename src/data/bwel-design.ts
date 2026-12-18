import type { PaperInput } from "@/lib/schema";

// Alliance A011401 as designed in 2017 (PMID 28948213). Keep targets separate from later enrolment.
export const bwelDesign = {
  allocation: {
    method: "randomized", ratio: "1:1", designType: "parallel",
    stratifiedBy: ["Menopausal status", "Tumour hormone receptor status", "Race and ethnicity"],
  },
  arms: [
    { name: "Health education plus telephone coaching", role: "experimental", kind: "strategy",
      description: "Participants receive health education and 42 calls over two years. Coaches help them eat fewer calories and increase physical activity, with a goal of losing 10% of their starting weight." },
    { name: "Health education alone", role: "active-comparator", kind: "strategy",
      description: "Participants receive the same breast cancer education materials, newsletters and invitations to webinars." },
  ],
  sampleSize: {
    target: 3136, powerPercent: 85, alpha: 0.025, sidedness: "one-sided",
    assumption: "The investigators assumed 77% invasive disease-free survival at five years with education alone. They designed the trial to detect a hazard ratio of 0.80 after 739 events.",
  },
} satisfies NonNullable<PaperInput["studyDesign"]>;
