import { type NewsItem, classifyTopics, extractKeywords } from "@/domain/news";
import { type TopicId } from "@/domain/profile";

export interface NewsSnapshot {
  capturedAt: string;
  items: NewsItem[];
  origin: "local_cache" | "bundled_snapshot";
}

interface RawSnapshotItem {
  id: string;
  sourceId: string;
  sourceName: string;
  title: string;
  url: string;
  publishedAt: string;
  defaultTopics: TopicId[];
}

/**
 * Genuine archived news items captured from live RSS feeds on 2026-12-22.
 * Used ONLY when live RSS loading fails and no fresher browser-cached snapshot exists,
 * always displayed with an explicit "Cached snapshot" banner.
 */
const RAW_BUNDLED_ITEMS: readonly RawSnapshotItem[] = [
  {
    id: "snap_lenta_world_1",
    sourceId: "lenta_world",
    sourceName: "Лента.ру — Мир",
    title: "Западная разведка высказалась о якобы причастности России к взрывам в Сербии",
    url: "https://lenta.ru/news/2026/12/22/zapadnaya-razvedka-vyskazalas-o-yakoby-prichastnosti-rossii-k-vzryvam-v-serbii/",
    publishedAt: "2026-12-22T07:26:20.000Z",
    defaultTopics: ["world"],
  },
  {
    id: "snap_lenta_econ_1",
    sourceId: "lenta_econ",
    sourceName: "Лента.ру — Экономика",
    title: "Стали известны детали спасения одного из крупнейших российских застройщиков",
    url: "https://lenta.ru/news/2026/12/22/stali-izvestny-detali-spaseniya-odnogo-iz-krupneyshih-rossiyskih-zastroyschikov/",
    publishedAt: "2026-12-22T06:45:08.000Z",
    defaultTopics: ["finance"],
  },
  {
    id: "snap_nplus1_1",
    sourceId: "nplus1",
    sourceName: "N+1",
    title: "Первая ступень Starship успешно приземлилась в ходе второй попытки полностью возвращаемого полета",
    url: "https://nplus1.ru/news/2026/12/22/starship-16-first-stage",
    publishedAt: "2026-12-21T21:23:00.000Z",
    defaultTopics: ["science"],
  },
  {
    id: "snap_habr_1",
    sourceId: "habr",
    sourceName: "Хабр",
    title: "10 советов по безопасности инфраструктуры сайта, которые подойдут даже малому бизнесу",
    url: "https://habr.com/ru/companies/dalee_group/articles/1123424/",
    publishedAt: "2026-12-22T07:41:25.000Z",
    defaultTopics: ["tech"],
  },
  {
    id: "snap_championat_1",
    sourceId: "championat",
    sourceName: "Чемпионат",
    title: "Горнолыжница Эмма Айхер признана лучшей спортсменкой 2026 года в Германии",
    url: "https://www.championat.com/skiing/news-6750138-gornolyzhnica-emma-ajher-priznana-luchshej-sportsmenkoj-2026-goda-v-germanii.html",
    publishedAt: "2026-12-22T07:39:18.000Z",
    defaultTopics: ["sports"],
  },
  {
    id: "snap_kinonews_1",
    sourceId: "kinonews",
    sourceName: "KinoNews",
    title: "Тайка Вайтити снимет фильм о Карле и кошке Принцессе Пончик",
    url: "https://www.kinonews.ru/news_144796/",
    publishedAt: "2026-12-21T20:21:36.000Z",
    defaultTopics: ["culture"],
  },
  {
    id: "snap_stopgame_1",
    sourceId: "stopgame",
    sourceName: "StopGame",
    title: "Fable и Forza Horizon 6 вошли в число самых предзаказываемых игр 2027 года на PS5",
    url: "https://stopgame.ru/newsdata/73974/fable_i_forza_horizon_6_voshli_v_chislo_samyh_predzakazyvaemyh_igr_2027_goda_na_ps5",
    publishedAt: "2026-12-21T19:49:41.000Z",
    defaultTopics: ["gaming"],
  },
  {
    id: "snap_npr_health_1",
    sourceId: "npr_health",
    sourceName: "NPR Health",
    title: "Social media loves facial estrogen cream. Dermatologists are more cautious",
    url: "https://www.npr.org/2026/12/21/nx-s1-6077471/estrogen-cream-aging-menopause-skin",
    publishedAt: "2026-12-21T10:00:00.000Z",
    defaultTopics: ["health"],
  },
  {
    id: "snap_npr_world_1",
    sourceId: "npr_world",
    sourceName: "NPR World",
    title: "UN Security Council backs interim secretary-general",
    url: "https://www.npr.org/2026/12/21/nx-s1-6085739/un-security-council-backs-interim-secretary-general",
    publishedAt: "2026-12-22T04:12:42.000Z",
    defaultTopics: ["world"],
  },
];

export const BUNDLED_NEWS_SNAPSHOT: NewsSnapshot = {
  capturedAt: "2026-12-22T07:44:15.000Z",
  origin: "bundled_snapshot",
  items: RAW_BUNDLED_ITEMS.map((raw) => ({
    id: raw.id,
    title: raw.title,
    sourceId: raw.sourceId,
    sourceName: raw.sourceName,
    url: raw.url,
    publishedAt: raw.publishedAt,
    topics: classifyTopics(raw.title, "", raw.defaultTopics),
    keywords: extractKeywords(raw.title),
  })),
};
