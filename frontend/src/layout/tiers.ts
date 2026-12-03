
export type Tier = "wide" | "medium" | "narrow";

export const PAPER_MIN = 380;
export const HANDLE = 1;

export interface Fit {
  tier: Tier;
  // The side pane drawn in its icon form for this layout only, never saved.
  yielded: boolean;
}

// Three panes from 1200px, two from 900px, but only while the flexible pane keeps its minimum.
// `side` is the third pane's width, 0 on a two-pane screen; `icon` the width it yields to, 0 if it never yields;
// `extra` what the flexible pane holds beside its own minimum, such as the Outline step's Corpus list.
export function fitted(width: number, side: number, agentPx: number, icon = 0, extra = 0): Fit {
  const handles = side ? 2 * HANDLE : HANDLE;
  const room = width - agentPx - handles - extra;
  if (width >= 1200 && room - side >= PAPER_MIN) return { tier: "wide", yielded: false };
  if (width >= 1200 && icon && room - icon >= PAPER_MIN) return { tier: "wide", yielded: true };
  if (width >= 900 && width - agentPx - HANDLE - icon >= PAPER_MIN) return { tier: "medium", yielded: Boolean(icon) };
  return { tier: "narrow", yielded: false };
}

export function fit(width: number, side: number, agentPx: number): Tier {
  return fitted(width, side, agentPx).tier;
}

export function tierFor(width: number, corpusPx: number, agentPx: number): Tier {
  return fit(width, corpusPx, agentPx);
}
