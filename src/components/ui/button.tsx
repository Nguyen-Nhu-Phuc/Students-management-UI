"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "accent" | "secondary" | "outline" | "ghost" | "danger";
  size?: "xs" | "sm" | "md" | "lg";
  pill?: boolean;
  loading?: boolean;
}

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-[#1668E3] text-white hover:bg-[#1053BA] focus-visible:ring-[#1668E3] shadow-xs",
  accent:
    "bg-[#23A455] text-white hover:bg-[#1C8544] focus-visible:ring-[#23A455] shadow-xs",
  secondary:
    "bg-ps-info-tint text-ps-link hover:bg-ps-info-hover border border-ps-info-border focus-visible:ring-[#1668E3]",
  outline:
    "bg-ps-surface text-ps-text border border-ps-border hover:bg-ps-hover hover:border-[#1668E3]/50 focus-visible:ring-[#1668E3]",
  ghost:
    "bg-transparent text-ps-muted hover:bg-ps-hover hover:text-ps-text focus-visible:ring-[#1668E3]",
  danger:
    "bg-[#DC2626] text-white hover:bg-[#B91C1C] focus-visible:ring-[#DC2626] shadow-xs",
};

const sizeClasses: Record<NonNullable<ButtonProps["size"]>, string> = {
  xs: "h-7 px-2.5 text-xs gap-1.5 rounded-md",
  sm: "h-8.5 px-3.5 text-xs font-semibold gap-1.5 rounded-md",
  md: "h-10 px-4.5 text-sm font-semibold gap-2 rounded-md",
  lg: "h-11.5 px-6 text-sm font-semibold gap-2 rounded-md",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      pill = false,
      loading = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-ps-surface disabled:pointer-events-none disabled:opacity-55",
          variantClasses[variant],
          sizeClasses[size],
          pill && "rounded-full",
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
