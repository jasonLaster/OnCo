import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const ST_DIVE = getCountryDive("st");

export const metadata: Metadata = pageMeta({ title: ST_DIVE.title, description: ST_DIVE.description, path: "/countries/st/" });

export default function SaoTomePage() {
  return <CountryDeepDive dive={ST_DIVE} />;
}
