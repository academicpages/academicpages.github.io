import { GitHubClient } from "./github-api.js";
import { parseDocument, serializeDocument } from "./frontmatter.js";
import { SECTIONS, CONFIG_GROUPS, slugify, todayISO } from "./schemas.js";

const STORAGE_KEY = "ap_admin_auth_v1";
const THEME_KEY = "ap_admin_theme";

const state = {
  client: null,
  owner: "",
  repo: "",
  branch: "master",
  section: SECTIONS[0],
  items: [],
  activeItem: null,
  previewOpen: false,
  // Navigation builder state
  navFile: null,
  navItems: [],
  navRawMode: false,
  // Site settings state
  cfgFile: null,
  cfgObj: {},
  cfgTab: "general",
  // Repo explorer state
  repoDir: "",
  repoActiveFile: null,
};

const $ = (id) => document.getElementById(id);

// Theme
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersDark ? "dark" : "light"));
}

function applyTheme(theme) {
  if (theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
    $("theme-btn").textContent = "☀️";
  } else {
    document.documentElement.removeAttribute("data-theme");
    $("theme-btn").textContent = "🌙";
  }
  localStorage.setItem(THEME_KEY, theme);
}

function showToast(msg, durationMs = 3200) {
  const toast = $("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add("hidden"), durationMs);
}

// Auth persistence
function saveAuth(auth, remember) {
  const payload = JSON.stringify(auth);
  if (remember) {
    localStorage.setItem(STORAGE_KEY, payload);
    sessionStorage.removeItem(STORAGE_KEY);
  } else {
    sessionStorage.setItem(STORAGE_KEY, payload);
    localStorage.removeItem(STORAGE_KEY);
  }
}

function loadAuth() {
  const raw = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function clearAuth() {
  localStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(STORAGE_KEY);
}

async function connect(auth, remember = true) {
  const client = new GitHubClient(auth);
  await client.verifyRepo();
  state.client = client;
  state.owner = auth.owner;
  state.repo = auth.repo;
  state.branch = auth.branch;
  saveAuth(auth, remember);

  $("repo-badge").textContent = `${auth.owner}/${auth.repo} (${auth.branch})`;
  $("login-view").classList.add("hidden");
  $("app-view").classList.remove("hidden");

  renderSidebar();
  await selectSection(SECTIONS[0]);
  refreshBuildStatus();
}

async function refreshBuildStatus() {
  const badge = $("deploy-status-btn");
  badge.className = "badge status-badge";
  badge.textContent = "Checking build...";
  try {
    const runs = await state.client.getLatestWorkflowRuns(5);
    const pagesRun = runs.find((r) => r.name.includes("Deploy Academic Pages")) || runs[0];
    if (!pagesRun) {
      badge.textContent = "No recent builds";
      return;
    }
    if (pagesRun.status !== "completed") {
      badge.classList.add("running");
      badge.textContent = `Build: ${pagesRun.status}`;
    } else if (pagesRun.conclusion === "success") {
      badge.classList.add("ok");
      badge.textContent = "Build: Passing";
    } else {
      badge.classList.add("fail");
      badge.textContent = `Build: ${pagesRun.conclusion}`;
    }
  } catch {
    badge.textContent = "Build status unavailable";
  }
}

function renderSidebar() {
  const nav = $("section-nav");
  nav.innerHTML = "";
  for (const sec of SECTIONS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `nav-item${sec.id === state.section.id ? " active" : ""}`;
    btn.textContent = sec.label;
    btn.addEventListener("click", () => selectSection(sec));
    nav.appendChild(btn);
  }
}

async function selectSection(sec) {
  state.section = sec;
  state.activeItem = null;
  renderSidebar();

  for (const id of [
    "dashboard-view",
    "collection-view",
    "navigation-view",
    "config-view",
    "media-view",
    "repo-view",
  ]) {
    $(id).classList.add("hidden");
  }

  if (sec.kind === "dashboard") {
    $("dashboard-view").classList.remove("hidden");
    await loadDashboard();
  } else if (sec.kind === "collection") {
    $("collection-view").classList.remove("hidden");
    $("section-title").textContent = sec.label;
    $("search-input").value = "";
    $("editor-empty").classList.remove("hidden");
    $("editor-form-wrap").classList.add("hidden");
    await loadCollectionList();
  } else if (sec.kind === "navigation") {
    $("navigation-view").classList.remove("hidden");
    await loadNavigation();
  } else if (sec.kind === "config") {
    $("config-view").classList.remove("hidden");
    await loadSiteConfig();
  } else if (sec.kind === "media") {
    $("media-view").classList.remove("hidden");
    await loadMediaGrid();
  } else if (sec.kind === "repo") {
    $("repo-view").classList.remove("hidden");
    await loadRepoDir(state.repoDir);
  }
}

// ==================== DASHBOARD ====================
async function loadDashboard() {
  const statsEl = $("dashboard-stats");
  statsEl.innerHTML = `<p class="hint">Loading site statistics...</p>`;

  const countDirs = [
    { id: "posts", label: "Blog Posts", dir: "_posts" },
    { id: "drafts", label: "Drafts", dir: "_drafts" },
    { id: "publications", label: "Publications", dir: "_publications" },
    { id: "talks", label: "Talks", dir: "_talks" },
    { id: "teaching", label: "Teaching", dir: "_teaching" },
    { id: "portfolio", label: "Portfolio", dir: "_portfolio" },
    { id: "pages", label: "Pages", dir: "_pages" },
    { id: "media", label: "Images", dir: "images" },
  ];

  const results = await Promise.all(
    countDirs.map(async (c) => {
      try {
        const list = await state.client.listDirectory(c.dir);
        return { ...c, count: list.filter((x) => x.type === "file").length };
      } catch {
        return { ...c, count: 0 };
      }
    })
  );

  statsEl.innerHTML = "";
  for (const r of results) {
    const card = document.createElement("div");
    card.className = "stat-card";
    card.innerHTML = `<div class="stat-num">${r.count}</div><div class="stat-label">${r.label}</div>`;
    card.addEventListener("click", () => {
      const target = SECTIONS.find((s) => s.id === r.id);
      if (target) selectSection(target);
    });
    statsEl.appendChild(card);
  }

  // Recent commits
  const commitsEl = $("recent-commits-list");
  commitsEl.innerHTML = `<li class="hint">Loading commits...</li>`;
  try {
    const commits = await state.client.getRecentCommits(6);
    commitsEl.innerHTML = "";
    for (const c of commits) {
      const li = document.createElement("li");
      const msg = (c.commit?.message || "").split("\n")[0];
      const date = (c.commit?.author?.date || "").slice(0, 10);
      li.innerHTML = `<span>${escapeHtml(msg)}</span><span class="hint">${date}</span>`;
      commitsEl.appendChild(li);
    }
  } catch (err) {
    commitsEl.innerHTML = `<li class="hint">${err.message}</li>`;
  }

  // Recent builds
  const buildsEl = $("recent-builds-list");
  buildsEl.innerHTML = `<li class="hint">Loading builds...</li>`;
  try {
    const runs = await state.client.getLatestWorkflowRuns(6);
    buildsEl.innerHTML = "";
    for (const r of runs) {
      const li = document.createElement("li");
      const status = r.status === "completed" ? r.conclusion : r.status;
      li.innerHTML = `<a href="${r.html_url}" target="_blank" rel="noopener">${escapeHtml(r.name)}</a><span class="badge">${status}</span>`;
      buildsEl.appendChild(li);
    }
  } catch {
    buildsEl.innerHTML = `<li class="hint">Actions read permission not enabled on token.</li>`;
  }
}

// ==================== COLLECTIONS ====================
async function loadCollectionList() {
  const listEl = $("item-list");
  listEl.innerHTML = `<li class="hint" style="padding:0.75rem">Loading...</li>`;
  try {
    const entries = await state.client.listDirectory(state.section.dir);
    state.items = entries
      .filter((e) => e.type === "file")
      .sort((a, b) => b.name.localeCompare(a.name));
    renderItemList();
  } catch (err) {
    listEl.innerHTML = `<li class="alert error">${err.message}</li>`;
  }
}

function renderItemList() {
  const query = $("search-input").value.trim().toLowerCase();
  const listEl = $("item-list");
  listEl.innerHTML = "";

  const filtered = state.items.filter((i) => i.name.toLowerCase().includes(query));
  if (filtered.length === 0) {
    listEl.innerHTML = `<li class="hint" style="padding:0.75rem">No items found.</li>`;
    return;
  }

  for (const item of filtered) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = item.name;
    if (state.activeItem && state.activeItem.path === item.path) {
      btn.classList.add("active");
    }
    btn.addEventListener("click", () => openCollectionItem(item.path));
    li.appendChild(btn);
    listEl.appendChild(li);
  }
}

async function openCollectionItem(path) {
  try {
    const file = await state.client.getFile(path);
    const { frontmatter, body } = parseDocument(file.content);

    const schemaKeys = new Set(state.section.fields.map((f) => f.key));
    const extraFrontmatter = {};
    for (const [k, v] of Object.entries(frontmatter)) {
      if (!schemaKeys.has(k)) extraFrontmatter[k] = v;
    }

    state.activeItem = {
      path: file.path,
      sha: file.sha,
      isNew: false,
      frontmatter,
      extraFrontmatter,
      body,
    };

    renderItemList();
    renderEditor();
  } catch (err) {
    showToast(`Error loading file: ${err.message}`);
  }
}

function createNewItem() {
  const fm = state.section.defaults();
  const slug = slugify(fm.title);
  const filename = state.section.datedFilename
    ? `${todayISO()}-${slug}${state.section.defaultExt}`
    : `${slug}${state.section.defaultExt}`;

  state.activeItem = {
    path: `${state.section.dir}/${filename}`,
    sha: null,
    isNew: true,
    frontmatter: fm,
    extraFrontmatter: {},
    body: "Write your content here.\n",
  };
  renderItemList();
  renderEditor();
}

function duplicateActiveItem() {
  if (!state.activeItem) return;
  const copyFm = JSON.parse(JSON.stringify(state.activeItem.frontmatter));
  copyFm.title = `${copyFm.title || "Item"} (Copy)`;
  if (copyFm.date) copyFm.date = todayISO();
  const slug = slugify(copyFm.title);
  const filename = state.section.datedFilename
    ? `${todayISO()}-${slug}${state.section.defaultExt}`
    : `${slug}${state.section.defaultExt}`;

  state.activeItem = {
    path: `${state.section.dir}/${filename}`,
    sha: null,
    isNew: true,
    frontmatter: copyFm,
    extraFrontmatter: JSON.parse(JSON.stringify(state.activeItem.extraFrontmatter)),
    body: $("body-textarea").value,
  };
  renderItemList();
  renderEditor();
  showToast("Duplicated as new unsaved item.");
}

async function publishDraftToPosts() {
  const item = state.activeItem;
  if (!item || item.isNew || !state.section.canPublishToPosts) return;
  const slug = slugify(item.frontmatter.title || item.path.split("/").pop().replace(/\.md$/, ""));
  const date = todayISO();
  const targetPath = `_posts/${date}-${slug}.md`;

  const fm = {
    ...item.extraFrontmatter,
    ...item.frontmatter,
    date,
  };
  const content = serializeDocument(fm, $("body-textarea").value);

  try {
    await state.client.saveFile(targetPath, content, `Publish draft to ${targetPath}`);
    await state.client.deleteFile(item.path, item.sha, `Remove published draft ${item.path}`);
    showToast(`Published to ${targetPath}`);
    state.activeItem = null;
    $("editor-form-wrap").classList.add("hidden");
    $("editor-empty").classList.remove("hidden");
    await loadCollectionList();
    setTimeout(refreshBuildStatus, 2500);
  } catch (err) {
    showToast(`Publish failed: ${err.message}`, 5000);
  }
}

function renderEditor() {
  const item = state.activeItem;
  if (!item) return;

  $("editor-empty").classList.add("hidden");
  $("editor-form-wrap").classList.remove("hidden");
  $("filepath-input").value = item.path;
  $("filepath-input").disabled = !item.isNew;
  $("delete-item-btn").classList.toggle("hidden", item.isNew);
  $("duplicate-item-btn").classList.toggle("hidden", item.isNew);
  $("publish-draft-btn").classList.toggle(
    "hidden",
    item.isNew || !state.section.canPublishToPosts
  );

  const fmWrap = $("frontmatter-fields");
  fmWrap.innerHTML = "";

  for (const field of state.section.fields) {
    const label = document.createElement("label");
    label.className = `field${field.type === "textarea" ? " full-span" : ""}`;
    const span = document.createElement("span");
    span.textContent = field.label;
    label.appendChild(span);

    const val = item.frontmatter[field.key];

    if (field.type === "select") {
      const sel = document.createElement("select");
      for (const opt of field.options) {
        const o = document.createElement("option");
        o.value = opt;
        o.textContent = opt;
        if (val === opt) o.selected = true;
        sel.appendChild(o);
      }
      sel.addEventListener("change", () => {
        item.frontmatter[field.key] = sel.value;
      });
      label.appendChild(sel);
    } else if (field.type === "textarea") {
      const ta = document.createElement("textarea");
      ta.rows = 2;
      ta.value = val ?? "";
      ta.addEventListener("input", () => {
        item.frontmatter[field.key] = ta.value;
      });
      label.appendChild(ta);
    } else if (field.type === "checkbox") {
      label.className = "checkbox-field";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = Boolean(val);
      cb.addEventListener("change", () => {
        item.frontmatter[field.key] = cb.checked;
      });
      label.prepend(cb);
    } else {
      const input = document.createElement("input");
      input.type = field.type === "date" ? "date" : "text";
      if (field.placeholder) input.placeholder = field.placeholder;
      if (field.readonly) input.readOnly = true;

      if (field.type === "tags") {
        input.value = Array.isArray(val) ? val.join(", ") : val ?? "";
        input.addEventListener("input", () => {
          const arr = input.value
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          item.frontmatter[field.key] = arr.length ? arr : undefined;
        });
      } else {
        input.value = val ?? "";
        input.addEventListener("input", () => {
          item.frontmatter[field.key] = input.value;
        });
      }
      label.appendChild(input);
    }

    fmWrap.appendChild(label);
  }

  renderExtraFrontmatter();
  $("body-textarea").value = item.body;
  updatePreview();
}

function renderExtraFrontmatter() {
  const item = state.activeItem;
  const list = $("extra-fm-list");
  list.innerHTML = "";
  for (const [k, v] of Object.entries(item.extraFrontmatter)) {
    const row = document.createElement("div");
    row.className = "extra-fm-row";

    const keyIn = document.createElement("input");
    keyIn.value = k;
    keyIn.readOnly = true;

    const valIn = document.createElement("input");
    valIn.value = typeof v === "object" ? JSON.stringify(v) : String(v ?? "");
    valIn.addEventListener("input", () => {
      try {
        item.extraFrontmatter[k] = window.jsyaml.load(valIn.value);
      } catch {
        item.extraFrontmatter[k] = valIn.value;
      }
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn danger small";
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", () => {
      delete item.extraFrontmatter[k];
      renderExtraFrontmatter();
    });

    row.append(keyIn, valIn, delBtn);
    list.appendChild(row);
  }
}

function updatePreview() {
  if (!state.previewOpen) return;
  const raw = $("body-textarea").value;
  $("markdown-preview").innerHTML = window.marked ? window.marked.parse(raw) : raw;
}

function insertAtCursor(textarea, snippet) {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  textarea.value = text.slice(0, start) + snippet + text.slice(end);
  textarea.focus();
  textarea.selectionStart = textarea.selectionEnd = start + snippet.length;
  updatePreview();
}

async function openAssetPicker(dir, onSelect) {
  $("picker-title").textContent = `Select from ${dir}/`;
  const list = $("picker-list");
  list.innerHTML = `<p class="hint">Loading...</p>`;
  $("picker-modal").classList.remove("hidden");

  try {
    const files = await state.client.listDirectory(dir);
    list.innerHTML = "";
    for (const f of files.filter((x) => x.type === "file")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "picker-item";
      btn.textContent = f.name;
      btn.addEventListener("click", () => {
        $("picker-modal").classList.add("hidden");
        onSelect(f);
      });
      list.appendChild(btn);
    }
  } catch (err) {
    list.innerHTML = `<p class="alert error">${err.message}</p>`;
  }
}

async function saveActiveItem() {
  const item = state.activeItem;
  if (!item) return;

  item.path = $("filepath-input").value.trim();
  item.body = $("body-textarea").value;

  const mergedFm = { ...item.extraFrontmatter, ...item.frontmatter };
  const content = serializeDocument(mergedFm, item.body);
  const msg = item.isNew ? `Create ${item.path}` : `Update ${item.path}`;

  const btn = $("save-item-btn");
  btn.disabled = true;
  btn.textContent = "Saving...";
  try {
    const res = await state.client.saveFile(item.path, content, msg, item.sha);
    item.sha = res.content.sha;
    item.isNew = false;
    showToast(`Committed ${item.path}`);
    await loadCollectionList();
    setTimeout(refreshBuildStatus, 2500);
  } catch (err) {
    showToast(`Save failed: ${err.message}`, 5000);
  } finally {
    btn.disabled = false;
    btn.textContent = "Commit & Save";
  }
}

async function deleteActiveItem() {
  const item = state.activeItem;
  if (!item || item.isNew) return;
  if (!confirm(`Delete ${item.path} from ${state.branch}?`)) return;

  try {
    await state.client.deleteFile(item.path, item.sha, `Delete ${item.path}`);
    showToast(`Deleted ${item.path}`);
    state.activeItem = null;
    $("editor-form-wrap").classList.add("hidden");
    $("editor-empty").classList.remove("hidden");
    await loadCollectionList();
    setTimeout(refreshBuildStatus, 2500);
  } catch (err) {
    showToast(`Delete failed: ${err.message}`, 5000);
  }
}

// ==================== NAVIGATION BUILDER ====================
async function loadNavigation() {
  state.navRawMode = false;
  $("nav-mode-btn").textContent = "Raw YAML";
  $("nav-visual-wrap").classList.remove("hidden");
  $("nav-raw-textarea").classList.add("hidden");
  try {
    const file = await state.client.getFile("_data/navigation.yml");
    state.navFile = file;
    const parsed = window.jsyaml.load(file.content) || {};
    state.navItems = Array.isArray(parsed.main) ? parsed.main.map((x) => ({ ...x })) : [];
    $("nav-raw-textarea").value = file.content;
    renderNavItems();
  } catch (err) {
    showToast(`Failed to load navigation: ${err.message}`, 5000);
  }
}

function renderNavItems() {
  const wrap = $("nav-items-list");
  wrap.innerHTML = "";
  state.navItems.forEach((item, idx) => {
    const row = document.createElement("div");
    row.className = "nav-row";

    const titleIn = document.createElement("input");
    titleIn.placeholder = "Label (e.g. Publications)";
    titleIn.value = item.title || "";
    titleIn.addEventListener("input", () => {
      item.title = titleIn.value;
    });

    const urlIn = document.createElement("input");
    urlIn.placeholder = "URL (e.g. /publications/)";
    urlIn.value = item.url || "";
    urlIn.addEventListener("input", () => {
      item.url = urlIn.value;
    });

    const btns = document.createElement("div");
    btns.className = "toolbar-actions";

    const up = document.createElement("button");
    up.type = "button";
    up.className = "btn ghost small";
    up.textContent = "↑";
    up.disabled = idx === 0;
    up.addEventListener("click", () => {
      [state.navItems[idx - 1], state.navItems[idx]] = [state.navItems[idx], state.navItems[idx - 1]];
      renderNavItems();
    });

    const down = document.createElement("button");
    down.type = "button";
    down.className = "btn ghost small";
    down.textContent = "↓";
    down.disabled = idx === state.navItems.length - 1;
    down.addEventListener("click", () => {
      [state.navItems[idx + 1], state.navItems[idx]] = [state.navItems[idx], state.navItems[idx + 1]];
      renderNavItems();
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn danger small";
    del.textContent = "✕";
    del.addEventListener("click", () => {
      state.navItems.splice(idx, 1);
      renderNavItems();
    });

    btns.append(up, down, del);
    row.append(titleIn, urlIn, btns);
    wrap.appendChild(row);
  });
}

async function saveNavigation() {
  if (!state.navFile) return;
  let yamlText;
  if (state.navRawMode) {
    yamlText = $("nav-raw-textarea").value;
    try {
      window.jsyaml.load(yamlText);
    } catch (err) {
      showToast(`YAML syntax error: ${err.message}`, 5000);
      return;
    }
  } else {
    yamlText = window.jsyaml.dump({ main: state.navItems }, { lineWidth: -1, quotingType: '"' });
  }

  try {
    const res = await state.client.saveFile(
      "_data/navigation.yml",
      yamlText,
      "Update _data/navigation.yml",
      state.navFile.sha
    );
    state.navFile.sha = res.content.sha;
    showToast("Committed _data/navigation.yml");
    setTimeout(refreshBuildStatus, 2500);
  } catch (err) {
    showToast(`Save failed: ${err.message}`, 5000);
  }
}

// ==================== SITE SETTINGS (_config.yml) ====================
function getNested(obj, path) {
  return path.split(".").reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : undefined), obj);
}

function setNested(obj, path, value) {
  const keys = path.split(".");
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (!cur[keys[i]] || typeof cur[keys[i]] !== "object") {
      cur[keys[i]] = {};
    }
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = value;
}

async function loadSiteConfig() {
  try {
    const file = await state.client.getFile("_config.yml");
    state.cfgFile = file;
    state.cfgObj = window.jsyaml.load(file.content) || {};
    $("cfg-raw-textarea").value = file.content;
    renderConfigTabs();
    renderConfigContent();
  } catch (err) {
    showToast(`Failed to load _config.yml: ${err.message}`, 5000);
  }
}

function renderConfigTabs() {
  const tabsEl = $("cfg-tabs");
  tabsEl.innerHTML = "";
  const allTabs = [...CONFIG_GROUPS.map((g) => ({ id: g.id, label: g.label })), { id: "raw", label: "Raw YAML" }];
  for (const t of allTabs) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tab-btn${state.cfgTab === t.id ? " active" : ""}`;
    btn.textContent = t.label;
    btn.addEventListener("click", () => {
      if (state.cfgTab !== "raw" && t.id === "raw") {
        $("cfg-raw-textarea").value = window.jsyaml.dump(state.cfgObj, { lineWidth: -1, noRefs: true });
      } else if (state.cfgTab === "raw" && t.id !== "raw") {
        try {
          state.cfgObj = window.jsyaml.load($("cfg-raw-textarea").value) || {};
        } catch (err) {
          showToast(`YAML syntax error: ${err.message}`, 5000);
          return;
        }
      }
      state.cfgTab = t.id;
      renderConfigTabs();
      renderConfigContent();
    });
    tabsEl.appendChild(btn);
  }
}

function renderConfigContent() {
  if (state.cfgTab === "raw") {
    $("cfg-form-wrap").classList.add("hidden");
    $("cfg-raw-textarea").classList.remove("hidden");
    return;
  }

  $("cfg-raw-textarea").classList.add("hidden");
  const wrap = $("cfg-form-wrap");
  wrap.classList.remove("hidden");
  wrap.innerHTML = "";

  const group = CONFIG_GROUPS.find((g) => g.id === state.cfgTab);
  if (!group) return;

  for (const f of group.fields) {
    const label = document.createElement("label");
    label.className = `field${f.type === "textarea" ? " full-span" : ""}`;
    const span = document.createElement("span");
    span.textContent = f.label;
    label.appendChild(span);

    const val = getNested(state.cfgObj, f.path);

    if (f.type === "select") {
      const sel = document.createElement("select");
      for (const opt of f.options) {
        const o = document.createElement("option");
        o.value = opt;
        o.textContent = opt;
        if (String(val) === opt) o.selected = true;
        sel.appendChild(o);
      }
      sel.addEventListener("change", () => setNested(state.cfgObj, f.path, sel.value));
      label.appendChild(sel);
    } else if (f.type === "textarea") {
      const ta = document.createElement("textarea");
      ta.rows = 2;
      ta.value = val ?? "";
      ta.addEventListener("input", () => setNested(state.cfgObj, f.path, ta.value));
      label.appendChild(ta);
    } else if (f.type === "checkbox") {
      label.className = "checkbox-field";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = Boolean(val);
      cb.addEventListener("change", () => setNested(state.cfgObj, f.path, cb.checked));
      label.prepend(cb);
    } else {
      const input = document.createElement("input");
      input.type = f.type === "number" ? "number" : "text";
      if (f.placeholder) input.placeholder = f.placeholder;
      input.value = val ?? "";
      input.addEventListener("input", () => {
        const v = f.type === "number" ? Number(input.value) : input.value;
        setNested(state.cfgObj, f.path, v);
      });
      label.appendChild(input);
    }

    wrap.appendChild(label);
  }
}

async function saveSiteConfig() {
  if (!state.cfgFile) return;
  let yamlText;
  if (state.cfgTab === "raw") {
    yamlText = $("cfg-raw-textarea").value;
    try {
      state.cfgObj = window.jsyaml.load(yamlText) || {};
    } catch (err) {
      showToast(`YAML syntax error: ${err.message}`, 5000);
      return;
    }
  } else {
    yamlText = window.jsyaml.dump(state.cfgObj, { lineWidth: -1, noRefs: true });
  }

  try {
    const res = await state.client.saveFile("_config.yml", yamlText, "Update _config.yml", state.cfgFile.sha);
    state.cfgFile.sha = res.content.sha;
    showToast("Committed _config.yml");
    setTimeout(refreshBuildStatus, 2500);
  } catch (err) {
    showToast(`Save failed: ${err.message}`, 5000);
  }
}

// ==================== MEDIA & FILES ====================
async function loadMediaGrid() {
  const dir = $("media-dir-select").value;
  const grid = $("media-grid");
  grid.innerHTML = `<p class="hint">Loading ${dir}/...</p>`;
  try {
    const files = await state.client.listDirectory(dir);
    grid.innerHTML = "";
    const imageExts = /\.(png|jpe?g|gif|svg|webp|ico)$/i;

    for (const f of files.filter((x) => x.type === "file")) {
      const card = document.createElement("div");
      card.className = "media-card";

      const thumb = document.createElement("div");
      thumb.className = "media-thumb";
      if (imageExts.test(f.name) && f.download_url) {
        const img = document.createElement("img");
        img.src = f.download_url;
        img.alt = f.name;
        img.loading = "lazy";
        thumb.appendChild(img);
      } else {
        thumb.textContent = f.name.split(".").pop().toUpperCase();
      }

      const name = document.createElement("div");
      name.className = "media-name";
      name.textContent = f.name;

      const actions = document.createElement("div");
      actions.className = "media-actions";

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "btn small";
      copyBtn.textContent = "Copy Path";
      copyBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(`/${f.path}`);
        showToast(`Copied /${f.path}`);
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn danger small";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", async () => {
        if (!confirm(`Delete ${f.path}?`)) return;
        await state.client.deleteFile(f.path, f.sha, `Delete ${f.path}`);
        showToast(`Deleted ${f.path}`);
        await loadMediaGrid();
      });

      actions.append(copyBtn, delBtn);
      card.append(thumb, name, actions);
      grid.appendChild(card);
    }
  } catch (err) {
    grid.innerHTML = `<p class="alert error">${err.message}</p>`;
  }
}

async function handleMediaUpload(fileList) {
  if (!fileList || fileList.length === 0) return;
  const dir = $("media-dir-select").value;
  for (const file of fileList) {
    const targetPath = `${dir}/${file.name}`;
    try {
      const buf = await file.arrayBuffer();
      await state.client.uploadBinary(targetPath, buf, `Upload ${targetPath}`);
      showToast(`Uploaded /${targetPath}`);
    } catch (err) {
      showToast(`Upload failed (${file.name}): ${err.message}`, 5000);
    }
  }
  await loadMediaGrid();
}

// ==================== ALL REPO FILES EXPLORER ====================
async function loadRepoDir(dirPath = "") {
  state.repoDir = dirPath;
  renderRepoBreadcrumb();
  const listEl = $("repo-tree-list");
  listEl.innerHTML = `<li class="hint" style="padding:0.75rem">Loading...</li>`;
  try {
    const entries = await state.client.listDirectory(dirPath);
    entries.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "dir" ? -1 : 1));
    listEl.innerHTML = "";

    if (dirPath) {
      const upLi = document.createElement("li");
      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.textContent = "📁 ..";
      upBtn.addEventListener("click", () => {
        const parent = dirPath.split("/").slice(0, -1).join("/");
        loadRepoDir(parent);
      });
      upLi.appendChild(upBtn);
      listEl.appendChild(upLi);
    }

    for (const entry of entries) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = `${entry.type === "dir" ? "📁" : "📄"} ${entry.name}`;
      if (state.repoActiveFile && state.repoActiveFile.path === entry.path) {
        btn.classList.add("active");
      }
      btn.addEventListener("click", () => {
        if (entry.type === "dir") {
          loadRepoDir(entry.path);
        } else {
          openRepoFile(entry.path);
        }
      });
      li.appendChild(btn);
      listEl.appendChild(li);
    }
  } catch (err) {
    listEl.innerHTML = `<li class="alert error">${err.message}</li>`;
  }
}

function renderRepoBreadcrumb() {
  const bc = $("repo-breadcrumb");
  bc.innerHTML = "";
  const rootBtn = document.createElement("button");
  rootBtn.type = "button";
  rootBtn.textContent = "root";
  rootBtn.addEventListener("click", () => loadRepoDir(""));
  bc.appendChild(rootBtn);

  if (!state.repoDir) return;
  const parts = state.repoDir.split("/");
  parts.forEach((p, idx) => {
    const sep = document.createElement("span");
    sep.textContent = "/";
    bc.appendChild(sep);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = p;
    const subPath = parts.slice(0, idx + 1).join("/");
    btn.addEventListener("click", () => loadRepoDir(subPath));
    bc.appendChild(btn);
  });
}

async function openRepoFile(path) {
  try {
    const file = await state.client.getFile(path);
    state.repoActiveFile = { ...file, isNew: false };
    $("repo-empty").classList.add("hidden");
    $("repo-editor-wrap").classList.remove("hidden");
    $("repo-filepath-input").value = file.path;
    $("repo-filepath-input").readOnly = true;
    $("repo-delete-btn").classList.remove("hidden");
    $("repo-file-textarea").value = file.content;
    await loadRepoDir(state.repoDir);
  } catch (err) {
    showToast(`Cannot open file: ${err.message}`, 5000);
  }
}

function createRepoFile() {
  const name = prompt("Enter new file path (relative to repo root):", state.repoDir ? `${state.repoDir}/new-file.md` : "new-file.md");
  if (!name) return;
  state.repoActiveFile = { path: name.trim(), sha: null, isNew: true, content: "" };
  $("repo-empty").classList.add("hidden");
  $("repo-editor-wrap").classList.remove("hidden");
  $("repo-filepath-input").value = state.repoActiveFile.path;
  $("repo-filepath-input").readOnly = false;
  $("repo-delete-btn").classList.add("hidden");
  $("repo-file-textarea").value = "";
}

async function saveRepoFile() {
  if (!state.repoActiveFile) return;
  const path = $("repo-filepath-input").value.trim();
  const content = $("repo-file-textarea").value;
  try {
    const res = await state.client.saveFile(
      path,
      content,
      state.repoActiveFile.isNew ? `Create ${path}` : `Update ${path}`,
      state.repoActiveFile.sha
    );
    state.repoActiveFile.sha = res.content.sha;
    state.repoActiveFile.isNew = false;
    $("repo-filepath-input").readOnly = true;
    $("repo-delete-btn").classList.remove("hidden");
    showToast(`Committed ${path}`);
    await loadRepoDir(state.repoDir);
    setTimeout(refreshBuildStatus, 2500);
  } catch (err) {
    showToast(`Save failed: ${err.message}`, 5000);
  }
}

async function deleteRepoFile() {
  const f = state.repoActiveFile;
  if (!f || f.isNew) return;
  if (!confirm(`Delete ${f.path}?`)) return;
  try {
    await state.client.deleteFile(f.path, f.sha, `Delete ${f.path}`);
    showToast(`Deleted ${f.path}`);
    state.repoActiveFile = null;
    $("repo-editor-wrap").classList.add("hidden");
    $("repo-empty").classList.remove("hidden");
    await loadRepoDir(state.repoDir);
  } catch (err) {
    showToast(`Delete failed: ${err.message}`, 5000);
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Auto-detect owner/repo when hosted on GitHub Pages (*.github.io). */
function prefillRepoFromLocation() {
  const input = $("repo-input");
  if (!input || input.value.trim()) return;
  const host = window.location.hostname.toLowerCase();
  if (!host.endsWith(".github.io")) return;
  const owner = host.slice(0, -".github.io".length);
  if (!owner || owner.includes(".")) return;
  const segments = window.location.pathname.split("/").filter(Boolean);
  const repo = segments.length > 0 && segments[0] !== "admin" ? segments[0] : `${owner}.github.io`;
  input.value = `${owner}/${repo}`;
}

// ==================== WIRE EVENTS ====================
initTheme();
prefillRepoFromLocation();

$("theme-btn").addEventListener("click", () => {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  applyTheme(isDark ? "light" : "dark");
});

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("login-error").classList.add("hidden");
  const [owner, repo] = $("repo-input").value.trim().split("/");
  const branch = $("branch-input").value.trim();
  const token = $("token-input").value.trim();
  const remember = $("remember-input").checked;

  if (!owner || !repo) {
    $("login-error").textContent = "Repository must be in owner/repo format.";
    $("login-error").classList.remove("hidden");
    return;
  }
  try {
    await connect({ owner, repo, branch, token }, remember);
  } catch (err) {
    $("login-error").textContent = `Authentication failed: ${err.message}`;
    $("login-error").classList.remove("hidden");
  }
});

$("logout-btn").addEventListener("click", () => {
  clearAuth();
  state.client = null;
  $("app-view").classList.add("hidden");
  $("login-view").classList.remove("hidden");
});

$("deploy-status-btn").addEventListener("click", refreshBuildStatus);
$("refresh-dashboard-btn").addEventListener("click", loadDashboard);

document.querySelectorAll("[data-quick]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const targetId = btn.getAttribute("data-quick");
    const sec = SECTIONS.find((s) => s.id === targetId);
    if (!sec) return;
    await selectSection(sec);
    if (sec.kind === "collection") createNewItem();
  });
});

$("search-input").addEventListener("input", renderItemList);
$("new-item-btn").addEventListener("click", createNewItem);
$("duplicate-item-btn").addEventListener("click", duplicateActiveItem);
$("publish-draft-btn").addEventListener("click", publishDraftToPosts);
$("save-item-btn").addEventListener("click", saveActiveItem);
$("delete-item-btn").addEventListener("click", deleteActiveItem);
$("body-textarea").addEventListener("input", updatePreview);
$("preview-toggle-btn").addEventListener("click", () => {
  state.previewOpen = !state.previewOpen;
  $("body-editor-wrap").classList.toggle("split", state.previewOpen);
  $("preview-col").classList.toggle("hidden", !state.previewOpen);
  $("preview-toggle-btn").textContent = state.previewOpen ? "Hide Preview" : "Split Preview";
  updatePreview();
});

$("extra-fm-add-btn").addEventListener("click", () => {
  if (!state.activeItem) return;
  const k = $("extra-fm-key").value.trim();
  const v = $("extra-fm-val").value;
  if (!k) return;
  try {
    state.activeItem.extraFrontmatter[k] = window.jsyaml.load(v);
  } catch {
    state.activeItem.extraFrontmatter[k] = v;
  }
  $("extra-fm-key").value = "";
  $("extra-fm-val").value = "";
  renderExtraFrontmatter();
});

// Markdown toolbar
const MD_SNIPPETS = {
  bold: "**bold text**",
  italic: "*italic text*",
  h2: "\n## Heading\n",
  link: "[link text](https://example.com)",
  code: "\n```python\n# code here\n```\n",
  math: "\n$$\nE = mc^2\n$$\n",
  mermaid: "\n```mermaid\nflowchart LR\n  A --> B\n```\n",
};
document.querySelectorAll("[data-md]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.getAttribute("data-md");
    insertAtCursor($("body-textarea"), MD_SNIPPETS[key] || "");
  });
});

$("insert-image-btn").addEventListener("click", () => {
  openAssetPicker("images", (f) => {
    insertAtCursor($("body-textarea"), `![${f.name}](/images/${f.name})`);
  });
});

$("insert-file-btn").addEventListener("click", () => {
  openAssetPicker("files", (f) => {
    insertAtCursor($("body-textarea"), `[${f.name}](/files/${f.name})`);
  });
});

$("picker-close-btn").addEventListener("click", () => $("picker-modal").classList.add("hidden"));

// Navigation builder events
$("nav-add-btn").addEventListener("click", () => {
  state.navItems.push({ title: "New Link", url: "/" });
  renderNavItems();
});
$("nav-mode-btn").addEventListener("click", () => {
  state.navRawMode = !state.navRawMode;
  if (state.navRawMode) {
    $("nav-raw-textarea").value = window.jsyaml.dump({ main: state.navItems }, { lineWidth: -1, quotingType: '"' });
    $("nav-mode-btn").textContent = "Visual Editor";
  } else {
    try {
      const parsed = window.jsyaml.load($("nav-raw-textarea").value) || {};
      state.navItems = Array.isArray(parsed.main) ? parsed.main : [];
      renderNavItems();
      $("nav-mode-btn").textContent = "Raw YAML";
    } catch (err) {
      showToast(`YAML syntax error: ${err.message}`, 5000);
      state.navRawMode = true;
      return;
    }
  }
  $("nav-visual-wrap").classList.toggle("hidden", state.navRawMode);
  $("nav-raw-textarea").classList.toggle("hidden", !state.navRawMode);
});
$("nav-reload-btn").addEventListener("click", loadNavigation);
$("nav-save-btn").addEventListener("click", saveNavigation);

// Site config events
$("cfg-reload-btn").addEventListener("click", loadSiteConfig);
$("cfg-save-btn").addEventListener("click", saveSiteConfig);

// Media events
$("media-dir-select").addEventListener("change", loadMediaGrid);
$("media-upload-input").addEventListener("change", (e) => {
  handleMediaUpload(e.target.files);
  e.target.value = "";
});
const dropzone = $("media-dropzone");
dropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropzone.classList.add("dragover");
});
dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropzone.classList.remove("dragover");
  handleMediaUpload(e.dataTransfer.files);
});

// Repo explorer events
$("repo-new-file-btn").addEventListener("click", createRepoFile);
$("repo-save-btn").addEventListener("click", saveRepoFile);
$("repo-delete-btn").addEventListener("click", deleteRepoFile);

// Auto-login
const savedAuth = loadAuth();
if (savedAuth) {
  connect(savedAuth, Boolean(localStorage.getItem(STORAGE_KEY))).catch(() => {
    clearAuth();
  });
}
