import { type TopicId, TOPIC_LABEL_MAP } from "./profile";

export interface NewsItem {
  id: string;
  title: string;
  sourceId: string;
  sourceName: string;
  url: string;
  publishedAt: string | null;
  summary?: string;
  topics: TopicId[];
  keywords: string[];
}

export type FeedbackVote = "like" | "dislike";

export interface FeedbackEntry {
  newsId: string;
  vote: FeedbackVote;
  topics: TopicId[];
  sourceId: string;
  sourceName: string;
  keywords: string[];
  updatedAt: string;
}

export interface AdaptationWeights {
  topicWeights: Record<string, number>;
  sourceWeights: Record<string, number>;
  keywordWeights: Record<string, number>;
}

export interface AdaptationState {
  feedbackById: Record<string, FeedbackEntry>;
  weights: AdaptationWeights;
  updatedAt: string | null;
}

export type ScoreReasonCode =
  | "interest"
  | "topic_adapt"
  | "source_adapt"
  | "keyword_adapt"
  | "freshness"
  | "self_vote"
  | "cold_start";

export interface ScoreReason {
  code: ScoreReasonCode;
  label: string;
  delta: number;
}

export interface RankedNewsItem {
  item: NewsItem;
  score: number;
  rank: number;
  reasons: ScoreReason[];
  vote: FeedbackVote | null;
}

// Exact scoring & adaptation constants
export const SCORING_CONFIG = {
  baseScore: 1.0,
  interestFirstBonus: 3.0,
  interestExtraBonus: 1.0,
  interestMaxBonus: 5.0,
  topicStep: 0.35,
  topicWeightMin: -1.5,
  topicWeightMax: 1.5,
  topicSumMin: -2.5,
  topicSumMax: 2.5,
  sourceStep: 0.25,
  sourceWeightMin: -1.0,
  sourceWeightMax: 1.0,
  keywordStep: 0.15,
  keywordWeightMin: -0.8,
  keywordWeightMax: 0.8,
  keywordSumMin: -1.5,
  keywordSumMax: 1.5,
  freshnessMax: 1.5,
  freshnessDecayHours: 24,
  selfLikeBonus: 1.5,
  selfDislikePenalty: -4.0,
  maxKeywordsPerItem: 5,
} as const;

const STOP_WORDS = new Set([
  // Russian stop words
  "и", "в", "во", "не", "что", "он", "на", "я", "с", "со", "как", "а", "то", "все", "она",
  "так", "его", "но", "да", "ты", "к", "у", "же", "вы", "за", "бы", "по", "только", "ее",
  "мне", "было", "вот", "от", "меня", "еще", "нет", "о", "из", "ему", "теперь", "когда",
  "даже", "ну", "вдруг", "ли", "если", "уже", "или", "ни", "быть", "был", "него", "до",
  "вас", "нибудь", "опять", "уж", "вам", "ведь", "там", "потом", "себя", "ничего", "ей",
  "может", "они", "тут", "где", "есть", "надо", "ней", "для", "мы", "тебя", "их", "чем",
  "была", "сам", "чтоб", "без", "будто", "чего", "раз", "тоже", "себе", "под", "будет",
  "ж", "тогда", "кто", "этот", "того", "потому", "этого", "какой", "совсем", "ним", "здесь",
  "этом", "один", "почти", "мой", "тем", "чтобы", "нее", "сейчас", "были", "куда", "зачем",
  "всех", "никогда", "можно", "при", "наконец", "два", "об", "другой", "хоть", "после",
  "над", "больше", "тот", "через", "эти", "нас", "про", "всего", "них", "какая", "много",
  "разве", "три", "эту", "моя", "впрочем", "хорошо", "свою", "этой", "перед", "иногда",
  "лучше", "чуть", "том", "нельзя", "такой", "им", "более", "всегда", "конечно", "всю",
  "между", "стало", "стали", "также", "будут", "новых", "новый", "новая", "новые", "года",
  "году", "лет", "после", "из-за", "около", "среди",
  // English stop words
  "the", "and", "for", "with", "that", "this", "from", "are", "was", "were", "have", "has",
  "had", "not", "but", "you", "your", "about", "into", "over", "after", "before", "will",
  "can", "how", "why", "what", "when", "where", "who", "new", "more", "than", "its", "out",
  "all", "one", "two", "show", "ask", "hn",
]);

interface TopicMatcher {
  exact: readonly string[];
  prefixes: readonly string[];
  phrases?: readonly string[];
}

const MAX_TOPICS_PER_ITEM = 2;

const TOPIC_MATCHERS: Record<TopicId, TopicMatcher> = {
  tech: {
    exact: [
      "ии", "ai", "llm", "gpt", "it", "cpu", "gpu", "api", "sql", "linux",
      "python", "javascript", "typescript", "rust", "react", "apple", "google",
      "microsoft", "github", "docker", "код", "кода", "софт",
    ],
    prefixes: [
      "нейросет", "программ", "разработ", "алгоритм", "сервер", "облачн",
      "смартфон", "гаджет", "процессор", "кибербез", "приложен", "браузер",
      "интернет", "стартап", "робот", "технолог", "software", "hardware",
      "cyber", "compiler", "developer", "инфраструктур",
    ],
    phrases: ["open source", "искусственный интеллект", "искусственного интеллекта"],
  },
  science: {
    exact: [
      "днк", "рнк", "ген", "гены", "генов", "nasa", "spacex", "starship",
      "марс", "марса", "луна", "луны", "луне", "наука", "науки", "науке",
      "космос", "космоса", "химия", "химии",
    ],
    prefixes: [
      "учен", "учён", "космич", "планет", "телескоп", "физик", "биолог",
      "химич", "исследован", "эксперимент", "квантов", "генетич", "археолог",
      "астроном", "science", "scientific", "space", "research", "quantum",
      "discovery", "спутник",
    ],
  },
  finance: {
    exact: [
      "цб", "ввп", "фнс", "мвф", "банк", "банка", "банки", "банков",
      "рубль", "рубля", "рублей", "доллар", "доллара", "евро", "нефть",
      "нефти", "газ", "газа", "рынок", "рынка", "биржа", "биржи", "налог",
      "stock", "trade", "bank", "market", "finance",
    ],
    prefixes: [
      "экономик", "экономич", "финанс", "инфляц", "биржев", "акци",
      "инвестиц", "бизнес", "налогов", "бюджет", "крипт", "биткоин",
      "ставк", "застройщ", "ипотек", "кредит", "economy", "inflation",
      "business",
    ],
  },
  world: {
    exact: [
      "оон", "нато", "ес", "сша", "мир", "мира", "мире", "миру",
      "саммит", "саммита", "закон", "закона", "un", "nato", "war", "peace",
    ],
    prefixes: [
      "политик", "политич", "переговор", "правительств", "международ",
      "дипломат", "выбор", "парламент", "санкц", "разведк", "global",
      "government", "election", "policy", "security",
    ],
  },
  sports: {
    exact: [
      "нхл", "кхл", "рпл", "уефа", "фифа", "nba", "nhl", "ufc",
      "спорт", "спорта", "матч", "матча", "матче", "клуб", "клуба",
      "лига", "лиги", "гол", "гола", "теннис", "бокс", "футбол", "хоккей",
      "sport", "sports", "football", "soccer", "tennis",
    ],
    prefixes: [
      "спортивн", "спортсмен", "футбольн", "хоккейн", "баскетбол",
      "чемпионат", "турнир", "олимпи", "тренер", "горнолыж", "биатлон",
      "championship", "olympic",
    ],
  },
  culture: {
    exact: [
      "кино", "фильм", "фильма", "фильмы", "оскар", "театр", "театра",
      "книга", "книги", "музей", "музея", "арт", "film", "movie", "music",
      "book", "cinema", "culture",
    ],
    prefixes: [
      "сериал", "музык", "театральн", "выставк", "музейн", "искусств",
      "режиссер", "режиссёр", "актер", "актёр", "актрис", "концерт",
      "литератур", "голливуд", "кинематограф", "фестивал", "культур",
      "цивилизац",
    ],
  },
  health: {
    exact: [
      "сон", "сна", "сне", "врач", "врачи", "врача", "мозг", "мозга",
      "вирус", "вируса", "грипп", "диабет", "diet", "sleep", "health",
      "doctor", "vaccine", "skin",
    ],
    prefixes: [
      "здоров", "медиц", "болезн", "лечен", "вакцин", "питани", "психолог",
      "терапи", "клиник", "сердечн", "иммунит", "дерматолог", "онколог",
      "medical", "disease", "mental", "dermatolog", "hospital",
    ],
  },
  gaming: {
    exact: [
      "steam", "playstation", "xbox", "nintendo", "ps5", "ps4", "rpg", "dlc",
      "игра", "игры", "игру", "игре", "играм", "играх", "игр", "патч",
      "game", "games", "gaming", "gamer", "esports",
    ],
    prefixes: [
      "видеоигр", "гейм", "киберспорт", "шутер", "консол", "инди-игр",
      "предзаказ", "мультиплеер",
    ],
  },
};

function tokenizeWords(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

function countMatcherHits(text: string, tokens: readonly string[], matcher: TopicMatcher): number {
  let hits = 0;
  const exactSet = new Set(matcher.exact);

  for (const token of tokens) {
    if (exactSet.has(token)) {
      hits += 1;
      continue;
    }
    if (matcher.prefixes.some((prefix) => token.startsWith(prefix))) {
      hits += 1;
    }
  }

  if (matcher.phrases && matcher.phrases.length > 0) {
    const normalizedText = ` ${tokens.join(" ")} `;
    for (const phrase of matcher.phrases) {
      if (normalizedText.includes(` ${phrase.toLowerCase()} `)) {
        hits += 1;
      }
    }
  }

  return hits;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function extractKeywords(text: string): string[] {
  const tokens = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}-]+/gu, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ""))
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));

  const unique: string[] = [];
  for (const token of tokens) {
    if (!unique.includes(token)) {
      unique.push(token);
      if (unique.length >= SCORING_CONFIG.maxKeywordsPerItem) break;
    }
  }
  return unique;
}

export function classifyTopics(
  title: string,
  summary = "",
  defaultTopics: TopicId[] = [],
): TopicId[] {
  const titleScores = new Map<TopicId, number>();
  const titleTokens = tokenizeWords(title);

  for (const [topicId, matcher] of Object.entries(TOPIC_MATCHERS) as [TopicId, TopicMatcher][]) {
    const hits = countMatcherHits(title, titleTokens, matcher);
    if (hits > 0) {
      titleScores.set(topicId, hits);
    }
  }

  // Primary signal: explicit matches in the title (do not blindly override with source default)
  if (titleScores.size > 0) {
    return Array.from(titleScores.entries())
      .sort((a, b) => {
        if (b[1] !== a[1]) return b[1] - a[1];
        const aDefault = defaultTopics.includes(a[0]) ? 1 : 0;
        const bDefault = defaultTopics.includes(b[0]) ? 1 : 0;
        return bDefault - aDefault;
      })
      .slice(0, MAX_TOPICS_PER_ITEM)
      .map(([topicId]) => topicId);
  }

  // Fallback 1: source rubric defaultTopics when title has no explicit topic markers
  if (defaultTopics.length > 0) {
    return Array.from(new Set(defaultTopics)).slice(0, MAX_TOPICS_PER_ITEM);
  }

  // Fallback 2: summary only when both title and defaultTopics are empty
  if (summary.trim().length > 0) {
    const summaryScores = new Map<TopicId, number>();
    const summaryTokens = tokenizeWords(summary);
    for (const [topicId, matcher] of Object.entries(TOPIC_MATCHERS) as [TopicId, TopicMatcher][]) {
      const hits = countMatcherHits(summary, summaryTokens, matcher);
      if (hits > 0) {
        summaryScores.set(topicId, hits);
      }
    }
    if (summaryScores.size > 0) {
      return Array.from(summaryScores.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, MAX_TOPICS_PER_ITEM)
        .map(([topicId]) => topicId);
    }
  }

  return ["world"];
}

export function createInitialAdaptationState(): AdaptationState {
  return {
    feedbackById: {},
    weights: {
      topicWeights: {},
      sourceWeights: {},
      keywordWeights: {},
    },
    updatedAt: null,
  };
}

export function recomputeWeights(
  feedbackById: Record<string, FeedbackEntry>,
): AdaptationWeights {
  const topicWeights: Record<string, number> = {};
  const sourceWeights: Record<string, number> = {};
  const keywordWeights: Record<string, number> = {};

  for (const entry of Object.values(feedbackById)) {
    const sign = entry.vote === "like" ? 1 : -1;

    for (const topic of entry.topics) {
      const next = (topicWeights[topic] ?? 0) + SCORING_CONFIG.topicStep * sign;
      topicWeights[topic] = round2(
        clamp(next, SCORING_CONFIG.topicWeightMin, SCORING_CONFIG.topicWeightMax),
      );
    }

    const nextSource = (sourceWeights[entry.sourceId] ?? 0) + SCORING_CONFIG.sourceStep * sign;
    sourceWeights[entry.sourceId] = round2(
      clamp(nextSource, SCORING_CONFIG.sourceWeightMin, SCORING_CONFIG.sourceWeightMax),
    );

    for (const kw of entry.keywords.slice(0, SCORING_CONFIG.maxKeywordsPerItem)) {
      const nextKw = (keywordWeights[kw] ?? 0) + SCORING_CONFIG.keywordStep * sign;
      keywordWeights[kw] = round2(
        clamp(nextKw, SCORING_CONFIG.keywordWeightMin, SCORING_CONFIG.keywordWeightMax),
      );
    }
  }

  // Clean out exact zeros for tidy UI inspection
  for (const dict of [topicWeights, sourceWeights, keywordWeights]) {
    for (const key of Object.keys(dict)) {
      if (Math.abs(dict[key]) < 0.001) {
        delete dict[key];
      }
    }
  }

  return { topicWeights, sourceWeights, keywordWeights };
}

/**
 * Applies user feedback ("like" / "dislike") for a news item.
 * Clicking the same vote again toggles it off.
 * Weights are recomputed deterministically from feedbackById to prevent drift.
 */
export function applyNewsFeedback(
  state: AdaptationState,
  item: NewsItem,
  vote: FeedbackVote,
  nowIso: string = new Date().toISOString(),
): AdaptationState {
  const nextFeedback = { ...state.feedbackById };
  const existing = nextFeedback[item.id];

  if (existing && existing.vote === vote) {
    delete nextFeedback[item.id];
  } else {
    nextFeedback[item.id] = {
      newsId: item.id,
      vote,
      topics: item.topics,
      sourceId: item.sourceId,
      sourceName: item.sourceName,
      keywords: item.keywords,
      updatedAt: nowIso,
    };
  }

  return {
    feedbackById: nextFeedback,
    weights: recomputeWeights(nextFeedback),
    updatedAt: Object.keys(nextFeedback).length > 0 ? nowIso : null,
  };
}

export function resetAdaptation(): AdaptationState {
  return createInitialAdaptationState();
}

export function computeFreshnessBonus(
  publishedAt: string | null,
  nowMs: number,
): { bonus: number; ageHours: number | null } {
  if (!publishedAt) return { bonus: 0, ageHours: null };
  const parsedMs = Date.parse(publishedAt);
  if (Number.isNaN(parsedMs)) return { bonus: 0, ageHours: null };

  const ageHours = Math.max(0, (nowMs - parsedMs) / (1000 * 60 * 60));
  const bonus = round2(
    SCORING_CONFIG.freshnessMax * Math.exp(-ageHours / SCORING_CONFIG.freshnessDecayHours),
  );
  return { bonus, ageHours };
}

function formatAgeLabel(ageHours: number): string {
  if (ageHours < 1) return "меньше часа назад";
  if (ageHours < 24) return `${Math.round(ageHours)} ч назад`;
  const days = Math.round(ageHours / 24);
  return `${days} дн назад`;
}

export function scoreNewsItem(
  item: NewsItem,
  interests: readonly TopicId[],
  adaptation: AdaptationState,
  nowMs: number = Date.now(),
): Omit<RankedNewsItem, "rank"> {
  const reasons: ScoreReason[] = [];
  let score = SCORING_CONFIG.baseScore;

  // 1. Profile interests match
  const matchedInterests = item.topics.filter((t) => interests.includes(t));
  if (matchedInterests.length > 0) {
    const rawBonus =
      SCORING_CONFIG.interestFirstBonus +
      (matchedInterests.length - 1) * SCORING_CONFIG.interestExtraBonus;
    const bonus = round2(Math.min(SCORING_CONFIG.interestMaxBonus, rawBonus));
    score += bonus;
    const labels = matchedInterests.map((t) => TOPIC_LABEL_MAP[t] ?? t).join(", ");
    reasons.push({
      code: "interest",
      label: `Совпадение с интересами: ${labels}`,
      delta: bonus,
    });
  }

  // 2. Adaptive topic weights
  const contributingTopics = item.topics
    .map((t) => ({ id: t, weight: adaptation.weights.topicWeights[t] ?? 0 }))
    .filter((entry) => Math.abs(entry.weight) >= 0.01);

  const rawTopicSum = contributingTopics.reduce((sum, entry) => sum + entry.weight, 0);
  const topicDelta = round2(
    clamp(rawTopicSum, SCORING_CONFIG.topicSumMin, SCORING_CONFIG.topicSumMax),
  );
  if (Math.abs(topicDelta) >= 0.01 && contributingTopics.length > 0) {
    score += topicDelta;
    const topicNames = contributingTopics
      .map((entry) => TOPIC_LABEL_MAP[entry.id] ?? entry.id)
      .join(", ");
    const plural = contributingTopics.length > 1;
    reasons.push({
      code: "topic_adapt",
      label:
        topicDelta > 0
          ? `${plural ? "Ранее нравились темы" : "Ранее нравилась тема"}: ${topicNames}`
          : `${plural ? "Ранее не интересовали темы" : "Ранее не интересовала тема"}: ${topicNames}`,
      delta: topicDelta,
    });
  }

  // 3. Adaptive source weight
  const sourceDelta = round2(adaptation.weights.sourceWeights[item.sourceId] ?? 0);
  if (Math.abs(sourceDelta) >= 0.01) {
    score += sourceDelta;
    reasons.push({
      code: "source_adapt",
      label:
        sourceDelta > 0
          ? `Источник «${item.sourceName}» часто нравится вам`
          : `Источник «${item.sourceName}» реже интересен вам`,
      delta: sourceDelta,
    });
  }

  // 4. Adaptive keyword weights
  const matchedKeywords = item.keywords.filter(
    (kw) => adaptation.weights.keywordWeights[kw] !== undefined,
  );
  if (matchedKeywords.length > 0) {
    const rawKwSum = matchedKeywords.reduce(
      (sum, kw) => sum + (adaptation.weights.keywordWeights[kw] ?? 0),
      0,
    );
    const kwDelta = round2(
      clamp(rawKwSum, SCORING_CONFIG.keywordSumMin, SCORING_CONFIG.keywordSumMax),
    );
    if (Math.abs(kwDelta) >= 0.01) {
      score += kwDelta;
      const preview = matchedKeywords.slice(0, 3).join(", ");
      reasons.push({
        code: "keyword_adapt",
        label:
          kwDelta > 0
            ? `Интересные ключевые слова (${preview})`
            : `Снижен приоритет по словам (${preview})`,
        delta: kwDelta,
      });
    }
  }

  // 5. Freshness
  const { bonus: freshDelta, ageHours } = computeFreshnessBonus(item.publishedAt, nowMs);
  if (freshDelta >= 0.05 && ageHours !== null) {
    score += freshDelta;
    reasons.push({
      code: "freshness",
      label: `Свежая публикация (${formatAgeLabel(ageHours)})`,
      delta: freshDelta,
    });
  }

  // 6. Direct vote on this item
  const vote = adaptation.feedbackById[item.id]?.vote ?? null;
  if (vote === "like") {
    score += SCORING_CONFIG.selfLikeBonus;
    reasons.push({
      code: "self_vote",
      label: "Вы отметили эту новость как «Интересно»",
      delta: SCORING_CONFIG.selfLikeBonus,
    });
  } else if (vote === "dislike") {
    score += SCORING_CONFIG.selfDislikePenalty;
    reasons.push({
      code: "self_vote",
      label: "Вы отметили эту новость как «Не интересно»",
      delta: SCORING_CONFIG.selfDislikePenalty,
    });
  }

  // Cold-start fallback explanation when no personalization factors triggered
  if (reasons.length === 0) {
    reasons.push({
      code: "cold_start",
      label:
        interests.length === 0
          ? "Базовый порядок (выберите интересы в профиле для персонализации)"
          : "Базовый приоритет ленты",
      delta: 0,
    });
  }

  // Sort reasons by absolute impact descending
  reasons.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  return {
    item,
    score: round2(score),
    reasons,
    vote,
  };
}

export function rankNewsFeed(
  items: readonly NewsItem[],
  interests: readonly TopicId[],
  adaptation: AdaptationState,
  nowMs: number = Date.now(),
): RankedNewsItem[] {
  const scored = items.map((item) => scoreNewsItem(item, interests, adaptation, nowMs));

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const timeA = a.item.publishedAt ? Date.parse(a.item.publishedAt) : 0;
    const timeB = b.item.publishedAt ? Date.parse(b.item.publishedAt) : 0;
    const safeA = Number.isNaN(timeA) ? 0 : timeA;
    const safeB = Number.isNaN(timeB) ? 0 : timeB;
    if (safeB !== safeA) return safeB - safeA;
    return a.item.id.localeCompare(b.item.id);
  });

  return scored.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}
