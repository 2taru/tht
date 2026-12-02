import { describe, expect, it } from "vitest";
import {
  DARK_INK,
  LIGHT_INK,
  contrastRatio,
  isLightColor,
  isValidHex,
  parseHex,
  readableTextColor,
} from "./color";

describe("isValidHex", () => {
  it("приймає 6-значний hex", () => {
    expect(isValidHex("#6366f1")).toBe(true);
    expect(isValidHex("#FFF000")).toBe(true);
  });
  it("відхиляє решту", () => {
    expect(isValidHex("#fff")).toBe(false);
    expect(isValidHex("6366f1")).toBe(false);
    expect(isValidHex("")).toBe(false);
  });
});

describe("parseHex", () => {
  it("розбирає короткий і довгий формат", () => {
    expect(parseHex("#fff")).toEqual([255, 255, 255]);
    expect(parseHex("#000000")).toEqual([0, 0, 0]);
    expect(parseHex("#6366f1")).toEqual([99, 102, 241]);
  });
  it("повертає null на сміття", () => {
    expect(parseHex("red")).toBeNull();
    expect(parseHex("")).toBeNull();
  });
});

describe("contrastRatio", () => {
  it("білий проти чорного — 21", () => {
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 1);
  });
  it("симетричний", () => {
    expect(contrastRatio("#6366f1", "#ffffff")).toBeCloseTo(
      contrastRatio("#ffffff", "#6366f1"),
      5,
    );
  });
});

describe("readableTextColor", () => {
  it("темний текст на яскравих кольорах", () => {
    for (const c of ["#ffff00", "#fde047", "#a3e635", "#ffffff", "#67e8f9"]) {
      expect(readableTextColor(c)).toBe(DARK_INK);
      expect(isLightColor(c)).toBe(true);
    }
  });
  it("білий текст на темних кольорах", () => {
    for (const c of ["#6366f1", "#2563eb", "#dc2626", "#000000", "#7c3aed"]) {
      expect(readableTextColor(c)).toBe(LIGHT_INK);
      expect(isLightColor(c)).toBe(false);
    }
  });
  it("фолбек для невалідного кольору — білий", () => {
    expect(readableTextColor("nope")).toBe(LIGHT_INK);
  });
  it("обраний колір завжди контрастніший за альтернативу", () => {
    for (const c of ["#ffff00", "#6366f1", "#d97706", "#65a30d", "#64748b"]) {
      const picked = readableTextColor(c);
      const other = picked === DARK_INK ? LIGHT_INK : DARK_INK;
      expect(contrastRatio(c, picked)).toBeGreaterThanOrEqual(
        contrastRatio(c, other),
      );
    }
  });
});
