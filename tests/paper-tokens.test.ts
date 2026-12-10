import assert from "node:assert/strict";
import { test } from "node:test";

import { parseColor, planSync, sameValue, toPaperValue, type LiveToken, type PaperToken } from "../scripts/paper-tokens.ts";

test("colors match across Paper's rewrites and differ when the color changes", () => {
  assert.ok(sameValue("color", "hsla(47, 100%, 65%, 0.35)", "hsl(47 100% 65% / 35%)"));
  assert.ok(sameValue("color", "hsl(140, 60%, 99%)", "hsl(140 59.9% 99%)"));
  assert.ok(sameValue("color", "hsl(0, 0%, 93.0%)", "hsl(0 0% 93%)"));
  assert.ok(sameValue("color", "#FDCE45", "rgb(253, 206, 69)"));
  assert.ok(!sameValue("color", "hsl(0, 0%, 93.0%)", "hsl(0 0% 90%)"));
  assert.ok(!sameValue("color", "hsla(0, 0%, 0%, 0.565)", "hsl(0 0% 0% / 43.9%)"));
  assert.deepEqual(parseColor("#fff"), [255, 255, 255, 1]);
  assert.equal(parseColor("not-a-color"), null);
});

test("fonts, line heights and sizes compare by meaning", () => {
  assert.ok(sameValue("fontFamily", "Berkeley Mono Variable", '"Berkeley Mono Variable"'));
  assert.ok(!sameValue("fontFamily", "GT America", '"Berkeley Mono Variable"'));
  assert.ok(sameValue("lineHeight", "1.1", "110.00000000000001%"));
  assert.ok(!sameValue("lineHeight", "1.25", "110%"));
  assert.ok(sameValue("fontSize", "0.75rem", "0.75rem"));
  assert.ok(!sameValue("fontSize", "0.75rem", "12px"));
  assert.ok(sameValue("fontWeight", "700", 700));
  assert.ok(sameValue("letterSpacing", "0", "0px"));
  assert.ok(!sameValue("letterSpacing", "0.02em", "0px"));
});

test("planSync creates, updates, flags stale managed tokens and type changes", () => {
  const want: PaperToken[] = [
    { type: "color", name: "--color-text", value: "hsl(0, 0%, 93.0%)" },
    { type: "color", name: "--color-new", value: "#000" },
    { type: "radius", name: "--radius-lg", value: "10px" },
    { type: "fontSize", name: "--text-xs", value: "0.75rem" },
  ];
  const live: LiveToken[] = [
    { type: "color", name: "--color-text", value: "hsl(0 0% 93%)" },
    { type: "radius", name: "--radius-lg", value: "8px" },
    { type: "color", name: "--text-xs", value: "#fff" },
    { type: "color", name: "--color-gone", value: "#fff" },
    { type: "color", name: "--brand-local", value: "#fff" },
  ];
  const plan = planSync(want, live);
  assert.deepEqual(plan.create.map((t) => t.name), ["--color-new"]);
  assert.deepEqual(plan.update.map((t) => t.name), ["--radius-lg"]);
  assert.deepEqual(plan.stale.map((t) => t.name), ["--color-gone"]);
  assert.deepEqual(plan.retyped.map((t) => t.want.name), ["--text-xs"]);
});

test("planSync of a payload against itself is empty", () => {
  const want: PaperToken[] = [{ type: "color", name: "--color-text", value: "hsl(0, 0%, 93.0%)" }];
  const plan = planSync(want, want);
  assert.equal(plan.create.length + plan.update.length + plan.stale.length + plan.retyped.length, 0);
});

test("rem sizes become px at the 16px root, since Paper's rem is 12px", () => {
  assert.equal(toPaperValue("fontSize", "0.875rem"), "14px");
  assert.equal(toPaperValue("fontSize", "6rem"), "96px");
  assert.equal(toPaperValue("letterSpacing", "-0.02em"), "-0.02em");
  assert.equal(toPaperValue("radius", "6px"), "6px");
  assert.equal(toPaperValue("color", "hsl(0, 0%, 8.5%)"), "hsl(0, 0%, 8.5%)");
});
