"use client";
import { useLanguage } from "@/contexts/language-context";


import React from "react";
import {
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  School,
  UserCircle,
} from "lucide-react";
import { PortalShell, type NavGroup } from "@/components/layout/portal-shell";
import { RoleGuard } from "@/components/layout/role-guard";

const TEACHER_NAV: NavGroup[] = [
  {
    title: "Không gian Giảng dạy",
    items: [
      {
        label: "Tổng quan",
        href: "/teacher",
        icon: <LayoutDashboard className="h-4.5 w-4.5" />,
      },
      {
        label: "Lớp chủ nhiệm",
        href: "/teacher/homeroom",
        icon: <School className="h-4.5 w-4.5" />,
      },
      {
        label: "Sổ điểm điện tử",
        href: "/teacher/gradebook",
        icon: <ClipboardList className="h-4.5 w-4.5" />,
      },
      {
        label: "Lịch giảng dạy",
        href: "/teacher/timetable",
        icon: <CalendarClock className="h-4.5 w-4.5" />,
      },
    ],
  },
  {
    title: "Cá nhân",
    items: [
      {
        label: "Hồ sơ giáo viên",
        href: "/teacher/profile",
        icon: <UserCircle className="h-4.5 w-4.5" />,
      },
    ],
  },
];

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <RoleGuard allowedRoles={["teacher"]}>
      <PortalShell
        portalBadge="UNIFIED CLASSROOM"
        portalName={t("Cổng Giáo viên")}
        navGroups={TEACHER_NAV}
      >
        {children}
      </PortalShell>
    </RoleGuard>
  );
}
