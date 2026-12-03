export type SidePane = "corpus" | "list" | "detail" | "rail" | "subway" | "agent";

export const DEFAULTS: Readonly<Record<SidePane, number>> = { corpus: 260, list: 260, detail: 320, rail: 280, subway: 260, agent: 380 };
export const MINIMUMS: Readonly<Record<SidePane, number>> = { corpus: 200, list: 200, detail: 240, rail: 200, subway: 200, agent: 280 };
export const STRIP = 40;
// The rail's and the subway's collapsed form is their 56px icon form, not the plain strip.
export const ICON = 56;

export function foldedWidth(pane: SidePane): number {
  return pane === "rail" || pane === "subway" ? ICON : STRIP;
}

export function toPercent(px: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, (px / total) * 100);
}

export function parseWidth(text: string | null, fallback: number): number {
  const px = Number(text || Number.NaN);
  return Number.isFinite(px) && px > 0 ? Math.round(px) : fallback;
}

// A saved width below the minimum is used at the minimum and never written back.
export function clamped(pane: SidePane, px: number, collapsed: boolean): number {
  return collapsed ? foldedWidth(pane) : Math.max(MINIMUMS[pane], px);
}
