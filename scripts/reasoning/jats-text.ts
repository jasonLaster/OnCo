/** Keep the typeset thousands separators that numericText recognises. Ordinary
 * spaces (including padding between cells) never become digit separators. */
export function squash(text: string) {
  return text.replace(/(?<=\d)([\u2008\u2009\u202f])(?=\d{3}(?!\d))|\s+/gu, (_, separator) => separator ?? " ").trim();
}

const noteRef = 'xref[ref-type="table-fn"], xref[ref-type="fn"]';

/** Whether a superscript is the exponent of a power of ten, given the text before it. */
const tenPower = (base: string, power: string) => /(?:^|[^\d.,])10$/.test(base.trimEnd()) && /^[+−–-]?\s?\d{1,3}$/.test(power.trim());

/** Write powers of ten as 10^9. textContent would read 10<sup>9</sup> as 109. */
export function markPowers(root: Element | DocumentFragment) {
  for (const el of root.querySelectorAll("sup")) {
    if (el.textContent?.startsWith("^") || el.querySelector(noteRef)) continue;
    if (tenPower(el.previousSibling?.textContent ?? "", el.textContent ?? "")) el.prepend("^");
  }
}

/** The same text as it was extracted before powers were marked, to replay older quotes. */
export const flattenPowers = (text: string) => text.replace(/(?<=10)\^(?=[+−–-]?\d)/g, "");

/** Preserve superscript boundaries before textContent loses them. Keep the old
 * spelling only for replaying whole cells quoted before this change. */
export function prepareTableCells(root: Element) {
  const legacy = new Map<Element, string>();
  for (const el of root.querySelectorAll(`sup, ${noteRef}, fn`)) {
    const cell = el.closest("td, th");
    if (el.parentElement?.closest(`sup, ${noteRef}, fn`)) continue;
    if (!cell) {
      // Outside tables only powers of ten are marked. Other superscripts stay joined, as quoted before.
      if (el.matches("sup") && !el.querySelector(noteRef) &&
          tenPower(el.previousSibling?.textContent ?? "", el.textContent ?? "")) el.prepend("^");
      continue;
    }
    if (!legacy.has(cell)) {
      // The verifier has always extracted inline notes separately.
      const original = cell.querySelector("fn") ? cell.cloneNode(true) as Element : cell;
      for (const fn of original.querySelectorAll("fn")) fn.remove();
      legacy.set(cell, original.textContent ?? "");
    }
    if (el.matches("fn")) continue; // detachTableNote will retain its label.
    if (el.matches("sup") && !el.querySelector(noteRef)) {
      const power = el.textContent?.trim() ?? "";
      const base = el.previousSibling?.textContent?.trimEnd() ?? "";
      // An explicit reference wins even after 10. A bare power must never
      // turn into another digit of the base (or be parsed as a footnote).
      const powerBase = /(?:^|[^\d.])10$|(?:^|[^\p{L}])(?:[kcdmµμn]?m|[rRχ])$/u.test(base);
      if (/^[+−-]\d+$/.test(power) || (powerBase && /^\d+$/.test(power))) {
        el.prepend("^");
        continue;
      }
    }
    el.before(" ");
    el.after(" ");
  }
  return legacy;
}

/** Keep the original node for note verification, with just its marker in the cell. */
export function detachTableNote(fn: Element) {
  const label = fn.querySelector(":scope > label")?.textContent?.trim();
  const text = fn.textContent?.trim() ?? "";
  const marker = label || (/^(?:\d+|[a-z]|[*†‡§¶]+)$/i.test(text) ? text : "");
  if (!marker || !fn.closest("td, th")) return fn.remove();
  const ref = fn.ownerDocument.createElement("xref");
  ref.setAttribute("ref-type", "table-fn");
  ref.textContent = marker;
  fn.replaceWith(" ", ref, " ");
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
