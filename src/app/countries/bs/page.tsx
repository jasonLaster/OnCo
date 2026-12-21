import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const BS_DIVE = getCountryDive("bs");

export const metadata: Metadata = pageMeta({ title: BS_DIVE.title, description: BS_DIVE.description, path: "/countries/bs/" });

export default function BahamasPage() {
  return <CountryDeepDive dive={BS_DIVE} />;
}
