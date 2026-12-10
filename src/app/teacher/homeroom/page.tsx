"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calculator, Eye, School } from "lucide-react";
import { toast } from "sonner";
import { AcademicBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState, PageHeader, TableSkeleton } from "@/components/ui/data-helpers";
import { Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { classService } from "@/services/class.service";
import { conductSettingService } from "@/services/settings.service";
import { studentService } from "@/services/student.service";
import { formatDate, formatScore, getErrorMessage, SEMESTERS } from "@/lib/utils";
import type { Semester } from "@/types/domain";

export default function TeacherHomeroomPage() {
  const { locale, t } = useLanguage();
  const qc = useQueryClient();
  const [semester, setSemester] = useState<Semester>("HKI");
  const [viewingStudentId, setViewingStudentId] = useState<string | null>(null);

  const { data: homeroom, isLoading: loadingHr } = useQuery({
    queryKey: ["teacher-homeroom"],
    queryFn: () => classService.getByHomeroom(),
    retry: false,
  });

  const { data: studentsConductsRes, isLoading: loadingStudents } = useQuery({
    queryKey: ["homeroom-students-full", homeroom?._id],
    queryFn: () => classService.getStudentsWithScoresAndConducts(homeroom!._id),
    enabled: Boolean(homeroom?._id),
  });

  const { data: classStudentProfiles } = useQuery({
    queryKey: ["homeroom-student-profiles", homeroom?._id],
    queryFn: () =>
      studentService.getAll({ classId: homeroom!._id, limit: 200, offset: 0 }),
    enabled: Boolean(homeroom?._id),
  });

  const { data: activeConducts = [] } = useQuery({
    queryKey: ["active-conducts"],
    queryFn: () => conductSettingService.getActive(),
  });

  const { data: detailStudent } = useQuery({
    queryKey: ["student-full", viewingStudentId],
    queryFn: () => studentService.getFull(viewingStudentId!),
    enabled: Boolean(viewingStudentId),
  });

  const conductMutation = useMutation({
    mutationFn: ({ studentId, conductId }: { studentId: string; conductId: string }) =>
      studentService.addConduct(studentId, conductId),
    onSuccess: () => {
      toast.success(t("Cập nhật hạnh kiểm thành công!"));
      qc.invalidateQueries({ queryKey: ["homeroom-students-full", homeroom?._id] });
      qc.invalidateQueries({ queryKey: ["homeroom-student-profiles", homeroom?._id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const calcSemesterMutation = useMutation({
    mutationFn: () =>
      classService.calculateSemester({ semester, classId: homeroom!._id }),
    onSuccess: (res) => {
      toast.success(res.data?.message || t("Đã tính tổng kết {0} cho lớp!", semester));
      qc.invalidateQueries({ queryKey: ["homeroom-students-full", homeroom?._id] });
      qc.invalidateQueries({ queryKey: ["homeroom-student-profiles", homeroom?._id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  if (loadingHr) {
    return (
      <Card>
        <TableSkeleton rows={5} cols={5} />
      </Card>
    );
  }

  if (!homeroom) {
    return (
      <EmptyState
        icon={<School className="h-6 w-6" />}
        title={t("Bạn chưa được phân công làm Giáo viên Chủ nhiệm")}
        description={t("Trang này dành cho Giáo viên Chủ nhiệm quản lý sĩ số, đánh giá hạnh kiểm và tính điểm tổng kết học kỳ.")}
      />
    );
  }

  const students = studentsConductsRes?.students ?? [];
  const summaryMap = new Map(
    (classStudentProfiles?.data ?? []).map((stu) => [stu._id, stu.summarys ?? []])
  );
  const conductSemesterFilter = semester === "CN" ? "HKII" : semester;
  const conductOptions = activeConducts.filter(
    (c) => c.semester === conductSemesterFilter
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Lớp Chủ nhiệm {0}", homeroom.className)}
        description={t("Năm học {0} • Sĩ số {1} học sinh", homeroom.schoolYear, homeroom.students?.length ?? students.length)}
        badge={<Badge variant="success">{t("GVCN")}</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={semester}
              onChange={(e) => setSemester(e.target.value as Semester)}
              className="h-9 w-44 text-xs"
            >
              {SEMESTERS.map((s) => (
                <option key={s.value} value={s.value}>
                  {t(s.label)}
                </option>
              ))}
            </Select>
            <Button
              variant="accent"
              size="sm"
              loading={calcSemesterMutation.isPending}
              onClick={() => calcSemesterMutation.mutate()}
            >
              <Calculator className="h-4 w-4" />{t("Tính tổng kết") + " "}{semester}
            </Button>
          </div>
        }
      />

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("Danh sách học sinh, Hạnh kiểm & Xếp loại (")}{semester})</CardTitle>
            <CardDescription>{t("Chọn hạnh kiểm cho từng học sinh rồi bấm Tính tổng kết để chốt GPA và học lực")}{semester === "CN"
                ? t(" (Tổng kết Cả năm sử dụng hạnh kiểm HKII và GPA HKI/HKII)")
                : ""}
            </CardDescription>
          </div>
        </CardHeader>

        {loadingStudents ? (
          <TableSkeleton rows={6} cols={6} />
        ) : students.length === 0 ? (
          <div className="p-6">
            <EmptyState title={t("Lớp chưa có học sinh")} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold uppercase text-ps-muted">
                <tr>
                  <th className="px-5 py-3.5">{t("Mã HS")}</th>
                  <th className="px-5 py-3.5">{t("Họ và tên")}</th>
                  <th className="px-5 py-3.5">{t("Giới tính")}</th>
                  <th className="px-5 py-3.5">GPA ({semester})</th>
                  <th className="px-5 py-3.5">{t("Học lực")}</th>
                  <th className="px-5 py-3.5">{t("Hạnh kiểm (")}{conductSemesterFilter})</th>
                  <th className="px-5 py-3.5 text-right">{t("Chi tiết")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ps-divider">
                {students.map((st) => {
                  const summaryList = summaryMap.get(st._id) ?? [];
                  const sum = summaryList.find((x) => x.semester === semester);
                  const currentConduct = (st.conducts || []).find(
                    (c) => c.conductSetting?.semester === conductSemesterFilter
                  );
                  const currentConductId =
                    currentConduct?.conductSetting?._id || "";

                  return (
                    <tr key={st._id} className="hover:bg-ps-hover">
                      <td className="px-5 py-3 font-mono text-xs font-bold text-ps-link">
                        {st.studentCode}
                      </td>
                      <td className="px-5 py-3 font-semibold text-ps-text">
                        {st.fullName}
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant={st.gender === "Nam" ? "navy" : "cyan"}>
                          {t(st.gender)}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 font-bold tabular-nums text-ps-link">
                        {formatScore(sum?.gpa)}
                      </td>
                      <td className="px-5 py-3">
                        <AcademicBadge ability={sum?.academicAbility} />
                      </td>
                      <td className="px-5 py-3">
                        <Select
                          value={currentConductId}
                          onChange={(e) => {
                            if (e.target.value) {
                              conductMutation.mutate({
                                studentId: st._id,
                                conductId: e.target.value,
                              });
                            }
                          }}
                          className="h-8.5 w-44 text-xs"
                        >
                          <option value="">{t("-- Đánh giá --")}</option>
                          {conductOptions.map((opt) => (
                            <option key={opt._id} value={opt._id}>
                              {opt.displayName}
                            </option>
                          ))}
                        </Select>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => setViewingStudentId(st._id)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          {t("Hồ sơ")}
                          </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Student Quick Profile Modal */}
      <Modal
        open={Boolean(viewingStudentId)}
        onClose={() => setViewingStudentId(null)}
        title={detailStudent?.fullName || t("Hồ sơ học sinh")}
        description={
          detailStudent ? t("Mã học sinh: {0}", detailStudent.studentCode) : undefined
        }
        size="md"
      >
        {detailStudent ? (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-ps-subtle p-3">
                <p className="text-xs text-ps-dim">{t("Ngày sinh")}</p>
                <p className="font-semibold text-ps-text">
                  {formatDate(detailStudent.dob, locale)}
                </p>
              </div>
              <div className="rounded-lg bg-ps-subtle p-3">
                <p className="text-xs text-ps-dim">{t("Số điện thoại")}</p>
                <p className="font-semibold text-ps-text">
                  {detailStudent.phone || "—"}
                </p>
              </div>
              <div className="rounded-lg bg-ps-subtle p-3">
                <p className="text-xs text-ps-dim">Email</p>
                <p className="font-semibold text-ps-text">
                  {detailStudent.email || "—"}
                </p>
              </div>
              <div className="rounded-lg bg-ps-subtle p-3">
                <p className="text-xs text-ps-dim">{t("Địa chỉ")}</p>
                <p className="font-semibold text-ps-text">
                  {detailStudent.address || "—"}
                </p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase text-ps-muted">{t("Tổng kết các học kỳ")}</p>
              {detailStudent.summarys?.length ? (
                <div className="grid grid-cols-3 gap-2">
                  {detailStudent.summarys.map((s, i) => (
                    <div
                      key={s._id || i}
                      className="rounded-lg border border-ps-border p-3 text-center"
                    >
                      <Badge variant="navy">{s.semester}</Badge>
                      <p className="mt-1.5 font-heading text-xl font-bold text-ps-link tabular-nums">
                        {formatScore(s.gpa)}
                      </p>
                      <div className="mt-1">
                        <AcademicBadge ability={s.academicAbility} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ps-dim">{t("Chưa có dữ liệu tổng kết.")}</p>
              )}
            </div>
          </div>
        ) : (
          <TableSkeleton rows={3} cols={2} />
        )}
      </Modal>
    </div>
  );
}
