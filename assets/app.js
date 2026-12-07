(() => {
  'use strict';

  const state = {
    book: null,
    view: 'cover',
    page: 1,
    chapter: 1,
    spreadMode: false,
    searchQuery: '',
    chartInstances: [],
    timelineCategory: 'ALL',
    timelineQuery: '',
    bibChapter: 'ALL',
    bibQuery: '',
    indexKind: 'ALL',
    indexQuery: ''
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function qs(sel, root = document) {
    return root.querySelector(sel);
  }

  function qsa(sel, root = document) {
    return [...root.querySelectorAll(sel)];
  }

  function getCssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function initTheme() {
    const saved = localStorage.getItem('monograph-theme');
    const theme = saved === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || 'light';
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('monograph-theme', next);
    if (state.view === 'atlas') {
      renderAtlasCharts();
    }
  }

  function setProgress(pct) {
    const fill = qs('#reading-progress-fill');
    if (fill) fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  }

  function updateNavActive(viewName) {
    qsa('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === viewName);
    });
  }

  function showView(viewName, opts = {}) {
    state.view = viewName;
    qsa('.view-panel').forEach((panel) => {
      panel.hidden = panel.id !== `view-${viewName}`;
    });
    updateNavActive(viewName);

    if (!opts.skipHash) {
      let targetHash = `#${viewName}`;
      if (viewName === 'book') targetHash = `#page/${state.page}`;
      else if (viewName === 'chapter') targetHash = `#chapter/${state.chapter}`;
      else if (viewName === 'search' && state.searchQuery) targetHash = `#search/${encodeURIComponent(state.searchQuery)}`;
      if (location.hash !== targetHash) {
        history.replaceState(null, '', targetHash);
      }
    }

    if (viewName === 'cover') {
      setProgress(0);
    } else if (viewName === 'book') {
      renderBookView();
      setProgress((state.page / state.book.pages.length) * 100);
    } else if (viewName === 'chapter') {
      renderChapterView();
      setProgress((state.chapter / state.book.chapters.length) * 100);
    } else if (viewName === 'atlas') {
      renderAtlasView();
      setProgress(100);
    } else if (viewName === 'timeline') {
      renderTimelineView();
      setProgress(100);
    } else if (viewName === 'bibliography') {
      renderBibliographyView();
      setProgress(100);
    } else if (viewName === 'index') {
      renderIndexView();
      setProgress(100);
    } else if (viewName === 'search') {
      renderSearchView();
      setProgress(100);
    }

    closeCitePopover();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderCoverTOC() {
    const grid = qs('#parts-grid');
    if (!grid) return;
    const parts = state.book.meta.parts;
    grid.innerHTML = parts
      .map((partName) => {
        const chs = state.book.chapters.filter((c) => c.part === partName);
        const cardsHtml = chs
          .map(
            (ch) => `
          <div class="toc-chapter-card">
            <div class="toc-ch-top">
              <span>CHAPTER ${ch.chapter} · ${escapeHtml(ch.era)}</span>
              <span>pp. ${ch.startPage}–${ch.endPage} · ${ch.wordCount.toLocaleString()} w</span>
            </div>
            <h3 class="toc-ch-title">${escapeHtml(ch.title)}</h3>
            <p class="toc-ch-sub">${escapeHtml(ch.subtitle)}</p>
            <div class="toc-ch-actions">
              <button type="button" class="btn-ghost" data-jump-page="${ch.startPage}">Read p. ${ch.startPage}</button>
              <button type="button" class="btn-ghost" data-jump-chapter="${ch.chapter}">Full Chapter</button>
            </div>
          </div>`
          )
          .join('');
        return `<section class="part-block"><h3 class="part-heading">${escapeHtml(partName)}</h3>${cardsHtml}</section>`;
      })
      .join('');
  }

  function renderSingleFolioSheet(pageObj) {
    const bookTitle = escapeHtml(state.book.meta.title);
    const total = state.book.pages.length;
    const isAldine = state.book.meta.theme === 'aldine-folio';
    let marginaliaHtml = '';
    if (isAldine) {
      const pageTerms = state.book.index
        .filter((entry) => entry.pages.includes(pageObj.page))
        .slice(0, 8);
      marginaliaHtml = `
        <aside class="folio-marginalia" aria-label="Page Marginalia">
          <div class="marginalia-block">
            <div class="marginalia-label">Folio Note</div>
            <div>Ch. ${pageObj.chapter} · ${escapeHtml(pageObj.era)}</div>
            <div style="margin-top:0.2rem;"><em>${escapeHtml(pageObj.section)}</em></div>
          </div>
          ${pageTerms.length ? `
          <div class="marginalia-block">
            <div class="marginalia-label">On This Folio</div>
            <ul class="marginalia-list">
              ${pageTerms.map((t) => `<li><button type="button" class="btn-ghost" style="padding:0.12rem 0.35rem;font-size:0.74rem;text-align:left;" data-index-filter="${escapeHtml(t.term)}">${escapeHtml(t.term)}</button></li>`).join('')}
            </ul>
          </div>` : ''}
        </aside>
      `;
    }
    return `
      <article class="folio-sheet ${pageObj.isChapterStart ? 'is-chapter-start' : ''}" data-page="${pageObj.page}">
        <header class="folio-running-header">
          <span>${bookTitle}</span>
          <span>Ch. ${pageObj.chapter} · ${escapeHtml(pageObj.section)}</span>
        </header>
        <div class="folio-content-wrap">
          <div class="folio-body">
            ${pageObj.html}
          </div>
          ${marginaliaHtml}
        </div>
        <footer class="folio-running-footer">
          <span>${escapeHtml(pageObj.part)}</span>
          <span class="folio-page-num">Page ${pageObj.page} of ${total}</span>
          <span>${pageObj.wordCount} words · ~${pageObj.readingMinutes} min</span>
        </footer>
      </article>
    `;
  }

  function renderBookView() {
    const mount = qs('#view-book');
    const pages = state.book.pages;
    const total = pages.length;
    const pIdx = Math.max(1, Math.min(total, state.page));
    state.page = pIdx;

    const current = pages[pIdx - 1];
    const canSpread = state.spreadMode && window.innerWidth >= 1180;
    let visiblePages = [current];
    if (canSpread) {
      const leftNum = pIdx % 2 === 1 ? pIdx : pIdx - 1;
      const left = pages[leftNum - 1];
      const right = pages[leftNum] || null;
      visiblePages = right ? [left, right] : [left];
    }

    const chapterOptions = state.book.chapters
      .map(
        (c) =>
          `<option value="${c.startPage}" ${c.chapter === current.chapter ? 'selected' : ''}>Ch. ${c.chapter}: ${escapeHtml(c.title)} (pp. ${c.startPage}–${c.endPage})</option>`
      )
      .join('');

    const step = canSpread ? 2 : 1;
    const prevPage = Math.max(1, pIdx - step);
    const nextPage = Math.min(total, pIdx + step);

    mount.innerHTML = `
      <div class="book-toolbar" role="region" aria-label="100-Page Folio Controls">
        <div class="toolbar-group">
          <button type="button" class="btn-secondary" id="prev-page-btn" ${pIdx <= 1 ? 'disabled' : ''}>← Prev</button>
          <span class="page-counter-badge" id="page-counter-badge">Page ${pIdx} of ${total}</span>
          <button type="button" class="btn-secondary" id="next-page-btn" ${pIdx >= total ? 'disabled' : ''}>Next →</button>
        </div>
        <div class="toolbar-group">
          <input type="range" id="page-scrubber" class="page-scrubber" min="1" max="${total}" value="${pIdx}" aria-label="Scrub through 100 pages">
          <input type="number" id="page-jump-input" class="page-jump-input" min="1" max="${total}" value="${pIdx}" aria-label="Jump to page number">
          <button type="button" class="btn-ghost" id="page-jump-go">Go</button>
        </div>
        <div class="toolbar-group">
          <select id="book-chapter-select" class="chapter-select" aria-label="Jump to Chapter">${chapterOptions}</select>
          <button type="button" class="btn-ghost" id="toggle-spread-btn">${state.spreadMode ? 'Single Page' : 'Two-Page Spread'}</button>
          <button type="button" class="btn-ghost" data-jump-chapter="${current.chapter}">Chapter View</button>
        </div>
      </div>

      <div class="folio-stage ${canSpread && visiblePages.length === 2 ? 'spread-mode' : ''}">
        ${visiblePages.map(renderSingleFolioSheet).join('')}
      </div>

      <div class="book-bottom-nav">
        <button type="button" class="btn-secondary" id="bottom-prev-btn" ${pIdx <= 1 ? 'disabled' : ''}>← Previous Page</button>
        <span class="page-counter-badge">Ch. ${current.chapter}: ${escapeHtml(current.chapterTitle)} · Page ${pIdx}/${total}</span>
        <button type="button" class="btn-secondary" id="bottom-next-btn" ${pIdx >= total ? 'disabled' : ''}>Next Page →</button>
      </div>
    `;

    qs('#prev-page-btn')?.addEventListener('click', () => goToPage(prevPage));
    qs('#bottom-prev-btn')?.addEventListener('click', () => goToPage(prevPage));
    qs('#next-page-btn')?.addEventListener('click', () => goToPage(nextPage));
    qs('#bottom-next-btn')?.addEventListener('click', () => goToPage(nextPage));

    const scrubber = qs('#page-scrubber');
    scrubber?.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      const badge = qs('#page-counter-badge');
      if (badge) badge.textContent = `Page ${val} of ${total}`;
    });
    scrubber?.addEventListener('change', (e) => goToPage(Number(e.target.value)));

    const jumpInput = qs('#page-jump-input');
    const doJump = () => {
      const n = Number(jumpInput?.value);
      if (Number.isFinite(n)) goToPage(Math.max(1, Math.min(total, Math.round(n))));
    };
    qs('#page-jump-go')?.addEventListener('click', doJump);
    jumpInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') doJump();
    });

    qs('#book-chapter-select')?.addEventListener('change', (e) => {
      goToPage(Number(e.target.value));
    });

    qs('#toggle-spread-btn')?.addEventListener('click', () => {
      state.spreadMode = !state.spreadMode;
      renderBookView();
    });
  }

  function goToPage(n) {
    state.page = Math.max(1, Math.min(state.book.pages.length, n));
    showView('book');
  }

  function renderChapterView() {
    const mount = qs('#view-chapter');
    const chNum = Math.max(1, Math.min(state.book.chapters.length, state.chapter));
    state.chapter = chNum;
    const ch = state.book.chapters[chNum - 1];

    const chListHtml = state.book.chapters
      .map(
        (c) => `
      <li>
        <button type="button" class="sidebar-ch-btn ${c.chapter === chNum ? 'active' : ''}" data-jump-chapter="${c.chapter}">
          ${c.chapter}. ${escapeHtml(c.title)}
        </button>
      </li>`
      )
      .join('');

    const secListHtml = ch.sections
      .map((s) => `<li><a href="#${escapeHtml(s.id)}" data-scroll-id="${escapeHtml(s.id)}">${escapeHtml(s.title)}</a></li>`)
      .join('');

    const figuresHtml = ch.keyFigures
      .map((f) => `<button type="button" class="tag-chip" data-index-filter="${escapeHtml(f)}">Person: ${escapeHtml(f)}</button>`)
      .join('');
    const termsHtml = ch.keyTerms
      .map((t) => `<button type="button" class="tag-chip" data-index-filter="${escapeHtml(t)}">Term: ${escapeHtml(t)}</button>`)
      .join('');

    const sourcesHtml = ch.sources
      .map((s) => `<li><span class="endnote-num">[${s.num}]</span> ${s.html}</li>`)
      .join('');

    mount.innerHTML = `
      <div class="chapter-layout">
        <aside class="chapter-sidebar">
          <div style="margin-bottom:0.85rem;">
            <button type="button" class="btn-primary" style="width:100%" data-jump-page="${ch.startPage}">Open Folio pp. ${ch.startPage}–${ch.endPage}</button>
          </div>
          <h3 class="sidebar-label">Chapters (1–12)</h3>
          <ul class="sidebar-ch-list">${chListHtml}</ul>
          ${secListHtml ? `<h3 class="sidebar-label">In This Chapter</h3><ul class="sidebar-sec-list">${secListHtml}</ul>` : ''}
        </aside>

        <article class="chapter-article">
          <header class="chapter-opener">
            <div class="chapter-opener-meta">
              <span class="chapter-part-pill">${escapeHtml(ch.part)}</span>
              <span class="chapter-era-pill">${escapeHtml(ch.era)}</span>
              <span class="chapter-part-pill">Pages ${ch.startPage}–${ch.endPage}</span>
              <span class="chapter-part-pill">${ch.wordCount.toLocaleString()} words · ~${ch.readingMinutes} min</span>
            </div>
            <div class="chapter-number-label">Chapter ${ch.chapter}</div>
            <h1 class="chapter-title">${escapeHtml(ch.title)}</h1>
            <p class="chapter-subtitle">${escapeHtml(ch.subtitle)}</p>
            ${ch.isPlaceholder ? '<div class="draft-banner">Development Preview · Awaiting completed manuscript chapter</div>' : ''}
          </header>

          <div class="chip-row">${figuresHtml}${termsHtml}</div>

          <div class="chapter-prose">${ch.fullHtml}</div>

          <section class="chapter-sources-endnote">
            <h2 class="book-h2">Sources &amp; Further Reading</h2>
            <ol class="endnote-list">${sourcesHtml}</ol>
          </section>

          <div class="book-bottom-nav" style="margin-top:2rem;">
            <button type="button" class="btn-secondary" ${chNum <= 1 ? 'disabled' : ''} data-jump-chapter="${chNum - 1}">← Chapter ${chNum - 1}</button>
            <button type="button" class="btn-ghost" data-jump-page="${ch.startPage}">View in 100-Page Folio</button>
            <button type="button" class="btn-secondary" ${chNum >= state.book.chapters.length ? 'disabled' : ''} data-jump-chapter="${chNum + 1}">Chapter ${chNum + 1} →</button>
          </div>
        </article>
      </div>
    `;

    qsa('[data-scroll-id]', mount).forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const el = document.getElementById(link.dataset.scrollId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function renderAtlasView() {
    const mount = qs('#view-atlas');
    mount.innerHTML = `
      <h2 class="section-banner">Interactive Data Atlas · ${state.book.charts.length} Historical Plates</h2>
      <div class="atlas-grid">
        ${state.book.charts
          .map(
            (c) => `
          <article class="chart-plate">
            <div class="chart-plate-eyebrow">${escapeHtml(c.plate)}</div>
            <h3>${escapeHtml(c.title)}</h3>
            <p class="chart-plate-sub">${escapeHtml(c.subtitle)}</p>
            <div class="chart-canvas-wrap">
              <canvas id="chart-${escapeHtml(c.id)}" aria-label="${escapeHtml(c.title)}"></canvas>
            </div>
            <p class="chart-takeaway">${escapeHtml(c.takeaway)}</p>
            <div class="chart-source">Source: ${escapeHtml(c.source)}</div>
          </article>`
          )
          .join('')}
      </div>
    `;
    renderAtlasCharts();
  }

  function destroyCharts() {
    for (const inst of state.chartInstances) {
      try {
        inst.destroy();
      } catch (_) {}
    }
    state.chartInstances = [];
  }

  function renderAtlasCharts() {
    destroyCharts();
    if (typeof window.Chart === 'undefined') {
      // Wait briefly if deferred script is still finishing
      setTimeout(() => {
        if (state.view === 'atlas' && typeof window.Chart !== 'undefined') renderAtlasCharts();
      }, 250);
      return;
    }

    const ink = getCssVar('--ink') || '#181c20';
    const muted = getCssVar('--ink-muted') || '#656e78';
    const rule = getCssVar('--rule') || '#cfc7b8';
    const accent = getCssVar('--accent') || '#b85023';
    const brass = getCssVar('--brass') || '#9a7228';
    const lapis = getCssVar('--lapis') || '#2d5a8a';

    const palette = {
      primary: accent,
      secondary: lapis,
      accentA: brass,
      accentB: '#4f7a5a',
      muted: muted
    };

    for (const cfg of state.book.charts) {
      const canvas = document.getElementById(`chart-${cfg.id}`);
      if (!canvas) continue;
      const datasets = cfg.datasets.map((ds) => {
        const color = palette[ds.role] || accent;
        return {
          label: ds.label,
          data: ds.data,
          type: ds.type || cfg.type,
          yAxisID: ds.yAxisID || 'y',
          borderColor: color,
          backgroundColor: (ds.type || cfg.type) === 'bar' ? `${color}CC` : `${color}28`,
          borderWidth: 2.2,
          tension: 0.22,
          pointRadius: 4,
          pointHoverRadius: 6
        };
      });

      const scales = {
        x: {
          stacked: Boolean(cfg.stacked),
          ticks: { color: ink, font: { family: "'JetBrains Mono', monospace", size: 11 } },
          grid: { color: `${rule}66` }
        },
        y: {
          stacked: Boolean(cfg.stacked),
          suggestedMin: cfg.suggestedMin,
          title: { display: Boolean(cfg.yTitle), text: cfg.yTitle || '', color: muted },
          ticks: { color: ink, font: { family: "'JetBrains Mono', monospace", size: 11 } },
          grid: { color: `${rule}88` }
        }
      };

      if (cfg.dualAxis) {
        scales.y1 = {
          position: 'right',
          title: { display: Boolean(cfg.y1Title), text: cfg.y1Title || '', color: muted },
          ticks: { color: lapis, font: { family: "'JetBrains Mono', monospace", size: 11 } },
          grid: { drawOnChartArea: false }
        };
      }

      const inst = new window.Chart(canvas, {
        type: cfg.type,
        data: { labels: cfg.labels, datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: {
              labels: {
                color: ink,
                font: { family: "'JetBrains Mono', monospace", size: 11 }
              }
            }
          },
          scales
        }
      });
      state.chartInstances.push(inst);
    }
  }

  function renderTimelineView() {
    const mount = qs('#view-timeline');
    const categories = ['ALL', ...new Set(state.book.timeline.map((e) => e.category))];
    const q = state.timelineQuery.trim().toLowerCase();
    const filtered = state.book.timeline.filter((ev) => {
      if (state.timelineCategory !== 'ALL' && ev.category !== state.timelineCategory) return false;
      if (!q) return true;
      return `${ev.year} ${ev.title} ${ev.detail} ${ev.category}`.toLowerCase().includes(q);
    });

    mount.innerHTML = `
      <h2 class="section-banner">Master Historical Timeline (${filtered.length} Milestones)</h2>
      <div class="filter-bar">
        <input type="search" id="timeline-filter-input" class="filter-input" placeholder="Filter events, dates, people…" value="${escapeHtml(state.timelineQuery)}">
        <select id="timeline-cat-select" class="chapter-select">
          ${categories.map((cat) => `<option value="${escapeHtml(cat)}" ${cat === state.timelineCategory ? 'selected' : ''}>${escapeHtml(cat === 'ALL' ? 'All Domains' : cat)}</option>`).join('')}
        </select>
      </div>
      <div class="timeline-list">
        ${filtered
          .map(
            (ev) => `
          <article class="timeline-item">
            <div class="timeline-meta">
              <span class="timeline-year">${escapeHtml(ev.year)}</span>
              <span class="chapter-part-pill">${escapeHtml(ev.category)}</span>
              <button type="button" class="page-pill" data-jump-page="${ev.page}">Ch. ${ev.chapter} · p. ${ev.page}</button>
            </div>
            <h3 style="margin:0.2rem 0;font-family:var(--font-display);font-size:1.1rem;">${escapeHtml(ev.title)}</h3>
            <p style="margin:0;color:var(--ink-soft);font-size:0.95rem;">${escapeHtml(ev.detail)}</p>
          </article>`
          )
          .join('')}
      </div>
    `;

    qs('#timeline-filter-input')?.addEventListener('input', (e) => {
      state.timelineQuery = e.target.value;
      renderTimelineView();
      const inp = qs('#timeline-filter-input');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });
    qs('#timeline-cat-select')?.addEventListener('change', (e) => {
      state.timelineCategory = e.target.value;
      renderTimelineView();
    });
  }

  function renderBibliographyView() {
    const mount = qs('#view-bibliography');
    const q = state.bibQuery.trim().toLowerCase();
    const filtered = state.book.bibliography.filter((item) => {
      if (state.bibChapter !== 'ALL' && !item.occurrences.some((o) => String(o.chapter) === state.bibChapter)) {
        return false;
      }
      if (!q) return true;
      return `${item.plain} ${item.domain || ''}`.toLowerCase().includes(q);
    });

    const chOptions = state.book.chapters
      .map((c) => `<option value="${c.chapter}" ${String(c.chapter) === state.bibChapter ? 'selected' : ''}>Chapter ${c.chapter}: ${escapeHtml(c.title)}</option>`)
      .join('');

    mount.innerHTML = `
      <h2 class="section-banner">Consolidated Master Bibliography (${filtered.length} of ${state.book.bibliography.length} Works)</h2>
      <div class="filter-bar">
        <input type="search" id="bib-filter-input" class="filter-input" placeholder="Search authors, titles, domains…" value="${escapeHtml(state.bibQuery)}">
        <select id="bib-ch-select" class="chapter-select">
          <option value="ALL">All 12 Chapters</option>
          ${chOptions}
        </select>
      </div>
      <div class="bib-list">
        ${filtered
          .map(
            (item) => `
          <article class="bib-item">
            <div>${item.html}</div>
            <div class="bib-occ-row">
              ${item.domain ? `<span class="chapter-era-pill">${escapeHtml(item.domain)}</span>` : ''}
              ${item.occurrences
                .map((o) => `<button type="button" class="page-pill" data-jump-page="${o.startPage}">Ch. ${o.chapter} [${o.sourceNum}] · p. ${o.startPage}</button>`)
                .join('')}
            </div>
          </article>`
          )
          .join('')}
      </div>
    `;

    qs('#bib-filter-input')?.addEventListener('input', (e) => {
      state.bibQuery = e.target.value;
      renderBibliographyView();
      const inp = qs('#bib-filter-input');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });
    qs('#bib-ch-select')?.addEventListener('change', (e) => {
      state.bibChapter = e.target.value;
      renderBibliographyView();
    });
  }

  function renderIndexView() {
    const mount = qs('#view-index');
    const q = state.indexQuery.trim().toLowerCase();
    const filtered = state.book.index.filter((entry) => {
      if (state.indexKind !== 'ALL' && entry.kind !== state.indexKind) return false;
      if (!q) return true;
      return entry.term.toLowerCase().includes(q);
    });

    mount.innerHTML = `
      <h2 class="section-banner">Key Figures &amp; Terms Index (${filtered.length} Entries)</h2>
      <div class="filter-bar">
        <input type="search" id="index-filter-input" class="filter-input" placeholder="Filter people, inventions, concepts…" value="${escapeHtml(state.indexQuery)}">
        <button type="button" class="btn-ghost ${state.indexKind === 'ALL' ? 'active' : ''}" data-idx-kind="ALL">All</button>
        <button type="button" class="btn-ghost ${state.indexKind === 'figure' ? 'active' : ''}" data-idx-kind="figure">Key Figures</button>
        <button type="button" class="btn-ghost ${state.indexKind === 'term' ? 'active' : ''}" data-idx-kind="term">Key Terms</button>
      </div>
      <div class="index-grid">
        ${filtered
          .map(
            (entry) => `
          <div class="index-card">
            <div class="toc-ch-top">
              <span>${entry.kind === 'figure' ? 'Key Figure' : 'Key Term'}</span>
              <span>Ch. ${entry.chapters.join(', ')}</span>
            </div>
            <div class="index-term">${escapeHtml(entry.term)}</div>
            <div class="index-pages">
              ${entry.pages.slice(0, 14).map((p) => `<button type="button" class="page-pill" data-jump-page="${p}">p. ${p}</button>`).join('')}
              ${entry.pages.length > 14 ? `<span class="chapter-part-pill">+${entry.pages.length - 14} more</span>` : ''}
            </div>
          </div>`
          )
          .join('')}
      </div>
    `;

    qs('#index-filter-input')?.addEventListener('input', (e) => {
      state.indexQuery = e.target.value;
      renderIndexView();
      const inp = qs('#index-filter-input');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    });
    qsa('[data-idx-kind]', mount).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.indexKind = btn.dataset.idxKind;
        renderIndexView();
      });
    });
  }

  function highlightSnippet(text, query) {
    const lower = text.toLowerCase();
    const idx = lower.indexOf(query.toLowerCase());
    if (idx === -1) return escapeHtml(text.slice(0, 220)) + '…';
    const start = Math.max(0, idx - 85);
    const end = Math.min(text.length, idx + query.length + 145);
    const prefix = start > 0 ? '…' : '';
    const suffix = end < text.length ? '…' : '';
    const before = escapeHtml(text.slice(start, idx));
    const match = escapeHtml(text.slice(idx, idx + query.length));
    const after = escapeHtml(text.slice(idx + query.length, end));
    return `${prefix}${before}<mark>${match}</mark>${after}${suffix}`;
  }

  function renderSearchView() {
    const mount = qs('#view-search');
    const q = state.searchQuery.trim();
    if (!q) {
      mount.innerHTML = `<h2 class="section-banner">Full-Text Search</h2><p>Type a keyword in the header search bar to search across all 100 pages.</p>`;
      return;
    }

    const qLower = q.toLowerCase();
    const results = [];
    for (const p of state.book.pages) {
      const hay = `${p.chapterTitle} ${p.section} ${p.plainText}`;
      const hayLower = hay.toLowerCase();
      if (!hayLower.includes(qLower)) continue;
      let count = 0;
      let pos = 0;
      while ((pos = hayLower.indexOf(qLower, pos)) !== -1) {
        count++;
        pos += qLower.length;
      }
      results.push({
        page: p.page,
        chapter: p.chapter,
        chapterTitle: p.chapterTitle,
        section: p.section,
        count,
        snippet: highlightSnippet(p.plainText, q)
      });
    }
    results.sort((a, b) => b.count - a.count || a.page - b.page);

    mount.innerHTML = `
      <h2 class="section-banner">Search Results for “${escapeHtml(q)}” (${results.length} matching pages)</h2>
      <div class="search-results-list">
        ${results.length === 0 ? '<p>No matching pages found. Try another historical figure, invention, date, or concept.</p>' : ''}
        ${results
          .slice(0, 50)
          .map(
            (r) => `
          <article class="search-result-card" data-jump-page="${r.page}">
            <div class="toc-ch-top">
              <span>Page ${r.page} of 100 · Chapter ${r.chapter}: ${escapeHtml(r.chapterTitle)}</span>
              <span>${r.count} match${r.count > 1 ? 'es' : ''}</span>
            </div>
            <div style="font-family:var(--font-display);font-weight:600;margin:0.2rem 0;">${escapeHtml(r.section)}</div>
            <p style="margin:0;font-size:0.92rem;color:var(--ink-soft);">${r.snippet}</p>
          </article>`
          )
          .join('')}
      </div>
    `;
  }

  function openCitePopover(btn) {
    const chNum = Number(btn.dataset.ch);
    const citeNum = Number(btn.dataset.cite);
    const ch = state.book.chapters.find((c) => c.chapter === chNum);
    const src = ch?.sources.find((s) => s.num === citeNum);

    const pop = qs('#cite-popover');
    const lbl = qs('#cite-popover-label');
    const body = qs('#cite-popover-body');
    if (!pop || !lbl || !body) return;

    lbl.textContent = `Chapter ${chNum} · Source [${citeNum}]`;
    body.innerHTML = src
      ? `${src.html}<div style="margin-top:0.55rem;"><button type="button" class="btn-ghost" id="pop-view-bib">View in Master Bibliography</button></div>`
      : `<em>Source [${citeNum}] not found in Chapter ${chNum} bibliography.</em>`;

    pop.hidden = false;
    const rect = btn.getBoundingClientRect();
    const top = Math.min(window.innerHeight - 200, Math.max(16, rect.bottom + 8));
    const left = Math.min(window.innerWidth - 440, Math.max(16, rect.left - 80));
    pop.style.top = `${top}px`;
    pop.style.left = `${left}px`;

    qs('#pop-view-bib')?.addEventListener('click', () => {
      state.bibChapter = String(chNum);
      state.bibQuery = '';
      closeCitePopover();
      showView('bibliography');
    });
  }

  function closeCitePopover() {
    const pop = qs('#cite-popover');
    if (pop) pop.hidden = true;
  }

  function populatePrintBook() {
    const mount = qs('#print-book-mount');
    if (!mount || mount.dataset.populated === '1') return;
    const coverHtml = `
      <div class="print-cover">
        <h1>${escapeHtml(state.book.meta.title)}</h1>
        <p>${escapeHtml(state.book.meta.subtitle)}</p>
        <p>${escapeHtml(state.book.meta.editionNote)} · ${state.book.stats.totalWords.toLocaleString()} Words · 100 Pages</p>
      </div>
    `;
    const pagesHtml = state.book.pages
      .map(
        (p) => `
      <section class="print-page">
        <div class="print-page-head">
          <span>${escapeHtml(state.book.meta.title)}</span>
          <span>Ch. ${p.chapter} · ${escapeHtml(p.section)}</span>
        </div>
        <div>${p.html}</div>
        <div class="print-page-foot">
          <span>${escapeHtml(p.part)}</span>
          <span>Page ${p.page} of ${state.book.pages.length}</span>
        </div>
      </section>`
      )
      .join('');
    mount.innerHTML = coverHtml + pagesHtml;
    mount.dataset.populated = '1';
  }

  function handleHashRoute() {
    const h = location.hash || '#cover';
    if (h.startsWith('#page/') || h.startsWith('#page=')) {
      const num = Number(h.replace(/^#page[\/=]/, ''));
      if (Number.isFinite(num) && num >= 1) {
        state.page = Math.min(state.book.pages.length, Math.round(num));
        showView('book', { skipHash: true });
        return;
      }
    }
    if (h.startsWith('#chapter/')) {
      const num = Number(h.replace('#chapter/', ''));
      if (Number.isFinite(num) && num >= 1) {
        state.chapter = Math.min(state.book.chapters.length, Math.round(num));
        showView('chapter', { skipHash: true });
        return;
      }
    }
    if (h.startsWith('#search/')) {
      state.searchQuery = decodeURIComponent(h.replace('#search/', ''));
      const inp = qs('#global-search-input');
      if (inp) inp.value = state.searchQuery;
      showView('search', { skipHash: true });
      return;
    }
    const simple = h.replace('#', '');
    if (['cover', 'book', 'chapter', 'atlas', 'timeline', 'bibliography', 'index', 'search'].includes(simple)) {
      showView(simple, { skipHash: true });
    } else {
      showView('cover', { skipHash: true });
    }
  }

  function wireGlobalEvents() {
    document.addEventListener('click', (e) => {
      const citeBtn = e.target.closest('.cite-badge');
      if (citeBtn) {
        e.stopPropagation();
        openCitePopover(citeBtn);
        return;
      }
      if (!e.target.closest('#cite-popover')) {
        closeCitePopover();
      }

      const navTarget = e.target.closest('[data-nav]');
      if (navTarget) {
        showView(navTarget.dataset.nav);
        return;
      }

      const jumpPage = e.target.closest('[data-jump-page]');
      if (jumpPage) {
        goToPage(Number(jumpPage.dataset.jumpPage));
        return;
      }

      const jumpChapter = e.target.closest('[data-jump-chapter]');
      if (jumpChapter) {
        state.chapter = Number(jumpChapter.dataset.jumpChapter);
        showView('chapter');
        return;
      }

      const idxChip = e.target.closest('[data-index-filter]');
      if (idxChip) {
        state.indexKind = 'ALL';
        state.indexQuery = idxChip.dataset.indexFilter;
        showView('index');
      }
    });

    qs('#start-reading-btn')?.addEventListener('click', () => goToPage(1));
    qs('#theme-toggle')?.addEventListener('click', toggleTheme);
    qs('#cite-popover-close')?.addEventListener('click', closeCitePopover);
    qs('#print-book-btn')?.addEventListener('click', () => {
      populatePrintBook();
      window.print();
    });

    window.addEventListener('beforeprint', populatePrintBook);

    const searchInput = qs('#global-search-input');
    let searchTimer = null;
    searchInput?.addEventListener('input', (e) => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.searchQuery = e.target.value;
        if (state.searchQuery.trim().length >= 2) {
          showView('search');
        }
      }, 220);
    });
    searchInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        clearTimeout(searchTimer);
        state.searchQuery = searchInput.value;
        showView('search');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCitePopover();
        return;
      }
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (state.view === 'book') {
        const step = state.spreadMode && window.innerWidth >= 1180 ? 2 : 1;
        if (e.key === 'ArrowLeft' && state.page > 1) {
          goToPage(Math.max(1, state.page - step));
        } else if (e.key === 'ArrowRight' && state.page < state.book.pages.length) {
          goToPage(Math.min(state.book.pages.length, state.page + step));
        }
      }
    });

    window.addEventListener('hashchange', handleHashRoute);
  }

  async function boot() {
    initTheme();
    if (window.__BOOK_DATA__) {
      state.book = window.__BOOK_DATA__;
    } else {
      const resp = await fetch('data/book.json');
      state.book = await resp.json();
    }
    renderCoverTOC();
    wireGlobalEvents();
    handleHashRoute();
  }

  document.addEventListener('DOMContentLoaded', () => {
    boot().catch((err) => {
      console.error('Failed to initialize book application:', err);
    });
  });
})();
