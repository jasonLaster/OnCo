import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const PF_DIVE = getCountryDive("pf");

export const metadata: Metadata = pageMeta({ title: PF_DIVE.title, description: PF_DIVE.description, path: "/countries/pf/" });

export default function FrenchPolynesiaPage() {
  return <CountryDeepDive dive={PF_DIVE} />;
}
