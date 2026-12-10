import React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border border-ps-border bg-ps-surface shadow-[0_1px_2px_rgba(15,30,54,0.04)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 border-b border-ps-divider px-5 py-4 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        "font-heading text-base font-bold text-ps-text",
        className
      )}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-xs text-ps-muted", className)} {...props}>
      {children}
    </p>
  );
}

export function CardContent({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("p-5", className)} {...props}>
      {children}
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: "navy" | "cyan" | "success" | "warning" | "danger" | "indigo";
  loading?: boolean;
}

const accentMap: Record<NonNullable<StatCardProps["accent"]>, string> = {
  navy: "bg-ps-info-tint text-ps-link",
  cyan: "bg-[#1668E3]/12 text-ps-link",
  success: "bg-ps-success-tint text-ps-success",
  warning: "bg-ps-warning-tint text-ps-warning",
  danger: "bg-ps-danger-tint text-ps-danger-text",
  indigo: "bg-indigo-500/12 text-ps-indigo-text",
};

const topBarMap: Record<NonNullable<StatCardProps["accent"]>, string> = {
  navy: "bg-[#0F1E36] dark:bg-[#60A5FA]",
  cyan: "bg-[#1668E3]",
  success: "bg-[#23A455]",
  warning: "bg-[#D97706]",
  danger: "bg-[#DC2626]",
  indigo: "bg-[#4F46E5]",
};

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  accent = "cyan",
  loading = false,
}: StatCardProps) {
  return (
    <Card className="relative overflow-hidden p-5 transition-all hover:shadow-[0_6px_18px_rgba(15,30,54,0.08)]">
      <span
        className={cn("absolute inset-x-0 top-0 h-[3px]", topBarMap[accent])}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ps-muted">
            {title}
          </p>
          {loading ? (
            <div className="mt-2 h-8 w-20 animate-pulse rounded-md bg-ps-neutral-tint" />
          ) : (
            <p className="mt-1.5 font-heading text-2xl font-bold text-ps-text tabular-nums">
              {value}
            </p>
          )}
          {subtitle && (
            <p className="mt-1 text-xs text-ps-muted">{subtitle}</p>
          )}
        </div>
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
            accentMap[accent]
          )}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}
