"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Move, Sparkles } from "lucide-react";
import { toast } from "sonner";
import {
  TimetableGrid,
  type DropTargetSlot,
} from "@/components/features/timetable-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader, TableSkeleton } from "@/components/ui/data-helpers";
import { FormField, Input, Select } from "@/components/ui/input";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { classService } from "@/services/class.service";
import { subjectService } from "@/services/subject.service";
import { teacherService } from "@/services/teacher.service";
import { timetableService } from "@/services/timetable.service";
import { DAYS_OF_WEEK, getErrorMessage } from "@/lib/utils";
import type { TimetableLesson } from "@/types/domain";

function extractId(val?: string | { _id: string } | null): string {
  if (!val) return "";
  return typeof val === "object" ? val._id : String(val);
}

function dayLabel(dayKey: string): string {
  return DAYS_OF_WEEK.find((d) => d.key === dayKey)?.label || dayKey;
}

export default function AdminTimetablePage() {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [selectedClassId, setSelectedClassId] = useState("");
  const [includeAfternoon, setIncludeAfternoon] = useState(false);

  const [editingLesson, setEditingLesson] = useState<TimetableLesson | null>(null);
  const [deletingLesson, setDeletingLesson] = useState<TimetableLesson | null>(null);
  const [editForm, setEditForm] = useState({
    dayOfWeek: "Monday",
    lesson: "1",
    subjectId: "",
    teacherId: "",
  });

  const { data: classOptions = [] } = useQuery({
    queryKey: ["classes-all-ids"],
    queryFn: () => classService.getAllIds(),
  });

  const { data: subjectsRes } = useQuery({
    queryKey: ["subjects-all"],
    queryFn: () => subjectService.getAll({ limit: 100, offset: 0 }),
  });

  const { data: teacherOptions = [] } = useQuery({
    queryKey: ["teachers-select-list"],
    queryFn: () => teacherService.getSelectList(),
  });

  const { data: timetable, isLoading } = useQuery({
    queryKey: ["timetable-class", selectedClassId],
    queryFn: () => timetableService.getByClass(selectedClassId),
    enabled: Boolean(selectedClassId),
    retry: false,
  });

  const { data: teacherAvailability } = useQuery({
    queryKey: ["teacher-conflict-check", editForm.teacherId],
    queryFn: () => timetableService.checkTeacherAvailability(editForm.teacherId),
    enabled: Boolean(editingLesson && editForm.teacherId),
  });

  const hasTeacherConflict = Boolean(
    teacherAvailability?.conflicts?.some(
      (c) =>
        c.dayOfWeek === editForm.dayOfWeek &&
        c.lesson === Number(editForm.lesson) &&
        !(
          editingLesson &&
          editingLesson.dayOfWeek === editForm.dayOfWeek &&
          editingLesson.lesson === Number(editForm.lesson) &&
          extractId(editingLesson.teacherId) === editForm.teacherId
        )
    )
  );

  const generateMutation = useMutation({
    mutationFn: () =>
      timetableService.generate({
        classId: selectedClassId,
        includeAfternoon,
      }),
    onSuccess: (res) => {
      toast.success(
        res.data?.message || res.message || t("Sinh thời khóa biểu tự động thành công!")
      );
      qc.invalidateQueries({ queryKey: ["timetable-class", selectedClassId] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Không thể sinh thời khóa biểu"))),
  });

  const updateLessonMutation = useMutation({
    mutationFn: () => {
      if (!timetable || !editingLesson?._id) {
        throw new Error(t("Thiếu thông tin tiết học"));
      }
      return timetableService.updateLesson(timetable._id, editingLesson._id, {
        dayOfWeek: editForm.dayOfWeek,
        lesson: Number(editForm.lesson),
        subjectId: editForm.subjectId,
        teacherId: editForm.teacherId,
      });
    },
    onSuccess: (res) => {
      toast.success(res?.message || t("Cập nhật tiết học thành công!"));
      setEditingLesson(null);
      qc.invalidateQueries({ queryKey: ["timetable-class", selectedClassId] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  /**
   * Drag-and-drop move or swap lesson mutation:
   * - Target slot empty: single PATCH `/timetable/:timetableId/lesson/:lessonId`.
   * - Target slot occupied: 3-step swap via temporary slot (Saturday, lesson 99) with
   *   automatic rollback if BE rejects either lesson due to teacher conflict.
   */
  const dragMoveMutation = useMutation({
    mutationFn: async ({
      source,
      target,
    }: {
      source: TimetableLesson;
      target: DropTargetSlot;
    }) => {
      if (!timetable?._id || !source._id) {
        throw new Error(t("Không tìm thấy mã thời khóa biểu hoặc tiết học"));
      }

      const sourceSubjectId = extractId(source.subjectId);
      const sourceTeacherId = extractId(source.teacherId);

      // Case 1: Move to empty slot
      if (!target.existingLesson) {
        const res = await timetableService.updateLesson(timetable._id, source._id, {
          dayOfWeek: target.dayOfWeek,
          lesson: target.lesson,
          subjectId: sourceSubjectId,
          teacherId: sourceTeacherId,
        });
        return {
          mode: "move" as const,
          message:
            res?.message ||
            t("Đã chuyển tiết sang {0} - Tiết {1}", t(dayLabel(target.dayOfWeek)), target.lesson),
        };
      }

      // Case 2: Swap source <-> target.existingLesson with safe rollback
      const targetLesson = target.existingLesson;
      if (!targetLesson._id) {
        throw new Error(t("Không tìm thấy ID tiết học đích để hoán đổi"));
      }

      const targetSubjectId = extractId(targetLesson.subjectId);
      const targetTeacherId = extractId(targetLesson.teacherId);
      const tempSlot = { dayOfWeek: "Saturday", lesson: 99 };

      // Step 1: Move source to temporary unused slot
      await timetableService.updateLesson(timetable._id, source._id, {
        dayOfWeek: tempSlot.dayOfWeek,
        lesson: tempSlot.lesson,
        subjectId: sourceSubjectId,
        teacherId: sourceTeacherId,
      });

      // Step 2: Move target into source's original slot
      try {
        await timetableService.updateLesson(timetable._id, targetLesson._id, {
          dayOfWeek: source.dayOfWeek,
          lesson: Number(source.lesson),
          subjectId: targetSubjectId,
          teacherId: targetTeacherId,
        });
      } catch (err) {
        // Rollback Step 1
        await timetableService
          .updateLesson(timetable._id, source._id, {
            dayOfWeek: source.dayOfWeek,
            lesson: Number(source.lesson),
            subjectId: sourceSubjectId,
            teacherId: sourceTeacherId,
          })
          .catch(() => {});
        throw err;
      }

      // Step 3: Move source from temp slot into target's original slot
      try {
        await timetableService.updateLesson(timetable._id, source._id, {
          dayOfWeek: target.dayOfWeek,
          lesson: target.lesson,
          subjectId: sourceSubjectId,
          teacherId: sourceTeacherId,
        });
      } catch (err) {
        // Rollback Step 2 & Step 1
        await timetableService
          .updateLesson(timetable._id, targetLesson._id, {
            dayOfWeek: target.dayOfWeek,
            lesson: target.lesson,
            subjectId: targetSubjectId,
            teacherId: targetTeacherId,
          })
          .catch(() => {});
        await timetableService
          .updateLesson(timetable._id, source._id, {
            dayOfWeek: source.dayOfWeek,
            lesson: Number(source.lesson),
            subjectId: sourceSubjectId,
            teacherId: sourceTeacherId,
          })
          .catch(() => {});
        throw err;
      }

      return {
        mode: "swap" as const,
        message: t("Đã hoán đổi tiết {0} (Tiết {1}) ↔ {2} (Tiết {3}) thành công!", t(dayLabel(source.dayOfWeek)), source.lesson, t(dayLabel(target.dayOfWeek)), target.lesson),
      };
    },
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ["timetable-class", selectedClassId] });
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, t("Không thể đổi vị trí tiết học")));
      qc.invalidateQueries({ queryKey: ["timetable-class", selectedClassId] });
    },
  });

  const deleteSlotMutation = useMutation({
    mutationFn: () => {
      if (!timetable || !deletingLesson) throw new Error(t("Thiếu thông tin tiết học"));
      return timetableService.deleteSlot(timetable._id, {
        dayOfWeek: deletingLesson.dayOfWeek,
        lesson: deletingLesson.lesson,
      });
    },
    onSuccess: () => {
      toast.success(t("Đã xóa tiết học khỏi thời khóa biểu!"));
      setDeletingLesson(null);
      qc.invalidateQueries({ queryKey: ["timetable-class", selectedClassId] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const openEditLesson = (slot: TimetableLesson) => {
    setEditingLesson(slot);
    setEditForm({
      dayOfWeek: slot.dayOfWeek,
      lesson: String(slot.lesson),
      subjectId: extractId(slot.subjectId),
      teacherId: extractId(slot.teacherId),
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Quản lý Thời khóa biểu")}
        description={t("Sinh thời khóa biểu tự động cho từng lớp, kéo thả trực tiếp để di chuyển/hoán đổi tiết hoặc chỉnh sửa từng tiết.")}
        badge={<Badge variant="cyan">{t("Thứ 2 – Thứ 7 • Kéo thả")}</Badge>}
      />

      <Card>
        <CardContent className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-1 flex-wrap items-end gap-4">
            <FormField label={t("Chọn Lớp học")} className="w-64">
              <Select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
              >
                <option value="">{t("-- Chọn lớp để xem TKB --")}</option>
                {classOptions.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.className} {c.schoolYear ? `(${c.schoolYear})` : ""}
                  </option>
                ))}
              </Select>
            </FormField>

            <label className="mb-2 flex cursor-pointer items-center gap-2 text-xs font-semibold text-ps-text">
              <input
                type="checkbox"
                checked={includeAfternoon}
                onChange={(e) => setIncludeAfternoon(e.target.checked)}
              />{t("Bao gồm ca Chiều (Tiết 6–9)")}</label>
          </div>

          <Button
            variant="accent"
            size="md"
            disabled={!selectedClassId}
            loading={generateMutation.isPending}
            onClick={() => generateMutation.mutate()}
          >
            <Sparkles className="h-4 w-4" />
            {t("Sinh TKB tự động")}
            </Button>
        </CardContent>
      </Card>

      {timetable && (timetable.timetable?.length ?? 0) > 0 && (
        <div className="flex items-center gap-2.5 rounded-xl border border-ps-info-border bg-ps-info-tint px-4 py-2.5 text-xs text-ps-link">
          <Move className="h-4 w-4 shrink-0 text-[#1668E3] dark:text-[#60A5FA]" />
          <span>
            <strong>{t("Kéo thả trực tiếp:")}</strong>{" " + t("Giữ chuột kéo một môn học thả vào")}{" "}
            <strong>{t("tiết trống")}</strong>{" " + t("để di chuyển, hoặc thả đè lên")}{" "}
            <strong>{t("môn khác")}</strong>{" " + t("để hoán đổi vị trí. Hệ thống tự kiểm tra trùng lịch giáo viên với Backend.")}</span>
        </div>
      )}

      {isLoading ? (
        <Card>
          <TableSkeleton rows={5} cols={6} />
        </Card>
      ) : (
        <TimetableGrid
          lessons={timetable?.timetable ?? []}
          editable={Boolean(timetable)}
          draggable={Boolean(timetable)}
          isUpdating={dragMoveMutation.isPending}
          showAfternoon={includeAfternoon}
          onEditLesson={openEditLesson}
          onDeleteLesson={(slot) => setDeletingLesson(slot)}
          onMoveLesson={(source, target) =>
            dragMoveMutation.mutate({ source, target })
          }
        />
      )}

      {/* Edit Single Lesson Modal */}
      <Modal
        open={Boolean(editingLesson)}
        onClose={() => setEditingLesson(null)}
        title={t("Chỉnh sửa tiết học")}
        description={t("Hệ thống tự động kiểm tra xung đột lịch dạy của giáo viên khi cập nhật.")}
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateLessonMutation.mutate();
          }}
          className="space-y-4"
        >
          <FormField label={t("Ngày trong tuần")} required>
            <Select
              value={editForm.dayOfWeek}
              onChange={(e) =>
                setEditForm({ ...editForm, dayOfWeek: e.target.value })
              }
            >
              {DAYS_OF_WEEK.map((d) => (
                <option key={d.key} value={d.key}>
                  {t(d.label)}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={t("Tiết học (1–9)")} required>
            <Input
              type="number"
              min={1}
              max={9}
              value={editForm.lesson}
              onChange={(e) => setEditForm({ ...editForm, lesson: e.target.value })}
              required
            />
          </FormField>
          <FormField label={t("Môn học")} required>
            <Select
              value={editForm.subjectId}
              onChange={(e) =>
                setEditForm({ ...editForm, subjectId: e.target.value })
              }
              required
            >
              <option value="">{t("-- Chọn môn --")}</option>
              {(subjectsRes?.data ?? []).map((s) => (
                <option key={s._id} value={s._id}>
                  {s.subjectName}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={t("Giáo viên phụ trách")} required>
            <Select
              value={editForm.teacherId}
              onChange={(e) =>
                setEditForm({ ...editForm, teacherId: e.target.value })
              }
              required
            >
              <option value="">{t("-- Chọn giáo viên --")}</option>
              {teacherOptions.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.fullName} ({t.teacherCode})
                </option>
              ))}
            </Select>
          </FormField>
          {teacherAvailability && (
            <div
              className={
                hasTeacherConflict
                  ? "flex items-start gap-2 rounded-lg border border-ps-danger-border bg-ps-danger-tint px-3 py-2 text-xs text-ps-danger-text"
                  : "rounded-lg border border-ps-info-border bg-ps-info-tint px-3 py-2 text-xs text-ps-link"
              }
            >
              {hasTeacherConflict && (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              <span>
                {hasTeacherConflict
                  ? t("Cảnh báo trùng lịch: GV {0} đã có tiết dạy vào vị trí này!", teacherAvailability.teacherName)
                  : t("GV {0} hiện đang dạy {1} tiết/tuần và trống ở tiết này.", teacherAvailability.teacherName, teacherAvailability.totalBusySlots)}
              </span>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditingLesson(null)}>{t("Hủy")}</Button>
            <Button
              type="submit"
              variant="primary"
              loading={updateLessonMutation.isPending}
            >{t("Lưu thay đổi")}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingLesson)}
        onClose={() => setDeletingLesson(null)}
        onConfirm={() => deleteSlotMutation.mutate()}
        title={t("Xóa tiết học")}
        description={t("Xác nhận xóa Tiết {0} ({1}) khỏi thời khóa biểu?", deletingLesson?.lesson, deletingLesson?.dayOfWeek)}
        confirmLabel={t("Xóa tiết")}
        loading={deleteSlotMutation.isPending}
      />
    </div>
  );
}
