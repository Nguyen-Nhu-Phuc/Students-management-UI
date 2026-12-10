"use client";

import React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-lg border border-ps-outline bg-ps-surface px-3 py-2 text-sm text-ps-text placeholder:text-ps-dim transition-colors focus:border-[#1668E3] focus:outline-none focus:ring-2 focus:ring-[#1668E3]/20 disabled:cursor-not-allowed disabled:bg-ps-subtle disabled:text-ps-dim",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-lg border border-ps-outline bg-ps-surface px-3 py-2 text-sm text-ps-text transition-colors focus:border-[#1668E3] focus:outline-none focus:ring-2 focus:ring-[#1668E3]/20 disabled:cursor-not-allowed disabled:bg-ps-subtle disabled:text-ps-dim",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[84px] w-full rounded-lg border border-ps-outline bg-ps-surface px-3 py-2 text-sm text-ps-text placeholder:text-ps-dim transition-colors focus:border-[#1668E3] focus:outline-none focus:ring-2 focus:ring-[#1668E3]/20 disabled:cursor-not-allowed disabled:bg-ps-subtle",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  required,
  error,
  hint,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label className="block text-xs font-semibold text-ps-text">
        {label}
        {required && <span className="ml-0.5 text-ps-danger-text">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-ps-danger-text">{error}</p>
      ) : hint ? (
        <p className="text-xs text-ps-dim">{hint}</p>
      ) : null}
    </div>
  );
}
