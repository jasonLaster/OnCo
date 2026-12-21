import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const IS_DIVE = getCountryDive("is");

export const metadata: Metadata = pageMeta({ title: IS_DIVE.title, description: IS_DIVE.description, path: "/countries/is/" });

export default function IcelandPage() {
  return <CountryDeepDive dive={IS_DIVE} />;
}
