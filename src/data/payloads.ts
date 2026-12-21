/** Payload and linker examples. Observations identify the exact species and experimental context. */
import { siteContentData } from "@/lib/convex-site";

/** Payload and linker examples. Observations identify the exact species and experimental context. */
type ChemicalObservationBase = {
  species: { name: string; entityId?: string };
  conjugate?: { name: string; entityId?: string };
  context: string;
  method: string;
  statement: string;
  evidenceType: "experimental" | "label-stated" | "conference-abstract";
  limitation?: string;
  sources: { label: string; url: string }[];
  checkedOn: string;
  sourceDate?: string;
  sourceVersion?: string;
};

export type ChemicalPropertyObservation = ChemicalObservationBase & (
  | { property: "chemical-identity" | "release" | "membrane-access" | "bystander-killing"; transporters?: never }
  | { property: "transporter-substrate" | "transporter-inhibition"; transporters: string[] }
  | { property: "conjugate-loading"; conjugate: { name: string; entityId?: string }; transporters?: never }
);

export type Payload = {
  id: string; name: string; aka?: string;
  class: "Topoisomerase-I inhibitor" | "Tubulin inhibitor" | "DNA crosslinker (PBD dimer)" | "DNA cleaver" | "DNA alkylator";
  mechanism: string;
  /** Deprecated unscoped fields: omitted rather than treating unmeasured properties as false. */
  permeable?: boolean;
  effluxSubstrate?: "yes" | "partial" | "low" | "unknown";
  /** Named product/preparation examples, not an intrinsic constant of a payload. */
  typicalDar: string;
  toxicities: string;
  adcs: string[];
  note?: string;
  chemicalObservations?: ChemicalPropertyObservation[];
  checkedOn?: string;
};

export type Linker = {
  id: string; name: string;
  type: "cleavable" | "non-cleavable" | "varies";
  trigger: string;
  releases: string;
  adcs: string[];
  note?: string;
};

const _data = siteContentData<{
  payloads: Payload[];
  linkers: Linker[];
}>("catalog/payloads");

export const payloads: Payload[] = _data.payloads;
export const linkers: Linker[] = _data.linkers;
