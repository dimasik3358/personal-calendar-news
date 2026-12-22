"use client";

import { useEffect, useState } from "react";
import { Sparkles, User } from "lucide-react";
import {
  TOPICS_CATALOG,
  type TopicId,
  type UserProfile,
  type ZodiacSignInfo,
  formatRussianAge,
} from "@/domain/profile";

interface ProfileTileProps {
  profile: UserProfile;
  age: number | null;
  zodiac: ZodiacSignInfo | null;
  todayKey: string;
  onUpdateBirthDate: (raw: string) => { ok: true } | { ok: false; error: string };
  onToggleInterest: (topicId: TopicId) => void;
}

export function ProfileTile({
  profile,
  age,
  zodiac,
  todayKey,
  onUpdateBirthDate,
  onToggleInterest,
}: ProfileTileProps) {
  const [dateInput, setDateInput] = useState(profile.birthDate ?? "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDateInput(profile.birthDate ?? "");
  }, [profile.birthDate]);

  const handleDateChange = (value: string) => {
    setDateInput(value);
    if (!value) {
      onUpdateBirthDate("");
      setError(null);
      return;
    }
    const res = onUpdateBirthDate(value);
    if (!res.ok) {
      setError(res.error);
    } else {
      setError(null);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Профиль</h2>
            <p className="text-xs text-slate-500">Возраст, знак зодиака и интересы</p>
          </div>
        </div>
        {profile.interests.length > 0 && (
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
            {profile.interests.length} тем
          </span>
        )}
      </div>

      {/* Birth date input + derived age/zodiac */}
      <div className="mt-4 space-y-3">
        <div>
          <label
            htmlFor="birth-date-input"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Дата рождения
          </label>
          <div className="flex items-center gap-2">
            <input
              id="birth-date-input"
              type="date"
              max={todayKey}
              value={dateInput}
              onChange={(e) => handleDateChange(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm text-slate-900 outline-none transition focus:ring-2 ${
                error
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                  : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-100"
              }`}
            />
            {dateInput && (
              <button
                type="button"
                onClick={() => handleDateChange("")}
                className="shrink-0 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Сбросить
              </button>
            )}
          </div>
          {error && (
            <p className="mt-1.5 text-xs font-medium text-rose-600" role="alert">
              {error}
            </p>
          )}
        </div>

        {/* Computed Age & Zodiac */}
        {age !== null && zodiac ? (
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
              <div className="text-[11px] uppercase tracking-wide text-slate-500">
                Возраст
              </div>
              <div className="mt-0.5 text-base font-bold text-slate-900">
                {formatRussianAge(age)}
              </div>
            </div>
            <div className="rounded-xl bg-indigo-50/70 p-3 border border-indigo-100">
              <div className="text-[11px] uppercase tracking-wide text-indigo-600">
                Знак зодиака
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-base font-bold text-indigo-950">
                <span>{zodiac.symbol}</span>
                <span>{zodiac.nameRu}</span>
              </div>
              <div className="text-[11px] text-indigo-700/80">{zodiac.elementRu}</div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-500 flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-slate-400" />
            <span>
              Укажите дату рождения, чтобы рассчитать возраст, знак зодиака и открыть гороскоп.
            </span>
          </div>
        )}
      </div>

      {/* Interests */}
      <div className="mt-4 pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-700">
            Интересы (сразу влияют на ленту новостей)
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TOPICS_CATALOG.map((topic) => {
            const active = profile.interests.includes(topic.id);
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => onToggleInterest(topic.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? "bg-indigo-600 text-white shadow-xs hover:bg-indigo-700"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200/80"
                }`}
              >
                <span>{topic.emoji}</span>
                <span>{topic.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
