"use client";
import { useLanguage } from "@/contexts/language-context";


import React from "react";
import { useQuery } from "@tanstack/react-query";
import { TimetableGrid } from "@/components/features/timetable-grid";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader, TableSkeleton } from "@/components/ui/data-helpers";
import { studentService } from "@/services/student.service";
import { getErrorMessage } from "@/lib/utils";

export default function StudentTimetablePage() {
  const { t } = useLanguage();
  const { data: myClass } = useQuery({
    queryKey: ["student-my-class"],
    queryFn: () => studentService.getMyClass(),
    retry: false,
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ["student-my-schedule"],
    queryFn: () => studentService.getMySchedule(),
    retry: false,
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Thời khóa biểu của tôi")}
        description={
          myClass
            ? t("Lớp {0} • Năm học {1}", myClass.className, myClass.schoolYear)
            : t("Lịch học hàng tuần từ Thứ 2 đến Thứ 7")
        }
        badge={<Badge variant="cyan">{t("Tuần học hiện tại")}</Badge>}
      />

      {isLoading ? (
        <Card>
          <TableSkeleton rows={5} cols={6} />
        </Card>
      ) : error ? (
        <EmptyState
          title={t("Chưa thể hiển thị thời khóa biểu")}
          description={getErrorMessage(error, t("Bạn chưa được xếp lớp hoặc lớp chưa có thời khóa biểu."))}
        />
      ) : (
        <TimetableGrid lessons={data?.timetable ?? []} highlightToday />
      )}
    </div>
  );
}
