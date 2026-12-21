import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const DK_DIVE = getCountryDive("dk");

export const metadata: Metadata = pageMeta({ title: DK_DIVE.title, description: DK_DIVE.description, path: "/countries/dk/" });

export default function DenmarkPage() {
  return <CountryDeepDive dive={DK_DIVE} />;
}
