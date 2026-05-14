/* shared.js — M06 PAF repaso */

// ── TABS ──────────────────────────────────────────────────────────
function initTabs() {
  document.querySelectorAll('.tab-nav').forEach(nav => {
    const page = nav.dataset.page;
    const btns = nav.querySelectorAll('.tab-btn');
    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        btns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelectorAll(`.tab-panel[data-page="${page}"]`).forEach(p => {
          p.classList.toggle('active', p.dataset.tab === btn.dataset.tab);
        });
      });
    });
    // activate first
    if (btns.length) btns[0].click();
  });
}

// ── SCORE TRACKER ────────────────────────────────────────────────
const scoreKey = 'm06_paf_score';

function getScore() {
  try {
    return JSON.parse(sessionStorage.getItem(scoreKey)) || { correct: 0, wrong: 0, blank: 0 };
  } catch { return { correct: 0, wrong: 0, blank: 0 }; }
}

function saveScore(s) {
  try { sessionStorage.setItem(scoreKey, JSON.stringify(s)); } catch {}
}

function updateScoreUI() {
  const s = getScore();
  const nota = (s.correct * 0.5 - s.wrong * 0.125).toFixed(2);
  const el = document.getElementById('score-tracker');
  if (!el) return;
  el.querySelector('.score-val').textContent = nota;
  el.querySelector('.score-detail').textContent = `✓${s.correct}  ✗${s.wrong}  —${s.blank}`;
}

function addScore(type) {
  const s = getScore();
  s[type]++;
  saveScore(s);
  updateScoreUI();
}

function resetScore() {
  saveScore({ correct: 0, wrong: 0, blank: 0 });
  updateScoreUI();
}

// ── QUIZ ENGINE ──────────────────────────────────────────────────
function initQuiz(containerId, questions) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';

  questions.forEach((q, qi) => {
    const div = document.createElement('div');
    div.className = 'quiz-question';

    const pText = document.createElement('p');
    pText.innerHTML = `<span style="color:var(--accent);font-family:var(--mono)">${qi+1}.</span> ${q.q}`;
    div.appendChild(pText);

    if (q.code) {
      const pre = document.createElement('pre');
      pre.innerHTML = `<code>${q.code}</code>`;
      div.appendChild(pre);
    }

    const opts = document.createElement('div');
    opts.className = 'quiz-options';
    let answered = false;

    q.opts.forEach((opt, oi) => {
      const btn = document.createElement('button');
      btn.className = 'quiz-opt';
      btn.innerHTML = opt;
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const allBtns = opts.querySelectorAll('.quiz-opt');
        const isCorrect = oi === q.correct;
        allBtns.forEach((b, bi) => {
          if (bi === q.correct) b.classList.add('correct');
          else if (bi === oi && !isCorrect) b.classList.add('wrong');
        });
        exp.classList.add('show');
        addScore(isCorrect ? 'correct' : 'wrong');
      });
      opts.appendChild(btn);
    });

    div.appendChild(opts);

    const exp = document.createElement('div');
    exp.className = 'quiz-explanation';
    exp.innerHTML = q.explanation;
    div.appendChild(exp);

    container.appendChild(div);
  });
}

// ── SIMULACRE ENGINE ──────────────────────────────────────────────
function initSimulacre(containerId, allQuestions, numQ, timeLimitMin) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // shuffle & pick
  const pool = [...allQuestions].sort(() => Math.random() - 0.5).slice(0, numQ);
  let current = 0;
  let answers = new Array(numQ).fill(null); // null=blank, index=chosen
  let timerInterval = null;
  let seconds = timeLimitMin * 60;

  function render() {
    container.innerHTML = '';

    // header
    const hdr = document.createElement('div');
    hdr.className = 'sim-header';
    hdr.innerHTML = `
      <div>
        <strong style="color:var(--text-dim);font-size:13px">Pregunta ${current+1} / ${numQ}</strong>
      </div>
      <div class="sim-timer" id="sim-timer-display">${formatTime(seconds)}</div>
    `;
    container.appendChild(hdr);

    const q = pool[current];
    const qDiv = document.createElement('div');
    qDiv.className = 'quiz-question';

    qDiv.innerHTML = `<p><span style="color:var(--accent);font-family:var(--mono)">${current+1}.</span> ${q.q}</p>`;
    if (q.code) qDiv.innerHTML += `<pre><code>${q.code}</code></pre>`;

    const opts = document.createElement('div');
    opts.className = 'quiz-options';
    q.opts.forEach((opt, oi) => {
      const btn = document.createElement('button');
      btn.className = 'quiz-opt' + (answers[current] === oi ? ' correct' : '');
      btn.innerHTML = opt;
      btn.addEventListener('click', () => {
        answers[current] = oi;
        next();
      });
      opts.appendChild(btn);
    });
    qDiv.appendChild(opts);

    const blankBtn = document.createElement('button');
    blankBtn.className = 'btn-blank';
    blankBtn.textContent = 'Deixar en blanc';
    blankBtn.style.marginTop = '12px';
    blankBtn.addEventListener('click', () => { answers[current] = null; next(); });
    qDiv.appendChild(blankBtn);

    container.appendChild(qDiv);

    // nav
    const nav = document.createElement('div');
    nav.style.cssText = 'display:flex;gap:12px;margin-top:16px;';

    if (current > 0) {
      const prevBtn = document.createElement('button');
      prevBtn.className = 'btn-blank';
      prevBtn.textContent = '← Anterior';
      prevBtn.addEventListener('click', () => { current--; render(); });
      nav.appendChild(prevBtn);
    }

    if (current < numQ - 1) {
      const nextBtn = document.createElement('button');
      nextBtn.className = 'btn-primary';
      nextBtn.textContent = 'Següent →';
      nextBtn.addEventListener('click', next);
      nav.appendChild(nextBtn);
    } else {
      const endBtn = document.createElement('button');
      endBtn.className = 'btn-primary';
      endBtn.textContent = 'Finalitzar';
      endBtn.addEventListener('click', showResults);
      nav.appendChild(endBtn);
    }

    container.appendChild(nav);
    startTimer();
  }

  function next() { if (current < numQ - 1) { current++; render(); } }

  function formatTime(s) {
    const m = Math.floor(s / 60);
    const ss = s % 60;
    return `${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`;
  }

  function startTimer() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      seconds--;
      const el = document.getElementById('sim-timer-display');
      if (el) {
        el.textContent = formatTime(seconds);
        if (seconds <= 60) el.style.color = 'var(--bad)';
      }
      if (seconds <= 0) { clearInterval(timerInterval); showResults(); }
    }, 1000);
  }

  function showResults() {
    clearInterval(timerInterval);
    let correct = 0, wrong = 0, blank = 0;
    answers.forEach((a, i) => {
      if (a === null) blank++;
      else if (a === pool[i].correct) correct++;
      else wrong++;
    });
    const nota = Math.max(0, correct * 0.5 - wrong * 0.125);
    const notaSobre10 = Math.min(10, (nota / numQ) * 10 * 2).toFixed(2);

    // update global tracker
    const s = getScore();
    s.correct += correct; s.wrong += wrong; s.blank += blank;
    saveScore(s); updateScoreUI();

    container.innerHTML = `
      <div class="sim-results">
        <div class="nota">${nota.toFixed(2)}</div>
        <div class="nota-detail">
          punts bruts · nota orientativa: <strong>${notaSobre10}/10</strong><br>
          ✓ ${correct} correctes · ✗ ${wrong} incorrectes · — ${blank} en blanc<br>
          <small style="color:var(--text-dim)">(+0,5 encert · −0,125 error · 0 en blanc)</small>
        </div>
        <div style="margin-top:24px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
          <button class="btn-primary" onclick="location.reload()">Tornar a fer</button>
        </div>
        <div style="margin-top:28px;text-align:left">
          <h3 style="margin-bottom:12px">Respostes</h3>
          ${pool.map((q, i) => `
            <div class="card ${answers[i] === null ? 'warn' : answers[i] === q.correct ? 'good' : 'bad'}" style="margin-bottom:10px">
              <div class="card-label">${i+1}. ${answers[i] === null ? 'EN BLANC' : answers[i] === q.correct ? 'CORRECTA' : 'INCORRECTA'}</div>
              <p style="margin:0 0 4px;font-size:13px">${q.q}</p>
              <p style="margin:0;font-size:12px;color:var(--text-dim)">Resposta: <strong style="color:var(--good)">${q.opts[q.correct]}</strong></p>
              <p style="margin:4px 0 0;font-size:12px;color:var(--text-dim)">${q.explanation}</p>
            </div>
          `).join('')}
        </div>
      </div>`;
  }

  render();
}

// ── INIT ─────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  updateScoreUI();
});
