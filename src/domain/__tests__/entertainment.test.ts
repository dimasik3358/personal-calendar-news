import { describe, expect, it } from "vitest";
import {
  MAX_DICE_HISTORY,
  createInitialEntertainmentState,
  drawTarotCard,
  getDailyForecast,
  revealForecastForDate,
  rollVirtualDie,
} from "../entertainment";

describe("entertainment domain", () => {
  it("generates deterministic daily forecast for (date, zodiac) and handles missing zodiac", () => {
    const f1 = getDailyForecast("2026-06-15", "gemini");
    const f2 = getDailyForecast("2026-06-15", "gemini");
    const fOtherDay = getDailyForecast("2026-06-16", "gemini");
    const fNoZodiac = getDailyForecast("2026-06-15", null);

    expect(f1).toEqual(f2);
    expect(f1.horoscope).not.toBeNull();
    expect(f1.affirmation).toBe(fNoZodiac.affirmation);
    expect(fNoZodiac.horoscope).toBeNull();
    expect(f1.horoscope?.text).not.toBe(fOtherDay.horoscope?.text);
  });

  it("reveals forecast strictly for the requested date", () => {
    let state = createInitialEntertainmentState();
    expect(state.revealedForecastDates["2026-06-15"]).toBeUndefined();

    state = revealForecastForDate(state, "2026-06-15");
    expect(state.revealedForecastDates["2026-06-15"]).toBe(true);
    expect(state.revealedForecastDates["2026-06-16"]).toBeUndefined();
  });

  it("enforces Tarot daily card vs redraw rule without back-to-back duplicate", () => {
    let state = createInitialEntertainmentState();
    const fixedRng = () => 0.0; // always picks index 0 of candidates

    const first = drawTarotCard(state, "2026-06-15", "2026-06-15T10:00:00Z", fixedRng);
    state = first.state;
    expect(first.draw.isDailyCard).toBe(true);
    expect(first.draw.redrawCount).toBe(0);

    const second = drawTarotCard(state, "2026-06-15", "2026-06-15T10:01:00Z", fixedRng);
    state = second.state;
    expect(second.draw.isDailyCard).toBe(false);
    expect(second.draw.redrawCount).toBe(1);
    expect(second.draw.card.id).not.toBe(first.draw.card.id);

    // Next day starts fresh
    const nextDay = drawTarotCard(state, "2026-06-16", "2026-06-16T09:00:00Z", fixedRng);
    expect(nextDay.draw.isDailyCard).toBe(true);
    expect(nextDay.draw.redrawCount).toBe(0);
  });

  it("rolls virtual die in range 1..6 and caps history length", () => {
    let state = createInitialEntertainmentState();
    const seq = [0, 0.2, 0.4, 0.6, 0.8, 0.99, 0.5, 0.1, 0.7, 0.3];

    for (const r of seq) {
      const res = rollVirtualDie(state, "2026-06-15T10:00:00Z", () => r);
      state = res.state;
      expect(res.entry.value).toBeGreaterThanOrEqual(1);
      expect(res.entry.value).toBeLessThanOrEqual(6);
    }

    expect(state.diceHistory.length).toBe(MAX_DICE_HISTORY);
  });
});
