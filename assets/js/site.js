(() => {
  const root = document.documentElement;
  const body = document.body;
  root.classList.add("js");

  const languageButton = document.getElementById("lang-toggle");
  const menuButton = document.getElementById("menu-toggle");
  const navigation = document.getElementById("site-nav");
  const select = document.getElementById("paper-filter");
  const filterLabel = document.getElementById("filter-label");
  const publications = [...document.querySelectorAll(".pub")];
  const filters = document.querySelectorAll(".pub-filter button");
  const shortcuts = document.querySelectorAll("[data-jump]");
  const showAll = document.querySelector(".show-all");
  const isChinese = () => root.classList.contains("lang-zh");
  const translate = (en, zh) => isChinese() ? zh : en;
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
  document.querySelector(`[data-nav="${body.dataset.current}"]`)?.setAttribute("aria-current", "page");

  function applyFilter(group) {
    if (!select) return;
    select.value = group;
    const isCustom = group !== "all" && group !== "accepted";
    filterLabel.textContent = isCustom
      ? select.selectedOptions[0].textContent
      : translate("Filter", "筛选");
    select.parentNode.classList.toggle("is-filtered", isCustom);
    filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.filter === group)));
    shortcuts.forEach(link => {
      if (isCustom && link.dataset.jump === group) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    publications.forEach(paper => {
      paper.hidden = !paper.dataset.groups.split(" ").includes(group);
    });
    showAll.hidden = group === "all";
    const count = publications.filter(paper => !paper.hidden).length;
    document.getElementById("pub-count").textContent = translate(`${count} results`, `共 ${count} 条结果`);
  }

  function setLanguage(language) {
    const chinese = language === "zh";
    root.classList.toggle("lang-zh", chinese);
    root.lang = chinese ? "zh-CN" : "en";
    navigation?.setAttribute("aria-label", chinese ? "主导航" : "Main navigation");
    document.querySelector(".brand").setAttribute("aria-label", translate("Yidan Huang — Home", "黄一丹 — 首页"));
    menuButton.setAttribute("aria-label", translate("Open menu", "打开菜单"));
    document.querySelectorAll('img[src="/assets/img/yidan-portrait.webp"]').forEach(img => {
      img.alt = chinese ? "黄一丹的照片" : "Portrait of Yidan Huang";
    });
    if (languageButton) {
      languageButton.setAttribute("aria-label", chinese ? "Switch to English" : "切换到中文");
      languageButton.setAttribute("aria-pressed", String(chinese));
    }
    if (select) {
      const label = translate("Filter publications", "筛选论文");
      document.querySelector(".pub-filter").setAttribute("aria-label", label);
      select.setAttribute("aria-label", label);
      for (const option of select.options) {
        option.dataset.en ??= option.textContent;
        option.textContent = translate(option.dataset.en, option.dataset.zh);
      }
      applyFilter(select.value);
    }
    const cvDownload = document.getElementById("cv-download");
    if (cvDownload) {
      const name = chinese ? "Yidan-Huang-CV-zh.pdf" : "Yidan-Huang-CV-en.pdf";
      cvDownload.href = `/assets/${name}`;
      cvDownload.setAttribute("download", name);
    }
    try { localStorage.setItem("yidan-lang", chinese ? "zh" : "en"); } catch (_) {}
  }

  setLanguage(isChinese() ? "zh" : "en");
  languageButton?.addEventListener("click", () => {
    closeMenu();
    const language = isChinese() ? "en" : "zh";
    setLanguage(language);
    const url = new URL(location.href);
    if (url.searchParams.has("lang")) {
      url.searchParams.set("lang", language);
      history.replaceState(null, "", url);
    }
  });

  function closeMenu() {
    body.classList.remove("menu-open");
    menuButton?.setAttribute("aria-expanded", "false");
    menuButton?.setAttribute("aria-label", translate("Open menu", "打开菜单"));
  }
  menuButton?.addEventListener("click", () => {
    const open = body.classList.toggle("menu-open");
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? translate("Close menu", "关闭菜单") : translate("Open menu", "打开菜单"));
    if (open) navigation.querySelector("a").focus();
  });
  navigation?.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && body.classList.contains("menu-open")) {
      closeMenu();
      menuButton.focus();
    }
  });
  document.addEventListener("click", event => {
    if (body.classList.contains("menu-open") && !event.target.closest(".site-header")) closeMenu();
  });
  matchMedia("(max-width: 820px)").addEventListener("change", closeMenu);

  if (body.classList.contains("article-page")) {
    const bar = document.createElement("div");
    bar.className = "reading-progress";
    bar.setAttribute("aria-hidden", "true");
    body.append(bar);
    const updateProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 1;
      bar.style.transform = `scaleX(${progress})`;
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
    updateProgress();
  }

  if (!select) return;
  select.addEventListener("change", () => applyFilter(select.value));
  filters.forEach(button => button.addEventListener("click", () => applyFilter(button.dataset.filter)));
  shortcuts.forEach(link => link.addEventListener("click", () => {
    applyFilter(link.dataset.jump);
    document.getElementById("publication-title").focus({preventScroll:true});
  }));
  showAll.addEventListener("click", () => {
    const nextPaper = publications.find(paper => paper.hidden);
    applyFilter("all");
    nextPaper?.querySelector("h3 a").focus();
  });

  function followPaperLink() {
    const target = publications.find(paper => paper.id === location.hash.slice(1));
    if (target?.hidden) {
      applyFilter("all");
      target.scrollIntoView();
    }
  }
  window.addEventListener("hashchange", followPaperLink);
  followPaperLink();
})();
