import { type DateKey, addDays, compareDateKeys, parseDateKey } from "./date";

export interface Habit {
  id: string;
  title: string;
  createdAt: DateKey;
  archived?: boolean;
}

export interface HabitsState {
  habits: Habit[];
  logs: Record<DateKey, string[]>;
}

export interface HabitDayEntry {
  habit: Habit;
  completed: boolean;
}

export interface DayProgress {
  completedCount: number;
  totalCount: number;
  percent: number;
}

export interface HabitHistoryPoint {
  dateKey: DateKey;
  completed: boolean;
}

export const MAX_HABIT_TITLE_LENGTH = 80;

export function createInitialHabitsState(): HabitsState {
  return {
    habits: [],
    logs: {},
  };
}

export function createHabit(
  state: HabitsState,
  rawTitle: string,
  todayKey: DateKey,
  idFactory: () => string = () => `habit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
): { ok: true; state: HabitsState; habit: Habit } | { ok: false; error: string } {
  const title = rawTitle.trim();
  if (!title) {
    return { ok: false, error: "Введите название привычки." };
  }
  if (title.length > MAX_HABIT_TITLE_LENGTH) {
    return {
      ok: false,
      error: `Название слишком длинное (максимум ${MAX_HABIT_TITLE_LENGTH} символов).`,
    };
  }

  const normalized = title.toLowerCase();
  const duplicate = state.habits.some(
    (h) => !h.archived && h.title.trim().toLowerCase() === normalized,
  );
  if (duplicate) {
    return { ok: false, error: "Такая привычка уже есть в списке." };
  }

  const habit: Habit = {
    id: idFactory(),
    title,
    createdAt: todayKey,
    archived: false,
  };

  return {
    ok: true,
    habit,
    state: {
      ...state,
      habits: [...state.habits, habit],
    },
  };
}

export function archiveHabit(state: HabitsState, habitId: string): HabitsState {
  return {
    ...state,
    habits: state.habits.map((h) =>
      h.id === habitId ? { ...h, archived: true } : h,
    ),
  };
}

export function toggleHabitCompletion(
  state: HabitsState,
  habitId: string,
  dateKey: DateKey,
  todayKey: DateKey,
): { ok: true; state: HabitsState; completed: boolean } | { ok: false; error: string } {
  if (!parseDateKey(dateKey)) {
    return { ok: false, error: "Некорректная дата." };
  }
  if (compareDateKeys(dateKey, todayKey) > 0) {
    return { ok: false, error: "Нельзя отмечать выполнение привычек на будущие даты." };
  }

  const exists = state.habits.some((h) => h.id === habitId);
  if (!exists) {
    return { ok: false, error: "Привычка не найдена." };
  }

  const currentDayIds = state.logs[dateKey] ?? [];
  const alreadyDone = currentDayIds.includes(habitId);

  const nextDayIds = alreadyDone
    ? currentDayIds.filter((id) => id !== habitId)
    : [...currentDayIds, habitId];

  const nextLogs = { ...state.logs };
  if (nextDayIds.length === 0) {
    delete nextLogs[dateKey];
  } else {
    nextLogs[dateKey] = nextDayIds;
  }

  return {
    ok: true,
    completed: !alreadyDone,
    state: {
      ...state,
      logs: nextLogs,
    },
  };
}

export function getHabitsForDate(state: HabitsState, dateKey: DateKey): HabitDayEntry[] {
  const completedSet = new Set(state.logs[dateKey] ?? []);

  return state.habits
    .filter((h) => !h.archived || completedSet.has(h.id))
    .map((habit) => ({
      habit,
      completed: completedSet.has(habit.id),
    }));
}

export function getDayProgress(state: HabitsState, dateKey: DateKey): DayProgress {
  const entries = getHabitsForDate(state, dateKey);
  const totalCount = entries.length;
  const completedCount = entries.filter((e) => e.completed).length;
  const percent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
  return { completedCount, totalCount, percent };
}

export function getHabitHistory(
  state: HabitsState,
  habitId: string,
  endDateKey: DateKey,
  daysCount = 7,
): HabitHistoryPoint[] {
  const points: HabitHistoryPoint[] = [];
  for (let offset = daysCount - 1; offset >= 0; offset -= 1) {
    const dateKey = addDays(endDateKey, -offset);
    const completed = (state.logs[dateKey] ?? []).includes(habitId);
    points.push({ dateKey, completed });
  }
  return points;
}

/**
 * Counts consecutive completed days ending on `todayKey`.
 * If `todayKey` is not yet marked, counts the active streak ending on yesterday.
 */
export function getHabitStreak(
  state: HabitsState,
  habitId: string,
  todayKey: DateKey,
  maxLookbackDays = 365,
): number {
  const isCompletedOn = (dk: DateKey) => (state.logs[dk] ?? []).includes(habitId);
  let cursor = isCompletedOn(todayKey) ? todayKey : addDays(todayKey, -1);
  let streak = 0;

  while (streak < maxLookbackDays && isCompletedOn(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}
