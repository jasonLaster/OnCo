import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const SI_DIVE = getCountryDive("si");

export const metadata: Metadata = pageMeta({ title: SI_DIVE.title, description: SI_DIVE.description, path: "/countries/si/" });

export default function SloveniaPage() {
  return <CountryDeepDive dive={SI_DIVE} />;
}
