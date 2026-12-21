import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const UZ_DIVE = getCountryDive("uz");

export const metadata: Metadata = pageMeta({ title: UZ_DIVE.title, description: UZ_DIVE.description, path: "/countries/uz/" });

export default function UzbekistanPage() {
  return <CountryDeepDive dive={UZ_DIVE} />;
}
