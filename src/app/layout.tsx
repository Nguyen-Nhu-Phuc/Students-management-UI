import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, normalizeLocale, translate } from "@/lib/language";
import { LanguageProvider } from "@/contexts/language-context";
import { ThemeProvider } from "@/contexts/theme-context";
import { normalizeTheme, THEME_COOKIE } from "@/lib/theme";
import { QueryProvider } from "@/providers/query-provider";
import { AuthProvider } from "@/contexts/auth-context";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jakarta",
  display: "swap",
});

async function getLocale() {
  return normalizeLocale((await cookies()).get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: translate(locale, "PowerSchool VN — Hệ thống Quản lý Học sinh Toàn diện (SIS)"),
    description: translate(locale, "Nền tảng quản lý học sinh, giáo viên, sổ điểm điện tử và thời khóa biểu thông minh theo chuẩn PowerSchool."),
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const preferences = await cookies();
  const locale = normalizeLocale(preferences.get(LOCALE_COOKIE)?.value);
  const theme = normalizeTheme(preferences.get(THEME_COOKIE)?.value);

  return (
    <html lang={locale} data-theme={theme} className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen antialiased">
        <LanguageProvider initialLocale={locale}>
          <ThemeProvider initialTheme={theme}>
            <QueryProvider>
              <AuthProvider>{children}</AuthProvider>
            </QueryProvider>
          </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
