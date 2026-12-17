"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GoalSettingModal } from "@/components/GoalSettingModal";
import {
  DailyGoalSummary,
  MOCK_DAILY_GOAL,
  MOCK_USER_PROFILE,
  NavIconName,
  SIDEBAR_NAV_GROUPS,
  UserProfileSummary,
} from "@/lib/navigation";
import { getDailyGoalStatusMessage } from "@/lib/stats";

interface SidebarProps {
  dailyGoal?: DailyGoalSummary;
  userProfile?: UserProfileSummary;
  reviewCount?: number;
}

function NavIcon({ name, className }: { name: NavIconName; className?: string }) {
  const baseProps = {
    className: className ?? "h-5 w-5 shrink-0",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "home":
      return (
        <svg {...baseProps}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "book":
      return (
        <svg {...baseProps}>
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <path d="M8 7h8" />
          <path d="M8 11h6" />
        </svg>
      );
    case "bookmark":
      return (
        <svg {...baseProps}>
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "refresh":
      return (
        <svg {...baseProps}>
          <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
          <path d="M3 21v-5h5" />
        </svg>
      );
    case "checkSquare":
      return (
        <svg {...baseProps}>
          <rect x="3" y="3" width="18" height="18" rx="2.5" />
          <path d="M8.5 12.5l2.5 2.5 4.5-5" />
        </svg>
      );
    case "barChart":
      return (
        <svg {...baseProps}>
          <path d="M12 20V10" />
          <path d="M18 20V4" />
          <path d="M6 20v-4" />
        </svg>
      );
  }
}

function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className ?? "h-5 w-5 shrink-0"}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarContent({
  pathname,
  dailyGoal,
  userProfile,
  reviewCount,
  onNavigate,
  onOpenGoalModal,
  showCloseButton,
  onClose,
  closeButtonRef,
}: {
  pathname: string;
  dailyGoal: DailyGoalSummary;
  userProfile: UserProfileSummary;
  reviewCount?: number;
  onNavigate?: () => void;
  onOpenGoalModal?: () => void;
  showCloseButton?: boolean;
  onClose?: () => void;
  closeButtonRef?: React.RefObject<HTMLButtonElement | null>;
}) {
  const progressPercent =
    dailyGoal.targetWords > 0
      ? Math.min(100, Math.round((dailyGoal.completedWords / dailyGoal.targetWords) * 100))
      : 0;
  const isSettingsActive = isRouteActive(pathname, "/settings");

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#161726] text-slate-100 [@media(max-height:520px)]:overflow-y-auto [@media(max-height:520px)]:sidebar-scroll">
      {/* 상단 로고 */}
      <div className="flex shrink-0 items-center justify-between px-5 pt-5 pb-4 [@media(max-height:760px)]:pt-4 [@media(max-height:760px)]:pb-3">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4f068]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d4f068] text-[#161726] font-extrabold text-sm tracking-tight">
            TW
          </span>
          <span className="text-base font-bold tracking-wide text-white">
            TOEIC WORDS
          </span>
        </Link>

        {showCloseButton && (
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="메뉴 닫기"
            className="rounded-lg p-2 text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4f068]"
          >
            <svg
              className="h-5 w-5"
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

      {/* 중앙 스크롤 가능 메뉴 영역 */}
      <nav
        aria-label="주 메뉴"
        className="sidebar-scroll flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3.5 pt-2 pb-4 [@media(max-height:520px)]:flex-none [@media(max-height:520px)]:overflow-visible"
      >
        <div className="space-y-5 [@media(max-height:760px)]:space-y-3">
          {SIDEBAR_NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-1.5 px-3 text-xs font-semibold tracking-wider text-slate-400">
                {group.title}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const active = isRouteActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center justify-between rounded-full px-3.5 py-2.5 text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4f068] ${
                          active
                            ? "bg-[#d4f068] font-semibold text-[#161726]"
                            : "text-slate-300 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <NavIcon
                            name={item.icon}
                            className={`h-5 w-5 shrink-0 ${
                              active ? "text-[#161726]" : "text-slate-400"
                            }`}
                          />
                          <span>{item.label}</span>
                        </span>

                        {(item.href === "/review"
                          ? typeof reviewCount === "number"
                          : typeof item.badge === "number") && (
                          <span
                            className={`ml-2 inline-flex min-w-6 items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                              active
                                ? "bg-[#161726]/15 text-[#161726]"
                                : "bg-[#f4b69c] text-[#161726]"
                            }`}
                          >
                            {item.href === "/review" ? reviewCount : item.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {/* 하단 영역: 오늘의 학습 목표 카드 + 설정 + 프로필 */}
      <div className="mt-auto shrink-0 space-y-2.5 px-4 pt-2.5 pb-4 [@media(max-height:760px)]:space-y-2 [@media(max-height:760px)]:pt-2 [@media(max-height:760px)]:pb-3">
        <div className="rounded-2xl bg-[#d4f068] p-3.5 text-[#161726] [@media(max-height:760px)]:p-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">{dailyGoal.title}</h2>
            <button
              type="button"
              onClick={onOpenGoalModal}
              className="rounded-lg bg-[#161726]/10 px-2 py-0.5 text-[11px] font-bold text-[#161726] hover:bg-[#161726]/20"
            >
              목표 변경
            </button>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#161726]/80">
            {dailyGoal.completedWords} / {dailyGoal.targetWords} 단어 ({progressPercent}%)
          </p>
          <p className="mt-0.5 text-[11px] text-[#161726]/75">
            {getDailyGoalStatusMessage(dailyGoal.completedWords, dailyGoal.targetWords)}
          </p>
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#161726]/15"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="오늘의 학습 목표 진행률"
          >
            <div
              className="h-full rounded-full bg-[#161726] transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <Link
            href={dailyGoal.ctaHref}
            onClick={onNavigate}
            className="mt-2.5 inline-flex w-full items-center justify-center rounded-xl bg-[#161726] px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
          >
            {dailyGoal.ctaLabel}
          </Link>
        </div>

        <div className="space-y-1 border-t border-white/10 pt-2.5 [@media(max-height:760px)]:pt-2">
          <Link
            href="/settings"
            onClick={onNavigate}
            aria-current={isSettingsActive ? "page" : undefined}
            className={`flex items-center gap-3 rounded-full px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4f068] ${
              isSettingsActive
                ? "bg-[#d4f068] font-semibold text-[#161726]"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <SettingsIcon
              className={`h-5 w-5 shrink-0 ${
                isSettingsActive ? "text-[#161726]" : "text-slate-400"
              }`}
            />
            <span>설정</span>
          </Link>

          <div className="flex items-center gap-3 rounded-xl px-3 py-2">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-bold text-[#d4f068]"
              aria-hidden="true"
            >
              {userProfile.name.slice(0, 1)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {userProfile.name}
              </p>
              <p className="truncate text-xs text-slate-400">
                {userProfile.subtitle}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Sidebar({
  dailyGoal = MOCK_DAILY_GOAL,
  userProfile = MOCK_USER_PROFILE,
  reviewCount,
}: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  const closeDrawer = () => {
    setMobileOpen(false);
    menuButtonRef.current?.focus();
  };

  return (
    <>
      {/* 모바일 상단 바 */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-[#161726] px-4 py-3 text-white lg:hidden">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4f068]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#d4f068] text-[#161726] text-xs font-extrabold">
            TW
          </span>
          <span className="text-sm font-bold tracking-wide">TOEIC WORDS</span>
        </Link>

        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="메뉴 열기"
          aria-expanded={mobileOpen}
          aria-controls="mobile-sidebar-drawer"
          className="rounded-lg p-2 text-slate-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4f068]"
        >
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 6h16" />
            <path d="M4 12h16" />
            <path d="M4 18h16" />
          </svg>
        </button>
      </header>

      {/* 데스크톱 고정 사이드바 (250px) */}
      <aside
        aria-label="사이드바 내비게이션"
        className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[250px] lg:flex-col"
      >
        <SidebarContent
          pathname={pathname}
          dailyGoal={dailyGoal}
          userProfile={userProfile}
          reviewCount={reviewCount}
          onOpenGoalModal={() => setGoalModalOpen(true)}
        />
      </aside>

      {/* 모바일 드로어 */}
      {mobileOpen && (
        <div
          id="mobile-sidebar-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="모바일 내비게이션 메뉴"
          className="fixed inset-0 z-50 flex lg:hidden"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={closeDrawer}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-[260px] max-w-[85vw] shadow-2xl">
            <SidebarContent
              pathname={pathname}
              dailyGoal={dailyGoal}
              userProfile={userProfile}
              reviewCount={reviewCount}
              onNavigate={() => setMobileOpen(false)}
              onOpenGoalModal={() => {
                setMobileOpen(false);
                setGoalModalOpen(true);
              }}
              showCloseButton
              onClose={closeDrawer}
              closeButtonRef={closeButtonRef}
            />
          </div>
        </div>
      )}
      <GoalSettingModal
        currentGoal={dailyGoal.targetWords}
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
      />
    </>
  );
}
