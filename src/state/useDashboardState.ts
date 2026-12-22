"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { type DateKey, getTodayDateKey } from "@/domain/date";
import {
  drawTarotCard,
  revealForecastForDate,
  rollVirtualDie,
} from "@/domain/entertainment";
import {
  archiveHabit,
  createHabit,
  toggleHabitCompletion,
} from "@/domain/habits";
import {
  type FeedbackVote,
  type NewsItem,
  applyNewsFeedback,
  rankNewsFeed,
  resetAdaptation,
} from "@/domain/news";
import {
  type TopicId,
  calculateAge,
  getZodiacSign,
  validateBirthDate,
} from "@/domain/profile";
import { BUNDLED_NEWS_SNAPSHOT, type NewsSnapshot } from "@/infrastructure/newsSnapshot";
import { type FailedSourceInfo, type LiveNewsPayload } from "@/infrastructure/rssFetcher";
import {
  type PersistedAppData,
  createInitialPersistedData,
  loadNewsSnapshot,
  loadPersistedData,
  saveNewsSnapshot,
  savePersistedData,
} from "@/infrastructure/storage";

export type NewsFeedStatus = "loading" | "ready" | "error" | "snapshot";

export interface NewsFeedViewState {
  status: NewsFeedStatus;
  items: NewsItem[];
  fetchedAt: string | null;
  failedSources: FailedSourceInfo[];
  activeSourcesCount: number;
  totalSourcesCount: number;
  errorMessage: string | null;
  snapshotMeta: {
    capturedAt: string;
    origin: NewsSnapshot["origin"];
  } | null;
}

export function useDashboardState() {
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [data, setData] = useState<PersistedAppData>(() => createInitialPersistedData());
  const [todayKey, setTodayKey] = useState<DateKey>("2026-01-01");
  const [selectedDate, setSelectedDate] = useState<DateKey>("2026-01-01");
  const [availableSnapshot, setAvailableSnapshot] = useState<NewsSnapshot>(BUNDLED_NEWS_SNAPSHOT);
  const [nowMs, setNowMs] = useState<number>(0);

  const [newsState, setNewsState] = useState<NewsFeedViewState>({
    status: "loading",
    items: [],
    fetchedAt: null,
    failedSources: [],
    activeSourcesCount: 0,
    totalSourcesCount: 0,
    errorMessage: null,
    snapshotMeta: null,
  });

  const loadLiveNews = useCallback(
    async (options?: { forceRefresh?: boolean; simulateError?: boolean }) => {
      setNewsState((prev) => ({
        ...prev,
        status: "loading",
        errorMessage: null,
      }));

      const params = new URLSearchParams();
      if (options?.forceRefresh) params.set("refresh", "1");
      if (options?.simulateError) params.set("simulateError", "1");
      const query = params.toString() ? `?${params.toString()}` : "";

      try {
        const res = await fetch(`/api/news${query}`, { cache: "no-store" });
        const json = await res.json();

        if (!res.ok) {
          setNewsState({
            status: "error",
            items: [],
            fetchedAt: null,
            failedSources: Array.isArray(json.failedSources) ? json.failedSources : [],
            activeSourcesCount: 0,
            totalSourcesCount: 0,
            errorMessage:
              typeof json.error === "string"
                ? json.error
                : "Не удалось загрузить новости из RSS-источников.",
            snapshotMeta: null,
          });
          return;
        }

        const payload = json as LiveNewsPayload;
        const freshSnapshot: NewsSnapshot = {
          capturedAt: payload.fetchedAt,
          items: payload.items,
          origin: "local_cache",
        };
        saveNewsSnapshot(freshSnapshot);
        setAvailableSnapshot(freshSnapshot);
        setNowMs(Date.now());

        setNewsState({
          status: "ready",
          items: payload.items,
          fetchedAt: payload.fetchedAt,
          failedSources: payload.failedSources,
          activeSourcesCount: payload.activeSourcesCount,
          totalSourcesCount: payload.totalSourcesCount,
          errorMessage: null,
          snapshotMeta: null,
        });
      } catch {
        setNewsState({
          status: "error",
          items: [],
          fetchedAt: null,
          failedSources: [],
          activeSourcesCount: 0,
          totalSourcesCount: 0,
          errorMessage:
            "Сетевая ошибка при обращении к серверу новостей. Проверьте подключение и повторите попытку.",
          snapshotMeta: null,
        });
      }
    },
    [],
  );

  // Client-only hydration to avoid SSR/client localStorage mismatch
  useEffect(() => {
    const loaded = loadPersistedData();
    const today = getTodayDateKey();
    const snap = loadNewsSnapshot();

    setData(loaded.data);
    setTodayKey(today);
    setSelectedDate(today);
    setAvailableSnapshot(snap);
    setNowMs(Date.now());

    if (!loaded.storageAvailable) {
      setStorageWarning(
        "Локальное хранилище недоступно — изменения сохраняются только в текущей вкладке.",
      );
    } else if (loaded.recoveredFromError) {
      setStorageWarning(
        "Сохранённые ранее данные оказались повреждены и были безопасно сброшены.",
      );
    }

    setIsHydrated(true);
    void loadLiveNews();
  }, [loadLiveNews]);

  // Persist changes after hydration
  useEffect(() => {
    if (!isHydrated) return;
    savePersistedData(data);
  }, [data, isHydrated]);

  // Keep todayKey fresh if tab stays open past midnight
  useEffect(() => {
    if (!isHydrated) return;
    const onFocus = () => {
      const current = getTodayDateKey();
      setTodayKey((prev) => (prev === current ? prev : current));
      setNowMs(Date.now());
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [isHydrated]);

  // Profile actions
  const updateBirthDate = useCallback((rawInput: string) => {
    if (!rawInput.trim()) {
      setData((prev) => ({
        ...prev,
        profile: { ...prev.profile, birthDate: null },
      }));
      return { ok: true as const };
    }

    const validation = validateBirthDate(rawInput);
    if (!validation.ok) {
      return { ok: false as const, error: validation.error };
    }

    setData((prev) => ({
      ...prev,
      profile: { ...prev.profile, birthDate: validation.value },
    }));
    return { ok: true as const };
  }, []);

  const toggleInterest = useCallback((topicId: TopicId) => {
    setData((prev) => {
      const exists = prev.profile.interests.includes(topicId);
      const nextInterests = exists
        ? prev.profile.interests.filter((id) => id !== topicId)
        : [...prev.profile.interests, topicId];
      return {
        ...prev,
        profile: { ...prev.profile, interests: nextInterests },
      };
    });
  }, []);

  // Habits actions
  const addHabit = useCallback(
    (title: string) => {
      let result: { ok: true } | { ok: false; error: string } = { ok: true };
      setData((prev) => {
        const created = createHabit(prev.habits, title, todayKey);
        if (!created.ok) {
          result = { ok: false, error: created.error };
          return prev;
        }
        return { ...prev, habits: created.state };
      });
      return result;
    },
    [todayKey],
  );

  const toggleHabit = useCallback(
    (habitId: string, dateKey: DateKey) => {
      let result: { ok: true } | { ok: false; error: string } = { ok: true };
      setData((prev) => {
        const toggled = toggleHabitCompletion(prev.habits, habitId, dateKey, todayKey);
        if (!toggled.ok) {
          result = { ok: false, error: toggled.error };
          return prev;
        }
        return { ...prev, habits: toggled.state };
      });
      return result;
    },
    [todayKey],
  );

  const archiveHabitById = useCallback((habitId: string) => {
    setData((prev) => ({
      ...prev,
      habits: archiveHabit(prev.habits, habitId),
    }));
  }, []);

  // Entertainment actions
  const revealForecast = useCallback((dateKey: DateKey) => {
    setData((prev) => ({
      ...prev,
      entertainment: revealForecastForDate(prev.entertainment, dateKey),
    }));
  }, []);

  const drawTarot = useCallback((dateKey: DateKey) => {
    setData((prev) => {
      const { state } = drawTarotCard(prev.entertainment, dateKey);
      return { ...prev, entertainment: state };
    });
  }, []);

  const rollDice = useCallback(() => {
    setData((prev) => {
      const { state } = rollVirtualDie(prev.entertainment);
      return { ...prev, entertainment: state };
    });
  }, []);

  // News adaptation actions
  const voteNews = useCallback((item: NewsItem, vote: FeedbackVote) => {
    setData((prev) => ({
      ...prev,
      adaptation: applyNewsFeedback(prev.adaptation, item, vote),
    }));
  }, []);

  const resetNewsAdaptation = useCallback(() => {
    setData((prev) => ({
      ...prev,
      adaptation: resetAdaptation(),
    }));
  }, []);

  const activateSnapshotFallback = useCallback(() => {
    setNowMs(Date.now());
    setNewsState({
      status: "snapshot",
      items: availableSnapshot.items,
      fetchedAt: availableSnapshot.capturedAt,
      failedSources: [],
      activeSourcesCount: 0,
      totalSourcesCount: 0,
      errorMessage: null,
      snapshotMeta: {
        capturedAt: availableSnapshot.capturedAt,
        origin: availableSnapshot.origin,
      },
    });
  }, [availableSnapshot]);

  // Derived profile info
  const age = useMemo(() => {
    if (!isHydrated || !data.profile.birthDate) return null;
    return calculateAge(data.profile.birthDate);
  }, [data.profile.birthDate, isHydrated]);

  const zodiac = useMemo(() => {
    if (!isHydrated || !data.profile.birthDate) return null;
    return getZodiacSign(data.profile.birthDate);
  }, [data.profile.birthDate, isHydrated]);

  // Immediately re-ranked news feed on any interest or adaptation change
  const rankedNews = useMemo(() => {
    if (newsState.items.length === 0) return [];
    const referenceMs =
      newsState.status === "snapshot" && newsState.snapshotMeta
        ? Date.parse(newsState.snapshotMeta.capturedAt) || nowMs
        : nowMs || Date.now();
    return rankNewsFeed(newsState.items, data.profile.interests, data.adaptation, referenceMs);
  }, [newsState.items, newsState.status, newsState.snapshotMeta, data.profile.interests, data.adaptation, nowMs]);

  return {
    isHydrated,
    storageWarning,
    todayKey,
    selectedDate,
    setSelectedDate,
    profile: data.profile,
    age,
    zodiac,
    habits: data.habits,
    entertainment: data.entertainment,
    adaptation: data.adaptation,
    newsState,
    rankedNews,
    availableSnapshot,
    updateBirthDate,
    toggleInterest,
    addHabit,
    toggleHabit,
    archiveHabitById,
    revealForecast,
    drawTarot,
    rollDice,
    voteNews,
    resetNewsAdaptation,
    loadLiveNews,
    activateSnapshotFallback,
  };
}
