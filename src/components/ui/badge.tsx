"use client";

import { useLanguage } from "@/contexts/language-context";
import React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "navy" | "cyan" | "success" | "warning" | "danger" | "outline";
}

const badgeVariants: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-ps-hover text-ps-muted border-ps-border",
  navy: "bg-ps-navy-tint/10 text-ps-link border-ps-navy-tint/20",
  cyan: "bg-ps-info-tint text-ps-link border-ps-info-border",
  success: "bg-ps-success-tint text-ps-success border-ps-success-border",
  warning: "bg-ps-warning-tint text-ps-warning border-ps-warning-border",
  danger: "bg-ps-danger-tint text-ps-danger-text border-ps-danger-border",
  outline: "bg-ps-surface text-ps-muted border-ps-border",
};

export function Badge({
  className,
  variant = "default",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        badgeVariants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function AcademicBadge({ ability }: { ability?: string | null }) {
  const { t } = useLanguage();
  if (!ability) return <Badge variant="outline">{t("Chưa xếp loại")}</Badge>;
  switch (ability) {
    case "Giỏi":
      return <Badge variant="success">{t("Giỏi")}</Badge>;
    case "Khá":
      return <Badge variant="cyan">{t("Khá")}</Badge>;
    case "Trung bình":
      return <Badge variant="warning">{t("Trung bình")}</Badge>;
    case "Yếu":
      return <Badge variant="danger">{t("Yếu")}</Badge>;
    default:
      return <Badge>{ability}</Badge>;
  }
}

export function StatusBadge({ active }: { active?: string | null }) {
  const { t } = useLanguage();
  if (active === "active") {
    return (
      <Badge variant="success">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{t("Đang hoạt động")}</Badge>
    );
  }
  return (
    <Badge variant="outline">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />{t("Tạm ngừng")}</Badge>
  );
}
