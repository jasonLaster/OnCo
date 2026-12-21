import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const SG_DIVE = getCountryDive("sg");

export const metadata: Metadata = pageMeta({ title: SG_DIVE.title, description: SG_DIVE.description, path: "/countries/sg/" });

export default function SingaporePage() {
  return <CountryDeepDive dive={SG_DIVE} />;
}
