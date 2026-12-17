export type NavIconName =
  | "home"
  | "book"
  | "bookmark"
  | "refresh"
  | "checkSquare"
  | "barChart";

export interface NavItem {
  label: string;
  href: string;
  icon: NavIconName;
  badge?: number;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export interface DailyGoalSummary {
  title: string;
  completedWords: number;
  targetWords: number;
  ctaLabel: string;
  ctaHref: string;
}

export interface UserProfileSummary {
  name: string;
  subtitle: string;
}

// 예시 데이터: 추후 Supabase 실제 데이터로 교체
export const MOCK_REVIEW_COUNT = 24;

export const MOCK_DAILY_GOAL: DailyGoalSummary = {
  title: "오늘의 학습 목표",
  completedWords: 12,
  targetWords: 20,
  ctaLabel: "이어서 학습하기 →",
  ctaHref: "/study",
};

export const MOCK_USER_PROFILE: UserProfileSummary = {
  name: "학습자",
  subtitle: "TOEIC 850+ 목표",
};

export const SIDEBAR_NAV_GROUPS: NavGroup[] = [
  {
    title: "학습",
    items: [
      { label: "학습 홈", href: "/", icon: "home" },
      { label: "단어 학습", href: "/study", icon: "book" },
      { label: "내 단어장", href: "/my-words", icon: "bookmark" },
    ],
  },
  {
    title: "복습 · 확인",
    items: [
      {
        label: "복습하기",
        href: "/review",
        icon: "refresh",
        badge: MOCK_REVIEW_COUNT,
      },
      { label: "단어 테스트", href: "/test", icon: "checkSquare" },
      { label: "학습 기록", href: "/history", icon: "barChart" },
    ],
  },
];
