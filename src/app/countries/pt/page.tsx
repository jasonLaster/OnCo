import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const PT_DIVE = getCountryDive("pt");

export const metadata: Metadata = pageMeta({ title: PT_DIVE.title, description: PT_DIVE.description, path: "/countries/pt/" });

export default function PortugalPage() {
  return <CountryDeepDive dive={PT_DIVE} />;
}
