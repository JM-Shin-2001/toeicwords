import { createClient } from "@/lib/supabase/server";

export interface WordItem {
  id: number;
  day: string;
  word: string;
  meaning: string;
}

export interface DaySummary {
  rawDay: string;
  label: string;
  count: number;
}

export type QueryStatus = "ok" | "unauthenticated" | "error";

export interface WordQueryResult<T> {
  status: QueryStatus;
  data: T;
}

interface WordSummaryRow {
  순번: number;
  Day: string | null;
}

interface WordRow {
  순번: number;
  Day: string | null;
  단어: string | null;
  뜻: string | null;
}

const PAGE_SIZE = 1000;

export function extractDayNumber(rawDay: string): number {
  const match = rawDay.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : Number.MAX_SAFE_INTEGER;
}

export function formatDayLabel(rawDay: string): string {
  const num = extractDayNumber(rawDay);
  if (!Number.isFinite(num) || num === Number.MAX_SAFE_INTEGER) {
    return rawDay.toUpperCase();
  }
  return `DAY ${String(num).padStart(2, "0")}`;
}

export async function getDaySummaries(): Promise<WordQueryResult<DaySummary[]>> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return { status: "unauthenticated", data: [] };
    }
    const counts = new Map<string, number>();
    let from = 0;

    while (true) {
      const { data, error } = await supabase
        .from("word")
        .select("순번, Day")
        .order("순번", { ascending: true })
        .range(from, from + PAGE_SIZE - 1)
        .returns<WordSummaryRow[]>();

      if (error) {
        return { status: "error", data: [] };
      }

      if (!data || data.length === 0) {
        break;
      }

      for (const row of data) {
        const rawDay = row.Day;
        if (typeof rawDay === "string" && rawDay.trim().length > 0) {
          counts.set(rawDay, (counts.get(rawDay) ?? 0) + 1);
        }
      }

      if (data.length < PAGE_SIZE) {
        break;
      }
      from += PAGE_SIZE;
    }

    const summaries: DaySummary[] = Array.from(counts.entries())
      .map(([rawDay, count]) => ({
        rawDay,
        label: formatDayLabel(rawDay),
        count,
      }))
      .sort((a, b) => extractDayNumber(a.rawDay) - extractDayNumber(b.rawDay));

    return { status: "ok", data: summaries };
  } catch {
    return { status: "error", data: [] };
  }
}

export async function getWordsByDay(
  rawDay: string
): Promise<WordQueryResult<WordItem[]>> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return { status: "unauthenticated", data: [] };
    }
    const items: WordItem[] = [];
    let from = 0;

    while (true) {
      const { data, error } = await supabase
        .from("word")
        .select("순번, Day, 단어, 뜻")
        .eq("Day", rawDay)
        .order("순번", { ascending: true })
        .range(from, from + PAGE_SIZE - 1)
        .returns<WordRow[]>();

      if (error) {
        return { status: "error", data: [] };
      }

      if (!data || data.length === 0) {
        break;
      }

      for (const row of data) {
        items.push({
          id: Number(row.순번),
          day: String(row.Day ?? rawDay),
          word: String(row.단어 ?? ""),
          meaning: String(row.뜻 ?? ""),
        });
      }

      if (data.length < PAGE_SIZE) {
        break;
      }
      from += PAGE_SIZE;
    }

    return { status: "ok", data: items };
  } catch {
    return { status: "error", data: [] };
  }
}

export async function getAllWords(): Promise<WordQueryResult<WordItem[]>> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return { status: "unauthenticated", data: [] };
    }
    const items: WordItem[] = [];
    let from = 0;

    while (true) {
      const { data, error } = await supabase
        .from("word")
        .select("순번, Day, 단어, 뜻")
        .order("순번", { ascending: true })
        .range(from, from + PAGE_SIZE - 1)
        .returns<WordRow[]>();

      if (error) {
        return { status: "error", data: [] };
      }

      if (!data || data.length === 0) {
        break;
      }

      for (const row of data) {
        items.push({
          id: Number(row.순번),
          day: String(row.Day ?? ""),
          word: String(row.단어 ?? ""),
          meaning: String(row.뜻 ?? ""),
        });
      }

      if (data.length < PAGE_SIZE) {
        break;
      }
      from += PAGE_SIZE;
    }

    return { status: "ok", data: items };
  } catch {
    return { status: "error", data: [] };
  }
}
