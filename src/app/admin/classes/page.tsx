"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Plus, School, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  EmptyState,
  PageHeader,
  Pagination,
  TableSkeleton,
  Tabs,
} from "@/components/ui/data-helpers";
import { FormField, Input, Select } from "@/components/ui/input";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { classService } from "@/services/class.service";
import { gradeService } from "@/services/grade.service";
import { teacherService } from "@/services/teacher.service";
import { getErrorMessage } from "@/lib/utils";
import type { ClassRoom } from "@/types/domain";

const PAGE_SIZE = 12;

export default function AdminClassesPage() {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [filterTab, setFilterTab] = useState<"all" | "with" | "without">("all");
  const [offset, setOffset] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ClassRoom | null>(null);

  const [form, setForm] = useState({
    className: "",
    schoolYear: "2024-2025",
    grade: "",
    homeroomTeacher: "",
  });

  const { data: res, isLoading } = useQuery({
    queryKey: ["classes-list", { filterTab, offset }],
    queryFn: () => {
      if (filterTab === "with") {
        return classService.getWithHomeroom({ limit: PAGE_SIZE, offset });
      }
      if (filterTab === "without") {
        return classService.getWithoutHomeroom({ limit: PAGE_SIZE, offset });
      }
      return classService.getAll({ limit: PAGE_SIZE, offset });
    },
  });

  const { data: gradesRes } = useQuery({
    queryKey: ["grades-list"],
    queryFn: () => gradeService.getAll({ limit: 50, offset: 0 }),
  });

  const { data: availableTeachers = [] } = useQuery({
    queryKey: ["teachers-not-in-charge"],
    queryFn: () => teacherService.getNotInCharge(),
    enabled: createOpen,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const created = await classService.create({
        className: form.className.trim(),
        schoolYear: form.schoolYear.trim(),
        grade: form.grade || undefined,
      });
      if (form.homeroomTeacher && created.data?._id) {
        await classService.assignHomeroom(created.data._id, form.homeroomTeacher);
      }
      return created;
    },
    onSuccess: () => {
      toast.success(t("Tạo lớp học thành công!"));
      setCreateOpen(false);
      setForm({
        className: "",
        schoolYear: "2024-2025",
        grade: "",
        homeroomTeacher: "",
      });
      qc.invalidateQueries({ queryKey: ["classes-list"] });
      qc.invalidateQueries({ queryKey: ["classes-all-ids"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => classService.remove(id),
    onSuccess: () => {
      toast.success(t("Đã xóa lớp học!"));
      setDeleteTarget(null);
      qc.invalidateQueries({ queryKey: ["classes-list"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Quản lý Lớp học")}
        description={t("Tạo lớp, phân công giáo viên chủ nhiệm, quản lý sĩ số và tính điểm học kỳ.")}
        actions={
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            {t("Tạo lớp học")}
            </Button>
        }
      />

      <Tabs
        active={filterTab}
        onChange={(k) => {
          setFilterTab(k as "all" | "with" | "without");
          setOffset(0);
        }}
        tabs={[
          { key: "all", label: t("Tất cả lớp") },
          { key: "with", label: t("Đã có GVCN") },
          { key: "without", label: t("Chưa có GVCN") },
        ]}
      />

      <Card>
        {isLoading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : !res?.data.length ? (
          <div className="p-6">
            <EmptyState
              icon={<School className="h-6 w-6" />}
              title={t("Không có lớp học nào")}
              description={t("Tạo lớp học mới để bắt đầu sắp xếp học sinh và phân công giảng dạy.")}
              action={
                <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" />
                  {t("Tạo lớp học")}
                  </Button>
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold uppercase tracking-wider text-ps-muted">
                  <tr>
                    <th className="px-5 py-3.5">{t("Tên lớp")}</th>
                    <th className="px-5 py-3.5">{t("Khối")}</th>
                    <th className="px-5 py-3.5">{t("Năm học")}</th>
                    <th className="px-5 py-3.5">{t("Giáo viên Chủ nhiệm")}</th>
                    <th className="px-5 py-3.5">{t("Sĩ số")}</th>
                    <th className="px-5 py-3.5 text-right">{t("Thao tác")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ps-divider">
                  {res.data.map((cls) => {
                    const gradeName =
                      cls.grade && typeof cls.grade === "object"
                        ? cls.grade.gradeName
                        : "—";
                    const hrName =
                      cls.homeroomTeacher && typeof cls.homeroomTeacher === "object"
                        ? cls.homeroomTeacher.fullName
                        : null;
                    return (
                      <tr key={cls._id} className="hover:bg-ps-hover">
                        <td className="px-5 py-3.5 font-heading font-bold text-ps-text">
                          {cls.className}
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold text-ps-muted">
                          {gradeName}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant="cyan">{cls.schoolYear}</Badge>
                        </td>
                        <td className="px-5 py-3.5">
                          {hrName ? (
                            <Badge variant="success">{hrName}</Badge>
                          ) : (
                            <Badge variant="warning">{t("Chưa phân công")}</Badge>
                          )}
                        </td>
                        <td className="px-5 py-3.5 font-semibold tabular-nums text-ps-link">
                          {cls.students?.length ?? 0} HS
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link href={`/admin/classes/${cls._id}`}>
                              <Button variant="outline" size="xs">
                                <Eye className="h-3.5 w-3.5" />
                                {t("Quản lý")}
                                </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="xs"
                              className="text-ps-danger-text hover:bg-ps-danger-tint"
                              onClick={() => setDeleteTarget(cls)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              total={res.total}
              limit={PAGE_SIZE}
              offset={offset}
              onPageChange={setOffset}
            />
          </>
        )}
      </Card>

      {/* Create Class Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t("Tạo lớp học mới")}
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <FormField label={t("Tên lớp")} required>
            <Input
              value={form.className}
              onChange={(e) => setForm({ ...form, className: e.target.value })}
              placeholder="VD: 10A1"
              required
            />
          </FormField>
          <FormField label={t("Năm học")} required>
            <Input
              value={form.schoolYear}
              onChange={(e) => setForm({ ...form, schoolYear: e.target.value })}
              placeholder="VD: 2024-2025"
              required
            />
          </FormField>
          <FormField label={t("Thuộc khối lớp")}>
            <Select
              value={form.grade}
              onChange={(e) => setForm({ ...form, grade: e.target.value })}
            >
              <option value="">{t("-- Chọn khối --")}</option>
              {(gradesRes?.data ?? []).map((g) => (
                <option key={g._id} value={g._id}>
                  {g.gradeName} ({g.schoolYear})
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={t("Giáo viên Chủ nhiệm (tùy chọn)")}>
            <Select
              value={form.homeroomTeacher}
              onChange={(e) =>
                setForm({ ...form, homeroomTeacher: e.target.value })
              }
            >
              <option value="">{t("-- Chưa bổ nhiệm --")}</option>
              {availableTeachers.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.fullName} ({t.teacherCode})
                </option>
              ))}
            </Select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>{t("Hủy")}</Button>
            <Button
              type="submit"
              variant="primary"
              loading={createMutation.isPending}
            >{t("Tạo lớp")}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget._id)}
        title={t("Xác nhận xóa lớp học")}
        description={t("Bạn có chắc muốn xóa lớp {0}? Lưu ý: Chỉ có thể xóa lớp khi chưa có dữ liệu học sinh, GVCN hoặc TKB liên kết.", deleteTarget?.className)}
        confirmLabel={t("Xóa lớp")}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
