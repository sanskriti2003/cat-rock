// ============================================================
// qa.js — QA: concept log, practice tracker, chapter grid
// ============================================================

const QA = {
  qaChart: null,
  activeTab: 'concept',

  init() {
    this.bindTabs();
    this.bindConceptForm();
    this.bindPracticeForm();
    this.setDefaultDate();
  },

  setDefaultDate() {
    const today = Storage.todayKey();
    const tpDate = document.getElementById('tp-date');
    if (tpDate) tpDate.value = today;
  },

  render() {
    this.renderTab(this.activeTab);
    this.updateDailyTarget();
  },

  // ── TABS ───────────────────────────────────────────────
  bindTabs() {
    document.querySelectorAll('#qa-tabs .tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#qa-tabs .tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.activeTab = tab.dataset.tab;
        ['concept','practice','chapters','mental'].forEach(t => {
          const el = document.getElementById(`qa-tab-${t}`);
          if (el) el.style.display = t === this.activeTab ? 'block' : 'none';
        });
        this.renderTab(this.activeTab);
      });
    });
  },

  renderTab(tab) {
    switch (tab) {
      case 'concept':  this.renderConcept(); break;
      case 'practice': this.renderPractice(); break;
      case 'chapters': this.renderChapters(); break;
      case 'mental':   this.renderMentalMaths(); break;
    }
  },

  updateDailyTarget() {
    const isWknd = App.isWeekend();
    const target = isWknd ? DATA.targets.weekend.qaQuestions : DATA.targets.weekday.qaQuestions;
    const el = document.getElementById('qa-daily-target');
    if (el) el.textContent = target;
    this.updatePracticeProgress();
  },

  // ── CONCEPT TAB ────────────────────────────────────────
  bindConceptForm() {
    const bookSel = document.getElementById('concept-book');
    const chapSel = document.getElementById('concept-chapter');

    bookSel?.addEventListener('change', () => {
      const book = parseInt(bookSel.value);
      chapSel.innerHTML = '<option value="">Select Chapter</option>';
      if (!book) return;
      DATA.qaChapters
        .filter(c => c.book === book)
        .forEach(c => {
          const opt = document.createElement('option');
          opt.value = c.id;
          opt.textContent = c.name;
          chapSel.appendChild(opt);
        });
    });

    document.getElementById('concept-log-btn')?.addEventListener('click', () => {
      const book    = document.getElementById('concept-book')?.value;
      const chapter = document.getElementById('concept-chapter')?.value;
      const notes   = document.getElementById('concept-notes')?.value.trim();
      const chapName = document.getElementById('concept-chapter')?.options[document.getElementById('concept-chapter').selectedIndex]?.text;

      if (!book || !chapter) return App.toast('Please select book and chapter', 'error');

      Storage.addConceptSession({ book, chapter: chapName, notes });
      document.getElementById('concept-notes').value = '';
      document.getElementById('concept-book').value = '';
      document.getElementById('concept-chapter').innerHTML = '<option value="">Select Book first</option>';

      App.toast('Concept session logged! Rocky approves.', 'success');
      this.renderConcept();
    });
  },

  renderConcept() {
    const todayConcept = Storage.getTodayConcept();
    const banner = document.getElementById('concept-done-banner');
    if (banner) banner.style.display = todayConcept ? 'flex' : 'none';

    const log = Storage.getConceptLog().slice(0, 10);
    const container = document.getElementById('concept-history');
    if (!container) return;

    if (!log.length) {
      container.innerHTML = `<div class="empty-state"><div class="es-icon">🧠</div><div class="es-text">No concept sessions logged. Rocky is waiting.</div></div>`;
      return;
    }

    container.innerHTML = log.map(e => `
      <div class="card-sm mb-8" style="display:flex; justify-content:space-between; align-items:flex-start">
        <div>
          <div style="font-size:13px; font-weight:600; color:var(--text)">${e.chapter || '—'}</div>
          <div style="font-size:11px; color:var(--text-dim); margin-top:2px">${App.formatDate(e.date)} · Book ${e.book}</div>
          ${e.notes ? `<div style="font-size:12px; color:var(--text-muted); margin-top:4px; font-style:italic">"${e.notes}"</div>` : ''}
        </div>
        <span class="rc-badge medium">${App.formatDate(e.date)}</span>
      </div>
    `).join('');
  },

  // ── PRACTICE TAB ───────────────────────────────────────
  bindPracticeForm() {
    document.getElementById('qa-prac-btn')?.addEventListener('click', () => {
      const chapter = document.getElementById('qa-prac-chapter')?.value.trim();
      const count   = parseInt(document.getElementById('qa-prac-count')?.value) || 0;
      const diff    = document.getElementById('qa-prac-diff')?.value;

      if (!chapter) return App.toast('Please enter chapter / topic', 'error');
      if (count < 1) return App.toast('Please enter number of questions', 'error');

      Storage.addQAEntry({ chapter, questions: count, difficulty: diff });
      document.getElementById('qa-prac-chapter').value = '';
      document.getElementById('qa-prac-count').value = '';

      App.toast(`${count} questions logged. Rocky notes the accumulation.`, 'success');
      this.renderPractice();
    });
  },

  renderPractice() {
    this.updatePracticeProgress();
    this.renderPracticeChart();
    this.renderPracticeHistory();
  },

  updatePracticeProgress() {
    const isWknd = App.isWeekend();
    const target = isWknd ? DATA.targets.weekend.qaQuestions : DATA.targets.weekday.qaQuestions;
    const count  = Storage.getTodayQACount();
    const pct    = Math.min(100, Math.round((count / target) * 100));

    const countEl = document.getElementById('qa-today-count');
    if (countEl) countEl.textContent = count;

    const bar = document.getElementById('qa-prog-bar');
    if (bar) bar.style.width = `${pct}%`;

    const pctEl = document.getElementById('qa-pct');
    if (pctEl) pctEl.textContent = `${pct}%`;

    const targEl = document.getElementById('qa-daily-target');
    if (targEl) targEl.textContent = target;
  },

  renderPracticeChart() {
    const canvas = document.getElementById('qa-chart');
    if (!canvas) return;
    if (this.qaChart) { this.qaChart.destroy(); this.qaChart = null; }

    const weekly = Storage.getWeeklyQA();
    const labels = Object.keys(weekly).map(d => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }));
    const data   = Object.values(weekly);
    const target = App.isWeekend() ? DATA.targets.weekend.qaQuestions : DATA.targets.weekday.qaQuestions;

    this.qaChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Questions',
          data,
          backgroundColor: data.map(v => v >= target ? 'rgba(52,211,153,0.7)' : 'rgba(245,158,11,0.7)'),
          borderRadius: 4,
        }, {
          label: `Target (${target})`,
          data: Array(data.length).fill(target),
          type: 'line',
          borderColor: 'rgba(167,139,250,0.5)',
          borderWidth: 1,
          borderDash: [4, 4],
          pointRadius: 0,
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { labels: { color: '#94a3b8', font: { size: 11 } } } },
        scales: {
          x: { ticks: { color: '#475569', font: { size: 10 } }, grid: { color: '#1e1e32' } },
          y: { ticks: { color: '#475569', font: { size: 10 } }, grid: { color: '#1e1e32' }, beginAtZero: true },
        }
      }
    });
  },

  renderPracticeHistory() {
    const today = Storage.todayKey();
    const log = Storage.getQALog().filter(e => e.date === today);
    const container = document.getElementById('qa-prac-history');
    if (!container) return;

    if (!log.length) {
      container.innerHTML = `<div class="empty-state"><div class="es-icon">📐</div><div class="es-text">No practice logged today.</div></div>`;
      return;
    }

    const diffColor = { easy: 'green', medium: 'amber', hard: 'red' };
    container.innerHTML = log.map(e => `
      <div class="card-sm mb-8 flex justify-between items-center">
        <div>
          <span class="rc-badge ${diffColor[e.difficulty] || 'medium'}">${e.difficulty || 'medium'}</span>
          <span style="font-size:13px; font-weight:600">${e.chapter}</span>
        </div>
        <span style="font-size:18px; font-weight:800; color:var(--amber)">${e.questions}Q</span>
      </div>
    `).join('');
  },

  // ── CHAPTERS TAB ───────────────────────────────────────
  renderChapters() {
    const grid = document.getElementById('qa-chapter-grid');
    if (!grid) return;
    const progress = Storage.getChapterProgress();
    const stateLabels = ['Not Started', 'In Progress', 'Complete', 'Revised'];

    // Group by book
    const books = [1, 2, 3, 4];
    grid.innerHTML = books.map(book => {
      const chapters = DATA.qaChapters.filter(c => c.book === book);
      const header = `<div class="dilr-book-header" style="color:var(--amber-dim); grid-column: 1/-1">${chapters[0]?.bookLabel}</div>`;
      const chips = chapters.map(c => {
        const state = progress[c.id] || 0;
        return `
          <div class="chapter-chip state-${state}" data-id="${c.id}">
            <div class="chip-book">${c.bookLabel}</div>
            <div class="chip-name">${c.name}</div>
            <span class="chip-state">${stateLabels[state]}</span>
          </div>`;
      }).join('');
      return header + chips;
    }).join('');

    grid.querySelectorAll('.chapter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const id = chip.dataset.id;
        const newState = Storage.cycleChapter(id);
        const stateNames = ['Not Started', 'In Progress', 'Complete', 'Revised'];
        App.toast(`${stateNames[newState]}`, 'success');
        this.renderChapters();
      });
    });
  },

  // ── MENTAL MATHS TAB ───────────────────────────────────
  renderMentalMaths() {
    const best = Storage.getTodayBestScore('mental');
    const allBest = Storage.getBestScore('mental');
    const scores = Storage.getGameScores('mental');
    const todaySessions = scores.filter(s => s.date === Storage.todayKey()).length;

    document.getElementById('mm-best').textContent = best ? `${best.score}/${best.total}` : '—';
    document.getElementById('mm-all-best').textContent = allBest ? `${allBest.score}/${allBest.total}` : '—';
    document.getElementById('mm-sessions').textContent = todaySessions;
  },

  initMentalMathsBtn() {
    document.getElementById('mm-start-btn')?.addEventListener('click', () => {
      Games.startGame('mental');
    });
  },
};

// Bind after DOM ready
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('mm-start-btn')?.addEventListener('click', () => Games.startGame('mental'));
});
