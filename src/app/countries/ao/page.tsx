import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const AO_DIVE = getCountryDive("ao");

export const metadata: Metadata = pageMeta({ title: AO_DIVE.title, description: AO_DIVE.description, path: "/countries/ao/" });

export default function AngolaPage() {
  return <CountryDeepDive dive={AO_DIVE} />;
}
