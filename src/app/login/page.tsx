"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldPlus,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/language-context";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/input";
import { getHomePathForRole, useAuth } from "@/contexts/auth-context";
import { authService } from "@/services/auth.service";
import { getErrorMessage } from "@/lib/utils";

export default function LoginPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const { login, user, isAuthenticated } = useAuth();

  const [mode, setMode] = useState<"login" | "setup-admin">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated && user) {
      router.replace(getHomePathForRole(user.role));
    }
  }, [isAuthenticated, router, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!username.trim() || !password) {
      setErrorMsg(t("Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu."));
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "setup-admin") {
        await authService.registerAdmin({ username: username.trim(), password });
        toast.success(
          t("Khởi tạo tài khoản Quản trị viên thành công! Đang đăng nhập...")
        );
      }
      const loggedIn = await login(username.trim(), password);
      toast.success(t("Chào mừng {0} quay trở lại!", loggedIn.username));
      router.replace(getHomePathForRole(loggedIn.role));
    } catch (err) {
      const msg = getErrorMessage(
        err,
        t("Đăng nhập thất bại. Vui lòng kiểm tra thông tin.")
      );
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left Brand Panel — Unified Deep Navy + Classroom Green Accent */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0F1E36] via-[#132C44] to-[#1D4E38] p-12 text-white lg:col-span-5 lg:flex">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full border-2 border-[#23A455]/35" />
        <div className="pointer-events-none absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-[#1668E3]/20 blur-3xl" />

        <div className="relative">
          <Link href="/">
            <BrandLogo variant="light" />
          </Link>
        </div>

        <div className="relative space-y-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#86EFAC]">
            POWERSCHOOL LEARNING MANAGEMENT • SIS
          </p>
          <h1 className="font-heading text-3xl font-bold leading-tight">
            {t("Một tài khoản duy nhất kết nối toàn bộ dữ liệu học đường.")}
          </h1>
          <p className="text-sm leading-relaxed text-slate-200/85">
            {t(
              "Hệ thống tự động nhận diện vai trò của bạn (Quản trị viên, Giáo viên hoặc Học sinh) và điều hướng đến đúng không gian làm việc được phân quyền."
            )}
          </p>

          <div className="rounded-xl border border-[#23A455]/45 bg-white/6 p-4 backdrop-blur-xs">
            <div className="space-y-3">
              {[
                t(
                  "Quản trị viên: Toàn quyền quản lý học sinh, giáo viên, TKB & cài đặt"
                ),
                t(
                  "Giáo viên: Sổ điểm điện tử, quản lý lớp chủ nhiệm & lịch giảng dạy"
                ),
                t(
                  "Học sinh: Tra cứu bảng điểm HKI/HKII/CN, GPA & thời khóa biểu"
                ),
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2.5 text-xs text-slate-100/90"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="relative text-xs text-slate-300/75">
          {t("PowerSchool VN • Bảo mật xác thực JWT & Refresh Token")}
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex flex-col justify-between bg-ps-cloud px-6 py-8 sm:px-12 lg:col-span-7">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ps-muted transition-colors hover:text-[#1668E3]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("Quay về trang chủ")}
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <span className="hidden sm:inline-flex lg:hidden">
              <BrandLogo variant="dark" compact />
            </span>
          </div>
        </div>

        <div className="mx-auto w-full max-w-md py-10">
          <div className="overflow-hidden rounded-2xl border border-ps-border bg-ps-surface shadow-sm">
            <div className="h-1 w-full bg-gradient-to-r from-[#1668E3] to-[#23A455]" />
            <div className="p-8">
              <div className="mb-6">
                <h2 className="font-heading text-2xl font-bold text-ps-text">
                  {mode === "login"
                    ? t("Đăng nhập hệ thống")
                    : t("Khởi tạo Quản trị viên")}
                </h2>
                <p className="mt-1.5 text-sm text-ps-muted">
                  {mode === "login"
                    ? t("Nhập tài khoản được nhà trường cấp để tiếp tục.")
                    : t("Tạo tài khoản Admin đầu tiên để thiết lập hệ thống.")}
                </p>
              </div>

              {errorMsg && (
                <div className="mb-5 rounded-xl border border-ps-danger-border bg-ps-danger-tint px-4 py-3 text-xs font-medium text-ps-danger-text">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <FormField label={t("Tên đăng nhập")} required>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ps-dim" />
                    <Input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={t("VD: admin, GV001 hoặc HS001")}
                      className="pl-9"
                      autoComplete="username"
                      required
                    />
                  </div>
                </FormField>

                <FormField label={t("Mật khẩu")} required>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ps-dim" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t("Nhập mật khẩu")}
                      className="pl-9 pr-10"
                      autoComplete={
                        mode === "login" ? "current-password" : "new-password"
                      }
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={t("Hiện/ẩn mật khẩu")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ps-dim hover:text-ps-text cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </FormField>

                <Button
                  type="submit"
                  variant={mode === "login" ? "primary" : "accent"}
                  size="lg"
                  loading={submitting}
                  className="mt-2 w-full"
                >
                  {mode === "login"
                    ? t("Đăng nhập")
                    : t("Tạo tài khoản Admin & Đăng nhập")}
                </Button>
              </form>

              <div className="mt-6 border-t border-ps-divider pt-5 text-center">
                {mode === "login" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("setup-admin");
                      setErrorMsg(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-ps-link transition-colors hover:underline cursor-pointer"
                  >
                    <ShieldPlus className="h-3.5 w-3.5" />
                    {t("Chưa có tài khoản Quản trị? Khởi tạo Admin đầu tiên")}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setErrorMsg(null);
                    }}
                    className="text-xs font-semibold text-ps-link transition-colors hover:underline cursor-pointer"
                  >
                    {t("Đã có tài khoản? Quay lại Đăng nhập")}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-ps-dim">
          {t(
            "Cần cấp lại mật khẩu? Vui lòng liên hệ Phòng Giáo vụ / Quản trị hệ thống."
          )}
        </p>
      </div>
    </div>
  );
}
