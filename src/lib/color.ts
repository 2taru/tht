const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const SHORT_HEX_RE = /^#[0-9a-fA-F]{3}$/;

/** Майже-чорний для тексту поверх світлого тла (slate-900). */
export const DARK_INK = "#111827";
/** Білий для тексту поверх темного тла. */
export const LIGHT_INK = "#ffffff";

/** Чи рядок — валідний 6-значний hex-колір (напр. #6366f1). */
export function isValidHex(value: string): boolean {
  return HEX_RE.test(value);
}

/** Розбирає #rgb або #rrggbb у канали 0..255; null — якщо формат невалідний. */
export function parseHex(value: string): [number, number, number] | null {
  const hex = value?.trim() ?? "";
  if (SHORT_HEX_RE.test(hex)) {
    const [r, g, b] = hex.slice(1).split("");
    return [parseInt(r + r, 16), parseInt(g + g, 16), parseInt(b + b, 16)];
  }
  if (!HEX_RE.test(hex)) return null;
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function channelLuminance(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Відносна яскравість за WCAG 2.1 (0 — чорний, 1 — білий). */
export function relativeLuminance(color: string): number {
  const rgb = parseHex(color);
  if (!rgb) return 0;
  const [r, g, b] = rgb.map(channelLuminance);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Коефіцієнт контрасту двох кольорів за WCAG (1..21). */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Чи колір «світлий», тобто поверх нього читабельніший темний текст.
 * Невалідний колір вважаємо темним (фолбек — білий текст).
 */
export function isLightColor(color: string): boolean {
  const rgb = parseHex(color);
  if (!rgb) return false;
  return contrastRatio(color, DARK_INK) > contrastRatio(color, LIGHT_INK);
}

/**
 * Читабельний колір тексту поверх довільного користувацького тла.
 * Обирає з двох «чорнил» те, що дає більший контраст (яскраво-жовтий →
 * темний текст, індиго → білий).
 */
export function readableTextColor(color: string): string {
  return isLightColor(color) ? DARK_INK : LIGHT_INK;
}

/**
 * Колір рамки/акценту на основі користувацького кольору, зміщений до контрасту
 * з тлом теми: змішування з --foreground темнить його у світлій темі й
 * світлить у темній, тож блідо-жовта рамка не зникає на білому.
 */
export function contrastEdgeColor(color: string, amount = 30): string {
  if (!parseHex(color)) return "var(--border)";
  return `color-mix(in oklab, ${color}, var(--foreground) ${amount}%)`;
}
