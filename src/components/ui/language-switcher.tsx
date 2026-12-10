"use client";

import { useLanguage } from "@/contexts/language-context";
import { normalizeLocale } from "@/lib/language";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({
  variant = "default",
}: {
  variant?: "default" | "onDark";
}) {
  const { locale, setLocale, t } = useLanguage();

  return (
    <select
      aria-label={t("Ngôn ngữ")}
      value={locale}
      onChange={(event) => setLocale(normalizeLocale(event.target.value))}
      className={cn(
        "shrink-0 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus:outline-none",
        variant === "onDark"
          ? "border-white/50 bg-white/10 text-white backdrop-blur-xs hover:bg-white/20 [&>option]:bg-[#0F1E36] [&>option]:text-white"
          : "border-ps-border bg-ps-surface text-ps-text hover:border-[#1668E3]/50"
      )}
    >
      <option value="vi" lang="vi">Tiếng Việt</option>
      <option value="en" lang="en">English</option>
    </select>
  );
}
