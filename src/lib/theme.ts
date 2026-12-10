export type Theme = "light" | "dark";

export const THEME_COOKIE = "school_theme";

export function normalizeTheme(value?: string): Theme {
  return value === "dark" ? "dark" : "light";
}
