"use client";

import { AlertTriangle, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { type AdaptationState } from "@/domain/news";
import { TOPIC_LABEL_MAP, type TopicId } from "@/domain/profile";
import { SOURCE_NAME_MAP } from "@/infrastructure/newsSources";

interface TransparencyModalProps {
  open: boolean;
  onClose: () => void;
  interests: TopicId[];
  adaptation: AdaptationState;
  onResetAdaptation: () => void;
  onSimulateNewsError: () => void;
}

function WeightBadge({ label, value }: { label: string; value: number }) {
  const positive = value > 0;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border ${
        positive
          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
          : "bg-rose-50 text-rose-800 border-rose-200"
      }`}
    >
      <span>{label}</span>
      <span className="font-bold">
        {positive ? `+${value.toFixed(2)}` : value.toFixed(2)}
      </span>
    </span>
  );
}

export function TransparencyModal({
  open,
  onClose,
  interests,
  adaptation,
  onResetAdaptation,
  onSimulateNewsError,
}: TransparencyModalProps) {
  if (!open) return null;

  const feedbackList = Object.values(adaptation.feedbackById);
  const likesCount = feedbackList.filter((f) => f.vote === "like").length;
  const dislikesCount = feedbackList.filter((f) => f.vote === "dislike").length;

  const topicEntries = Object.entries(adaptation.weights.topicWeights).sort(
    (a, b) => Math.abs(b[1]) - Math.abs(a[1]),
  );
  const sourceEntries = Object.entries(adaptation.weights.sourceWeights).sort(
    (a, b) => Math.abs(b[1]) - Math.abs(a[1]),
  );
  const keywordEntries = Object.entries(adaptation.weights.keywordWeights)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 12);

  const hasAdaptation = feedbackList.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transparency-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white p-5 shadow-xl border border-slate-200">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h2 id="transparency-title" className="text-base font-bold text-slate-900">
                Прозрачность персонализации
              </h2>
              <p className="text-xs text-slate-500">
                Какие данные и веса прямо сейчас формируют порядок новостей
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm">
          {/* Active interests */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
              1. Интересы из профиля (+3.0 за первую тему, +1.0 за доп., макс. +5.0)
            </h3>
            {interests.length === 0 ? (
              <p className="text-xs text-slate-500">
                Интересы не выбраны — новости ранжируются по свежести и вашим оценкам.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {interests.map((id) => (
                  <span
                    key={id}
                    className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800 border border-indigo-200"
                  >
                    {TOPIC_LABEL_MAP[id] ?? id}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Feedback summary */}
          <div className="rounded-xl bg-slate-50 p-3 border border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-700">
              Учтено оценок:{" "}
              <span className="font-bold text-slate-900">{feedbackList.length}</span>{" "}
              <span className="text-emerald-700">(+{likesCount} интересно)</span>{" "}
              <span className="text-rose-700">({dislikesCount} не интересно)</span>
            </div>
            <button
              type="button"
              disabled={!hasAdaptation}
              onClick={onResetAdaptation}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Сбросить адаптацию
            </button>
          </div>

          {/* Topic weights */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
              2. Адаптивные веса тем (диапазон −1.5 … +1.5)
            </h3>
            {topicEntries.length === 0 ? (
              <p className="text-xs text-slate-400">
                Пока все веса тем равны 0. Оцените несколько новостей, чтобы обучить ленту.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {topicEntries.map(([topicId, val]) => (
                  <WeightBadge
                    key={topicId}
                    label={TOPIC_LABEL_MAP[topicId as TopicId] ?? topicId}
                    value={val}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Source weights */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
              3. Адаптивные веса источников (диапазон −1.0 … +1.0)
            </h3>
            {sourceEntries.length === 0 ? (
              <p className="text-xs text-slate-400">Пока все веса источников равны 0.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {sourceEntries.map(([sourceId, val]) => (
                  <WeightBadge
                    key={sourceId}
                    label={SOURCE_NAME_MAP[sourceId] ?? sourceId}
                    value={val}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Keyword weights */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
              4. Топ весов ключевых слов (диапазон −0.8 … +0.8)
            </h3>
            {keywordEntries.length === 0 ? (
              <p className="text-xs text-slate-400">Пока нет накопленных весов по словам.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {keywordEntries.map(([kw, val]) => (
                  <WeightBadge key={kw} label={kw} value={val} />
                ))}
              </div>
            )}
          </div>

          {/* Formula note */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-600 leading-relaxed">
            <strong className="text-slate-800">Формула скора:</strong> база (1.0) +
            интересы профиля + веса тем + вес источника + ключевые слова + свежесть (до
            +1.5, затухает за 24 ч) + прямая оценка новости (+1.5 / −4.0). Сброс адаптации
            обнуляет только оценки и веса, не затрагивая профиль и привычки.
          </div>

          {/* Diagnostic helper to test error + cached snapshot state */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <span className="text-[11px] text-slate-400">
              Проверка отказоустойчивости RSS:
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSimulateNewsError();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Смоделировать сбой RSS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
