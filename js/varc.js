// ============================================================
// varc.js — VARC section: WPM tracker, grammar, VA, RC unlock
// ============================================================

const VARC = {
  wpmChart: null,
  activeTab: 'speed',

  init() {
    this.bindTabs();
    this.bindWPMForm();
  },

  render() {
    this.renderTab(this.activeTab);
    this.updateWPMSummary();
  },

  // ── TABS ───────────────────────────────────────────────
  bindTabs() {
    document.querySelectorAll('#varc-tabs .tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#varc-tabs .tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.activeTab = tab.dataset.tab;
        document.querySelectorAll('.varc-tab').forEach(t => t.style.display = 'none');
        document.getElementById(`varc-tab-${this.activeTab}`).style.display = 'block';
        this.renderTab(this.activeTab);
      });
    });
  },

  renderTab(tab) {
    switch (tab) {
      case 'speed':   this.renderSpeed(); break;
      case 'grammar': this.renderGrammar(); break;
      case 'va':      this.renderVA(); break;
      case 'rc':      this.renderRC(); break;
    }
  },

  // ── WPM SUMMARY (shown on all tabs) ───────────────────
  updateWPMSummary() {
    const avg = Storage.getAvgWPM(7);
    const target = DATA.targets.wpmTarget;
    const pct = Math.min(100, Math.round((avg / target) * 100));

    const numEl = document.getElementById('wpm-current');
    if (numEl) numEl.textContent = avg || 0;

    const bar = document.getElementById('wpm-prog-bar');
    if (bar) bar.style.width = `${pct}%`;

    const gapEl = document.getElementById('wpm-gap-label');
    if (gapEl) {
      const gap = Math.max(0, target - avg);
      gapEl.textContent = avg >= target ? '✅ Target reached!' : `${gap} to go`;
    }

    const unlocked = document.getElementById('wpm-unlocked');
    if (unlocked) unlocked.style.display = avg >= target ? 'block' : 'none';
  },

  // ── SPEED TAB ──────────────────────────────────────────
  bindWPMForm() {
    const wordsEl = document.getElementById('wpm-words');
    const minsEl  = document.getElementById('wpm-mins');
    const secsEl  = document.getElementById('wpm-secs');
    const preview = document.getElementById('wpm-preview');

    const calcWPM = () => {
      const words = parseInt(wordsEl?.value) || 0;
      const mins  = parseFloat(minsEl?.value) || 0;
      const secs  = parseFloat(secsEl?.value) || 0;
      const totalMins = mins + secs / 60;
      if (words > 0 && totalMins > 0) {
        const wpm = Math.round(words / totalMins);
        if (preview) preview.textContent = wpm;
      } else {
        if (preview) preview.textContent = '—';
      }
    };

    [wordsEl, minsEl, secsEl].forEach(el => el?.addEventListener('input', calcWPM));

    document.getElementById('wpm-log-btn')?.addEventListener('click', () => {
      const article = document.getElementById('wpm-article')?.value.trim();
      const url     = document.getElementById('wpm-url')?.value.trim();
      const words   = parseInt(wordsEl?.value) || 0;
      const mins    = parseFloat(minsEl?.value) || 0;
      const secs    = parseFloat(secsEl?.value) || 0;
      const totalMins = mins + secs / 60;

      if (!article) return App.toast('Please enter article name', 'error');
      if (words < 50) return App.toast('Word count seems too low', 'error');
      if (totalMins <= 0) return App.toast('Please enter time taken', 'error');

      const wpm = Math.round(words / totalMins);
      Storage.addWPMEntry({ articleName: article, url, wordCount: words, minutes: totalMins, wpm });

      // Reset form
      ['wpm-article','wpm-url','wpm-words','wpm-mins','wpm-secs'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      if (preview) preview.textContent = '—';

      App.toast(`Logged! ${wpm} WPM. Rocky is collecting data.`);
      this.renderSpeed();
      this.updateWPMSummary();
      // Refresh dashboard stats
      const avgWPM = Storage.getAvgWPM(7);
      const el2 = document.getElementById('stat-wpm');
      if (el2) el2.textContent = avgWPM || '—';
    });
  },

  renderSpeed() {
    this.updateWPMSummary();
    this.renderWPMChart();
    this.renderWPMTable();
  },

  renderWPMChart() {
    const canvas = document.getElementById('wpm-chart');
    if (!canvas) return;
    const log = Storage.getWPMLog();

    if (this.wpmChart) { this.wpmChart.destroy(); this.wpmChart = null; }

    if (!log.length) return;

    const labels = log.map(e => App.formatDate(e.date));
    const data   = log.map(e => e.wpm);

    this.wpmChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'WPM',
          data,
          borderColor: '#00d4ff',
          backgroundColor: 'rgba(0,212,255,0.1)',
          borderWidth: 2,
          pointBackgroundColor: '#00d4ff',
          pointRadius: 4,
          tension: 0.3,
          fill: true,
        }, {
          label: 'Target (300)',
          data: Array(data.length).fill(300),
          borderColor: 'rgba(167,139,250,0.5)',
          borderWidth: 1,
          borderDash: [5, 5],
          pointRadius: 0,
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: '#94a3b8', font: { size: 11 } } },
        },
        scales: {
          x: { ticks: { color: '#475569', font: { size: 10 } }, grid: { color: '#1e1e32' } },
          y: { ticks: { color: '#475569', font: { size: 10 } }, grid: { color: '#1e1e32' }, min: 0 },
        },
      }
    });
  },

  renderWPMTable() {
    const wrap = document.getElementById('wpm-table-wrap');
    if (!wrap) return;
    const log = Storage.getWPMLog();

    if (!log.length) {
      wrap.innerHTML = `<div class="empty-state"><div class="es-icon">📰</div><div class="es-text">No articles logged yet. Rocky is waiting for data.</div></div>`;
      return;
    }

    const rows = [...log].reverse().map(e => `
      <tr>
        <td>${App.formatDate(e.date)}</td>
        <td>${e.articleName}${e.url ? ` <a href="${e.url}" target="_blank">↗</a>` : ''}</td>
        <td>${e.wordCount?.toLocaleString() || '—'}</td>
        <td>${e.minutes ? (Math.floor(e.minutes) + 'm ' + Math.round((e.minutes % 1) * 60) + 's') : '—'}</td>
        <td class="wpm-val">${e.wpm}</td>
        <td><button class="btn btn-danger" onclick="VARC.deleteWPM(${e.id})">✕</button></td>
      </tr>
    `).join('');

    wrap.innerHTML = `
      <table class="wpm-table">
        <thead><tr>
          <th>Date</th><th>Article</th><th>Words</th><th>Time</th><th>WPM</th><th></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
  },

  deleteWPM(id) {
    Storage.deleteWPMEntry(id);
    this.renderSpeed();
    this.updateWPMSummary();
    App.toast('Entry removed.', 'success');
  },

  // ── GRAMMAR TAB ────────────────────────────────────────
  renderGrammar() {
    const container = document.getElementById('grammar-list');
    if (!container) return;
    const checklist = Storage.getChecklist();
    const total = DATA.grammarItems.length;
    const done  = DATA.grammarItems.filter(i => checklist[i.id]).length;

    document.getElementById('grammar-prog-txt').textContent = `${done} / ${total}`;
    document.getElementById('grammar-prog-bar').style.width = `${Math.round((done/total)*100)}%`;

    // Group by section
    const sections = [...new Set(DATA.grammarItems.map(i => i.section))];
    container.innerHTML = sections.map(sec => {
      const items = DATA.grammarItems.filter(i => i.section === sec);
      const itemsHTML = items.map(item => this.checklistItemHTML(item, checklist[item.id])).join('');
      return `<div class="checklist-section-header">${sec}</div>${itemsHTML}`;
    }).join('');

    container.querySelectorAll('.checklist-item').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.id;
        Storage.toggleChecklist(id);
        this.renderGrammar();
        App.toast(Storage.isChecked(id) ? '✅ Marked done!' : 'Unmarked.', 'success');
      });
    });
  },

  // ── VA TAB ─────────────────────────────────────────────
  renderVA() {
    const container = document.getElementById('va-list');
    if (!container) return;
    const checklist = Storage.getChecklist();
    const total = DATA.vaItems.length;
    const done  = DATA.vaItems.filter(i => checklist[i.id]).length;

    document.getElementById('va-prog-txt').textContent = `${done} / ${total}`;
    document.getElementById('va-prog-bar').style.width = `${Math.round((done/total)*100)}%`;

    container.innerHTML = DATA.vaItems.map(item => this.checklistItemHTML(item, checklist[item.id])).join('');

    container.querySelectorAll('.checklist-item').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.id;
        Storage.toggleChecklist(id);
        this.renderVA();
        App.toast(Storage.isChecked(id) ? '✅ Marked done!' : 'Unmarked.', 'success');
      });
    });
  },

  // ── RC TAB ─────────────────────────────────────────────
  renderRC() {
    const avgWPM = Storage.getAvgWPM(7);
    const target = DATA.targets.wpmTarget;
    const unlocked = avgWPM >= target;

    const lockScreen = document.getElementById('rc-lock-screen');
    const lockSub    = document.getElementById('rc-lock-sub');
    const lockBar    = document.getElementById('rc-lock-bar');

    if (lockScreen) lockScreen.style.display = unlocked ? 'none' : 'flex';
    if (lockSub) lockSub.textContent = `Average WPM must reach ${target} to unlock. Currently: ${avgWPM} WPM`;
    if (lockBar) lockBar.style.width = `${Math.min(100, Math.round((avgWPM / target) * 100))}%`;

    const checklist = Storage.getChecklist();
    const total = DATA.rcItems.length;
    const done  = DATA.rcItems.filter(i => checklist[i.id]).length;

    document.getElementById('rc-prog-txt').textContent = `${done} / ${total}`;
    document.getElementById('rc-prog-bar').style.width = `${Math.round((done/total)*100)}%`;

    const container = document.getElementById('rc-list');
    if (!container) return;
    container.innerHTML = DATA.rcItems.map(item => this.rcItemHTML(item, checklist[item.id])).join('');

    if (unlocked) {
      container.querySelectorAll('.checklist-item').forEach(el => {
        el.addEventListener('click', () => {
          const id = el.dataset.id;
          Storage.toggleChecklist(id);
          this.renderRC();
          App.toast(Storage.isChecked(id) ? '✅ Marked done!' : 'Unmarked.', 'success');
        });
      });
    }
  },

  // ── HELPERS ────────────────────────────────────────────
  checklistItemHTML(item, checked) {
    return `
      <div class="checklist-item ${checked ? 'done' : ''}" data-id="${item.id}">
        <div class="check-box">${checked ? '✓' : ''}</div>
        <div class="check-label">${item.name}</div>
      </div>`;
  },

  rcItemHTML(item, checked) {
    return `
      <div class="checklist-item ${checked ? 'done' : ''}" data-id="${item.id}">
        <div class="check-box">${checked ? '✓' : ''}</div>
        <span class="rc-badge ${item.type}">${item.label}</span>
        <div class="check-label">${item.name}</div>
      </div>`;
  },
};
