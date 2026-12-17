import { connection } from "next/server";
import { TestStartView } from "@/components/test/TestStartView";
import { getTestOverview } from "@/lib/test-data";
import { getDaySummaries } from "@/lib/word-queries";

export const instant = false;

export default async function TestPage() {
  await connection();
  const [dayResult, overview] = await Promise.all([
    getDaySummaries(),
    getTestOverview(),
  ]);

  if (overview.status === "unauthenticated") {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">단어 테스트</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          DAY별 단어의 뜻을 얼마나 기억하는지 확인해보세요.
        </p>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            로그인 후 단어 테스트를 이용할 수 있어요.
          </p>
        </div>
      </div>
    );
  }

  if (dayResult.status === "error" || overview.status === "error") {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">단어 테스트</h1>
        <div className="mt-6 rounded-2xl border border-red-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            테스트 정보를 불러오지 못했어요.
          </p>
        </div>
      </div>
    );
  }

  if (dayResult.data.length === 0) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">단어 테스트</h1>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            출제 가능한 단어가 없어요.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <header>
        <h1 className="text-2xl font-bold text-[#161726]">단어 테스트</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          DAY별 단어의 뜻을 얼마나 기억하는지 확인해보세요.
        </p>
      </header>

      <TestStartView
        days={dayResult.data}
        dayStats={overview.dayStats}
        inProgressSession={overview.inProgressSession}
      />
    </div>
  );
}
