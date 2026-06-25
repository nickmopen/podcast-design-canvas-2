"use strict";

// Show identity smoke suite for Podcast Design Canvas (#57).
// Guards capturing a show's identity (host/social, layout/style, brand kit, template) from
// a completed episode, and starting a new episode prefilled from that saved identity — while
// preserving the generic (no-show) path.
// Run with: `node tests/show-identity.test.js`.

const assert = require("assert");
const setup = require("../app/episode-setup.js");
const style = require("../app/episode-style.js");
const SL = require("../app/show-library.js");
const ID = require("../app/show-identity.js");

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  ok ${name}`);
}

function episodeWithSocial() {
  const draft = setup.createDraft();
  draft.episodeName = "Founders Unfiltered #7";
  draft.sourceMode = "upload";
  const host = Object.assign(setup.createSpeaker("Host"), { name: "Sam Rivera", fileName: "sam.mp4" });
  host.social.twitter = "https://twitter.com/samrivera";
  const guest = Object.assign(setup.createSpeaker("Guest 1"), { name: "Dana Kim", fileName: "dana.mp4" });
  draft.speakers = [host, guest];
  return setup.summarize(draft);
}

test("captureIdentity records host/social, layout/style, brand kit, and template", () => {
  const episode = episodeWithSocial();
  const selection = style.createSelection();
  selection.presetId = "panel-grid";
  selection.layout = "grid";
  const identity = ID.captureIdentity(episode, selection, {
    presetName: "Panel Grid",
    brandKit: { colors: { accent: "#ff0066" } },
    templateId: "tpl-1",
    templateName: "Founders Format",
  });
  assert.strictEqual(identity.defaultSpeakers.length, 2);
  assert.strictEqual(identity.defaultSpeakers[0].role, "Host");
  assert.strictEqual(identity.defaultSpeakers[0].name, "Sam Rivera");
  assert.ok(identity.defaultSpeakers[0].social.length >= 1, "social context captured");
  assert.strictEqual(identity.styleSelection.presetId, "panel-grid");
  assert.strictEqual(identity.styleSelection.layout, "grid");
  assert.strictEqual(identity.presetName, "Panel Grid");
  assert.strictEqual(identity.templateId, "tpl-1");
  assert.ok(identity.brandKit);
});

test("hasIdentity is false for a brand-new show and true once captured", () => {
  assert.strictEqual(ID.hasIdentity(SL.createShow("Fresh Show", {})), false);
  const withId = Object.assign(SL.createShow("Founders", {}), { presetName: "Panel Grid" });
  assert.strictEqual(ID.hasIdentity(withId), true);
});

test("buildEpisodeDraft prefills speakers, social, style, brand kit, and template from a show", () => {
  const episode = episodeWithSocial();
  const selection = style.createSelection();
  selection.presetId = "panel-grid";
  selection.layout = "grid";
  const identity = ID.captureIdentity(episode, selection, {
    presetName: "Panel Grid",
    brandKit: { colors: { accent: "#ff0066" } },
    templateId: "tpl-1",
    templateName: "Founders Format",
  });
  const show = Object.assign(SL.createShow("Founders Unfiltered", {}), identity);

  const prefill = ID.buildEpisodeDraft(show, "Episode 8");
  assert.strictEqual(prefill.episodeName, "Episode 8");
  assert.strictEqual(prefill.showName, "Founders Unfiltered");
  assert.deepStrictEqual(prefill.speakers.map((s) => s.role), ["Host", "Guest 1"]);
  assert.strictEqual(prefill.speakers[0].name, "Sam Rivera");
  assert.ok(prefill.speakers[0].social.length >= 1, "social carried into the new episode");
  assert.strictEqual(prefill.styleSelection.presetId, "panel-grid");
  assert.strictEqual(prefill.styleSelection.layout, "grid");
  assert.ok(prefill.brandKit, "brand kit carried");
  assert.strictEqual(prefill.templateId, "tpl-1");
  assert.strictEqual(prefill.fromShowIdentity, true);
});

test("buildEpisodeDraft names the episode after the show when unlabeled", () => {
  const show = Object.assign(SL.createShow("The Build Show", {}), { presetName: "Split Stage" });
  const prefill = ID.buildEpisodeDraft(show, "");
  assert.ok(prefill.episodeName.indexOf("The Build Show") === 0);
});

test("buildEpisodeDraft preserves the generic path for a show with no identity", () => {
  const show = SL.createShow("Blank Show", {});
  const prefill = ID.buildEpisodeDraft(show, "Episode 1");
  assert.deepStrictEqual(prefill.speakers, []);
  assert.strictEqual(prefill.brandKit, null);
  assert.strictEqual(prefill.fromShowIdentity, false);
});

test("buildEpisodeDraft is safe for a missing show", () => {
  const prefill = ID.buildEpisodeDraft(null, "");
  assert.strictEqual(prefill.episodeName, "New episode");
  assert.deepStrictEqual(prefill.speakers, []);
});

test("summarizeIdentity describes the saved identity", () => {
  const episode = episodeWithSocial();
  const identity = ID.captureIdentity(episode, style.createSelection(), { presetName: "Panel Grid", templateName: "Founders Format" });
  const show = Object.assign(SL.createShow("Founders Unfiltered", {}), identity);
  const s = ID.summarizeIdentity(show);
  assert.strictEqual(s.hasIdentity, true);
  assert.ok(s.line.includes("host Sam Rivera"));
  assert.ok(s.line.includes("Panel Grid"));
});

// End-to-end: capture identity on episode 1, persist on the show, prefill episode 2.
test("ACCEPTANCE: start an episode from a saved show identity", () => {
  SL._resetCounters();
  let lib = SL.createLibrary();
  lib = SL.addShow(lib, SL.createShow("Founders Unfiltered", {}));
  const showId = SL.listShows(lib)[0].id;

  // Episode 1 sets the identity.
  const episode = episodeWithSocial();
  const selection = style.createSelection();
  selection.presetId = "studio-spotlight";
  selection.layout = "spotlight";
  const identity = ID.captureIdentity(episode, selection, {
    presetName: "Studio Spotlight",
    brandKit: { colors: { accent: "#f4a261" } },
    templateId: "tpl-f",
    templateName: "Founders Format",
  });
  lib = SL.updateShow(lib, showId, identity);

  // Persisted across a serialize round-trip (like reopening the app).
  lib = SL.deserializeLibrary(SL.serializeLibrary(lib));
  const show = SL.getShow(lib, showId);
  assert.strictEqual(ID.hasIdentity(show), true);

  // Episode 2 starts prefilled from the saved identity.
  const prefill = ID.buildEpisodeDraft(show, "Episode 2");
  assert.deepStrictEqual(prefill.speakers.map((s) => s.name), ["Sam Rivera", "Dana Kim"]);
  assert.strictEqual(prefill.speakers[0].social.length >= 1, true);
  assert.strictEqual(prefill.styleSelection.presetId, "studio-spotlight");
  assert.strictEqual(prefill.styleSelection.layout, "spotlight");
  assert.ok(prefill.brandKit);
  assert.strictEqual(prefill.templateName, "Founders Format");

  // And the prefill seeds a valid episode-setup draft (still editable).
  const draft = setup.createDraft();
  draft.episodeName = prefill.episodeName;
  draft.sourceMode = prefill.sourceMode;
  draft.speakers = prefill.speakers.map((s) => Object.assign(setup.createSpeaker(s.role), { name: s.name, fileName: "x.mp4" }));
  assert.strictEqual(setup.validateDraft(draft).ok, true);
});

console.log(`\nshow identity: ${passed} assertions passed`);
