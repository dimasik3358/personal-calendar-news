import { type TopicId } from "@/domain/profile";

export interface NewsSourceConfig {
  id: string;
  name: string;
  url: string;
  defaultTopics: TopicId[];
  lang: "ru" | "en";
}

export const NEWS_SOURCES: readonly NewsSourceConfig[] = [
  {
    id: "lenta_world",
    name: "Лента.ру — Мир",
    url: "https://lenta.ru/rss/news/world",
    defaultTopics: ["world"],
    lang: "ru",
  },
  {
    id: "lenta_econ",
    name: "Лента.ру — Экономика",
    url: "https://lenta.ru/rss/news/economics",
    defaultTopics: ["finance"],
    lang: "ru",
  },
  {
    id: "vedomosti",
    name: "Ведомости",
    url: "https://www.vedomosti.ru/rss/news",
    defaultTopics: ["finance", "world"],
    lang: "ru",
  },
  {
    id: "nplus1",
    name: "N+1",
    url: "https://nplus1.ru/rss",
    defaultTopics: ["science"],
    lang: "ru",
  },
  {
    id: "habr",
    name: "Хабр",
    url: "https://habr.com/ru/rss/news/?fl=ru",
    defaultTopics: ["tech"],
    lang: "ru",
  },
  {
    id: "championat",
    name: "Чемпионат",
    url: "https://www.championat.com/rss/news/",
    defaultTopics: ["sports"],
    lang: "ru",
  },
  {
    id: "kinonews",
    name: "KinoNews",
    url: "https://www.kinonews.ru/rss/",
    defaultTopics: ["culture"],
    lang: "ru",
  },
  {
    id: "lenta_culture",
    name: "Лента.ру — Культура",
    url: "https://lenta.ru/rss/news/culture",
    defaultTopics: ["culture"],
    lang: "ru",
  },
  {
    id: "stopgame",
    name: "StopGame",
    url: "https://rss.stopgame.ru/rss_news.xml",
    defaultTopics: ["gaming"],
    lang: "ru",
  },
  {
    id: "npr_world",
    name: "NPR World",
    url: "https://feeds.npr.org/1004/rss.xml",
    defaultTopics: ["world"],
    lang: "en",
  },
  {
    id: "npr_health",
    name: "NPR Health",
    url: "https://feeds.npr.org/1128/rss.xml",
    defaultTopics: ["health"],
    lang: "en",
  },
] as const;

export const SOURCE_NAME_MAP: Record<string, string> = Object.fromEntries(
  NEWS_SOURCES.map((s) => [s.id, s.name]),
);
