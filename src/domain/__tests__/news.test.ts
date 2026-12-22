import { describe, expect, it } from "vitest";
import {
  type NewsItem,
  SCORING_CONFIG,
  applyNewsFeedback,
  classifyTopics,
  createInitialAdaptationState,
  extractKeywords,
  rankNewsFeed,
  resetAdaptation,
} from "../news";

describe("news scoring & adaptation domain", () => {
  const nowMs = Date.parse("2026-06-15T12:00:00Z");

  const sampleItems: NewsItem[] = [
    {
      id: "n1",
      title: "Новый квантовый процессор ускорил обучение нейросетей",
      sourceId: "habr",
      sourceName: "Хабр",
      url: "https://habr.com/ru/news/1",
      publishedAt: "2026-06-15T10:00:00Z", // 2h ago
      topics: ["tech", "science"],
      keywords: ["квантовый", "процессор", "обучение", "нейросетей"],
    },
    {
      id: "n2",
      title: "Центробанк обновил прогноз по инфляции и ключевой ставке",
      sourceId: "rbc",
      sourceName: "РБК",
      url: "https://rbc.ru/news/2",
      publishedAt: "2026-06-15T11:30:00Z", // 0.5h ago (freshest)
      topics: ["finance"],
      keywords: ["центробанк", "прогноз", "инфляции", "ключевой", "ставке"],
    },
    {
      id: "n3",
      title: "Сборная выиграла решающий матч чемпионата",
      sourceId: "sports",
      sourceName: "Sports.ru",
      url: "https://sports.ru/news/3",
      publishedAt: "2026-06-13T12:00:00Z", // 48h ago
      topics: ["sports"],
      keywords: ["сборная", "выиграла", "решающий", "матч", "чемпионата"],
    },
    {
      id: "n4",
      title: "Открытый Linux-движок получил поддержку новых GPU",
      sourceId: "habr",
      sourceName: "Хабр",
      url: "https://habr.com/ru/news/4",
      publishedAt: "2026-06-15T06:00:00Z", // 6h ago
      topics: ["tech"],
      keywords: ["открытый", "linux-движок", "поддержку", "gpu"],
    },
  ];

  it("extracts keywords and classifies RU + EN topics cleanly", () => {
    const kws = extractKeywords("Как новый алгоритм AI ускорил работу Linux-сервера в 2026 году");
    expect(kws).not.toContain("как");
    expect(kws).toContain("алгоритм");
    expect(kws.length).toBeLessThanOrEqual(SCORING_CONFIG.maxKeywordsPerItem);

    expect(classifyTopics("NASA запустила телескоп на орбиту Марса")).toContain("science");
    expect(classifyTopics("Open source TypeScript compiler rewrite")).toContain("tech");
    expect(classifyTopics("Необычное событие без явных маркеров")).toEqual(["world"]);
  });

  it("ranks by freshness on cold start and provides clear explanation", () => {
    const adaptation = createInitialAdaptationState();
    const ranked = rankNewsFeed(sampleItems, [], adaptation, nowMs);

    expect(ranked.map((r) => r.item.id)).toEqual(["n2", "n1", "n4", "n3"]);
    expect(ranked[0].reasons.some((r) => r.code === "freshness")).toBe(true);
  });

  it("immediately re-ranks when profile interests change", () => {
    const adaptation = createInitialAdaptationState();

    const forSports = rankNewsFeed(sampleItems, ["sports"], adaptation, nowMs);
    expect(forSports[0].item.id).toBe("n3");
    expect(forSports[0].reasons[0].code).toBe("interest");
    expect(forSports[0].reasons[0].delta).toBe(SCORING_CONFIG.interestFirstBonus);

    const forTechAndScience = rankNewsFeed(sampleItems, ["tech", "science"], adaptation, nowMs);
    expect(forTechAndScience[0].item.id).toBe("n1");
    // Two matching interests => +3.0 + +1.0 = +4.0
    const interestReason = forTechAndScience[0].reasons.find((r) => r.code === "interest");
    expect(interestReason?.delta).toBe(4.0);
  });

  it("adapts feed on like/dislike, boosts similar items, and drops disliked item", () => {
    let adaptation = createInitialAdaptationState();

    // User likes n1 (tech + science + habr)
    adaptation = applyNewsFeedback(adaptation, sampleItems[0], "like", "2026-06-15T12:00:00Z");
    expect(adaptation.weights.topicWeights.tech).toBe(SCORING_CONFIG.topicStep);
    expect(adaptation.weights.sourceWeights.habr).toBe(SCORING_CONFIG.sourceStep);

    const afterLike = rankNewsFeed(sampleItems, [], adaptation, nowMs);
    // n1 is #1, and n4 (also tech + habr) should now outrank n3 and gain positive topic/source reasons
    const n4Ranked = afterLike.find((r) => r.item.id === "n4")!;
    expect(n4Ranked.reasons.some((r) => r.code === "topic_adapt" && r.delta > 0)).toBe(true);
    expect(n4Ranked.reasons.some((r) => r.code === "source_adapt" && r.delta > 0)).toBe(true);

    // User dislikes n2 (finance + rbc) -> n2 drops to bottom
    adaptation = applyNewsFeedback(adaptation, sampleItems[1], "dislike", "2026-06-15T12:01:00Z");
    const afterDislike = rankNewsFeed(sampleItems, [], adaptation, nowMs);
    expect(afterDislike[afterDislike.length - 1].item.id).toBe("n2");
    expect(afterDislike[afterDislike.length - 1].vote).toBe("dislike");
  });

  it("toggles vote off without weight drift and resets cleanly", () => {
    let adaptation = createInitialAdaptationState();

    adaptation = applyNewsFeedback(adaptation, sampleItems[0], "like");
    adaptation = applyNewsFeedback(adaptation, sampleItems[0], "like"); // toggle off

    expect(adaptation.feedbackById).toEqual({});
    expect(adaptation.weights).toEqual({
      topicWeights: {},
      sourceWeights: {},
      keywordWeights: {},
    });

    // Apply multiple votes and reset
    adaptation = applyNewsFeedback(adaptation, sampleItems[0], "like");
    adaptation = applyNewsFeedback(adaptation, sampleItems[1], "dislike");
    const afterReset = resetAdaptation();

    expect(afterReset.feedbackById).toEqual({});
    expect(afterReset.weights.topicWeights).toEqual({});
    expect(afterReset.updatedAt).toBeNull();
  });

  it("clamps weights under repeated feedback to prevent filter bubble explosion", () => {
    let adaptation = createInitialAdaptationState();

    for (let i = 0; i < 10; i += 1) {
      adaptation = applyNewsFeedback(
        adaptation,
        {
          ...sampleItems[0],
          id: `clone_${i}`,
        },
        "like",
      );
    }

    expect(adaptation.weights.topicWeights.tech).toBe(SCORING_CONFIG.topicWeightMax);
    expect(adaptation.weights.sourceWeights.habr).toBe(SCORING_CONFIG.sourceWeightMax);
    expect(adaptation.weights.keywordWeights["квантовый"]).toBe(SCORING_CONFIG.keywordWeightMax);
  });

  it("handles missing or invalid publishedAt gracefully", () => {
    const adaptation = createInitialAdaptationState();
    const brokenDateItem: NewsItem = {
      ...sampleItems[0],
      id: "broken",
      publishedAt: "invalid-date",
    };

    const ranked = rankNewsFeed([brokenDateItem], [], adaptation, nowMs);
    expect(Number.isNaN(ranked[0].score)).toBe(false);
    expect(ranked[0].reasons.some((r) => r.code === "cold_start")).toBe(true);
  });

  it("uses strict word-boundary matching and caps topics to prevent cross-topic dislike leakage", () => {
    const title =
      "Открытый Linux-проект компании в России выиграл грант: персона года и магазин расширений";
    const noisySummary =
      "В длинном описании упомянули футбол, медицину, кино, биржу и космос для проверки фильтра.";

    const topics = classifyTopics(title, noisySummary, ["tech"]);
    expect(topics).toEqual(["tech"]);

    // Verify short English tokens like "ai" / "it" don't match inside normal words
    expect(classifyTopics("Said again with cautious tone", "", ["health"])).toEqual(["health"]);

    // Verify exact short tokens DO still match when standalone
    expect(classifyTopics("Новый ИИ от OpenAI и AI в браузере", "", [])).toEqual(["tech"]);

    // Disliking this IT article must only penalize tech, never world/science/gaming/health/finance
    const itArticle: NewsItem = {
      id: "habr_reg_1",
      title,
      sourceId: "habr",
      sourceName: "Хабр",
      url: "https://habr.com/ru/news/reg1",
      publishedAt: "2026-06-15T10:00:00Z",
      topics,
      keywords: extractKeywords(title),
    };

    const adaptation = applyNewsFeedback(
      createInitialAdaptationState(),
      itArticle,
      "dislike",
      "2026-06-15T12:00:00Z",
    );

    expect(adaptation.weights.topicWeights.tech).toBeLessThan(0);
    expect(adaptation.weights.topicWeights.world).toBeUndefined();
    expect(adaptation.weights.topicWeights.science).toBeUndefined();
    expect(adaptation.weights.topicWeights.gaming).toBeUndefined();
    expect(adaptation.weights.topicWeights.health).toBeUndefined();
    expect(adaptation.weights.topicWeights.finance).toBeUndefined();
    expect(adaptation.weights.topicWeights.sports).toBeUndefined();
    expect(adaptation.weights.topicWeights.culture).toBeUndefined();
  });

  it("uses defaultTopics only as fallback when title has no explicit topic and names topics in topic_adapt reason", () => {
    // Habr off-topic article about ancient culture/archaeology must NOT blindly get "tech"
    const offTopicHabr = classifyTopics(
      "Гассульская культура и археологические находки древних цивилизаций",
      "",
      ["tech"],
    );
    expect(offTopicHabr).toContain("culture");
    expect(offTopicHabr).not.toContain("tech");

    // Ambiguous title without keywords falls back cleanly to source defaultTopics
    expect(classifyTopics("Итоги недели: подборка лучших материалов", "", ["tech"])).toEqual([
      "tech",
    ]);

    // topic_adapt reason explicitly names the affected topic(s)
    const afterDislike = applyNewsFeedback(
      createInitialAdaptationState(),
      sampleItems[3], // tech article on habr
      "dislike",
      "2026-06-15T12:00:00Z",
    );
    const ranked = rankNewsFeed([sampleItems[0]], [], afterDislike, nowMs);
    const topicReason = ranked[0].reasons.find((r) => r.code === "topic_adapt");
    expect(topicReason).toBeDefined();
    expect(topicReason?.label).toContain("Технологии и IT");
  });
});
