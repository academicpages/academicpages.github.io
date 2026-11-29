import { GitHubClient } from "./github-api.js";
import { parseDocument, serializeDocument } from "./frontmatter.js";
import { SECTIONS, slugify, todayISO } from "./schemas.js";

const STORAGE_KEY = "ap_admin_auth_v1";
const THEME_KEY = "ap_admin_theme";

const state = {
  client: null,
  owner: "",
  repo: "",
  branch: "master",
  section: SECTIONS[0],
  items: [],
  activeItem: null, // { path, sha, isNew, frontmatter, extraFrontmatter, body }
  yamlFile: null,   // { path, sha, content }
  previewOpen: false,
};

const $ = (id) => document.getElementById(id);

// Theme handling
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  applyTheme(theme);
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

function saveAuth({ owner, repo, branch, token }, remember) {
  const payload = JSON.stringify({ owner, repo, branch, token });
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

  $("collection-view").classList.add("hidden");
  $("yaml-view").classList.add("hidden");
  $("media-view").classList.add("hidden");

  if (sec.kind === "collection") {
    $("collection-view").classList.remove("hidden");
    $("section-title").textContent = sec.label;
    $("search-input").value = "";
    $("editor-empty").classList.remove("hidden");
    $("editor-form-wrap").classList.add("hidden");
    await loadCollectionList();
  } else if (sec.kind === "yaml-file") {
    $("yaml-view").classList.remove("hidden");
    $("yaml-title").textContent = `${sec.label} (${sec.path})`;
    $("yaml-hint").textContent = "Edit YAML directly. Syntax is validated before committing.";
    await loadYamlFile(sec.path);
  } else if (sec.kind === "media") {
    $("media-view").classList.remove("hidden");
    await loadMediaGrid();
  }
}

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

function renderEditor() {
  const item = state.activeItem;
  if (!item) return;

  $("editor-empty").classList.add("hidden");
  $("editor-form-wrap").classList.remove("hidden");
  $("filepath-input").value = item.path;
  $("filepath-input").disabled = !item.isNew;
  $("delete-item-btn").classList.toggle("hidden", item.isNew);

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

  $("body-textarea").value = item.body;
  updatePreview();
}

function updatePreview() {
  if (!state.previewOpen) return;
  const raw = $("body-textarea").value;
  $("markdown-preview").innerHTML = window.marked ? window.marked.parse(raw) : raw;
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

async function loadYamlFile(path) {
  $("yaml-textarea").value = "Loading...";
  try {
    const file = await state.client.getFile(path);
    state.yamlFile = file;
    $("yaml-textarea").value = file.content;
  } catch (err) {
    showToast(`Failed to load ${path}: ${err.message}`, 5000);
  }
}

async function saveYamlFile() {
  if (!state.yamlFile) return;
  const text = $("yaml-textarea").value;
  try {
    window.jsyaml.load(text);
  } catch (err) {
    showToast(`YAML syntax error: ${err.message}`, 5000);
    return;
  }

  const btn = $("save-yaml-btn");
  btn.disabled = true;
  btn.textContent = "Saving...";
  try {
    const res = await state.client.saveFile(
      state.yamlFile.path,
      text,
      `Update ${state.yamlFile.path}`,
      state.yamlFile.sha
    );
    state.yamlFile.sha = res.content.sha;
    showToast(`Committed ${state.yamlFile.path}`);
    setTimeout(refreshBuildStatus, 2500);
  } catch (err) {
    showToast(`Save failed: ${err.message}`, 5000);
  } finally {
    btn.disabled = false;
    btn.textContent = "Validate & Commit";
  }
}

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

async function handleMediaUpload(file) {
  if (!file) return;
  const dir = $("media-dir-select").value;
  const targetPath = `${dir}/${file.name}`;
  try {
    const buf = await file.arrayBuffer();
    await state.client.uploadBinary(targetPath, buf, `Upload ${targetPath}`);
    showToast(`Uploaded /${targetPath}`);
    await loadMediaGrid();
  } catch (err) {
    showToast(`Upload failed: ${err.message}`, 5000);
  }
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

// Wire up events
initTheme();
prefillRepoFromLocation();

$("theme-btn").addEventListener("click", () => {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  applyTheme(isDark ? "light" : "dark");
});

$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("login-error").classList.add("hidden");
  const fullRepo = $("repo-input").value.trim();
  const [owner, repo] = fullRepo.split("/");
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
$("search-input").addEventListener("input", renderItemList);
$("new-item-btn").addEventListener("click", createNewItem);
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

$("reload-yaml-btn").addEventListener("click", () => loadYamlFile(state.section.path));
$("save-yaml-btn").addEventListener("click", saveYamlFile);
$("media-dir-select").addEventListener("change", loadMediaGrid);
$("media-upload-input").addEventListener("change", (e) => {
  handleMediaUpload(e.target.files[0]);
  e.target.value = "";
});

// Auto-login if token is stored
const savedAuth = loadAuth();
if (savedAuth) {
  connect(savedAuth, Boolean(localStorage.getItem(STORAGE_KEY))).catch(() => {
    clearAuth();
  });
}
