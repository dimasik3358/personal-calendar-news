import { describe, expect, it } from "vitest";
import {
  archiveHabit,
  createHabit,
  createInitialHabitsState,
  getDayProgress,
  getHabitHistory,
  getHabitStreak,
  toggleHabitCompletion,
} from "../habits";

describe("habits domain", () => {
  const today = "2026-06-15";

  it("creates habits with validation and prevents case-insensitive duplicates", () => {
    let state = createInitialHabitsState();

    expect(createHabit(state, "   ", today).ok).toBe(false);
    expect(createHabit(state, "a".repeat(81), today).ok).toBe(false);

    const created = createHabit(state, "  Зарядка  ", today, () => "h1");
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    state = created.state;
    expect(created.habit.title).toBe("Зарядка");

    const dup = createHabit(state, "зарядка", today, () => "h2");
    expect(dup.ok).toBe(false);
  });

  it("tracks completions per specific date and isolates switching days", () => {
    let state = createInitialHabitsState();
    const r1 = createHabit(state, "Чтение 20 минут", today, () => "h1");
    if (!r1.ok) throw new Error("unexpected");
    state = r1.state;

    const r2 = createHabit(state, "Прогулка", today, () => "h2");
    if (!r2.ok) throw new Error("unexpected");
    state = r2.state;

    // Mark h1 on today, h2 on yesterday
    const t1 = toggleHabitCompletion(state, "h1", "2026-06-15", today);
    expect(t1.ok).toBe(true);
    if (!t1.ok) return;
    state = t1.state;

    const t2 = toggleHabitCompletion(state, "h2", "2026-06-14", today);
    expect(t2.ok).toBe(true);
    if (!t2.ok) return;
    state = t2.state;

    expect(getDayProgress(state, "2026-06-15")).toEqual({
      completedCount: 1,
      totalCount: 2,
      percent: 50,
    });
    expect(getDayProgress(state, "2026-06-14")).toEqual({
      completedCount: 1,
      totalCount: 2,
      percent: 50,
    });
    expect(getDayProgress(state, "2026-06-13")).toEqual({
      completedCount: 0,
      totalCount: 2,
      percent: 0,
    });

    // Rejects future date
    const futureRes = toggleHabitCompletion(state, "h1", "2026-06-16", today);
    expect(futureRes.ok).toBe(false);
  });

  it("preserves past completion history when archiving a habit", () => {
    let state = createInitialHabitsState();
    const r1 = createHabit(state, "Вода 2л", today, () => "h1");
    if (!r1.ok) throw new Error("unexpected");
    state = r1.state;

    const t1 = toggleHabitCompletion(state, "h1", "2026-06-14", today);
    if (!t1.ok) throw new Error("unexpected");
    state = t1.state;

    state = archiveHabit(state, "h1");

    // Still visible on 2026-06-14 because it was completed then
    expect(getDayProgress(state, "2026-06-14")).toEqual({
      completedCount: 1,
      totalCount: 1,
      percent: 100,
    });
    // Hidden on 2026-06-15 where it was not completed
    expect(getDayProgress(state, "2026-06-15")).toEqual({
      completedCount: 0,
      totalCount: 0,
      percent: 0,
    });
  });

  it("computes history window and active streaks accurately", () => {
    let state = createInitialHabitsState();
    const r1 = createHabit(state, "Медитация", today, () => "h1");
    if (!r1.ok) throw new Error("unexpected");
    state = r1.state;

    for (const day of ["2026-06-13", "2026-06-14", "2026-06-15"]) {
      const res = toggleHabitCompletion(state, "h1", day, today);
      if (res.ok) state = res.state;
    }

    expect(getHabitStreak(state, "h1", today)).toBe(3);

    const history = getHabitHistory(state, "h1", today, 4);
    expect(history).toEqual([
      { dateKey: "2026-06-12", completed: false },
      { dateKey: "2026-06-13", completed: true },
      { dateKey: "2026-06-14", completed: true },
      { dateKey: "2026-06-15", completed: true },
    ]);
  });
});
