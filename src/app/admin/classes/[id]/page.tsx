"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calculator,
  ClipboardList,
  Edit3,
  GraduationCap,
  Save,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { AcademicBadge, Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState, PageHeader, Tabs } from "@/components/ui/data-helpers";
import { FormField, Input, Select } from "@/components/ui/input";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { classService } from "@/services/class.service";
import { gradeService } from "@/services/grade.service";
import { conductSettingService } from "@/services/settings.service";
import { studentService } from "@/services/student.service";
import { teacherService } from "@/services/teacher.service";
import { formatDate, formatScore, getErrorMessage, SEMESTERS } from "@/lib/utils";
import type { Semester, Student } from "@/types/domain";

export default function AdminClassDetailPage() {
  const { locale, t } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();

  const [tab, setTab] = useState("students");
  const [editOpen, setEditOpen] = useState(false);
  const [assignHrOpen, setAssignHrOpen] = useState(false);
  const [removeHrOpen, setRemoveHrOpen] = useState(false);
  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const [promoteOpen, setPromoteOpen] = useState(false);

  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [promoteStudentIds, setPromoteStudentIds] = useState<string[]>([]);
  const [promoteTargetClassId, setPromoteTargetClassId] = useState("");
  const [semester, setSemester] = useState<Semester>("HKI");

  const [editForm, setEditForm] = useState({
    className: "",
    schoolYear: "",
    grade: "",
  });

  const { data: cls, isLoading } = useQuery({
    queryKey: ["class-detail", id],
    queryFn: () => classService.getOne(id),
    enabled: Boolean(id),
  });

  const { data: gradesRes } = useQuery({
    queryKey: ["grades-list"],
    queryFn: () => gradeService.getAll({ limit: 50, offset: 0 }),
    enabled: editOpen,
  });

  const { data: classOptions = [] } = useQuery({
    queryKey: ["classes-all-ids"],
    queryFn: () => classService.getAllIds(),
    enabled: promoteOpen,
  });

  // Fetch conducts from /class/:id/students AND summarys from /student (by classId)
  const { data: studentsConductsRes } = useQuery({
    queryKey: ["class-students-scores", id],
    queryFn: () => classService.getStudentsWithScoresAndConducts(id),
    enabled: Boolean(id) && tab === "summary",
  });

  const { data: classStudentProfiles } = useQuery({
    queryKey: ["class-student-profiles", id],
    queryFn: () => studentService.getAll({ classId: id, limit: 200, offset: 0 }),
    enabled: Boolean(id) && tab === "summary",
  });

  const { data: activeConducts = [] } = useQuery({
    queryKey: ["active-conducts"],
    queryFn: () => conductSettingService.getActive(),
    enabled: tab === "summary",
  });

  const { data: availableTeachers = [] } = useQuery({
    queryKey: ["teachers-not-in-charge"],
    queryFn: () => teacherService.getNotInCharge(),
    enabled: assignHrOpen,
  });

  const { data: unassignedStudents } = useQuery({
    queryKey: ["students-unassigned-for-class"],
    queryFn: () => studentService.getNotInClass({}),
    enabled: addStudentOpen,
  });

  const editClassMutation = useMutation({
    mutationFn: () =>
      classService.edit(id, {
        className: editForm.className.trim(),
        schoolYear: editForm.schoolYear.trim(),
        grade: editForm.grade || undefined,
      }),
    onSuccess: () => {
      toast.success(t("Cập nhật thông tin lớp thành công!"));
      setEditOpen(false);
      qc.invalidateQueries({ queryKey: ["class-detail", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const assignHrMutation = useMutation({
    mutationFn: () => classService.assignHomeroom(id, selectedTeacherId),
    onSuccess: () => {
      toast.success(t("Bổ nhiệm giáo viên chủ nhiệm thành công!"));
      setAssignHrOpen(false);
      setSelectedTeacherId("");
      qc.invalidateQueries({ queryKey: ["class-detail", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const removeHrMutation = useMutation({
    mutationFn: () => classService.removeHomeroom(id),
    onSuccess: () => {
      toast.success(t("Đã gỡ giáo viên chủ nhiệm!"));
      setRemoveHrOpen(false);
      qc.invalidateQueries({ queryKey: ["class-detail", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const arrangeMutation = useMutation({
    mutationFn: () => classService.arrangeStudents(selectedStudentIds, id),
    onSuccess: () => {
      toast.success(t("Đã thêm học sinh vào lớp!"));
      setAddStudentOpen(false);
      setSelectedStudentIds([]);
      qc.invalidateQueries({ queryKey: ["class-detail", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const promoteMutation = useMutation({
    mutationFn: () =>
      studentService.moveUpToGrade({
        arrayStudent: promoteStudentIds,
        newClass: promoteTargetClassId,
      }),
    onSuccess: () => {
      toast.success(t("Đã xét lên lớp cho {0} học sinh!", promoteStudentIds.length));
      setPromoteOpen(false);
      setPromoteStudentIds([]);
      setPromoteTargetClassId("");
      qc.invalidateQueries({ queryKey: ["class-detail", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const unassignSubjectMutation = useMutation({
    mutationFn: ({ teacherId, subjectId }: { teacherId: string; subjectId: string }) =>
      teacherService.unassignTeaching({
        teacherId,
        classId: id,
        subjectIds: subjectId,
      }),
    onSuccess: () => {
      toast.success(t("Đã hủy phân công môn học!"));
      qc.invalidateQueries({ queryKey: ["class-detail", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const calcSemesterMutation = useMutation({
    mutationFn: () => classService.calculateSemester({ semester, classId: id }),
    onSuccess: (res) => {
      toast.success(res.data?.message || t("Tính tổng kết {0} thành công!", semester));
      qc.invalidateQueries({ queryKey: ["class-students-scores", id] });
      qc.invalidateQueries({ queryKey: ["class-student-profiles", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const conductMutation = useMutation({
    mutationFn: ({ studentId, conductId }: { studentId: string; conductId: string }) =>
      studentService.addConduct(studentId, conductId),
    onSuccess: () => {
      toast.success(t("Đã cập nhật hạnh kiểm!"));
      qc.invalidateQueries({ queryKey: ["class-students-scores", id] });
      qc.invalidateQueries({ queryKey: ["class-student-profiles", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-xl bg-ps-surface" />;
  }

  if (!cls) {
    return (
      <EmptyState
        title={t("Không tìm thấy lớp học")}
        action={
          <Link href="/admin/classes">
            <Button variant="primary" size="sm">{t("Quay lại danh sách lớp")}</Button>
          </Link>
        }
      />
    );
  }

  const hrTeacher =
    cls.homeroomTeacher && typeof cls.homeroomTeacher === "object"
      ? cls.homeroomTeacher
      : null;

  const roster = (cls.students || []).filter(
    (s): s is Student => typeof s === "object" && s !== null
  );

  const summaryMap = new Map(
    (classStudentProfiles?.data ?? []).map((stu) => [stu._id, stu.summarys ?? []])
  );
  const conductRows = studentsConductsRes?.students ?? [];
  const conductSemesterFilter = semester === "CN" ? "HKII" : semester;

  const openEditClass = () => {
    setEditForm({
      className: cls.className,
      schoolYear: cls.schoolYear,
      grade: cls.grade && typeof cls.grade === "object" ? cls.grade._id : String(cls.grade || ""),
    });
    setEditOpen(true);
  };

  return (
    <div className="space-y-6">
      <Link href="/admin/classes">
        <Button variant="ghost" size="xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          {t("Danh sách lớp học")}
          </Button>
      </Link>

      <PageHeader
        title={t("Lớp {0}", cls.className)}
        description={t("Năm học {0} • Khối: {1} • Sĩ số: {2} học sinh", cls.schoolYear, cls.grade && typeof cls.grade === "object" ? cls.grade.gradeName : "—", cls.students?.length ?? 0)}
        badge={
          hrTeacher ? (
            <Badge variant="success">GVCN: {hrTeacher.fullName}</Badge>
          ) : (
            <Badge variant="warning">{t("Chưa có GVCN")}</Badge>
          )
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={openEditClass}>
              <Edit3 className="h-4 w-4" />
              {t("Sửa lớp")}
              </Button>
            {hrTeacher ? (
              <Button
                variant="outline"
                size="sm"
                className="text-ps-danger-text hover:bg-ps-danger-tint"
                onClick={() => setRemoveHrOpen(true)}
              >
                <UserMinus className="h-4 w-4" />
                {t("Gỡ GVCN")}
                </Button>
            ) : (
              <Button
                variant="accent"
                size="sm"
                onClick={() => setAssignHrOpen(true)}
              >
                <UserCheck className="h-4 w-4" />
                {t("Bổ nhiệm GVCN")}
                </Button>
            )}
            <Link href="/admin/gradebook">
              <Button variant="outline" size="sm">
                <ClipboardList className="h-4 w-4" />
                {t("Mở Sổ điểm")}
                </Button>
            </Link>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setAddStudentOpen(true)}
            >
              <UserPlus className="h-4 w-4" />
              {t("Thêm học sinh")}
              </Button>
          </>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "students", label: t("Danh sách Học sinh"), count: roster.length },
          { key: "teachers", label: t("Giáo viên Bộ môn"), count: cls.teachers?.length ?? 0 },
          { key: "summary", label: t("Hạnh kiểm & Tổng kết") },
        ]}
      />

      {tab === "students" && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t("Sĩ số Lớp") + " "}{cls.className}</CardTitle>
              <CardDescription>{t("Chọn nhiều học sinh để xét lên lớp hoặc xem hồ sơ chi tiết từng học sinh")}</CardDescription>
            </div>
            {promoteStudentIds.length > 0 && (
              <Button
                variant="accent"
                size="sm"
                onClick={() => setPromoteOpen(true)}
              >
                <GraduationCap className="h-4 w-4" />{t("Xét lên lớp (")}{promoteStudentIds.length} HS)
              </Button>
            )}
          </CardHeader>
          {roster.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title={t("Lớp chưa có học sinh")}
                description={t("Bấm Thêm học sinh để chọn các học sinh chưa xếp lớp vào lớp này.")}
                action={
                  <Button variant="primary" size="sm" onClick={() => setAddStudentOpen(true)}>
                    <UserPlus className="h-4 w-4" />
                    {t("Thêm học sinh vào lớp")}
                    </Button>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold uppercase text-ps-muted">
                  <tr>
                    <th className="w-10 px-5 py-3.5">
                      <input
                        type="checkbox"
                        checked={
                          roster.length > 0 && promoteStudentIds.length === roster.length
                        }
                        onChange={(e) =>
                          setPromoteStudentIds(
                            e.target.checked ? roster.map((s) => s._id) : []
                          )
                        }
                      />
                    </th>
                    <th className="px-4 py-3.5">{t("STT")}</th>
                    <th className="px-4 py-3.5">{t("Mã HS")}</th>
                    <th className="px-4 py-3.5">{t("Họ và tên")}</th>
                    <th className="px-4 py-3.5">{t("Giới tính")}</th>
                    <th className="px-4 py-3.5">{t("Ngày sinh")}</th>
                    <th className="px-5 py-3.5 text-right">{t("Hồ sơ")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ps-divider">
                  {roster.map((st, idx) => (
                    <tr key={st._id} className="hover:bg-ps-hover">
                      <td className="px-5 py-3">
                        <input
                          type="checkbox"
                          checked={promoteStudentIds.includes(st._id)}
                          onChange={() =>
                            setPromoteStudentIds((prev) =>
                              prev.includes(st._id)
                                ? prev.filter((x) => x !== st._id)
                                : [...prev, st._id]
                            )
                          }
                        />
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-ps-dim">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-ps-link">
                        {st.studentCode}
                      </td>
                      <td className="px-4 py-3 font-semibold text-ps-text">
                        {st.fullName}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={st.gender === "Nam" ? "navy" : "cyan"}>
                          {t(st.gender)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-ps-muted">
                        {formatDate(st.dob, locale)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link href={`/admin/students/${st._id}`}>
                          <Button variant="outline" size="xs">{t("Xem chi tiết")}</Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === "teachers" && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t("Phân công Giáo viên Giảng dạy")}</CardTitle>
              <CardDescription>{t("Quản lý giáo viên phụ trách từng môn tại lớp") + " "}{cls.className}{t(". Bấm biểu tượng thùng rác để gỡ từng môn.")}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {!cls.teachers?.length ? (
              <EmptyState title={t("Chưa có giáo viên bộ môn được phân công cho lớp này")} />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {cls.teachers.map((entry, idx) => {
                  const teacher =
                    typeof entry.teacher === "object" ? entry.teacher : null;
                  const teacherId = teacher?._id || String(entry.teacher);
                  const subjs = (entry.subjects || []).map((s) =>
                    typeof s === "object"
                      ? s
                      : { _id: String(s), subjectName: String(s) }
                  );
                  return (
                    <div
                      key={entry._id || idx}
                      className="rounded-xl border border-ps-border bg-ps-subtle p-4"
                    >
                      <Link
                        href={`/admin/teachers/${teacherId}`}
                        className="font-heading font-bold text-ps-text hover:text-[#1668E3]"
                      >
                        {teacher?.fullName || teacherId}
                      </Link>
                      <p className="text-xs text-ps-dim">
                        {teacher?.teacherCode || t("Giáo viên bộ môn")}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {subjs.map((s) => (
                          <span
                            key={s._id}
                            className="inline-flex items-center gap-1 rounded-full border border-ps-info-border bg-ps-info-tint px-2.5 py-0.5 text-xs font-semibold text-ps-link"
                          >
                            {s.subjectName}
                            <button
                              type="button"
                              title={t("Hủy phân công môn này")}
                              onClick={() =>
                                unassignSubjectMutation.mutate({
                                  teacherId,
                                  subjectId: s._id,
                                })
                              }
                              className="ml-0.5 text-ps-danger-text hover:opacity-75 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "summary" && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t("Hạnh kiểm & Tính tổng kết Học kỳ")}</CardTitle>
              <CardDescription>{t("Đánh giá hạnh kiểm và kích hoạt tính toán GPA, xếp loại học lực toàn lớp")}{semester === "CN"
                  ? t(" (Tổng kết Cả năm sử dụng hạnh kiểm HKII và GPA HKI/HKII)")
                  : ""}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={semester}
                onChange={(e) => setSemester(e.target.value as Semester)}
                className="h-9 w-40 text-xs"
              >
                {SEMESTERS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {t(s.label)}
                  </option>
                ))}
              </Select>
              <Button
                variant="accent"
                size="sm"
                loading={calcSemesterMutation.isPending}
                onClick={() => calcSemesterMutation.mutate()}
              >
                <Calculator className="h-4 w-4" />{t("Tính tổng kết") + " "}{semester}
              </Button>
            </div>
          </CardHeader>
          <div className="overflow-x-auto">
            {conductRows.length === 0 ? (
              <div className="p-6">
                <EmptyState title={t("Chưa có dữ liệu điểm/hạnh kiểm cho lớp này")} />
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold uppercase text-ps-muted">
                  <tr>
                    <th className="px-5 py-3.5">{t("Mã HS")}</th>
                    <th className="px-5 py-3.5">{t("Họ và tên")}</th>
                    <th className="px-5 py-3.5">GPA ({semester})</th>
                    <th className="px-5 py-3.5">{t("Học lực")}</th>
                    <th className="px-5 py-3.5">{t("Hạnh kiểm (")}{conductSemesterFilter})
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ps-divider">
                  {conductRows.map((st) => {
                    const summaryList = summaryMap.get(st._id) ?? [];
                    const sum = summaryList.find((x) => x.semester === semester);
                    const currentConduct = (st.conducts || []).find(
                      (c) => c.conductSetting?.semester === conductSemesterFilter
                    );
                    const currentConductId =
                      currentConduct?.conductSetting?._id || "";

                    const semesterConductOptions = activeConducts.filter(
                      (c) => c.semester === conductSemesterFilter
                    );

                    return (
                      <tr key={st._id} className="hover:bg-ps-hover">
                        <td className="px-5 py-3 font-mono text-xs font-bold text-ps-link">
                          {st.studentCode}
                        </td>
                        <td className="px-5 py-3 font-semibold text-ps-text">
                          {st.fullName}
                        </td>
                        <td className="px-5 py-3 font-bold tabular-nums text-ps-link">
                          {formatScore(sum?.gpa)}
                        </td>
                        <td className="px-5 py-3">
                          <AcademicBadge ability={sum?.academicAbility} />
                        </td>
                        <td className="px-5 py-3">
                          <Select
                            value={currentConductId}
                            onChange={(e) => {
                              if (e.target.value) {
                                conductMutation.mutate({
                                  studentId: st._id,
                                  conductId: e.target.value,
                                });
                              }
                            }}
                            className="h-8.5 w-44 text-xs"
                          >
                            <option value="">{t("-- Chọn hạnh kiểm --")}</option>
                            {semesterConductOptions.map((opt) => (
                              <option key={opt._id} value={opt._id}>
                                {opt.displayName} ({opt.semester})
                              </option>
                            ))}
                          </Select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      )}

      {/* Edit Class Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={t("Chỉnh sửa lớp {0}", cls.className)}
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            editClassMutation.mutate();
          }}
          className="space-y-4"
        >
          <FormField label={t("Tên lớp")} required>
            <Input
              value={editForm.className}
              onChange={(e) =>
                setEditForm({ ...editForm, className: e.target.value })
              }
              required
            />
          </FormField>
          <FormField label={t("Năm học")} required>
            <Input
              value={editForm.schoolYear}
              onChange={(e) =>
                setEditForm({ ...editForm, schoolYear: e.target.value })
              }
              required
            />
          </FormField>
          <FormField label={t("Khối lớp")}>
            <Select
              value={editForm.grade}
              onChange={(e) => setEditForm({ ...editForm, grade: e.target.value })}
            >
              <option value="">{t("-- Chọn khối --")}</option>
              {(gradesRes?.data ?? []).map((g) => (
                <option key={g._id} value={g._id}>
                  {g.gradeName} ({g.schoolYear})
                </option>
              ))}
            </Select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditOpen(false)}>{t("Hủy")}</Button>
            <Button
              type="submit"
              variant="primary"
              loading={editClassMutation.isPending}
            >
              <Save className="h-4 w-4" />
              {t("Lưu thay đổi")}
              </Button>
          </div>
        </form>
      </Modal>

      {/* Assign Homeroom Modal */}
      <Modal
        open={assignHrOpen}
        onClose={() => setAssignHrOpen(false)}
        title={t("Bổ nhiệm Giáo viên Chủ nhiệm")}
        size="sm"
      >
        <div className="space-y-4">
          <FormField label={t("Chọn giáo viên chưa chủ nhiệm")} required>
            <Select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
            >
              <option value="">{t("-- Chọn giáo viên --")}</option>
              {availableTeachers.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.fullName} ({t.teacherCode})
                </option>
              ))}
            </Select>
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAssignHrOpen(false)}>{t("Hủy")}</Button>
            <Button
              variant="primary"
              disabled={!selectedTeacherId}
              loading={assignHrMutation.isPending}
              onClick={() => assignHrMutation.mutate()}
            >{t("Xác nhận bổ nhiệm")}</Button>
          </div>
        </div>
      </Modal>

      {/* Add Unassigned Students Modal */}
      <Modal
        open={addStudentOpen}
        onClose={() => setAddStudentOpen(false)}
        title={t("Thêm học sinh vào lớp {0}", cls.className)}
        description={t("Chọn từ danh sách học sinh hiện chưa thuộc lớp nào.")}
        size="md"
      >
        <div className="space-y-4">
          {!unassignedStudents?.data.length ? (
            <EmptyState title={t("Không còn học sinh chưa xếp lớp")} />
          ) : (
            <div className="max-h-72 divide-y divide-ps-divider overflow-y-auto rounded-xl border border-ps-border">
              {unassignedStudents.data.map((st) => (
                <label
                  key={st._id}
                  className="flex cursor-pointer items-center justify-between px-4 py-2.5 text-sm hover:bg-ps-hover"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={selectedStudentIds.includes(st._id)}
                      onChange={() =>
                        setSelectedStudentIds((prev) =>
                          prev.includes(st._id)
                            ? prev.filter((x) => x !== st._id)
                            : [...prev, st._id]
                        )
                      }
                    />
                    <span className="font-semibold text-ps-text">{st.fullName}</span>
                  </div>
                  <span className="font-mono text-xs text-ps-dim">{st.studentCode}</span>
                </label>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAddStudentOpen(false)}>{t("Đóng")}</Button>
            <Button
              variant="primary"
              disabled={selectedStudentIds.length === 0}
              loading={arrangeMutation.isPending}
              onClick={() => arrangeMutation.mutate()}
            >{t("Thêm") + " "}{selectedStudentIds.length}{" " + t("học sinh")}</Button>
          </div>
        </div>
      </Modal>

      {/* Bulk Promote Students Modal */}
      <Modal
        open={promoteOpen}
        onClose={() => setPromoteOpen(false)}
        title={t("Xét lên lớp cho {0} học sinh", promoteStudentIds.length)}
        description={t("Lớp hiện tại sẽ được lưu vào Lịch sử học tập và các học sinh được chọn sẽ chuyển sang lớp mới.")}
        size="sm"
      >
        <div className="space-y-4">
          <FormField label={t("Chọn lớp đích")} required>
            <Select
              value={promoteTargetClassId}
              onChange={(e) => setPromoteTargetClassId(e.target.value)}
            >
              <option value="">{t("-- Chọn lớp đích --")}</option>
              {classOptions
                .filter((c) => c._id !== id)
                .map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.className} ({c.schoolYear})
                  </option>
                ))}
            </Select>
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPromoteOpen(false)}>{t("Hủy")}</Button>
            <Button
              variant="primary"
              disabled={!promoteTargetClassId}
              loading={promoteMutation.isPending}
              onClick={() => promoteMutation.mutate()}
            >{t("Xác nhận lên lớp")}</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={removeHrOpen}
        onClose={() => setRemoveHrOpen(false)}
        onConfirm={() => removeHrMutation.mutate()}
        title={t("Gỡ Giáo viên Chủ nhiệm")}
        description={t("Bạn có chắc chắn muốn gỡ {0} khỏi vai trò GVCN lớp {1}?", hrTeacher?.fullName, cls.className)}
        confirmLabel={t("Gỡ GVCN")}
        loading={removeHrMutation.isPending}
      />
    </div>
  );
}
