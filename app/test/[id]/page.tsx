import { redirect } from "next/navigation";
import { connection } from "next/server";
import { TestRunner } from "@/components/test/TestRunner";
import { getTestSessionForPlay } from "@/lib/test-data";
import { formatDayLabel } from "@/lib/word-queries";

export const instant = false;

export default async function TestPlayPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const result = await getTestSessionForPlay(id);

  if (result.status === "unauthenticated") {
    redirect("/test");
  }

  if (result.status === "error" || !result.session) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            테스트를 불러오지 못했어요.
          </p>
        </div>
      </div>
    );
  }

  if (result.session.status === "submitted") {
    redirect(`/test/${id}/result`);
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <TestRunner
        session={result.session}
        dayLabel={formatDayLabel(result.session.day)}
        initialQuestions={result.questions}
      />
    </div>
  );
}
