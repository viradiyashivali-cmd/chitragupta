import { describe, expect, it } from "vitest";

import { action, ACTIONS, actionsAt, unavailable } from "@/actions/actions";
import { gateLines, outlineLines, synthesisLines } from "@/actions/lines";
import type { DossierOutlinePayload } from "@/api/generated/draft/dossier/outline";
import type { GatePayload } from "@/api/generated/draft/gate";
import type { SynthesisPayload } from "@/api/generated/review/synthesis";
import { foldedWidth, ICON, STRIP } from "@/layout/sizes";
import { fit, fitted } from "@/layout/tiers";
import { STAGE_MARKS, stageName, TASK_MARKS } from "@/steps/marks";

import { DRAFT, GATE, KEY, OUTLINE, stepsEntry, SYNTHESIS } from "./steps-data";

describe("fitted", () => {
  it.each([
    [1440, { tier: "wide", yielded: false }],
    [1024, { tier: "medium", yielded: true }],
    [820, { tier: "narrow", yielded: false }],
  ])("lays a yielding rail out at %ipx", (width, expected) => {
    expect(fitted(width, 280, 380, ICON)).toEqual(expected);
  });

  it("puts the rail in its icon form before the Outline step drops a tier", () => {
    expect(fitted(1200, 280, 380, ICON, 260)).toEqual({ tier: "wide", yielded: true });
    expect(fitted(1280, 280, 380, ICON, 260)).toEqual({ tier: "wide", yielded: true });
    expect(fitted(1440, 280, 380, ICON, 260)).toEqual({ tier: "wide", yielded: false });
    expect(fitted(1200, 280, 700, ICON)).toEqual({ tier: "wide", yielded: true });
    expect(fitted(1100, 280, 380, ICON, 260)).toEqual({ tier: "medium", yielded: true });
  });

  it("never yields a pane that does not, as before", () => {
    expect(fitted(1200, 280, 700)).toEqual({ tier: "medium", yielded: false });
    expect(fit(1440, 260, 380)).toBe("wide");
  });

  it("folds the rail and the subway to their icon form, every other pane to the strip", () => {
    expect([foldedWidth("rail"), foldedWidth("subway"), foldedWidth("corpus")]).toEqual([ICON, ICON, STRIP]);
  });
});

describe("marks", () => {
  it("says every state in words beside an icon", () => {
    for (const mark of [...Object.values(TASK_MARKS), ...Object.values(STAGE_MARKS)]) {
      expect(mark.icon).not.toBe("");
      expect(mark.words).toMatch(/^[a-z ]+$/);
    }
    expect(TASK_MARKS.unrecorded.words).toBe("not recorded by any file");
  });

  it("names a stage with its number, label and state", () => {
    expect(stageName(stepsEntry().stages[3]!, 3)).toBe("4. Draft, current");
  });
});

describe("actions", () => {
  it("holds every read and write the screens draw, each write unavailable until it is ready", () => {
    expect(ACTIONS.filter((found) => found.kind === "write").map((found) => found.label)).toEqual([
      "Snapshot",
      "Render",
      "Redline",
      "Rerun agenda",
      "Accept finding",
      "Sign the outline",
      "Accept chapter",
      "Assemble",
    ]);
    expect(ACTIONS.filter(unavailable).every((found) => found.kind === "write")).toBe(true);
    expect(unavailable(action("status"))).toBe(false);
    expect(unavailable({ ...action("render"), ready: true })).toBe(false);
  });

  it("draws each stage's and stop's own actions", () => {
    expect(actionsAt("check").map((found) => found.id)).toEqual(["status", "gate", "show-agenda", "synthesis", "snapshot", "rerun-agenda"]);
    expect(actionsAt("output").map((found) => found.id)).toEqual(["status", "snapshot", "render", "redline"]);
    expect(actionsAt("signoff_1").map((found) => found.id)).toEqual(["status", "spec-status", "show-outline", "sign-outline"]);
  });
});

describe("lines", () => {
  it("says a gate's verdict and each key it fails on", () => {
    expect(gateLines(GATE as GatePayload)).toEqual([`${DRAFT}: OK, 4 citations.`]);
    const failing = { ...GATE, problem: "No ledger.", files: [{ ...GATE.files[0]!, ok: false, unknown: [{ line: 3, citekey: KEY, status: "no_pdf" }, { line: 4, citekey: KEY, status: null }] }] };
    expect(gateLines(failing as GatePayload)).toEqual(["No ledger.", `${DRAFT}: FAIL.`, `Line 3: ${KEY} (no_pdf)`, `Line 4: ${KEY}`]);
  });

  it("says an outline's problems, or that it passes", () => {
    expect(outlineLines(OUTLINE as DossierOutlinePayload)).toEqual(["One: no queries"]);
    expect(outlineLines({ ...OUTLINE, problems: [] } as DossierOutlinePayload)).toEqual(["content/dossiers/x/outline.md: OK, 0 sections."]);
  });

  it("says a synthesis's counts and findings", () => {
    expect(synthesisLines(SYNTHESIS as SynthesisPayload)).toEqual([
      "5 units (paragraph): 1 uncited, 2 on one source, 2 on several.",
      "Line 7: single_key_run",
    ]);
  });
});
