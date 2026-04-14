// ============================================================
// games.js — Travel Games Hub: 5 games for commute/gym
// ============================================================

const Games = {
  activeGame: null,
  questions: [],
  currentQ: 0,
  score: 0,
  timer: null,
  timerVal: 0,
  answered: false,

  // ── GAME CONFIGS ───────────────────────────────────────
  configs: {
    mental: {
      name: '⚡ Mental Maths',
      total: 10,
      timePerQ: 10,
      timed: true,
      generate: () => Games.generateMentalMaths(10),
    },
    word: {
      name: '📚 Word Burst',
      total: 10,
      timePerQ: 8,
      timed: true,
      generate: () => Games.generateWordBurst(10),
    },
    odd: {
      name: '🎯 Odd One Out',
      total: 10,
      timePerQ: 12,
      timed: true,
      generate: () => Games.generateOddOneOut(10),
    },
    formula: {
      name: '📐 Formula Flash',
      total: 10,
      timePerQ: 0,
      timed: false,
      generate: () => Games.generateFormulaFlash(10),
    },
    rapid: {
      name: '🚀 CAT Rapid Fire',
      total: 10,
      timePerQ: 15,
      timed: true,
      generate: () => Games.generateRapidFire(10),
    },
  },

  // ── INIT ───────────────────────────────────────────────
  init() {
    document.getElementById('ga-close')?.addEventListener('click', () => this.exitGame());
  },

  render() {
    this.updateGameBests();
    this.renderTodayActivity();
  },

  updateGameBests() {
    ['mental','word','odd','formula','rapid'].forEach(game => {
      const best = Storage.getBestScore(game);
      const el = document.getElementById(`gc-${game}-best`);
      if (el) el.textContent = best ? `Best: ${best.score}/${best.total}` : 'Best: —';
    });

    // Also update mental maths tab if on QA section
    const mmBest = Storage.getTodayBestScore('mental');
    const mmAllBest = Storage.getBestScore('mental');
    const mmSessions = Storage.getGameScores('mental').filter(s => s.date === Storage.todayKey()).length;
    const mmBestEl = document.getElementById('mm-best');
    const mmAllBestEl = document.getElementById('mm-all-best');
    const mmSessionsEl = document.getElementById('mm-sessions');
    if (mmBestEl) mmBestEl.textContent = mmBest ? `${mmBest.score}/${mmBest.total}` : '—';
    if (mmAllBestEl) mmAllBestEl.textContent = mmAllBest ? `${mmAllBest.score}/${mmAllBest.total}` : '—';
    if (mmSessionsEl) mmSessionsEl.textContent = mmSessions;
  },

  renderTodayActivity() {
    const today = Storage.todayKey();
    const container = document.getElementById('games-today-activity');
    if (!container) return;

    const allScores = [];
    ['mental','word','odd','formula','rapid'].forEach(game => {
      const scores = Storage.getGameScores(game).filter(s => s.date === today);
      scores.forEach(s => allScores.push({ game, ...s }));
    });

    allScores.sort((a, b) => b.ts - a.ts);

    if (!allScores.length) {
      container.innerHTML = `<div class="empty-state"><div class="es-icon">⚡</div><div class="es-text">No games played today. Rocky notes: brain training is also training.</div></div>`;
      return;
    }

    const gameNames = { mental: '⚡ Mental Maths', word: '📚 Word Burst', odd: '🎯 Odd One Out', formula: '📐 Formula Flash', rapid: '🚀 Rapid Fire' };
    container.innerHTML = allScores.slice(0, 10).map(s => {
      const pct = Math.round((s.score / s.total) * 100);
      const color = pct >= 80 ? 'var(--green)' : pct >= 50 ? 'var(--amber)' : 'var(--red)';
      return `
        <div class="card-sm mb-8 flex justify-between items-center">
          <div style="font-size:13px; font-weight:600">${gameNames[s.game] || s.game}</div>
          <div style="font-size:16px; font-weight:800; color:${color}">${s.score}/${s.total}</div>
        </div>`;
    }).join('');
  },

  // ── START GAME ─────────────────────────────────────────
  startGame(gameId) {
    const config = this.configs[gameId];
    if (!config) return;

    this.activeGame = gameId;
    this.questions = config.generate();
    this.currentQ  = 0;
    this.score     = 0;
    this.answered  = false;

    document.getElementById('game-arena').classList.add('active');
    document.getElementById('ga-title').textContent = config.name;
    document.getElementById('ga-close').style.display = 'block';

    this.showQuestion();
  },

  exitGame() {
    clearInterval(this.timer);
    document.getElementById('game-arena').classList.remove('active');
    this.activeGame = null;
    this.render();
    // Refresh QA mental stats if needed
    if (document.getElementById('section-qa').classList.contains('active')) {
      QA.renderMentalMaths();
    }
  },

  // ── SHOW QUESTION ──────────────────────────────────────
  showQuestion() {
    if (this.currentQ >= this.questions.length) {
      this.showResult();
      return;
    }

    this.answered = false;
    const config = this.configs[this.activeGame];
    const q = this.questions[this.currentQ];
    const total = this.questions.length;
    const pct = Math.round((this.currentQ / total) * 100);

    document.getElementById('ga-score').textContent = `${this.score} / ${this.currentQ}`;
    document.getElementById('ga-prog').style.width = `${pct}%`;

    const body = document.getElementById('ga-body');
    body.innerHTML = '';

    // Subject badge if present
    const subBadge = q.sub ? `<div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--text-dim); margin-bottom:8px">${q.sub}</div>` : '';

    // Timer element
    const timerHTML = config.timed
      ? `<div class="game-timer" id="ga-timer">${config.timePerQ}</div>`
      : '';

    // Question
    const questionHTML = `<div class="game-question">${q.q}</div>`;

    // Options — shuffle display but keep correct answer tracking
    const opts = q.opts.map((opt, i) => `
      <button class="game-opt" data-idx="${i}" data-correct="${opt === q.a}">${opt}</button>
    `).join('');

    body.innerHTML = `
      ${subBadge}
      ${timerHTML}
      ${questionHTML}
      <div class="game-options">${opts}</div>
      <div style="font-size:12px; color:var(--text-dim)">${this.currentQ + 1} of ${total}</div>
    `;

    // Bind option clicks
    body.querySelectorAll('.game-opt').forEach(btn => {
      btn.addEventListener('click', () => this.handleAnswer(btn, q));
    });

    // Start timer
    if (config.timed && config.timePerQ > 0) {
      this.startTimer(config.timePerQ, () => {
        // Time's up — auto-advance
        if (!this.answered) {
          this.markTimeout(q);
        }
      });
    }
  },

  handleAnswer(btn, q) {
    if (this.answered) return;
    this.answered = true;
    clearInterval(this.timer);

    const isCorrect = btn.dataset.correct === 'true';
    if (isCorrect) {
      this.score++;
      btn.classList.add('correct');
    } else {
      btn.classList.add('selected-wrong');
      // Highlight correct answer
      document.querySelectorAll('.game-opt').forEach(b => {
        if (b.dataset.correct === 'true') b.classList.add('correct');
      });
    }

    // Show explanation if available
    if (q.explanation) {
      const body = document.getElementById('ga-body');
      const exp = document.createElement('div');
      exp.style.cssText = 'font-size:12px; color:var(--text-muted); text-align:center; max-width:500px; padding:0 8px; font-style:italic';
      exp.textContent = q.explanation;
      body.appendChild(exp);
    }

    document.getElementById('ga-score').textContent = `${this.score} / ${this.currentQ + 1}`;

    // Next question after delay
    setTimeout(() => {
      this.currentQ++;
      this.showQuestion();
    }, isCorrect ? 800 : 1400);
  },

  markTimeout(q) {
    this.answered = true;
    // Highlight correct answer
    document.querySelectorAll('.game-opt').forEach(b => {
      if (b.dataset.correct === 'true') b.classList.add('correct');
    });
    setTimeout(() => {
      this.currentQ++;
      this.showQuestion();
    }, 1200);
  },

  // ── TIMER ──────────────────────────────────────────────
  startTimer(seconds, onExpire) {
    clearInterval(this.timer);
    this.timerVal = seconds;
    const el = document.getElementById('ga-timer');

    this.timer = setInterval(() => {
      this.timerVal--;
      if (el) {
        el.textContent = this.timerVal;
        el.classList.toggle('urgent', this.timerVal <= 3);
      }
      if (this.timerVal <= 0) {
        clearInterval(this.timer);
        onExpire();
      }
    }, 1000);
  },

  // ── RESULT SCREEN ──────────────────────────────────────
  showResult() {
    clearInterval(this.timer);
    const total = this.questions.length;
    const pct = Math.round((this.score / total) * 100);

    Storage.addGameScore(this.activeGame, { score: this.score, total });
    document.getElementById('ga-prog').style.width = '100%';
    document.getElementById('ga-score').textContent = `${this.score} / ${total}`;

    const color = pct >= 80 ? 'var(--green)' : pct >= 50 ? 'var(--amber)' : 'var(--red)';
    const rockyMsg = this.getRockyResultMsg(pct);

    const body = document.getElementById('ga-body');
    body.innerHTML = `
      <div class="game-result">
        <div class="result-score" style="color:${color}">${this.score}/${total}</div>
        <div class="result-label">${pct}% correct</div>
        <div class="result-rocky">${rockyMsg}</div>
        <div class="flex gap-12 mt-16">
          <button class="btn btn-primary" onclick="Games.startGame('${this.activeGame}')">Play Again</button>
          <button class="btn btn-ghost" onclick="Games.exitGame()">Exit</button>
        </div>
      </div>
    `;
  },

  getRockyResultMsg(pct) {
    if (pct === 100) return '"Perfect score. Rocky is not surprised. You are capable of this. Always were."';
    if (pct >= 80)  return '"Very good. Rocky would say excellent, but Rocky does not give away compliments easily. This is excellent."';
    if (pct >= 60)  return '"Acceptable. Rocky notes: 60% is passing. But you are not here to just pass."';
    if (pct >= 40)  return '"Below target. Rocky say: analyze which ones wrong, understand why, try again. That is the protocol."';
    return '"Rocky observe: this score needs improvement. Rocky also observe: you showed up to play. That is step one. Improve step two."';
  },

  // ── QUESTION GENERATORS ───────────────────────────────

  generateMentalMaths(n) {
    const qs = [];
    const types = ['multiply', 'square', 'percent', 'cube', 'approx'];

    for (let i = 0; i < n; i++) {
      const type = types[i % types.length];
      let q, a, opts;

      if (type === 'multiply') {
        const x = Math.floor(Math.random() * 20) + 12; // 12–31
        const y = Math.floor(Math.random() * 20) + 12;
        a = x * y;
        q = `${x} × ${y} = ?`;
        opts = this.numOpts(a, 3, Math.max(5, Math.floor(a * 0.08)));
      } else if (type === 'square') {
        const x = Math.floor(Math.random() * 20) + 11; // 11–30
        a = x * x;
        q = `${x}² = ?`;
        opts = this.numOpts(a, 3, Math.max(5, Math.floor(a * 0.06)));
      } else if (type === 'percent') {
        const pcts = [12.5, 25, 37.5, 62.5, 75, 87.5, 33.33, 16.67];
        const pct = pcts[Math.floor(Math.random() * pcts.length)];
        const base = (Math.floor(Math.random() * 20) + 4) * 24; // multiples of 24
        a = Math.round((pct / 100) * base);
        q = `${pct}% of ${base} = ?`;
        opts = this.numOpts(a, 3, Math.max(2, Math.floor(a * 0.1)));
      } else if (type === 'cube') {
        const x = Math.floor(Math.random() * 9) + 2; // 2–10
        a = x * x * x;
        q = `${x}³ = ?`;
        opts = this.numOpts(a, 3, Math.max(3, Math.floor(a * 0.12)));
      } else {
        // approx
        const x = Math.floor(Math.random() * 50) + 950; // ~1000
        const y = Math.floor(Math.random() * 50) + 950;
        a = x * y;
        const approxA = Math.round(a / 100) * 100;
        q = `${x} × ${y} ≈ ?`;
        opts = this.numOpts(approxA, 3, 500);
        a = approxA;
      }

      qs.push({ q, a: String(a), opts: opts.map(String) });
    }
    return qs;
  },

  numOpts(correct, wrongCount, spread) {
    const opts = new Set([correct]);
    let attempts = 0;
    while (opts.size < wrongCount + 1 && attempts < 50) {
      const offset = (Math.floor(Math.random() * spread * 2) - spread);
      if (offset !== 0) opts.add(Math.max(0, correct + offset));
      attempts++;
    }
    return this.shuffle(Array.from(opts)).slice(0, 4);
  },

  generateWordBurst(n) {
    const pool = [...DATA.vocabulary];
    this.shuffle(pool);
    return pool.slice(0, n).map(item => ({
      q: item.word,
      a: item.options[0], // first option is always correct meaning
      opts: this.shuffle([...item.options]),
    }));
  },

  generateOddOneOut(n) {
    const pool = [...DATA.oddOneOut];
    this.shuffle(pool);
    return pool.slice(0, n).map(item => ({
      q: 'Which one does NOT belong?',
      a: item.items[item.answer],
      opts: [...item.items],
      explanation: item.explanation,
    }));
  },

  generateFormulaFlash(n) {
    const pool = [...DATA.formulas];
    this.shuffle(pool);
    return pool.slice(0, n).map(item => ({
      q: item.q,
      a: item.a,
      opts: this.shuffle([...item.opts]),
    }));
  },

  generateRapidFire(n) {
    const pool = [...DATA.rapidFire];
    this.shuffle(pool);
    return pool.slice(0, n).map(item => ({
      q: item.q,
      a: item.a,
      opts: this.shuffle([...item.opts]),
      sub: item.sub,
    }));
  },

  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  },
};

// ── BIND GAME CARDS ───────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.game-card').forEach(card => {
    card.addEventListener('click', () => {
      const game = card.dataset.game;
      if (game) Games.startGame(game);
    });
  });
});
