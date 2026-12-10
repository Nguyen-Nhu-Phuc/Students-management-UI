import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date?: string | Date | null, locale: "vi" | "en" = "vi"): string {
  if (!date) return "—";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(locale === "en" ? "en-GB" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function toInputDate(date?: string | Date | null): string {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

export function formatScore(score?: number | null): string {
  if (score === null || score === undefined || Number.isNaN(score)) return "—";
  return Number(score).toFixed(score % 1 === 0 ? 1 : 2).replace(/\.00$/, ".0");
}

export function getErrorMessage(error: unknown, fallback = "Đã có lỗi xảy ra"): string {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  if (typeof error === "object") {
    const errObj = error as {
      response?: { data?: { message?: string; error?: string; errors?: string[] } };
      message?: string;
    };
    const data = errObj.response?.data;
    if (data?.errors && Array.isArray(data.errors) && data.errors.length > 0) {
      return data.errors.join("; ");
    }
    if (data?.error && data?.message) {
      return `${data.message}: ${data.error}`;
    }
    if (data?.message) return data.message;
    if (data?.error) return data.error;
    if (errObj.message) return errObj.message;
  }
  return fallback;
}

export const DAYS_OF_WEEK = [
  { key: "Monday", label: "Thứ 2", short: "T2" },
  { key: "Tuesday", label: "Thứ 3", short: "T3" },
  { key: "Wednesday", label: "Thứ 4", short: "T4" },
  { key: "Thursday", label: "Thứ 5", short: "T5" },
  { key: "Friday", label: "Thứ 6", short: "T6" },
  { key: "Saturday", label: "Thứ 7", short: "T7" },
] as const;

export const SEMESTERS = [
  { value: "HKI", label: "Học kỳ I (HKI)" },
  { value: "HKII", label: "Học kỳ II (HKII)" },
  { value: "CN", label: "Cả năm (CN)" },
] as const;

export const SCORE_TYPE_ENUM_LABELS: Record<string, string> = {
  ORAL: "Kiểm tra miệng",
  "15MIN": "Kiểm tra 15 phút",
  "45MIN": "Kiểm tra 1 tiết",
  FINAL: "Thi cuối kỳ",
};

export const CONDUCT_ENUM_LABELS: Record<string, string> = {
  EXCELLENT: "Tốt",
  GOOD: "Khá",
  AVERAGE: "Trung bình",
  BELOW_AVERAGE: "Yếu",
};
