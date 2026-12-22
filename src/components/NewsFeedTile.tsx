"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Archive,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Newspaper,
  RefreshCw,
  SlidersHorizontal,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import {
  type AdaptationState,
  type FeedbackVote,
  type NewsItem,
  type RankedNewsItem,
} from "@/domain/news";
import { TOPICS_CATALOG, TOPIC_LABEL_MAP, type TopicId } from "@/domain/profile";
import { type NewsSnapshot } from "@/infrastructure/newsSnapshot";
import { type NewsFeedViewState } from "@/state/useDashboardState";

interface NewsFeedTileProps {
  newsState: NewsFeedViewState;
  rankedNews: RankedNewsItem[];
  adaptation: AdaptationState;
  availableSnapshot: NewsSnapshot;
  onVote: (item: NewsItem, vote: FeedbackVote) => void;
  onRefresh: () => void;
  onShowSnapshot: () => void;
  onOpenTransparency: () => void;
}

function formatDateTimeRu(iso: string | null): string {
  if (!iso) return "дата не указана";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "дата не указана";
  return d.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDelta(delta: number): string {
  if (delta === 0) return "0";
  return delta > 0 ? `+${delta.toFixed(2)}` : delta.toFixed(2);
}

export function NewsFeedTile({
  newsState,
  rankedNews,
  adaptation,
  availableSnapshot,
  onVote,
  onRefresh,
  onShowSnapshot,
  onOpenTransparency,
}: NewsFeedTileProps) {
  const [topicFilter, setTopicFilter] = useState<TopicId | "all">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const votesCount = Object.keys(adaptation.feedbackById).length;

  const visibleItems = useMemo(() => {
    if (topicFilter === "all") return rankedNews;
    return rankedNews.filter((entry) => entry.item.topics.includes(topicFilter));
  }, [rankedNews, topicFilter]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Newspaper className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Реальные новости
            </h2>
            <p className="text-xs text-slate-500">
              {newsState.status === "ready"
                ? `Живые RSS-ленты: ${newsState.activeSourcesCount} из ${newsState.totalSourcesCount} • обновлено ${formatDateTimeRu(newsState.fetchedAt)}`
                : newsState.status === "snapshot"
                  ? "Режим сохранённого снимка (кэш)"
                  : newsState.status === "error"
                    ? "Источники временно недоступны"
                    : "Загружаем реальные RSS-ленты..."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenTransparency}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-sky-600" />
            <span>Веса и сброс</span>
            {votesCount > 0 && (
              <span className="rounded-full bg-sky-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                {votesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={newsState.status === "loading"}
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${newsState.status === "loading" ? "animate-spin" : ""}`}
            />
            <span>Обновить</span>
          </button>
        </div>
      </div>

      {/* Snapshot mode explicit banner */}
      {newsState.status === "snapshot" && newsState.snapshotMeta && (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2 text-xs text-amber-950">
            <Archive className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <span className="font-semibold">
                Показан сохранённый снимок реальных новостей (кэш от{" "}
                {formatDateTimeRu(newsState.snapshotMeta.capturedAt)}).
              </span>{" "}
              Это не свежезагруженная лента — ссылки ведут на реальные архивные публикации.
            </div>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
          >
            Повторить загрузку
          </button>
        </div>
      )}

      {/* Partial RSS failures notice */}
      {newsState.status === "ready" && newsState.failedSources.length > 0 && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
          Часть источников временно не ответила (
          {newsState.failedSources.map((s) => s.name).join(", ")}) — показаны новости из
          остальных {newsState.activeSourcesCount} лент.
        </div>
      )}

      {/* Topic filter bar (when items are present) */}
      {(newsState.status === "ready" || newsState.status === "snapshot") &&
        rankedNews.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTopicFilter("all")}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                topicFilter === "all"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Все ({rankedNews.length})
            </button>
            {TOPICS_CATALOG.map((topic) => {
              const count = rankedNews.filter((r) => r.item.topics.includes(topic.id)).length;
              if (count === 0) return null;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setTopicFilter(topic.id)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                    topicFilter === topic.id
                      ? "bg-sky-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {topic.emoji} {topic.label} ({count})
                </button>
              );
            })}
          </div>
        )}

      {/* State: LOADING */}
      {newsState.status === "loading" && (
        <div className="mt-4 space-y-3" aria-busy="true" aria-label="Загрузка новостей">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 animate-pulse space-y-2.5"
            >
              <div className="flex gap-2">
                <div className="h-4 w-16 rounded bg-slate-200" />
                <div className="h-4 w-24 rounded bg-slate-200" />
              </div>
              <div className="h-5 w-11/12 rounded bg-slate-200" />
              <div className="h-4 w-2/3 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      )}

      {/* State: ERROR */}
      {newsState.status === "error" && (
        <div
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50/70 p-5 text-center space-y-3"
          role="alert"
        >
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-rose-950">
              Не удалось загрузить реальные новости
            </h3>
            <p className="text-xs text-rose-800 max-w-md mx-auto">
              {newsState.errorMessage}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Повторить загрузку
            </button>
            <button
              type="button"
              onClick={onShowSnapshot}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-50 cursor-pointer"
            >
              <Archive className="h-3.5 w-3.5" />
              Показать сохранённый снимок (от {formatDateTimeRu(availableSnapshot.capturedAt)})
            </button>
          </div>
        </div>
      )}

      {/* State: EMPTY */}
      {(newsState.status === "ready" || newsState.status === "snapshot") &&
        visibleItems.length === 0 && (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">
              В выбранной рубрике пока нет новостей
            </p>
            <button
              type="button"
              onClick={() => setTopicFilter("all")}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              Показать все рубрики
            </button>
          </div>
        )}

      {/* State: READY / SNAPSHOT FEED */}
      {(newsState.status === "ready" || newsState.status === "snapshot") &&
        visibleItems.length > 0 && (
          <div className="mt-4 space-y-3">
            {visibleItems.map((entry) => {
              const { item, rank, score, reasons, vote } = entry;
              const isExpanded = expandedId === item.id;
              const topReasons = reasons.slice(0, 2);

              return (
                <article
                  key={item.id}
                  className={`rounded-xl border p-3.5 sm:p-4 transition ${
                    vote === "dislike"
                      ? "border-slate-200 bg-slate-50/70 opacity-75"
                      : vote === "like"
                        ? "border-emerald-200 bg-emerald-50/20"
                        : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  {/* Top metadata row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center rounded-md bg-slate-900 px-1.5 py-0.5 text-[11px] font-bold text-white">
                        #{rank}
                      </span>
                      <span className="font-semibold text-sky-700">
                        {item.sourceName}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-500">
                        {formatDateTimeRu(item.publishedAt)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {item.topics.slice(0, 2).map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                        >
                          {TOPIC_LABEL_MAP[t] ?? t}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Title & real external link */}
                  <h3 className="mt-2 text-sm sm:text-[15px] font-semibold text-slate-900 leading-snug">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-start gap-1.5 hover:text-sky-700 transition"
                    >
                      <span>{item.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 mt-1 text-slate-400" />
                    </a>
                  </h3>

                  {/* Compact explanation block */}
                  <div className="mt-2.5 rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-semibold text-slate-500">
                          Почему здесь:
                        </span>
                        {topReasons.map((r, idx) => (
                          <span
                            key={`${r.code}-${idx}`}
                            className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium ${
                              r.delta > 0
                                ? "bg-emerald-50 text-emerald-800 border border-emerald-200/70"
                                : r.delta < 0
                                  ? "bg-rose-50 text-rose-800 border border-rose-200/70"
                                  : "bg-white text-slate-600 border border-slate-200"
                            }`}
                          >
                            <span>{r.label}</span>
                            {r.delta !== 0 && (
                              <span className="font-bold">({formatDelta(r.delta)})</span>
                            )}
                          </span>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        className="inline-flex items-center gap-0.5 text-[11px] font-medium text-sky-700 hover:underline cursor-pointer shrink-0"
                      >
                        <span>Скор {score.toFixed(2)}</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    {isExpanded && (
                      <ul className="mt-2 pt-2 border-t border-slate-200/70 space-y-1 text-[11px] text-slate-600">
                        <li className="flex justify-between gap-2">
                          <span>Базовый скор</span>
                          <span className="font-mono font-semibold">+1.00</span>
                        </li>
                        {reasons.map((r, idx) => (
                          <li
                            key={`detail-${r.code}-${idx}`}
                            className="flex justify-between gap-2"
                          >
                            <span>{r.label}</span>
                            <span
                              className={`font-mono font-semibold ${
                                r.delta > 0
                                  ? "text-emerald-700"
                                  : r.delta < 0
                                    ? "text-rose-700"
                                    : "text-slate-500"
                              }`}
                            >
                              {formatDelta(r.delta)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Feedback buttons */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onVote(item, "like")}
                        aria-pressed={vote === "like"}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                          vote === "like"
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        <span>Интересно</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onVote(item, "dislike")}
                        aria-pressed={vote === "dislike"}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                          vote === "dislike"
                            ? "bg-rose-600 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-800"
                        }`}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                        <span>Не интересно</span>
                      </button>
                    </div>

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-sky-700 hover:underline"
                    >
                      Открыть оригинал →
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
    </section>
  );
}
