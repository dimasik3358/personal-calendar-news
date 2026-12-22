import { describe, expect, it } from "vitest";
import { addDays, isLeapYear, parseDateKey } from "../date";
import {
  calculateAge,
  formatRussianAge,
  getZodiacSign,
  validateBirthDate,
} from "../profile";

describe("date & profile domain", () => {
  const today = { year: 2026, month: 6, day: 15 };

  describe("leap years and calendar parsing", () => {
    it("correctly identifies leap years including century rules", () => {
      expect(isLeapYear(2000)).toBe(true);
      expect(isLeapYear(2024)).toBe(true);
      expect(isLeapYear(1900)).toBe(false);
      expect(isLeapYear(2023)).toBe(false);
    });

    it("rejects non-existent calendar dates", () => {
      expect(parseDateKey("2023-02-29")).toBeNull();
      expect(parseDateKey("1900-02-29")).toBeNull();
      expect(parseDateKey("2024-02-30")).toBeNull();
      expect(parseDateKey("2024-04-31")).toBeNull();
      expect(parseDateKey("2024-13-01")).toBeNull();
      expect(parseDateKey("not-a-date")).toBeNull();
    });

    it("accepts Feb 29 in leap years and adds days across month/year boundaries", () => {
      expect(parseDateKey("2024-02-29")).toEqual({ year: 2024, month: 2, day: 29 });
      expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
      expect(addDays("2023-02-28", 1)).toBe("2023-03-01");
      expect(addDays("2025-12-31", 1)).toBe("2026-01-01");
    });
  });

  describe("validateBirthDate", () => {
    it("accepts valid past dates including leap day", () => {
      const res = validateBirthDate("2000-02-29", today);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.value).toBe("2000-02-29");
      }
    });

    it("rejects empty, invalid, future, and >125yo dates", () => {
      expect(validateBirthDate("", today).ok).toBe(false);
      expect(validateBirthDate("2023-02-29", today).ok).toBe(false);
      expect(validateBirthDate("2026-06-16", today).ok).toBe(false);
      expect(validateBirthDate("1890-01-01", today).ok).toBe(false);
    });
  });

  describe("calculateAge (including Feb 29 edge cases)", () => {
    it("calculates exact age before, on, and after birthday", () => {
      expect(calculateAge("1995-06-16", today)).toBe(30);
      expect(calculateAge("1995-06-15", today)).toBe(31);
      expect(calculateAge("1995-06-14", today)).toBe(31);
    });

    it("handles Feb 29 birthday in non-leap year (increments on March 1)", () => {
      expect(calculateAge("2000-02-29", { year: 2025, month: 2, day: 28 })).toBe(24);
      expect(calculateAge("2000-02-29", { year: 2025, month: 3, day: 1 })).toBe(25);
    });

    it("handles Feb 29 birthday in leap year (increments on Feb 29)", () => {
      expect(calculateAge("2000-02-29", { year: 2024, month: 2, day: 28 })).toBe(23);
      expect(calculateAge("2000-02-29", { year: 2024, month: 2, day: 29 })).toBe(24);
    });

    it("formats Russian age pluralization properly", () => {
      expect(formatRussianAge(1)).toBe("1 год");
      expect(formatRussianAge(2)).toBe("2 года");
      expect(formatRussianAge(5)).toBe("5 лет");
      expect(formatRussianAge(11)).toBe("11 лет");
      expect(formatRussianAge(21)).toBe("21 год");
      expect(formatRussianAge(24)).toBe("24 года");
    });
  });

  describe("getZodiacSign boundaries", () => {
    const cases: Array<[string, string]> = [
      ["2000-03-21", "aries"],
      ["2000-04-19", "aries"],
      ["2000-04-20", "taurus"],
      ["2000-05-20", "taurus"],
      ["2000-05-21", "gemini"],
      ["2000-06-20", "gemini"],
      ["2000-06-21", "cancer"],
      ["2000-07-22", "cancer"],
      ["2000-07-23", "leo"],
      ["2000-08-22", "leo"],
      ["2000-08-23", "virgo"],
      ["2000-09-22", "virgo"],
      ["2000-09-23", "libra"],
      ["2000-10-22", "libra"],
      ["2000-10-23", "scorpio"],
      ["2000-11-21", "scorpio"],
      ["2000-11-22", "sagittarius"],
      ["2000-12-21", "sagittarius"],
      ["2000-12-22", "capricorn"],
      ["2000-01-19", "capricorn"],
      ["2000-01-20", "aquarius"],
      ["2000-02-18", "aquarius"],
      ["2000-02-19", "pisces"],
      ["2000-02-29", "pisces"],
      ["2000-03-20", "pisces"],
    ];

    it.each(cases)("maps %s to %s", (dateKey, expectedId) => {
      expect(getZodiacSign(dateKey)?.id).toBe(expectedId);
    });
  });
});
