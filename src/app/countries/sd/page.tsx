import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const SD_DIVE = getCountryDive("sd");

export const metadata: Metadata = pageMeta({ title: SD_DIVE.title, description: SD_DIVE.description, path: "/countries/sd/" });

export default function SudanPage() {
  return <CountryDeepDive dive={SD_DIVE} />;
}
