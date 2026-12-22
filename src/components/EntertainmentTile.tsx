"use client";

import { useState } from "react";
import { Dices, RefreshCw, Sparkles, Stars } from "lucide-react";
import { type DateKey } from "@/domain/date";
import {
  type EntertainmentState,
  getDailyForecast,
} from "@/domain/entertainment";
import { type ZodiacSignInfo } from "@/domain/profile";

interface EntertainmentTileProps {
  entertainment: EntertainmentState;
  selectedDate: DateKey;
  zodiac: ZodiacSignInfo | null;
  onRevealForecast: (dateKey: DateKey) => void;
  onDrawTarot: (dateKey: DateKey) => void;
  onRollDice: () => void;
}

type EntertainmentTab = "forecast" | "tarot" | "dice";

const DICE_SYMBOLS = ["", "⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

export function EntertainmentTile({
  entertainment,
  selectedDate,
  zodiac,
  onRevealForecast,
  onDrawTarot,
  onRollDice,
}: EntertainmentTileProps) {
  const [activeTab, setActiveTab] = useState<EntertainmentTab>("forecast");
  const [isRolling, setIsRolling] = useState(false);

  const isForecastRevealed = Boolean(entertainment.revealedForecastDates[selectedDate]);
  const forecast = isForecastRevealed
    ? getDailyForecast(selectedDate, zodiac?.id ?? null)
    : null;
  const tarotDraw = entertainment.tarotByDate[selectedDate] ?? null;
  const lastRoll = entertainment.diceHistory[0] ?? null;

  const handleRoll = () => {
    if (isRolling) return;
    setIsRolling(true);
    window.setTimeout(() => {
      onRollDice();
      setIsRolling(false);
    }, 260);
  };

  return (
    <section className="rounded-2xl border border-violet-200/80 bg-gradient-to-b from-violet-50/40 to-white p-4 sm:p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-violet-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
            <Stars className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Прогноз, Таро и кубик
            </h2>
            <p className="text-xs text-slate-500">Дата в календаре: {selectedDate}</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900 border border-amber-200">
          <Sparkles className="h-3 w-3" />
          Развлекательный блок
        </span>
      </div>

      {/* Tabs */}
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
        {(
          [
            { id: "forecast", label: "День и знак" },
            { id: "tarot", label: "Карта Таро" },
            { id: "dice", label: "Кубик 1–6" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
              activeTab === tab.id
                ? "bg-white text-violet-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Daily affirmation & horoscope */}
      {activeTab === "forecast" && (
        <div className="mt-3.5 space-y-3">
          {!isForecastRevealed ? (
            <div className="rounded-xl border border-dashed border-violet-200 bg-white/80 p-4 text-center space-y-2.5">
              <p className="text-xs text-slate-600">
                Результат появляется только по вашему действию.
              </p>
              <button
                type="button"
                onClick={() => onRevealForecast(selectedDate)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Открыть установку и гороскоп на {selectedDate}
              </button>
            </div>
          ) : (
            forecast && (
              <div className="space-y-2.5">
                <div className="rounded-xl bg-white p-3 border border-violet-100">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-violet-600">
                    Установка дня
                  </div>
                  <p className="mt-1 text-sm text-slate-800 leading-relaxed">
                    «{forecast.affirmation}»
                  </p>
                </div>

                {forecast.horoscope ? (
                  <div className="rounded-xl bg-violet-50/70 p-3 border border-violet-100">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-violet-700">
                        Гороскоп • {zodiac?.symbol} {forecast.horoscope.zodiacNameRu}
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-violet-800 border border-violet-100">
                        Число дня: {forecast.horoscope.luckyNumber}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-800 leading-relaxed">
                      {forecast.horoscope.text}
                    </p>
                    <p className="mt-1.5 text-xs text-violet-700">
                      Настрой дня: <span className="font-medium">{forecast.horoscope.mood}</span>
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                    Для гороскопа укажите дату рождения в плитке «Профиль» — знак зодиака подставится автоматически.
                  </div>
                )}
              </div>
            )
          )}
          <p className="text-[11px] text-slate-500">
            Правило повтора: прогноз фиксируется для выбранной даты и знака. Выберите другой день в календаре, чтобы открыть новый прогноз.
          </p>
        </div>
      )}

      {/* Tab 2: Tarot */}
      {activeTab === "tarot" && (
        <div className="mt-3.5 space-y-3">
          {!tarotDraw ? (
            <div className="rounded-xl border border-dashed border-violet-200 bg-white/80 p-4 text-center space-y-2.5">
              <p className="text-xs text-slate-600">
                Колода Старших Арканов готова. Нажмите, чтобы вытянуть карту дня.
              </p>
              <button
                type="button"
                onClick={() => onDrawTarot(selectedDate)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 cursor-pointer"
              >
                <Stars className="h-3.5 w-3.5" />
                Вытянуть карту дня
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-white p-3.5 border border-violet-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-900">
                    Аркан {tarotDraw.card.number}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {tarotDraw.card.nameRu}
                  </span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    tarotDraw.reversed
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {tarotDraw.reversed ? "Перевёрнутая" : "Прямая"}
                </span>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {tarotDraw.reversed
                  ? tarotDraw.card.reversedMeaning
                  : tarotDraw.card.uprightMeaning}
              </p>
              <p className="text-xs text-violet-800 bg-violet-50 rounded-lg px-2.5 py-1.5">
                Совет: {tarotDraw.card.advice}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-500">
                  {tarotDraw.isDailyCard
                    ? "Основная карта дня"
                    : `Дополнительный расклад #${tarotDraw.redrawCount}`}
                </span>
                <button
                  type="button"
                  onClick={() => onDrawTarot(selectedDate)}
                  className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-800 hover:bg-violet-100 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  Вытянуть доп. карту
                </button>
              </div>
            </div>
          )}
          <p className="text-[11px] text-slate-500">
            Правило повтора: первое нажатие за дату даёт основную карту дня; повторное нажатие вытягивает доп. карту со счётчиком (без повтора подряд).
          </p>
        </div>
      )}

      {/* Tab 3: Virtual Die */}
      {activeTab === "dice" && (
        <div className="mt-3.5 space-y-3">
          <div className="rounded-xl border border-violet-100 bg-white p-4 text-center space-y-3">
            {lastRoll ? (
              <div className="flex flex-col items-center">
                <div
                  className={`text-6xl leading-none select-none transition-transform ${
                    isRolling ? "scale-90 opacity-60 rotate-12" : "scale-100"
                  }`}
                >
                  {DICE_SYMBOLS[lastRoll.value]}
                </div>
                <div className="mt-1 text-sm font-bold text-slate-900">
                  Выпало: {lastRoll.value}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-600">
                Нажмите кнопку ниже, чтобы бросить виртуальный шестигранный кубик.
              </p>
            )}

            <button
              type="button"
              disabled={isRolling}
              onClick={handleRoll}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60 cursor-pointer"
            >
              <Dices className="h-4 w-4" />
              {isRolling ? "Бросаем..." : lastRoll ? "Бросить ещё раз" : "Бросить кубик"}
            </button>

            {entertainment.diceHistory.length > 0 && (
              <div className="pt-2 border-t border-slate-100">
                <div className="text-[11px] text-slate-500 mb-1.5">
                  Последние броски:
                </div>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {entertainment.diceHistory.map((item, idx) => (
                    <span
                      key={`${item.rolledAt}-${idx}`}
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-semibold ${
                        idx === 0
                          ? "bg-violet-600 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {item.value}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            Правило повтора: каждый клик выполняет новый независимый случайный бросок 1–6 (с защитой от двойного клика); сохраняются последние 8 результатов.
          </p>
        </div>
      )}
    </section>
  );
}
