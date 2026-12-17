import { redirect } from "next/navigation";
import { connection } from "next/server";
import { TestResultView } from "@/components/test/TestResultView";
import { getTestResult } from "@/lib/test-data";
import { formatDayLabel } from "@/lib/word-queries";

export const instant = false;

export default async function TestResultPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const result = await getTestResult(id);

  if (result.status === "unauthenticated") {
    redirect("/test");
  }

  if (result.status === "error" || !result.session) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            테스트 결과를 불러오지 못했어요.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <TestResultView
        session={result.session}
        dayLabel={formatDayLabel(result.session.day)}
        questions={result.questions}
      />
    </div>
  );
}
