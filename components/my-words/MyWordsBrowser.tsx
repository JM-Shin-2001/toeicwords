"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import { DaySummary, WordItem } from "@/lib/word-queries";

interface MyWordsBrowserProps {
  days: DaySummary[];
  totalWords: number;
  selectedDay: string;
  selectedDayLabel: string;
  words: WordItem[];
  wordsError: boolean;
  initialSavedIds?: number[];
  isAuthenticated?: boolean;
}

export function MyWordsBrowser({
  days,
  totalWords,
  selectedDay,
  selectedDayLabel,
  words,
  wordsError,
  initialSavedIds = [],
  isAuthenticated = false,
}: MyWordsBrowserProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [supabase] = useState(() => createClient());
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "saved">("all");
  const [savedIds, setSavedIds] = useState<Set<number>>(
    () => new Set(initialSavedIds)
  );
  const [saveError, setSaveError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const filteredWords = useMemo(() => {
    let list = words;
    if (filterMode === "saved") {
      list = list.filter((item) => savedIds.has(item.id));
    }
    if (!trimmedQuery) {
      return list;
    }
    return list.filter(
      (item) =>
        item.word.toLowerCase().includes(trimmedQuery) ||
        item.meaning.toLowerCase().includes(trimmedQuery)
    );
  }, [words, filterMode, savedIds, trimmedQuery]);

  const handleToggleSave = async (wordId: number) => {
    if (!user && !isAuthenticated) {
      setSaveError("로그인 후 단어를 저장할 수 있어요.");
      return;
    }
    const targetUserId = user?.id;
    if (!targetUserId) {
      setSaveError("로그인 정보를 확인하지 못했어요.");
      return;
    }

    setSaveError(null);
    const wasSaved = savedIds.has(wordId);
    const next = new Set(savedIds);
    if (wasSaved) {
      next.delete(wordId);
    } else {
      next.add(wordId);
    }
    setSavedIds(next);

    const { error } = wasSaved
      ? await supabase
          .from("saved_words")
          .delete()
          .eq("user_id", targetUserId)
          .eq("word_id", wordId)
      : await supabase
          .from("saved_words")
          .insert({ user_id: targetUserId, word_id: wordId });

    if (error) {
      setSavedIds(savedIds);
      setSaveError("단어 저장 상태를 변경하지 못했어요. 다시 시도해 주세요.");
    }
  };

  const totalCount = filteredWords.length;
  const safeIndex =
    totalCount > 0 ? Math.min(Math.max(0, currentIndex), totalCount - 1) : 0;
  const currentWord = totalCount > 0 ? filteredWords[safeIndex] : null;

  const canGoPrev = !wordsError && totalCount > 0 && safeIndex > 0;
  const canGoNext = !wordsError && totalCount > 0 && safeIndex < totalCount - 1;

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : 0));
  }, []);

  const goNext = useCallback(() => {
    setCurrentIndex((prev) =>
      totalCount > 0 && prev < totalCount - 1 ? prev + 1 : prev
    );
  }, [totalCount]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.isComposing) {
        return;
      }
      if (event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }

      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable
        ) {
          return;
        }
      }

      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        return;
      }

      if (event.key === "ArrowLeft") {
        if (canGoPrev) {
          event.preventDefault();
          goPrev();
        }
      } else if (event.key === "ArrowRight") {
        if (canGoNext) {
          event.preventDefault();
          goNext();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [canGoPrev, canGoNext, goPrev, goNext]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentIndex(0);
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setCurrentIndex(0);
  };

  const positionLabel =
    totalCount > 0
      ? trimmedQuery
        ? `검색 결과 ${safeIndex + 1} / ${totalCount}`
        : `${safeIndex + 1} / ${totalCount}`
      : "0 / 0";

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
      {/* 데스크톱: 왼쪽 DAY 선택 패널 */}
      <aside aria-label="DAY 목록" className="hidden lg:block">
        <div className="sticky top-6 rounded-2xl border border-slate-200/80 bg-white p-3">
          <p className="px-3 py-2 text-xs font-semibold tracking-wider text-slate-400">
            DAY 선택
          </p>
          <nav
            aria-label="DAY별 단어장 선택"
            className="sidebar-scroll max-h-[calc(100vh-14rem)] overflow-y-auto pr-1"
          >
            <ul className="space-y-1">
              <li>
                <Link
                  href="/my-words?day=all"
                  aria-current={selectedDay === "all" ? "page" : undefined}
                  className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726] ${
                    selectedDay === "all"
                      ? "bg-[#d4f068] font-semibold text-[#161726]"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span>전체</span>
                  <span
                    className={`text-xs ${
                      selectedDay === "all"
                        ? "text-[#161726]/80"
                        : "text-slate-400"
                    }`}
                  >
                    {totalWords}개
                  </span>
                </Link>
              </li>
              {days.map((d) => {
                const active = d.rawDay === selectedDay;
                return (
                  <li key={d.rawDay}>
                    <Link
                      href={`/my-words?day=${encodeURIComponent(d.rawDay)}`}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726] ${
                        active
                          ? "bg-[#d4f068] font-semibold text-[#161726]"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span>{d.label}</span>
                      <span
                        className={`text-xs ${
                          active ? "text-[#161726]/80" : "text-slate-400"
                        }`}
                      >
                        {d.count}개
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </aside>

      {/* 오른쪽: 단어 카드 영역 */}
      <div className="min-w-0 space-y-4">
        {/* 모바일: DAY 드롭다운 */}
        <div className="lg:hidden">
          <label
            htmlFor="mobile-day-select"
            className="mb-1.5 block text-xs font-semibold text-slate-500"
          >
            DAY 선택
          </label>
          <select
            id="mobile-day-select"
            value={selectedDay}
            onChange={(e) =>
              router.push(`/my-words?day=${encodeURIComponent(e.target.value)}`)
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#161726] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
          >
            <option value="all">전체 ({totalWords}개)</option>
            {days.map((d) => (
              <option key={d.rawDay} value={d.rawDay}>
                {d.label} ({d.count}개)
              </option>
            ))}
          </select>
        </div>

        {/* 상단 검색창 */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#161726]">
                {selectedDayLabel}
              </h2>
              <p className="text-xs text-slate-500">
                {trimmedQuery
                  ? `검색 결과 ${filteredWords.length}개 (전체 ${words.length}개)`
                  : `총 ${words.length}개 단어`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-[#f5f6fa] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setFilterMode("all");
                    setCurrentIndex(0);
                  }}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    filterMode === "all"
                      ? "bg-white text-[#161726] shadow-xs"
                      : "text-slate-500 hover:text-[#161726]"
                  }`}
                >
                  전체 단어
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilterMode("saved");
                    setCurrentIndex(0);
                  }}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    filterMode === "saved"
                      ? "bg-white text-[#161726] shadow-xs"
                      : "text-slate-500 hover:text-[#161726]"
                  }`}
                >
                  저장한 단어
                </button>
              </div>

              <div className="relative w-full sm:w-64">
              <label htmlFor="my-words-search" className="sr-only">
                이 DAY에서 단어 또는 뜻 검색
              </label>
              <input
                id="my-words-search"
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="이 DAY에서 단어 또는 뜻 검색"
                className="w-full rounded-xl border border-slate-200 bg-[#f5f6fa] py-2 pr-9 pl-3.5 text-sm text-[#161726] placeholder:text-slate-400 focus:border-[#161726] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="검색어 지우기"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-[#161726] focus-visible:outline-2 focus-visible:outline-[#161726]"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M18 6L6 18" />
                    <path d="M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
            </div>
          </div>
          {saveError && (
            <p className="mt-2 text-xs font-semibold text-red-600">
              {saveError}
            </p>
          )}
        </div>

        {/* 단어 카드 본문 */}
        {wordsError ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-[#161726]">
              단어를 불러오지 못했어요.
            </p>
            <Link
              href={`/my-words?day=${encodeURIComponent(selectedDay)}`}
              className="mt-4 inline-flex rounded-full bg-[#161726] px-5 py-2.5 text-xs font-semibold text-white"
            >
              다시 시도
            </Link>
          </div>
        ) : words.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-[#161726]">
              이 DAY에 등록된 단어가 없어요.
            </p>
          </div>
        ) : filteredWords.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-[#161726]">
              검색 결과가 없어요.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 스크린 리더용 현재 카드 안내 */}
            <div className="sr-only" aria-live="polite">
              {currentWord
                ? `${positionLabel}, ${currentWord.word}, ${currentWord.meaning}`
                : ""}
            </div>

            {/* 단일 단어 카드 */}
            <article className="flex min-h-[320px] flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-opacity duration-150 motion-reduce:transition-none sm:min-h-[360px] sm:p-8">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#eaf7b2] px-3 py-1 text-xs font-bold text-[#161726]">
                  {selectedDayLabel}
                </span>
                <div className="flex items-center gap-2">
                  {currentWord && (
                    <button
                      type="button"
                      onClick={() => void handleToggleSave(currentWord.id)}
                      className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                        savedIds.has(currentWord.id)
                          ? "bg-[#161726] text-[#d4f068]"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {savedIds.has(currentWord.id) ? "저장됨" : "저장"}
                    </button>
                  )}
                  <span className="text-xs font-semibold text-slate-500">
                    {positionLabel}
                  </span>
                </div>
              </div>

              <div className="my-auto py-8 text-center">
                <p className="break-words text-3xl font-extrabold tracking-tight text-[#161726] sm:text-4xl">
                  {currentWord?.word}
                </p>
                <p className="mt-4 break-words text-base font-medium text-slate-600 sm:text-lg">
                  {currentWord?.meaning}
                </p>
              </div>

              <div className="h-2" aria-hidden="true" />
            </article>

            {/* 하단 이동 버튼 */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 sm:px-6">
              <button
                type="button"
                onClick={goPrev}
                disabled={!canGoPrev}
                className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-[#161726] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726] disabled:cursor-not-allowed disabled:opacity-40 sm:px-5 sm:text-sm"
              >
                ← 이전 단어
              </button>

              <span className="text-xs font-bold text-[#161726] sm:text-sm">
                {positionLabel}
              </span>

              <button
                type="button"
                onClick={goNext}
                disabled={!canGoNext}
                className="inline-flex items-center justify-center rounded-full bg-[#d4f068] px-4 py-2.5 text-xs font-bold text-[#161726] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726] disabled:cursor-not-allowed disabled:opacity-40 sm:px-5 sm:text-sm"
              >
                다음 단어 →
              </button>
            </div>

            <p className="text-center text-xs text-slate-400">
              ← → 방향키로 단어를 넘길 수 있어요.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
