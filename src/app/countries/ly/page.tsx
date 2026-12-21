import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const LY_DIVE = getCountryDive("ly");

export const metadata: Metadata = pageMeta({ title: LY_DIVE.title, description: LY_DIVE.description, path: "/countries/ly/" });

export default function LibyaPage() {
  return <CountryDeepDive dive={LY_DIVE} />;
}
