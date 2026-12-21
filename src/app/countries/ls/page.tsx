import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const LS_DIVE = getCountryDive("ls");

export const metadata: Metadata = pageMeta({ title: LS_DIVE.title, description: LS_DIVE.description, path: "/countries/ls/" });

export default function LesothoPage() {
  return <CountryDeepDive dive={LS_DIVE} />;
}
