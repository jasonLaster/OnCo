import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const MG_DIVE = getCountryDive("mg");

export const metadata: Metadata = pageMeta({ title: MG_DIVE.title, description: MG_DIVE.description, path: "/countries/mg/" });

export default function MadagascarPage() {
  return <CountryDeepDive dive={MG_DIVE} />;
}
