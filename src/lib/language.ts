import english from "@/locales/en.json";

export type Locale = "vi" | "en";
export const LOCALE_COOKIE = "school_locale";

const englishMessages: Readonly<Record<string, string>> = english;

export function normalizeLocale(value?: string | null): Locale {
  return value === "en" ? "en" : "vi";
}

export function translate(
  locale: Locale,
  phrase: string,
  ...values: unknown[]
): string {
  const message = locale === "en" && Object.hasOwn(englishMessages, phrase)
    ? englishMessages[phrase]
    : phrase;

  return message.replace(/\{(\d+)\}/g, (placeholder, index) =>
    Number(index) < values.length ? String(values[Number(index)]) : placeholder
  );
}
