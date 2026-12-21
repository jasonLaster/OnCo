import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const MM_DIVE = getCountryDive("mm");

export const metadata: Metadata = pageMeta({ title: MM_DIVE.title, description: MM_DIVE.description, path: "/countries/mm/" });

export default function MyanmarPage() {
  return <CountryDeepDive dive={MM_DIVE} />;
}
