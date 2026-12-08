/* Progressive enhancement; research remains readable without JavaScript. */
(() => {
  'use strict';
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#primary-nav');
  const closeMenu = () => {
    if (menu) menu.setAttribute('aria-expanded', 'false');
    if (nav) nav.classList.remove('is-open');
  };
  if (menu && nav) {
    menu.addEventListener('click', () => {
      const open = menu.getAttribute('aria-expanded') !== 'true';
      menu.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    });
    nav.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
    document.addEventListener('click', event => {
      if (!event.target.closest('.header-inner')) closeMenu();
      document.querySelectorAll('.nav-more[open]').forEach(details => {
        if (!details.contains(event.target)) details.open = false;
      });
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      const wasOpen = menu.getAttribute('aria-expanded') === 'true';
      const more = document.querySelector('.nav-more[open]');
      if (more) { more.open = false; more.querySelector('summary').focus(); }
      closeMenu();
      if (wasOpen) menu.focus();
    });
  }
  const search = document.querySelector('#publication-search');
  const papers = [...document.querySelectorAll('[data-paper]')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  let selectedYear = 'all';
  const updatePapers = () => {
    const query = search ? search.value.trim().toLocaleLowerCase() : '';
    let count = 0;
    papers.forEach(paper => {
      const match = (selectedYear === 'all' || paper.dataset.year === selectedYear)
        && paper.textContent.toLocaleLowerCase().includes(query);
      paper.hidden = !match;
      if (match) count++;
    });
    const countLabel = document.querySelector('#publication-count');
    if (countLabel) countLabel.textContent = `${count} ${count === 1 ? 'publication' : 'publications'}`;
    const empty = document.querySelector('#no-publications');
    if (empty) empty.hidden = count !== 0;
  };
  if (search) search.addEventListener('input', updatePapers);
  filters.forEach(button => button.addEventListener('click', () => {
    selectedYear = button.dataset.filter;
    filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
    updatePapers();
  }));
  document.querySelectorAll('[data-copy-citation]').forEach(button => {
    button.addEventListener('click', async () => {
      const block = button.closest('.citation-block');
      const status = block.querySelector('.copy-status');
      try {
        if (!navigator.clipboard) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(block.querySelector('code').textContent.trim());
        status.textContent = 'Citation copied.';
        button.textContent = 'Copied';
        setTimeout(() => { button.textContent = 'Copy BibTeX'; }, 2500);
      } catch (_) {
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(block.querySelector('code'));
          selection.removeAllRanges();
          selection.addRange(range);
        }
        status.textContent = 'Citation selected. Use your device’s copy command.';
      }
    });
  });
})();
