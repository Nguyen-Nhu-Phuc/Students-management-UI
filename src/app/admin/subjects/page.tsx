"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Edit3, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  EmptyState,
  PageHeader,
  TableSkeleton,
} from "@/components/ui/data-helpers";
import { FormField, Input, Select, Textarea } from "@/components/ui/input";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { subjectService } from "@/services/subject.service";
import { getErrorMessage } from "@/lib/utils";
import type { Subject } from "@/types/domain";

export default function AdminSubjectsPage() {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);

  const [form, setForm] = useState({
    subjectCode: "",
    subjectName: "",
    primarySubject: "0",
    gradeLevelsText: "10, 11, 12",
    description: "",
  });

  const { data: res, isLoading } = useQuery({
    queryKey: ["subjects-all"],
    queryFn: () => subjectService.getAll({ limit: 100, offset: 0 }),
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const gradeLevels = form.gradeLevelsText
        .split(",")
        .map((x) => Number(x.trim()))
        .filter((n) => Number.isFinite(n) && n > 0);

      const payload = {
        subjectCode: form.subjectCode.trim(),
        subjectName: form.subjectName.trim(),
        primarySubject: Number(form.primarySubject),
        gradeLevels,
        description: form.description.trim() || undefined,
      };
      return editing
        ? subjectService.edit(editing._id, payload)
        : subjectService.create(payload);
    },
    onSuccess: () => {
      toast.success(editing ? t("Cập nhật môn học thành công!") : t("Tạo môn học thành công!"));
      setModalOpen(false);
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["subjects-all"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => subjectService.remove(id),
    onSuccess: () => {
      toast.success(t("Đã xóa môn học!"));
      setDeleteTarget(null);
      qc.invalidateQueries({ queryKey: ["subjects-all"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      subjectCode: "",
      subjectName: "",
      primarySubject: "0",
      gradeLevelsText: "10, 11, 12",
      description: "",
    });
    setModalOpen(true);
  };

  const openEdit = (s: Subject) => {
    setEditing(s);
    setForm({
      subjectCode: s.subjectCode,
      subjectName: s.subjectName,
      primarySubject: String(s.primarySubject ?? 0),
      gradeLevelsText: (s.gradeLevels || []).join(", "),
      description: s.description || "",
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Quản lý Môn học")}
        description={t("Danh mục môn học, cấu hình môn chính (ảnh hưởng xét xếp loại Giỏi/Khá) và các khối áp dụng.")}
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t("Thêm môn học")}
            </Button>
        }
      />

      <Card>
        {isLoading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : !res?.data.length ? (
          <div className="p-6">
            <EmptyState
              icon={<BookOpen className="h-6 w-6" />}
              title={t("Chưa có môn học nào")}
              action={
                <Button variant="primary" size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  {t("Tạo môn học đầu tiên")}
                  </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold uppercase tracking-wider text-ps-muted">
                <tr>
                  <th className="px-5 py-3.5">{t("Mã môn")}</th>
                  <th className="px-5 py-3.5">{t("Tên môn học")}</th>
                  <th className="px-5 py-3.5">{t("Phân loại")}</th>
                  <th className="px-5 py-3.5">{t("Khối áp dụng")}</th>
                  <th className="px-5 py-3.5">{t("Tổ bộ môn")}</th>
                  <th className="px-5 py-3.5 text-right">{t("Thao tác")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ps-divider">
                {res.data.map((subj) => {
                  const deptName =
                    subj.departmentID && typeof subj.departmentID === "object"
                      ? subj.departmentID.name
                      : null;
                  return (
                    <tr key={subj._id} className="hover:bg-ps-hover">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-ps-link">
                        {subj.subjectCode}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ps-text">
                          {subj.subjectName}
                        </p>
                        {subj.description && (
                          <p className="text-xs text-ps-dim">{subj.description}</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {subj.primarySubject === 1 ? (
                          <Badge variant="cyan">
                            <Star className="h-3 w-3 fill-[#1668E3] text-[#1668E3]" />
                            {t("Môn chính")}
                            </Badge>
                        ) : (
                          <Badge variant="outline">{t("Môn thường")}</Badge>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {(subj.gradeLevels || []).length > 0 ? (
                            subj.gradeLevels!.map((lvl) => (
                              <Badge key={lvl} variant="navy">{t("Khối") + " "}{lvl}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-xs text-ps-dim">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ps-muted">
                        {deptName || t("Chưa gán tổ")}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button variant="outline" size="xs" onClick={() => openEdit(subj)}>
                            <Edit3 className="h-3.5 w-3.5" />
                            {t("Sửa")}
                            </Button>
                          <Button
                            variant="ghost"
                            size="xs"
                            className="text-ps-danger-text hover:bg-ps-danger-tint"
                            onClick={() => setDeleteTarget(subj)}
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
        title={editing ? t("Chỉnh sửa môn học") : t("Thêm môn học mới")}
        size="md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t("Mã môn học")} required>
              <Input
                value={form.subjectCode}
                onChange={(e) => setForm({ ...form, subjectCode: e.target.value })}
                placeholder="VD: TOAN, VAN, ANH"
                required
              />
            </FormField>
            <FormField label={t("Tên môn học")} required>
              <Input
                value={form.subjectName}
                onChange={(e) => setForm({ ...form, subjectName: e.target.value })}
                placeholder={t("VD: Toán học")}
                required
              />
            </FormField>
            <FormField label={t("Loại môn học")} required>
              <Select
                value={form.primarySubject}
                onChange={(e) =>
                  setForm({ ...form, primarySubject: e.target.value })
                }
              >
                <option value="0">{t("Môn thường")}</option>
                <option value="1">{t("Môn chính (Toán / Văn / Ngoại ngữ)")}</option>
              </Select>
            </FormField>
            <FormField label={t("Khối áp dụng")} hint={t("Nhập các số cách nhau dấu phẩy (VD: 10, 11, 12)")}>
              <Input
                value={form.gradeLevelsText}
                onChange={(e) =>
                  setForm({ ...form, gradeLevelsText: e.target.value })
                }
              />
            </FormField>
          </div>
          <FormField label={t("Mô tả")}>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>{t("Hủy")}</Button>
            <Button type="submit" variant="primary" loading={saveMutation.isPending}>
              {editing ? t("Lưu thay đổi") : t("Tạo môn học")}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget._id)}
        title={t("Xóa môn học")}
        description={t("Bạn có chắc muốn xóa môn học \"{0}\"?", deleteTarget?.subjectName)}
        confirmLabel={t("Xóa")}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
