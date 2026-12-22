import {
  type EntertainmentState,
  createInitialEntertainmentState,
} from "@/domain/entertainment";
import { type HabitsState, createInitialHabitsState } from "@/domain/habits";
import {
  type AdaptationState,
  createInitialAdaptationState,
  recomputeWeights,
} from "@/domain/news";
import {
  TOPICS_CATALOG,
  type TopicId,
  type UserProfile,
  createDefaultProfile,
} from "@/domain/profile";
import { BUNDLED_NEWS_SNAPSHOT, type NewsSnapshot } from "./newsSnapshot";

export const SCHEMA_VERSION = 1;
const APP_STORAGE_KEY = "personal_calendar_news_state_v1";
const SNAPSHOT_STORAGE_KEY = "personal_calendar_news_snapshot_v1";

const VALID_TOPIC_IDS = new Set<string>(TOPICS_CATALOG.map((t) => t.id));

export interface PersistedAppData {
  schemaVersion: number;
  profile: UserProfile;
  habits: HabitsState;
  entertainment: EntertainmentState;
  adaptation: AdaptationState;
}

export interface StorageLoadResult {
  data: PersistedAppData;
  storageAvailable: boolean;
  recoveredFromError: boolean;
}

export function createInitialPersistedData(): PersistedAppData {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: createDefaultProfile(),
    habits: createInitialHabitsState(),
    entertainment: createInitialEntertainmentState(),
    adaptation: createInitialAdaptationState(),
  };
}

function sanitizeLoadedData(raw: unknown): PersistedAppData | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (obj.schemaVersion !== SCHEMA_VERSION) return null;

  const fallback = createInitialPersistedData();

  // Profile
  const rawProfile = (obj.profile ?? {}) as Record<string, unknown>;
  const birthDate =
    typeof rawProfile.birthDate === "string" ? rawProfile.birthDate : null;
  const interests = Array.isArray(rawProfile.interests)
    ? (rawProfile.interests.filter(
        (id): id is TopicId => typeof id === "string" && VALID_TOPIC_IDS.has(id),
      ))
    : [];

  // Habits
  const rawHabits = (obj.habits ?? {}) as Record<string, unknown>;
  const habits: HabitsState = {
    habits: Array.isArray(rawHabits.habits) ? rawHabits.habits : fallback.habits.habits,
    logs:
      rawHabits.logs && typeof rawHabits.logs === "object"
        ? (rawHabits.logs as Record<string, string[]>)
        : {},
  };

  // Entertainment
  const rawEnt = (obj.entertainment ?? {}) as Record<string, unknown>;
  const entertainment: EntertainmentState = {
    revealedForecastDates:
      rawEnt.revealedForecastDates && typeof rawEnt.revealedForecastDates === "object"
        ? (rawEnt.revealedForecastDates as Record<string, boolean>)
        : {},
    tarotByDate:
      rawEnt.tarotByDate && typeof rawEnt.tarotByDate === "object"
        ? (rawEnt.tarotByDate as EntertainmentState["tarotByDate"])
        : {},
    diceHistory: Array.isArray(rawEnt.diceHistory) ? rawEnt.diceHistory : [],
  };

  // Adaptation — always recompute weights deterministically from feedbackById
  const rawAdapt = (obj.adaptation ?? {}) as Record<string, unknown>;
  const feedbackById =
    rawAdapt.feedbackById && typeof rawAdapt.feedbackById === "object"
      ? (rawAdapt.feedbackById as AdaptationState["feedbackById"])
      : {};
  const adaptation: AdaptationState = {
    feedbackById,
    weights: recomputeWeights(feedbackById),
    updatedAt: typeof rawAdapt.updatedAt === "string" ? rawAdapt.updatedAt : null,
  };

  return {
    schemaVersion: SCHEMA_VERSION,
    profile: { birthDate, interests },
    habits,
    entertainment,
    adaptation,
  };
}

export function loadPersistedData(): StorageLoadResult {
  if (typeof window === "undefined") {
    return {
      data: createInitialPersistedData(),
      storageAvailable: false,
      recoveredFromError: false,
    };
  }

  try {
    const rawText = window.localStorage.getItem(APP_STORAGE_KEY);
    if (!rawText) {
      return {
        data: createInitialPersistedData(),
        storageAvailable: true,
        recoveredFromError: false,
      };
    }

    const parsed: unknown = JSON.parse(rawText);
    const sanitized = sanitizeLoadedData(parsed);
    if (!sanitized) {
      return {
        data: createInitialPersistedData(),
        storageAvailable: true,
        recoveredFromError: true,
      };
    }

    return {
      data: sanitized,
      storageAvailable: true,
      recoveredFromError: false,
    };
  } catch {
    return {
      data: createInitialPersistedData(),
      storageAvailable: false,
      recoveredFromError: true,
    };
  }
}

export function savePersistedData(data: PersistedAppData): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function loadNewsSnapshot(): NewsSnapshot {
  if (typeof window === "undefined") return BUNDLED_NEWS_SNAPSHOT;
  try {
    const rawText = window.localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    if (!rawText) return BUNDLED_NEWS_SNAPSHOT;
    const parsed = JSON.parse(rawText) as Partial<NewsSnapshot>;
    if (
      typeof parsed.capturedAt === "string" &&
      Array.isArray(parsed.items) &&
      parsed.items.length > 0
    ) {
      return {
        capturedAt: parsed.capturedAt,
        items: parsed.items,
        origin: "local_cache",
      };
    }
    return BUNDLED_NEWS_SNAPSHOT;
  } catch {
    return BUNDLED_NEWS_SNAPSHOT;
  }
}

export function saveNewsSnapshot(snapshot: NewsSnapshot): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors for optional snapshot cache
  }
}
