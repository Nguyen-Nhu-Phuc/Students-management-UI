"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import {
  ArrowLeftRight,
  Calendar,
  Edit3,
  GripVertical,
  Loader2,
  Trash2,
} from "lucide-react";
import { DAYS_OF_WEEK, cn } from "@/lib/utils";
import type { TimetableLesson } from "@/types/domain";

const SUBJECT_PALETTE = [
  "border-sky-200 bg-sky-50/90 text-sky-950 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-100",
  "border-indigo-200 bg-indigo-50/90 text-indigo-950 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-100",
  "border-ps-success-border bg-ps-success-tint/90 text-ps-success",
  "border-ps-warning-border bg-ps-warning-tint/90 text-ps-warning",
  "border-cyan-200 bg-cyan-50/90 text-cyan-950 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-100",
  "border-violet-200 bg-violet-50/90 text-violet-950 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-100",
  "border-ps-danger-border bg-ps-danger-tint/90 text-ps-danger-text",
  "border-teal-200 bg-teal-50/90 text-teal-950 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-100",
];

function colorForSubject(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % SUBJECT_PALETTE.length;
  }
  return SUBJECT_PALETTE[Math.abs(hash) % SUBJECT_PALETTE.length];
}

const JS_DAY_TO_KEY: Record<number, string> = {
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
};

export interface DropTargetSlot {
  dayOfWeek: string;
  lesson: number;
  existingLesson?: TimetableLesson;
}

interface TimetableGridProps {
  lessons: TimetableLesson[];
  editable?: boolean;
  draggable?: boolean;
  isUpdating?: boolean;
  showAfternoon?: boolean;
  highlightToday?: boolean;
  showClassLabel?: boolean;
  onEditLesson?: (lesson: TimetableLesson) => void;
  onDeleteLesson?: (lesson: TimetableLesson) => void;
  onMoveLesson?: (source: TimetableLesson, target: DropTargetSlot) => void;
}

export function TimetableGrid({
  lessons,
  editable = false,
  draggable = false,
  isUpdating = false,
  showAfternoon = false,
  highlightToday = true,
  showClassLabel = false,
  onEditLesson,
  onDeleteLesson,
  onMoveLesson,
}: TimetableGridProps) {
  const { t } = useLanguage();
  const [draggedLesson, setDraggedLesson] = useState<TimetableLesson | null>(null);
  const [hoverSlotKey, setHoverSlotKey] = useState<string | null>(null);

  const maxLesson = Math.max(
    showAfternoon ? 9 : 5,
    ...lessons.map((l) => Number(l.lesson) || 0)
  );
  const periods = Array.from(
    { length: maxLesson > 5 ? Math.max(9, maxLesson) : 5 },
    (_, i) => i + 1
  );
  const todayKey = highlightToday ? JS_DAY_TO_KEY[new Date().getDay()] : null;

  const slotMap = new Map<string, TimetableLesson>();
  lessons.forEach((item) => {
    slotMap.set(`${item.dayOfWeek}-${item.lesson}`, item);
  });

  const canDrag = draggable && Boolean(onMoveLesson) && !isUpdating;

  const handleDragStart = (e: React.DragEvent, slot: TimetableLesson) => {
    if (!canDrag) return;
    setDraggedLesson(slot);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData(
      "text/plain",
      JSON.stringify({
        lessonId: slot._id,
        dayOfWeek: slot.dayOfWeek,
        lesson: slot.lesson,
      })
    );
  };

  const handleDragEnd = () => {
    setDraggedLesson(null);
    setHoverSlotKey(null);
  };

  const handleDragOver = (e: React.DragEvent, slotKey: string) => {
    if (!canDrag || !draggedLesson) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (hoverSlotKey !== slotKey) {
      setHoverSlotKey(slotKey);
    }
  };

  const handleDrop = (
    e: React.DragEvent,
    dayOfWeek: string,
    lesson: number,
    existingLesson?: TimetableLesson
  ) => {
    e.preventDefault();
    if (!canDrag || !draggedLesson || !onMoveLesson) {
      handleDragEnd();
      return;
    }

    const isSameSlot =
      draggedLesson.dayOfWeek === dayOfWeek &&
      Number(draggedLesson.lesson) === Number(lesson);

    if (!isSameSlot) {
      onMoveLesson(draggedLesson, { dayOfWeek, lesson, existingLesson });
    }

    handleDragEnd();
  };

  if (lessons.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-ps-outline bg-ps-subtle py-14 text-center">
        <Calendar className="h-9 w-9 text-[#1668E3] dark:text-[#60A5FA]" />
        <p className="mt-3 font-heading text-sm font-bold text-ps-text">{t("Chưa có dữ liệu thời khóa biểu")}</p>
        <p className="mt-1 text-xs text-ps-muted">{t("Thời khóa biểu sẽ hiển thị dạng lưới Thứ 2 – Thứ 7 khi có lịch học.")}</p>
      </div>
    );
  }

  return (
    <div className="relative overflow-x-auto rounded-xl border border-ps-border bg-ps-surface">
      {isUpdating && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-ps-surface/60 backdrop-blur-[1px]">
          <div className="inline-flex items-center gap-2 rounded-xl border border-ps-info-border bg-ps-surface px-4 py-2.5 text-xs font-bold text-ps-link shadow-md">
            <Loader2 className="h-4 w-4 animate-spin text-[#1668E3]" />
            {t("Đang kiểm tra lịch giáo viên & cập nhật thời khóa biểu...")}
            </div>
        </div>
      )}

      <table className="w-full min-w-[820px] border-collapse text-left">
        <thead>
          <tr className="bg-[#0F1E36] text-white">
            <th className="w-24 border-r border-white/15 px-3 py-3 text-center text-xs font-bold uppercase tracking-wider">{t("Tiết")}</th>
            {DAYS_OF_WEEK.map((day) => {
              const isToday = todayKey === day.key;
              return (
                <th
                  key={day.key}
                  className={cn(
                    "border-r border-white/15 px-3 py-3 text-center text-xs font-bold uppercase tracking-wider last:border-r-0",
                    isToday && "bg-[#162D50] text-[#93C5FD]"
                  )}
                >
                  {t(day.label)}
                  {isToday && (
                    <span className="ml-1.5 inline-block rounded-full bg-[#1668E3] px-1.5 py-0.5 text-[9.5px] font-bold text-white">{t("Hôm nay")}</span>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {periods.map((period) => (
            <React.Fragment key={period}>
              {period === 6 && (
                <tr className="bg-ps-info-tint">
                  <td
                    colSpan={7}
                    className="border-y border-ps-info-border px-4 py-1.5 text-center text-[11px] font-bold uppercase tracking-widest text-ps-link"
                  >{t("Buổi chiều")}</td>
                </tr>
              )}
              <tr className="border-b border-ps-divider last:border-b-0">
                <td className="border-r border-ps-divider bg-ps-subtle px-3 py-3 text-center">
                  <span className="font-heading text-xs font-bold text-ps-text">{t("Tiết") + " "}{period}
                  </span>
                  <p className="text-[10px] text-ps-dim">
                    {period <= 5 ? t("Sáng") : t("Chiều")}
                  </p>
                </td>
                {DAYS_OF_WEEK.map((day) => {
                  const slotKey = `${day.key}-${period}`;
                  const slot = slotMap.get(slotKey);
                  const isToday = todayKey === day.key;
                  const isDraggingThis = Boolean(
                    draggedLesson &&
                      draggedLesson.dayOfWeek === day.key &&
                      Number(draggedLesson.lesson) === period
                  );
                  const isHoverTarget = Boolean(
                    draggedLesson && hoverSlotKey === slotKey && !isDraggingThis
                  );

                  if (!slot) {
                    return (
                      <td
                        key={day.key}
                        onDragOver={(e) => handleDragOver(e, slotKey)}
                        onDragLeave={() => {
                          if (hoverSlotKey === slotKey) setHoverSlotKey(null);
                        }}
                        onDrop={(e) => handleDrop(e, day.key, period)}
                        className={cn(
                          "border-r border-ps-divider p-1.5 align-top last:border-r-0 transition-colors",
                          isToday && "bg-ps-info-tint",
                          isHoverTarget && "bg-ps-info-tint"
                        )}
                      >
                        <div
                          className={cn(
                            "flex h-16 items-center justify-center rounded-lg border border-dashed text-[11px] transition-all",
                            isHoverTarget
                              ? "border-[#1668E3] bg-ps-info-hover/60 font-bold text-ps-link"
                              : draggedLesson
                              ? "border-ps-outline bg-ps-subtle/70 text-ps-dim"
                              : "border-transparent text-slate-300"
                          )}
                        >
                          {isHoverTarget ? t("Thả vào tiết này") : "—"}
                        </div>
                      </td>
                    );
                  }

                  const subjectName =
                    slot.subjectId && typeof slot.subjectId === "object"
                      ? slot.subjectId.subjectName
                      : String(slot.subjectId || t("Môn học"));
                  const teacherName =
                    slot.teacherId && typeof slot.teacherId === "object"
                      ? slot.teacherId.fullName
                      : "";
                  const classLabel =
                    showClassLabel &&
                    "classId" in slot &&
                    typeof (slot as { classId?: { className?: string } }).classId === "object"
                      ? (slot as { classId?: { className?: string } }).classId?.className
                      : "";

                  return (
                    <td
                      key={day.key}
                      onDragOver={(e) => handleDragOver(e, slotKey)}
                      onDragLeave={() => {
                        if (hoverSlotKey === slotKey) setHoverSlotKey(null);
                      }}
                      onDrop={(e) => handleDrop(e, day.key, period, slot)}
                      className={cn(
                        "border-r border-ps-divider p-1.5 align-top last:border-r-0 transition-colors",
                        isToday && "bg-ps-info-tint",
                        isHoverTarget && "bg-ps-info-tint"
                      )}
                    >
                      <div
                        draggable={canDrag}
                        onDragStart={(e) => handleDragStart(e, slot)}
                        onDragEnd={handleDragEnd}
                        className={cn(
                          "group relative flex min-h-16 flex-col justify-between rounded-lg border p-2 transition-all hover:shadow-sm select-none",
                          colorForSubject(subjectName),
                          canDrag && "cursor-grab active:cursor-grabbing",
                          isDraggingThis && "opacity-40 scale-[0.97] ring-2 ring-[#1668E3]/50",
                          isHoverTarget &&
                            "ring-2 ring-[#1668E3] ring-offset-1 ring-offset-ps-surface shadow-md"
                        )}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <div className="flex items-start gap-1 min-w-0">
                            {canDrag && (
                              <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-40 group-hover:opacity-90" />
                            )}
                            <p className="text-xs font-bold leading-tight truncate">
                              {subjectName}
                            </p>
                          </div>
                          {editable && (
                            <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                              {onEditLesson && (
                                <button
                                  type="button"
                                  title={t("Sửa tiết học")}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onEditLesson(slot);
                                  }}
                                  className="rounded p-1 hover:bg-ps-surface/70 cursor-pointer"
                                >
                                  <Edit3 className="h-3 w-3" />
                                </button>
                              )}
                              {onDeleteLesson && (
                                <button
                                  type="button"
                                  title={t("Xóa tiết học")}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteLesson(slot);
                                  }}
                                  className="rounded p-1 text-ps-danger-text hover:bg-ps-surface/70 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-1">
                          <p className="truncate text-[11px] opacity-80">
                            {classLabel ? t("Lớp {0}", classLabel) : teacherName || "—"}
                          </p>
                          {isHoverTarget && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-[#1668E3] px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                              <ArrowLeftRight className="h-2.5 w-2.5" />
                              {t("Đổi")}
                              </span>
                          )}
                        </div>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
