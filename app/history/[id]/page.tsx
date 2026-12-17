import { redirect } from "next/navigation";
import { connection } from "next/server";
import { HistoryDetailView } from "@/components/history/HistoryDetailView";
import { getStudySessionDetail } from "@/lib/history-data";

export const instant = false;

export default async function HistoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const result = await getStudySessionDetail(id);

  if (result.status === "unauthenticated") {
    redirect("/history");
  }

  if (result.status === "error" || !result.data) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            학습 기록 상세를 불러오지 못했어요.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <HistoryDetailView detail={result.data} />
    </div>
  );
}
