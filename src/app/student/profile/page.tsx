"use client";
import { useLanguage } from "@/contexts/language-context";


import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Award } from "lucide-react";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, PageHeader, TableSkeleton } from "@/components/ui/data-helpers";
import { useAuth } from "@/contexts/auth-context";
import { studentService } from "@/services/student.service";
import { formatDate } from "@/lib/utils";

export default function StudentProfilePage() {
  const { locale, t } = useLanguage();
  const { user } = useAuth();
  const linkedStudentId =
    typeof user?.linkedId === "string"
      ? user.linkedId
      : user?.linkedId && typeof user.linkedId === "object"
      ? String((user.linkedId as { _id?: string })._id || "")
      : "";

  const { data: student, isLoading } = useQuery({
    queryKey: ["student-full", linkedStudentId],
    queryFn: () => studentService.getFull(linkedStudentId),
    enabled: Boolean(linkedStudentId),
  });

  if (isLoading) {
    return (
      <Card>
        <TableSkeleton rows={5} cols={2} />
      </Card>
    );
  }

  if (!student) {
    return <EmptyState title={t("Chưa tìm thấy thông tin hồ sơ học sinh")} />;
  }

  const className =
    student.currentClass && typeof student.currentClass === "object"
      ? student.currentClass.className
      : t("Chưa xếp lớp");

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Hồ sơ Học sinh")}
        description={t("Mã học sinh: {0} • Lớp: {1}", student.studentCode, className)}
        badge={<StatusBadge active={student.active} />}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>{t("Thông tin cá nhân")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3.5 sm:grid-cols-2 text-sm">
            {[
              [t("Họ và tên"), student.fullName],
              [t("Mã học sinh"), student.studentCode],
              [t("Giới tính"), student.gender && t(student.gender)],
              [t("Ngày sinh"), formatDate(student.dob, locale)],
              [t("Lớp hiện tại"), className],
              [t("Năm nhập học"), student.admissionYear || "—"],
              [t("Số điện thoại"), student.phone || "—"],
              ["Email", student.email || "—"],
              [t("Địa chỉ"), student.address || "—"],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded-lg bg-ps-subtle p-3">
                <p className="text-xs font-semibold text-ps-dim">{label}</p>
                <p className="mt-0.5 font-semibold text-ps-text">{String(val)}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>{t("Phụ huynh & Khen thưởng")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-ps-muted">{t("Thông tin phụ huynh")}</p>
              {student.parents?.length ? (
                <div className="mt-2 space-y-2">
                  {student.parents.map((p, idx) => (
                    <div
                      key={p._id || idx}
                      className="rounded-xl border border-ps-border p-3 text-xs"
                    >
                      <p className="font-bold text-ps-text">{p.name || t("Phụ huynh")}</p>
                      <p className="mt-0.5 text-ps-muted">{t("SĐT:") + " "}{p.phone || "—"} • {p.occupation || "—"}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-ps-dim">{t("Chưa cập nhật.")}</p>
              )}
            </div>

            <div className="border-t border-ps-divider pt-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ps-success">
                <Award className="h-4 w-4" />{" " + t("Khen thưởng")}</p>
              {student.rewards?.length ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {student.rewards.map((r, i) => (
                    <Badge key={i} variant="success">
                      {r}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-ps-dim">{t("Chưa có ghi nhận.")}</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
