/**
 * The Explorer's colour tokens (the `:root` blocks of style.css) as data, for the /design page. The palette is the
 * oncobase reader's: indigo on neutral grays, deep navy by night. designTokens.test.ts keeps this file and
 * style.css in step and holds every text pairing to WCAG AA.
 */
export type Token = "bg" | "paper" | "ink" | "muted" | "border" | "accent" | "wash" | "blue" | "tint" | "amber" | "gold" | "warning" | "rail";
export type Palette = Record<Token, string>;

export const TOKENS: readonly Token[] = ["bg", "paper", "ink", "muted", "border", "accent", "wash", "blue", "tint", "amber", "gold", "warning", "rail"];

export const ROLE: Record<Token, string> = {
  bg: "The page behind everything.",
  paper: "Panels, cards and tables.",
  ink: "Body text and headings.",
  muted: "Secondary text: captions, counts, metadata.",
  border: "Hairlines round panels and rows.",
  accent: "Links, active state, primary actions, supporting evidence.",
  wash: "A tinted background for hover and highlighted rows.",
  blue: "Narrowing evidence and secondary links.",
  tint: "A step down from the page: wells and bands.",
  amber: "Weaker or challenged evidence.",
  gold: "Highlight marks.",
  warning: "Warning panels.",
  rail: "Side rails and track lines.",
};

export const LIGHT: Palette = {
  bg: "#f8f9fa", paper: "#fff", ink: "#1a1a2e", muted: "#5b6072", border: "#e5e7eb", accent: "#4f46e5", wash: "#eef2ff",
  blue: "#335fa4", tint: "#f1f2f6", amber: "#8d4906", gold: "#e7ba75", warning: "#fff7e6", rail: "#e5e7eb",
};

export const DARK: Palette = {
  bg: "#0f0f1a", paper: "#161625", ink: "#ececf4", muted: "#a0a4b8", border: "#2d2d44", accent: "#818cf8", wash: "#1e1b4b",
  blue: "#9dc6f9", tint: "#1e1e32", amber: "#ffcd87", gold: "#886536", warning: "#362b1c", rail: "#2d2d44",
};

/** Text tokens and the backgrounds each is read on. */
export const TEXT_PAIRS: ReadonlyArray<{ fg: Token; on: readonly Token[] }> = [
  { fg: "ink", on: ["bg", "paper", "tint"] },
  { fg: "muted", on: ["bg", "paper"] },
  { fg: "accent", on: ["bg", "paper", "wash"] },
  { fg: "blue", on: ["bg", "paper"] },
  { fg: "amber", on: ["bg", "paper"] },
];

const hex6 = (h: string) => (h.length === 4 ? "#" + [...h.slice(1)].map((c) => c + c).join("") : h);

export function luminance(hex: string): number {
  const h = hex6(hex);
  const lin = (i: number) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(1) + 0.7152 * lin(3) + 0.0722 * lin(5);
}

export function contrast(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function cssVars(p: Palette): Record<string, string> {
  return Object.fromEntries(TOKENS.map((k) => [`--${k}`, p[k]]));
}
