"use client";
import { useLanguage } from "@/contexts/language-context";


import React from "react";
import {
  BookOpen,
  Building2,
  CalendarClock,
  ClipboardList,
  Clock4,
  GraduationCap,
  Layers,
  LayoutDashboard,
  School,
  Settings,
  Users,
} from "lucide-react";
import { PortalShell, type NavGroup } from "@/components/layout/portal-shell";
import { RoleGuard } from "@/components/layout/role-guard";

const ADMIN_NAV: NavGroup[] = [
  {
    title: "Tổng quan",
    items: [
      {
        label: "Bảng điều khiển",
        href: "/admin",
        icon: <LayoutDashboard className="h-4.5 w-4.5" />,
      },
    ],
  },
  {
    title: "Nhân sự & Học sinh",
    items: [
      {
        label: "Học sinh",
        href: "/admin/students",
        icon: <GraduationCap className="h-4.5 w-4.5" />,
      },
      {
        label: "Giáo viên",
        href: "/admin/teachers",
        icon: <Users className="h-4.5 w-4.5" />,
      },
    ],
  },
  {
    title: "Tổ chức Đào tạo",
    items: [
      {
        label: "Khối lớp",
        href: "/admin/grades",
        icon: <Layers className="h-4.5 w-4.5" />,
      },
      {
        label: "Lớp học",
        href: "/admin/classes",
        icon: <School className="h-4.5 w-4.5" />,
      },
      {
        label: "Tổ bộ môn",
        href: "/admin/departments",
        icon: <Building2 className="h-4.5 w-4.5" />,
      },
      {
        label: "Môn học",
        href: "/admin/subjects",
        icon: <BookOpen className="h-4.5 w-4.5" />,
      },
      {
        label: "Phân bổ số tiết",
        href: "/admin/periods",
        icon: <Clock4 className="h-4.5 w-4.5" />,
      },
    ],
  },
  {
    title: "Học vụ & Điểm số",
    items: [
      {
        label: "Thời khóa biểu",
        href: "/admin/timetable",
        icon: <CalendarClock className="h-4.5 w-4.5" />,
      },
      {
        label: "Sổ điểm điện tử",
        href: "/admin/gradebook",
        icon: <ClipboardList className="h-4.5 w-4.5" />,
      },
    ],
  },
  {
    title: "Cấu hình Hệ thống",
    items: [
      {
        label: "Cài đặt điểm & hạnh kiểm",
        href: "/admin/settings",
        icon: <Settings className="h-4.5 w-4.5" />,
      },
    ],
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  return (
    <RoleGuard allowedRoles={["admin"]}>
      <PortalShell
        portalBadge="ADMIN SIS"
        portalName={t("Quản trị Nhà trường")}
        navGroups={ADMIN_NAV}
      >
        {children}
      </PortalShell>
    </RoleGuard>
  );
}
