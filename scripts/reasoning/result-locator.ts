import { basename } from "node:path";

/** A locator for joining a verifier run to the exact batch it checked. Never use this as a graph ID. */
export function resultLocator(id: string | undefined, file: string, pmid: string, index: number) {
  return id ?? `${basename(file)}#${pmid}[${index}]`;
}

export type HeaderQuote = { location: string; text: string };

/** Keep the original receipt ID and give a separately verified heading its own unambiguous locator. */
export function resultQuotes(id: string, source: { text: string; location?: string }, header?: HeaderQuote) {
  const quotes = [{ id, text: source.text, location: source.location, header: false }];
  if (header) quotes.push({ id: id + "#contextHeader", text: header.text, location: header.location, header: true });
  return quotes;
}
