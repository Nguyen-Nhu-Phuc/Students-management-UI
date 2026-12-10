"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRightLeft,
  Award,
  Edit3,
  GraduationCap,
  Save,
  UserMinus,
} from "lucide-react";
import { toast } from "sonner";
import { AcademicBadge, Badge, StatusBadge } from "@/components/ui/badge";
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
import { studentService } from "@/services/student.service";
import { formatDate, formatScore, getErrorMessage, toInputDate } from "@/lib/utils";
import type { ActiveStatus, Gender } from "@/types/domain";

export default function AdminStudentDetailPage() {
  const { locale, t } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();

  const [tab, setTab] = useState("profile");
  const [editOpen, setEditOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [removeClassOpen, setRemoveClassOpen] = useState(false);
  const [newClassId, setNewClassId] = useState("");
  const [promoteClassId, setPromoteClassId] = useState("");

  const [editForm, setEditForm] = useState({
    fullName: "",
    gender: "Nam" as Gender,
    dob: "",
    phone: "",
    email: "",
    address: "",
    active: "active" as ActiveStatus,
  });

  const { data: student, isLoading } = useQuery({
    queryKey: ["student-full", id],
    queryFn: () => studentService.getFull(id),
    enabled: Boolean(id),
  });

  const { data: classOptions = [] } = useQuery({
    queryKey: ["classes-all-ids"],
    queryFn: () => classService.getAllIds(),
  });

  const editMutation = useMutation({
    mutationFn: () =>
      studentService.edit(id, {
        fullName: editForm.fullName,
        gender: editForm.gender,
        dob: editForm.dob || undefined,
        phone: editForm.phone,
        email: editForm.email,
        address: editForm.address,
        active: editForm.active,
      }),
    onSuccess: () => {
      toast.success(t("Cập nhật hồ sơ học sinh thành công!"));
      setEditOpen(false);
      qc.invalidateQueries({ queryKey: ["student-full", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const transferMutation = useMutation({
    mutationFn: () => classService.transferStudent(id, newClassId),
    onSuccess: () => {
      toast.success(t("Chuyển lớp cho học sinh thành công!"));
      setTransferOpen(false);
      setNewClassId("");
      qc.invalidateQueries({ queryKey: ["student-full", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const promoteMutation = useMutation({
    mutationFn: () =>
      studentService.moveUpToGrade({
        arrayStudent: [id],
        newClass: promoteClassId,
      }),
    onSuccess: () => {
      toast.success(t("Lên lớp thành công và đã lưu vào lịch sử học tập!"));
      setPromoteOpen(false);
      setPromoteClassId("");
      qc.invalidateQueries({ queryKey: ["student-full", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const removeFromClassMutation = useMutation({
    mutationFn: () => studentService.removeFromClass(id),
    onSuccess: () => {
      toast.success(t("Đã gỡ học sinh khỏi lớp hiện tại!"));
      setRemoveClassOpen(false);
      qc.invalidateQueries({ queryKey: ["student-full", id] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const openEditModal = () => {
    if (!student) return;
    setEditForm({
      fullName: student.fullName || "",
      gender: student.gender || "Nam",
      dob: toInputDate(student.dob),
      phone: student.phone || "",
      email: student.email || "",
      address: student.address || "",
      active: student.active || "active",
    });
    setEditOpen(true);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-ps-neutral-tint" />
        <div className="h-64 animate-pulse rounded-xl bg-ps-surface" />
      </div>
    );
  }

  if (!student) {
    return (
      <EmptyState
        title={t("Không tìm thấy hồ sơ học sinh")}
        action={
          <Link href="/admin/students">
            <Button variant="primary" size="sm">{t("Quay lại danh sách")}</Button>
          </Link>
        }
      />
    );
  }

  const currentClassObj =
    student.currentClass && typeof student.currentClass === "object"
      ? student.currentClass
      : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link href="/admin/students">
          <Button variant="ghost" size="xs">
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("Danh sách học sinh")}
            </Button>
        </Link>
      </div>

      <PageHeader
        title={student.fullName}
        description={t("Mã học sinh: {0} • Lớp hiện tại: {1}", student.studentCode, currentClassObj?.className || t("Chưa xếp lớp"))}
        badge={<StatusBadge active={student.active} />}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setTransferOpen(true)}>
              <ArrowRightLeft className="h-4 w-4" />
              {t("Chuyển lớp")}
              </Button>
            <Button variant="secondary" size="sm" onClick={() => setPromoteOpen(true)}>
              <GraduationCap className="h-4 w-4" />
              {t("Lên lớp")}
              </Button>
            {student.currentClass && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRemoveClassOpen(true)}
                className="text-ps-danger-text hover:border-ps-danger-border hover:bg-ps-danger-tint"
              >
                <UserMinus className="h-4 w-4" />
                {t("Gỡ khỏi lớp")}
                </Button>
            )}
            <Button variant="primary" size="sm" onClick={openEditModal}>
              <Edit3 className="h-4 w-4" />
              {t("Chỉnh sửa hồ sơ")}
              </Button>
          </>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "profile", label: t("Thông tin & Phụ huynh") },
          { key: "grades", label: t("Điểm số & Tổng kết"), count: student.summarys?.length ?? 0 },
          { key: "conduct", label: t("Hạnh kiểm & Khen thưởng") },
        ]}
      />

      {tab === "profile" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>{t("Thông tin cá nhân")}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 text-sm">
              {[
                [t("Mã học sinh"), student.studentCode],
                [t("Họ và tên"), student.fullName],
                [t("Giới tính"), student.gender && t(student.gender)],
                [t("Ngày sinh"), formatDate(student.dob, locale)],
                [t("Số điện thoại"), student.phone || "—"],
                ["Email", student.email || "—"],
                [t("Năm nhập học"), student.admissionYear || "—"],
                [t("Lớp hiện tại"), currentClassObj?.className || t("Chưa xếp lớp")],
                [t("Địa chỉ"), student.address || "—"],
              ].map(([label, val]) => (
                <div key={String(label)} className="rounded-lg bg-ps-subtle p-3">
                  <p className="text-xs font-semibold text-ps-dim">{label}</p>
                  <p className="mt-0.5 font-semibold text-ps-text">{String(val)}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>{t("Phụ huynh & Lịch sử học tập")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-ps-muted">{t("Thông tin Phụ huynh")}</h4>
                {student.parents && student.parents.length > 0 ? (
                  <div className="mt-2 space-y-2">
                    {student.parents.map((p, idx) => (
                      <div
                        key={p._id || idx}
                        className="rounded-xl border border-ps-border p-3 text-xs"
                      >
                        <p className="font-bold text-ps-text">{p.name || t("Phụ huynh")}</p>
                        <p className="mt-0.5 text-ps-muted">{t("SĐT:") + " "}{p.phone || "—"}{" " + t("• Nghề nghiệp:") + " "}{p.occupation || "—"}
                        </p>
                        {p.email && <p className="text-ps-muted">Email: {p.email}</p>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-ps-dim">{t("Chưa cập nhật thông tin phụ huynh.")}</p>
                )}
              </div>

              <div className="border-t border-ps-divider pt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-ps-muted">{t("Lịch sử chuyển lớp / lên lớp")}</h4>
                {student.studyHistory && student.studyHistory.length > 0 ? (
                  <div className="mt-2 space-y-2">
                    {student.studyHistory.map((h, idx) => (
                      <div
                        key={h._id || idx}
                        className="flex items-center justify-between rounded-lg bg-ps-subtle px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-ps-text">
                          {typeof h.classId === "object" && h.classId
                            ? h.classId.className
                            : String(h.classId || t("Lớp cũ"))}
                        </span>
                        <span className="text-ps-muted">{h.schoolYear || "—"}</span>
                        {h.result && <Badge variant="cyan">{h.result}</Badge>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-ps-dim">{t("Chưa có lịch sử lớp cũ.")}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "grades" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>{t("Tổng kết Học kỳ")}</CardTitle>
                <CardDescription>{t("Kết quả GPA, hạnh kiểm và học lực đã tính toán")}</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {student.summarys && student.summarys.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-3">
                  {student.summarys.map((s, idx) => (
                    <div
                      key={s._id || idx}
                      className="rounded-xl border border-ps-border bg-ps-subtle p-4"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="navy">{s.semester}</Badge>
                        <AcademicBadge ability={s.academicAbility} />
                      </div>
                      <p className="mt-3 font-heading text-3xl font-extrabold text-ps-link tabular-nums">
                        {formatScore(s.gpa)}
                      </p>
                      <p className="mt-1 text-xs text-ps-muted">{t("Hạnh kiểm:") + " "}<strong>{s.conduct || t("Chưa đánh giá")}</strong>
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<GraduationCap className="h-6 w-6" />}
                  title={t("Chưa có dữ liệu tổng kết học kỳ")}
                  description={t("Điểm tổng kết sẽ hiển thị sau khi Ban Giám Hiệu hoặc GVCN chạy tính điểm học kỳ cho lớp.")}
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("Chi tiết các cột điểm đã nhập")}</CardTitle>
            </CardHeader>
            <CardContent>
              {student.scores && student.scores.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold uppercase text-ps-muted">
                      <tr>
                        <th className="px-4 py-3">{t("Môn học")}</th>
                        <th className="px-4 py-3">{t("Loại điểm")}</th>
                        <th className="px-4 py-3">{t("Học kỳ")}</th>
                        <th className="px-4 py-3 text-right">{t("Điểm số")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ps-divider">
                      {student.scores.map((sc) => {
                        const subj =
                          typeof sc.subjectId === "object" && sc.subjectId
                            ? sc.subjectId.subjectName
                            : String(sc.subjectId || "—");
                        const st =
                          typeof sc.scoreTypeId === "object" && sc.scoreTypeId
                            ? sc.scoreTypeId
                            : null;
                        return (
                          <tr key={sc._id}>
                            <td className="px-4 py-2.5 font-semibold text-ps-text">
                              {subj}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-ps-muted">
                              {st ? st.displayName : String(sc.scoreTypeId || "—")}
                            </td>
                            <td className="px-4 py-2.5">
                              <Badge variant="outline">{st?.semester || "—"}</Badge>
                            </td>
                            <td className="px-4 py-2.5 text-right font-bold tabular-nums text-ps-link">
                              {formatScore(sc.score)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-ps-dim">{t("Chưa có cột điểm nào.")}</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "conduct" && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{t("Đánh giá Hạnh kiểm")}</CardTitle>
            </CardHeader>
            <CardContent>
              {student.conducts && student.conducts.length > 0 ? (
                <div className="space-y-2.5">
                  {student.conducts.map((c, idx) => {
                    const obj =
                      typeof c.conduct === "object" && c.conduct ? c.conduct : null;
                    return (
                      <div
                        key={c._id || idx}
                        className="flex items-center justify-between rounded-xl border border-ps-border px-4 py-3"
                      >
                        <Badge variant="navy">{obj?.semester || t("Học kỳ")}</Badge>
                        <span className="font-semibold text-ps-text">
                          {obj?.displayName || String(c.conduct || "—")}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-ps-dim">{t("Chưa có đánh giá hạnh kiểm.")}</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("Khen thưởng & Kỷ luật")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-ps-success">
                  <Award className="h-4 w-4" />{" " + t("Khen thưởng")}</p>
                {student.rewards && student.rewards.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ps-text">
                    {student.rewards.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-ps-dim">{t("Chưa ghi nhận khen thưởng.")}</p>
                )}
              </div>
              <div className="border-t border-ps-divider pt-3">
                <p className="text-xs font-bold uppercase text-ps-danger-text">{t("Kỷ luật")}</p>
                {student.disciplines && student.disciplines.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ps-text">
                    {student.disciplines.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-ps-dim">{t("Không có kỷ luật.")}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Edit Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={t("Cập nhật hồ sơ học sinh")}
        size="md"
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
            <FormField label={t("Giới tính")} required>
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
          <FormField label={t("Địa chỉ")}>
            <Input
              value={editForm.address}
              onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditOpen(false)}>{t("Hủy")}</Button>
            <Button type="submit" variant="primary" loading={editMutation.isPending}>
              <Save className="h-4 w-4" />
              {t("Lưu thay đổi")}
              </Button>
          </div>
        </form>
      </Modal>

      {/* Transfer Class Modal */}
      <Modal
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        title={t("Chuyển lớp cho học sinh")}
        description={t("Chọn lớp học mới cho học sinh {0}.", student.fullName)}
        size="sm"
      >
        <div className="space-y-4">
          <FormField label={t("Lớp học đích")} required>
            <Select
              value={newClassId}
              onChange={(e) => setNewClassId(e.target.value)}
            >
              <option value="">{t("-- Chọn lớp --")}</option>
              {classOptions.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.className} ({c.schoolYear})
                </option>
              ))}
            </Select>
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTransferOpen(false)}>{t("Hủy")}</Button>
            <Button
              variant="primary"
              disabled={!newClassId}
              loading={transferMutation.isPending}
              onClick={() => transferMutation.mutate()}
            >{t("Xác nhận chuyển lớp")}</Button>
          </div>
        </div>
      </Modal>

      {/* Promote Grade Modal */}
      <Modal
        open={promoteOpen}
        onClose={() => setPromoteOpen(false)}
        title={t("Xét lên lớp cho học sinh")}
        description={t("Lớp cũ của học sinh sẽ được lưu vào Lịch sử học tập và chuyển sang lớp mới.")}
        size="sm"
      >
        <div className="space-y-4">
          <FormField label={t("Lớp mới (khối mới)")} required>
            <Select
              value={promoteClassId}
              onChange={(e) => setPromoteClassId(e.target.value)}
            >
              <option value="">{t("-- Chọn lớp đích --")}</option>
              {classOptions.map((c) => (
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
              disabled={!promoteClassId}
              loading={promoteMutation.isPending}
              onClick={() => promoteMutation.mutate()}
            >{t("Xác nhận lên lớp")}</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={removeClassOpen}
        onClose={() => setRemoveClassOpen(false)}
        onConfirm={() => removeFromClassMutation.mutate()}
        title={t("Gỡ học sinh khỏi lớp hiện tại")}
        description={t("Bạn có chắc chắn muốn gỡ {0} khỏi lớp hiện tại? Lưu ý theo quy tắc hệ thống, học sinh sẽ bị gỡ lớp và chuyển trạng thái sang Tạm ngừng (inactive).", student.fullName)}
        confirmLabel={t("Gỡ khỏi lớp")}
        loading={removeFromClassMutation.isPending}
      />
    </div>
  );
}
