import crypto from "node:crypto";
import Parser from "rss-parser";
import { type NewsItem, classifyTopics, extractKeywords } from "@/domain/news";
import { NEWS_SOURCES, type NewsSourceConfig } from "./newsSources";

export interface FailedSourceInfo {
  id: string;
  name: string;
  reason: string;
}

export interface LiveNewsPayload {
  items: NewsItem[];
  fetchedAt: string;
  failedSources: FailedSourceInfo[];
  activeSourcesCount: number;
  totalSourcesCount: number;
}

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const FETCH_TIMEOUT_MS = 5500;
const ITEMS_PER_SOURCE = 5;

let cachedPayload: { data: LiveNewsPayload; expiresAt: number } | null = null;
const parser = new Parser();

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizeUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    // Strip common tracking query params for clean deduplication
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (key.toLowerCase().startsWith("utm_")) {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function normalizePublishedAt(isoDate?: string, pubDate?: string): string | null {
  const candidate = isoDate || pubDate;
  if (!candidate) return null;
  const parsed = Date.parse(candidate);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString();
}

function makeItemId(sourceId: string, url: string): string {
  const hash = crypto.createHash("sha1").update(url).digest("hex").slice(0, 12);
  return `${sourceId}_${hash}`;
}

async function fetchSingleSource(source: NewsSourceConfig): Promise<NewsItem[]> {
  const response = await fetch(source.url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) PersonalCalendarNews/1.0",
      Accept: "application/rss+xml, application/xml, text/xml, */*",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const xml = await response.text();
  const feed = await parser.parseString(xml);
  const rawItems = (feed.items ?? []).slice(0, ITEMS_PER_SOURCE);

  const normalized: NewsItem[] = [];
  for (const raw of rawItems) {
    const title = stripHtml(raw.title ?? "");
    const url = sanitizeUrl(raw.link);
    if (!title || !url) continue;

    const summary = stripHtml(raw.contentSnippet ?? raw.summary ?? "").slice(0, 200);
    const publishedAt = normalizePublishedAt(raw.isoDate, raw.pubDate);
    const topics = classifyTopics(title, summary, source.defaultTopics);
    const keywords = extractKeywords(title);

    normalized.push({
      id: makeItemId(source.id, url),
      title,
      sourceId: source.id,
      sourceName: source.name,
      url,
      publishedAt,
      summary: summary || undefined,
      topics,
      keywords,
    });
  }

  return normalized;
}

export async function fetchLiveNews(forceRefresh = false): Promise<LiveNewsPayload> {
  const now = Date.now();
  if (!forceRefresh && cachedPayload && cachedPayload.expiresAt > now) {
    return cachedPayload.data;
  }

  const settled = await Promise.allSettled(
    NEWS_SOURCES.map((source) => fetchSingleSource(source)),
  );

  const dedupedByUrl = new Map<string, NewsItem>();
  const failedSources: FailedSourceInfo[] = [];
  let activeSourcesCount = 0;

  settled.forEach((result, index) => {
    const source = NEWS_SOURCES[index];
    if (result.status === "fulfilled") {
      activeSourcesCount += 1;
      for (const item of result.value) {
        if (!dedupedByUrl.has(item.url)) {
          dedupedByUrl.set(item.url, item);
        }
      }
    } else {
      const reason =
        result.reason instanceof Error ? result.reason.message : "Ошибка загрузки";
      failedSources.push({
        id: source.id,
        name: source.name,
        reason,
      });
    }
  });

  const payload: LiveNewsPayload = {
    items: Array.from(dedupedByUrl.values()),
    fetchedAt: new Date().toISOString(),
    failedSources,
    activeSourcesCount,
    totalSourcesCount: NEWS_SOURCES.length,
  };

  if (payload.items.length > 0) {
    cachedPayload = {
      data: payload,
      expiresAt: now + CACHE_TTL_MS,
    };
  }

  return payload;
}
