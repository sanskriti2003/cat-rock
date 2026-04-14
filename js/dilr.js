// ============================================================
// dilr.js — DILR: daily sets logger, chapter progress grid
// ============================================================

const DILR = {
  activeTab: 'sets',

  init() {
    this.bindTabs();
    this.bindSetForm();
  },

  render() {
    this.renderTab(this.activeTab);
  },

  // ── TABS ───────────────────────────────────────────────
  bindTabs() {
    document.querySelectorAll('#dilr-tabs .tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#dilr-tabs .tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.activeTab = tab.dataset.tab;
        ['sets','chapters'].forEach(t => {
          const el = document.getElementById(`dilr-tab-${t}`);
          if (el) el.style.display = t === this.activeTab ? 'block' : 'none';
        });
        this.renderTab(this.activeTab);
      });
    });
  },

  renderTab(tab) {
    if (tab === 'sets')     this.renderSets();
    if (tab === 'chapters') this.renderChapters();
  },

  // ── SETS TAB ───────────────────────────────────────────
  bindSetForm() {
    document.getElementById('dilr-log-btn')?.addEventListener('click', () => {
      const topic     = document.getElementById('dilr-topic')?.value.trim();
      const timeMins  = parseInt(document.getElementById('dilr-time')?.value) || 0;
      const attempted = parseInt(document.getElementById('dilr-attempted')?.value) || 0;
      const correct   = parseInt(document.getElementById('dilr-correct')?.value) || null;

      if (!topic) return App.toast('Please enter chapter / topic', 'error');

      Storage.addDILRSet({ topic, timeMins, attempted, correct });

      // Reset
      ['dilr-topic','dilr-time','dilr-attempted','dilr-correct'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });

      const sets = Storage.getTodayDILRSets().length;
      const target = App.isWeekend() ? DATA.targets.weekend.dilrSets : DATA.targets.weekday.dilrSets;
      App.toast(sets >= target
        ? `Set ${sets} logged. Target met! Rocky is satisfied.`
        : `Set ${sets} logged. ${target - sets} more to go.`,
        'success');

      this.renderSets();
    });
  },

  renderSets() {
    const sets   = Storage.getTodayDILRSets();
    const target = App.isWeekend() ? DATA.targets.weekend.dilrSets : DATA.targets.weekday.dilrSets;
    const pct    = Math.min(100, Math.round((sets.length / target) * 100));

    document.getElementById('dilr-today-count').textContent = sets.length;
    document.getElementById('dilr-today-target').textContent = target;
    document.getElementById('dilr-prog-bar').style.width = `${pct}%`;

    const container = document.getElementById('dilr-sets-list');
    if (!container) return;

    if (!sets.length) {
      container.innerHTML = `<div class="empty-state"><div class="es-icon">🔢</div><div class="es-text">No sets logged today. Rocky is waiting. ${target} sets. Minimum.</div></div>`;
      return;
    }

    container.innerHTML = sets.map((s, i) => `
      <div class="card-sm mb-8">
        <div class="flex justify-between items-center">
          <div>
            <div style="font-size:13px; font-weight:700; color:var(--green)">Set ${i + 1}</div>
            <div style="font-size:14px; font-weight:600; color:var(--text); margin-top:2px">${s.topic}</div>
          </div>
          <button class="btn btn-danger" onclick="DILR.deleteSet(${s.id})">✕</button>
        </div>
        <div class="flex gap-12 mt-8" style="font-size:12px; color:var(--text-muted)">
          ${s.timeMins ? `<span>⏱ ${s.timeMins} min</span>` : ''}
          ${s.attempted ? `<span>📊 ${s.attempted} Qs attempted</span>` : ''}
          ${s.correct !== null && s.correct !== undefined ? `<span style="color:var(--green)">✓ ${s.correct} correct</span>` : ''}
        </div>
      </div>
    `).join('');
  },

  deleteSet(id) {
    Storage.deleteDILRSet(Storage.todayKey(), id);
    this.renderSets();
    App.toast('Set removed.', 'success');
  },

  // ── CHAPTERS TAB ───────────────────────────────────────
  renderChapters() {
    const grid = document.getElementById('dilr-chapter-grid');
    if (!grid) return;
    const progress = Storage.getChapterProgress();
    const stateLabels = ['Not Started', 'In Progress', 'Done'];

    const books = ['DI Book', 'LR Book 2', 'LR Book 1'];
    grid.innerHTML = books.map(book => {
      const chapters = DATA.dilrChapters.filter(c => c.book === book);
      const header = `<div class="dilr-book-header">${book}</div>`;
      const chips = `<div class="chapter-grid mb-12">${chapters.map(c => {
        const raw   = progress[c.id] || 0;
        const state = Math.min(2, raw); // DILR only 3 states
        const phaseColor = c.phase === 1 ? 'var(--green)' : 'var(--cyan-dim)';
        return `
          <div class="chapter-chip state-${state}" data-id="${c.id}" style="position:relative">
            <div class="chip-book" style="color:${phaseColor}">Phase ${c.phase}</div>
            <div class="chip-name">${c.name}</div>
            <span class="chip-state">${stateLabels[state]}</span>
          </div>`;
      }).join('')}</div>`;
      return header + chips;
    }).join('');

    grid.querySelectorAll('.chapter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const id = chip.dataset.id;
        const progress = Storage.getChapterProgress();
        const curr = Math.min(2, progress[id] || 0);
        const next = (curr + 1) % 3;
        Storage.setChapterState(id, next);
        const labels = ['Not Started', 'In Progress', 'Done'];
        App.toast(labels[next], 'success');
        this.renderChapters();
      });
    });
  },
};
