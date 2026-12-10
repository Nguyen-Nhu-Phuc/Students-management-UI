"use client";
import { useLanguage } from "@/contexts/language-context";


import React from "react";
import { useQuery } from "@tanstack/react-query";
import { GradebookMatrix } from "@/components/features/gradebook-matrix";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/data-helpers";
import { classService } from "@/services/class.service";
import { subjectService } from "@/services/subject.service";

export default function AdminGradebookPage() {
  const { t } = useLanguage();
  const { data: classOptions = [] } = useQuery({
    queryKey: ["classes-all-ids"],
    queryFn: () => classService.getAllIds(),
  });

  const { data: subjectsRes } = useQuery({
    queryKey: ["subjects-all"],
    queryFn: () => subjectService.getAll({ limit: 100, offset: 0 }),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Sổ điểm Điện tử Toàn trường")}
        description={t("Quản trị, đồng bộ cột điểm và nhập điểm hàng loạt cho mọi lớp học theo từng môn.")}
        badge={<Badge variant="cyan">Unified Gradebook</Badge>}
      />

      <GradebookMatrix
        classOptions={classOptions}
        subjectOptions={subjectsRes?.data ?? []}
      />
    </div>
  );
}
