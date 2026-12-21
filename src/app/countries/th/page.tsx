import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const TH_DIVE = getCountryDive("th");

export const metadata: Metadata = pageMeta({ title: TH_DIVE.title, description: TH_DIVE.description, path: "/countries/th/" });

export default function ThailandPage() {
  return <CountryDeepDive dive={TH_DIVE} />;
}
