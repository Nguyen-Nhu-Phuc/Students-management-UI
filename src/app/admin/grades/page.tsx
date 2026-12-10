"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Layers, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  EmptyState,
  PageHeader,
  TableSkeleton,
} from "@/components/ui/data-helpers";
import { FormField, Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { gradeService } from "@/services/grade.service";
import { getErrorMessage } from "@/lib/utils";
import type { Grade } from "@/types/domain";

export default function AdminGradesPage() {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Grade | null>(null);
  const [form, setForm] = useState({
    gradeName: "",
    gradeCode: "",
    schoolYear: "2024-2025",
    description: "",
  });

  const { data: res, isLoading } = useQuery({
    queryKey: ["grades-list"],
    queryFn: () => gradeService.getAll({ limit: 50, offset: 0 }),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      editing
        ? gradeService.edit(editing._id, form)
        : gradeService.create(form),
    onSuccess: () => {
      toast.success(editing ? t("Cập nhật khối lớp thành công!") : t("Tạo khối lớp thành công!"));
      setModalOpen(false);
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["grades-list"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      gradeName: "",
      gradeCode: "",
      schoolYear: "2024-2025",
      description: "",
    });
    setModalOpen(true);
  };

  const openEdit = (g: Grade) => {
    setEditing(g);
    setForm({
      gradeName: g.gradeName,
      gradeCode: g.gradeCode || "",
      schoolYear: g.schoolYear,
      description: g.description || "",
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Quản lý Khối lớp")}
        description={t("Thiết lập các khối học (Khối 10, Khối 11, Khối 12...) theo năm học.")}
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t("Thêm khối lớp")}
            </Button>
        }
      />

      <Card>
        {isLoading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : !res?.data.length ? (
          <div className="p-6">
            <EmptyState
              icon={<Layers className="h-6 w-6" />}
              title={t("Chưa có khối lớp nào")}
              description={t("Hãy tạo các khối lớp trước khi khởi tạo lớp học và phân bổ tiết học.")}
              action={
                <Button variant="primary" size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  {t("Tạo khối đầu tiên")}
                  </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold uppercase tracking-wider text-ps-muted">
                <tr>
                  <th className="px-5 py-3.5">{t("Mã khối")}</th>
                  <th className="px-5 py-3.5">{t("Tên khối")}</th>
                  <th className="px-5 py-3.5">{t("Năm học")}</th>
                  <th className="px-5 py-3.5">{t("Số lớp trực thuộc")}</th>
                  <th className="px-5 py-3.5">{t("Mô tả")}</th>
                  <th className="px-5 py-3.5 text-right">{t("Thao tác")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ps-divider">
                {res.data.map((grade) => (
                  <tr key={grade._id} className="hover:bg-ps-hover">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-ps-link">
                      {grade.gradeCode || "—"}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-ps-text">
                      {grade.gradeName}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant="cyan">{grade.schoolYear}</Badge>
                    </td>
                    <td className="px-5 py-3.5 tabular-nums font-semibold text-ps-muted">
                      {grade.classes?.length ?? 0}{" " + t("lớp")}</td>
                    <td className="px-5 py-3.5 text-xs text-ps-muted">
                      {grade.description || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button variant="outline" size="xs" onClick={() => openEdit(grade)}>
                        <Edit3 className="h-3.5 w-3.5" />
                        {t("Sửa")}
                        </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t("Chỉnh sửa khối lớp") : t("Tạo khối lớp mới")}
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          <FormField label={t("Tên khối lớp")} required>
            <Input
              value={form.gradeName}
              onChange={(e) => setForm({ ...form, gradeName: e.target.value })}
              placeholder={t("VD: Khối 10")}
              required
            />
          </FormField>
          <FormField label={t("Mã khối")}>
            <Input
              value={form.gradeCode}
              onChange={(e) => setForm({ ...form, gradeCode: e.target.value })}
              placeholder="VD: K10"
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
          <FormField label={t("Mô tả")}>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder={t("Ghi chú về khối lớp...")}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>{t("Hủy")}</Button>
            <Button type="submit" variant="primary" loading={saveMutation.isPending}>
              {editing ? t("Lưu thay đổi") : t("Tạo khối")}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
