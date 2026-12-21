import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const JM_DIVE = getCountryDive("jm");

export const metadata: Metadata = pageMeta({ title: JM_DIVE.title, description: JM_DIVE.description, path: "/countries/jm/" });

export default function JamaicaPage() {
  return <CountryDeepDive dive={JM_DIVE} />;
}
