"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  Eye,
  FileSpreadsheet,
  Plus,
  Search,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, StatusBadge } from "@/components/ui/badge";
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
import { Modal } from "@/components/ui/modal";
import { authService } from "@/services/auth.service";
import { classService } from "@/services/class.service";
import { studentService } from "@/services/student.service";
import { formatDate, getErrorMessage } from "@/lib/utils";
import type { Gender, Student } from "@/types/domain";

const PAGE_SIZE = 12;

export default function AdminStudentsPage() {
  const { locale, t } = useLanguage();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<"all" | "unassigned">("all");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "unassigned") {
      setActiveTab("unassigned");
    }
  }, []);
  const [search, setSearch] = useState("");
  const [classId, setClassId] = useState("");
  const [schoolYear, setSchoolYear] = useState("");
  const [offset, setOffset] = useState(0);

  // Selection for arranging unassigned students into class
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetClassId, setTargetClassId] = useState("");

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  // Create Student form
  const [form, setForm] = useState({
    username: "",
    password: "",
    studentCode: "",
    fullName: "",
    dob: "",
    gender: "Nam" as Gender,
    address: "",
    phone: "",
    email: "",
    admissionYear: String(new Date().getFullYear()),
  });

  // Excel import state
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const { data: classOptions = [] } = useQuery({
    queryKey: ["classes-all-ids"],
    queryFn: () => classService.getAllIds(),
  });

  const { data: totalStudentsCount } = useQuery({
    queryKey: ["students-total-count"],
    queryFn: () => studentService.count(),
  });

  const { data: studentsRes, isLoading } = useQuery({
    queryKey: ["students-list", { search, classId, schoolYear, offset }],
    queryFn: () =>
      studentService.getAll({
        limit: PAGE_SIZE,
        offset,
        search: search.trim() || undefined,
        classId: classId || undefined,
        schoolYear: schoolYear.trim() || undefined,
      }),
    enabled: activeTab === "all",
  });

  const { data: unassignedRes, isLoading: loadingUnassigned } = useQuery({
    queryKey: ["students-unassigned", { search }],
    queryFn: () =>
      studentService.getNotInClass({
        search: search.trim() || undefined,
      }),
    enabled: activeTab === "unassigned",
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      return authService.register({
        username: form.username.trim(),
        password: form.password,
        role: "student",
        profileData: {
          studentCode: form.studentCode.trim(),
          fullName: form.fullName.trim(),
          dob: form.dob || undefined,
          gender: form.gender,
          address: form.address.trim() || undefined,
          phone: form.phone.trim() || undefined,
          email: form.email.trim() || undefined,
          admissionYear: form.admissionYear ? Number(form.admissionYear) : undefined,
        },
      });
    },
    onSuccess: () => {
      toast.success(t("Tạo hồ sơ và tài khoản học sinh thành công!"));
      setCreateOpen(false);
      setForm({
        username: "",
        password: "",
        studentCode: "",
        fullName: "",
        dob: "",
        gender: "Nam",
        address: "",
        phone: "",
        email: "",
        admissionYear: String(new Date().getFullYear()),
      });
      qc.invalidateQueries({ queryKey: ["students-list"] });
      qc.invalidateQueries({ queryKey: ["students-unassigned"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Không thể tạo học sinh"))),
  });

  const arrangeMutation = useMutation({
    mutationFn: () => classService.arrangeStudents(selectedIds, targetClassId),
    onSuccess: () => {
      toast.success(t("Đã xếp {0} học sinh vào lớp thành công!", selectedIds.length));
      setSelectedIds([]);
      setTargetClassId("");
      qc.invalidateQueries({ queryKey: ["students-list"] });
      qc.invalidateQueries({ queryKey: ["students-unassigned"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Không thể xếp lớp"))),
  });

  const importMutation = useMutation({
    mutationFn: async () => {
      if (!excelFile) throw new Error(t("Vui lòng chọn file Excel (.xlsx)"));
      return studentService.importExcel(excelFile);
    },
    onSuccess: (res) => {
      setImportErrors([]);
      toast.success(res.message || t("Import thành công {0} học sinh!", res.imported));
      setExcelFile(null);
      setImportOpen(false);
      qc.invalidateQueries({ queryKey: ["students-list"] });
      qc.invalidateQueries({ queryKey: ["students-unassigned"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-stats"] });
    },
    onError: (err: unknown) => {
      const errObj = err as { response?: { data?: { errors?: string[] } } };
      if (errObj?.response?.data?.errors) {
        setImportErrors(errObj.response.data.errors);
      }
      toast.error(getErrorMessage(err, t("Import Excel thất bại")));
    },
  });

  const handleDownloadTemplate = async () => {
    try {
      const blob = await studentService.downloadExcelTemplate();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Student_Import_Template.xlsx";
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t("Đã tải file mẫu Excel!"));
    } catch (err) {
      toast.error(getErrorMessage(err, t("Không thể tải file mẫu")));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const currentClassName = (s: Student) => {
    if (!s.currentClass) return null;
    return typeof s.currentClass === "object" ? s.currentClass.className : s.currentClass;
  };

  const hasFilters = Boolean(search.trim() || classId || schoolYear.trim());
  const effectiveTotal = !hasFilters
    ? totalStudentsCount ?? studentsRes?.total ?? 0
    : studentsRes && studentsRes.data.length === PAGE_SIZE
    ? offset + PAGE_SIZE + 1
    : offset + (studentsRes?.data.length ?? 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Quản lý Học sinh")}
        description={t("Tra cứu hồ sơ, tạo tài khoản, nhập danh sách từ Excel và phân bổ học sinh vào lớp.")}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <FileSpreadsheet className="h-4 w-4 text-ps-success" />
              Import Excel
            </Button>
            <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              {t("Thêm học sinh")}
              </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          active={activeTab}
          onChange={(k) => {
            setActiveTab(k as "all" | "unassigned");
            setOffset(0);
            setSelectedIds([]);
          }}
          tabs={[
            {
              key: "all",
              label: t("Tất cả học sinh"),
              count: totalStudentsCount ?? studentsRes?.total,
            },
            {
              key: "unassigned",
              label: t("Chưa xếp lớp"),
              count: unassignedRes?.total,
            },
          ]}
        />
      </div>

      {/* Filters & Arrange Toolbar */}
      <Card>
        <div className="flex flex-col gap-3 border-b border-ps-divider p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative min-w-[230px] flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ps-dim" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setOffset(0);
                }}
                placeholder={t("Tìm theo mã HS, họ tên, email...")}
                className="pl-9"
              />
            </div>

            {activeTab === "all" && (
              <>
                <Select
                  value={classId}
                  onChange={(e) => {
                    setClassId(e.target.value);
                    setOffset(0);
                  }}
                  className="w-44"
                >
                  <option value="">{t("Tất cả lớp học")}</option>
                  {classOptions.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.className} {c.schoolYear ? `(${c.schoolYear})` : ""}
                    </option>
                  ))}
                </Select>

                <Input
                  value={schoolYear}
                  onChange={(e) => {
                    setSchoolYear(e.target.value);
                    setOffset(0);
                  }}
                  placeholder={t("Năm học (VD: 2024-2025)")}
                  className="w-44"
                />
              </>
            )}
          </div>

          {activeTab === "unassigned" && selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-ps-info-border bg-ps-info-tint px-3 py-2">
              <span className="text-xs font-bold text-ps-link">{t("Đã chọn") + " "}{selectedIds.length} HS
              </span>
              <Select
                value={targetClassId}
                onChange={(e) => setTargetClassId(e.target.value)}
                className="h-8.5 w-44 text-xs"
              >
                <option value="">{t("Chọn lớp đích...")}</option>
                {classOptions.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.className} ({c.schoolYear})
                  </option>
                ))}
              </Select>
              <Button
                variant="primary"
                size="sm"
                disabled={!targetClassId}
                loading={arrangeMutation.isPending}
                onClick={() => arrangeMutation.mutate()}
              >
                <UserPlus className="h-3.5 w-3.5" />
                {t("Xếp vào lớp")}
                </Button>
            </div>
          )}
        </div>

        {/* Table Content */}
        {activeTab === "all" ? (
          isLoading ? (
            <TableSkeleton rows={6} cols={6} />
          ) : !studentsRes?.data.length ? (
            <div className="p-6">
              <EmptyState
                icon={<Users className="h-6 w-6" />}
                title={t("Chưa có học sinh nào")}
                description={t("Hãy thêm học sinh mới hoặc sử dụng tính năng Import Excel để nhập danh sách nhanh.")}
                action={
                  <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
                    <Plus className="h-4 w-4" />
                    {t("Thêm học sinh đầu tiên")}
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
                      <th className="px-5 py-3.5">{t("Mã HS")}</th>
                      <th className="px-5 py-3.5">{t("Họ và tên")}</th>
                      <th className="px-5 py-3.5">{t("Giới tính / Ngày sinh")}</th>
                      <th className="px-5 py-3.5">{t("Lớp hiện tại")}</th>
                      <th className="px-5 py-3.5">{t("Liên hệ")}</th>
                      <th className="px-5 py-3.5">{t("Trạng thái")}</th>
                      <th className="px-5 py-3.5 text-right">{t("Thao tác")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ps-divider">
                    {studentsRes.data.map((student) => {
                      const cls = currentClassName(student);
                      return (
                        <tr
                          key={student._id}
                          className="transition-colors hover:bg-ps-hover"
                        >
                          <td className="px-5 py-3.5 font-mono text-xs font-bold text-ps-link">
                            {student.studentCode}
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-ps-text">
                              {student.fullName}
                            </p>
                            {student.admissionYear && (
                              <p className="text-xs text-ps-dim">{t("Khóa") + " "}{student.admissionYear}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-ps-muted">
                            <Badge variant={student.gender === "Nam" ? "navy" : "cyan"}>
                              {t(student.gender)}
                            </Badge>
                            <p className="mt-1 tabular-nums text-ps-muted">
                              {formatDate(student.dob, locale)}
                            </p>
                          </td>
                          <td className="px-5 py-3.5">
                            {cls ? (
                              <Badge variant="navy">{cls}</Badge>
                            ) : (
                              <Badge variant="warning">{t("Chưa xếp lớp")}</Badge>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-ps-muted">
                            <p>{student.phone || "—"}</p>
                            <p className="truncate max-w-[180px]">
                              {student.email || ""}
                            </p>
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge active={student.active} />
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <Link href={`/admin/students/${student._id}`}>
                              <Button variant="outline" size="xs">
                                <Eye className="h-3.5 w-3.5" />
                                {t("Hồ sơ")}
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
                total={effectiveTotal}
                limit={PAGE_SIZE}
                offset={offset}
                onPageChange={setOffset}
              />
            </>
          )
        ) : loadingUnassigned ? (
          <TableSkeleton rows={5} cols={5} />
        ) : !unassignedRes?.data.length ? (
          <div className="p-6">
            <EmptyState
              title={t("Tất cả học sinh đã được xếp lớp")}
              description={t("Hiện không còn học sinh nào đang chờ phân lớp.")}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold uppercase tracking-wider text-ps-muted">
                <tr>
                  <th className="w-12 px-5 py-3.5">
                    <input
                      type="checkbox"
                      checked={
                        unassignedRes.data.length > 0 &&
                        selectedIds.length === unassignedRes.data.length
                      }
                      onChange={(e) =>
                        setSelectedIds(
                          e.target.checked
                            ? unassignedRes.data.map((s) => s._id)
                            : []
                        )
                      }
                    />
                  </th>
                  <th className="px-5 py-3.5">{t("Mã HS")}</th>
                  <th className="px-5 py-3.5">{t("Họ và tên")}</th>
                  <th className="px-5 py-3.5">{t("Giới tính")}</th>
                  <th className="px-5 py-3.5">{t("Ngày sinh")}</th>
                  <th className="px-5 py-3.5">{t("Năm nhập học")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ps-divider">
                {unassignedRes.data.map((student) => (
                  <tr key={student._id} className="hover:bg-ps-hover">
                    <td className="px-5 py-3.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(student._id)}
                        onChange={() => toggleSelect(student._id)}
                      />
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-ps-link">
                      {student.studentCode}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-ps-text">
                      {student.fullName}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={student.gender === "Nam" ? "navy" : "cyan"}>
                        {t(student.gender)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs tabular-nums text-ps-muted">
                      {formatDate(student.dob, locale)}
                    </td>
                    <td className="px-5 py-3.5 text-xs tabular-nums text-ps-muted">
                      {student.admissionYear || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Create Student Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t("Thêm học sinh mới")}
        description={t("Hệ thống sẽ đồng thời tạo tài khoản đăng nhập Cổng Học sinh và hồ sơ học vụ.")}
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
                placeholder={t("VD: HS001 hoặc nguyenvana")}
                required
              />
            </FormField>
            <FormField label={t("Mật khẩu khởi tạo")} required>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="VD: 123456"
                required
              />
            </FormField>
            <FormField label={t("Mã học sinh")} required>
              <Input
                value={form.studentCode}
                onChange={(e) => setForm({ ...form, studentCode: e.target.value })}
                placeholder="VD: HS001"
                required
              />
            </FormField>
            <FormField label={t("Họ và tên")} required>
              <Input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Nguyễn Văn A"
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
            <FormField label={t("Số điện thoại")}>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0901234567"
              />
            </FormField>
            <FormField label="Email">
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="student@school.edu.vn"
              />
            </FormField>
            <FormField label={t("Năm nhập học")}>
              <Input
                type="number"
                value={form.admissionYear}
                onChange={(e) =>
                  setForm({ ...form, admissionYear: e.target.value })
                }
              />
            </FormField>
            <FormField label={t("Địa chỉ")}>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder={t("Số nhà, đường, quận/huyện...")}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-ps-divider">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>{t("Hủy")}</Button>
            <Button
              type="submit"
              variant="primary"
              loading={createMutation.isPending}
            >{t("Tạo học sinh")}</Button>
          </div>
        </form>
      </Modal>

      {/* Excel Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => {
          setImportOpen(false);
          setImportErrors([]);
        }}
        title={t("Import danh sách học sinh từ Excel")}
        description={t("Tải file mẫu chuẩn, điền dữ liệu và tải lên để khởi tạo hàng loạt học sinh.")}
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-ps-info-border bg-ps-info-tint p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-ps-text">{t("Bước 1: Tải file mẫu Excel chuẩn")}</p>
              <p className="mt-0.5 text-xs text-ps-muted">{t("Ngày sinh định dạng") + " "}<code>dd/mm/yyyy</code>{t(", Giới tính chính xác là")}{" "}
                <strong>Nam</strong>{" " + t("hoặc") + " "}<strong>Nữ</strong>{t(". Nhớ xóa dòng mẫu & hướng dẫn trước khi tải lên.")}</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={handleDownloadTemplate}
              className="shrink-0"
            >
              <Download className="h-4 w-4" />
              {t("Tải file mẫu (.xlsx)")}
              </Button>
          </div>

          <div className="rounded-xl border-2 border-dashed border-ps-outline bg-ps-subtle p-6 text-center">
            <Upload className="mx-auto h-8 w-8 text-[#1668E3]" />
            <p className="mt-2 text-sm font-semibold text-ps-text">
              {excelFile ? excelFile.name : t("Chọn file Excel (.xlsx, .xls) để tải lên")}
            </p>
            <p className="mt-1 text-xs text-ps-dim">{t("File chỉ gồm dòng 1 (Header) và từ dòng 2 trở đi là dữ liệu học sinh thực tế.")}</p>
            <label className="mt-4 inline-block">
              <input
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setExcelFile(file);
                  setImportErrors([]);
                }}
              />
              <span className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-ps-border bg-ps-surface px-4 py-2 text-xs font-semibold text-ps-link shadow-xs hover:bg-ps-cloud">{t("Chọn tệp từ máy tính")}</span>
            </label>
          </div>

          {importErrors.length > 0 && (
            <div className="max-h-44 overflow-y-auto rounded-xl border border-ps-danger-border bg-ps-danger-tint p-4">
              <p className="text-xs font-bold text-ps-danger-text">{t("Phát hiện") + " "}{importErrors.length}{" " + t("lỗi trong file Excel:")}</p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-ps-danger-text">
                {importErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-ps-divider pt-3">
            <Button variant="outline" onClick={() => setImportOpen(false)}>{t("Đóng")}</Button>
            <Button
              variant="accent"
              disabled={!excelFile}
              loading={importMutation.isPending}
              onClick={() => importMutation.mutate()}
            >
              <Upload className="h-4 w-4" />
              {t("Bắt đầu Import")}
              </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
