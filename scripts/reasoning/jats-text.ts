/** Keep the typeset thousands separators that numericText recognises. Ordinary
 * spaces (including padding between cells) never become digit separators. */
export function squash(text: string) {
  return text.replace(/(?<=\d)([\u2008\u2009\u202f])(?=\d{3}(?!\d))|\s+/gu, (_, separator) => separator ?? " ").trim();
}
