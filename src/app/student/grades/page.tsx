"use client";
import { useLanguage } from "@/contexts/language-context";


import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Award } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AcademicBadge, Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  EmptyState,
  PageHeader,
  TableSkeleton,
  Tabs,
} from "@/components/ui/data-helpers";
import { studentService } from "@/services/student.service";
import { formatScore } from "@/lib/utils";
import type { Semester } from "@/types/domain";

export default function StudentGradesPage() {
  const { t } = useLanguage();
  const [semester, setSemester] = useState<Semester>("HKI");

  const { data: myGrades, isLoading } = useQuery({
    queryKey: ["student-my-grades"],
    queryFn: () => studentService.getMyGrades(),
    retry: false,
  });

  const semesterSummary = useMemo(
    () => (myGrades?.summarys || []).find((s) => s.semester === semester),
    [myGrades, semester]
  );

  // Group scores by subject for selected semester
  const subjectRows = useMemo(() => {
    // When viewing CN (Cả năm), compute subject averages from HKI & HKII results (matching BE formula)
    if (semester === "CN") {
      const cnMap = new Map<
        string,
        {
          subjectId: string;
          subjectName: string;
          oral: number[];
          min15: number[];
          min45: number[];
          finalExam: number[];
          hki?: number;
          hkii?: number;
          average?: number;
        }
      >();
      for (const res of myGrades?.results || []) {
        if (res.semester !== "HKI" && res.semester !== "HKII") continue;
        const subjObj =
          typeof res.subject === "object" && res.subject ? res.subject : null;
        const sid = subjObj?._id || String(res.subject || "unknown");
        const sname = subjObj?.subjectName || t("Môn học");
        if (!cnMap.has(sid)) {
          cnMap.set(sid, {
            subjectId: sid,
            subjectName: sname,
            oral: [],
            min15: [],
            min45: [],
            finalExam: [],
          });
        }
        const entry = cnMap.get(sid)!;
        if (res.semester === "HKI") entry.hki = res.averageScore;
        if (res.semester === "HKII") entry.hkii = res.averageScore;
      }
      for (const entry of cnMap.values()) {
        if (entry.hki !== undefined && entry.hkii !== undefined) {
          entry.average = Number(((entry.hki + 2 * entry.hkii) / 3).toFixed(2));
        } else {
          entry.average = entry.hkii ?? entry.hki;
        }
      }
      return Array.from(cnMap.values());
    }

    const map = new Map<
      string,
      {
        subjectId: string;
        subjectName: string;
        oral: number[];
        min15: number[];
        min45: number[];
        finalExam: number[];
        hki?: number;
        hkii?: number;
        average?: number;
      }
    >();

    for (const sc of myGrades?.scores || []) {
      const st =
        typeof sc.scoreTypeId === "object" && sc.scoreTypeId ? sc.scoreTypeId : null;
      if (st && st.semester !== semester) continue;
      const subjObj =
        typeof sc.subjectId === "object" && sc.subjectId ? sc.subjectId : null;
      const sid = subjObj?._id || String(sc.subjectId || "unknown");
      const sname = subjObj?.subjectName || t("Môn học");

      if (!map.has(sid)) {
        map.set(sid, {
          subjectId: sid,
          subjectName: sname,
          oral: [],
          min15: [],
          min45: [],
          finalExam: [],
        });
      }

      if (sc.score !== null && sc.score !== undefined) {
        const entry = map.get(sid)!;
        if (st?.name === "ORAL") entry.oral.push(sc.score);
        else if (st?.name === "15MIN") entry.min15.push(sc.score);
        else if (st?.name === "45MIN") entry.min45.push(sc.score);
        else if (st?.name === "FINAL") entry.finalExam.push(sc.score);
      }
    }

    for (const res of myGrades?.results || []) {
      if (res.semester !== semester) continue;
      const subjObj =
        typeof res.subject === "object" && res.subject ? res.subject : null;
      const sid = subjObj?._id || String(res.subject || "unknown");
      const sname = subjObj?.subjectName || t("Môn học");

      if (!map.has(sid)) {
        map.set(sid, {
          subjectId: sid,
          subjectName: sname,
          oral: [],
          min15: [],
          min45: [],
          finalExam: [],
        });
      }
      map.get(sid)!.average = res.averageScore;
    }

    return Array.from(map.values());
  }, [myGrades, semester, t]);

  const chartData = subjectRows
    .filter((r) => r.average !== undefined)
    .map((r) => ({
      name: r.subjectName,
      avg: Number(r.average?.toFixed(2)),
    }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("Bảng điểm & Kết quả Học tập")}
        description={t("Tra cứu chi tiết từng đầu điểm, điểm trung bình môn và xếp loại học lực theo từng học kỳ.")}
        badge={<Badge variant="cyan">Student Report Card</Badge>}
      />

      <Tabs
        active={semester}
        onChange={(k) => setSemester(k as Semester)}
        tabs={[
          { key: "HKI", label: t("Học kỳ I (HKI)") },
          { key: "HKII", label: t("Học kỳ II (HKII)") },
          { key: "CN", label: t("Cả năm (CN)") },
        ]}
      />

      {/* Semester Summary Banner */}
      {semesterSummary && (
        <div className="grid gap-4 rounded-2xl bg-gradient-to-r from-[#0F1E36] to-[#1668E3] p-6 text-white sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">{t("Điểm trung bình (")}{semester})
            </p>
            <p className="mt-1 font-heading text-4xl font-extrabold text-white tabular-nums">
              {formatScore(semesterSummary.gpa)}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">{t("Xếp loại Học lực")}</p>
            <div className="mt-2.5">
              <AcademicBadge ability={semesterSummary.academicAbility} />
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">{t("Xếp loại Hạnh kiểm")}</p>
            <p className="mt-2 font-heading text-xl font-bold">
              {semesterSummary.conduct || t("Chưa đánh giá")}
            </p>
          </div>
        </div>
      )}

      {/* Detailed Subject Table */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>{t("Chi tiết Bảng điểm các môn (")}{semester})</CardTitle>
            <CardDescription>{t("Tổng hợp các cột điểm Miệng, 15 phút, 1 tiết, Cuối kỳ và Điểm trung bình môn")}</CardDescription>
          </div>
        </CardHeader>

        {isLoading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : subjectRows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Award className="h-6 w-6" />}
              title={t("Chưa có dữ liệu điểm cho {0}", semester)}
              description={t("Điểm các môn học sẽ xuất hiện tại đây sau khi giáo viên bộ môn cập nhật.")}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ps-border bg-ps-subtle text-xs font-bold uppercase text-ps-muted">
                {semester === "CN" ? (
                  <tr>
                    <th className="px-5 py-3.5">{t("Môn học")}</th>
                    <th className="px-4 py-3.5 text-center">{t("TB Học kỳ I")}</th>
                    <th className="px-4 py-3.5 text-center">{t("TB Học kỳ II")}</th>
                    <th className="px-5 py-3.5 text-right">{t("TB Cả năm (HKI + 2×HKII)/3")}</th>
                  </tr>
                ) : (
                  <tr>
                    <th className="px-5 py-3.5">{t("Môn học")}</th>
                    <th className="px-4 py-3.5 text-center">{t("Miệng (HS1)")}</th>
                    <th className="px-4 py-3.5 text-center">{t("15 phút (HS1)")}</th>
                    <th className="px-4 py-3.5 text-center">{t("1 tiết (HS2)")}</th>
                    <th className="px-4 py-3.5 text-center">{t("Cuối kỳ (HS3)")}</th>
                    <th className="px-5 py-3.5 text-right">{t("Điểm TB môn")}</th>
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-ps-divider">
                {subjectRows.map((row) =>
                  semester === "CN" ? (
                    <tr key={row.subjectId} className="hover:bg-ps-hover">
                      <td className="px-5 py-3.5 font-semibold text-ps-text">
                        {row.subjectName}
                      </td>
                      <td className="px-4 py-3.5 text-center tabular-nums text-ps-muted">
                        {formatScore(row.hki)}
                      </td>
                      <td className="px-4 py-3.5 text-center tabular-nums text-ps-muted">
                        {formatScore(row.hkii)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-heading font-bold tabular-nums text-ps-link">
                        {formatScore(row.average)}
                      </td>
                    </tr>
                  ) : (
                    <tr key={row.subjectId} className="hover:bg-ps-hover">
                      <td className="px-5 py-3.5 font-semibold text-ps-text">
                        {row.subjectName}
                      </td>
                      <td className="px-4 py-3.5 text-center tabular-nums text-ps-muted">
                        {row.oral.length ? row.oral.join("  •  ") : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-center tabular-nums text-ps-muted">
                        {row.min15.length ? row.min15.join("  •  ") : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-center tabular-nums text-ps-muted">
                        {row.min45.length ? row.min45.join("  •  ") : "—"}
                      </td>
                      <td className="px-4 py-3.5 text-center tabular-nums text-ps-muted">
                        {row.finalExam.length ? row.finalExam.join("  •  ") : "—"}
                      </td>
                      <td className="px-5 py-3.5 text-right font-heading font-bold tabular-nums text-ps-link">
                        {formatScore(row.average)}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Visual Chart */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t("Biểu đồ Điểm trung bình các môn (")}{semester})</CardTitle>
              <CardDescription>{t("Thang điểm 0 – 10")}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--ps-divider)" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: "var(--ps-muted)" }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 12, fill: "var(--ps-muted)" }} />
                  <Tooltip
                    cursor={{ fill: "var(--ps-subtle)" }}
                    itemStyle={{ color: "var(--ps-text)" }}
                    contentStyle={{
                      borderColor: "var(--ps-border)",
                      backgroundColor: "var(--ps-surface)",
                      color: "var(--ps-text)",
                    }}
                  />
                  <Bar
                    dataKey="avg"
                    name={t("Điểm TB")}
                    fill="#1668E3"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
