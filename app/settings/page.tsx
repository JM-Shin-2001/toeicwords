import { connection } from "next/server";
import { SettingsView } from "@/components/settings/SettingsView";
import { createClient } from "@/lib/supabase/server";
import { getUserDashboardSummary } from "@/lib/user-data";

export const instant = false;

export default async function SettingsPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">설정</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          나에게 맞는 학습 목표와 이용 환경을 설정해보세요.
        </p>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            로그인 후 설정을 변경할 수 있어요.
          </p>
        </div>
      </div>
    );
  }

  const [summary, profileRes, envRes] = await Promise.all([
    getUserDashboardSummary(),
    supabase
      .from("users")
      .select("full_name, avatar_url")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("user_settings")
      .select("target_score, keyboard_shortcuts, card_font_size, card_transitions")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const fallbackName =
    (typeof user.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name) ||
    (typeof user.user_metadata?.name === "string" && user.user_metadata.name) ||
    "학습자";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <header>
        <h1 className="text-2xl font-bold text-[#161726]">설정</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          나에게 맞는 학습 목표와 이용 환경을 설정해보세요.
        </p>
      </header>

      <SettingsView
        initial={{
          email: user.email ?? "",
          avatarUrl:
            profileRes.data?.avatar_url ??
            (typeof user.user_metadata?.avatar_url === "string"
              ? user.user_metadata.avatar_url
              : null),
          displayName: profileRes.data?.full_name || fallbackName,
          targetScore: envRes.data?.target_score ?? 850,
          dailyGoal: summary.data?.dailyGoal ?? 20,
          todayCompleted: summary.data?.todayCompleted ?? 0,
          keyboardShortcuts: envRes.data?.keyboard_shortcuts ?? true,
          cardFontSize:
            envRes.data?.card_font_size === "large" ? "large" : "normal",
          cardTransitions: envRes.data?.card_transitions ?? true,
        }}
      />
    </div>
  );
}
