import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const BZ_DIVE = getCountryDive("bz");

export const metadata: Metadata = pageMeta({ title: BZ_DIVE.title, description: BZ_DIVE.description, path: "/countries/bz/" });

export default function BelizePage() {
  return <CountryDeepDive dive={BZ_DIVE} />;
}
