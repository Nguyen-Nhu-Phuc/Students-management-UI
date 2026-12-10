"use client";
import { useLanguage } from "@/contexts/language-context";


import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Award,
  CalendarClock,
  GraduationCap,
  School,
  UserCheck,
} from "lucide-react";
import { AcademicBadge, Badge } from "@/components/ui/badge";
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
import { studentService } from "@/services/student.service";
import { formatScore } from "@/lib/utils";

const JS_DAY_TO_KEY: Record<number, string> = {
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
};

export default function StudentDashboardPage() {
  const { t } = useLanguage();
  const { data: myClass, isLoading: loadingClass } = useQuery({
    queryKey: ["student-my-class"],
    queryFn: () => studentService.getMyClass(),
    retry: false,
  });

  const { data: myGrades, isLoading: loadingGrades } = useQuery({
    queryKey: ["student-my-grades"],
    queryFn: () => studentService.getMyGrades(),
    retry: false,
  });

  const { data: mySchedule } = useQuery({
    queryKey: ["student-my-schedule"],
    queryFn: () => studentService.getMySchedule(),
    retry: false,
  });

  const latestSummary =
    myGrades?.summarys && myGrades.summarys.length > 0
      ? myGrades.summarys[myGrades.summarys.length - 1]
      : null;

  const todayKey = JS_DAY_TO_KEY[new Date().getDay()];
  const todayLessons = (mySchedule?.timetable || [])
    .filter((l) => l.dayOfWeek === todayKey)
    .sort((a, b) => a.lesson - b.lesson);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Chào {0}!", myClass?.student?.fullName || t("bạn"))}
        description={t("Theo dõi điểm số, xếp loại học lực và thời khóa biểu của lớp học.")}
        badge={
          myClass?.student?.studentCode ? (
            <Badge variant="cyan">{myClass.student.studentCode}</Badge>
          ) : undefined
        }
        actions={
          <Link href="/student/grades">
            <Button variant="primary" size="sm">
              <Award className="h-4 w-4" />
              {t("Xem Bảng điểm")}
              </Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("Lớp hiện tại")}
          value={myClass?.className || t("Chưa xếp lớp")}
          subtitle={myClass?.schoolYear ? t("Năm học {0}", myClass.schoolYear) : t("Liên hệ phòng giáo vụ")}
          icon={<School className="h-5 w-5" />}
          accent="navy"
          loading={loadingClass}
        />
        <StatCard
          title={t("Giáo viên Chủ nhiệm")}
          value={myClass?.homeroomTeacher?.fullName || t("Chưa cập nhật")}
          subtitle={myClass?.homeroomTeacher?.teacherCode || t("Phụ trách lớp")}
          icon={<UserCheck className="h-5 w-5" />}
          accent="cyan"
          loading={loadingClass}
        />
        <StatCard
          title={`GPA (${latestSummary?.semester || "HK"})`}
          value={formatScore(latestSummary?.gpa)}
          subtitle={latestSummary?.academicAbility || t("Chưa có tổng kết")}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="success"
          loading={loadingGrades}
        />
        <StatCard
          title={t("Hạnh kiểm")}
          value={latestSummary?.conduct || "—"}
          subtitle={t("Xếp loại rèn luyện")}
          icon={<Award className="h-5 w-5" />}
          accent="warning"
          loading={loadingGrades}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Today's Classes */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>{t("Lịch học hôm nay")}</CardTitle>
              <CardDescription>{t("Các tiết học được xếp trong ngày theo thời khóa biểu của lớp")}</CardDescription>
            </div>
            <Link href="/student/timetable">
              <Button variant="outline" size="xs">{t("Xem cả tuần")}<ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {todayLessons.length === 0 ? (
              <EmptyState
                icon={<CalendarClock className="h-6 w-6" />}
                title={t("Hôm nay không có tiết học nào")}
                description={t("Bạn có thể xem toàn bộ lịch học các ngày trong tuần ở mục Thời khóa biểu.")}
              />
            ) : (
              <div className="space-y-2.5">
                {todayLessons.map((slot, idx) => {
                  const subj =
                    slot.subjectId && typeof slot.subjectId === "object"
                      ? slot.subjectId.subjectName
                      : t("Môn học");
                  const teacher =
                    slot.teacherId && typeof slot.teacherId === "object"
                      ? slot.teacherId.fullName
                      : "";
                  return (
                    <div
                      key={slot._id || idx}
                      className="flex items-center justify-between rounded-xl border border-ps-border bg-ps-subtle px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-16 items-center justify-center rounded-lg bg-[#0F1E36] text-xs font-bold text-white">{t("Tiết") + " "}{slot.lesson}
                        </span>
                        <div>
                          <p className="font-semibold text-ps-text">{subj}</p>
                          <p className="text-xs text-ps-dim">
                            GV: {teacher || "—"}
                          </p>
                        </div>
                      </div>
                      <Badge variant="cyan">
                        {slot.lesson <= 5 ? t("Sáng") : t("Chiều")}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Academic Summaries */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>{t("Kết quả Tổng kết Học kỳ")}</CardTitle>
              <CardDescription>{t("Tổng hợp GPA & xếp loại qua các kỳ")}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {!myGrades?.summarys?.length ? (
              <EmptyState
                title={t("Chưa có điểm tổng kết")}
                description={t("Kết quả tổng kết sẽ hiển thị ngay khi nhà trường chốt điểm học kỳ.")}
              />
            ) : (
              <div className="space-y-3">
                {myGrades.summarys.map((s, idx) => (
                  <div
                    key={s._id || idx}
                    className="flex items-center justify-between rounded-xl border border-ps-border bg-ps-subtle p-4"
                  >
                    <div>
                      <Badge variant="navy">{s.semester}</Badge>
                      <p className="mt-1.5 text-xs text-ps-muted">{t("Hạnh kiểm:") + " "}<strong>{s.conduct || "—"}</strong>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-heading text-2xl font-extrabold text-ps-link tabular-nums">
                        {formatScore(s.gpa)}
                      </p>
                      <div className="mt-1">
                        <AcademicBadge ability={s.academicAbility} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
