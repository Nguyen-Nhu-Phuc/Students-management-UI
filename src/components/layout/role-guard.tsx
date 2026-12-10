"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getHomePathForRole, useAuth } from "@/contexts/auth-context";
import type { UserRole } from "@/types/auth";

export function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!allowedRoles.includes(user.role)) {
      router.replace(getHomePathForRole(user.role));
    }
  }, [allowedRoles, isLoading, router, user]);

  if (isLoading || !user || !allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ps-cloud">
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-ps-border bg-ps-surface px-8 py-7 shadow-sm">
          <Loader2 className="h-7 w-7 animate-spin text-[#1668E3]" />
          <p className="text-sm font-semibold text-ps-text">{t("Đang xác thực phiên làm việc...")}</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
