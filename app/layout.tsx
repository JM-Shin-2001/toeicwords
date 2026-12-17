import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { connection } from "next/server";
import { Suspense } from "react";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { Sidebar } from "@/components/Sidebar";
import { TopRightLogin } from "@/components/TopRightLogin";
import { createClient } from "@/lib/supabase/server";
import { getUserDashboardSummary } from "@/lib/user-data";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TOEIC WORDS | 토익 단어 학습",
  description: "토익 단어 학습 웹사이트",
};

async function SidebarWithUserData() {
  await connection();
  const userSummary = await getUserDashboardSummary();
  const isAuth = userSummary.status === "ok" && userSummary.data !== null;
  const sidebarGoal = isAuth
    ? {
        title: "오늘의 학습 목표",
        completedWords: userSummary.data!.todayCompleted,
        targetWords: userSummary.data!.dailyGoal,
        ctaLabel: userSummary.data!.inProgressSession
          ? "이어서 학습하기 →"
          : "학습 시작하기 →",
        ctaHref: userSummary.data!.inProgressSession
          ? `/study?day=${encodeURIComponent(userSummary.data!.inProgressSession.day)}`
          : "/study",
      }
    : {
        title: "오늘의 학습 목표",
        completedWords: 0,
        targetWords: 20,
        ctaLabel: "학습 시작하기 →",
        ctaHref: "/study",
      };
  const sidebarReviewCount = isAuth ? userSummary.data!.reviewCount : 0;

  let sidebarProfile = { name: "학습자", subtitle: "TOEIC 850+ 목표" };
  if (isAuth) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const [uRes, sRes] = await Promise.all([
        supabase
          .from("users")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("user_settings")
          .select("target_score")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);
      const name =
        uRes.data?.full_name ||
        (typeof user.user_metadata?.full_name === "string" &&
          user.user_metadata.full_name) ||
        "학습자";
      const score = sRes.data?.target_score ?? 850;
      sidebarProfile = { name, subtitle: `TOEIC ${score}+ 목표` };
    }
  }

  return (
    <Sidebar
      dailyGoal={sidebarGoal}
      userProfile={sidebarProfile}
      reviewCount={sidebarReviewCount}
    />
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#f5f6fa] text-slate-900">
        <AuthProvider>
          <Suspense fallback={<Sidebar reviewCount={0} />}>
            <SidebarWithUserData />
          </Suspense>
          <main className="min-h-screen lg:pl-[250px]">
            <TopRightLogin />
            {children}
          </main>
        </AuthProvider>
      </body>
    </html>
  );
}
