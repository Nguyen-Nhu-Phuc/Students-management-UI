"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock4, Edit3, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  EmptyState,
  PageHeader,
  TableSkeleton,
} from "@/components/ui/data-helpers";
import { FormField, Input, Select } from "@/components/ui/input";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { gradeService } from "@/services/grade.service";
import { periodService } from "@/services/period.service";
import { subjectService } from "@/services/subject.service";
import { getErrorMessage } from "@/lib/utils";
import type { Period } from "@/types/domain";

export default function AdminPeriodsPage() {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Period | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Period | null>(null);

  const [form, setForm] = useState({
    grade: "",
    subject: "",
    lessonCount: "2",
  });

  const { data: res, isLoading } = useQuery({
    queryKey: ["periods-list"],
    queryFn: () => periodService.getAll({ limit: 100, offset: 0 }),
  });

  const { data: gradesRes } = useQuery({
    queryKey: ["grades-list"],
    queryFn: () => gradeService.getAll({ limit: 50, offset: 0 }),
  });

  const { data: subjectsRes } = useQuery({
    queryKey: ["subjects-all"],
    queryFn: () => subjectService.getAll({ limit: 100, offset: 0 }),
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        grade: form.grade,
        subject: form.subject,
        lessonCount: Number(form.lessonCount),
      };
      return editing
        ? periodService.update(editing._id, payload)
        : periodService.create(payload);
    },
    onSuccess: () => {
      toast.success(
        editing ? t("Cập nhật số tiết thành công!") : t("Thêm phân bổ số tiết thành công!")
      );
      setModalOpen(false);
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["periods-list"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => periodService.remove(id),
    onSuccess: () => {
      toast.success(t("Đã xóa phân bổ số tiết!"));
      setDeleteTarget(null);
      qc.invalidateQueries({ queryKey: ["periods-list"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ grade: "", subject: "", lessonCount: "2" });
    setModalOpen(true);
  };

  const openEdit = (p: Period) => {
    setEditing(p);
    setForm({
      grade: typeof p.grade === "object" ? p.grade._id : p.grade,
      subject: typeof p.subject === "object" ? p.subject._id : p.subject,
      lessonCount: String(p.lessonCount),
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Phân bổ Số tiết / Tuần")}
        description={t("Cấu hình số tiết học mỗi tuần theo từng cặp Khối lớp và Môn học để phục vụ sinh Thời khóa biểu tự động.")}
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t("Thêm cấu hình tiết")}
            </Button>
        }
      />

      <Card>
        {isLoading ? (
          <TableSkeleton rows={6} cols={4} />
        ) : !res?.data.length ? (
          <div className="p-6">
            <EmptyState
              icon={<Clock4 className="h-6 w-6" />}
              title={t("Chưa có cấu hình số tiết")}
              description={t("Thiết lập số tiết/tuần cho từng môn học của mỗi khối lớp trước khi sinh thời khóa biểu.")}
              action={
                <Button variant="primary" size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  {t("Thêm cấu hình đầu tiên")}
                  </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold uppercase tracking-wider text-ps-muted">
                <tr>
                  <th className="px-5 py-3.5">{t("Khối lớp")}</th>
                  <th className="px-5 py-3.5">{t("Môn học")}</th>
                  <th className="px-5 py-3.5">{t("Số tiết / tuần")}</th>
                  <th className="px-5 py-3.5 text-right">{t("Thao tác")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ps-divider">
                {res.data.map((p) => {
                  const gradeName =
                    typeof p.grade === "object" && p.grade
                      ? `${p.grade.gradeName} (${p.grade.schoolYear || ""})`
                      : String(p.grade);
                  const subjectName =
                    typeof p.subject === "object" && p.subject
                      ? p.subject.subjectName
                      : String(p.subject);
                  return (
                    <tr key={p._id} className="hover:bg-ps-hover">
                      <td className="px-5 py-3.5">
                        <Badge variant="navy">{gradeName}</Badge>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-ps-text">
                        {subjectName}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant="cyan">{p.lessonCount}{" " + t("tiết / tuần")}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button variant="outline" size="xs" onClick={() => openEdit(p)}>
                            <Edit3 className="h-3.5 w-3.5" />
                            {t("Sửa")}
                            </Button>
                          <Button
                            variant="ghost"
                            size="xs"
                            className="text-ps-danger-text hover:bg-ps-danger-tint"
                            onClick={() => setDeleteTarget(p)}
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
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t("Chỉnh sửa số tiết") : t("Thêm phân bổ số tiết")}
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          <FormField label={t("Khối lớp")} required>
            <Select
              value={form.grade}
              onChange={(e) => setForm({ ...form, grade: e.target.value })}
              required
            >
              <option value="">{t("-- Chọn khối --")}</option>
              {(gradesRes?.data ?? []).map((g) => (
                <option key={g._id} value={g._id}>
                  {g.gradeName} ({g.schoolYear})
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={t("Môn học")} required>
            <Select
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              required
            >
              <option value="">{t("-- Chọn môn học --")}</option>
              {(subjectsRes?.data ?? []).map((s) => (
                <option key={s._id} value={s._id}>
                  {s.subjectName} ({s.subjectCode})
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={t("Số tiết / tuần")} required>
            <Input
              type="number"
              min={1}
              max={20}
              value={form.lessonCount}
              onChange={(e) => setForm({ ...form, lessonCount: e.target.value })}
              required
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>{t("Hủy")}</Button>
            <Button type="submit" variant="primary" loading={saveMutation.isPending}>
              {editing ? t("Lưu") : t("Thêm mới")}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget._id)}
        title={t("Xóa cấu hình số tiết")}
        description={t("Bạn có chắc chắn muốn xóa phân bổ tiết học này?")}
        confirmLabel={t("Xóa")}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
