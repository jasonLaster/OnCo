import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const KG_DIVE = getCountryDive("kg");

export const metadata: Metadata = pageMeta({ title: KG_DIVE.title, description: KG_DIVE.description, path: "/countries/kg/" });

export default function KyrgyzstanPage() {
  return <CountryDeepDive dive={KG_DIVE} />;
}
