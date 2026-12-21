import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const BN_DIVE = getCountryDive("bn");

export const metadata: Metadata = pageMeta({ title: BN_DIVE.title, description: BN_DIVE.description, path: "/countries/bn/" });

export default function BruneiPage() {
  return <CountryDeepDive dive={BN_DIVE} />;
}
