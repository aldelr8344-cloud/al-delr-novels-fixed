// js/games/memory.js : لعبة تطابق الكواكب

const MEM_LEVELS = [
  { cols: 4, rows: 3, time: 60 },
  { cols: 4, rows: 4, time: 75 },
  { cols: 4, rows: 5, time: 90 },
  { cols: 5, rows: 6, time: 120 }
];

const MEM_REWARD_BASE = 10;
const MEM_REWARD_PER_LEVEL = 5;
const MEM_FLIP_BACK_DELAY = 700;

// 15 كوكب بألوان مختلفة (أقصى مستوى محتاج 15 زوج)
const MEM_PLANETS = [
  'radial-gradient(circle at 35% 35%, #ff9ccb, #a02a66)',
  'radial-gradient(circle at 35% 35%, #f2d27a, #8a5a1a)',
  'radial-gradient(circle at 35% 35%, #8ec5ff, #2a3f8a)',
  'radial-gradient(circle at 35% 35%, #c9a0ff, #4a2a8a)',
  'radial-gradient(circle at 35% 35%, #ff9ccb, #5a0f2e)',
  'radial-gradient(circle at 35% 35%, #ffd6ea, #a02a66)',
  'radial-gradient(circle at 35% 35%, #9ef0e0, #1d6b66)',
  'radial-gradient(circle at 35% 35%, #ffb38a, #8a3a1a)',
  'radial-gradient(circle at 35% 35%, #b5f28a, #3a6b1a)',
  'radial-gradient(circle at 35% 35%, #ff8aa0, #7a1030)',
  'radial-gradient(circle at 35% 35%, #a0b4ff, #1d2a6b)',
  'radial-gradient(circle at 35% 35%, #f7f0a0, #7a6a1a)',
  'radial-gradient(circle at 35% 35%, #e6a0ff, #6b1a7a)',
  'radial-gradient(circle at 35% 35%, #8affd0, #1a6b4a)',
  'radial-gradient(circle at 35% 35%, #ffc4a0, #7a4a2a)'
];

const MEM_BACK_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>';

let memRunning = false;
let memPaused = false;
let memLock = false;
let memGameId = 0;
let memLevel = 1;
let memCards = [];
let memFirst = null;
let memMoves = 0;
let memMatchedPairs = 0;
let memTotalPairs = 0;
let memTimeLeft = 0;
let memTimeTotal = 0;
let memLastTick = 0;
let memTimerId = null;
let memShownSeconds = -1;

// خلط عشوائي عادل (Fisher-Yates): بنبدّل كل عنصر مع عنصر عشوائي قبله
function memShuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = list[i];
    list[i] = list[j];
    list[j] = temp;
  }
  return list;
}

function memUpdateHud() {
  document.getElementById('mem-level').textContent = 'المستوى ' + memLevel;
  document.getElementById('mem-moves').textContent = 'الحركات ' + memMoves;
}

function memUpdateTimer() {
  const seconds = Math.max(0, Math.ceil(memTimeLeft));

  if (seconds !== memShownSeconds) {
    memShownSeconds = seconds;
    const minutes = Math.floor(seconds / 60);
    const rest = String(seconds % 60).padStart(2, '0');
    document.getElementById('mem-timer').textContent = minutes + ':' + rest;
  }

  document.getElementById('mem-timebar').style.width = (memTimeLeft / memTimeTotal) * 100 + '%';
}

function memCreateCard(planetIndex) {
  const element = makeEl('button', 'mem-card');
  const inner = makeEl('div', 'mem-inner');

  const back = makeEl('div', 'mem-face mem-back');
  back.innerHTML = MEM_BACK_ICON;

  const front = makeEl('div', 'mem-face mem-front');
  const planet = makeEl('div', 'mem-planet');
  planet.style.background = MEM_PLANETS[planetIndex];

  if (planetIndex % 3 === 0) {
    planet.appendChild(makeEl('span', 'mem-ring'));
  }

  front.appendChild(planet);
  inner.appendChild(back);
  inner.appendChild(front);
  element.appendChild(inner);

  const card = {
    element: element,
    planet: planetIndex,
    flipped: false,
    matched: false
  };

  element.addEventListener('click', function () {
    memFlip(card);
  });

  return card;
}

function memCheckPair(first, second) {
  const gameId = memGameId;

  if (first.planet === second.planet) {
    first.matched = true;
    second.matched = true;
    first.element.classList.add('matched');
    second.element.classList.add('matched');

    memMatchedPairs++;
    memLock = false;

    if (memMatchedPairs === memTotalPairs) {
      // نستنى نص ثانية عشان تشوف آخر زوج
      setTimeout(function () {
        if (gameId === memGameId && memRunning) {
          memFinish(true);
        }
      }, 500);
    }
    return;
  }

  // مش متطابقين: نقلبهم تاني بعد لحظة
  setTimeout(function () {
    if (gameId !== memGameId) {
      return;
    }

    first.flipped = false;
    second.flipped = false;
    first.element.classList.remove('flipped');
    second.element.classList.remove('flipped');
    memLock = false;
  }, MEM_FLIP_BACK_DELAY);
}

function memFlip(card) {
  if (!memRunning || memPaused || memLock || card.flipped || card.matched) {
    return;
  }

  card.flipped = true;
  card.element.classList.add('flipped');

  if (memFirst === null) {
    memFirst = card;
    return;
  }

  const first = memFirst;
  memFirst = null;
  memLock = true;
  memMoves++;
  memUpdateHud();

  memCheckPair(first, card);
}

function memStop() {
  memRunning = false;
  memPaused = false;
  memLock = false;
  memFirst = null;

  clearInterval(memTimerId);
  memTimerId = null;

  document.getElementById('mem-grid').innerHTML = '';
  memCards = [];
}

function memFinish(won) {
  const level = memLevel;
  const fullReward = MEM_REWARD_BASE + level * MEM_REWARD_PER_LEVEL;

  // لو خلصت: مكافأة كاملة. لو الوقت خلص: جزء صغير على قد الأزواج اللي طابقتها
  let earned = fullReward;
  let score = Math.max(0, level * 100 + Math.round(memTimeLeft) * 5 - memMoves * 2);

  if (!won) {
    earned = Math.floor((memMatchedPairs / memTotalPairs) * fullReward * 0.4);
    score = memMatchedPairs * 10;
  } else if (level < MEM_LEVELS.length) {
    // المستوى الجاي يتفتح
    saveValue('memoryLevel', level + 1);
  }

  memStop();
  earnStars(earned, 'تطابق الكواكب');
  showRoundEnd({ gameId: 'memory', score: score, earned: earned });
}

function memTick() {
  if (!memRunning || memPaused) {
    return;
  }

  const now = performance.now();
  memTimeLeft -= (now - memLastTick) / 1000;
  memLastTick = now;

  if (memTimeLeft <= 0) {
    memTimeLeft = 0;
    memUpdateTimer();
    memFinish(false);
    return;
  }

  memUpdateTimer();
}

function memResume() {
  if (!memRunning || !memPaused) {
    return;
  }

  memPaused = false;
  memLastTick = performance.now();
}

function memQuit() {
  memStop();
  showScreen('screen-games');
}

function memPause() {
  if (!memRunning || memPaused) {
    return;
  }

  memPaused = true;

  showPopup({
    icon: 'star',
    title: 'اللعبة متوقفة',
    text: '',
    buttons: [
      { label: 'كمّل', style: 'main', onClick: memResume },
      { label: 'خروج', style: 'ghost', onClick: memQuit }
    ]
  });
}

function startMemory() {
  closePopup();
  memStop();
  memGameId++;

  // المستوى المحفوظ (يبدأ من 1 ويزيد لما تكسب)
  const saved = loadValue('memoryLevel', 1);
  memLevel = typeof saved === 'number' && saved >= 1 ? Math.min(saved, MEM_LEVELS.length) : 1;

  const level = MEM_LEVELS[memLevel - 1];
  memTotalPairs = (level.cols * level.rows) / 2;
  memMatchedPairs = 0;
  memMoves = 0;
  memTimeTotal = level.time;
  memTimeLeft = level.time;
  memShownSeconds = -1;

  // كل كوكب مرتين، وبعدين نخلطهم
  const planets = [];
  for (let i = 0; i < memTotalPairs; i++) {
    planets.push(i);
    planets.push(i);
  }
  memShuffle(planets);

  const grid = document.getElementById('mem-grid');
  grid.innerHTML = '';
  grid.style.gridTemplateColumns = 'repeat(' + level.cols + ', 1fr)';

  planets.forEach(function (planetIndex) {
    const card = memCreateCard(planetIndex);
    memCards.push(card);
    grid.appendChild(card.element);
  });

  memRunning = true;
  memUpdateHud();
  memUpdateTimer();
  showScreen('screen-memory');

  memLastTick = performance.now();
  memTimerId = setInterval(memTick, 200);
}

function initMemory() {
  document.getElementById('mem-pause').addEventListener('click', function () {
    // لو اللعبة واقفة (قفلنا النافذة بالضغط برا) الضغطة دي بتكمّل
    if (memPaused) {
      closePopup();
      memResume();
    } else {
      memPause();
    }
  });

  // لو الصفحة اتخبت (خرجت من التطبيق) نوقف اللعبة
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && memRunning && !memPaused) {
      memPause();
    }
  });
}

registerGame('memory', startMemory);