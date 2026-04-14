// ============================================================
// weekend.js — Weekend planner: test papers, handouts
// ============================================================

const Weekend = {
  init() {
    this.setDefaultDates();
    this.bindForms();
  },

  setDefaultDates() {
    const today = Storage.todayKey();
    ['tp-date','ho-date'].forEach(id => {
      const el = document.getElementById(id);
      if (el && !el.value) el.value = today;
    });
  },

  render() {
    this.renderTestPapers();
    this.renderHandouts();
  },

  // ── TEST PAPERS ────────────────────────────────────────
  bindForms() {
    document.getElementById('tp-add-btn')?.addEventListener('click', () => {
      const name  = document.getElementById('tp-name')?.value.trim();
      const date  = document.getElementById('tp-date')?.value;
      const score = parseInt(document.getElementById('tp-score')?.value) || null;
      const total = parseInt(document.getElementById('tp-total')?.value) || 300;
      const notes = document.getElementById('tp-notes')?.value.trim();

      if (!name) return App.toast('Please enter test name', 'error');

      Storage.addTestPaper({ name, date, score, total, notes });
      ['tp-name','tp-score','tp-notes'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      document.getElementById('tp-total').value = '300';

      App.toast('Test paper logged. Rocky is tracking your progress.', 'success');
      this.renderTestPapers();
    });

    document.getElementById('ho-add-btn')?.addEventListener('click', () => {
      const topic = document.getElementById('ho-topic')?.value.trim();
      const date  = document.getElementById('ho-date')?.value;
      const notes = document.getElementById('ho-notes')?.value.trim();

      if (!topic) return App.toast('Please enter handout / topic', 'error');

      Storage.addHandout({ topic, date, notes });
      ['ho-topic','ho-notes'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });

      App.toast('Handout added.', 'success');
      this.renderHandouts();
    });
  },

  renderTestPapers() {
    const papers = Storage.getTestPapers();
    const container = document.getElementById('tp-list');
    if (!container) return;

    if (!papers.length) {
      container.innerHTML = `<div class="empty-state"><div class="es-icon">📋</div><div class="es-text">No test papers logged yet.</div></div>`;
      return;
    }

    const rows = papers.map(p => {
      const pct = p.score !== null ? Math.round((p.score / p.total) * 100) : null;
      const color = pct === null ? '' : pct >= 75 ? 'var(--green)' : pct >= 50 ? 'var(--amber)' : 'var(--red)';
      return `
        <tr>
          <td style="color:var(--text); font-weight:600">${p.name}</td>
          <td>${App.formatDate(p.date)}</td>
          <td>${p.score !== null ? `<span class="score-pill" style="background:rgba(245,158,11,0.1); color:${color || 'var(--amber)'}">${p.score}/${p.total}${pct !== null ? ` (${pct}%)` : ''}</span>` : '—'}</td>
          <td style="color:var(--text-muted); font-size:12px; max-width:200px">${p.notes || '—'}</td>
          <td><button class="btn btn-danger" onclick="Weekend.deleteTestPaper(${p.id})">✕</button></td>
        </tr>`;
    }).join('');

    container.innerHTML = `
      <table class="test-table">
        <thead><tr><th>Test</th><th>Date</th><th>Score</th><th>Notes</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
  },

  deleteTestPaper(id) {
    Storage.deleteTestPaper(id);
    this.renderTestPapers();
    App.toast('Removed.', 'success');
  },

  // ── HANDOUTS ───────────────────────────────────────────
  renderHandouts() {
    const handouts = Storage.getHandouts();
    const container = document.getElementById('ho-list');
    if (!container) return;

    if (!handouts.length) {
      container.innerHTML = `<div class="empty-state"><div class="es-icon">📄</div><div class="es-text">No handouts logged yet.</div></div>`;
      return;
    }

    container.innerHTML = handouts.map(h => `
      <div class="card-sm mb-8 flex justify-between items-center" style="${h.done ? 'opacity:0.5' : ''}">
        <div class="flex items-center gap-12" style="flex:1">
          <div class="check-box ${h.done ? 'done' : ''}"
               onclick="Weekend.toggleHandout(${h.id})"
               style="cursor:pointer; ${h.done ? 'background:var(--violet);border-color:var(--violet)' : 'border-color:var(--border2)'}">
            ${h.done ? '✓' : ''}
          </div>
          <div>
            <div style="font-size:13px; font-weight:600; color:var(--text); ${h.done ? 'text-decoration:line-through' : ''}">${h.topic}</div>
            <div style="font-size:11px; color:var(--text-dim)">${App.formatDate(h.date)}${h.notes ? ` · ${h.notes}` : ''}</div>
          </div>
        </div>
        <button class="btn btn-danger" onclick="Weekend.deleteHandout(${h.id})">✕</button>
      </div>
    `).join('');
  },

  toggleHandout(id) {
    Storage.toggleHandout(id);
    this.renderHandouts();
  },

  deleteHandout(id) {
    Storage.deleteHandout(id);
    this.renderHandouts();
    App.toast('Removed.', 'success');
  },
};
