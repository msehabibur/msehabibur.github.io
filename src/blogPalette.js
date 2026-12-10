// Shared warm archival editorial palette and safe CSS alpha tint helper
// for all 11 Scientific Blog chapters (light + dark theme aware).

export const CH = {
  accent:  "var(--ch-accent)",
  accent2: "var(--ch-accent-2)",
  amber:   "var(--ch-amber)",
  sage:    "var(--ch-sage)",
  indigo:  "var(--ch-indigo)",
  plum:    "var(--ch-plum)",
  rust:    "var(--ch-rust)",
  stone:   "var(--ch-stone)",
  onAccent:"var(--ch-on-accent)",
};

// Warm charcoal cinema palette for dark-canvas animated movie players.
export const DARK_THEATER = {
  bg:      "#161411",
  panel:   "#1c1915",
  surface: "#201d18",
  border:  "#3a342b",
  ink:     "#f1ece0",
  muted:   "#c2b8a6",
  dim:     "#8c8272",
  accent:  "#eb8c54",
  accent2: "#f2a474",
  amber:   "#e5b554",
  sage:    "#78c989",
  indigo:  "#9aa6d6",
  plum:    "#c599e8",
  rust:    "#f08273",
  ok:      "#8cd49b",
  warn:    "#f0b45a",
};

// Converts any color (CSS var(--...) or #RRGGBB) + 2-hex-digit opacity ("08".."ee")
// into valid CSS in both HTML and SVG without invalid var(--x)22 concatenation.
export function tint(color, hexAlpha) {
  if (!color) return "transparent";
  const pct = Math.max(1, Math.min(99, Math.round((parseInt(hexAlpha, 16) / 255) * 100)));
  if (typeof color === "string" && /^#[0-9a-fA-F]{6}$/.test(color)) {
    return color + hexAlpha;
  }
  return `color-mix(in srgb, ${color} ${pct}%, transparent)`;
}
