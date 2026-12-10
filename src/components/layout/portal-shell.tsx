"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  KeyRound,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { TimetableAssistant } from "@/components/features/timetable-assistant";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { FormField, Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/contexts/auth-context";
import { authService } from "@/services/auth.service";
import { cn, getErrorMessage } from "@/lib/utils";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

interface PortalShellProps {
  portalName: string;
  portalBadge: string;
  navGroups: NavGroup[];
  children: React.ReactNode;
}

export function PortalShell({
  portalName,
  portalBadge,
  navGroups,
  children,
}: PortalShellProps) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const linkedProfile =
    user?.linkedId && typeof user.linkedId === "object"
      ? (user.linkedId as { fullName?: string; studentCode?: string; teacherCode?: string })
      : null;

  const displayName = linkedProfile?.fullName || user?.username || t("Người dùng");
  const displaySub =
    linkedProfile?.studentCode ||
    linkedProfile?.teacherCode ||
    (user?.role === "admin" ? t("Ban Giám Hiệu / Quản trị") : user?.role || "");

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword || !newPassword) {
      toast.error(t("Vui lòng nhập đầy đủ mật khẩu cũ và mật khẩu mới"));
      return;
    }
    if (newPassword.length < 6) {
      toast.error(t("Mật khẩu mới phải có ít nhất 6 ký tự"));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t("Mật khẩu xác nhận không khớp"));
      return;
    }
    setSavingPw(true);
    try {
      await authService.changePassword({ oldPassword, newPassword });
      toast.success(t("Đổi mật khẩu thành công"));
      setPwModalOpen(false);
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(getErrorMessage(err, t("Không thể đổi mật khẩu")));
    } finally {
      setSavingPw(false);
    }
  };

  const renderNav = (isCompact: boolean) => (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {navGroups.map((group) => (
        <div key={group.title}>
          {!isCompact && (
            <p className="mb-2 px-3 text-[10.5px] font-bold uppercase tracking-widest text-slate-400">
              {t(group.title)}
            </p>
          )}
          <div className="space-y-1">
            {group.items.map((item) => {
              const isRoot =
                item.href === "/admin" ||
                item.href === "/teacher" ||
                item.href === "/student";
              const isActive = isRoot
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  title={isCompact ? t(item.label) : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                    isActive
                      ? "bg-[#1668E3]/22 text-white shadow-xs"
                      : "text-slate-300 hover:bg-white/8 hover:text-white",
                    isCompact && "justify-center px-2"
                  )}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#1668E3]" />
                  )}
                  <span
                    className={cn(
                      "shrink-0 transition-colors",
                      isActive ? "text-[#60A5FA]" : "text-slate-400 group-hover:text-white"
                    )}
                  >
                    {item.icon}
                  </span>
                  {!isCompact && <span className="truncate">{t(item.label)}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-ps-cloud">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col bg-[#0F1E36] text-white transition-all duration-200 lg:flex sticky top-0 h-screen border-r border-white/8",
          collapsed ? "w-[76px]" : "w-[264px]"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link href="/" className="min-w-0">
            <BrandLogo variant="light" compact={collapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={t("Thu gọn menu")}
            className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderNav(collapsed)}

        <div className="border-t border-white/10 p-3">
          {!collapsed ? (
            <div className="rounded-xl bg-white/8 p-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1668E3] font-heading text-sm font-bold text-white">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-white">
                    {displayName}
                  </p>
                  <p className="truncate text-[11px] text-slate-300">
                    {displaySub}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPwModalOpen(true)}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-white/10 px-2 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-white/18 cursor-pointer"
                >
                  <KeyRound className="h-3 w-3" />
                  {t("Đổi MK")}
                  </button>
                <button
                  type="button"
                  onClick={logout}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#DC2626]/90 px-2 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#DC2626] cursor-pointer"
                >
                  <LogOut className="h-3 w-3" />
                  {t("Thoát")}
                  </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={logout}
              title={t("Đăng xuất")}
              className="flex w-full items-center justify-center rounded-lg bg-white/10 p-2.5 text-slate-200 hover:bg-[#DC2626] hover:text-white cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1E36]/65 lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <aside className="flex h-full w-[272px] flex-col bg-[#0F1E36] text-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <BrandLogo variant="light" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav(false)}
            <div className="border-t border-white/10 p-4 flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 border-white/20 bg-white/10 text-white hover:bg-white/20"
                onClick={() => {
                  setMobileOpen(false);
                  setPwModalOpen(true);
                }}
              >
                <KeyRound className="h-3.5 w-3.5" />
                {t("Đổi MK")}
                </Button>
              <Button variant="danger" size="sm" className="flex-1" onClick={logout}>
                <LogOut className="h-3.5 w-3.5" />
                {t("Đăng xuất")}
                </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-ps-border bg-ps-surface px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={t("Mở menu")}
              className="rounded-lg p-2 text-ps-text hover:bg-ps-hover shrink-0 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-ps-info-tint px-2.5 py-1 text-xs font-bold text-ps-link ring-1 ring-ps-info-border">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#1668E3] dark:text-[#60A5FA]" />
                <span className="sr-only whitespace-nowrap min-[520px]:not-sr-only">{portalBadge}</span>
              </span>
              <span className="hidden truncate whitespace-nowrap text-sm font-semibold text-ps-muted xl:inline">
                {t(portalName)}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3 whitespace-nowrap">
            <LanguageSwitcher />
            <ThemeToggle />
            {(user?.role === "student" || user?.role === "teacher") && (
              <TimetableAssistant key={user.id ?? user._id} role={user.role} />
            )}
            <div className="hidden items-center gap-2 whitespace-nowrap rounded-lg border border-ps-border bg-ps-subtle px-3 py-1.5 text-xs text-ps-muted xl:flex">
              <span>{t("Tài khoản:")}</span>
              <strong className="max-w-32 truncate text-ps-text" title={user?.username}>{user?.username}</strong>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPwModalOpen(true)}
              className="hidden sm:inline-flex"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {t("Đổi mật khẩu")}
              </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-7">
          {children}
        </main>
      </div>

      {/* Change Password Modal */}
      <Modal
        open={pwModalOpen}
        onClose={() => setPwModalOpen(false)}
        title={t("Đổi mật khẩu tài khoản")}
        description={t("Cập nhật mật khẩu mới để bảo mật tài khoản PowerSchool VN của bạn.")}
        size="sm"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <FormField label={t("Mật khẩu hiện tại")} required>
            <Input
              type="password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              placeholder={t("Nhập mật khẩu hiện tại")}
              required
            />
          </FormField>
          <FormField label={t("Mật khẩu mới")} required hint={t("Tối thiểu 6 ký tự")}>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t("Nhập mật khẩu mới")}
              required
            />
          </FormField>
          <FormField label={t("Xác nhận mật khẩu mới")} required>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t("Nhập lại mật khẩu mới")}
              required
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setPwModalOpen(false)}>{t("Hủy")}</Button>
            <Button type="submit" variant="primary" loading={savingPw}>{t("Lưu mật khẩu")}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
