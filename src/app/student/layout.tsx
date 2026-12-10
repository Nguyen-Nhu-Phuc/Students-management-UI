"use client";
import { useLanguage } from "@/contexts/language-context";


import React from "react";
import {
  Award,
  CalendarClock,
  LayoutDashboard,
  UserCircle,
} from "lucide-react";
import { PortalShell, type NavGroup } from "@/components/layout/portal-shell";
import { RoleGuard } from "@/components/layout/role-guard";

const STUDENT_NAV: NavGroup[] = [
  {
    title: "Học tập của tôi",
    items: [
      {
        label: "Tổng quan",
        href: "/student",
        icon: <LayoutDashboard className="h-4.5 w-4.5" />,
      },
      {
        label: "Bảng điểm & Kết quả",
        href: "/student/grades",
        icon: <Award className="h-4.5 w-4.5" />,
      },
      {
        label: "Thời khóa biểu",
        href: "/student/timetable",
        icon: <CalendarClock className="h-4.5 w-4.5" />,
      },
    ],
  },
  {
    title: "Cá nhân",
    items: [
      {
        label: "Hồ sơ học sinh",
        href: "/student/profile",
        icon: <UserCircle className="h-4.5 w-4.5" />,
      },
    ],
  },
];

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <RoleGuard allowedRoles={["student"]}>
      <PortalShell
        portalBadge="STUDENT PORTAL"
        portalName={t("Cổng Học sinh")}
        navGroups={STUDENT_NAV}
      >
        {children}
      </PortalShell>
    </RoleGuard>
  );
}
