"use client";
import { useLanguage } from "@/contexts/language-context";


import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarClock,
  ClipboardList,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  School,
  Settings,
  UserCheck,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatCard,
} from "@/components/ui/card";
import { PageHeader } from "@/components/ui/data-helpers";
import { studentService } from "@/services/student.service";
import { teacherService } from "@/services/teacher.service";
import { classService } from "@/services/class.service";
import { gradeService } from "@/services/grade.service";
import { subjectService } from "@/services/subject.service";
import { departmentService } from "@/services/department.service";

export default function AdminDashboardPage() {
  const { t } = useLanguage();
  const { data: stats, isLoading } = useQuery({
    queryKey: ["admin-dashboard-stats"],
    queryFn: async () => {
      const [
        students,
        teachers,
        classes,
        grades,
        subjects,
        departments,
        withHomeroom,
        withoutHomeroom,
        unassignedStudents,
      ] = await Promise.all([
        studentService.count().catch(() => 0),
        teacherService.count().catch(() => 0),
        classService.count().catch(() => 0),
        gradeService.count().catch(() => 0),
        subjectService.count().catch(() => 0),
        departmentService.count().catch(() => 0),
        classService.getWithHomeroom({ limit: 1, offset: 0 }).catch(() => ({ total: 0, data: [] })),
        classService.getWithoutHomeroom({ limit: 5, offset: 0 }).catch(() => ({ total: 0, data: [] })),
        studentService.getNotInClass({}).catch(() => ({ total: 0, data: [] })),
      ]);

      return {
        students,
        teachers,
        classes,
        grades,
        subjects,
        departments,
        withHomeroomTotal: withHomeroom.total,
        withoutHomeroomTotal: withoutHomeroom.total,
        withoutHomeroomList: withoutHomeroom.data,
        unassignedCount: unassignedStudents.total,
      };
    },
  });

  const chartData = [
    { name: t("Học sinh"), value: stats?.students ?? 0, color: "#1668E3" },
    { name: t("Giáo viên"), value: stats?.teachers ?? 0, color: "var(--ps-chart-teachers)" },
    { name: t("Lớp học"), value: stats?.classes ?? 0, color: "#23A455" },
    { name: t("Môn học"), value: stats?.subjects ?? 0, color: "#3B82F6" },
    { name: t("Tổ bộ môn"), value: stats?.departments ?? 0, color: "#D97706" },
    { name: t("Khối lớp"), value: stats?.grades ?? 0, color: "#4F46E5" },
  ];

  const quickActions = [
    {
      title: t("Import Excel Học sinh"),
      desc: t("Tải file mẫu & nhập hàng loạt tài khoản học sinh"),
      href: "/admin/students",
      icon: FileSpreadsheet,
    },
    {
      title: t("Xếp Thời khóa biểu"),
      desc: t("Sinh TKB tự động cho lớp & kiểm tra trùng lịch GV"),
      href: "/admin/timetable",
      icon: CalendarClock,
    },
    {
      title: t("Mở Sổ điểm điện tử"),
      desc: t("Nhập điểm theo môn & đồng bộ cột điểm cho lớp"),
      href: "/admin/gradebook",
      icon: ClipboardList,
    },
    {
      title: t("Cài đặt Điểm & Hạnh kiểm"),
      desc: t("Cấu hình hệ số điểm và danh mục hạnh kiểm học kỳ"),
      href: "/admin/settings",
      icon: Settings,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Bảng điều khiển Quản trị")}
        description={t("Tổng quan số liệu học vụ, nhân sự và tình trạng tổ chức lớp học toàn trường.")}
        badge={<Badge variant="cyan">PowerSchool SIS</Badge>}
        actions={
          <>
            <Link href="/admin/students">
              <Button variant="outline" size="sm">
                <GraduationCap className="h-4 w-4" />
                {t("Quản lý Học sinh")}
                </Button>
            </Link>
            <Link href="/admin/classes">
              <Button variant="primary" size="sm">
                <School className="h-4 w-4" />
                {t("Quản lý Lớp học")}
                </Button>
            </Link>
          </>
        }
      />

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title={t("Học sinh")}
          value={stats?.students ?? 0}
          subtitle={
            stats?.unassignedCount
              ? t("{0} chưa xếp lớp", stats.unassignedCount)
              : t("Toàn trường")
          }
          icon={<GraduationCap className="h-5 w-5" />}
          accent="cyan"
          loading={isLoading}
        />
        <StatCard
          title={t("Giáo viên")}
          value={stats?.teachers ?? 0}
          subtitle={t("Đội ngũ giảng dạy")}
          icon={<Users className="h-5 w-5" />}
          accent="navy"
          loading={isLoading}
        />
        <StatCard
          title={t("Lớp học")}
          value={stats?.classes ?? 0}
          subtitle={t("{0} đã có GVCN", stats?.withHomeroomTotal ?? 0)}
          icon={<School className="h-5 w-5" />}
          accent="success"
          loading={isLoading}
        />
        <StatCard
          title={t("Khối lớp")}
          value={stats?.grades ?? 0}
          subtitle={t("Cơ cấu khối học")}
          icon={<Layers className="h-5 w-5" />}
          accent="indigo"
          loading={isLoading}
        />
        <StatCard
          title={t("Môn học")}
          value={stats?.subjects ?? 0}
          subtitle={t("Chương trình đào tạo")}
          icon={<BookOpen className="h-5 w-5" />}
          accent="cyan"
          loading={isLoading}
        />
        <StatCard
          title={t("Tổ bộ môn")}
          value={stats?.departments ?? 0}
          subtitle={t("Chuyên môn nhà trường")}
          icon={<Building2 className="h-5 w-5" />}
          accent="warning"
          loading={isLoading}
        />
      </div>

      {/* Main Analytics & Alerts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>{t("Biểu đồ Quy mô Hệ thống")}</CardTitle>
              <CardDescription>{t("Thống kê số lượng thực thể đang vận hành trên cơ sở dữ liệu MySQL")}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--ps-divider)" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: "var(--ps-muted)" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "var(--ps-muted)" }} />
                  <Tooltip
                    cursor={{ fill: "var(--ps-subtle)" }}
                    itemStyle={{ color: "var(--ps-text)" }}
                    contentStyle={{
                      borderRadius: "10px",
                      borderColor: "var(--ps-border)",
                      backgroundColor: "var(--ps-surface)",
                      color: "var(--ps-text)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="value" name={t("Số lượng")} radius={[6, 6, 0, 0]} maxBarSize={48}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>{t("Cần xử lý học vụ")}</CardTitle>
              <CardDescription>{t("Các đầu việc cần Ban Giám Hiệu kiểm tra và hoàn thiện")}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-ps-border bg-ps-subtle p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ps-warning-tint text-ps-warning">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-ps-text">{t("Học sinh chưa xếp lớp")}</p>
                  <p className="text-xs text-ps-muted">{t("Cần phân bổ vào lớp học để nhập điểm & lịch học")}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={(stats?.unassignedCount ?? 0) > 0 ? "warning" : "success"}>
                  {stats?.unassignedCount ?? 0} HS
                </Badge>
                <Link href="/admin/students?tab=unassigned">
                  <Button variant="ghost" size="xs">
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-ps-border bg-ps-subtle p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ps-info-tint text-ps-link">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-ps-text">{t("Lớp chưa có Giáo viên Chủ nhiệm")}</p>
                  <p className="text-xs text-ps-muted">{t("Bổ nhiệm GVCN để đánh giá hạnh kiểm & tổng kết")}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={(stats?.withoutHomeroomTotal ?? 0) > 0 ? "warning" : "success"}
                >
                  {stats?.withoutHomeroomTotal ?? 0}{" " + t("lớp")}</Badge>
                <Link href="/admin/classes">
                  <Button variant="ghost" size="xs">
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>

            {stats?.withoutHomeroomList && stats.withoutHomeroomList.length > 0 && (
              <div className="rounded-xl border border-ps-warning-border/80 bg-ps-warning-tint/50 p-3.5">
                <p className="text-xs font-bold text-ps-warning">{t("Danh sách lớp đang trống GVCN:")}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {stats.withoutHomeroomList.map((cls) => (
                    <Link key={cls._id} href={`/admin/classes/${cls._id}`}>
                      <Badge variant="warning" className="hover:bg-ps-warning-hover">
                        {cls.className} ({cls.schoolYear})
                      </Badge>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-3 font-heading text-base font-bold text-ps-text">{t("Thao tác nghiệp vụ nhanh")}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.title} href={item.href}>
                <Card className="group h-full p-5 transition-all hover:border-[#1668E3] hover:shadow-md">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ps-info-tint text-ps-link transition-colors group-hover:bg-[#1668E3] group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowRight className="h-4 w-4 text-ps-dim transition-transform group-hover:translate-x-0.5 group-hover:text-[#1668E3]" />
                  </div>
                  <h3 className="mt-3.5 font-heading text-sm font-bold text-ps-text">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ps-muted">
                    {item.desc}
                  </p>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
