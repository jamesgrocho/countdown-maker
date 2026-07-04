/* ¡Hola Alicante! — a visual + audio Spanish learning game.
   Plain JS, no dependencies. Audio uses the browser's built-in
   Spanish text-to-speech (Web Speech API). Progress lives in localStorage. */

(() => {
  const app = document.getElementById('app');

  // ---------- Speech (Spanish text-to-speech) ----------

  let spanishVoice = null;

  function pickSpanishVoice() {
    const voices = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    spanishVoice =
      voices.find(v => v.lang === 'es-ES') ||
      voices.find(v => v.lang && v.lang.startsWith('es')) ||
      null;
  }

  if (window.speechSynthesis) {
    pickSpanishVoice();
    speechSynthesis.onvoiceschanged = pickSpanishVoice;
  }

  function speak(text, slow = false) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'es-ES';
    if (spanishVoice) u.voice = spanishVoice;
    u.rate = slow ? 0.55 : 0.95;
    speechSynthesis.speak(u);
  }

  // ---------- Sound effects (tiny WebAudio blips) ----------

  let audioCtx = null;

  function blip(good) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const notes = good ? [523.25, 659.25, 783.99] : [220, 174.61];
      notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = audioCtx.currentTime + i * 0.09;
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    } catch (_) { /* sound is optional */ }
  }

  // ---------- Progress (localStorage) ----------

  const STORE_KEY = 'hola-alicante-v1';

  function loadProgress() {
    try {
      return Object.assign(
        { xp: 0, streak: 0, lastPlayed: null, best: {} },
        JSON.parse(localStorage.getItem(STORE_KEY) || '{}')
      );
    } catch (_) {
      return { xp: 0, streak: 0, lastPlayed: null, best: {} };
    }
  }

  const progress = loadProgress();

  function saveProgress() {
    localStorage.setItem(STORE_KEY, JSON.stringify(progress));
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  function addXp(amount) {
    const today = todayStr();
    if (progress.lastPlayed !== today) {
      const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
      progress.streak = progress.lastPlayed === yesterday ? progress.streak + 1 : 1;
      progress.lastPlayed = today;
    }
    progress.xp += amount;
    saveProgress();
    const xpEl = document.querySelector('[data-xp]');
    const stEl = document.querySelector('[data-streak]');
    if (xpEl) xpEl.textContent = progress.xp;
    if (stEl) stEl.textContent = progress.streak;
  }

  // ---------- Helpers ----------

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function sample(arr, n) {
    return shuffle(arr).slice(0, n);
  }

  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  }

  const allItems = CATEGORIES.flatMap(c => c.items);

  const PRAISE = ['¡Muy bien!', '¡Perfecto!', '¡Genial!', '¡Excelente!', '¡Eso es!'];
  const OOPS = ['Casi...', 'Uy...', 'Otra vez...'];

  // ---------- Layout chrome ----------

  function screen(content, { backTo = null, title = '' } = {}) {
    if (window.speechSynthesis) speechSynthesis.cancel();
    app.innerHTML = '';
    const header = el(`
      <header class="topbar">
        <div class="topbar-left"></div>
        <div class="topbar-title">${title}</div>
        <div class="topbar-stats">
          <span class="stat" title="XP">⭐ <b data-xp>${progress.xp}</b></span>
          <span class="stat" title="Day streak">🔥 <b data-streak>${progress.streak}</b></span>
        </div>
      </header>`);
    if (backTo) {
      const back = el(`<button class="back-btn" aria-label="Back">←</button>`);
      back.onclick = backTo;
      header.querySelector('.topbar-left').appendChild(back);
    }
    app.appendChild(header);
    app.appendChild(content);
  }

  // ---------- Home ----------

  function renderHome() {
    const content = el(`
      <main class="home">
        <div class="hero">
          <div class="hero-emoji">🏖️</div>
          <h1>¡Hola Alicante!</h1>
          <p>Learn the Spanish you'll actually use — see it, hear it, play it.</p>
        </div>
        <button class="big-btn mixed-quiz">🎲 Quiz mixto <span>questions from everything</span></button>
        <div class="cat-grid"></div>
        <p class="footnote">Tip: every word has a 🔊 button — and a 🐢 button to hear it slowly.</p>
      </main>`);
    const grid = content.querySelector('.cat-grid');
    CATEGORIES.forEach(cat => {
      const card = el(`
        <button class="cat-card">
          <span class="cat-emoji">${cat.emoji}</span>
          <span class="cat-name">${cat.name}</span>
          <span class="cat-sub">${cat.sub} · ${cat.items.length} words</span>
        </button>`);
      card.onclick = () => renderCategory(cat);
      grid.appendChild(card);
    });
    content.querySelector('.mixed-quiz').onclick = () => startQuiz(null);
    screen(content, { title: '' });
  }

  // ---------- Category menu ----------

  function renderCategory(cat) {
    const content = el(`
      <main class="category">
        <div class="hero small">
          <div class="hero-emoji">${cat.emoji}</div>
          <h1>${cat.name}</h1>
          <p>${cat.sub}</p>
        </div>
        <button class="big-btn learn">📖 Aprender <span>flashcards with audio</span></button>
        <button class="big-btn quiz">❓ Quiz <span>picture &amp; listening questions</span></button>
        <button class="big-btn match">🧩 Parejas <span>match words to pictures</span></button>
      </main>`);
    content.querySelector('.learn').onclick = () => startLearn(cat);
    content.querySelector('.quiz').onclick = () => startQuiz(cat);
    content.querySelector('.match').onclick = () => startMatch(cat);
    screen(content, { backTo: renderHome, title: cat.name });
  }

  // ---------- Learn (flashcards) ----------

  function startLearn(cat) {
    let idx = 0;
    let revealed = false;

    function render() {
      const item = cat.items[idx];
      const content = el(`
        <main class="learn-screen">
          <div class="counter">${idx + 1} / ${cat.items.length}</div>
          <div class="flashcard ${revealed ? 'revealed' : ''}" role="button" tabindex="0">
            <div class="flash-emoji">${item.emoji}</div>
            <div class="flash-es">${esc(item.es)}</div>
            <div class="flash-en">${revealed ? esc(item.en) : 'tap to reveal'}</div>
            ${item.note && revealed ? `<div class="flash-note">💡 ${esc(item.note)}</div>` : ''}
          </div>
          <div class="audio-row">
            <button class="round-btn play" title="Listen">🔊</button>
            <button class="round-btn slow" title="Listen slowly">🐢</button>
          </div>
          <div class="nav-row">
            <button class="nav-btn prev" ${idx === 0 ? 'disabled' : ''}>← Anterior</button>
            <button class="nav-btn next">${idx === cat.items.length - 1 ? 'Terminar ✓' : 'Siguiente →'}</button>
          </div>
        </main>`);

      const card = content.querySelector('.flashcard');
      const reveal = () => { if (!revealed) { revealed = true; render(); } };
      card.onclick = reveal;
      card.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') reveal(); };
      content.querySelector('.play').onclick = () => speak(item.es);
      content.querySelector('.slow').onclick = () => speak(item.es, true);
      content.querySelector('.prev').onclick = () => { idx--; revealed = false; render(); speak(cat.items[idx].es); };
      content.querySelector('.next').onclick = () => {
        if (idx === cat.items.length - 1) { addXp(5); renderCategory(cat); return; }
        idx++; revealed = false; render(); speak(cat.items[idx].es);
      };
      screen(content, { backTo: () => renderCategory(cat), title: `📖 ${cat.name}` });
    }

    render();
    speak(cat.items[0].es);
  }

  // ---------- Quiz ----------

  function buildQuestions(cat, count) {
    const pool = cat ? cat.items : allItems;
    const picked = sample(pool, Math.min(count, pool.length));
    return picked.map(item => {
      const types = ['emoji', 'listen', 'read'];
      const type = types[Math.floor(Math.random() * types.length)];
      // Distractors must be unique on the field shown as choices.
      const field = type === 'emoji' ? 'emoji' : type === 'listen' ? 'en' : 'es';
      const seen = new Set([item[field]]);
      const distractors = [];
      for (const o of shuffle(pool)) {
        if (distractors.length === 3) break;
        if (o !== item && !seen.has(o[field])) {
          seen.add(o[field]);
          distractors.push(o);
        }
      }
      return { item, type, choices: shuffle([item, ...distractors]) };
    });
  }

  function startQuiz(cat) {
    const questions = buildQuestions(cat, 8);
    let qi = 0;
    let correct = 0;
    let xpEarned = 0;
    const back = cat ? () => renderCategory(cat) : renderHome;
    const title = cat ? `❓ ${cat.name}` : '❓ Quiz mixto';

    function renderQuestion() {
      const q = questions[qi];
      const prompts = {
        emoji: `Which picture is <b>“${esc(q.item.es)}”</b>?`,
        listen: 'Listen — what does it mean? 👂',
        read: `How do you say <b>“${esc(q.item.en)}”</b> ${q.item.emoji}?`,
      };
      const content = el(`
        <main class="quiz-screen">
          <div class="quiz-progress"><div class="quiz-bar" style="width:${(qi / questions.length) * 100}%"></div></div>
          <div class="quiz-prompt">${prompts[q.type]}</div>
          <div class="audio-row">
            <button class="round-btn play" title="Listen">🔊</button>
            <button class="round-btn slow" title="Listen slowly">🐢</button>
          </div>
          <div class="choices ${q.type === 'emoji' ? 'emoji-choices' : ''}"></div>
          <div class="quiz-feedback" aria-live="polite"></div>
        </main>`);

      content.querySelector('.play').onclick = () => speak(q.item.es);
      content.querySelector('.slow').onclick = () => speak(q.item.es, true);

      const choicesEl = content.querySelector('.choices');
      const feedback = content.querySelector('.quiz-feedback');
      let answered = false;

      q.choices.forEach(choice => {
        const label =
          q.type === 'emoji' ? `<span class="choice-emoji">${choice.emoji}</span>` :
          q.type === 'listen' ? esc(choice.en) :
          esc(choice.es);
        const btn = el(`<button class="choice-btn">${label}</button>`);
        btn.onclick = () => {
          if (answered) return;
          answered = true;
          const right = choice === q.item;
          btn.classList.add(right ? 'correct' : 'wrong');
          if (!right) {
            [...choicesEl.children].forEach((b, i) => {
              if (q.choices[i] === q.item) b.classList.add('correct');
            });
          } else {
            correct++;
            xpEarned += 10;
            addXp(10);
          }
          blip(right);
          speak(q.item.es);
          feedback.innerHTML = right
            ? `<span class="good">${PRAISE[Math.floor(Math.random() * PRAISE.length)]} +10 ⭐</span>`
            : `<span class="bad">${OOPS[Math.floor(Math.random() * OOPS.length)]}</span> “${esc(q.item.es)}” = ${esc(q.item.en)} ${q.item.emoji}`;
          const nextBtn = el(`<button class="nav-btn next-q">${qi === questions.length - 1 ? 'Resultados →' : 'Siguiente →'}</button>`);
          nextBtn.onclick = () => { qi++; qi < questions.length ? renderQuestion() : renderResults(); };
          feedback.appendChild(nextBtn);
          nextBtn.focus();
        };
        choicesEl.appendChild(btn);
      });

      screen(content, { backTo: back, title });
      if (q.type === 'listen') speak(q.item.es);
    }

    function renderResults() {
      const pct = correct / questions.length;
      const grade = pct === 1 ? '🏆 ¡Perfecto!' : pct >= 0.7 ? '🎉 ¡Muy bien!' : pct >= 0.4 ? '💪 ¡Sigue así!' : '🌱 ¡Buen comienzo!';
      const bestKey = cat ? cat.id : 'mixto';
      const prevBest = progress.best[bestKey] || 0;
      if (correct > prevBest) { progress.best[bestKey] = correct; saveProgress(); }
      const content = el(`
        <main class="results">
          <div class="hero-emoji">${pct >= 0.7 ? '🎉' : '💪'}</div>
          <h1>${grade}</h1>
          <p class="score">${correct} / ${questions.length} correct · +${xpEarned} ⭐</p>
          ${correct > prevBest ? '<p class="new-best">🌟 New best score!</p>' : ''}
          <button class="big-btn again">🔁 Otra vez <span>play again</span></button>
          <button class="big-btn home-btn">🏠 Inicio <span>back to home</span></button>
        </main>`);
      content.querySelector('.again').onclick = () => startQuiz(cat);
      content.querySelector('.home-btn').onclick = renderHome;
      screen(content, { backTo: back, title });
      blip(true);
    }

    renderQuestion();
  }

  // ---------- Parejas (matching) ----------

  function startMatch(cat) {
    // Need pairs distinguishable by emoji.
    const seen = new Set();
    const unique = cat.items.filter(i => !seen.has(i.emoji) && seen.add(i.emoji));
    const pairs = sample(unique, Math.min(6, unique.length));
    const words = shuffle(pairs);
    const pics = shuffle(pairs);
    let selectedWord = null;
    let selectedPic = null;
    let matched = 0;
    let tries = 0;

    const content = el(`
      <main class="match-screen">
        <p class="match-hint">Tap a word, then its picture 👆</p>
        <div class="match-cols">
          <div class="match-col words"></div>
          <div class="match-col pics"></div>
        </div>
        <div class="match-status" aria-live="polite"></div>
      </main>`);
    const wordsEl = content.querySelector('.words');
    const picsEl = content.querySelector('.pics');
    const status = content.querySelector('.match-status');

    function trySelect(btn, item, isWord) {
      if (btn.classList.contains('done')) return;
      if (isWord) {
        if (selectedWord) selectedWord.btn.classList.remove('selected');
        selectedWord = { btn, item };
        btn.classList.add('selected');
        speak(item.es);
      } else {
        if (selectedPic) selectedPic.btn.classList.remove('selected');
        selectedPic = { btn, item };
        btn.classList.add('selected');
      }
      if (selectedWord && selectedPic) {
        tries++;
        const a = selectedWord, b = selectedPic;
        selectedWord = null;
        selectedPic = null;
        if (a.item === b.item) {
          a.btn.classList.remove('selected');
          b.btn.classList.remove('selected');
          a.btn.classList.add('done');
          b.btn.classList.add('done');
          matched++;
          addXp(10);
          blip(true);
          if (matched === pairs.length) {
            status.innerHTML = `<span class="good">🎉 ¡Completado! ${pairs.length} pairs in ${tries} tries · +${pairs.length * 10} ⭐</span>`;
            const again = el(`<button class="nav-btn">🔁 Otra vez</button>`);
            again.onclick = () => startMatch(cat);
            status.appendChild(again);
          }
        } else {
          blip(false);
          [a.btn, b.btn].forEach(x => {
            x.classList.add('shake');
            setTimeout(() => x.classList.remove('selected', 'shake'), 450);
          });
        }
      }
    }

    words.forEach(item => {
      const btn = el(`<button class="match-btn">${esc(item.es)}</button>`);
      btn.onclick = () => trySelect(btn, item, true);
      wordsEl.appendChild(btn);
    });
    pics.forEach(item => {
      const btn = el(`<button class="match-btn pic">${item.emoji}</button>`);
      btn.onclick = () => trySelect(btn, item, false);
      picsEl.appendChild(btn);
    });

    screen(content, { backTo: () => renderCategory(cat), title: `🧩 ${cat.name}` });
  }

  // ---------- Go ----------

  renderHome();
})();
