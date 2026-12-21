import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const JO_DIVE = getCountryDive("jo");

export const metadata: Metadata = pageMeta({ title: JO_DIVE.title, description: JO_DIVE.description, path: "/countries/jo/" });

export default function JordanPage() {
  return <CountryDeepDive dive={JO_DIVE} />;
}
