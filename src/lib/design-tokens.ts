/**
 * The colour tokens of src/app/globals.css as data, for /design/, which draws every token in both themes with its
 * contrast. globals.css is what the site reads; this file is what the design page reads. design-tokens.test.ts
 * keeps the two in step, so change a value in both places or the test fails.
 *
 * The palette is oncobase's reader palette (oncobase packages/wiki-shell/src/theme.css and the landing page's
 * apps/app/src/pages/landing.css), mapped onto OnCo's token names. `ONCOBASE` names the variable each value came from
 * so a later change in oncobase can be followed here. `PREVIOUS` is the garden palette it replaced on
 * 18 December 2026, kept so /design/ can show the two side by side while the new one is tuned.
 */

export type TokenName =
  | "background" | "foreground" | "muted" | "border" | "border-strong" | "card" | "surface"
  | "accent" | "accent-solid" | "accent-fg" | "accent-soft" | "ring" | "wire-hot"
  | "garden-1" | "garden-2" | "garden-3" | "garden-ink";

export type Palette = Record<TokenName, string>;

export const TOKEN_NAMES: readonly TokenName[] = [
  "background", "foreground", "muted", "border", "border-strong", "card", "surface",
  "accent", "accent-solid", "accent-fg", "accent-soft", "ring", "wire-hot",
  "garden-1", "garden-2", "garden-3", "garden-ink",
];

/** What each token is for, in one line. */
export const TOKEN_ROLE: Record<TokenName, string> = {
  background: "The page behind everything.",
  foreground: "Body text and headings.",
  muted: "Secondary text: ledes, captions, counts.",
  border: "Hairlines round cards, tables and inputs.",
  "border-strong": "A border on hover, or where a hairline is too faint.",
  card: "Cards, panels and popovers.",
  surface: "Wells and bands a step down from the page.",
  accent: "Links, active state and accent text.",
  "accent-solid": "Filled buttons and the mark.",
  "accent-fg": "Text on a filled button.",
  "accent-soft": "A tinted background for hover and selection.",
  ring: "The keyboard focus outline.",
  "wire-hot": "The highlighted wire in a schematic.",
  "garden-1": "Wash behind line art (never text).",
  "garden-2": "Darker wash behind line art (never text).",
  "garden-3": "Faint wash behind bands (never text).",
  "garden-ink": "Stroke of the decorative line art (never text).",
};

export const LIGHT: Palette = {
  background: "#f8f9fa", foreground: "#1a1a2e", muted: "#5b6072", border: "#e5e7eb", "border-strong": "#d1d5db", card: "#ffffff", surface: "#f1f2f6",
  accent: "#4f46e5", "accent-solid": "#4f46e5", "accent-fg": "#ffffff", "accent-soft": "#eef2ff", ring: "#4f46e5", "wire-hot": "#b45309",
  "garden-1": "#c7cbe6", "garden-2": "#9aa0c8", "garden-3": "#e4e6f2", "garden-ink": "#6b7299",
};

export const DARK: Palette = {
  background: "#0f0f1a", foreground: "#ececf4", muted: "#a0a4b8", border: "#2d2d44", "border-strong": "#3d3d5c", card: "#161625", surface: "#1e1e32",
  accent: "#818cf8", "accent-solid": "#818cf8", "accent-fg": "#0f0f1a", "accent-soft": "#1e1b4b", ring: "#818cf8", "wire-hot": "#fbbf24",
  "garden-1": "#2a2d4a", "garden-2": "#3d4170", "garden-3": "#1c1c30", "garden-ink": "#a5abd6",
};

/** The oncobase variable each token was taken from, light / dark. Blank where OnCo has a token oncobase does not. */
export const ONCOBASE: Partial<Record<TokenName, string>> = {
  background: "--sidebar-bg (#f8f9fa) / --background (#0f0f1a)",
  foreground: "--foreground (#1a1a2e) / landing --lp-ink (#ececf4)",
  muted: "landing --lp-muted (#5b6072 / #a0a4b8)",
  border: "--border (#e5e7eb / #2d2d44)",
  card: "--card (#ffffff / #161625)",
  surface: "--muted (#f3f4f6), lifted to #f1f2f6 / --popover (#1e1e32)",
  accent: "--brand (#4f46e5 / #818cf8)",
  "accent-solid": "landing --lp-button (#4f46e5 / #818cf8)",
  "accent-fg": "landing --lp-button-ink (#ffffff / #0f0f1a)",
  "accent-soft": "--accent-light (#eef2ff / #1e1b4b)",
  ring: "--ring (#4f46e5 / #818cf8)",
  "wire-hot": "--amber (#b45309 / #fbbf24)",
};

/** The garden palette in use until 18 December 2026. */
export const PREVIOUS: { light: Palette; dark: Palette } = {
  light: {
    background: "#f5f4ee", foreground: "#1b1f1c", muted: "#5b655e", border: "#e0ded4", "border-strong": "#c9c6b9", card: "#fcfbf8", surface: "#eeece4",
    accent: "#c2185b", "accent-solid": "#d6336c", "accent-fg": "#ffffff", "accent-soft": "#fce7f0", ring: "#d6336c", "wire-hot": "#b45309",
    "garden-1": "#9db59a", "garden-2": "#6d8a68", "garden-3": "#d9d2bf", "garden-ink": "#3f5c3d",
  },
  dark: {
    background: "#121816", foreground: "#e6e9e6", muted: "#a6afa9", border: "#2b3431", "border-strong": "#3c4642", card: "#1a201e", surface: "#212927",
    accent: "#f9a8d4", "accent-solid": "#db2777", "accent-fg": "#ffffff", "accent-soft": "#3b1a2b", ring: "#f9a8d4", "wire-hot": "#fbbf24",
    "garden-1": "#3d5a45", "garden-2": "#5f7f63", "garden-3": "#2a3330", "garden-ink": "#c3d3bf",
  },
};

/** WCAG relative luminance of a #rrggbb colour. */
export function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two #rrggbb colours, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Tokens drawn as text, each with the backgrounds it is read on. */
export const TEXT_PAIRS: ReadonlyArray<{ fg: TokenName; on: readonly TokenName[] }> = [
  { fg: "foreground", on: ["background", "card", "surface"] },
  { fg: "muted", on: ["background", "card", "surface"] },
  { fg: "accent", on: ["background", "card", "surface", "accent-soft"] },
  { fg: "accent-fg", on: ["accent-solid"] },
];

/** The palette as inline CSS custom properties, so a box can show a theme other than the page's own. */
export function cssVars(p: Palette): Record<string, string> {
  return Object.fromEntries(TOKEN_NAMES.map((k) => [`--${k}`, p[k]]));
}
