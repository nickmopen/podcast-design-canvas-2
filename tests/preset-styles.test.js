"use strict";

// Style selection smoke suite for Podcast Design Canvas (#3 — preset style selection).
// Covers the model rules the preset-selection screen uses. Run with: node tests/preset-styles.test.js

const assert = require("assert");
const setup = require("../app/episode-setup.js");
const PS = require("../app/preset-styles.js");

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  ok ${name}`);
}

// ---- Preset catalogue -------------------------------------------------------

test("at least three distinct presets are defined", () => {
  const presets = PS.getPresets();
  assert.ok(presets.length >= 3, `expected ≥ 3 presets, got ${presets.length}`);
});

test("each preset has the required fields", () => {
  PS.getPresets().forEach((p) => {
    assert.ok(p.id, `preset missing id`);
    assert.ok(p.name, `preset '${p.id}' missing name`);
    assert.ok(p.tagline, `preset '${p.id}' missing tagline`);
    assert.ok(p.layoutKey, `preset '${p.id}' missing layoutKey`);
    assert.ok(p.defaultOptions, `preset '${p.id}' missing defaultOptions`);
    assert.ok(p.defaultOptions.pacing, `preset '${p.id}' missing default pacing`);
    assert.ok(p.defaultOptions.aspectRatio, `preset '${p.id}' missing default aspectRatio`);
  });
});

test("all four layout keys are represented", () => {
  const keys = PS.getPresets().map((p) => p.layoutKey);
  ["split", "showcase", "grid", "solo"].forEach((k) => {
    assert.ok(keys.includes(k), `missing layout key '${k}'`);
  });
});

test("getPreset returns the right preset by id", () => {
  const p = PS.getPreset("clean-split");
  assert.ok(p, "expected to find clean-split");
  assert.strictEqual(p.name, "Clean Split");
});

test("getPreset returns null for an unknown id", () => {
  assert.strictEqual(PS.getPreset("not-a-real-preset"), null);
});

// ---- Pacing & aspect ratio options ------------------------------------------

test("at least three pacing options are defined", () => {
  assert.ok(PS.PACING_OPTIONS.length >= 3);
  PS.PACING_OPTIONS.forEach((o) => {
    assert.ok(o.key, "pacing option missing key");
    assert.ok(o.label, "pacing option missing label");
    assert.ok(o.hint, "pacing option missing hint");
  });
});

test("at least two aspect ratio options are defined", () => {
  assert.ok(PS.ASPECT_RATIO_OPTIONS.length >= 2);
  PS.ASPECT_RATIO_OPTIONS.forEach((o) => {
    assert.ok(o.key, "aspect ratio option missing key");
    assert.ok(o.label, "aspect ratio option missing label");
  });
});

// ---- createStyleSelection / selectPreset ------------------------------------

test("a fresh style selection has no preset chosen", () => {
  const sel = PS.createStyleSelection();
  assert.strictEqual(sel.presetId, "");
  assert.ok("pacing" in sel, "expected pacing key");
  assert.ok("showNameBars" in sel, "expected showNameBars key");
  assert.ok("showRoleTags" in sel, "expected showRoleTags key");
  assert.ok("aspectRatio" in sel, "expected aspectRatio key");
});

test("selectPreset loads the preset's default options", () => {
  const sel = PS.selectPreset(PS.createStyleSelection(), "bold-showcase");
  assert.strictEqual(sel.presetId, "bold-showcase");
  assert.strictEqual(sel.pacing, "punchy");
  assert.strictEqual(sel.showRoleTags, true);
  assert.strictEqual(sel.aspectRatio, "16:9");
});

test("selectPreset preserves the selection object structure", () => {
  const sel = PS.selectPreset(PS.createStyleSelection(), "open-grid");
  assert.ok("showNameBars" in sel);
  assert.ok("showRoleTags" in sel);
  assert.ok("aspectRatio" in sel);
});

test("selectPreset does not mutate the input selection", () => {
  const original = PS.createStyleSelection();
  const result = PS.selectPreset(original, "solo-focus");
  assert.strictEqual(original.presetId, "", "original should be unchanged");
  assert.strictEqual(result.presetId, "solo-focus");
});

// ---- validateStyleSelection -------------------------------------------------

test("validation fails when no preset is chosen", () => {
  const result = PS.validateStyleSelection(PS.createStyleSelection());
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.presetId, "expected a presetId error");
  assert.ok(/visual style/i.test(result.errors.presetId));
});

test("validation passes when a valid preset is chosen", () => {
  const sel = PS.selectPreset(PS.createStyleSelection(), "clean-split");
  const result = PS.validateStyleSelection(sel);
  assert.strictEqual(result.ok, true, JSON.stringify(result.errors));
  assert.strictEqual(result.messages.length, 0);
});

test("validation fails for an unrecognised preset id", () => {
  const sel = Object.assign(PS.createStyleSelection(), { presetId: "not-a-preset" });
  const result = PS.validateStyleSelection(sel);
  assert.strictEqual(result.ok, false);
  assert.ok(result.errors.presetId);
});

test("validation handles a null or missing selection gracefully", () => {
  assert.strictEqual(PS.validateStyleSelection(null).ok, false);
  assert.strictEqual(PS.validateStyleSelection(undefined).ok, false);
  assert.strictEqual(PS.validateStyleSelection({}).ok, false);
});

// ---- summarizeWithStyle -----------------------------------------------------

test("summarizeWithStyle merges style into episode summary", () => {
  const draft = setup.createDraft();
  draft.episodeName = "Style Test Episode";
  draft.riversideLink = "https://riverside.fm/studio/test";
  draft.speakers[0].name = "Alex";
  draft.speakers[1].name = "Blake";
  draft.speakers[2].name = "Casey";
  const episodeSummary = setup.summarize(draft);

  const sel = PS.selectPreset(PS.createStyleSelection(), "clean-split");
  const full = PS.summarizeWithStyle(episodeSummary, sel);

  // Original episode fields survive
  assert.strictEqual(full.episodeName, "Style Test Episode");
  assert.strictEqual(full.speakerCount, 3);

  // Style fields are present
  assert.ok(full.style, "expected a style object");
  assert.strictEqual(full.style.presetId, "clean-split");
  assert.strictEqual(full.style.presetName, "Clean Split");
  assert.strictEqual(full.style.layoutKey, "split");
  assert.strictEqual(full.style.pacing, "standard");
  assert.ok("showNameBars" in full.style);
  assert.ok("showRoleTags" in full.style);
  assert.ok("aspectRatio" in full.style);
});

test("summarizeWithStyle does not mutate the episode summary", () => {
  const draft = setup.createDraft();
  draft.episodeName = "Mutability Check";
  draft.riversideLink = "https://example.com/ep";
  draft.speakers.forEach((s, i) => { s.name = `Speaker ${i + 1}`; });
  const summary = setup.summarize(draft);
  PS.summarizeWithStyle(summary, PS.selectPreset(PS.createStyleSelection(), "open-grid"));
  assert.ok(!summary.style, "original summary should not gain a style property");
});

// ---- End-to-end acceptance walkthrough --------------------------------------

test("ACCEPTANCE: creator completes episode setup then selects and applies a visual style", () => {
  // 1. Complete episode setup (same as issue #1's acceptance test).
  const draft = setup.createDraft();
  draft.episodeName = "Deep Work Daily #42";
  draft.sourceMode = "upload";
  draft.speakers = [
    Object.assign(setup.createSpeaker("Host"), { name: "Jordan Reeves", fileName: "jordan.mp4" }),
    Object.assign(setup.createSpeaker("Guest 1"), { name: "Sam Park", fileName: "sam.mp4" }),
    Object.assign(setup.createSpeaker("Guest 2"), { name: "Lee Nakamura", fileName: "lee.mp4" }),
  ];
  draft.speakers[0].social.website = "https://jordanreeves.fm";

  const setupResult = setup.validateDraft(draft);
  assert.strictEqual(setupResult.ok, true, JSON.stringify(setupResult.errors));
  const episodeSummary = setup.summarize(draft);
  assert.strictEqual(episodeSummary.speakerCount, 3);

  // 2. View at least three clearly different presets.
  const presets = PS.getPresets();
  assert.ok(presets.length >= 3, "at least three presets must be available");
  const layoutKeys = new Set(presets.map((p) => p.layoutKey));
  assert.ok(layoutKeys.size >= 3, "at least three visually distinct layouts must exist");

  // 3. Select a preset — preview updates (represented by selectPreset returning new state).
  let styleSelection = PS.createStyleSelection();
  styleSelection = PS.selectPreset(styleSelection, "bold-showcase");
  assert.strictEqual(styleSelection.presetId, "bold-showcase");

  // 4. Adjust layout and pacing options.
  styleSelection = Object.assign({}, styleSelection, { pacing: "standard", showNameBars: true, aspectRatio: "9:16" });
  assert.strictEqual(styleSelection.pacing, "standard");
  assert.strictEqual(styleSelection.aspectRatio, "9:16");

  // 5. Continue — style is applied and visible in the episode plan.
  const styleResult = PS.validateStyleSelection(styleSelection);
  assert.strictEqual(styleResult.ok, true, JSON.stringify(styleResult.errors));

  const fullSummary = PS.summarizeWithStyle(episodeSummary, styleSelection);
  assert.strictEqual(fullSummary.episodeName, "Deep Work Daily #42");
  assert.strictEqual(fullSummary.style.presetName, "Bold Showcase");
  assert.strictEqual(fullSummary.style.layoutKey, "showcase");
  assert.strictEqual(fullSummary.style.pacing, "standard");
  assert.strictEqual(fullSummary.style.aspectRatio, "9:16");
  assert.strictEqual(fullSummary.style.showNameBars, true);
  assert.deepStrictEqual(fullSummary.roles, ["Host", "Guest 1", "Guest 2"]);
});

console.log(`\npreset styles: ${passed} assertions passed`);
