"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  EmptyState,
  PageHeader,
  Pagination,
  TableSkeleton,
} from "@/components/ui/data-helpers";
import { FormField, Input, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { authService } from "@/services/auth.service";
import { teacherService } from "@/services/teacher.service";
import { getErrorMessage } from "@/lib/utils";
import type { Gender, Teacher } from "@/types/domain";

const PAGE_SIZE = 12;

export default function AdminTeachersPage() {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [offset, setOffset] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    username: "",
    password: "",
    teacherCode: "",
    fullName: "",
    gender: "Nam" as Gender,
    dob: "",
    phone: "",
    email: "",
    address: "",
    educationLevel: "Cử nhân Sư phạm",
    workingYear: String(new Date().getFullYear()),
  });

  const { data: res, isLoading } = useQuery({
    queryKey: ["teachers-list", { offset }],
    queryFn: () => teacherService.getAll({ limit: PAGE_SIZE, offset }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      authService.register({
        username: form.username.trim(),
        password: form.password,
        role: "teacher",
        profileData: {
          teacherCode: form.teacherCode.trim(),
          fullName: form.fullName.trim(),
          gender: form.gender,
          dob: form.dob || undefined,
          phone: form.phone.trim() || undefined,
          email: form.email.trim() || undefined,
          address: form.address.trim() || undefined,
          educationLevel: form.educationLevel.trim() || undefined,
          workingYear: form.workingYear ? Number(form.workingYear) : undefined,
        },
      }),
    onSuccess: () => {
      toast.success(t("Tạo hồ sơ và tài khoản giáo viên thành công!"));
      setCreateOpen(false);
      setForm({
        username: "",
        password: "",
        teacherCode: "",
        fullName: "",
        gender: "Nam",
        dob: "",
        phone: "",
        email: "",
        address: "",
        educationLevel: "Cử nhân Sư phạm",
        workingYear: String(new Date().getFullYear()),
      });
      qc.invalidateQueries({ queryKey: ["teachers-list"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Không thể tạo giáo viên"))),
  });

  const getHomeroomName = (t: Teacher) => {
    if (!t.homeroomClass) return null;
    return typeof t.homeroomClass === "object"
      ? t.homeroomClass.className
      : t.homeroomClass;
  };

  const getDeptName = (t: Teacher) => {
    if (!t.departments) return null;
    return typeof t.departments === "object" ? t.departments.name : t.departments;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Quản lý Giáo viên")}
        description={t("Quản lý đội ngũ giáo viên, phân công môn chuyên môn, tổ bộ môn và lịch giảng dạy.")}
        actions={
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            {t("Thêm giáo viên")}
            </Button>
        }
      />

      <Card>
        {isLoading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : !res?.data.length ? (
          <div className="p-6">
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title={t("Chưa có giáo viên nào")}
              description={t("Thêm tài khoản giáo viên đầu tiên để bắt đầu phân công giảng dạy và chủ nhiệm.")}
              action={
                <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" />
                  {t("Thêm giáo viên")}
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
                    <th className="px-5 py-3.5">{t("Mã GV")}</th>
                    <th className="px-5 py-3.5">{t("Họ và tên")}</th>
                    <th className="px-5 py-3.5">{t("Tổ bộ môn / Chuyên môn")}</th>
                    <th className="px-5 py-3.5">{t("Chủ nhiệm")}</th>
                    <th className="px-5 py-3.5">{t("Liên hệ")}</th>
                    <th className="px-5 py-3.5">{t("Trạng thái")}</th>
                    <th className="px-5 py-3.5 text-right">{t("Thao tác")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ps-divider">
                  {res.data.map((teacher) => {
                    const hr = getHomeroomName(teacher);
                    const dept = getDeptName(teacher);
                    const specs = (teacher.subjectSpecialty || []).map((s) =>
                      typeof s === "object" ? s.subjectName : s
                    );
                    return (
                      <tr key={teacher._id} className="hover:bg-ps-hover">
                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-ps-link">
                          {teacher.teacherCode}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-ps-text">
                            {teacher.fullName}
                          </p>
                          <p className="text-xs text-ps-dim">
                            {teacher.educationLevel || t(teacher.gender)}
                          </p>
                        </td>
                        <td className="px-5 py-3.5">
                          {dept ? (
                            <Badge variant="navy">{dept}</Badge>
                          ) : (
                            <span className="text-xs text-ps-dim">{t("Chưa có tổ")}</span>
                          )}
                          {specs.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {specs.slice(0, 3).map((name) => (
                                <Badge key={name} variant="cyan">
                                  {name}
                                </Badge>
                              ))}
                              {specs.length > 3 && (
                                <Badge variant="outline">+{specs.length - 3}</Badge>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          {hr ? (
                            <Badge variant="success">GVCN {hr}</Badge>
                          ) : (
                            <span className="text-xs text-ps-dim">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-ps-muted">
                          <p>{teacher.phone || "—"}</p>
                          <p className="truncate max-w-[180px]">{teacher.email || ""}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge active={teacher.active} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link href={`/admin/teachers/${teacher._id}`}>
                            <Button variant="outline" size="xs">
                              <Eye className="h-3.5 w-3.5" />
                              {t("Chi tiết & Phân công")}
                              </Button>
                          </Link>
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

      {/* Create Teacher Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t("Thêm giáo viên mới")}
        description={t("Tạo đồng thời tài khoản đăng nhập Cổng Giáo viên và hồ sơ nhân sự.")}
        size="lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t("Tên đăng nhập")} required>
              <Input
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="VD: GV001"
                required
              />
            </FormField>
            <FormField label={t("Mật khẩu")} required>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="VD: 123456"
                required
              />
            </FormField>
            <FormField label={t("Mã giáo viên")} required>
              <Input
                value={form.teacherCode}
                onChange={(e) => setForm({ ...form, teacherCode: e.target.value })}
                placeholder="VD: GV001"
                required
              />
            </FormField>
            <FormField label={t("Họ và tên")} required>
              <Input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Trần Thị Minh"
                required
              />
            </FormField>
            <FormField label={t("Giới tính")} required>
              <Select
                value={form.gender}
                onChange={(e) =>
                  setForm({ ...form, gender: e.target.value as Gender })
                }
              >
                <option value="Nam">{t("Nam")}</option>
                <option value="Nữ">{t("Nữ")}</option>
              </Select>
            </FormField>
            <FormField label={t("Ngày sinh")}>
              <Input
                type="date"
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
              />
            </FormField>
            <FormField label={t("Trình độ chuyên môn")}>
              <Input
                value={form.educationLevel}
                onChange={(e) =>
                  setForm({ ...form, educationLevel: e.target.value })
                }
              />
            </FormField>
            <FormField label={t("Năm bắt đầu công tác")}>
              <Input
                type="number"
                value={form.workingYear}
                onChange={(e) => setForm({ ...form, workingYear: e.target.value })}
              />
            </FormField>
            <FormField label={t("Số điện thoại")}>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </FormField>
            <FormField label="Email">
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label={t("Địa chỉ")}>
            <Input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 border-t border-ps-divider pt-3">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>{t("Hủy")}</Button>
            <Button
              type="submit"
              variant="primary"
              loading={createMutation.isPending}
            >{t("Tạo giáo viên")}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
