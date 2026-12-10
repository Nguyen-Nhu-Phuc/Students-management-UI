"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";
import { useTheme } from "@/contexts/theme-context";
import { cn } from "@/lib/utils";

export function ThemeToggle({
  variant = "default",
}: {
  variant?: "default" | "onDark";
}) {
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const Icon = isDark ? Sun : Moon;

  return (
    <Button
      variant={variant === "onDark" ? "ghost" : "outline"}
      size="sm"
      className={cn(
        "w-8.5 shrink-0 p-0",
        variant === "onDark" &&
          "border border-white/50 bg-white/10 text-white backdrop-blur-xs hover:bg-white/20 hover:text-white"
      )}
      aria-label={t("Chế độ tối")}
      aria-pressed={isDark}
      title={isDark ? t("Bật chế độ sáng") : t("Bật chế độ tối")}
      onClick={toggleTheme}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </Button>
  );
}
