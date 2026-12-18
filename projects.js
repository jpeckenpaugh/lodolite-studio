// Lodolite Studio — Projects mode.
// Loads lodolite-projects.json, renders compact project cards into the four
// wheel slots, and syncs mode/scene state with deep links and INDEX events.
(() => {
  "use strict";

  const DATA_URL = "lodolite-projects.json?v=1";
  const HASH_ROOT = "#projects";
  const SLOTS = ["gem", "human", "chip", "buddha"];
  const GLYPH_IDS = new Set(["crates", "brix", "arm", "rubyos"]);
  const FIGURE_LABELS = {
    gem: "The Crystal",
    human: "The Human",
    buddha: "The Agent",
    chip: "The Chip",
  };
  const FIGURES_LABEL = "The four Lodolite figures";
  const PROJECTS_LABEL = "The four Lodolite projects";

  const SVG_NS = "http://www.w3.org/2000/svg";

  // Small line glyphs per registry glyph id (24x24, currentColor).
  const GLYPHS = {
    crates: [
      ["path", { d: "M12 3 20 7.5v9L12 21 4 16.5v-9L12 3Z" }],
      ["path", { d: "M4 7.5 12 12l8-4.5M12 12v9" }],
      ["path", { d: "M8 5.25l8 4.5" }],
    ],
    brix: [
      ["rect", { x: 3, y: 5, width: 18, height: 14, rx: 1.5 }],
      ["path", { d: "M3 9.67h18M3 14.33h18" }],
      [
        "path",
        {
          d:
            "M9 5v4.67M15 5v4.67M6 9.67v4.66M12 9.67v4.66M18 9.67v4.66" +
            "M9 14.33V19M15 14.33V19",
        },
      ],
    ],
    arm: [
      ["rect", { x: 7, y: 7, width: 10, height: 10, rx: 1.5 }],
      ["path", { d: "M10 10h4v4h-4z" }],
      [
        "path",
        {
          d:
            "M9 7V3.5M12 7V3.5M15 7V3.5M9 20.5V17M12 20.5V17M15 20.5V17",
        },
      ],
      [
        "path",
        {
          d:
            "M7 9H3.5M7 12H3.5M7 15H3.5M17 9h3.5M17 12h3.5M17 15h3.5",
        },
      ],
    ],
    rubyos: [
      ["path", { d: "M3 9.5 7.5 4.5h9L21 9.5 12 20 3 9.5Z" }],
      ["path", { d: "M3 9.5h18" }],
      ["path", { d: "M7.5 4.5 9.5 9.5 12 20M16.5 4.5 14.5 9.5 12 20" }],
    ],
  };

  const button = document.getElementById("projects-button");
  const modelShadows = document.getElementById("model-shadows");

  let projectsById = new Map();
  let projectsBySlot = new Map();
  let loadState = "idle"; // idle | loading | loaded | error
  let pendingShowMode = null;

  /* ---------- helpers ---------- */

  function text(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function emitWindow(type, detail) {
    try {
      window.dispatchEvent(new CustomEvent(type, { detail }));
    } catch (error) {}
  }

  function isProjectsMode() {
    return document.body.dataset.mode === "projects";
  }

  function isProjectsHash(hash) {
    return hash === HASH_ROOT || hash.startsWith(HASH_ROOT + "/");
  }

  function writeHash(hash) {
    const next = hash || "";
    if (location.hash === next) return;
    // replaceState keeps deep links shareable without adding history entries.
    try {
      history.replaceState(
        null,
        "",
        location.pathname + location.search + next
      );
    } catch (error) {}
  }

  function clearProjectsHash() {
    if (isProjectsHash(location.hash)) {
      writeHash("");
    }
  }

  function readHash() {
    const hash = location.hash;
    if (hash === HASH_ROOT) return { open: true, id: null };
    if (hash.startsWith(HASH_ROOT + "/")) {
      const raw = hash.slice(HASH_ROOT.length + 1);
      if (!raw) return { open: true, id: null };
      let id = raw;
      try {
        id = decodeURIComponent(raw);
      } catch (error) {}
      return { open: true, id: id || null };
    }
    return null;
  }

  /* ---------- validation ---------- */

  function safeHttpUrl(value) {
    const raw = text(value);
    if (!raw) return "";
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return raw;
      }
    } catch (error) {}
    return "";
  }

  function normalizeProject(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = text(raw.id);
    const slot = text(raw.slot);
    const title = text(raw.title);
    if (!id || !title || !SLOTS.includes(slot)) return null;
    const glyph = text(raw.glyph);
    const url = safeHttpUrl(raw.url);
    const embed = raw.embed && typeof raw.embed === "object" ? raw.embed : {};
    const rawAllow = text(embed.allow);
    return {
      id,
      slot,
      title,
      kind: text(raw.kind),
      seam: text(raw.seam),
      glyph: GLYPH_IDS.has(glyph) ? glyph : "crates",
      url,
      embedUrl: safeHttpUrl(embed.url) || url,
      embedTitle: text(embed.title) || title,
      embedAllow: /^[a-z0-9; -]*$/i.test(rawAllow) ? rawAllow : "",
      embedAutostart:
        typeof embed.autostart === "boolean" ? embed.autostart : true,
    };
  }

  function normalizeRegistry(data) {
    if (!data || typeof data !== "object" || !Array.isArray(data.projects)) {
      return null;
    }
    const byId = new Map();
    const bySlot = new Map();
    for (const raw of data.projects) {
      const project = normalizeProject(raw);
      if (!project) continue;
      if (byId.has(project.id) || bySlot.has(project.slot)) continue;
      byId.set(project.id, project);
      bySlot.set(project.slot, project);
    }
    if (!byId.size) return null;
    return { byId, bySlot };
  }

  /* ---------- rendering ---------- */

  function span(className, content) {
    const node = document.createElement("span");
    if (className) node.className = className;
    if (content != null) node.textContent = content;
    return node;
  }

  function svgNode(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      node.setAttribute(key, String(value));
    }
    return node;
  }

  function buildGlyph(id) {
    const svg = svgNode("svg", {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.6",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
      focusable: "false",
    });
    const shapes = GLYPHS[id] || GLYPHS.crates;
    for (const [tag, attrs] of shapes) {
      svg.append(svgNode(tag, attrs));
    }
    return svg;
  }

  function buildCard(project) {
    const card = span("project-card");
    card.dataset.projectId = project.id;
    card.dataset.slot = project.slot;

    const glyph = span("project-glyph");
    glyph.setAttribute("aria-hidden", "true");
    glyph.append(buildGlyph(project.glyph));
    card.append(glyph);
    card.append(span("project-kind", project.kind));
    card.append(span("project-title", project.title));
    card.append(span("project-seam", project.seam));

    const actions = span("project-actions");

    const embedButton = document.createElement("button");
    embedButton.type = "button";
    embedButton.className = "project-action project-in-browser";
    embedButton.dataset.projectAction = "embed";
    embedButton.textContent = "In Browser";
    embedButton.addEventListener("click", (event) => {
      event.stopPropagation();
      emitWindow("lodolite:embed-project", {
        id: project.id,
        slot: project.slot,
      });
    });
    actions.append(embedButton);

    const newTab = document.createElement("a");
    newTab.className = "project-action project-new-tab";
    newTab.dataset.projectAction = "newtab";
    newTab.href = project.url;
    newTab.target = "_blank";
    newTab.rel = "noopener noreferrer";
    newTab.append(document.createTextNode("Open in new tab "));
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "\u2197";
    newTab.append(arrow);
    newTab.addEventListener("click", (event) => {
      event.stopPropagation();
    });
    actions.append(newTab);

    card.append(actions);
    return card;
  }

  function renderCards() {
    const figureButtons = document.querySelectorAll(".figure-button");
    figureButtons.forEach((figureButton) => {
      const slot = figureButton.dataset.figure;
      const project = projectsBySlot.get(slot);
      const inner = figureButton.querySelector(".figure-inner");
      if (!project || !inner) return;
      inner.querySelectorAll(".project-card").forEach((card) => card.remove());
      inner.append(buildCard(project));
    });
  }

  function updateButtonLabels() {
    const projectsOn = isProjectsMode();
    const figureButtons = document.querySelectorAll(".figure-button");
    figureButtons.forEach((figureButton) => {
      const slot = figureButton.dataset.figure;
      const select = figureButton.querySelector(".figure-select");
      let label = FIGURE_LABELS[slot] || "";
      if (projectsOn) {
        const project = projectsBySlot.get(slot);
        if (project) {
          label = project.kind
            ? project.title + " \u2014 " + project.kind
            : project.title;
        }
      }
      if (select && label) select.setAttribute("aria-label", label);
    });
  }

  /* ---------- mode + scene ---------- */

  function setBodyMode(mode) {
    const next = mode === "projects" ? "projects" : "figures";
    const projectsOn = next === "projects";
    document.body.dataset.mode = next;

    if (button && loadState !== "error") {
      button.setAttribute("aria-pressed", projectsOn ? "true" : "false");
      button.setAttribute(
        "aria-label",
        projectsOn ? "Switch to figures mode" : "Switch to projects mode"
      );
      const tooltip = projectsOn ? "Figures" : "Projects";
      button.dataset.tooltip = tooltip;
      button.title = tooltip;
    }

    updateButtonLabels();

    if (modelShadows) {
      modelShadows.setAttribute(
        "aria-label",
        projectsOn ? PROJECTS_LABEL : FIGURES_LABEL
      );
    }
  }

  function disableProjectsButton() {
    if (!button) return;
    button.setAttribute("aria-disabled", "true");
    button.disabled = true;
    button.title = "Projects unavailable";
    button.dataset.tooltip = "Projects unavailable";
  }

  function dispatchScene(mode, figure) {
    emitWindow("lodolite:scene", { mode, figure: figure || "" });
  }

  function enterProjects() {
    if (loadState !== "loaded") return;
    setBodyMode("projects");
    delete document.body.dataset.project;
    dispatchScene("overview", "");
    writeHash(HASH_ROOT);
    emitWindow("lodolite:mode", { mode: "projects", project: null });
  }

  function focusProject(id) {
    if (loadState !== "loaded") return false;
    const project = projectsById.get(text(id));
    if (!project) return false;

    if (!isProjectsMode()) {
      setBodyMode("projects");
      emitWindow("lodolite:mode", { mode: "projects", project: null });
    }

    document.body.dataset.project = project.id;
    dispatchScene("focus", project.slot);
    writeHash(HASH_ROOT + "/" + encodeURIComponent(project.id));
    emitWindow("lodolite:project", { id: project.id, slot: project.slot });
    return true;
  }

  function enterFigures() {
    setBodyMode("figures");
    delete document.body.dataset.project;
    dispatchScene("overview", "");
    clearProjectsHash();
    emitWindow("lodolite:mode", { mode: "figures", project: null });
  }

  /* ---------- registry loading ---------- */

  async function loadProjects() {
    if (loadState === "loading" || loadState === "loaded") return;
    loadState = "loading";
    try {
      const response = await fetch(DATA_URL, { cache: "no-cache" });
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }
      const data = await response.json();
      const registry = normalizeRegistry(data);
      if (!registry) {
        throw new Error("Malformed projects registry");
      }
      projectsById = registry.byId;
      projectsBySlot = registry.bySlot;
      renderCards();
      loadState = "loaded";
      setBodyMode(isProjectsMode() ? "projects" : "figures");
      if (pendingShowMode) {
        const pending = pendingShowMode;
        pendingShowMode = null;
        applyShowMode(pending);
      } else {
        syncFromHash();
      }
    } catch (error) {
      loadState = "error";
      pendingShowMode = null;
      console.warn("Lodolite projects: failed to load", error);
      disableProjectsButton();
      if (isProjectsMode()) {
        setBodyMode("figures");
        delete document.body.dataset.project;
      }
      if (isProjectsHash(location.hash)) {
        writeHash("");
      }
    }
  }

  /* ---------- hash routing ---------- */

  function syncFromHash() {
    if (loadState !== "loaded") return;
    const route = readHash();
    if (!route) {
      if (isProjectsMode()) enterFigures();
      return;
    }
    if (route.id) {
      const project = projectsById.get(route.id);
      if (project) {
        focusProject(project.id);
        return;
      }
    }
    enterProjects();
  }

  /* ---------- events ---------- */

  function applyShowMode(detail) {
    if (!detail || typeof detail.mode !== "string") return;

    if (detail.mode === "figures") {
      enterFigures();
      return;
    }
    if (detail.mode !== "projects") return;
    if (loadState === "error") return;
    if (loadState !== "loaded") {
      pendingShowMode = { mode: "projects", id: text(detail.id) };
      return;
    }

    const id = text(detail.id);
    if (id) {
      const project = projectsById.get(id);
      if (project) {
        focusProject(project.id);
        return;
      }
    }
    enterProjects();
  }

  if (button) {
    button.addEventListener("click", () => {
      if (button.disabled || button.getAttribute("aria-disabled") === "true") {
        return;
      }
      if (loadState === "error") return;
      if (isProjectsMode()) {
        enterFigures();
        return;
      }
      if (loadState !== "loaded") {
        pendingShowMode = { mode: "projects", id: "" };
        return;
      }
      enterProjects();
    });
  }

  window.addEventListener("lodolite:project-select", (event) => {
    if (loadState !== "loaded") return;
    const detail = event && event.detail;
    const project = projectsBySlot.get(text(detail && detail.slot));
    if (project) focusProject(project.id);
  });

  window.addEventListener("lodolite:show-mode", (event) => {
    applyShowMode(event && event.detail);
  });

  window.addEventListener("lodolite:scene", (event) => {
    const detail = event && event.detail;
    if (!detail || typeof detail.mode !== "string") return;
    if (!isProjectsMode()) return;

    if (detail.mode === "focus") {
      const project = projectsBySlot.get(text(detail.figure));
      if (!project) return;
      document.body.dataset.project = project.id;
      writeHash(HASH_ROOT + "/" + encodeURIComponent(project.id));
      return;
    }

    if (detail.mode === "overview" || detail.mode === "emblem") {
      delete document.body.dataset.project;
      writeHash(HASH_ROOT);
    }
  });

  window.addEventListener("hashchange", () => {
    if (loadState !== "loaded") return;
    syncFromHash();
  });

  function syncEmbedOpen() {
    document.body.classList.toggle(
      "idx-embed-open",
      Boolean(document.getElementById("idx-game-frame-overlay"))
    );
  }

  if (document.body) {
    new MutationObserver(syncEmbedOpen).observe(document.body, {
      childList: true,
    });
    syncEmbedOpen();
  }

  setBodyMode(isProjectsMode() ? "projects" : "figures");
  loadProjects();
})();
