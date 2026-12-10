"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, KeyRound, Plus, ShieldPlus, Trash2 } from "lucide-react";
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
import { PageHeader, TableSkeleton, Tabs } from "@/components/ui/data-helpers";
import { FormField, Input, Select } from "@/components/ui/input";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { authService } from "@/services/auth.service";
import {
  conductSettingService,
  scoreSettingService,
} from "@/services/settings.service";
import {
  CONDUCT_ENUM_LABELS,
  getErrorMessage,
  SCORE_TYPE_ENUM_LABELS,
  SEMESTERS,
} from "@/lib/utils";
import type {
  ActiveStatus,
  ConductSetting,
  ScoreType,
  Semester,
} from "@/types/domain";

export default function AdminSettingsPage() {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [tab, setTab] = useState("score");

  // ScoreType modal
  const [scoreModalOpen, setScoreModalOpen] = useState(false);
  const [editingScore, setEditingScore] = useState<ScoreType | null>(null);
  const [scoreForm, setScoreForm] = useState({
    name: "ORAL" as ScoreType["name"],
    displayName: "Kiểm tra miệng",
    defaultCoefficient: "1",
    semester: "HKI" as Semester,
    status: "active" as ActiveStatus,
  });

  // Conduct modal
  const [conductModalOpen, setConductModalOpen] = useState(false);
  const [editingConduct, setEditingConduct] = useState<ConductSetting | null>(null);
  const [deleteConductTarget, setDeleteConductTarget] =
    useState<ConductSetting | null>(null);
  const [conductForm, setConductForm] = useState({
    name: "EXCELLENT" as ConductSetting["name"],
    displayName: "Tốt",
    semester: "HKI" as Semester,
    status: "active" as ActiveStatus,
  });

  // Security forms
  const [resetUserId, setResetUserId] = useState("");
  const [resetNewPw, setResetNewPw] = useState("");
  const [newAdminUsername, setNewAdminUsername] = useState("");
  const [newAdminPw, setNewAdminPw] = useState("");

  const { data: scoreTypesRes, isLoading: loadingScores } = useQuery({
    queryKey: ["score-types-all"],
    queryFn: () => scoreSettingService.getAll({ limit: 50, offset: 0 }),
  });

  const { data: conductsRes, isLoading: loadingConducts } = useQuery({
    queryKey: ["conduct-settings-all"],
    queryFn: () => conductSettingService.getAll({ limit: 50, offset: 0 }),
  });

  const saveScoreMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: scoreForm.name,
        displayName: scoreForm.displayName.trim(),
        defaultCoefficient: Number(scoreForm.defaultCoefficient),
        semester: scoreForm.semester,
        status: scoreForm.status,
      };
      return editingScore
        ? scoreSettingService.edit(editingScore._id, payload)
        : scoreSettingService.create(payload);
    },
    onSuccess: () => {
      toast.success(
        editingScore ? t("Cập nhật loại điểm thành công!") : t("Thêm loại điểm thành công!")
      );
      setScoreModalOpen(false);
      setEditingScore(null);
      qc.invalidateQueries({ queryKey: ["score-types-all"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const saveConductMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: conductForm.name,
        displayName: conductForm.displayName.trim(),
        semester: conductForm.semester,
        status: conductForm.status,
      };
      return editingConduct
        ? conductSettingService.update(editingConduct._id, payload)
        : conductSettingService.create(payload);
    },
    onSuccess: () => {
      toast.success(
        editingConduct ? t("Cập nhật hạnh kiểm thành công!") : t("Thêm loại hạnh kiểm thành công!")
      );
      setConductModalOpen(false);
      setEditingConduct(null);
      qc.invalidateQueries({ queryKey: ["conduct-settings-all"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const deleteConductMutation = useMutation({
    mutationFn: (id: string) => conductSettingService.remove(id),
    onSuccess: () => {
      toast.success(t("Đã xóa loại hạnh kiểm!"));
      setDeleteConductTarget(null);
      qc.invalidateQueries({ queryKey: ["conduct-settings-all"] });
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const resetPwMutation = useMutation({
    mutationFn: () =>
      authService.resetPassword({
        userId: resetUserId.trim(),
        newPassword: resetNewPw,
      }),
    onSuccess: () => {
      toast.success(t("Đã cấp lại mật khẩu thành công!"));
      setResetUserId("");
      setResetNewPw("");
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  const createAdminMutation = useMutation({
    mutationFn: () =>
      authService.register({
        username: newAdminUsername.trim(),
        password: newAdminPw,
        role: "admin",
      }),
    onSuccess: () => {
      toast.success(t("Tạo tài khoản Quản trị viên mới thành công!"));
      setNewAdminUsername("");
      setNewAdminPw("");
    },
    onError: (err) => toast.error(getErrorMessage(err, t("Đã có lỗi xảy ra"))),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("Cài đặt Hệ thống")}
        description={t("Cấu hình khung đầu điểm, hệ số, danh mục hạnh kiểm theo học kỳ và bảo mật tài khoản.")}
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "score", label: t("Cài đặt Loại điểm"), count: scoreTypesRes?.total },
          { key: "conduct", label: t("Cài đặt Hạnh kiểm"), count: conductsRes?.total },
          { key: "security", label: t("Tài khoản & Bảo mật") },
        ]}
      />

      {/* SCORE TYPES TAB */}
      {tab === "score" && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t("Danh mục Loại điểm & Hệ số")}</CardTitle>
              <CardDescription>{t("Các loại điểm trạng thái Đang hoạt động sẽ được dùng để đồng bộ cột điểm trong sổ điểm")}</CardDescription>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingScore(null);
                setScoreForm({
                  name: "ORAL",
                  displayName: "Kiểm tra miệng",
                  defaultCoefficient: "1",
                  semester: "HKI",
                  status: "active",
                });
                setScoreModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              {t("Thêm loại điểm")}
              </Button>
          </CardHeader>

          {loadingScores ? (
            <TableSkeleton rows={5} cols={5} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold uppercase text-ps-muted">
                  <tr>
                    <th className="px-5 py-3.5">{t("Mã loại")}</th>
                    <th className="px-5 py-3.5">{t("Tên hiển thị")}</th>
                    <th className="px-5 py-3.5">{t("Hệ số")}</th>
                    <th className="px-5 py-3.5">{t("Học kỳ")}</th>
                    <th className="px-5 py-3.5">{t("Trạng thái")}</th>
                    <th className="px-5 py-3.5 text-right">{t("Thao tác")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ps-divider">
                  {(scoreTypesRes?.data ?? []).map((st) => (
                    <tr key={st._id} className="hover:bg-ps-hover">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-ps-link">
                        {st.name}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-ps-text">
                        {st.displayName}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant="navy">{t("Hệ số") + " "}{st.defaultCoefficient}</Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant="cyan">{st.semester}</Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge active={st.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            setEditingScore(st);
                            setScoreForm({
                              name: st.name,
                              displayName: st.displayName,
                              defaultCoefficient: String(st.defaultCoefficient),
                              semester: st.semester,
                              status: st.status,
                            });
                            setScoreModalOpen(true);
                          }}
                        >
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
      )}

      {/* CONDUCT SETTINGS TAB */}
      {tab === "conduct" && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t("Danh mục Xếp loại Hạnh kiểm")}</CardTitle>
              <CardDescription>{t("Giáo viên chủ nhiệm sử dụng danh mục này để đánh giá hạnh kiểm học sinh từng học kỳ")}</CardDescription>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingConduct(null);
                setConductForm({
                  name: "EXCELLENT",
                  displayName: "Tốt",
                  semester: "HKI",
                  status: "active",
                });
                setConductModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              {t("Thêm mức hạnh kiểm")}
              </Button>
          </CardHeader>

          {loadingConducts ? (
            <TableSkeleton rows={4} cols={5} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold uppercase text-ps-muted">
                  <tr>
                    <th className="px-5 py-3.5">{t("Mã mức")}</th>
                    <th className="px-5 py-3.5">{t("Tên hiển thị")}</th>
                    <th className="px-5 py-3.5">{t("Học kỳ")}</th>
                    <th className="px-5 py-3.5">{t("Trạng thái")}</th>
                    <th className="px-5 py-3.5 text-right">{t("Thao tác")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ps-divider">
                  {(conductsRes?.data ?? []).map((c) => (
                    <tr key={c._id} className="hover:bg-ps-hover">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-ps-link">
                        {c.name}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-ps-text">
                        {c.displayName}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant="cyan">{c.semester}</Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge active={c.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => {
                              setEditingConduct(c);
                              setConductForm({
                                name: c.name,
                                displayName: c.displayName,
                                semester: c.semester,
                                status: c.status,
                              });
                              setConductModalOpen(true);
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            {t("Sửa")}
                            </Button>
                          <Button
                            variant="ghost"
                            size="xs"
                            className="text-ps-danger-text hover:bg-ps-danger-tint"
                            onClick={() => setDeleteConductTarget(c)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* SECURITY TAB */}
      {tab === "security" && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>{t("Cấp lại mật khẩu người dùng")}</CardTitle>
                <CardDescription>{t("Quản trị viên đặt lại mật khẩu cho tài khoản Giáo viên hoặc Học sinh quên mật khẩu")}</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  resetPwMutation.mutate();
                }}
                className="space-y-4"
              >
                <FormField label={t("User ID (24 ký tự)")} required>
                  <Input
                    value={resetUserId}
                    onChange={(e) => setResetUserId(e.target.value)}
                    placeholder={t("Nhập ID tài khoản Users")}
                    required
                  />
                </FormField>
                <FormField label={t("Mật khẩu mới")} required>
                  <Input
                    type="password"
                    value={resetNewPw}
                    onChange={(e) => setResetNewPw(e.target.value)}
                    placeholder={t("Nhập mật khẩu mới")}
                    required
                  />
                </FormField>
                <Button
                  type="submit"
                  variant="primary"
                  loading={resetPwMutation.isPending}
                >
                  <KeyRound className="h-4 w-4" />
                  {t("Đặt lại mật khẩu")}
                  </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>{t("Tạo thêm tài khoản Quản trị viên")}</CardTitle>
                <CardDescription>{t("Cấp quyền Admin cho cán bộ Ban Giám Hiệu hoặc Phòng Giáo vụ")}</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createAdminMutation.mutate();
                }}
                className="space-y-4"
              >
                <FormField label={t("Tên đăng nhập Admin")} required>
                  <Input
                    value={newAdminUsername}
                    onChange={(e) => setNewAdminUsername(e.target.value)}
                    placeholder="VD: giaovu01"
                    required
                  />
                </FormField>
                <FormField label={t("Mật khẩu")} required>
                  <Input
                    type="password"
                    value={newAdminPw}
                    onChange={(e) => setNewAdminPw(e.target.value)}
                    placeholder={t("Tối thiểu 6 ký tự")}
                    required
                  />
                </FormField>
                <Button
                  type="submit"
                  variant="accent"
                  loading={createAdminMutation.isPending}
                >
                  <ShieldPlus className="h-4 w-4" />
                  {t("Tạo tài khoản Admin")}
                  </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ScoreType Modal */}
      <Modal
        open={scoreModalOpen}
        onClose={() => setScoreModalOpen(false)}
        title={editingScore ? t("Chỉnh sửa loại điểm") : t("Thêm loại điểm mới")}
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveScoreMutation.mutate();
          }}
          className="space-y-4"
        >
          <FormField label={t("Nhóm loại điểm")} required>
            <Select
              value={scoreForm.name}
              onChange={(e) => {
                const val = e.target.value as ScoreType["name"];
                setScoreForm({
                  ...scoreForm,
                  name: val,
                  displayName: SCORE_TYPE_ENUM_LABELS[val] || scoreForm.displayName,
                });
              }}
            >
              {Object.entries(SCORE_TYPE_ENUM_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {k} — {t(label)}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={t("Tên hiển thị")} required>
            <Input
              value={scoreForm.displayName}
              onChange={(e) =>
                setScoreForm({ ...scoreForm, displayName: e.target.value })
              }
              required
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label={t("Hệ số mặc định")} required>
              <Input
                type="number"
                min={1}
                max={5}
                value={scoreForm.defaultCoefficient}
                onChange={(e) =>
                  setScoreForm({ ...scoreForm, defaultCoefficient: e.target.value })
                }
                required
              />
            </FormField>
            <FormField label={t("Học kỳ")} required>
              <Select
                value={scoreForm.semester}
                onChange={(e) =>
                  setScoreForm({ ...scoreForm, semester: e.target.value as Semester })
                }
              >
                {SEMESTERS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.value}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
          {editingScore && (
            <FormField label={t("Trạng thái")}>
              <Select
                value={scoreForm.status}
                onChange={(e) =>
                  setScoreForm({ ...scoreForm, status: e.target.value as ActiveStatus })
                }
              >
                <option value="active">{t("Đang hoạt động")}</option>
                <option value="inactive">{t("Tạm ngừng")}</option>
              </Select>
            </FormField>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setScoreModalOpen(false)}>{t("Hủy")}</Button>
            <Button
              type="submit"
              variant="primary"
              loading={saveScoreMutation.isPending}
            >{t("Lưu")}</Button>
          </div>
        </form>
      </Modal>

      {/* Conduct Modal */}
      <Modal
        open={conductModalOpen}
        onClose={() => setConductModalOpen(false)}
        title={editingConduct ? t("Chỉnh sửa mức hạnh kiểm") : t("Thêm mức hạnh kiểm")}
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveConductMutation.mutate();
          }}
          className="space-y-4"
        >
          <FormField label={t("Mã xếp loại")} required>
            <Select
              value={conductForm.name}
              onChange={(e) => {
                const val = e.target.value as ConductSetting["name"];
                setConductForm({
                  ...conductForm,
                  name: val,
                  displayName: CONDUCT_ENUM_LABELS[val] || conductForm.displayName,
                });
              }}
            >
              {Object.entries(CONDUCT_ENUM_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {k} — {t(label)}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={t("Tên hiển thị")} required>
            <Input
              value={conductForm.displayName}
              onChange={(e) =>
                setConductForm({ ...conductForm, displayName: e.target.value })
              }
              required
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label={t("Học kỳ")} required>
              <Select
                value={conductForm.semester}
                onChange={(e) =>
                  setConductForm({
                    ...conductForm,
                    semester: e.target.value as Semester,
                  })
                }
              >
                {SEMESTERS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.value}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label={t("Trạng thái")}>
              <Select
                value={conductForm.status}
                onChange={(e) =>
                  setConductForm({
                    ...conductForm,
                    status: e.target.value as ActiveStatus,
                  })
                }
              >
                <option value="active">{t("Đang hoạt động")}</option>
                <option value="inactive">{t("Tạm ngừng")}</option>
              </Select>
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setConductModalOpen(false)}>{t("Hủy")}</Button>
            <Button
              type="submit"
              variant="primary"
              loading={saveConductMutation.isPending}
            >{t("Lưu")}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteConductTarget)}
        onClose={() => setDeleteConductTarget(null)}
        onConfirm={() =>
          deleteConductTarget && deleteConductMutation.mutate(deleteConductTarget._id)
        }
        title={t("Xóa mức hạnh kiểm")}
        description={t("Bạn có chắc chắn muốn xóa mức hạnh kiểm \"{0}\"?", deleteConductTarget?.displayName)}
        confirmLabel={t("Xóa")}
        loading={deleteConductMutation.isPending}
      />
    </div>
  );
}
