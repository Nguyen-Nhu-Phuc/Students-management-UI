"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  Edit3,
  Plus,
  Save,
  School,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/data-helpers";
import { FormField, Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { classService } from "@/services/class.service";
import { subjectService } from "@/services/subject.service";
import { teacherService } from "@/services/teacher.service";
import { formatDate, getErrorMessage, toInputDate } from "@/lib/utils";
import type { ActiveStatus, Gender } from "@/types/domain";

export default function AdminTeacherDetailPage() {
  const { locale, t } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();

  const [editOpen, setEditOpen] = useState(false);
  const [specOpen, setSpecOpen] = useState(false);
  const [assignClassOpen, setAssignClassOpen] = useState(false);

  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [assignClassId, setAssignClassId] = useState("");
  const [assignSubjectIds, setAssignSubjectIds] = useState<string[]>([]);

  const [editForm, setEditForm] = useState({
    fullName: "",
    gender: "Nam" as Gender,
    dob: "",
    phone: "",
    email: "",
    address: "",
    educationLevel: "",
    active: "active" as ActiveStatus,
  });

  const { data: teacher, isLoading } = useQuery({
    queryKey: ["teacher-detail", id],
    queryFn: () => teacherService.getOne(id),
    enabled: Boolean(id),
  });

  const { data: subjectsRes } = useQuery({
    queryKey: ["subjects-all"],
    queryFn: () => subjectService.getAll({ limit: 100, offset: 0 }),
  });

  const { data: classOptions = [] } = useQuery({
    queryKey: ["classes-all-ids"],
    queryFn: () => classService.getAllIds(),
  });

  const editMutation = useMutation({
    mutationFn: () =>
      teacherService.edit(id, {
        fullName: editForm.fullName,
        gender: editForm.gender,
        dob: editForm.dob || undefined,
        phone: editForm.phone,
        email: editForm.email,
        address: editForm.address,
        educationLevel: editForm.educationLevel,
        active: editForm.active,
      }),
    onSuccess: () => {
      toast.success(t("Cập nhật thông tin giáo viên thành công!"));
      setEditOpen(false);
      qc.invalidateQueries({ queryKey: ["teacher-detail", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const specMutation = useMutation({
    mutationFn: () => teacherService.assignSubjects(id, selectedSubjectIds),
    onSuccess: () => {
      toast.success(t("Cập nhật môn chuyên môn thành công!"));
      setSpecOpen(false);
      qc.invalidateQueries({ queryKey: ["teacher-detail", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const assignClassMutation = useMutation({
    mutationFn: () =>
      teacherService.assignTeachingToClass(id, {
        classId: assignClassId,
        subjectIds: assignSubjectIds,
      }),
    onSuccess: () => {
      toast.success(t("Phân công giảng dạy vào lớp thành công!"));
      setAssignClassOpen(false);
      setAssignClassId("");
      setAssignSubjectIds([]);
      qc.invalidateQueries({ queryKey: ["teacher-detail", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const unassignMutation = useMutation({
    mutationFn: async (payload: { classId: string; subjectIds: string[] }) => {
      for (const subjectId of payload.subjectIds) {
        await teacherService.unassignTeaching({
          teacherId: id,
          classId: payload.classId,
          subjectIds: subjectId,
        });
      }
    },
    onSuccess: () => {
      toast.success(t("Đã hủy phân công giảng dạy!"));
      qc.invalidateQueries({ queryKey: ["teacher-detail", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-xl bg-ps-surface" />;
  }

  if (!teacher) {
    return (
      <EmptyState
        title={t("Không tìm thấy giáo viên")}
        action={
          <Link href="/admin/teachers">
            <Button variant="primary" size="sm">{t("Quay lại danh sách")}</Button>
          </Link>
        }
      />
    );
  }

  const allSubjects = subjectsRes?.data ?? [];
  const deptObj =
    teacher.departments && typeof teacher.departments === "object"
      ? teacher.departments
      : null;
  const deptSubjects = (deptObj?.subjects || []).map((s) =>
    typeof s === "object" ? s : allSubjects.find((x) => x._id === s)
  ).filter((s): s is NonNullable<typeof s> => Boolean(s));
  const specialtyList = (teacher.subjectSpecialty || []).map((s) =>
    typeof s === "object" ? s : { _id: s, subjectName: s, subjectCode: "" }
  );
  const teachingClasses = (teacher.teachingClasses || []).map((c) =>
    typeof c === "object" ? c : { _id: c, className: c, schoolYear: "" }
  );

  const openEdit = () => {
    setEditForm({
      fullName: teacher.fullName,
      gender: teacher.gender,
      dob: toInputDate(teacher.dob),
      phone: teacher.phone || "",
      email: teacher.email || "",
      address: teacher.address || "",
      educationLevel: teacher.educationLevel || "",
      active: teacher.active,
    });
    setEditOpen(true);
  };

  const openSpec = () => {
    setSelectedSubjectIds(specialtyList.map((s) => s._id));
    setSpecOpen(true);
  };

  const toggleId = (list: string[], setter: (v: string[]) => void, itemId: string) => {
    setter(list.includes(itemId) ? list.filter((x) => x !== itemId) : [...list, itemId]);
  };

  return (
    <div className="space-y-6">
      <Link href="/admin/teachers">
        <Button variant="ghost" size="xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          {t("Danh sách giáo viên")}
          </Button>
      </Link>

      <PageHeader
        title={teacher.fullName}
        description={t("Mã giáo viên: {0} • Trình độ: {1}", teacher.teacherCode, teacher.educationLevel || "—")}
        badge={<StatusBadge active={teacher.active} />}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={openSpec}>
              <BookOpen className="h-4 w-4" />
              {t("Môn chuyên môn")}
              </Button>
            <Button
              variant="accent"
              size="sm"
              onClick={() => {
                setAssignSubjectIds(specialtyList.map((s) => s._id));
                setAssignClassOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              {t("Phân công lớp dạy")}
              </Button>
            <Button variant="primary" size="sm" onClick={openEdit}>
              <Edit3 className="h-4 w-4" />
              {t("Chỉnh sửa")}
              </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>{t("Thông tin cá nhân")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 text-sm">
            {[
              [t("Mã GV"), teacher.teacherCode],
              [t("Giới tính"), teacher.gender && t(teacher.gender)],
              [t("Ngày sinh"), formatDate(teacher.dob, locale)],
              [t("Năm công tác"), teacher.workingYear || "—"],
              [t("Số điện thoại"), teacher.phone || "—"],
              ["Email", teacher.email || "—"],
              [
                t("Lớp chủ nhiệm"),
                teacher.homeroomClass && typeof teacher.homeroomClass === "object"
                  ? teacher.homeroomClass.className
                  : t("Không chủ nhiệm"),
              ],
              [
                t("Tổ bộ môn"),
                teacher.departments && typeof teacher.departments === "object"
                  ? teacher.departments.name
                  : t("Chưa thuộc tổ"),
              ],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-lg bg-ps-subtle p-3">
                <p className="text-xs font-semibold text-ps-dim">{label}</p>
                <p className="mt-0.5 font-semibold text-ps-text">{String(value)}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>{t("Chuyên môn & Lớp giảng dạy")}</CardTitle>
              <CardDescription>{t("Các môn phụ trách và danh sách lớp đang được phân công")}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-ps-muted">{t("Môn chuyên môn (")}{specialtyList.length})
              </h4>
              <div className="mt-2 flex flex-wrap gap-2">
                {specialtyList.length > 0 ? (
                  specialtyList.map((s) => (
                    <Badge key={s._id} variant="cyan">
                      {s.subjectName}
                    </Badge>
                  ))
                ) : (
                  <p className="text-xs text-ps-dim">{t("Chưa gán môn chuyên môn.")}</p>
                )}
              </div>
            </div>

            <div className="border-t border-ps-divider pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-ps-muted">{t("Lớp đang giảng dạy (")}{teachingClasses.length})
              </h4>
              {teachingClasses.length > 0 ? (
                <div className="mt-2.5 space-y-2">
                  {teachingClasses.map((cls) => (
                    <div
                      key={cls._id}
                      className="flex items-center justify-between rounded-xl border border-ps-border bg-ps-subtle px-4 py-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <School className="h-4 w-4 text-ps-link" />
                        <Link
                          href={`/admin/classes/${cls._id}`}
                          className="font-semibold text-ps-text hover:text-[#1668E3]"
                        >
                          {cls.className}
                        </Link>
                        {cls.schoolYear && (
                          <Badge variant="outline">{cls.schoolYear}</Badge>
                        )}
                      </div>
                      {specialtyList.length > 0 && (
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-ps-danger-text hover:bg-ps-danger-tint"
                          loading={unassignMutation.isPending}
                          onClick={() =>
                            unassignMutation.mutate({
                              classId: cls._id,
                              subjectIds: specialtyList.map((s) => s._id),
                            })
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {t("Hủy phân công")}
                          </Button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-ps-dim">{t("Chưa được phân công giảng dạy lớp nào.")}</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit Teacher Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={t("Chỉnh sửa thông tin giáo viên")}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            editMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t("Họ và tên")} required>
              <Input
                value={editForm.fullName}
                onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                required
              />
            </FormField>
            <FormField label={t("Giới tính")}>
              <Select
                value={editForm.gender}
                onChange={(e) =>
                  setEditForm({ ...editForm, gender: e.target.value as Gender })
                }
              >
                <option value="Nam">{t("Nam")}</option>
                <option value="Nữ">{t("Nữ")}</option>
              </Select>
            </FormField>
            <FormField label={t("Ngày sinh")}>
              <Input
                type="date"
                value={editForm.dob}
                onChange={(e) => setEditForm({ ...editForm, dob: e.target.value })}
              />
            </FormField>
            <FormField label={t("Trạng thái")}>
              <Select
                value={editForm.active}
                onChange={(e) =>
                  setEditForm({ ...editForm, active: e.target.value as ActiveStatus })
                }
              >
                <option value="active">{t("Đang hoạt động")}</option>
                <option value="inactive">{t("Tạm ngừng")}</option>
              </Select>
            </FormField>
            <FormField label={t("Số điện thoại")}>
              <Input
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              />
            </FormField>
            <FormField label="Email">
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label={t("Trình độ")}>
            <Input
              value={editForm.educationLevel}
              onChange={(e) =>
                setEditForm({ ...editForm, educationLevel: e.target.value })
              }
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditOpen(false)}>{t("Hủy")}</Button>
            <Button type="submit" variant="primary" loading={editMutation.isPending}>
              <Save className="h-4 w-4" />
              {t("Lưu")}
              </Button>
          </div>
        </form>
      </Modal>

      {/* Specialty Subjects Modal */}
      <Modal
        open={specOpen}
        onClose={() => setSpecOpen(false)}
        title={t("Cập nhật môn chuyên môn")}
        description={
          deptObj
            ? t("Chỉ được chọn các môn thuộc tổ bộ môn \"{0}\".", deptObj.name)
            : t("Giáo viên cần được gán vào một Tổ bộ môn trước khi chọn môn chuyên môn.")
        }
      >
        <div className="space-y-4">
          {!deptObj ? (
            <EmptyState
              title={t("Giáo viên chưa thuộc Tổ bộ môn nào")}
              description={t("Vào mục Tổ bộ môn để thêm giáo viên này vào một tổ chuyên môn trước, sau đó gán môn chuyên môn.")}
              action={
                <Link href="/admin/departments">
                  <Button variant="primary" size="sm">{t("Đi tới Tổ bộ môn")}</Button>
                </Link>
              }
            />
          ) : deptSubjects.length === 0 ? (
            <EmptyState
              title={t("Tổ \"{0}\" chưa có môn học nào", deptObj.name)}
              description={t("Hãy gán môn học cho tổ bộ môn này trước.")}
            />
          ) : (
            <div className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
              {deptSubjects.map((subj) => {
                const checked = selectedSubjectIds.includes(subj._id);
                return (
                  <label
                    key={subj._id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-ps-border p-2.5 text-sm hover:bg-ps-hover"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        toggleId(selectedSubjectIds, setSelectedSubjectIds, subj._id)
                      }
                    />
                    <span className="font-medium text-ps-text">
                      {subj.subjectName}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          <div className="flex justify-end gap-2 border-t border-ps-divider pt-3">
            <Button variant="outline" onClick={() => setSpecOpen(false)}>{t("Hủy")}</Button>
            <Button
              variant="primary"
              disabled={!deptObj || deptSubjects.length === 0}
              loading={specMutation.isPending}
              onClick={() => specMutation.mutate()}
            >{t("Lưu chuyên môn")}</Button>
          </div>
        </div>
      </Modal>

      {/* Assign Teaching Class Modal */}
      <Modal
        open={assignClassOpen}
        onClose={() => setAssignClassOpen(false)}
        title={t("Phân công giảng dạy lớp")}
        description={t("Chọn lớp học và các môn thuộc chuyên môn của giáo viên.")}
      >
        <div className="space-y-4">
          <FormField label={t("Chọn lớp học")} required>
            <Select
              value={assignClassId}
              onChange={(e) => setAssignClassId(e.target.value)}
            >
              <option value="">{t("-- Chọn lớp --")}</option>
              {classOptions.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.className} ({c.schoolYear})
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label={t("Chọn môn giảng dạy (theo chuyên môn của GV)")} required>
            {specialtyList.length === 0 ? (
              <p className="rounded-lg border border-ps-warning-border bg-ps-warning-tint p-3 text-xs text-ps-warning">{t("Giáo viên chưa có môn chuyên môn. Vui lòng gán Môn chuyên môn trước khi phân công lớp dạy.")}</p>
            ) : (
              <div className="grid max-h-48 gap-2 overflow-y-auto sm:grid-cols-2">
                {specialtyList.map((subj) => (
                  <label
                    key={subj._id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-ps-border p-2 text-xs hover:bg-ps-hover"
                  >
                    <input
                      type="checkbox"
                      checked={assignSubjectIds.includes(subj._id)}
                      onChange={() =>
                        toggleId(assignSubjectIds, setAssignSubjectIds, subj._id)
                      }
                    />
                    <span className="font-medium text-ps-text">
                      {subj.subjectName}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </FormField>

          <div className="flex justify-end gap-2 border-t border-ps-divider pt-3">
            <Button variant="outline" onClick={() => setAssignClassOpen(false)}>{t("Hủy")}</Button>
            <Button
              variant="primary"
              disabled={!assignClassId || assignSubjectIds.length === 0}
              loading={assignClassMutation.isPending}
              onClick={() => assignClassMutation.mutate()}
            >{t("Xác nhận phân công")}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
