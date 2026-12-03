import { defineStore } from "pinia";

import { clamped, DEFAULTS, foldedWidth, ICON, MINIMUMS, parseWidth, type SidePane, toPercent } from "@/layout/sizes";
import { type Fit, fitted, HANDLE, PAPER_MIN, type Tier } from "@/layout/tiers";
import { readItem, storageOf, writeItem } from "@/lib/storage";
import { type Screen, SCREENS } from "@/shell/screens";

export const AGENT_KEY = "chitragupta.layout.agent";

// Each side pane but the Agent belongs to one screen.
const HOME: Readonly<Record<Exclude<SidePane, "agent">, Screen>> = {
  corpus: "draft",
  list: "reader",
  detail: "explorer",
  rail: "draft",
  subway: "book",
};
const SIDES = Object.keys(DEFAULTS) as SidePane[];

// The Agent's width is shared by every screen, so the conversation does not rewrap on navigating.
export function paneKey(pane: SidePane): string {
  return pane === "agent" ? AGENT_KEY : `chitragupta.layout.${HOME[pane]}.${pane}`;
}

// A collapse is per screen, the Agent's included.
export function collapsedKey(pane: SidePane, screen: Screen = "landing"): string {
  return `chitragupta.layout.${pane === "agent" ? screen : HOME[pane]}.${pane}.collapsed`;
}

function local(): Storage | null {
  return storageOf(window, "localStorage");
}

function savedWidths(): Record<SidePane, number> {
  return Object.fromEntries(SIDES.map((pane) => [pane, parseWidth(readItem(local(), paneKey(pane)), DEFAULTS[pane])])) as Record<SidePane, number>;
}

function savedFolds(): Record<string, boolean> {
  const keys = (Object.keys(SCREENS) as Screen[]).flatMap((screen) => SIDES.map((pane) => collapsedKey(pane, screen)));
  return Object.fromEntries([...new Set(keys)].map((key) => [key, readItem(local(), key) === "true"]));
}

export const useLayoutStore = defineStore("layout", {
  state: () => ({
    width: window.innerWidth,
    screen: "landing" as Screen,
    widths: savedWidths(),
    folds: savedFolds(),
    // Px minimums held while a handle is in use, so a drag moves only the handle's two neighbours.
    pins: {} as Record<string, number>,
    // A second side pane inside the first, as the Outline step's Corpus list beside the rail.
    inner: null as SidePane | null,
  }),
  getters: {
    collapsed(state): Record<SidePane, boolean> {
      return Object.fromEntries(SIDES.map((pane) => [pane, Boolean(state.folds[collapsedKey(pane, state.screen)])])) as Record<SidePane, boolean>;
    },
    // Clamped to each minimum for the layout only: the saved width stays what the person chose.
    px(): Record<SidePane, number> {
      return Object.fromEntries(SIDES.map((pane) => [pane, clamped(pane, this.widths[pane], this.collapsed[pane])])) as Record<SidePane, number>;
    },
    // A flexible pane's minimum, as Reka's percentage of the shell.
    flexMin(state): (id: string) => number {
      return (id) => toPercent(state.pins[id] ?? PAPER_MIN, state.width);
    },
    fit(state): Fit {
      const spec = SCREENS[state.screen];
      const side = spec.side === null ? 0 : this.px[spec.side];
      const extra = state.inner === null ? 0 : this.px[state.inner] + HANDLE;
      return fitted(state.width, side, this.px.agent, spec.yields ? ICON : 0, extra);
    },
    tier(): Tier {
      return this.fit.tier;
    },
    yielded(): boolean {
      return this.fit.yielded;
    },
  },
  actions: {
    setWidth(width: number): void {
      if (width !== this.width) this.pins = {};
      this.width = width;
    },
    setScreen(screen: Screen): void {
      this.screen = screen;
    },
    setInner(pane: SidePane | null): void {
      this.inner = pane;
    },
    // Reka snaps a pane below its minimum to the strip; halfway is its own rule, and it leaves
    // room for the float error its px conversion adds (40.00000000032 for a 40px strip).
    resize(pane: SidePane, px: number): void {
      const collapsed = px < (foldedWidth(pane) + MINIMUMS[pane]) / 2;
      if (collapsed !== this.collapsed[pane]) this.setCollapsed(pane, collapsed);
      if (collapsed) return;
      this.widths[pane] = Math.round(px);
      writeItem(local(), paneKey(pane), String(this.widths[pane]));
    },
    pin(pins: Record<string, number>): void {
      this.pins = pins;
    },
    unpin(): void {
      this.pins = {};
    },
    setCollapsed(pane: SidePane, collapsed: boolean): void {
      const key = collapsedKey(pane, this.screen);
      this.folds[key] = collapsed;
      writeItem(local(), key, String(collapsed));
    },
  },
});
