export const STYLES = ["classic", "modern", "soft"] as const;
export const COLORS = ["plum", "gold", "sage", "navy"] as const;
export type StyleId = (typeof STYLES)[number];
export type ColorId = (typeof COLORS)[number];

export const COLOR_HEX: Record<ColorId, string> = {
  plum: "#5B2A55",
  gold: "#8A6A37",
  sage: "#3F6150",
  navy: "#2B3A5C",
};
export const PAPER: Record<StyleId, string> = { classic: "#FFFFFF", modern: "#F4F1EC", soft: "#FBF1F4" };
export const FACE: Record<StyleId, string> = {
  classic: "'Thmanyah Serif Display', Amiri, serif",
  modern: "'Thmanyah Sans', 'IBM Plex Sans Arabic', sans-serif",
  soft: "'Thmanyah Serif Text', Amiri, serif",
};
