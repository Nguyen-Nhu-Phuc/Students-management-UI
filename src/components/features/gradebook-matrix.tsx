"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ClipboardList,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState, TableSkeleton } from "@/components/ui/data-helpers";
import { FormField, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { classService } from "@/services/class.service";
import { scoreSettingService } from "@/services/settings.service";
import { studentService } from "@/services/student.service";
import { cn, getErrorMessage } from "@/lib/utils";
import type { Semester } from "@/types/domain";

interface GradebookMatrixProps {
  classOptions: { _id: string; className: string; schoolYear?: string }[];
  subjectOptions: { _id: string; subjectName: string; subjectCode?: string }[];
  defaultClassId?: string;
  defaultSubjectId?: string;
}

export function GradebookMatrix({
  classOptions,
  subjectOptions,
  defaultClassId = "",
  defaultSubjectId = "",
}: GradebookMatrixProps) {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [classId, setClassId] = useState(defaultClassId);
  const [subjectId, setSubjectId] = useState(defaultSubjectId);
  const [semesterFilter, setSemesterFilter] = useState<Semester | "ALL">("HKI");

  // Map of `${studentId}::${scoreId}` -> edited string value
  const [draftScores, setDraftScores] = useState<Record<string, string>>({});
  const [addColOpen, setAddColOpen] = useState(false);
  const [newColScoreTypeId, setNewColScoreTypeId] = useState("");

  const {
    data: sheet,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["gradebook-sheet", classId, subjectId],
    queryFn: () => classService.getStudentsWithScoresBySubject(classId, subjectId),
    enabled: Boolean(classId && subjectId),
    retry: false,
  });

  const syncMutation = useMutation({
    mutationFn: () => scoreSettingService.syncForClass(classId, subjectId),
    onSuccess: () => {
      toast.success(t("Đã đồng bộ các cột điểm chuẩn cho cả lớp!"));
      setDraftScores({});
      qc.invalidateQueries({ queryKey: ["gradebook-sheet", classId, subjectId] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const addColClassMutation = useMutation({
    mutationFn: () =>
      studentService.addScoreColumnForClass({
        classId,
        subjectId,
        scoreTypeId: newColScoreTypeId,
      }),
    onSuccess: () => {
      toast.success(t("Đã thêm cột điểm mới cho toàn bộ học sinh trong lớp!"));
      setAddColOpen(false);
      setNewColScoreTypeId("");
      qc.invalidateQueries({ queryKey: ["gradebook-sheet", classId, subjectId] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const addColStudentMutation = useMutation({
    mutationFn: ({ studentId, scoreTypeId }: { studentId: string; scoreTypeId: string }) =>
      studentService.addScoreColumn({ studentId, subjectId, scoreTypeId }),
    onSuccess: () => {
      toast.success(t("Đã thêm cột điểm cho học sinh!"));
      qc.invalidateQueries({ queryKey: ["gradebook-sheet", classId, subjectId] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const removeColMutation = useMutation({
    mutationFn: ({ studentId, scoreId }: { studentId: string; scoreId: string }) =>
      studentService.removeScoreColumn(studentId, scoreId),
    onSuccess: () => {
      toast.success(t("Đã xóa cột điểm!"));
      qc.invalidateQueries({ queryKey: ["gradebook-sheet", classId, subjectId] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const saveAllMutation = useMutation({
    mutationFn: async () => {
      const payload: { studentId: string; scoreId: string; score: number | null }[] = [];
      for (const [key, raw] of Object.entries(draftScores)) {
        const [studentId, scoreId] = key.split("::");
        if (raw.trim() === "") {
          payload.push({ studentId, scoreId, score: null });
        } else {
          const num = Number(raw);
          if (Number.isNaN(num) || num < 0 || num > 10) {
            throw new Error(t("Điểm \"{0}\" không hợp lệ (chỉ từ 0 đến 10).", raw));
          }
          payload.push({ studentId, scoreId, score: num });
        }
      }
      if (payload.length === 0) return null;
      return studentService.inputScoresMultiple(payload);
    },
    onSuccess: (res) => {
      if (!res) return;
      toast.success(res.message || t("Đã lưu điểm thành công!"));
      setDraftScores({});
      qc.invalidateQueries({ queryKey: ["gradebook-sheet", classId, subjectId] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Không thể lưu điểm"))),
  });

  const visibleScoreTypes = useMemo(() => {
    if (!sheet) return [];
    return semesterFilter === "ALL"
      ? sheet.scoreTypes
      : sheet.scoreTypes.filter((st) => st.semester === semesterFilter);
  }, [sheet, semesterFilter]);

  const dirtyCount = Object.keys(draftScores).length;

  return (
    <div className="space-y-5">
      {/* Selector & Toolbar */}
      <Card>
        <CardContent className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            <FormField label={t("Chọn Lớp học")}>
              <Select
                value={classId}
                onChange={(e) => {
                  setClassId(e.target.value);
                  setDraftScores({});
                }}
              >
                <option value="">{t("-- Chọn lớp --")}</option>
                {classOptions.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.className} {c.schoolYear ? `(${c.schoolYear})` : ""}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label={t("Chọn Môn học")}>
              <Select
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setDraftScores({});
                }}
              >
                <option value="">{t("-- Chọn môn --")}</option>
                {subjectOptions.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.subjectName} {s.subjectCode ? `(${s.subjectCode})` : ""}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label={t("Lọc Học kỳ")}>
              <Select
                value={semesterFilter}
                onChange={(e) =>
                  setSemesterFilter(e.target.value as Semester | "ALL")
                }
              >
                <option value="HKI">{t("Học kỳ I (HKI)")}</option>
                <option value="HKII">{t("Học kỳ II (HKII)")}</option>
                <option value="CN">{t("Cả năm (CN)")}</option>
                <option value="ALL">{t("Tất cả học kỳ")}</option>
              </Select>
            </FormField>
          </div>

          {classId && subjectId && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                loading={syncMutation.isPending}
                onClick={() => syncMutation.mutate()}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t("Đồng bộ cột điểm")}
                </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setAddColOpen(true)}
                disabled={!sheet}
              >
                <Plus className="h-3.5 w-3.5" />
                {t("Thêm cột điểm lớp")}
                </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={dirtyCount === 0}
                loading={saveAllMutation.isPending}
                onClick={() => saveAllMutation.mutate()}
              >
                <Save className="h-3.5 w-3.5" />{t("Lưu điểm") + " "}{dirtyCount > 0 ? `(${dirtyCount})` : ""}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Spreadsheet Area */}
      {!classId || !subjectId ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title={t("Chọn Lớp học và Môn học để mở Sổ điểm")}
          description={t("Sổ điểm điện tử PowerSchool hỗ trợ nhập điểm trực tiếp trên lưới, thêm cột điểm cho cả lớp và lưu hàng loạt.")}
        />
      ) : isLoading ? (
        <Card>
          <TableSkeleton rows={6} cols={6} />
        </Card>
      ) : error ? (
        <Card className="p-6">
          <EmptyState
            title={t("Không thể tải bảng điểm")}
            description={getErrorMessage(
              error,
              t("Kiểm tra xem môn học này đã được phân công giảng dạy cho lớp hay chưa.")
            )}
            action={
              <Button variant="outline" size="sm" onClick={() => refetch()}>{t("Thử lại")}</Button>
            }
          />
        </Card>
      ) : sheet ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t("Sổ điểm Lớp") + " "}{sheet.className}{" " + t("— Môn") + " "}{sheet.subject.subjectName}
              </CardTitle>
              <CardDescription>{t("Năm học") + " "}{sheet.schoolYear}{" " + t("• Sĩ số") + " "}{sheet.totalStudents}{" " + t("học sinh • Nhập thang điểm 0–10 và bấm Lưu điểm.")}</CardDescription>
            </div>
            {dirtyCount > 0 && (
              <Badge variant="warning">{t("Có") + " "}{dirtyCount}{" " + t("ô chưa lưu")}</Badge>
            )}
          </CardHeader>

          {sheet.students.length === 0 ? (
            <div className="p-6">
              <EmptyState title={t("Lớp chưa có học sinh nào")} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold text-ps-text">
                  <tr>
                    <th className="sticky left-0 z-10 bg-ps-subtle px-4 py-3.5 w-24">{t("Mã HS")}</th>
                    <th className="sticky left-24 z-10 bg-ps-subtle border-r border-ps-border px-4 py-3.5 min-w-[180px]">{t("Họ và tên")}</th>
                    {visibleScoreTypes.map((st) => (
                      <th
                        key={st.scoreTypeId}
                        className="min-w-[155px] border-r border-ps-divider px-3 py-3 text-center last:border-r-0"
                      >
                        <p className="font-bold text-ps-link">{st.displayName}</p>
                        <p className="mt-0.5 text-[10.5px] font-medium text-ps-dim">{t("Hệ số") + " "}{st.coefficient} • {st.semester}
                        </p>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ps-divider">
                  {sheet.students.map((stu) => (
                    <tr key={stu.studentId} className="hover:bg-ps-subtle">
                      <td className="sticky left-0 z-10 bg-ps-surface px-4 py-3 font-mono text-xs font-bold text-ps-link">
                        {stu.studentCode}
                      </td>
                      <td className="sticky left-24 z-10 bg-ps-surface border-r border-ps-border px-4 py-3 font-semibold text-ps-text">
                        {stu.fullName}
                      </td>

                      {visibleScoreTypes.map((st) => {
                        const cells = stu.scores.filter(
                          (sc) => sc.scoreTypeId === st.scoreTypeId
                        );

                        return (
                          <td
                            key={st.scoreTypeId}
                            className="border-r border-ps-divider px-2.5 py-2.5 align-middle last:border-r-0"
                          >
                            {cells.length === 0 ? (
                              <div className="text-center text-xs text-ps-dim">{t("Chưa đồng bộ")}</div>
                            ) : (
                              <div className="flex flex-wrap items-center justify-center gap-1.5">
                                {cells.map((cell) => {
                                  const key = `${stu.studentId}::${cell.scoreId}`;
                                  const isDirty = key in draftScores;
                                  const value = isDirty
                                    ? draftScores[key]
                                    : cell.score !== null && cell.score !== undefined
                                    ? String(cell.score)
                                    : "";

                                  return (
                                    <div
                                      key={cell.scoreId}
                                      className="group relative inline-flex items-center"
                                    >
                                      <input
                                        type="number"
                                        step="0.25"
                                        min="0"
                                        max="10"
                                        value={value}
                                        placeholder="—"
                                        onChange={(e) =>
                                          setDraftScores((prev) => ({
                                            ...prev,
                                            [key]: e.target.value,
                                          }))
                                        }
                                        className={cn(
                                          "h-8.5 w-16 rounded-md border px-2 text-center text-xs font-bold tabular-nums transition-colors focus:border-[#1668E3] focus:outline-none focus:ring-2 focus:ring-[#1668E3]/20",
                                          isDirty
                                            ? "border-amber-400 bg-ps-warning-tint text-ps-text"
                                            : "border-ps-outline bg-ps-surface text-ps-text"
                                        )}
                                      />
                                      {cells.length > 1 && (
                                        <button
                                          type="button"
                                          title={t("Xóa cột điểm này")}
                                          onClick={() =>
                                            removeColMutation.mutate({
                                              studentId: stu.studentId,
                                              scoreId: cell.scoreId,
                                            })
                                          }
                                          className="ml-0.5 hidden rounded p-0.5 text-ps-danger-text hover:bg-ps-danger-tint group-hover:inline-flex cursor-pointer"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                                <button
                                  type="button"
                                  title={t("Thêm cột điểm cho học sinh này")}
                                  onClick={() =>
                                    addColStudentMutation.mutate({
                                      studentId: stu.studentId,
                                      scoreTypeId: st.scoreTypeId,
                                    })
                                  }
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-dashed border-ps-outline text-ps-muted hover:border-[#1668E3] hover:bg-ps-info-tint hover:text-ps-link cursor-pointer"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : null}

      {/* Add Score Column for Class Modal */}
      <Modal
        open={addColOpen}
        onClose={() => setAddColOpen(false)}
        title={t("Thêm cột điểm cho toàn lớp")}
        description={t("Tạo thêm một cột đầu điểm mới cho tất cả học sinh trong lớp ở môn học đang chọn.")}
        size="sm"
      >
        <div className="space-y-4">
          <FormField label={t("Chọn loại điểm")} required>
            <Select
              value={newColScoreTypeId}
              onChange={(e) => setNewColScoreTypeId(e.target.value)}
            >
              <option value="">{t("-- Chọn loại điểm --")}</option>
              {(sheet?.scoreTypes ?? []).map((st) => (
                <option key={st.scoreTypeId} value={st.scoreTypeId}>
                  {st.displayName}{" " + t("(Hệ số") + " "}{st.coefficient} • {st.semester})
                </option>
              ))}
            </Select>
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAddColOpen(false)}>{t("Hủy")}</Button>
            <Button
              variant="primary"
              disabled={!newColScoreTypeId}
              loading={addColClassMutation.isPending}
              onClick={() => addColClassMutation.mutate()}
            >{t("Thêm cột điểm")}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
