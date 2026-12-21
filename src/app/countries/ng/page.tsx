import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const NG_DIVE = getCountryDive("ng");

export const metadata: Metadata = pageMeta({ title: NG_DIVE.title, description: NG_DIVE.description, path: "/countries/ng/" });

export default function NigeriaPage() {
  return <CountryDeepDive dive={NG_DIVE} />;
}
