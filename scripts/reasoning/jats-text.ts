/** Keep the typeset thousands separators that numericText recognises. Ordinary
 * spaces (including padding between cells) never become digit separators. */
export function squash(text: string) {
  return text.replace(/(?<=\d)([\u2008\u2009\u202f])(?=\d{3}(?!\d))|\s+/gu, (_, separator) => separator ?? " ").trim();
}

/** Bare integers address document order. Printed labels can be out of order or repeated. */
export function selectTable<T extends { label: string }>(tables: T[], selector: string): T {
  const key = (s: string) => squash(s).toLowerCase().replace(/[.:]$/, "").replace(/^table\s*(?=[a-z]?\d)/, "");
  const query = selector.trim();
  if (/^[1-9]\d*$/.test(query)) {
    const table = tables[Number(query) - 1];
    if (table) return table;
  } else if (query) {
    const matches = tables.filter(t => key(t.label) === key(query));
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) throw Error(`Ambiguous table ${query}, use a 1-based index`);
  }
  throw Error(`No table ${selector}; this paper has ${tables.length}`);
}
