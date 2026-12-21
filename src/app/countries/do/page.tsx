import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const DO_DIVE = getCountryDive("do");

export const metadata: Metadata = pageMeta({ title: DO_DIVE.title, description: DO_DIVE.description, path: "/countries/do/" });

export default function DominicanRepublicPage() {
  return <CountryDeepDive dive={DO_DIVE} />;
}
