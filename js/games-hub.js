// js/games-hub.js : قاعدة الألعاب + شاشة نهاية الجولة + أعلى النتائج

// ترتيب الألعاب في القاعدة
const GAME_ORDER = ['star-catcher', 'ship', 'memory', 'quiz'];

const GAME_INFO = {
  'star-catcher': {
    title: 'صيد النجوم',
    desc: 'اضغط على النجوم وتفادى الكويكبات',
    icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>'
  },
  ship: {
    title: 'سفينة الفضاء',
    desc: 'حرّك سفينتك وتفادى الكويكبات',
    icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l5 14-5-3-5 3z"/></svg>'
  },
  memory: {
    title: 'تطابق الكواكب',
    desc: 'اقلب الكروت وطابق الأزواج',
    icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="11" height="14" rx="2"/><path d="M17 8l3 1-3 10"/></svg>'
  },
  quiz: {
    title: 'سؤال وجواب',
    desc: 'اختبر نفسك في أحداث الروايات',
    icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 015 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01"/></svg>'
  }
};

// الألعاب الجاهزة بتسجل نفسها هنا: رقم اللعبة ودالة بدايتها
const GAME_STARTERS = {};

let roundReplayId = null;

function registerGame(id, startFunction) {
  GAME_STARTERS[id] = startFunction;
}

function getBestScore(gameId) {
  const all = loadValue('bestScores', {});
  if (!all || typeof all[gameId] !== 'number') {
    return 0;
  }
  return all[gameId];
}

function saveBestScore(gameId, score) {
  let all = loadValue('bestScores', {});
  if (!all || typeof all !== 'object' || Array.isArray(all)) {
    all = {};
  }

  all[gameId] = score;
  saveValue('bestScores', all);
}

function startGame(id) {
  const starter = GAME_STARTERS[id];
  if (typeof starter === 'function') {
    starter();
  }
}

function renderGamesStars() {
  document.getElementById('games-stars').textContent = getStars();
}

function renderGamesHub() {
  const list = document.getElementById('games-list');
  list.innerHTML = '';

  GAME_ORDER.forEach(function (id) {
    const info = GAME_INFO[id];
    const ready = typeof GAME_STARTERS[id] === 'function';
    const best = getBestScore(id);

    const card = makeEl('div', 'game-card');

    const icon = makeEl('div', 'game-icon');
    icon.innerHTML = info.icon;
    card.appendChild(icon);

    const box = makeEl('div', 'game-info');
    box.appendChild(makeEl('div', 'game-name', info.title));
    box.appendChild(makeEl('div', 'game-desc', info.desc));

    if (ready) {
      box.appendChild(makeEl('div', 'game-best', best > 0 ? 'أعلى نتيجة ' + best : 'لسه ما لعبتش'));
    }
    card.appendChild(box);

    const button = makeEl('button', 'game-play', ready ? 'العب' : 'قريباً');
    button.disabled = !ready;

    if (ready) {
      button.addEventListener('click', function () {
        startGame(id);
      });
    }
    card.appendChild(button);

    list.appendChild(card);
  });
}

// المربع اللي بيقول "باقي كام نجمة لفتح الرواية القادمة"
function renderRoundNext() {
  const box = document.getElementById('round-next');
  box.innerHTML = '';

  const novel = findNextLockedNovel();
  if (!novel) {
    box.hidden = true;
    return;
  }

  box.hidden = false;

  const stars = getStars();
  const price = CONFIG.novelPrice;
  const missing = Math.max(0, price - stars);

  const text =
    missing > 0 ? 'باقي ' + missing + ' نجمة لفتح ' + novel.title : 'تقدر تفتح ' + novel.title + ' دلوقتي';
  box.appendChild(makeEl('div', '', text));

  const bar = makeEl('div', 'progress');
  const fill = makeEl('div', 'progress-fill gold');
  fill.style.width = Math.round((Math.min(stars, price) / price) * 100) + '%';
  bar.appendChild(fill);
  box.appendChild(bar);
}

// result: { gameId, score, earned }
function showRoundEnd(result) {
  const previousBest = getBestScore(result.gameId);
  const isRecord = result.score > previousBest;

  if (isRecord) {
    saveBestScore(result.gameId, result.score);
  }

  roundReplayId = result.gameId;

  document.getElementById('round-earned').textContent = '+' + result.earned;
  document.getElementById('round-score').textContent = result.score;
  document.getElementById('round-best').textContent = Math.max(previousBest, result.score);
  document.getElementById('round-record').textContent = isRecord && previousBest > 0 ? 'رقم قياسي جديد' : '';

  renderRoundNext();
  showScreen('screen-round-end');
}

function initGamesHub() {
  renderGamesHub();
  renderGamesStars();

  document.addEventListener('stars:changed', renderGamesStars);

  // نحدّث أعلى النتائج كل مرة القاعدة تتفتح
  document.addEventListener('screen:shown', function (event) {
    if (event.detail === 'screen-games') {
      renderGamesHub();
    }
  });

  document.getElementById('round-again').addEventListener('click', function () {
    if (roundReplayId) {
      startGame(roundReplayId);
    }
  });

  document.getElementById('round-back').addEventListener('click', function () {
    showScreen('screen-games');
  });
}