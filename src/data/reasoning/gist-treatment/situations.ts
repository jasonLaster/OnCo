import type { Situation } from "@/lib/reasoning/situation";

export const gist: Situation = { cancer: "gist" };
export const resected: Situation = { ...gist, gistSetting: ["resected-high-risk"] };
export const extension: Situation = { ...gist, gistSetting: ["after-three-adjuvant-years"] };
// Advanced means unresectable or metastatic throughout. Later lines require the actual prior drugs.
export const first: Situation = { ...gist, gistSetting: ["advanced-first-line"] };
export const second: Situation = { ...gist, gistSetting: ["after-imatinib"] };
export const third: Situation = { ...gist, gistSetting: ["after-imatinib-sunitinib"] };
export const fourth: Situation = { ...gist, gistSetting: ["after-imatinib-sunitinib-regorafenib"] };
export const later: Situation = { ...gist, gistSetting: [...third.gistSetting!, ...fourth.gistSetting!] };
export const kit = (s: Situation): Situation => ({ ...s, gistGenotype: ["kit-exon-11", "kit-exon-9"] });
export const eleven = (s: Situation): Situation => ({ ...s, gistGenotype: ["kit-exon-11"] });
export const nine: Situation = { ...first, gistGenotype: ["kit-exon-9"] };
export const d842v: Situation = { ...first, gistGenotype: ["pdgfra-d842v"] };
export const loop: Situation = { ...eleven(second), gistResistance: ["exon-17-18-only"] };
export const pocket: Situation = { ...eleven(second), gistResistance: ["exon-13-14-only"] };
