"use strict";

// Browser wiring for the preset style selection step (#3). Renders the style-picker
// screen between episode setup and the workspace. Registered as PdcPresetStylesUI so
// episode-setup.ui.js can call it without a hard dependency.
(function (global) {
  const PS = global.PdcPresetStyles;
  if (!PS) {
    return;
  }

  // Static SVG thumbnails — each represents the layout arrangement of that preset.
  const THUMBNAILS = {
    split: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 135" class="preset-thumbnail" aria-hidden="true"><rect width="240" height="135" fill="#f4f4ef"/><rect x="6" y="6" width="110" height="86" rx="5" fill="#d0d0c8"/><rect x="124" y="6" width="110" height="86" rx="5" fill="#d0d0c8"/><rect x="6" y="96" width="110" height="16" rx="3" fill="#2b2b2b" fill-opacity="0.65"/><rect x="124" y="96" width="110" height="16" rx="3" fill="#2b2b2b" fill-opacity="0.65"/></svg>',
    showcase: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 135" class="preset-thumbnail" aria-hidden="true"><rect width="240" height="135" fill="#0f0f14"/><rect x="6" y="6" width="162" height="123" rx="5" fill="#1e1e2a"/><rect x="174" y="6" width="60" height="58" rx="4" fill="#1e1e2a"/><rect x="174" y="71" width="60" height="58" rx="4" fill="#1e1e2a"/><rect x="6" y="108" width="162" height="21" rx="3" fill="#6c4cff" fill-opacity="0.75"/></svg>',
    grid: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 135" class="preset-thumbnail" aria-hidden="true"><rect width="240" height="135" fill="#1a1a2e"/><rect x="6" y="6" width="72" height="123" rx="5" fill="#16213e"/><rect x="84" y="6" width="72" height="123" rx="5" fill="#16213e"/><rect x="162" y="6" width="72" height="123" rx="5" fill="#16213e"/><rect x="6" y="108" width="72" height="21" rx="3" fill="#e94560" fill-opacity="0.7"/><rect x="84" y="108" width="72" height="21" rx="3" fill="#e94560" fill-opacity="0.7"/><rect x="162" y="108" width="72" height="21" rx="3" fill="#e94560" fill-opacity="0.7"/></svg>',
    solo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 135" class="preset-thumbnail" aria-hidden="true"><rect width="240" height="135" fill="#0d1b2a"/><rect x="6" y="6" width="228" height="100" rx="5" fill="#1b2838"/><rect x="6" y="86" width="228" height="20" fill="#f4a261" fill-opacity="0.85"/><rect x="6" y="112" width="68" height="17" rx="4" fill="#1b2838"/><rect x="80" y="112" width="68" height="17" rx="4" fill="#1b2838"/><rect x="154" y="112" width="68" height="17" rx="4" fill="#1b2838"/></svg>',
  };

  // Tiny DOM helper matching the pattern in episode-setup.ui.js.
  function el(tag, attrs) {
    const node = document.createElement(tag);
    const props = attrs || {};
    Object.keys(props).forEach((key) => {
      const value = props[key];
      if (value == null || value === false) { return; }
      if (key === "class") { node.className = value; }
      else if (key === "for") { node.htmlFor = value; }
      else if (key.indexOf("on") === 0 && typeof value === "function") {
        node.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (value === true) { node.setAttribute(key, ""); }
      else { node.setAttribute(key, value); }
    });
    for (let i = 2; i < arguments.length; i++) {
      appendChild(node, arguments[i]);
    }
    return node;
  }

  function appendChild(node, child) {
    if (child == null || child === false) { return; }
    if (Array.isArray(child)) { child.forEach((c) => appendChild(node, c)); }
    else if (typeof child === "string") { node.appendChild(document.createTextNode(child)); }
    else { node.appendChild(child); }
  }

  function fromHtml(htmlStr) {
    const div = document.createElement("div");
    div.innerHTML = htmlStr;
    return div.firstElementChild;
  }

  function setStepPill(text) {
    const pill = document.getElementById("step-pill");
    if (pill) { pill.textContent = text; }
  }

  // Escape text for safe embedding in SVG content.
  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function clip(str, max) {
    const s = String(str || "");
    return s.length > max ? s.slice(0, max - 1) + "…" : s;
  }

  // Build a live SVG preview that shows how the episode's actual speakers will appear
  // in the chosen layout. Updates whenever the creator changes any option.
  function buildPreviewSvg(preset, styleSelection, speakers) {
    if (!preset) {
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" class="preview-svg"><rect width="320" height="180" fill="#1a1a2e"/><text x="160" y="95" text-anchor="middle" font-size="13" font-family="system-ui,sans-serif" fill="#6668aa">Select a style to see the preview</text></svg>';
    }

    const c = preset.colors;
    const showNames = styleSelection.showNameBars;
    const showRoles = styleSelection.showRoleTags;
    const sp = (speakers || []).slice(0, 4);

    const parts = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" class="preview-svg">',
      `<rect width="320" height="180" fill="${c.bg}"/>`,
    ];

    if (preset.layoutKey === "split") {
      const fw = 147; const gap = 12; const fh = showNames ? 102 : 120; const y0 = 6;
      [0, 1].forEach((i) => {
        const x = 6 + i * (fw + gap);
        const speaker = sp[i] || { name: `Speaker ${i + 1}`, role: PS.PRESETS[0].defaultOptions.pacing };
        parts.push(`<rect x="${x}" y="${y0}" width="${fw}" height="${fh}" rx="5" fill="${c.frame}"/>`);
        if (showNames) {
          const ny = y0 + fh + 3;
          parts.push(`<rect x="${x}" y="${ny}" width="${fw}" height="20" rx="3" fill="${c.accent}" fill-opacity="0.85"/>`);
          parts.push(`<text x="${x + 7}" y="${ny + 14}" font-size="11" font-family="system-ui,sans-serif" fill="#fff" font-weight="600">${esc(clip(speaker.name, 16))}</text>`);
          if (showRoles && speaker.role) {
            parts.push(`<text x="${x + 7}" y="${ny + 30}" font-size="9" font-family="system-ui,sans-serif" fill="${c.accent}" fill-opacity="0.9">${esc(clip(speaker.role, 12))}</text>`);
          }
        }
      });

    } else if (preset.layoutKey === "showcase") {
      const mw = 198; const sw = 106; const mh = 168; const sh = Math.floor((mh - 8) / 2);
      const sx = 6 + mw + 8;
      parts.push(`<rect x="6" y="6" width="${mw}" height="${mh}" rx="5" fill="${c.frame}"/>`);
      parts.push(`<rect x="${sx}" y="6" width="${sw}" height="${sh}" rx="4" fill="${c.frame}"/>`);
      parts.push(`<rect x="${sx}" y="${6 + sh + 8}" width="${sw}" height="${sh}" rx="4" fill="${c.frame}"/>`);
      if (showNames) {
        const speaker0 = sp[0] || { name: "Host", role: "Host" };
        parts.push(`<rect x="6" y="150" width="${mw}" height="24" rx="3" fill="${c.accent}" fill-opacity="0.85"/>`);
        parts.push(`<text x="13" y="166" font-size="12" font-family="system-ui,sans-serif" fill="#fff" font-weight="700">${esc(clip(speaker0.name, 22))}</text>`);
        [1, 2].forEach((i) => {
          const sy2 = i === 1 ? 6 : (6 + sh + 8);
          const speaker = sp[i] || { name: "", role: `Guest ${i}` };
          const ly = sy2 + sh - 20;
          parts.push(`<rect x="${sx}" y="${ly}" width="${sw}" height="18" rx="2" fill="${c.accent}" fill-opacity="0.6"/>`);
          parts.push(`<text x="${sx + 6}" y="${ly + 13}" font-size="9" font-family="system-ui,sans-serif" fill="#fff">${esc(clip(showRoles ? speaker.role : speaker.name, 12))}</text>`);
        });
      }

    } else if (preset.layoutKey === "grid") {
      const count = Math.max(1, sp.length || 3);
      const cols = count <= 2 ? count : Math.ceil(Math.sqrt(count));
      const rows = Math.ceil(count / cols);
      const gp = 6;
      const fw2 = Math.floor((308 - gp * (cols - 1)) / cols);
      const fh2 = Math.floor((168 - gp * (rows - 1)) / rows);
      for (let idx = 0; idx < count; idx++) {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = 6 + col * (fw2 + gp);
        const y = 6 + row * (fh2 + gp);
        const speaker = sp[idx] || { name: `Speaker ${idx + 1}`, role: "" };
        parts.push(`<rect x="${x}" y="${y}" width="${fw2}" height="${fh2}" rx="5" fill="${c.frame}"/>`);
        if (showNames) {
          const ny = y + fh2 - 20;
          parts.push(`<rect x="${x}" y="${ny}" width="${fw2}" height="20" rx="3" fill="${c.accent}" fill-opacity="0.75"/>`);
          parts.push(`<text x="${x + 6}" y="${ny + 14}" font-size="10" font-family="system-ui,sans-serif" fill="#fff">${esc(clip(speaker.name, 14))}</text>`);
        }
      }

    } else {
      // solo
      parts.push(`<rect x="6" y="6" width="308" height="128" rx="5" fill="${c.frame}"/>`);
      if (showNames && sp[0]) {
        parts.push(`<rect x="6" y="112" width="308" height="22" rx="0" fill="${c.accent}" fill-opacity="0.9"/>`);
        parts.push(`<text x="14" y="127" font-size="13" font-family="system-ui,sans-serif" fill="#fff" font-weight="700">${esc(clip(sp[0].name, 30))}</text>`);
        if (showRoles && sp[0].role) {
          parts.push(`<text x="14" y="141" font-size="10" font-family="system-ui,sans-serif" fill="${c.accent}" fill-opacity="0.9">${esc(clip(sp[0].role, 12))}</text>`);
        }
      }
      const tileW = sp.length > 1 ? Math.floor((308 - 6 * (sp.length - 1)) / sp.length) : 96;
      sp.forEach((speaker, i) => {
        const tx = 6 + i * (tileW + 6);
        parts.push(`<rect x="${tx}" y="140" width="${tileW}" height="34" rx="4" fill="${c.frame}"/>`);
        if (showNames) {
          parts.push(`<text x="${tx + 6}" y="162" font-size="9" font-family="system-ui,sans-serif" fill="#fff" fill-opacity="0.65">${esc(clip(speaker.role || speaker.name, 10))}</text>`);
        }
      });
    }

    parts.push("</svg>");
    return parts.join("");
  }

  // ---- Main render ------------------------------------------------------------

  function renderPresetSelection(rootEl, episodeSummary, onApply, onBack) {
    if (!rootEl) { return; }

    let styleSelection = PS.createStyleSelection();
    let showErrors = false;
    let styleErrors = {};

    setStepPill("Step 2 of 6 · Choose a style");

    function render() {
      rootEl.innerHTML = "";

      const view = el("div", { class: "style-step" });

      // Intro
      view.appendChild(
        el("div", { class: "style-step-intro" },
          el("p", { class: "eyebrow" }, "Step 2 of 6"),
          el("h2", {}, "Choose a visual style"),
          el("p", {}, `Pick a starting layout for "${episodeSummary.episodeName}". You'll be able to adjust it further on the canvas.`),
        ),
      );

      // Error banner
      if (showErrors && styleErrors.presetId) {
        view.appendChild(
          el("div", { class: "banner", role: "alert" },
            el("strong", {}, styleErrors.presetId),
          ),
        );
      }

      // Preset grid
      const grid = el("div", { class: "presets-grid" });
      PS.getPresets().forEach((preset) => {
        const isSelected = styleSelection.presetId === preset.id;
        const thumb = fromHtml(THUMBNAILS[preset.layoutKey] || THUMBNAILS.split);
        const card = el("button", {
          type: "button",
          class: "preset-card",
          "aria-pressed": isSelected ? "true" : "false",
          "aria-label": `Select ${preset.name} style`,
          onclick() {
            styleSelection = PS.selectPreset(styleSelection, preset.id);
            showErrors = false;
            styleErrors = {};
            render();
          },
        },
          thumb,
          el("div", { class: "preset-info" },
            el("p", { class: "preset-name" }, preset.name),
            el("p", { class: "preset-tagline" }, preset.tagline),
          ),
        );
        grid.appendChild(card);
      });
      view.appendChild(grid);

      // Options panel + preview (only after a preset is selected)
      const selectedPreset = PS.getPreset(styleSelection.presetId);
      if (selectedPreset) {
        // Options
        const optCard = el("div", { class: "card" },
          el("h3", {}, "Style options"),
        );

        // Pacing
        const pacingGroup = el("div", { class: "option-group" });
        pacingGroup.appendChild(el("p", { class: "option-group-label" }, "Pacing"));
        const pacingBtns = el("div", { class: "option-buttons" });
        PS.PACING_OPTIONS.forEach((opt) => {
          pacingBtns.appendChild(
            el("button", {
              type: "button",
              class: "option-btn",
              "aria-pressed": styleSelection.pacing === opt.key ? "true" : "false",
              title: opt.hint,
              onclick() {
                styleSelection = Object.assign({}, styleSelection, { pacing: opt.key });
                render();
              },
            }, opt.label),
          );
        });
        pacingGroup.appendChild(pacingBtns);

        // Aspect ratio
        const arGroup = el("div", { class: "option-group" });
        arGroup.appendChild(el("p", { class: "option-group-label" }, "Aspect ratio"));
        const arBtns = el("div", { class: "option-buttons" });
        PS.ASPECT_RATIO_OPTIONS.forEach((opt) => {
          arBtns.appendChild(
            el("button", {
              type: "button",
              class: "option-btn",
              "aria-pressed": styleSelection.aspectRatio === opt.key ? "true" : "false",
              title: opt.hint,
              onclick() {
                styleSelection = Object.assign({}, styleSelection, { aspectRatio: opt.key });
                render();
              },
            }, opt.label),
          );
        });
        arGroup.appendChild(arBtns);

        const optRow = el("div", { class: "options-row" });
        optRow.appendChild(pacingGroup);
        optRow.appendChild(arGroup);
        optCard.appendChild(optRow);

        // Toggles
        const toggleRow = el("div", { class: "toggle-row" });
        function addToggle(labelText, checked, onChange) {
          const id = `ps-toggle-${labelText.replace(/\s+/g, "-").toLowerCase()}`;
          const input = el("input", { type: "checkbox", id });
          input.checked = checked;
          input.addEventListener("change", (e) => onChange(e.target.checked));
          toggleRow.appendChild(el("label", { class: "toggle-item", for: id }, input, ` ${labelText}`));
        }
        addToggle("Show name bars", styleSelection.showNameBars, (v) => {
          styleSelection = Object.assign({}, styleSelection, { showNameBars: v });
          render();
        });
        addToggle("Show role tags", styleSelection.showRoleTags, (v) => {
          styleSelection = Object.assign({}, styleSelection, { showRoleTags: v });
          render();
        });
        optCard.appendChild(toggleRow);
        view.appendChild(optCard);

        // Live preview
        const previewCard = el("div", { class: "card" },
          el("h3", {}, "Preview"),
          el("p", { class: "hint" }, `Your ${episodeSummary.speakerCount} speaker${episodeSummary.speakerCount === 1 ? "" : "s"} in the ${selectedPreset.name} layout.`),
        );
        const previewFrame = el("div", { class: "preview-frame" });
        previewFrame.appendChild(
          fromHtml(buildPreviewSvg(selectedPreset, styleSelection, episodeSummary.speakers)),
        );
        previewCard.appendChild(previewFrame);
        view.appendChild(previewCard);
      }

      // Actions
      view.appendChild(
        el("div", { class: "card actions" },
          (function () {
            const applyBtn = el("button", { type: "button", class: "primary" }, "Apply Style →");
            applyBtn.addEventListener("click", () => {
              const result = PS.validateStyleSelection(styleSelection);
              styleErrors = result.errors;
              showErrors = true;
              if (result.ok) {
                onApply(styleSelection);
              } else {
                render();
              }
            });
            return applyBtn;
          }()),
          (function () {
            const backBtn = el("button", { type: "button", class: "ghost" }, "← Back to setup");
            backBtn.addEventListener("click", () => {
              setStepPill("Step 1 of 6 · Set up episode");
              onBack();
            });
            return backBtn;
          }()),
        ),
      );

      rootEl.appendChild(view);
      view.scrollIntoView({ block: "start" });
    }

    render();
  }

  global.PdcPresetStylesUI = { renderPresetSelection };
}(typeof window !== "undefined" ? window : globalThis));
