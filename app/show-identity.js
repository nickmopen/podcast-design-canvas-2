"use strict";

// Show identity model for Podcast Design Canvas (#57).
//
// Connects the show library to repeat production: it captures a show's established identity
// (host/social context, preferred layout/style, brand kit, and saved template) from a
// completed episode, and builds a fully prefilled new-episode draft from a saved show so the
// next episode starts from that identity instead of generic defaults — while still allowing
// edits and preserving the generic (no-show) path. DOM-free so the screen and tests agree.
(function (global) {
  function trim(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  // Capture the reusable identity from a set-up episode so the show "remembers" it.
  // Returns a patch suitable for show-library.updateShow(showId, patch).
  //   episodeSummary — from PdcEpisodeSetup.summarize()
  //   styleSelection — { presetId, layout, pacing }
  //   options        — { presetName, brandKit, templateId, templateName }
  function captureIdentity(episodeSummary, styleSelection, options) {
    const episode = episodeSummary || {};
    const sel = styleSelection || {};
    const opts = options || {};
    const speakers = Array.isArray(episode.speakers) ? episode.speakers : [];
    return {
      defaultSpeakers: speakers.map((s) => ({
        role: trim(s.role) || "Speaker",
        name: trim(s.name),
        social: Array.isArray(s.social) ? clone(s.social) : [],
      })),
      styleSelection: {
        presetId: sel.presetId || "",
        layout: sel.layout || "auto",
        pacing: sel.pacing || "balanced",
      },
      presetName: opts.presetName || "",
      brandKit: opts.brandKit ? clone(opts.brandKit) : null,
      templateId: opts.templateId || "",
      templateName: opts.templateName || "",
    };
  }

  // Does this show carry a remembered identity worth prefilling?
  function hasIdentity(show) {
    const s = show || {};
    return Boolean(
      (Array.isArray(s.defaultSpeakers) && s.defaultSpeakers.length) ||
      s.brandKit ||
      s.templateId ||
      s.presetName ||
      (s.styleSelection && s.styleSelection.presetId),
    );
  }

  // Build a complete prefilled new-episode draft from a saved show. Everything is optional:
  // a show with no remembered identity yields a minimal draft (generic path preserved).
  function buildEpisodeDraft(show, episodeLabel) {
    const s = show || {};
    const speakers = Array.isArray(s.defaultSpeakers) ? s.defaultSpeakers : [];
    const sel = s.styleSelection || {};
    const name = trim(episodeLabel) || (s.name ? `${s.name} — new episode` : "New episode");
    return {
      episodeName: name,
      showId: s.id || "",
      showName: s.name || "",
      sourceMode: "upload",
      speakers: speakers.map((sp) => ({
        role: trim(sp.role) || "Speaker",
        name: trim(sp.name),
        social: Array.isArray(sp.social) ? clone(sp.social) : [],
      })),
      styleSelection: {
        presetId: sel.presetId || "",
        layout: sel.layout || "auto",
        pacing: sel.pacing || "balanced",
      },
      presetName: s.presetName || "",
      brandKit: s.brandKit ? clone(s.brandKit) : null,
      templateId: s.templateId || "",
      templateName: s.templateName || "",
      fromShowIdentity: hasIdentity(s),
    };
  }

  function summarizeIdentity(show) {
    const s = show || {};
    const speakers = Array.isArray(s.defaultSpeakers) ? s.defaultSpeakers : [];
    const bits = [];
    if (speakers.length) {
      const host = speakers.find((sp) => /host/i.test(sp.role || "")) || speakers[0];
      bits.push(`${speakers.length} speaker${speakers.length === 1 ? "" : "s"}${host && host.name ? ` (host ${host.name})` : ""}`);
    }
    if (s.presetName) bits.push(s.presetName);
    if (s.templateName) bits.push(`template “${s.templateName}”`);
    if (s.brandKit) bits.push("brand kit");
    return {
      hasIdentity: hasIdentity(s),
      speakerCount: speakers.length,
      line: bits.length ? bits.join(" · ") : "No saved identity yet — this episode will set it.",
    };
  }

  const api = {
    captureIdentity,
    hasIdentity,
    buildEpisodeDraft,
    summarizeIdentity,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    return;
  }

  global.PdcShowIdentity = api;
}(typeof window !== "undefined" ? window : globalThis));
