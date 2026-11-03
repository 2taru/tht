import { describe, expect, it } from "vitest";
import { normBalanceRange, plannedMinutes, workDaysInRange } from "./workhours";

const MON_FRI = [1, 2, 3, 4, 5];

describe("workDaysInRange", () => {
  it("рахує робочі дні пн–пт за повний місяць", () => {
    // Липень 2026: 1-е — середа; у місяці 23 робочі дні (пн–пт).
    expect(workDaysInRange("2026-07-01", "2026-07-31", MON_FRI)).toBe(23);
  });

  it("одна межа включно (той самий день)", () => {
    // 2026-07-14 — вівторок (робочий).
    expect(workDaysInRange("2026-07-14", "2026-07-14", MON_FRI)).toBe(1);
    // 2026-07-12 — неділя (вихідний).
    expect(workDaysInRange("2026-07-12", "2026-07-12", MON_FRI)).toBe(0);
  });

  it("тиждень із вихідними", () => {
    // Пн 2026-07-13 … нд 2026-07-19 → 5 робочих днів.
    expect(workDaysInRange("2026-07-13", "2026-07-19", MON_FRI)).toBe(5);
  });

  it("користувацький набір днів (напр. пн/ср/пт)", () => {
    expect(workDaysInRange("2026-07-13", "2026-07-19", [1, 3, 5])).toBe(3);
  });

  it("порожній набір днів → 0", () => {
    expect(workDaysInRange("2026-07-01", "2026-07-31", [])).toBe(0);
  });

  it("from > to → 0", () => {
    expect(workDaysInRange("2026-07-31", "2026-07-01", MON_FRI)).toBe(0);
  });

  it("персональні вихідні зменшують кількість робочих днів", () => {
    // Липень 2026 пн–пт = 23 дні; 2026-07-01 (ср) і 2026-07-14 (вт) — вихідні.
    expect(
      workDaysInRange("2026-07-01", "2026-07-31", MON_FRI, [
        "2026-07-01",
        "2026-07-14",
      ]),
    ).toBe(21);
  });

  it("персональний вихідний у неробочий день тижня — без ефекту", () => {
    // 2026-07-12 — неділя (і так неробоча), позначена вихідним не змінює 23.
    expect(
      workDaysInRange("2026-07-01", "2026-07-31", MON_FRI, ["2026-07-12"]),
    ).toBe(23);
  });
});

describe("plannedMinutes", () => {
  it("множить робочі дні на тривалість дня", () => {
    // 23 робочих дні * 480 хв = 11040 хв (184 год).
    expect(plannedMinutes("2026-07-01", "2026-07-31", MON_FRI, 480)).toBe(
      11040,
    );
  });

  it("враховує персональні вихідні", () => {
    // 21 робочий день (23 - 2 вихідних) * 480 хв = 10080 хв.
    expect(
      plannedMinutes("2026-07-01", "2026-07-31", MON_FRI, 480, [
        "2026-07-01",
        "2026-07-14",
      ]),
    ).toBe(10080);
  });
});

describe("normBalanceRange", () => {
  it("порожня дата → null (баланс вимкнено)", () => {
    expect(normBalanceRange(null, "2026-11-03")).toBeNull();
    expect(normBalanceRange(undefined, "2026-11-03")).toBeNull();
    expect(normBalanceRange("", "2026-11-03")).toBeNull();
  });

  it("діапазон від заданої дати до сьогодні включно", () => {
    expect(normBalanceRange("2026-09-01", "2026-11-03")).toEqual({
      from: "2026-09-01",
      to: "2026-11-03",
    });
  });

  it("дата в майбутньому → норма 0 (from > to)", () => {
    const r = normBalanceRange("2026-12-01", "2026-11-03")!;
    expect(plannedMinutes(r.from, r.to, MON_FRI, 480)).toBe(0);
  });

  it("норма за кілька місяців поспіль", () => {
    // 2026-09-01 … 2026-10-31: вересень 22 роб. дні + жовтень 22 = 44 × 480.
    const r = normBalanceRange("2026-09-01", "2026-10-31")!;
    expect(plannedMinutes(r.from, r.to, MON_FRI, 480)).toBe(44 * 480);
  });
});
