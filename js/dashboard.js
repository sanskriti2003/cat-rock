// ============================================================
// dashboard.js — Home screen: Rocky quote, tasks, streak, stats
// ============================================================

const Dashboard = {
  init() { /* nothing on init */ },

  render() {
    this.renderDate();
    this.renderRockyQuote();
    this.renderCountdown();
    this.renderPhase();
    this.renderStreak();
    this.renderTasks();
    this.renderStats();
    this.renderProgress();
    this.renderHeatmap();
  },

  renderDate() {
    const el = document.getElementById('dash-date');
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleDateString('en-IN', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  },

  renderRockyQuote() {
    const el = document.getElementById('rocky-quote-text');
    if (!el) return;
    const msgs = DATA.rockyMessages;
    const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
    let msg = msgs[dayOfYear % msgs.length];

    // Template substitutions
    const streak = Storage.getStreak().count;
    const avgWPM = Storage.getAvgWPM(7);
    const days = App.daysTo(DATA.phases.examDate);
    const dilrSets = Storage.getTodayDILRSets().length;

    msg = msg
      .replace(/{streak}/g, streak)
      .replace(/{wpm}/g, avgWPM || 0)
      .replace(/\{300-wpm\}/g, Math.max(0, 300 - (avgWPM || 0)))
      .replace(/{days}/g, days)
      .replace(/{dilr_sets}/g, dilrSets);

    el.textContent = `"${msg}"`;
  },

  renderCountdown() {
    const days = App.daysTo(DATA.phases.examDate);
    const el1 = document.getElementById('sidebar-days');
    const el2 = document.getElementById('stat-days');
    if (el1) el1.textContent = days;
    if (el2) el2.textContent = days;
  },

  renderPhase() {
    const phase = App.currentPhase();
    const el = document.getElementById('dash-phase');
    const phaseLabels = { 1: 'Phase 1 — Foundation', 2: 'Phase 2 — Advanced', 3: 'Phase 3 — Mocks' };
    if (el) el.textContent = phaseLabels[phase] || 'Phase 3';

    const streakPhase = document.getElementById('streak-phase-txt');
    if (streakPhase) streakPhase.textContent = phaseLabels[phase] || '';
  },

  renderStreak() {
    const s = Storage.getStreak();
    const el = document.getElementById('streak-count');
    if (el) el.textContent = s.count;
  },

  renderTasks() {
    const isWknd = App.isWeekend();
    const target = isWknd ? DATA.targets.weekend : DATA.targets.weekday;

    // QA
    const qaCount = Storage.getTodayQACount();
    const qaTarget = target.qaQuestions;
    const qaPct = Math.min(100, (qaCount / qaTarget) * 100);
    const qlabel = document.getElementById('ring-qa-label');
    if (qlabel) qlabel.textContent = `${qaCount} / ${qaTarget}`;
    App.setRing('ring-qa', qaPct);
    document.getElementById('tc-qa-target').textContent = `${isWknd ? '3' : '2'} hrs · ${qaTarget} questions`;
    document.getElementById('task-qa').classList.toggle('done', qaCount >= qaTarget);

    // DILR
    const dilrSets = Storage.getTodayDILRSets().length;
    const dilrTarget = target.dilrSets;
    const dilrPct = Math.min(100, (dilrSets / dilrTarget) * 100);
    const dlabel = document.getElementById('ring-dilr-label');
    if (dlabel) dlabel.textContent = `${dilrSets} / ${dilrTarget}`;
    App.setRing('ring-dilr', dilrPct);
    document.getElementById('tc-dilr-target').textContent = `${isWknd ? '2' : '1'} hr · ${dilrTarget} sets`;
    document.getElementById('task-dilr').classList.toggle('done', dilrSets >= dilrTarget);

    // VARC
    const avgWPM = Storage.getAvgWPM(7);
    const wpmLog = Storage.getWPMLog();
    const today = Storage.todayKey();
    const readToday = wpmLog.filter(e => e.date === today).length > 0;
    App.setRing('ring-varc', readToday ? 100 : 0);
    document.getElementById('ring-varc-label').textContent = readToday ? 'Done ✓' : 'Pending';
    document.getElementById('tc-varc-target').textContent = `${isWknd ? '2' : '1'} hr · ${avgWPM >= DATA.targets.wpmTarget ? '1 RC exercise' : 'Read + Grammar'}`;
    document.getElementById('task-varc').classList.toggle('done', readToday);
  },

  renderStats() {
    const weekly = Storage.getWeeklyQA();
    const weekTotal = Object.values(weekly).reduce((a, b) => a + b, 0);
    const el1 = document.getElementById('stat-qa-total');
    if (el1) el1.textContent = weekTotal;

    const avgWPM = Storage.getAvgWPM(7);
    const el2 = document.getElementById('stat-wpm');
    if (el2) el2.textContent = avgWPM || '—';

    const dilrToday = Storage.getTodayDILRSets().length;
    const el3 = document.getElementById('stat-dilr-total');
    if (el3) el3.textContent = dilrToday;
  },

  renderProgress() {
    // QA chapters
    const qaProgress = Storage.getChapterProgress();
    const qaDone = DATA.qaChapters.filter(c => (qaProgress[c.id] || 0) >= 2).length;
    const qaTotal = DATA.qaChapters.length;
    this.setProgBar('prog-qa', 'prog-qa-txt', qaDone, qaTotal);

    // VARC checklist
    const checklist = Storage.getChecklist();
    const allVARC = [...DATA.grammarItems, ...DATA.vaItems];
    const varcDone = allVARC.filter(i => checklist[i.id]).length;
    const varcTotal = allVARC.length;
    this.setProgBar('prog-varc', 'prog-varc-txt', varcDone, varcTotal);

    // DILR chapters
    const dilrDone = DATA.dilrChapters.filter(c => (qaProgress[c.id] || 0) >= 1).length;
    const dilrTotal = DATA.dilrChapters.length;
    this.setProgBar('prog-dilr', 'prog-dilr-txt', dilrDone, dilrTotal);
  },

  setProgBar(barId, txtId, done, total) {
    const pct = total ? Math.round((done / total) * 100) : 0;
    const bar = document.getElementById(barId);
    const txt = document.getElementById(txtId);
    if (bar) bar.style.width = `${pct}%`;
    if (txt) txt.textContent = `${done} / ${total}`;
  },

  renderHeatmap() {
    const container = document.getElementById('heatmap');
    if (!container) return;
    container.innerHTML = '';
    const studyDates = new Set(Storage.getAllStudyDates());
    const today = Storage.todayKey();

    // Last 90 days
    for (let i = 89; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
      const cell = document.createElement('div');
      cell.className = 'hm-cell';
      if (d === today) cell.classList.add('today');
      else if (studyDates.has(d)) cell.classList.add('active');
      cell.title = d;
      container.appendChild(cell);
    }
  },
};
