import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const BR_DIVE = getCountryDive("br");

export const metadata: Metadata = pageMeta({ title: BR_DIVE.title, description: BR_DIVE.description, path: "/countries/br/" });

export default function BrazilPage() {
  return <CountryDeepDive dive={BR_DIVE} />;
}
