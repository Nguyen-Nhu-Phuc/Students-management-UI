"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Crown, Edit3, Plus, Trash2 } from "lucide-react";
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
import { departmentService } from "@/services/department.service";
import { subjectService } from "@/services/subject.service";
import { teacherService } from "@/services/teacher.service";
import { getErrorMessage } from "@/lib/utils";
import type { Department } from "@/types/domain";

export default function AdminDepartmentsPage() {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);
  const [headModalDept, setHeadModalDept] = useState<Department | null>(null);
  const [selectedHeadId, setSelectedHeadId] = useState("");

  const [form, setForm] = useState({
    name: "",
    description: "",
    teachers: [] as string[],
    subjects: [] as string[],
  });

  const { data: res, isLoading } = useQuery({
    queryKey: ["departments-list"],
    queryFn: () => departmentService.getAll({ limit: 50, offset: 0 }),
  });

  const { data: freeSubjects = [] } = useQuery({
    queryKey: ["subjects-not-in-dept"],
    queryFn: () => subjectService.getNotInDepartment(),
    enabled: modalOpen,
  });

  const { data: freeTeachers = [] } = useQuery({
    queryKey: ["teachers-not-in-dept"],
    queryFn: () => teacherService.getNotInDepartment(),
    enabled: modalOpen,
  });

  const { data: headCandidates } = useQuery({
    queryKey: ["dept-head-candidates", headModalDept?._id],
    queryFn: () => departmentService.getHeadCandidates(headModalDept!._id),
    enabled: Boolean(headModalDept),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      editing
        ? departmentService.edit(editing._id, {
            name: form.name.trim(),
            description: form.description.trim() || undefined,
            teachers: form.teachers,
            subjects: form.subjects,
          })
        : departmentService.create({
            name: form.name.trim(),
            description: form.description.trim() || undefined,
            teachers: form.teachers,
            subjects: form.subjects,
          }),
    onSuccess: () => {
      toast.success(editing ? t("Cập nhật tổ bộ môn thành công!") : t("Tạo tổ bộ môn thành công!"));
      setModalOpen(false);
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["departments-list"] });
      qc.invalidateQueries({ queryKey: ["subjects-not-in-dept"] });
      qc.invalidateQueries({ queryKey: ["teachers-not-in-dept"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const assignHeadMutation = useMutation({
    mutationFn: () =>
      departmentService.assignHead(headModalDept!._id, selectedHeadId),
    onSuccess: () => {
      toast.success(t("Bổ nhiệm Tổ trưởng chuyên môn thành công!"));
      setHeadModalDept(null);
      setSelectedHeadId("");
      qc.invalidateQueries({ queryKey: ["departments-list"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => departmentService.remove(id),
    onSuccess: () => {
      toast.success(t("Đã xóa tổ bộ môn!"));
      setDeleteTarget(null);
      qc.invalidateQueries({ queryKey: ["departments-list"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", description: "", teachers: [], subjects: [] });
    setModalOpen(true);
  };

  const openEdit = (d: Department) => {
    setEditing(d);
    setForm({
      name: d.name,
      description: d.description || "",
      teachers: (d.teachers || []).map((t) => (typeof t === "object" ? t._id : t)),
      subjects: (d.subjects || []).map((s) => (typeof s === "object" ? s._id : s)),
    });
    setModalOpen(true);
  };

  const selectableSubjects = React.useMemo(() => {
    const map = new Map<string, { _id: string; subjectName: string }>();
    if (editing) {
      for (const s of editing.subjects || []) {
        if (typeof s === "object") map.set(s._id, { _id: s._id, subjectName: s.subjectName });
      }
    }
    for (const s of freeSubjects) {
      map.set(s._id, { _id: s._id, subjectName: s.subjectName });
    }
    return Array.from(map.values());
  }, [editing, freeSubjects]);

  const selectableTeachers = React.useMemo(() => {
    const map = new Map<string, { _id: string; fullName: string; teacherCode?: string }>();
    if (editing) {
      for (const t of editing.teachers || []) {
        if (typeof t === "object") {
          map.set(t._id, { _id: t._id, fullName: t.fullName, teacherCode: t.teacherCode });
        }
      }
    }
    for (const t of freeTeachers) {
      map.set(t._id, { _id: t._id, fullName: t.fullName, teacherCode: t.teacherCode });
    }
    return Array.from(map.values());
  }, [editing, freeTeachers]);

  const toggleItem = (key: "teachers" | "subjects", id: string) => {
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].includes(id)
        ? prev[key].filter((x) => x !== id)
        : [...prev[key], id],
    }));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Quản lý Tổ bộ môn")}
        description={t("Cơ cấu các tổ chuyên môn, danh sách giáo viên, môn học trực thuộc và bổ nhiệm Tổ trưởng.")}
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t("Thêm tổ bộ môn")}
            </Button>
        }
      />

      <Card>
        {isLoading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : !res?.data.length ? (
          <div className="p-6">
            <EmptyState
              icon={<Building2 className="h-6 w-6" />}
              title={t("Chưa có tổ bộ môn nào")}
              action={
                <Button variant="primary" size="sm" onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  {t("Tạo tổ bộ môn")}
                  </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold uppercase tracking-wider text-ps-muted">
                <tr>
                  <th className="px-5 py-3.5">{t("Tên tổ bộ môn")}</th>
                  <th className="px-5 py-3.5">{t("Tổ trưởng")}</th>
                  <th className="px-5 py-3.5">{t("Môn học")}</th>
                  <th className="px-5 py-3.5">{t("Số giáo viên")}</th>
                  <th className="px-5 py-3.5 text-right">{t("Thao tác")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ps-divider">
                {res.data.map((dept) => {
                  const headName =
                    dept.head && typeof dept.head === "object"
                      ? dept.head.fullName
                      : null;
                  const subjects = (dept.subjects || []).map((s) =>
                    typeof s === "object" ? s.subjectName : s
                  );
                  return (
                    <tr key={dept._id} className="hover:bg-ps-hover">
                      <td className="px-5 py-3.5">
                        <p className="font-heading font-bold text-ps-text">
                          {dept.name}
                        </p>
                        {dept.description && (
                          <p className="text-xs text-ps-dim">{dept.description}</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {headName ? (
                          <Badge variant="success">
                            <Crown className="h-3 w-3" />
                            {headName}
                          </Badge>
                        ) : (
                          <Badge variant="warning">{t("Chưa có tổ trưởng")}</Badge>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {subjects.length > 0 ? (
                            subjects.map((name) => (
                              <Badge key={name} variant="cyan">
                                {name}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-xs text-ps-dim">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-semibold tabular-nums text-ps-link">
                        {dept.teachers?.length ?? 0} GV
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() => {
                              setHeadModalDept(dept);
                              setSelectedHeadId("");
                            }}
                          >
                            <Crown className="h-3.5 w-3.5" />
                            {t("Tổ trưởng")}
                            </Button>
                          <Button variant="outline" size="xs" onClick={() => openEdit(dept)}>
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="xs"
                            className="text-ps-danger-text hover:bg-ps-danger-tint"
                            onClick={() => setDeleteTarget(dept)}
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

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t("Chỉnh sửa tổ bộ môn") : t("Tạo tổ bộ môn mới")}
        size="lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          <FormField label={t("Tên tổ bộ môn")} required>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={t("VD: Tổ Toán - Tin")}
              required
            />
          </FormField>
          <FormField label={t("Mô tả")}>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={editing ? t("Môn học thuộc tổ") : t("Chọn môn học chưa thuộc tổ")}>
              <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-lg border border-ps-border p-2.5">
                {selectableSubjects.length === 0 ? (
                  <p className="text-xs text-ps-dim">{t("Không có môn học trống.")}</p>
                ) : (
                  selectableSubjects.map((s) => (
                    <label
                      key={s._id}
                      className="flex cursor-pointer items-center gap-2 text-xs text-ps-text"
                    >
                      <input
                        type="checkbox"
                        checked={form.subjects.includes(s._id)}
                        onChange={() => toggleItem("subjects", s._id)}
                      />
                      {s.subjectName}
                    </label>
                  ))
                )}
              </div>
            </FormField>

            <FormField label={editing ? t("Giáo viên thuộc tổ") : t("Chọn giáo viên chưa thuộc tổ")}>
              <div className="max-h-44 space-y-1.5 overflow-y-auto rounded-lg border border-ps-border p-2.5">
                {selectableTeachers.length === 0 ? (
                  <p className="text-xs text-ps-dim">{t("Không có giáo viên trống.")}</p>
                ) : (
                  selectableTeachers.map((t) => (
                    <label
                      key={t._id}
                      className="flex cursor-pointer items-center gap-2 text-xs text-ps-text"
                    >
                      <input
                        type="checkbox"
                        checked={form.teachers.includes(t._id)}
                        onChange={() => toggleItem("teachers", t._id)}
                      />
                      {t.fullName} {t.teacherCode ? `(${t.teacherCode})` : ""}
                    </label>
                  ))
                )}
              </div>
            </FormField>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>{t("Hủy")}</Button>
            <Button type="submit" variant="primary" loading={saveMutation.isPending}>
              {editing ? t("Lưu thay đổi") : t("Tạo tổ bộ môn")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assign Head Modal */}
      <Modal
        open={Boolean(headModalDept)}
        onClose={() => setHeadModalDept(null)}
        title={t("Bổ nhiệm Tổ trưởng — {0}", headModalDept?.name || "")}
        size="sm"
      >
        <div className="space-y-4">
          <FormField label={t("Chọn giáo viên thuộc tổ bộ môn")} required>
            <Select
              value={selectedHeadId}
              onChange={(e) => setSelectedHeadId(e.target.value)}
            >
              <option value="">{t("-- Chọn giáo viên --")}</option>
              {(headCandidates?.teachers ?? []).map((t) => (
                <option key={t._id} value={t._id}>
                  {t.fullName} ({t.teacherCode})
                </option>
              ))}
            </Select>
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setHeadModalDept(null)}>{t("Hủy")}</Button>
            <Button
              variant="primary"
              disabled={!selectedHeadId}
              loading={assignHeadMutation.isPending}
              onClick={() => assignHeadMutation.mutate()}
            >{t("Xác nhận bổ nhiệm")}</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget._id)}
        title={t("Xóa tổ bộ môn")}
        description={t("Bạn có chắc muốn xóa tổ bộ môn \"{0}\"?", deleteTarget?.name)}
        confirmLabel={t("Xóa")}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
