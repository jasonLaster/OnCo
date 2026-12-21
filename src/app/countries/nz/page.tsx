import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const NZ_DIVE = getCountryDive("nz");

export const metadata: Metadata = pageMeta({ title: NZ_DIVE.title, description: NZ_DIVE.description, path: "/countries/nz/" });

export default function NewZealandPage() {
  return <CountryDeepDive dive={NZ_DIVE} />;
}
