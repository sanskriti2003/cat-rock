// ============================================================
// storage.js — localStorage abstraction for CAT Prep Tracker
// ============================================================

const Storage = {

  // ── HELPERS ───────────────────────────────────────────────
  todayKey() {
    return new Date().toISOString().split('T')[0]; // "YYYY-MM-DD"
  },

  get(key, fallback = null) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? JSON.parse(val) : fallback;
    } catch { return fallback; }
  },

  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { console.warn('Storage full?', e); }
  },

  // ── STREAK ────────────────────────────────────────────────
  getStreak() {
    return this.get('streak', { count: 0, lastDate: null });
  },

  touchStreak() {
    const today = this.todayKey();
    const s = this.getStreak();
    if (s.lastDate === today) return s; // already touched today
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    s.count = (s.lastDate === yesterday) ? s.count + 1 : 1;
    s.lastDate = today;
    this.set('streak', s);
    return s;
  },

  // ── CHAPTER PROGRESS ─────────────────────────────────────
  // states: 0=not started, 1=in progress, 2=complete, 3=revised
  getChapterProgress() {
    return this.get('chapterProgress', {});
  },

  cycleChapter(id) {
    const p = this.getChapterProgress();
    p[id] = ((p[id] || 0) + 1) % 4;
    this.set('chapterProgress', p);
    return p[id];
  },

  setChapterState(id, state) {
    const p = this.getChapterProgress();
    p[id] = state;
    this.set('chapterProgress', p);
  },

  // ── CHECKLIST (grammar, VA, RC items) ────────────────────
  getChecklist() {
    return this.get('checklist', {});
  },

  toggleChecklist(id) {
    const c = this.getChecklist();
    c[id] = !c[id];
    this.set('checklist', c);
    return c[id];
  },

  isChecked(id) {
    return !!this.getChecklist()[id];
  },

  // ── WPM LOG ───────────────────────────────────────────────
  getWPMLog() {
    return this.get('wpmLog', []);
  },

  addWPMEntry({ date, articleName, url, wordCount, minutes, wpm }) {
    const log = this.getWPMLog();
    log.push({ date: date || this.todayKey(), articleName, url, wordCount, minutes, wpm, id: Date.now() });
    this.set('wpmLog', log);
    this.touchStreak();
  },

  deleteWPMEntry(id) {
    const log = this.getWPMLog().filter(e => e.id !== id);
    this.set('wpmLog', log);
  },

  getAvgWPM(last = 7) {
    const log = this.getWPMLog();
    if (!log.length) return 0;
    const recent = log.slice(-last);
    return Math.round(recent.reduce((s, e) => s + e.wpm, 0) / recent.length);
  },

  // ── QA LOG ───────────────────────────────────────────────
  getQALog() { return this.get('qaLog', []); },

  addQAEntry({ date, book, chapter, questions, difficulty, notes }) {
    const log = this.getQALog();
    log.push({ date: date || this.todayKey(), book, chapter, questions, difficulty, notes, id: Date.now() });
    this.set('qaLog', log);
    this.touchStreak();
  },

  getTodayQACount() {
    const today = this.todayKey();
    return this.getQALog()
      .filter(e => e.date === today)
      .reduce((s, e) => s + (parseInt(e.questions) || 0), 0);
  },

  getWeeklyQA() {
    const log = this.getQALog();
    const out = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
      out[d] = log.filter(e => e.date === d).reduce((s, e) => s + (parseInt(e.questions) || 0), 0);
    }
    return out;
  },

  // ── CONCEPT LOG ──────────────────────────────────────────
  getConceptLog() { return this.get('conceptLog', []); },

  addConceptSession({ date, book, chapter, notes }) {
    const log = this.getConceptLog();
    log.unshift({ date: date || this.todayKey(), book, chapter, notes, id: Date.now() });
    this.set('conceptLog', log);
    this.touchStreak();
  },

  getTodayConcept() {
    const today = this.todayKey();
    return this.getConceptLog().find(e => e.date === today) || null;
  },

  // ── DILR LOG ─────────────────────────────────────────────
  getDILRLog() { return this.get('dilrLog', {}); },

  getTodayDILRSets() {
    return this.getDILRLog()[this.todayKey()] || [];
  },

  addDILRSet({ topic, timeMins, attempted, correct }) {
    const log = this.getDILRLog();
    const today = this.todayKey();
    if (!log[today]) log[today] = [];
    log[today].push({ topic, timeMins, attempted, correct, id: Date.now() });
    this.set('dilrLog', log);
    this.touchStreak();
  },

  deleteDILRSet(date, id) {
    const log = this.getDILRLog();
    if (log[date]) log[date] = log[date].filter(s => s.id !== id);
    this.set('dilrLog', log);
  },

  // ── TEST PAPERS ──────────────────────────────────────────
  getTestPapers() { return this.get('testPapers', []); },

  addTestPaper({ name, date, score, total, notes }) {
    const papers = this.getTestPapers();
    papers.unshift({ name, date: date || this.todayKey(), score, total, notes, id: Date.now() });
    this.set('testPapers', papers);
  },

  deleteTestPaper(id) {
    this.set('testPapers', this.getTestPapers().filter(p => p.id !== id));
  },

  // ── HANDOUTS ─────────────────────────────────────────────
  getHandouts() { return this.get('handouts', []); },

  addHandout({ topic, date, notes }) {
    const h = this.getHandouts();
    h.unshift({ topic, date: date || this.todayKey(), notes, done: false, id: Date.now() });
    this.set('handouts', h);
  },

  toggleHandout(id) {
    const h = this.getHandouts().map(item =>
      item.id === id ? { ...item, done: !item.done } : item
    );
    this.set('handouts', h);
  },

  deleteHandout(id) {
    this.set('handouts', this.getHandouts().filter(h => h.id !== id));
  },

  // ── GAME SCORES ──────────────────────────────────────────
  getGameScores(game) { return this.get(`scores_${game}`, []); },

  addGameScore(game, { score, total }) {
    const scores = this.getGameScores(game);
    scores.unshift({ score, total, date: this.todayKey(), ts: Date.now() });
    if (scores.length > 30) scores.pop();
    this.set(`scores_${game}`, scores);
  },

  getBestScore(game) {
    const scores = this.getGameScores(game);
    if (!scores.length) return null;
    return scores.reduce((best, s) => s.score > best.score ? s : best, scores[0]);
  },

  getTodayBestScore(game) {
    const today = this.todayKey();
    const scores = this.getGameScores(game).filter(s => s.date === today);
    if (!scores.length) return null;
    return scores.reduce((best, s) => s.score > best.score ? s : best, scores[0]);
  },

  // ── OVERALL PROGRESS ─────────────────────────────────────
  getDashboardStats() {
    const today = this.todayKey();
    const dilrToday = (this.getDILRLog()[today] || []).length;
    const qaToday = this.getTodayQACount();
    const conceptDone = !!this.getTodayConcept();
    const wpmLog = this.getWPMLog();
    const wpmToday = wpmLog.filter(e => e.date === today).length > 0;
    return { dilrToday, qaToday, conceptDone, wpmToday };
  },

  // ── STUDY HISTORY (for heatmap) ──────────────────────────
  getAllStudyDates() {
    const dates = new Set();
    const qa = this.getQALog().map(e => e.date);
    const dilr = Object.keys(this.getDILRLog());
    const wpm = this.getWPMLog().map(e => e.date);
    const concept = this.getConceptLog().map(e => e.date);
    [...qa, ...dilr, ...wpm, ...concept].forEach(d => dates.add(d));
    return Array.from(dates);
  },
};
