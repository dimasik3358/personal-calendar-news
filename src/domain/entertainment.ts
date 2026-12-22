import { type DateKey } from "./date";
import { type ZodiacSignId, ZODIAC_SIGNS } from "./profile";

export interface TarotCard {
  id: string;
  number: number;
  nameRu: string;
  uprightMeaning: string;
  reversedMeaning: string;
  advice: string;
}

export interface TarotDrawResult {
  card: TarotCard;
  reversed: boolean;
  drawnAt: string;
  isDailyCard: boolean;
  redrawCount: number;
}

export interface DiceRollEntry {
  value: number; // 1..6
  rolledAt: string;
}

export interface DailyForecast {
  dateKey: DateKey;
  affirmation: string;
  horoscope: {
    zodiacId: ZodiacSignId;
    zodiacNameRu: string;
    text: string;
    mood: string;
    luckyNumber: number;
  } | null;
}

export interface EntertainmentState {
  revealedForecastDates: Record<DateKey, boolean>;
  tarotByDate: Record<DateKey, TarotDrawResult>;
  diceHistory: DiceRollEntry[];
}

export function createInitialEntertainmentState(): EntertainmentState {
  return {
    revealedForecastDates: {},
    tarotByDate: {},
    diceHistory: [],
  };
}

/**
 * Deterministic 32-bit FNV-1a hash for reproducible daily content.
 */
export function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export const DAILY_AFFIRMATIONS: readonly string[] = [
  "Сегодня достаточно сделать один осознанный шаг в главном направлении.",
  "Спокойный темп и фокус приносят больше результата, чем спешка.",
  "Замечай маленькие победы — из них складывается большой прогресс.",
  "Ошибки — это данные для настройки, а не повод останавливаться.",
  "Выдели время на задачу, которую давно откладывал: начать сложнее, чем продолжить.",
  "Береги внимание: выбирай, на что действительно стоит тратить силы сегодня.",
  "Хороший день, чтобы упростить сложное и убрать лишнее.",
  "Доверяй системе и регулярным привычкам — они работают даже в обычные дни.",
  "Любопытство и открытость к новому сегодня откроют неожиданную идею.",
  "Позволь себе паузу для перезагрузки: ясность приходит в тишине.",
  "Сделанное лучше идеального: доведи одну важную вещь до готового вида.",
  "Сегодня полезно задать правильный вопрос, прежде чем искать быстрый ответ.",
  "Твоя энергия растёт там, где есть понятная цель и честный отдых.",
  "Не сравнивай свой темп с чужим — ориентируйся на свой вчерашний шаг.",
] as const;

const HOROSCOPE_INTROS: readonly string[] = [
  "День благоприятен для спокойного планирования и наведения порядка в делах.",
  "Отличное время для общения, обмена идеями и неожиданных инсайтов.",
  "Интуиция сегодня подскажет верное решение — не игнорируй первое впечатление.",
  "Энергия дня помогает довести до конца задачи, которые требовали терпения.",
  "Хороший момент, чтобы попробовать новый подход к привычной рутине.",
  "Звёзды советуют не распыляться: выбери 1–2 приоритета и держись их.",
  "Вечер подойдёт для отдыха, хобби и восстановления внутреннего баланса.",
  "Внимание к деталям сегодня сэкономит много времени на следующей неделе.",
] as const;

const HOROSCOPE_FINALES: readonly string[] = [
  "Маленькая прогулка или смена обстановки заметно поднимет настроение.",
  "Не стесняйся попросить обратную связь — взгляд со стороны окажется ценным.",
  "Удачный день для обучения, чтения и фиксации новых мыслей.",
  "Старайся не принимать импульсивных решений в спешке.",
  "Поддержка близких или коллег придёт в самый нужный момент.",
  "Поблагодари себя за уже проделанный путь — это добавит уверенности.",
] as const;

const HOROSCOPE_MOODS: readonly string[] = [
  "Спокойная собранность",
  "Творческий подъём",
  "Лёгкое любопытство",
  "Уверенный фокус",
  "Гармония и баланс",
  "Вдохновляющий драйв",
] as const;

export const TAROT_DECK: readonly TarotCard[] = [
  { id: "fool", number: 0, nameRu: "Шут", uprightMeaning: "Новое начало, свежесть взгляда, лёгкий шаг в неизвестность.", reversedMeaning: "Поспешность, желание пропустить важную подготовку.", advice: "Позволь себе взгляд новичка, но проверь базовые детали." },
  { id: "magician", number: 1, nameRu: "Маг", uprightMeaning: "Все нужные инструменты уже у тебя в руках — время действовать.", reversedMeaning: "Рассеянность внимания, сомнения в своих навыках.", advice: "Сфокусируйся на одном деле и сделай первый конкретный шаг." },
  { id: "high_priestess", number: 2, nameRu: "Верховная Жрица", uprightMeaning: "Интуиция, тихое понимание, скрытые детали скоро прояснятся.", reversedMeaning: "Шум внешних мнений мешает услышать себя.", advice: "Не торопись с выводами — понаблюдай и прислушайся к себе." },
  { id: "empress", number: 3, nameRu: "Императрица", uprightMeaning: "Творческий рост, забота о себе, плодотворный период.", reversedMeaning: "Усталость от заботы обо всех, кроме себя.", advice: "Создай комфортную среду и порадуй себя чем-то приятным." },
  { id: "emperor", number: 4, nameRu: "Император", uprightMeaning: "Структура, дисциплина, устойчивость и ясные границы.", reversedMeaning: "Излишняя жёсткость или попытка контролировать всё.", advice: "Опирайся на план, но оставляй место для гибкости." },
  { id: "hierophant", number: 5, nameRu: "Иерофант", uprightMeaning: "Опыт, обучение, проверенные методы и наставничество.", reversedMeaning: "Желание выйти за рамки устаревших правил.", advice: "Возьми лучшее из проверенной практики и адаптируй под себя." },
  { id: "lovers", number: 6, nameRu: "Влюблённые", uprightMeaning: "Осознанный выбор, согласие с ценностями, гармония в союзе.", reversedMeaning: "Колебания между двумя равнозначными вариантами.", advice: "Выбирай то, что честно откликается твоим принципам." },
  { id: "chariot", number: 7, nameRu: "Колесница", uprightMeaning: "Решительное движение вперёд, победа за счёт воли и фокуса.", reversedMeaning: "Пробуксовка из-за попытки ехать в разные стороны сразу.", advice: "Зафиксируй маршрут и держи руль уверенно." },
  { id: "strength", number: 8, nameRu: "Сила", uprightMeaning: "Мягкая уверенность, выдержка и спокойное преодоление трудностей.", reversedMeaning: "Эмоциональное выгорание, нехватка терпения к себе.", advice: "Действуй мягко, но настойчиво — давление сейчас не нужно." },
  { id: "hermit", number: 9, nameRu: "Отшельник", uprightMeaning: "Осмысление, поиск ясности, полезное уединение.", reversedMeaning: "Излишняя замкнутость, откладывание диалога.", advice: "Выдели 20 минут тишины, чтобы пересобрать приоритеты." },
  { id: "wheel", number: 10, nameRu: "Колесо Фортуны", uprightMeaning: "Поворот событий, счастливый случай, новый цикл.", reversedMeaning: "Сопротивление переменам, которые уже назрели.", advice: "Используй перемены как точку роста, а не препятствие." },
  { id: "justice", number: 11, nameRu: "Справедливость", uprightMeaning: "Честный баланс, взвешенное решение, ясность фактов.", reversedMeaning: "Субъективность, желание закрыть глаза на неудобную деталь.", advice: "Посмотри на ситуацию беспристрастно и прими честное решение." },
  { id: "hanged_man", number: 12, nameRu: "Повешенный", uprightMeaning: "Нестандартный угол зрения, полезная пауза перед рывком.", reversedMeaning: "Застревание в ожидании без попытки взглянуть иначе.", advice: "Переверни привычную точку зрения — решение окажется рядом." },
  { id: "temperance", number: 14, nameRu: "Умеренность", uprightMeaning: "Золотая середина, спокойный ритм, гармоничное сочетание.", reversedMeaning: "Крайности, спешка или перегруз задачами.", advice: "Смешай работу и отдых в разумной пропорции." },
  { id: "star", number: 17, nameRu: "Звезда", uprightMeaning: "Вдохновение, светлая перспектива, восстановление веры в себя.", reversedMeaning: "Временная потеря ориентира из-за усталости.", advice: "Смотри на долгосрочную цель — ты движешься верно." },
  { id: "sun", number: 19, nameRu: "Солнце", uprightMeaning: "Ясность, радость, открытость и заметный успех.", reversedMeaning: "Мелкие тучи мешают заметить, сколько уже получилось.", advice: "Поделись теплом и результатами — сегодня свет на твоей стороне." },
  { id: "world", number: 21, nameRu: "Мир", uprightMeaning: "Завершение важного этапа, целостность и готовность к новому уровню.", reversedMeaning: "Последний штрих всё ещё ждёт завершения.", advice: "Закрой висящий хвост и отметь завершение этапа." },
] as const;

export function getDailyAffirmation(dateKey: DateKey): string {
  const idx = hashString(`affirmation:${dateKey}`) % DAILY_AFFIRMATIONS.length;
  return DAILY_AFFIRMATIONS[idx];
}

export function getDailyForecast(
  dateKey: DateKey,
  zodiacId: ZodiacSignId | null,
): DailyForecast {
  const affirmation = getDailyAffirmation(dateKey);
  if (!zodiacId) {
    return { dateKey, affirmation, horoscope: null };
  }

  const seed = hashString(`horoscope:${dateKey}:${zodiacId}`);
  const intro = HOROSCOPE_INTROS[seed % HOROSCOPE_INTROS.length];
  const finale = HOROSCOPE_FINALES[Math.floor(seed / 7) % HOROSCOPE_FINALES.length];
  const mood = HOROSCOPE_MOODS[Math.floor(seed / 13) % HOROSCOPE_MOODS.length];
  const luckyNumber = (seed % 9) + 1;

  return {
    dateKey,
    affirmation,
    horoscope: {
      zodiacId,
      zodiacNameRu: ZODIAC_SIGNS[zodiacId].nameRu,
      text: `${intro} ${finale}`,
      mood,
      luckyNumber,
    },
  };
}

export function revealForecastForDate(
  state: EntertainmentState,
  dateKey: DateKey,
): EntertainmentState {
  if (state.revealedForecastDates[dateKey]) return state;
  return {
    ...state,
    revealedForecastDates: {
      ...state.revealedForecastDates,
      [dateKey]: true,
    },
  };
}

/**
 * Draws a Tarot card for `dateKey`.
 * Rule: first click on a date draws the primary "Карта дня" (redrawCount = 0).
 * Subsequent clicks explicitly draw an extra card (isDailyCard = false, redrawCount + 1),
 * avoiding immediate duplicate of the previous card.
 */
export function drawTarotCard(
  state: EntertainmentState,
  dateKey: DateKey,
  nowIso: string = new Date().toISOString(),
  rng: () => number = Math.random,
): { state: EntertainmentState; draw: TarotDrawResult } {
  const previous = state.tarotByDate[dateKey];
  const candidates = previous
    ? TAROT_DECK.filter((c) => c.id !== previous.card.id)
    : TAROT_DECK;

  const index = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length));
  const card = candidates[index];
  const reversed = rng() >= 0.72; // ~28% chance reversed

  const draw: TarotDrawResult = {
    card,
    reversed,
    drawnAt: nowIso,
    isDailyCard: !previous,
    redrawCount: previous ? previous.redrawCount + 1 : 0,
  };

  return {
    draw,
    state: {
      ...state,
      tarotByDate: {
        ...state.tarotByDate,
        [dateKey]: draw,
      },
    },
  };
}

export const MAX_DICE_HISTORY = 8;

export function rollVirtualDie(
  state: EntertainmentState,
  nowIso: string = new Date().toISOString(),
  rng: () => number = Math.random,
): { state: EntertainmentState; entry: DiceRollEntry } {
  const value = Math.min(6, Math.max(1, Math.floor(rng() * 6) + 1));
  const entry: DiceRollEntry = { value, rolledAt: nowIso };
  const nextHistory = [entry, ...state.diceHistory].slice(0, MAX_DICE_HISTORY);

  return {
    entry,
    state: {
      ...state,
      diceHistory: nextHistory,
    },
  };
}
