"use client";

import { type FormEvent, useMemo, useState } from "react";
import {
  Archive,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
} from "lucide-react";
import {
  type DateKey,
  compareDateKeys,
  daysInMonth,
  formatDateKey,
  getWeekdayMonFirst,
  parseDateKey,
} from "@/domain/date";
import {
  type HabitsState,
  getDayProgress,
  getHabitHistory,
  getHabitStreak,
  getHabitsForDate,
} from "@/domain/habits";

interface CalendarHabitsTileProps {
  habitsState: HabitsState;
  todayKey: DateKey;
  selectedDate: DateKey;
  onSelectDate: (dateKey: DateKey) => void;
  onAddHabit: (title: string) => { ok: true } | { ok: false; error: string };
  onToggleHabit: (habitId: string, dateKey: DateKey) => { ok: true } | { ok: false; error: string };
  onArchiveHabit: (habitId: string) => void;
}

const MONTH_NAMES_RU = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

const WEEKDAYS_RU = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

function formatReadableDate(dateKey: DateKey): string {
  const parsed = parseDateKey(dateKey);
  if (!parsed) return dateKey;
  const genitiveMonths = [
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря",
  ];
  return `${parsed.day} ${genitiveMonths[parsed.month - 1]} ${parsed.year}`;
}

export function CalendarHabitsTile({
  habitsState,
  todayKey,
  selectedDate,
  onSelectDate,
  onAddHabit,
  onToggleHabit,
  onArchiveHabit,
}: CalendarHabitsTileProps) {
  const parsedSelected = parseDateKey(selectedDate) ?? { year: 2026, month: 1, day: 1 };
  const [viewYear, setViewYear] = useState(parsedSelected.year);
  const [viewMonth, setViewMonth] = useState(parsedSelected.month);
  const [newHabitTitle, setNewHabitTitle] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const isFutureDate = compareDateKeys(selectedDate, todayKey) > 0;

  const dayEntries = useMemo(
    () => getHabitsForDate(habitsState, selectedDate),
    [habitsState, selectedDate],
  );

  const dayProgress = useMemo(
    () => getDayProgress(habitsState, selectedDate),
    [habitsState, selectedDate],
  );

  const calendarCells = useMemo(() => {
    const firstKey = formatDateKey({ year: viewYear, month: viewMonth, day: 1 });
    const leadingBlanks = getWeekdayMonFirst(firstKey);
    const totalDays = daysInMonth(viewYear, viewMonth);
    const cells: Array<DateKey | null> = [];
    for (let i = 0; i < leadingBlanks; i += 1) cells.push(null);
    for (let day = 1; day <= totalDays; day += 1) {
      cells.push(formatDateKey({ year: viewYear, month: viewMonth, day }));
    }
    return cells;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setViewMonth(nextMonth);
    setViewYear(nextYear);
  };

  const jumpToToday = () => {
    const parsed = parseDateKey(todayKey);
    if (parsed) {
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
    }
    onSelectDate(todayKey);
    setActionError(null);
  };

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onAddHabit(newHabitTitle);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setNewHabitTitle("");
    setFormError(null);
  };

  const handleToggle = (habitId: string) => {
    const res = onToggleHabit(habitId, selectedDate);
    if (!res.ok) {
      setActionError(res.error);
    } else {
      setActionError(null);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Календарь и привычки
            </h2>
            <p className="text-xs text-slate-500">
              Выбран день: {formatReadableDate(selectedDate)}
            </p>
          </div>
        </div>
        {selectedDate !== todayKey && (
          <button
            type="button"
            onClick={jumpToToday}
            className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            Сегодня
          </button>
        )}
      </div>

      {/* Month calendar */}
      <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
        <div className="flex items-center justify-between mb-2.5">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Предыдущий месяц"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:shadow-xs cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold text-slate-800">
            {MONTH_NAMES_RU[viewMonth - 1]} {viewYear}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Следующий месяц"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:shadow-xs cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-400 mb-1">
          {WEEKDAYS_RU.map((wd) => (
            <div key={wd}>{wd}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((dk, idx) => {
            if (!dk) return <div key={`blank-${idx}`} className="h-8" />;
            const dayNum = Number(dk.slice(8, 10));
            const isSelected = dk === selectedDate;
            const isToday = dk === todayKey;
            const completedOnDay = (habitsState.logs[dk] ?? []).length;

            return (
              <button
                key={dk}
                type="button"
                onClick={() => {
                  onSelectDate(dk);
                  setActionError(null);
                }}
                className={`relative flex h-8 flex-col items-center justify-center rounded-lg text-xs font-medium transition cursor-pointer ${
                  isSelected
                    ? "bg-emerald-600 text-white shadow-xs"
                    : isToday
                      ? "bg-emerald-100/80 text-emerald-900 font-semibold hover:bg-emerald-200/70"
                      : "text-slate-700 hover:bg-white"
                }`}
              >
                <span>{dayNum}</span>
                {completedOnDay > 0 && (
                  <span
                    className={`mt-0.5 h-1 w-1 rounded-full ${
                      isSelected ? "bg-white" : "bg-emerald-500"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Add habit form */}
      <form onSubmit={handleAddSubmit} className="mt-4 flex gap-2">
        <input
          type="text"
          value={newHabitTitle}
          onChange={(e) => {
            setNewHabitTitle(e.target.value);
            if (formError) setFormError(null);
          }}
          placeholder="Новая привычка (например, Чтение 20 мин)"
          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Добавить</span>
        </button>
      </form>
      {formError && (
        <p className="mt-1.5 text-xs font-medium text-rose-600" role="alert">
          {formError}
        </p>
      )}

      {/* Day progress & future warning */}
      <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
        <span className="font-medium">
          Отметки за {selectedDate === todayKey ? "сегодня" : formatReadableDate(selectedDate)}
        </span>
        {dayProgress.totalCount > 0 && (
          <span className="font-semibold text-emerald-700">
            {dayProgress.completedCount} / {dayProgress.totalCount} ({dayProgress.percent}%)
          </span>
        )}
      </div>

      {isFutureDate && (
        <div className="mt-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
          Выбрана будущая дата — отмечать выполнение привычек можно только за сегодня и прошлые дни.
        </div>
      )}

      {actionError && (
        <p className="mt-2 text-xs font-medium text-rose-600" role="alert">
          {actionError}
        </p>
      )}

      {/* Habits list for selectedDate */}
      <div className="mt-2.5 space-y-2">
        {dayEntries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center text-xs text-slate-500">
            Пока нет привычек. Добавьте первую выше, чтобы отслеживать выполнение по дням.
          </div>
        ) : (
          dayEntries.map(({ habit, completed }) => {
            const streak = getHabitStreak(habitsState, habit.id, todayKey);
            const history7 = getHabitHistory(habitsState, habit.id, selectedDate, 7);
            return (
              <div
                key={habit.id}
                className={`rounded-xl border p-3 transition ${
                  completed
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    disabled={isFutureDate}
                    onClick={() => handleToggle(habit.id)}
                    className={`flex min-w-0 flex-1 items-center gap-2.5 text-left ${
                      isFutureDate ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                        completed
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {completed && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span
                      className={`truncate text-sm font-medium ${
                        completed ? "text-emerald-950 line-through decoration-emerald-400" : "text-slate-800"
                      }`}
                    >
                      {habit.title}
                      {habit.archived && (
                        <span className="ml-1.5 text-[11px] font-normal text-slate-400">
                          (в архиве)
                        </span>
                      )}
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {streak > 0 && (
                      <span
                        title="Текущая серия дней"
                        className="inline-flex items-center gap-0.5 rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-700"
                      >
                        <Flame className="h-3 w-3" />
                        {streak}
                      </span>
                    )}
                    {!habit.archived && (
                      <button
                        type="button"
                        onClick={() => onArchiveHabit(habit.id)}
                        title="Убрать в архив (история прошлых дней сохранится)"
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* 7-day mini history bar */}
                <div className="mt-2 flex items-center justify-between gap-2 pl-7">
                  <span className="text-[11px] text-slate-400">7 дней до выбранной даты:</span>
                  <div className="flex items-center gap-1">
                    {history7.map((pt) => (
                      <span
                        key={pt.dateKey}
                        title={`${pt.dateKey}: ${pt.completed ? "выполнено" : "нет отметки"}`}
                        className={`h-2.5 w-2.5 rounded-xs ${
                          pt.completed
                            ? "bg-emerald-500"
                            : pt.dateKey === selectedDate
                              ? "bg-slate-300 ring-1 ring-slate-400"
                              : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
