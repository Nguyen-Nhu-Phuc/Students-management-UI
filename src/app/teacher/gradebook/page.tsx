"use client";
import { useLanguage } from "@/contexts/language-context";


import React from "react";
import { useQuery } from "@tanstack/react-query";
import { GradebookMatrix } from "@/components/features/gradebook-matrix";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/data-helpers";
import { classService } from "@/services/class.service";
import { teacherService } from "@/services/teacher.service";
import type { Subject } from "@/types/domain";

export default function TeacherGradebookPage() {
  const { t } = useLanguage();
  const { data: teacher } = useQuery({
    queryKey: ["teacher-me"],
    queryFn: () => teacherService.getMe(),
  });

  const { data: allClassIds = [] } = useQuery({
    queryKey: ["classes-all-ids"],
    queryFn: () => classService.getAllIds(),
  });

  const teacherClasses = (teacher?.teachingClasses || [])
    .map((c) => (typeof c === "object" ? c : null))
    .filter((c): c is { _id: string; className: string; schoolYear: string } =>
      Boolean(c)
    );

  const classOptions = teacherClasses.length > 0 ? teacherClasses : allClassIds;

  const subjectOptions = (teacher?.subjectSpecialty || []).filter(
    (s): s is Subject => typeof s === "object" && s !== null
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Sổ điểm Điện tử Bộ môn")}
        description={t("Chọn lớp và môn bạn phụ trách để đồng bộ cột điểm, thêm cột điểm và nhập điểm trực tiếp.")}
        badge={<Badge variant="cyan">Teacher Gradebook</Badge>}
      />

      <GradebookMatrix
        classOptions={classOptions}
        subjectOptions={subjectOptions}
      />
    </div>
  );
}
