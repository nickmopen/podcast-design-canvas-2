"use strict";

// Preset visual style model for Podcast Design Canvas (#3 — style selection step).
//
// Defines the catalogue of visual presets a creator picks from after episode setup,
// plus the options (pacing, aspect ratio, name bars, role tags) they can adjust per
// preset. Deliberately DOM-free so the same rules run in the browser and in node tests.
(function (global) {
  // The four distinct visual styles a creator can choose from. Each has a layout key
  // that drives the frame arrangement, a colour palette for the preview, and sensible
  // defaults for pacing and display options.
  const PRESETS = [
    {
      id: "clean-split",
      name: "Clean Split",
      tagline: "Side-by-side speakers with balanced frames. Great for two-person conversations.",
      layoutKey: "split",
      colors: { bg: "#f4f4ef", frame: "#d0d0c8", accent: "#2b2b2b" },
      defaultOptions: {
        pacing: "standard",
        showNameBars: true,
        showRoleTags: false,
        aspectRatio: "16:9",
      },
    },
    {
      id: "bold-showcase",
      name: "Bold Showcase",
      tagline: "One speaker dominates the frame with guests in a compact sidebar.",
      layoutKey: "showcase",
      colors: { bg: "#0f0f14", frame: "#1e1e2a", accent: "#6c4cff" },
      defaultOptions: {
        pacing: "punchy",
        showNameBars: true,
        showRoleTags: true,
        aspectRatio: "16:9",
      },
    },
    {
      id: "open-grid",
      name: "Open Grid",
      tagline: "All speakers in an equal grid. Great for panels and roundtables.",
      layoutKey: "grid",
      colors: { bg: "#1a1a2e", frame: "#16213e", accent: "#e94560" },
      defaultOptions: {
        pacing: "standard",
        showNameBars: true,
        showRoleTags: false,
        aspectRatio: "16:9",
      },
    },
    {
      id: "solo-focus",
      name: "Solo Focus",
      tagline: "One speaker fills the frame at a time. Best for interview-style episodes.",
      layoutKey: "solo",
      colors: { bg: "#0d1b2a", frame: "#1b2838", accent: "#f4a261" },
      defaultOptions: {
        pacing: "relaxed",
        showNameBars: false,
        showRoleTags: true,
        aspectRatio: "16:9",
      },
    },
  ];

  // Pacing options that control how quickly the edit moves. Presented as creator-friendly
  // quality choices rather than technical settings.
  const PACING_OPTIONS = [
    { key: "relaxed", label: "Relaxed", hint: "Longer holds, gentle transitions — let the conversation breathe." },
    { key: "standard", label: "Standard", hint: "Balanced cuts and pacing that suits most long-form episodes." },
    { key: "punchy", label: "Punchy", hint: "Tighter timing and faster cuts to keep long episodes moving." },
  ];

  // Aspect ratios for export. The default is widescreen for long-form podcast video.
  const ASPECT_RATIO_OPTIONS = [
    { key: "16:9", label: "Widescreen (16:9)", hint: "Standard for YouTube and desktop." },
    { key: "9:16", label: "Vertical (9:16)", hint: "Optimized for Reels and TikTok." },
    { key: "1:1", label: "Square (1:1)", hint: "Works across most social feeds." },
  ];

  function getPresets() {
    return PRESETS.slice();
  }

  function getPreset(id) {
    return PRESETS.find((p) => p.id === id) || null;
  }

  // A fresh style selection with no preset chosen yet.
  function createStyleSelection() {
    return {
      presetId: "",
      pacing: "",
      showNameBars: true,
      showRoleTags: false,
      aspectRatio: "16:9",
    };
  }

  // Apply a preset's defaults onto the selection so the options panel reflects the
  // preset's intended starting point. The creator can still adjust from there.
  function selectPreset(selection, presetId) {
    const preset = getPreset(presetId);
    if (!preset) {
      return Object.assign({}, selection, { presetId });
    }
    return {
      presetId: preset.id,
      pacing: preset.defaultOptions.pacing,
      showNameBars: preset.defaultOptions.showNameBars,
      showRoleTags: preset.defaultOptions.showRoleTags,
      aspectRatio: preset.defaultOptions.aspectRatio,
    };
  }

  function validateStyleSelection(selection) {
    const sel = (selection && typeof selection === "object") ? selection : {};
    const errors = {};
    const messages = [];

    function fail(key, msg) {
      if (!errors[key]) {
        errors[key] = msg;
        messages.push(msg);
      }
    }

    if (!sel.presetId) {
      fail("presetId", "Choose a visual style before continuing.");
    }

    if (sel.presetId && !getPreset(sel.presetId)) {
      fail("presetId", "That style is not recognised. Choose one from the options shown.");
    }

    return { ok: messages.length === 0, errors, messages };
  }

  // Merge a validated style selection into an episode summary so the workspace screen
  // and any downstream steps have a single object describing both the episode and its
  // chosen visual style.
  function summarizeWithStyle(episodeSummary, styleSelection) {
    const sel = (styleSelection && typeof styleSelection === "object") ? styleSelection : {};
    const preset = getPreset(sel.presetId || "");
    return Object.assign({}, episodeSummary, {
      style: {
        presetId: sel.presetId || "",
        presetName: preset ? preset.name : "",
        layoutKey: preset ? preset.layoutKey : "",
        pacing: sel.pacing || "",
        showNameBars: Boolean(sel.showNameBars),
        showRoleTags: Boolean(sel.showRoleTags),
        aspectRatio: sel.aspectRatio || "16:9",
      },
    });
  }

  const api = {
    PRESETS,
    PACING_OPTIONS,
    ASPECT_RATIO_OPTIONS,
    getPresets,
    getPreset,
    createStyleSelection,
    selectPreset,
    validateStyleSelection,
    summarizeWithStyle,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
    return;
  }

  global.PdcPresetStyles = api;
}(typeof window !== "undefined" ? window : globalThis));
