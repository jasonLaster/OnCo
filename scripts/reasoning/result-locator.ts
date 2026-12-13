import { basename } from "node:path";

/** A locator for joining a verifier run to the exact batch it checked. Never use this as a graph ID. */
export function resultLocator(id: string | undefined, file: string, pmid: string, index: number) {
  return id ?? `${basename(file)}#${pmid}[${index}]`;
}
