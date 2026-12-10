"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "light" | "dark";
  compact?: boolean;
  className?: string;
}

/**
 * Authentic PowerSchool multi-line ribbon "P" monogram & wordmark
 * matching powerschool.com (white over dark/hero, #1668E3 royal blue on white).
 */
export function BrandLogo({
  variant = "dark",
  compact = false,
  className,
}: BrandLogoProps) {
  const isLight = variant === "light";
  const strokeColor = isLight ? "#FFFFFF" : "#1668E3";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width="32"
        height="34"
        viewBox="0 0 32 34"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer ribbon P */}
        <path
          d="M3 31.5V3.5H16.5C23.4 3.5 28.5 8.1 28.5 14.5C28.5 20.9 23.4 25.5 16.5 25.5H12.5V31.5"
          stroke={strokeColor}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Middle parallel ribbon P */}
        <path
          d="M7 31.5V7.5H16.2C20.9 7.5 24.4 10.4 24.4 14.5C24.4 18.6 20.9 21.5 16.2 21.5H12.5"
          stroke={strokeColor}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Inner parallel ribbon P */}
        <path
          d="M11 31.5V11.5H15.8C18.3 11.5 20.2 12.8 20.2 14.5C20.2 16.2 18.3 17.5 15.8 17.5H12.5"
          stroke={strokeColor}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {!compact && (
        <span
          className={cn(
            "font-heading text-[21px] font-bold tracking-[-0.02em] leading-none",
            isLight ? "text-white" : "text-[#1668E3] dark:text-[#5EA4FF]"
          )}
        >
          PowerSchool
        </span>
      )}
    </div>
  );
}
