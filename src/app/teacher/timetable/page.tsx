"use client";
import { useLanguage } from "@/contexts/language-context";


import React from "react";
import { useQuery } from "@tanstack/react-query";
import { TimetableGrid } from "@/components/features/timetable-grid";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader, TableSkeleton } from "@/components/ui/data-helpers";
import { teacherService } from "@/services/teacher.service";
import type { TimetableLesson } from "@/types/domain";

export default function TeacherTimetablePage() {
  const { t } = useLanguage();
  const { data: teacher, isLoading } = useQuery({
    queryKey: ["teacher-me"],
    queryFn: () => teacherService.getMe(),
  });

  const lessons: TimetableLesson[] = (teacher?.timetable || []).map((slot) => ({
    _id: slot._id,
    dayOfWeek: slot.dayOfWeek,
    lesson: slot.lesson,
    subjectId: slot.subjectId,
    classId: slot.classId,
  })) as TimetableLesson[];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Lịch Giảng dạy Tuần")}
        description={t("Thời khóa biểu các tiết dạy của bạn từ Thứ 2 đến Thứ 7.")}
        badge={<Badge variant="cyan">{lessons.length}{" " + t("tiết / tuần")}</Badge>}
      />

      {isLoading ? (
        <Card>
          <TableSkeleton rows={5} cols={6} />
        </Card>
      ) : (
        <TimetableGrid lessons={lessons} showClassLabel highlightToday />
      )}
    </div>
  );
}
