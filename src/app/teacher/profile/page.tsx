"use client";
import { useLanguage } from "@/contexts/language-context";


import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, TableSkeleton } from "@/components/ui/data-helpers";
import { teacherService } from "@/services/teacher.service";
import { formatDate } from "@/lib/utils";

export default function TeacherProfilePage() {
  const { locale, t } = useLanguage();
  const { data: teacher, isLoading } = useQuery({
    queryKey: ["teacher-me"],
    queryFn: () => teacherService.getMe(),
  });

  if (isLoading || !teacher) {
    return (
      <Card>
        <TableSkeleton rows={5} cols={2} />
      </Card>
    );
  }

  const subjects = (teacher.subjectSpecialty || []).map((s) =>
    typeof s === "object" ? s.subjectName : s
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Hồ sơ Giáo viên")}
        description={t("Mã giáo viên: {0}", teacher.teacherCode)}
        badge={<StatusBadge active={teacher.active} />}
      />

      <Card>
        <CardHeader>
          <CardTitle>{t("Thông tin cá nhân & Công tác")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
          {[
            [t("Họ và tên"), teacher.fullName],
            [t("Mã giáo viên"), teacher.teacherCode],
            [t("Giới tính"), teacher.gender && t(teacher.gender)],
            [t("Ngày sinh"), formatDate(teacher.dob, locale)],
            [t("Trình độ"), teacher.educationLevel || "—"],
            [t("Năm công tác"), teacher.workingYear || "—"],
            [t("Số điện thoại"), teacher.phone || "—"],
            ["Email", teacher.email || "—"],
            [t("Địa chỉ"), teacher.address || "—"],
          ].map(([label, val]) => (
            <div key={String(label)} className="rounded-lg bg-ps-subtle p-3.5">
              <p className="text-xs font-semibold text-ps-dim">{label}</p>
              <p className="mt-1 font-semibold text-ps-text">{String(val)}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("Môn chuyên môn phụ trách")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {subjects.length > 0 ? (
            subjects.map((s) => (
              <Badge key={s} variant="cyan">
                {s}
              </Badge>
            ))
          ) : (
            <p className="text-sm text-ps-dim">{t("Chưa cập nhật môn chuyên môn.")}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
