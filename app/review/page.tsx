import Link from "next/link";
import { connection } from "next/server";
import { ReviewStartView } from "@/components/review/ReviewStartView";
import {
  getInProgressReviewSession,
  getUserReviewWords,
} from "@/lib/user-data";

export const instant = false;

export default async function ReviewPage() {
  await connection();
  const [wordsResult, inProgressResult] = await Promise.all([
    getUserReviewWords(),
    getInProgressReviewSession(),
  ]);

  if (wordsResult.status === "unauthenticated") {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">복습하기</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          다시 보고 싶은 단어를 익히고 기억을 굳혀보세요.
        </p>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            로그인 후 복습할 단어를 확인할 수 있어요.
          </p>
        </div>
      </div>
    );
  }

  if (wordsResult.status === "error") {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">복습하기</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          다시 보고 싶은 단어를 익히고 기억을 굳혀보세요.
        </p>
        <div className="mt-6 rounded-2xl border border-red-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            복습 단어를 불러오지 못했어요.
          </p>
          <Link
            href="/review"
            className="mt-4 inline-flex rounded-full bg-[#161726] px-5 py-2.5 text-xs font-semibold text-white"
          >
            다시 시도
          </Link>
        </div>
      </div>
    );
  }

  if (wordsResult.data.length === 0) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">복습하기</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          다시 보고 싶은 단어를 익히고 기억을 굳혀보세요.
        </p>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            현재 다시 볼 단어가 없어요.
          </p>
          <Link
            href="/study"
            className="mt-4 inline-flex rounded-full bg-[#d4f068] px-5 py-2.5 text-xs font-bold text-[#161726]"
          >
            단어 학습하기 →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <header>
        <h1 className="text-2xl font-bold text-[#161726]">복습하기</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          다시 보고 싶은 단어를 익히고 기억을 굳혀보세요.
        </p>
      </header>

      <ReviewStartView
        reviewWords={wordsResult.data}
        inProgressReview={inProgressResult.data}
      />
    </div>
  );
}
