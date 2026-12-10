"use client";
import { useLanguage } from "@/contexts/language-context";


import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  ClipboardList,
  School,
  Users,
} from "lucide-react";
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
import { EmptyState, PageHeader } from "@/components/ui/data-helpers";
import { classService } from "@/services/class.service";
import { teacherService } from "@/services/teacher.service";

export default function TeacherDashboardPage() {
  const { t } = useLanguage();
  const { data: teacher, isLoading } = useQuery({
    queryKey: ["teacher-me"],
    queryFn: () => teacherService.getMe(),
  });

  const { data: homeroom } = useQuery({
    queryKey: ["teacher-homeroom"],
    queryFn: () => classService.getByHomeroom(),
    retry: false,
  });

  const subjects = (teacher?.subjectSpecialty || []).map((s) =>
    typeof s === "object" ? s.subjectName : s
  );
  const teachingClasses = (teacher?.teachingClasses || []).map((c) =>
    typeof c === "object" ? c : { _id: c, className: c, schoolYear: "" }
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Xin chào, {0}", teacher?.fullName || t("Giáo viên"))}
        description={t("Theo dõi lớp chủ nhiệm, danh sách lớp giảng dạy và sổ điểm bộ môn.")}
        badge={<Badge variant="cyan">{teacher?.teacherCode || "TEACHER"}</Badge>}
        actions={
          <Link href="/teacher/gradebook">
            <Button variant="primary" size="sm">
              <ClipboardList className="h-4 w-4" />
              {t("Mở Sổ điểm")}
              </Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("Lớp chủ nhiệm")}
          value={homeroom?.className || t("Chưa có")}
          subtitle={
            homeroom
              ? t("{0} học sinh • {1}", homeroom.students?.length ?? 0, homeroom.schoolYear)
              : t("Không phụ trách chủ nhiệm")
          }
          icon={<School className="h-5 w-5" />}
          accent="success"
          loading={isLoading}
        />
        <StatCard
          title={t("Lớp giảng dạy")}
          value={teachingClasses.length}
          subtitle={t("Lớp bộ môn được phân công")}
          icon={<Users className="h-5 w-5" />}
          accent="cyan"
          loading={isLoading}
        />
        <StatCard
          title={t("Môn chuyên môn")}
          value={subjects.length}
          subtitle={subjects.slice(0, 2).join(", ") || t("Chưa cập nhật")}
          icon={<BookOpen className="h-5 w-5" />}
          accent="navy"
          loading={isLoading}
        />
        <StatCard
          title={t("Số tiết trong tuần")}
          value={teacher?.timetable?.length ?? 0}
          subtitle={t("Tiết giảng dạy trên TKB")}
          icon={<CalendarClock className="h-5 w-5" />}
          accent="warning"
          loading={isLoading}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>{t("Các lớp đang giảng dạy")}</CardTitle>
              <CardDescription>{t("Truy cập nhanh sổ điểm bộ môn cho các lớp bạn được phân công")}</CardDescription>
            </div>
            <Link href="/teacher/gradebook">
              <Button variant="outline" size="xs">{t("Nhập điểm")}<ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {teachingClasses.length === 0 ? (
              <EmptyState
                title={t("Chưa có lớp giảng dạy")}
                description={t("Ban Giám Hiệu chưa phân công lớp bộ môn cho bạn.")}
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {teachingClasses.map((cls) => (
                  <div
                    key={cls._id}
                    className="flex items-center justify-between rounded-xl border border-ps-border bg-ps-subtle p-4"
                  >
                    <div>
                      <p className="font-heading text-base font-bold text-ps-text">{t("Lớp") + " "}{cls.className}
                      </p>
                      <p className="text-xs text-ps-dim">
                        {cls.schoolYear || t("Năm học hiện tại")}
                      </p>
                    </div>
                    <Link href="/teacher/gradebook">
                      <Button variant="secondary" size="xs">{t("Sổ điểm")}</Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>{t("Lớp Chủ nhiệm")}</CardTitle>
              <CardDescription>{t("Đánh giá hạnh kiểm & tổng kết học kỳ lớp chủ nhiệm")}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {homeroom ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-ps-info-border bg-ps-info-tint p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-xl font-extrabold text-ps-text">{t("Lớp") + " "}{homeroom.className}
                    </span>
                    <Badge variant="navy">{homeroom.schoolYear}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ps-muted">{t("Sĩ số hiện tại:")}{" "}
                    <strong>{homeroom.students?.length ?? 0}{" " + t("học sinh")}</strong>
                  </p>
                </div>
                <Link href="/teacher/homeroom" className="block">
                  <Button variant="primary" className="w-full justify-between">
                    <span>{t("Quản lý lớp chủ nhiệm")}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            ) : (
              <EmptyState
                title={t("Bạn hiện không làm GVCN")}
                description={t("Khi được Ban Giám Hiệu bổ nhiệm chủ nhiệm một lớp, thông tin lớp sẽ hiển thị tại đây.")}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
