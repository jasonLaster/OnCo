import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const MD_DIVE = getCountryDive("md");

export const metadata: Metadata = pageMeta({ title: MD_DIVE.title, description: MD_DIVE.description, path: "/countries/md/" });

export default function MoldovaPage() {
  return <CountryDeepDive dive={MD_DIVE} />;
}
