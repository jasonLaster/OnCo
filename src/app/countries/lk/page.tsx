import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const LK_DIVE = getCountryDive("lk");

export const metadata: Metadata = pageMeta({ title: LK_DIVE.title, description: LK_DIVE.description, path: "/countries/lk/" });

export default function SriLankaPage() {
  return <CountryDeepDive dive={LK_DIVE} />;
}
