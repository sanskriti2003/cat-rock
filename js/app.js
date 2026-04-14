// ============================================================
// app.js — Main controller: routing, nav, toasts, init
// ============================================================

const App = {
  currentSection: 'dashboard',

  init() {
    this.bindNav();
    this.initSections();
    this.checkWeekend();

    // Navigate to hash if present
    const hash = location.hash.replace('#', '');
    if (hash && document.getElementById(`section-${hash}`)) {
      this.navigate(hash);
    }
  },

  bindNav() {
    // All nav items (sidebar + bottom)
    document.querySelectorAll('[data-section]').forEach(el => {
      el.addEventListener('click', () => {
        const sec = el.dataset.section;
        if (sec) this.navigate(sec);
      });
    });

    // Task cards on dashboard navigate to section
    document.querySelectorAll('.task-card[data-section]').forEach(el => {
      el.addEventListener('click', () => this.navigate(el.dataset.section));
    });
  },

  navigate(sectionId) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    // Show target
    const target = document.getElementById(`section-${sectionId}`);
    if (!target) return;
    target.classList.add('active');
    this.currentSection = sectionId;

    // Update nav highlights
    document.querySelectorAll('.nav-item, .bottom-nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.section === sectionId);
    });

    // Update hash
    location.hash = sectionId;

    // Refresh section
    this.refreshSection(sectionId);

    // Scroll to top
    window.scrollTo(0, 0);
  },

  refreshSection(sectionId) {
    switch (sectionId) {
      case 'dashboard': Dashboard.render(); break;
      case 'varc':      VARC.render();      break;
      case 'qa':        QA.render();        break;
      case 'dilr':      DILR.render();      break;
      case 'games':     Games.render();     break;
      case 'weekend':   Weekend.render();   break;
    }
  },

  initSections() {
    Dashboard.init();
    VARC.init();
    QA.init();
    DILR.init();
    Games.init();
    Weekend.init();
    Dashboard.render(); // start on dashboard
  },

  checkWeekend() {
    const day = new Date().getDay();
    const isWeekend = day === 0 || day === 6;
    const banner = document.getElementById('weekend-banner');
    if (banner && isWeekend) banner.classList.add('show');
  },

  // ── TOAST ──────────────────────────────────────────────
  toast(msg, type = 'success', duration = 3000) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.animation = 'none';
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.3s';
      setTimeout(() => el.remove(), 300);
    }, duration);
  },

  // ── HELPERS ────────────────────────────────────────────
  isWeekend() {
    const d = new Date().getDay();
    return d === 0 || d === 6;
  },

  formatDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' });
  },

  daysTo(targetDateStr) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const target = new Date(targetDateStr + 'T00:00:00');
    return Math.max(0, Math.ceil((target - now) / 86400000));
  },

  currentPhase() {
    const today = Storage.todayKey();
    const { phases } = DATA;
    if (today <= phases.phase1End) return 1;
    if (today <= phases.phase2End) return 2;
    return 3;
  },

  setRing(ringId, pct) {
    const el = document.getElementById(ringId);
    if (!el) return;
    const circumference = 2 * Math.PI * 18; // r=18
    const offset = circumference * (1 - Math.min(1, pct / 100));
    el.style.strokeDashoffset = offset;
  },
};

// ── BOOT ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => App.init());
