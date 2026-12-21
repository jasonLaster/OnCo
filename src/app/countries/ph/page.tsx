import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const PH_DIVE = getCountryDive("ph");

export const metadata: Metadata = pageMeta({ title: PH_DIVE.title, description: PH_DIVE.description, path: "/countries/ph/" });

export default function PhilippinesPage() {
  return <CountryDeepDive dive={PH_DIVE} />;
}
