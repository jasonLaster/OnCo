import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const SE_DIVE = getCountryDive("se");

export const metadata: Metadata = pageMeta({ title: SE_DIVE.title, description: SE_DIVE.description, path: "/countries/se/" });

export default function SwedenPage() {
  return <CountryDeepDive dive={SE_DIVE} />;
}
