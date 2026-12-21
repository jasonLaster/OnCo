import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const SK_DIVE = getCountryDive("sk");

export const metadata: Metadata = pageMeta({ title: SK_DIVE.title, description: SK_DIVE.description, path: "/countries/sk/" });

export default function SlovakiaPage() {
  return <CountryDeepDive dive={SK_DIVE} />;
}
