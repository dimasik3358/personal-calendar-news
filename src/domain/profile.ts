import {
  type DateKey,
  type LocalDate,
  compareLocalDates,
  formatDateKey,
  parseDateKey,
  toLocalDate,
} from "./date";

export type TopicId =
  | "tech"
  | "science"
  | "finance"
  | "world"
  | "sports"
  | "culture"
  | "health"
  | "gaming";

export interface TopicMeta {
  id: TopicId;
  label: string;
  emoji: string;
}

export const TOPICS_CATALOG: readonly TopicMeta[] = [
  { id: "tech", label: "Технологии и IT", emoji: "💻" },
  { id: "science", label: "Наука и космос", emoji: "🔬" },
  { id: "finance", label: "Экономика и финансы", emoji: "📈" },
  { id: "world", label: "Мир и общество", emoji: "🌍" },
  { id: "sports", label: "Спорт", emoji: "⚽" },
  { id: "culture", label: "Культура и кино", emoji: "🎬" },
  { id: "health", label: "Здоровье", emoji: "🩺" },
  { id: "gaming", label: "Игры", emoji: "🎮" },
] as const;

export const TOPIC_LABEL_MAP: Record<TopicId, string> = Object.fromEntries(
  TOPICS_CATALOG.map((t) => [t.id, t.label]),
) as Record<TopicId, string>;

export type ZodiacSignId =
  | "aries"
  | "taurus"
  | "gemini"
  | "cancer"
  | "leo"
  | "virgo"
  | "libra"
  | "scorpio"
  | "sagittarius"
  | "capricorn"
  | "aquarius"
  | "pisces";

export interface ZodiacSignInfo {
  id: ZodiacSignId;
  nameRu: string;
  symbol: string;
  dateRangeRu: string;
  elementRu: string;
}

export const ZODIAC_SIGNS: Record<ZodiacSignId, ZodiacSignInfo> = {
  aries: { id: "aries", nameRu: "Овен", symbol: "♈", dateRangeRu: "21 марта — 19 апреля", elementRu: "Огонь" },
  taurus: { id: "taurus", nameRu: "Телец", symbol: "♉", dateRangeRu: "20 апреля — 20 мая", elementRu: "Земля" },
  gemini: { id: "gemini", nameRu: "Близнецы", symbol: "♊", dateRangeRu: "21 мая — 20 июня", elementRu: "Воздух" },
  cancer: { id: "cancer", nameRu: "Рак", symbol: "♋", dateRangeRu: "21 июня — 22 июля", elementRu: "Вода" },
  leo: { id: "leo", nameRu: "Лев", symbol: "♌", dateRangeRu: "23 июля — 22 августа", elementRu: "Огонь" },
  virgo: { id: "virgo", nameRu: "Дева", symbol: "♍", dateRangeRu: "23 августа — 22 сентября", elementRu: "Земля" },
  libra: { id: "libra", nameRu: "Весы", symbol: "♎", dateRangeRu: "23 сентября — 22 октября", elementRu: "Воздух" },
  scorpio: { id: "scorpio", nameRu: "Скорпион", symbol: "♏", dateRangeRu: "23 октября — 21 ноября", elementRu: "Вода" },
  sagittarius: { id: "sagittarius", nameRu: "Стрелец", symbol: "♐", dateRangeRu: "22 ноября — 21 декабря", elementRu: "Огонь" },
  capricorn: { id: "capricorn", nameRu: "Козерог", symbol: "♑", dateRangeRu: "22 декабря — 19 января", elementRu: "Земля" },
  aquarius: { id: "aquarius", nameRu: "Водолей", symbol: "♒", dateRangeRu: "20 января — 18 февраля", elementRu: "Воздух" },
  pisces: { id: "pisces", nameRu: "Рыбы", symbol: "♓", dateRangeRu: "19 февраля — 20 марта", elementRu: "Вода" },
};

export interface UserProfile {
  birthDate: DateKey | null;
  interests: TopicId[];
}

export const MAX_HUMAN_AGE = 125;

export type BirthDateValidationResult =
  | { ok: true; value: DateKey; date: LocalDate }
  | { ok: false; error: string };

export function validateBirthDate(
  input: string,
  today: LocalDate = toLocalDate(),
): BirthDateValidationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: "Укажите дату рождения." };
  }

  const parsed = parseDateKey(trimmed);
  if (!parsed) {
    return {
      ok: false,
      error: "Некорректная календарная дата (проверьте день, месяц и високосный год).",
    };
  }

  if (compareLocalDates(parsed, today) > 0) {
    return { ok: false, error: "Дата рождения не может быть в будущем." };
  }

  const age = calculateAgeFromLocalDates(parsed, today);
  if (age > MAX_HUMAN_AGE) {
    return {
      ok: false,
      error: `Возраст не может превышать ${MAX_HUMAN_AGE} лет.`,
    };
  }

  return { ok: true, value: formatDateKey(parsed), date: parsed };
}

/**
 * Calculates full age in years.
 * Leap-year rule: for someone born on Feb 29, in a non-leap year
 * their birthday is considered reached on March 1 (Feb 28 is still age - 1).
 */
export function calculateAgeFromLocalDates(birth: LocalDate, today: LocalDate): number {
  let age = today.year - birth.year;
  const hasHadBirthdayThisYear =
    today.month > birth.month ||
    (today.month === birth.month && today.day >= birth.day);

  if (!hasHadBirthdayThisYear) {
    age -= 1;
  }

  return Math.max(0, age);
}

export function calculateAge(
  birthDate: DateKey,
  today: LocalDate = toLocalDate(),
): number | null {
  const parsed = parseDateKey(birthDate);
  if (!parsed) return null;
  if (compareLocalDates(parsed, today) > 0) return null;
  return calculateAgeFromLocalDates(parsed, today);
}

export function getZodiacSign(birthDate: DateKey): ZodiacSignInfo | null {
  const parsed = parseDateKey(birthDate);
  if (!parsed) return null;

  const { month, day } = parsed;
  const md = month * 100 + day;

  if (md >= 321 && md <= 419) return ZODIAC_SIGNS.aries;
  if (md >= 420 && md <= 520) return ZODIAC_SIGNS.taurus;
  if (md >= 521 && md <= 620) return ZODIAC_SIGNS.gemini;
  if (md >= 621 && md <= 722) return ZODIAC_SIGNS.cancer;
  if (md >= 723 && md <= 822) return ZODIAC_SIGNS.leo;
  if (md >= 823 && md <= 922) return ZODIAC_SIGNS.virgo;
  if (md >= 923 && md <= 1022) return ZODIAC_SIGNS.libra;
  if (md >= 1023 && md <= 1121) return ZODIAC_SIGNS.scorpio;
  if (md >= 1122 && md <= 1221) return ZODIAC_SIGNS.sagittarius;
  if (md >= 1222 || md <= 119) return ZODIAC_SIGNS.capricorn;
  if (md >= 120 && md <= 218) return ZODIAC_SIGNS.aquarius;
  return ZODIAC_SIGNS.pisces;
}

export function formatRussianAge(age: number): string {
  const mod100 = age % 100;
  const mod10 = age % 10;
  if (mod100 >= 11 && mod100 <= 14) return `${age} лет`;
  if (mod10 === 1) return `${age} год`;
  if (mod10 >= 2 && mod10 <= 4) return `${age} года`;
  return `${age} лет`;
}

export function createDefaultProfile(): UserProfile {
  return {
    birthDate: null,
    interests: [],
  };
}
