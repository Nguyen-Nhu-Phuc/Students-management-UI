"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  MessageCircle,
  Move,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { BrandLogo } from "@/components/ui/brand-logo";
import { getHomePathForRole, useAuth } from "@/contexts/auth-context";
import { cn } from "@/lib/utils";

type RoleTabKey = "admin" | "teacher" | "student";

const HERO_SCENES = [
  {
    id: "gradebook",
    step: "01",
    chipLabel: "Sổ điểm tức thì",
    headlineLead: "Dạy học không rào cản.",
    headlineAccent: "Mọi điểm số đều rõ ràng.",
    tagline: "Chấm điểm dạng bảng tính, đồng bộ hệ số và chốt GPA tự động trong vài giây.",
    liveTag: "Sổ điểm 10A1 • Toán học",
    liveValue: "TB 8.9 · Xếp loại Giỏi",
  },
  {
    id: "timetable",
    step: "02",
    chipLabel: "TKB kéo thả",
    headlineLead: "Đổi lịch không lo trùng.",
    headlineAccent: "Kéo thả là xong ngay.",
    tagline: "Sinh thời khóa biểu Sáng/Chiều tự động và kéo chuột đổi tiết có kiểm tra trùng lịch giáo viên.",
    liveTag: "Thứ 3 Tiết 2 ↔ Thứ 5 Tiết 4",
    liveValue: "Không trùng lịch GV ✓",
  },
  {
    id: "onboarding",
    step: "03",
    chipLabel: "Nhập lớp 1 chạm",
    headlineLead: "Cả trường trên một nhịp.",
    headlineAccent: "Vận hành gọn nhẹ mỗi ngày.",
    tagline: "Import hàng trăm học sinh từ Excel, xếp lớp hàng loạt và kết nối tức thì 3 cổng làm việc.",
    liveTag: "Import Excel • Khối 10",
    liveValue: "42/42 học sinh hợp lệ ✓",
  },
] as const;

const THREE_PILLARS = [
  {
    title: "Nâng tầm Quản lý Học tập",
    desc: "Nâng cao thành tích học sinh với trung tâm học tập hợp nhất toàn bộ nền tảng, dữ liệu hồ sơ, sổ điểm và thời khóa biểu tại một nơi.",
  },
  {
    title: "Một Nền tảng cho Mọi Khối lớp",
    desc: "Hỗ trợ Ban Giám Hiệu, giáo viên và học sinh xuyên suốt hành trình học tập từ lúc nhập học đến tổng kết cuối năm.",
  },
  {
    title: "Thêm Thời gian cho Giáo viên & Học sinh",
    desc: "Giảm thiểu thao tác trùng lặp nhờ Import Excel, đồng bộ cột điểm và kéo thả thời khóa biểu để giáo viên tập trung giảng dạy.",
  },
];

const ROLE_TABS: {
  key: RoleTabKey;
  label: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  bullets: string[];
  stats: { label: string; value: string }[];
}[] = [
  {
    key: "admin",
    label: "Ban Giám Hiệu & Quản trị",
    badge: "ADMIN SIS",
    icon: ShieldCheck,
    title: "Điều hành toàn trường từ một hệ thống thống nhất",
    desc: "Quản lý hồ sơ học sinh, đội ngũ giáo viên, khối lớp, lớp học, tổ bộ môn, phân bổ tiết học và cấu hình điểm số từ một bảng điều khiển duy nhất.",
    bullets: [
      "Import hàng loạt hồ sơ & tài khoản học sinh từ file mẫu Excel (.xlsx)",
      "Sinh thời khóa biểu tự động & kéo thả đổi tiết có kiểm tra trùng lịch giáo viên",
      "Xếp lớp, chuyển lớp, xét lên lớp hàng loạt và tính tổng kết GPA toàn khối",
    ],
    stats: [
      { label: "Phân hệ SIS", value: "12+" },
      { label: "Sĩ số quản lý", value: "1,248" },
      { label: "Đồng bộ dữ liệu", value: "100%" },
    ],
  },
  {
    key: "teacher",
    label: "Giáo viên",
    badge: "UNIFIED CLASSROOM",
    icon: BookOpen,
    title: "Sổ điểm thông minh & Lớp chủ nhiệm trong tầm tay",
    desc: "Tiết kiệm hàng giờ nhập liệu mỗi tuần với sổ điểm điện tử dạng bảng tính, đồng bộ cột điểm chuẩn, đánh giá hạnh kiểm và lịch giảng dạy tuần.",
    bullets: [
      "Nhập điểm hàng loạt cho nhiều học sinh cùng lúc với kiểm tra thang điểm 0–10",
      "Thêm cột điểm miệng, 15 phút, 1 tiết, cuối kỳ cho cả lớp hoặc từng học sinh",
      "Quản lý lớp chủ nhiệm, đánh giá hạnh kiểm và chốt xếp loại học lực tự động",
    ],
    stats: [
      { label: "Lớp giảng dạy", value: "5 lớp" },
      { label: "Tiết / tuần", value: "18 tiết" },
      { label: "Tiết kiệm / tuần", value: "10–20h" },
    ],
  },
  {
    key: "student",
    label: "Học sinh",
    badge: "STUDENT PORTAL",
    icon: GraduationCap,
    title: "Tra cứu điểm số và thời khóa biểu minh bạch",
    desc: "Giao diện gọn gàng giúp học sinh theo dõi chi tiết từng đầu điểm, điểm trung bình HKI/HKII/Cả năm, biểu đồ học lực và lịch học mỗi ngày.",
    bullets: [
      "Xem đầy đủ điểm Miệng, 15 phút, 1 tiết, Cuối kỳ và điểm TB từng môn",
      "Biểu đồ trực quan theo dõi tiến độ GPA qua các học kỳ HKI, HKII và Cả năm",
      "Lịch học hôm nay và thời khóa biểu tuần đồng bộ trực tiếp từ nhà trường",
    ],
    stats: [
      { label: "GPA Học kỳ I", value: "8.72" },
      { label: "Học lực", value: "Giỏi" },
      { label: "Hạnh kiểm", value: "Tốt" },
    ],
  },
];

const CORE_CAPABILITIES = [
  {
    icon: FileSpreadsheet,
    title: "Sổ điểm điện tử Unified Gradebook",
    desc: "Chỉnh sửa điểm trực tiếp trên bảng tính, validate thang điểm 0–10 và lưu hàng loạt chỉ với một thao tác.",
  },
  {
    icon: Move,
    title: "Thời khóa biểu Tự động & Kéo thả",
    desc: "Sinh lịch học Sáng/Chiều theo phân bổ số tiết khối, hỗ trợ kéo thả đổi tiết và tự động kiểm tra trùng lịch giáo viên.",
  },
  {
    icon: Users,
    title: "Quản trị Học sinh & Import Excel",
    desc: "Tải file mẫu chuẩn, nhập hàng trăm học sinh kèm tài khoản đăng nhập và phân lớp nhanh chóng.",
  },
  {
    icon: Layers,
    title: "Cơ cấu Tổ bộ môn & Phân công",
    desc: "Tổ chức khoa học theo Khối lớp, Lớp học, Tổ bộ môn, Tổ trưởng chuyên môn và phân công giảng dạy.",
  },
  {
    icon: CalendarClock,
    title: "Tổng kết Học kỳ & Xếp loại tự động",
    desc: "Tự động tính điểm trung bình môn, GPA HKI/HKII/CN kết hợp môn chính và hạnh kiểm để xếp loại Giỏi/Khá/TB/Yếu.",
  },
  {
    icon: ShieldCheck,
    title: "Phân quyền JWT & Bảo mật cao",
    desc: "Kiểm soát truy cập chặt chẽ theo vai trò Admin, Giáo viên, Học sinh với refresh token và thu hồi phiên.",
  },
];

const FAQ_ITEMS = [
  {
    q: "Học sinh có thể theo dõi đầy đủ điểm số và thời khóa biểu theo thời gian thực không?",
    a: "Có. Ngay khi giáo viên lưu điểm trên Sổ điểm điện tử hoặc Ban Giám Hiệu cập nhật Thời khóa biểu, học sinh đăng nhập Cổng Học sinh sẽ thấy ngay điểm chi tiết từng môn, GPA học kỳ, hạnh kiểm và lịch học tuần mới nhất.",
  },
  {
    q: "Hệ thống kết nối giữa Quản trị SIS, Sổ điểm và Thời khóa biểu như thế nào?",
    a: "Tất cả phân hệ dùng chung một cơ sở dữ liệu MySQL hợp nhất. Khi tạo lớp, phân công giáo viên bộ môn hoặc thay đổi môn học, dữ liệu tự động đồng bộ sang Sổ điểm điện tử, Lớp chủ nhiệm và bộ sinh Thời khóa biểu.",
  },
  {
    q: "Giáo viên chủ nhiệm và giáo viên bộ môn có không gian làm việc khác nhau ra sao?",
    a: "Giáo viên bộ môn tập trung vào Sổ điểm theo lớp/môn được phân công và Lịch giảng dạy tuần. Nếu được bổ nhiệm làm GVCN, giáo viên có thêm mục Lớp chủ nhiệm để đánh giá hạnh kiểm và chạy tổng kết học kỳ cho cả lớp.",
  },
  {
    q: "Nhà trường có thể nhập học sinh từ Excel và kéo thả chỉnh sửa thời khóa biểu không?",
    a: "Hoàn toàn được. Cổng Admin hỗ trợ tải file mẫu .xlsx, nhập hàng loạt học sinh kèm tài khoản đăng nhập và báo lỗi từng dòng nếu sai định dạng. Ở màn hình Thời khóa biểu, Admin có thể kéo thả chuột trực tiếp để chuyển tiết hoặc hoán đổi hai tiết học với kiểm tra trùng lịch từ Backend.",
  },
];

function SchoologyNetworkIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <circle cx="14" cy="14" r="2.6" stroke="#14171F" strokeWidth="1.5" />
      <circle cx="14" cy="6.2" r="2.3" stroke="#14171F" strokeWidth="1.5" />
      <circle cx="14" cy="21.8" r="2.3" stroke="#14171F" strokeWidth="1.5" />
      <circle cx="7.2" cy="10.1" r="2.3" stroke="#14171F" strokeWidth="1.5" />
      <circle cx="20.8" cy="10.1" r="2.3" stroke="#14171F" strokeWidth="1.5" />
      <circle cx="7.2" cy="17.9" r="2.3" stroke="#14171F" strokeWidth="1.5" />
      <circle cx="20.8" cy="17.9" r="2.3" stroke="#14171F" strokeWidth="1.5" />
      <path
        d="M14 8.5V11.4M14 16.6V19.5M9.2 11.3L11.7 12.7M16.3 15.3L18.8 16.7M18.8 11.3L16.3 12.7M11.7 15.3L9.2 16.7"
        stroke="#14171F"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export default function LandingPage() {
  const { t } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [heroIdx, setHeroIdx] = useState(0);
  const [activeRoleKey, setActiveRoleKey] = useState<RoleTabKey>("admin");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [showBubble, setShowBubble] = useState(true);

  const heroScene = HERO_SCENES[heroIdx];
  const portalHref = isAuthenticated ? getHomePathForRole(user?.role) : "/login";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setHeroIdx((prev) => (prev + 1) % HERO_SCENES.length);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [heroIdx]);

  return (
    <div className="min-h-screen bg-ps-surface text-ps-text">
      {/* =====================================================================
          HEADER: Transparent over Hero -> Floating White Rounded Card on scroll
          (Exact behavior from PowerSchool Learning Management screenshots)
      ===================================================================== */}
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-300",
          scrolled ? "px-4 pt-3 sm:px-6" : "px-0 pt-0"
        )}
      >
        <div
          className={cn(
            "mx-auto flex items-center justify-between gap-3 transition-all duration-300",
            scrolled
              ? "h-16 max-w-6xl rounded-xl border border-black/8 bg-white/98 px-4 sm:px-5 shadow-[0_10px_30px_rgba(0,0,0,0.12)] backdrop-blur-md dark:border-ps-border dark:bg-ps-surface/98"
              : "h-20 max-w-7xl bg-transparent px-4 sm:px-8"
          )}
        >
          <div className="flex min-w-0 items-center gap-6 xl:gap-10">
            <Link href="/" aria-label="PowerSchool" className="shrink-0">
              <span className="min-[420px]:hidden">
                <BrandLogo variant={scrolled ? "dark" : "light"} compact />
              </span>
              <span className="hidden min-[420px]:inline-flex">
                <BrandLogo variant={scrolled ? "dark" : "light"} />
              </span>
            </Link>

            <nav
              className={cn(
                "hidden shrink-0 items-center gap-5 xl:gap-7 text-sm font-semibold whitespace-nowrap lg:flex",
                scrolled ? "text-[#14171F] dark:text-white" : "text-white"
              )}
            >
              <a
                href="#ecosystem"
                className={cn(
                  "whitespace-nowrap transition-colors",
                  scrolled ? "hover:text-[#1668E3]" : "hover:text-white/75"
                )}
              >
                {t("Hệ sinh thái")}
              </a>
              <a
                href="#roles"
                className={cn(
                  "whitespace-nowrap transition-colors",
                  scrolled ? "hover:text-[#1668E3]" : "hover:text-white/75"
                )}
              >
                {t("Cổng thông tin")}
              </a>
              <a
                href="#capabilities"
                className={cn(
                  "whitespace-nowrap transition-colors",
                  scrolled ? "hover:text-[#1668E3]" : "hover:text-white/75"
                )}
              >
                {t("Tính năng")}
              </a>
              <a
                href="#faq"
                className={cn(
                  "whitespace-nowrap transition-colors",
                  scrolled ? "hover:text-[#1668E3]" : "hover:text-white/75"
                )}
              >
                {t("Hỏi đáp")}
              </a>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3 whitespace-nowrap">
            <div className="hidden items-center gap-2 sm:flex shrink-0">
              <LanguageSwitcher variant={scrolled ? "default" : "onDark"} />
              <ThemeToggle variant={scrolled ? "default" : "onDark"} />
            </div>

            <Link
              href={portalHref}
              className={cn(
                "hidden md:inline-flex whitespace-nowrap shrink-0 text-sm font-semibold transition-colors",
                scrolled
                  ? "text-[#14171F] hover:text-[#1668E3] dark:text-white"
                  : "text-white hover:text-white/80"
              )}
            >
              {isAuthenticated ? t("Vào cổng làm việc") : t("Đăng nhập")}
            </Link>

            <Link
              href={portalHref}
              className={cn(
                "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-all",
                scrolled
                  ? "border border-[#1668E3] bg-white text-[#1668E3] hover:bg-[#EFF6FF] dark:bg-transparent dark:text-[#7BB4FF] dark:border-[#5EA4FF]"
                  : "border border-white/80 bg-white/10 text-white backdrop-blur-xs hover:bg-white/20"
              )}
            >
              {t("Truy cập Cổng SIS")}
            </Link>
          </div>
        </div>
      </header>

      {/* =====================================================================
          HERO: Full-Bleed Classroom Photography + Forest Green Left Scrim
                + Crisp Green Rounded Frame (#23A455) + Floating Product Tile
      ===================================================================== */}
      <section className="relative flex min-h-[610px] items-center overflow-hidden bg-[#234F32] lg:min-h-[670px]">
        {/* Full-bleed classroom background photo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-classroom.jpg"
          alt="Giáo viên và học sinh thảo luận bên laptop trong lớp học hiện đại"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Top readability fade for transparent header */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#1A4228]/75 to-transparent" />

        {/* Left-to-right Classroom Green Gradient Scrim (matching Screenshot 2) */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(28, 76, 44, 0.94) 0%, rgba(40, 96, 56, 0.84) 36%, rgba(44, 104, 62, 0.42) 58%, rgba(255, 255, 255, 0.05) 82%)",
          }}
        />

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-5 pt-28 pb-20 sm:px-8 lg:grid-cols-12">
          {/* Left Hero Interactive Kinetic Showcase */}
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.09em] text-white/95 backdrop-blur-xs">
              <span className="h-2 w-2 rounded-full bg-[#4ADE80] animate-pulse" />
              POWERSCHOOL CLASSROOM • SIS
            </div>

            {/* Fixed-geometry stacked headlines & taglines (zero layout shift on switch) */}
            <h1 className="mt-5 grid font-heading text-4xl font-bold leading-[1.1] tracking-[-0.025em] text-white sm:text-5xl lg:text-[52px]">
              {HERO_SCENES.map((scene, idx) => {
                const isActive = idx === heroIdx;
                return (
                  <span
                    key={scene.id}
                    aria-hidden={!isActive}
                    className={cn(
                      "col-start-1 row-start-1 block transition-all duration-300",
                      isActive
                        ? "opacity-100 translate-y-0"
                        : "pointer-events-none select-none opacity-0 translate-y-1.5"
                    )}
                  >
                    <span className="block">{t(scene.headlineLead)}</span>
                    <span className="mt-1 block text-[#86EFAC]">
                      {t(scene.headlineAccent)}
                    </span>
                  </span>
                );
              })}
            </h1>

            <div className="mt-4 grid max-w-lg">
              {HERO_SCENES.map((scene, idx) => {
                const isActive = idx === heroIdx;
                return (
                  <p
                    key={scene.id}
                    aria-hidden={!isActive}
                    className={cn(
                      "col-start-1 row-start-1 text-[15px] leading-relaxed text-white/90 sm:text-base transition-opacity duration-300",
                      isActive
                        ? "opacity-100"
                        : "pointer-events-none select-none opacity-0"
                    )}
                  >
                    {t(scene.tagline)}
                  </p>
                );
              })}
            </div>

            {/* Interactive 3-Mode Glass Switcher */}
            <div className="mt-6 grid grid-cols-3 gap-2 max-w-lg">
              {HERO_SCENES.map((scene, idx) => {
                const isActive = idx === heroIdx;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => setHeroIdx(idx)}
                    className={cn(
                      "group relative overflow-hidden rounded-lg border px-3 py-2.5 text-left transition-all cursor-pointer backdrop-blur-xs",
                      isActive
                        ? "border-[#4ADE80]/80 bg-white/18 text-white shadow-sm"
                        : "border-white/20 bg-black/15 text-white/75 hover:border-white/45 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <span className="block font-mono text-[10px] font-bold text-[#86EFAC]">
                      {scene.step}
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-semibold">
                      {t(scene.chipLabel)}
                    </span>
                    <span
                      className={cn(
                        "absolute inset-x-0 bottom-0 h-[2.5px] transition-all duration-300",
                        isActive ? "bg-[#4ADE80] opacity-100" : "bg-transparent opacity-0"
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                href={portalHref}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1668E3] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1053BA]"
              >
                {isAuthenticated
                  ? t("Mở bảng điều khiển")
                  : t("Bắt đầu ngay")}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <span className="text-xs font-medium text-white/80">
                {t("3 Cổng")} · 12+ {t("Phân hệ SIS")}
              </span>
            </div>
          </div>

          {/* Right Side: Signature Green Rounded Frame + Floating White Badge Tile + Live Scene Status */}
          <div className="relative hidden lg:col-span-6 lg:block">
            <div className="relative ml-auto h-[340px] w-[92%] rounded-2xl border-2 border-[#23A455]">
              {/* Floating Square White Product Tile perched on top green border */}
              <div className="absolute -top-11 right-14 flex h-[92px] w-[96px] flex-col items-center justify-center rounded-xl border-2 border-[#23A455] bg-white px-2 text-center shadow-[0_8px_24px_rgba(0,0,0,0.16)]">
                <SchoologyNetworkIcon />
                <span className="mt-1 text-[9.5px] font-bold leading-tight text-[#14171F]">
                  Learning
                  <br />
                  Management
                </span>
                <span className="mt-0.5 text-[8.5px] font-medium text-[#6B7280]">
                  Schoology
                </span>
              </div>

              {/* Dynamic Live Telemetry Pill synced with active Hero Scene (fixed width) */}
              <div className="absolute -bottom-5 left-6 flex w-[276px] items-center gap-3 rounded-xl border border-black/8 bg-white/95 px-4 py-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.18)] backdrop-blur-md">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF3] font-mono text-xs font-extrabold text-[#15803D]">
                  {heroScene.step}
                </span>
                <div className="grid min-w-0 flex-1">
                  {HERO_SCENES.map((scene, idx) => {
                    const isActive = idx === heroIdx;
                    return (
                      <div
                        key={scene.id}
                        aria-hidden={!isActive}
                        className={cn(
                          "col-start-1 row-start-1 min-w-0 transition-opacity duration-300",
                          isActive
                            ? "opacity-100"
                            : "pointer-events-none select-none opacity-0"
                        )}
                      >
                        <p className="truncate text-[10.5px] font-semibold text-[#6B7280]">
                          {t(scene.liveTag)}
                        </p>
                        <p className="truncate text-xs font-bold text-[#14171F]">
                          {t(scene.liveValue)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: "Connecting an Ecosystem for Stronger Student Outcomes"
                     Centered Bold Heading + 3 Clean Borderless Columns
                     (Exact match to Screenshot 3 top)
      ===================================================================== */}
      <section id="ecosystem" className="bg-ps-surface pt-20 pb-16 sm:pt-24 sm:pb-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <h2 className="mx-auto max-w-3xl text-center font-heading text-3xl font-bold tracking-[-0.02em] text-ps-text sm:text-[38px] sm:leading-[1.18]">
            {t("Kết nối Hệ sinh thái cho Kết quả Học tập Vượt trội")}
          </h2>

          <div className="mt-14 grid gap-10 md:grid-cols-3 md:gap-12">
            {THREE_PILLARS.map((item) => (
              <div key={item.title} className="space-y-3">
                <h3 className="font-heading text-xl font-bold leading-snug text-ps-text">
                  {t(item.title)}
                </h3>
                <p className="text-[15px] leading-[1.65] text-ps-muted">
                  {t(item.desc)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: CUSTOMER / SCHOOL SPOTLIGHT
                     Left: Light Dotted-Grid Rounded Card with School Seal
                     Right: Uppercase Eyebrow, Bold Title, Copy, Blue Button + Arrow Link
                     (Exact match to Screenshot 3 bottom)
      ===================================================================== */}
      <section className="bg-ps-surface py-14 sm:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-12">
          {/* Left Dotted-Grid Seal Card */}
          <div className="lg:col-span-5">
            <div
              className="flex aspect-[4/3.6] w-full items-center justify-center rounded-2xl border border-ps-divider bg-[#F5F8FC] p-10 dark:bg-ps-subtle"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(148, 163, 184, 0.35) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }}
            >
              {/* Classic Academic Crest Seal */}
              <div className="flex flex-col items-center">
                <div className="relative flex h-44 w-44 items-center justify-center rounded-full border-[3px] border-dashed border-[#94A3B8]/60 bg-white/90 p-3 shadow-xs dark:bg-ps-surface">
                  <div className="flex h-full w-full flex-col items-center justify-center rounded-full border-2 border-[#64748B]/40 text-center">
                    <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#64748B]">
                      POWERSCHOOL VN
                    </span>
                    <div className="my-2 flex h-14 w-14 items-center justify-center rounded-full bg-[#1668E3]/10 font-heading text-xl font-extrabold text-[#1668E3]">
                      SIS
                    </div>
                    <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#475569] dark:text-ps-muted">
                      EST • 2025 • K-12
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Spotlight Copy + Blue Button + Arrow Link */}
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.09em] text-ps-muted">
              {t("TIÊU ĐIỂM NHÀ TRƯỜNG")}
            </p>
            <h2 className="mt-3 font-heading text-3xl font-bold tracking-[-0.02em] text-ps-text sm:text-[38px] sm:leading-[1.15]">
              {t("Hệ thống Trường học Hợp nhất PowerSchool VN")}
            </h2>
            <p className="mt-4 max-w-xl text-base leading-[1.68] text-ps-muted">
              {t(
                "Xem cách nhà trường tinh gọn quy trình giảng dạy, quản lý hồ sơ học sinh, nhập điểm bảng tính và kéo thả thời khóa biểu trên cùng một nền tảng PowerSchool Classroom kết nối MySQL."
              )}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-6">
              <Link
                href={portalHref}
                className="inline-flex items-center justify-center rounded-md bg-[#1668E3] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1053BA]"
              >
                {t("Truy cập Cổng thông tin")}
              </Link>
              <a
                href="#roles"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1668E3] transition-colors hover:underline dark:text-[#7BB4FF]"
              >
                {t("Khám phá các phân hệ")}
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: INTERACTIVE ROLE PORTALS (Clean PowerSchool Tabs)
      ===================================================================== */}
      <section id="roles" className="border-t border-ps-divider bg-ps-cloud py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.09em] text-[#23A455]">
              {t("Giải pháp theo vai trò")}
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-ps-text sm:text-4xl">
              {t("Ba cổng thông tin chuyên biệt cho từng vai trò")}
            </h2>
          </div>

          {/* Clean Underline / Pill Tabs */}
          <div className="mt-9 flex flex-wrap justify-center gap-2">
            {ROLE_TABS.map((tab) => {
              const Icon = tab.icon;
              const isSelected = tab.key === activeRoleKey;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveRoleKey(tab.key)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-md border px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
                    isSelected
                      ? "border-[#1668E3] bg-[#1668E3] text-white shadow-xs"
                      : "border-ps-border bg-ps-surface text-ps-muted hover:border-[#1668E3]/50 hover:text-ps-text"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {t(tab.label)}
                </button>
              );
            })}
          </div>

          <div className="mt-8 grid rounded-2xl border border-ps-border bg-ps-surface p-7 shadow-xs sm:p-10">
            {ROLE_TABS.map((role) => {
              const RoleIcon = role.icon;
              const isSelected = role.key === activeRoleKey;
              return (
                <div
                  key={role.key}
                  aria-hidden={!isSelected}
                  className={cn(
                    "col-start-1 row-start-1 grid items-center gap-10 lg:grid-cols-12 transition-opacity duration-200",
                    isSelected
                      ? "opacity-100 pointer-events-auto"
                      : "opacity-0 pointer-events-none select-none"
                  )}
                >
                  <div className="lg:col-span-7">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#EBF9F0] px-2.5 py-1 text-[11px] font-bold tracking-wider text-[#1C7C42] dark:bg-[#23A455]/15 dark:text-[#6EE09B]">
                      <RoleIcon className="h-3.5 w-3.5" />
                      {role.badge}
                    </span>
                    <h3 className="mt-4 font-heading text-2xl font-bold text-ps-text sm:text-3xl">
                      {t(role.title)}
                    </h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-ps-muted">
                      {t(role.desc)}
                    </p>
                    <ul className="mt-5 space-y-2.5">
                      {role.bullets.map((b) => (
                        <li
                          key={b}
                          className="flex items-start gap-2.5 text-sm font-medium text-ps-text"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#23A455]" />
                          <span>{t(b)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-7">
                      <Link
                        href={portalHref}
                        tabIndex={isSelected ? 0 : -1}
                        className="inline-flex items-center gap-2 rounded-md bg-[#1668E3] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1053BA]"
                      >
                        {t("Đăng nhập")} {t(role.label)}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>

                  <div className="lg:col-span-5">
                    <div className="space-y-3 rounded-xl border border-ps-border bg-ps-cloud p-5">
                      {role.stats.map((st) => (
                        <div
                          key={st.label}
                          className="flex items-center justify-between rounded-lg border border-ps-border bg-ps-surface px-4 py-3.5"
                        >
                          <span className="text-xs font-semibold text-ps-muted">
                            {t(st.label)}
                          </span>
                          <span className="font-heading text-xl font-bold text-[#1668E3] dark:text-[#7BB4FF] tabular-nums">
                            {t(st.value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 5: CORE CAPABILITIES (Clean 3x2 Grid)
      ===================================================================== */}
      <section id="capabilities" className="bg-ps-surface py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.09em] text-[#1668E3]">
              {t("Năng lực nền tảng")}
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-[-0.02em] text-ps-text sm:text-4xl">
              {t("Mọi công cụ quản lý học vụ trong tầm tay")}
            </h2>
          </div>

          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-xl border border-ps-border bg-ps-surface p-6 transition-shadow hover:shadow-md"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1668E3] dark:bg-[#1668E3]/15 dark:text-[#7BB4FF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-heading text-base font-bold text-ps-text">
                    {t(cap.title)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ps-muted">
                    {t(cap.desc)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 6: FAQ ACCORDION
      ===================================================================== */}
      <section id="faq" className="border-t border-ps-divider bg-ps-cloud py-20">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <h2 className="text-center font-heading text-3xl font-bold tracking-[-0.02em] text-ps-text sm:text-4xl">
            {t("Câu hỏi thường gặp")}
          </h2>

          <div className="mt-10 divide-y divide-ps-divider rounded-2xl border border-ps-border bg-ps-surface">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-heading text-sm font-bold text-ps-text transition-colors hover:bg-ps-hover cursor-pointer sm:text-base"
                  >
                    <span>{t(item.q)}</span>
                    <ChevronDown
                      className={cn(
                        "h-4.5 w-4.5 shrink-0 text-[#1668E3] transition-transform duration-200",
                        isOpen && "rotate-180"
                      )}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-ps-muted">
                      {t(item.a)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          FOOTER (Clean Enterprise PowerSchool Footer)
      ===================================================================== */}
      <footer className="bg-[#0F1E36] text-slate-300">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <BrandLogo variant="light" />
            <p className="text-xs leading-relaxed text-slate-400">
              {t("PowerSchool VN — Hệ thống Quản lý Học sinh (SIS).")}
            </p>
          </div>
          <div>
            <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-white">
              {t("Phân hệ Cổng thông tin")}
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/login" className="hover:text-white">
                  {t("Ban Giám Hiệu & Quản trị")}
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white">
                  {t("Cổng Giáo viên")}
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white">
                  {t("Cổng Học sinh")}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-white">
              {t("Tính năng lớp học")}
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <a href="#capabilities" className="hover:text-white">
                  {t("Sổ điểm điện tử Unified Gradebook")}
                </a>
              </li>
              <li>
                <a href="#capabilities" className="hover:text-white">
                  {t("Thời khóa biểu Tự động & Kéo thả")}
                </a>
              </li>
              <li>
                <a href="#capabilities" className="hover:text-white">
                  {t("Quản trị Học sinh & Import Excel")}
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-heading text-xs font-bold uppercase tracking-wider text-white">
              {t("Bảo mật & Hệ thống")}
            </h4>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              {t("PowerSchool VN • Bảo mật xác thực JWT & Refresh Token")}
            </p>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 py-5 text-xs text-slate-400 sm:flex-row sm:px-8">
            <p>
              © {new Date().getFullYear()}{" "}
              {t("PowerSchool VN — Hệ thống Quản lý Học sinh (SIS).")}
            </p>
            <p>PowerSchool Learning Management • SIS</p>
          </div>
        </div>
      </footer>

      {/* =====================================================================
          FLOATING BOTTOM-RIGHT ASSISTANT WIDGET (Matching "Ask Val" pill!)
      ===================================================================== */}
      <div className="fixed right-5 bottom-5 z-40 flex flex-col items-end gap-2.5">
        {assistantOpen && (
          <div className="w-72 overflow-hidden rounded-2xl border border-ps-border bg-ps-surface shadow-2xl">
            <div className="flex items-center justify-between bg-[#1668E3] px-4 py-3 text-white">
              <span className="text-xs font-bold">
                {t("Truy cập nhanh PowerSchool")}
              </span>
              <button
                type="button"
                onClick={() => setAssistantOpen(false)}
                aria-label="Đóng"
                className="rounded p-0.5 hover:bg-white/20 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-2 p-3.5 text-xs">
              <p className="text-ps-muted">
                {t("Chọn nhanh cổng làm việc phù hợp với tài khoản của bạn:")}
              </p>
              {[
                { label: t("Ban Giám Hiệu & Quản trị"), href: "/admin" },
                { label: t("Cổng Giáo viên"), href: "/teacher" },
                { label: t("Cổng Học sinh"), href: "/student" },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={isAuthenticated ? item.href : "/login"}
                  className="flex items-center justify-between rounded-lg border border-ps-border bg-ps-subtle px-3 py-2 font-semibold text-ps-text transition-colors hover:border-[#1668E3] hover:text-[#1668E3]"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {!assistantOpen && showBubble && (
          <div className="relative max-w-[270px] rounded-xl border border-black/8 bg-white px-4 py-3 text-xs leading-relaxed text-[#14171F] shadow-[0_8px_28px_rgba(0,0,0,0.16)] dark:border-ps-border dark:bg-ps-surface dark:text-ps-text">
            <button
              type="button"
              onClick={() => setShowBubble(false)}
              aria-label="Ẩn gợi ý"
              className="absolute top-2 right-2 text-ps-dim hover:text-ps-text cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
            <p className="pr-3">
              {t(
                "Bạn muốn xem nhanh cách quản lý sổ điểm và kéo thả thời khóa biểu trên PowerSchool?"
              )}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => setAssistantOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full bg-[#1668E3] px-5 py-3 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(22,104,227,0.45)] transition-all hover:bg-[#1053BA] cursor-pointer"
        >
          <MessageCircle className="h-4 w-4 fill-white" />
          <span>{t("Hỗ trợ nhanh")}</span>
        </button>
      </div>
    </div>
  );
}
