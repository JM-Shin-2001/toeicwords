import { MOCK_DAILY_GOAL, MOCK_REVIEW_COUNT } from "@/lib/navigation";

export type DayStudyStatus = "학습 전" | "학습 중" | "학습 완료";

export interface DayStudyItem {
  dayLabel: string;
  completedWords: number;
  totalWords: number;
  status: DayStudyStatus;
  href: string;
}

export interface WeeklyStudyDay {
  day: string;
  words: number;
  isToday?: boolean;
}

export interface QuickActionItem {
  title: string;
  description: string;
  href: string;
  icon: "bookmark" | "checkSquare" | "barChart";
}

export interface HomeDashboardData {
  isMockData: boolean;
  todayCompleted: number;
  todayTarget: number;
  reviewCount: number;
  streakDays: number;
  weeklyAccuracy: number | null;
  currentDayLabel: string;
  currentDayDescription: string;
  dayList: DayStudyItem[];
  weeklyStudy: WeeklyStudyDay[];
  quickActions: QuickActionItem[];
}

// 예시 데이터: 추후 Supabase 실제 데이터 조회로 교체
export const MOCK_HOME_DATA: HomeDashboardData = {
  isMockData: true,
  todayCompleted: MOCK_DAILY_GOAL.completedWords,
  todayTarget: MOCK_DAILY_GOAL.targetWords,
  reviewCount: MOCK_REVIEW_COUNT,
  streakDays: 5,
  weeklyAccuracy: 85,
  currentDayLabel: "DAY 03",
  currentDayDescription: "비즈니스와 업무에 자주 쓰이는 단어를 익혀보세요.",
  dayList: [
    {
      dayLabel: "DAY 01",
      completedWords: 20,
      totalWords: 20,
      status: "학습 완료",
      href: "/study",
    },
    {
      dayLabel: "DAY 02",
      completedWords: 20,
      totalWords: 20,
      status: "학습 완료",
      href: "/study",
    },
    {
      dayLabel: "DAY 03",
      completedWords: MOCK_DAILY_GOAL.completedWords,
      totalWords: MOCK_DAILY_GOAL.targetWords,
      status: "학습 중",
      href: "/study",
    },
  ],
  weeklyStudy: [
    { day: "월", words: 20 },
    { day: "화", words: 15 },
    { day: "수", words: 22 },
    { day: "목", words: 18 },
    { day: "금", words: MOCK_DAILY_GOAL.completedWords, isToday: true },
    { day: "토", words: 0 },
    { day: "일", words: 0 },
  ],
  quickActions: [
    {
      title: "내 단어장",
      description: "저장한 단어 확인하기",
      href: "/my-words",
      icon: "bookmark",
    },
    {
      title: "단어 테스트",
      description: "외운 단어 점검하기",
      href: "/test",
      icon: "checkSquare",
    },
    {
      title: "학습 기록",
      description: "나의 학습 변화 확인하기",
      href: "/history",
      icon: "barChart",
    },
  ],
};
