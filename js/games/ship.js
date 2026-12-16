// js/games/ship.js : لعبة سفينة الفضاء

const SH_DURATION = 60;
const SH_LIVES = 3;
const SH_SHIP_W = 48;
const SH_SHIP_H = 60;
const SH_INVULNERABLE_TIME = 1.2;
const SH_REWARD_SURVIVED = 15;
const SH_REWARD_DIED = 5;
const SH_REWARD_MAX = 40;
const SH_POINTS_PER_EXTRA_STAR = 40;

const SH_SHIP_SVG =
  '<svg viewBox="0 0 48 60" aria-hidden="true">' +
  '<path d="M24 2l18 46-18-10-18 10z" fill="#ff7ab8"/>' +
  '<path d="M24 40l6 14-6-4-6 4z" fill="#f2d27a"/></svg>';

const SH_LIFE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l5 14-5-3-5 3z"/></svg>';

const SH_STAR_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>';

let shRunning = false;
let shPaused = false;
let shItems = [];
let shScore = 0;
let shLives = SH_LIVES;
let shTimeLeft = SH_DURATION;
let shLastTime = 0;
let shNextRock = 0;
let shNextStar = 0;
let shAreaWidth = 0;
let shAreaHeight = 0;
let shFrameId = 0;
let shShipEl = null;
let shShipX = 0;
let shShipY = 0;
let shShipTargetX = 0;
let shInvulnerable = 0;
let shDragging = false;
let shShownScore = -1;
let shShownSeconds = -1;

function shRenderLives() {
  const box = document.getElementById('sh-lives');
  box.innerHTML = '';

  for (let i = 0; i < SH_LIVES; i++) {
    const life = makeEl('span', 'life' + (i < shLives ? '' : ' lost'));
    life.innerHTML = SH_LIFE_ICON;
    box.appendChild(life);
  }
}

function shUpdateScore() {
  const shown = Math.floor(shScore);

  if (shown !== shShownScore) {
    shShownScore = shown;
    document.getElementById('sh-score').textContent = shown;
  }
}

function shUpdateTimer() {
  const seconds = Math.max(0, Math.ceil(shTimeLeft));

  if (seconds !== shShownSeconds) {
    shShownSeconds = seconds;
    const minutes = Math.floor(seconds / 60);
    const rest = String(seconds % 60).padStart(2, '0');
    document.getElementById('sh-timer').textContent = minutes + ':' + rest;
  }

  document.getElementById('sh-timebar').style.width = (shTimeLeft / SH_DURATION) * 100 + '%';
}

function shFloatText(x, y, text, isBad) {
  const label = makeEl('span', 'float-text' + (isBad ? ' bad' : ''), text);
  label.style.left = x + 'px';
  label.style.top = y + 'px';

  document.getElementById('sh-area').appendChild(label);
  setTimeout(function () {
    label.remove();
  }, 700);
}

function shShake() {
  const area = document.getElementById('sh-area');
  area.classList.add('hit-bad');
  setTimeout(function () {
    area.classList.remove('hit-bad');
  }, 300);
}

// بنحرك هدف السفينة لمكان الإصبع (بالعرض بس)
function shMoveTo(event) {
  const rect = document.getElementById('sh-area').getBoundingClientRect();
  const x = event.clientX - rect.left - SH_SHIP_W / 2;
  shShipTargetX = Math.max(0, Math.min(shAreaWidth - SH_SHIP_W, x));
}

function shSpawn(type) {
  const progress = 1 - shTimeLeft / SH_DURATION;
  const element = makeEl('div', 'game-item no-touch');

  let size = 56;
  let radius = 20;
  let speed = 0;

  if (type === 'star') {
    element.innerHTML = SH_STAR_SVG;
    speed = 120 + Math.random() * 80;
  } else {
    size = 34 + Math.random() * 26;
    radius = size * 0.4;
    speed = 150 + Math.random() * 100 + progress * 110;

    const body = makeEl('div', 'game-rock-body');
    body.style.width = '100%';
    body.style.height = '100%';

    element.style.width = size + 'px';
    element.style.height = size + 'px';
    element.appendChild(body);
  }

  const item = {
    element: element,
    type: type,
    size: size,
    radius: radius,
    speed: speed,
    x: Math.random() * (shAreaWidth - size),
    y: -size
  };

  document.getElementById('sh-area').appendChild(element);
  shItems.push(item);
}

// هل العنصر لمس السفينة؟ (قياس المسافة بين المراكز)
function shTouches(item) {
  const shipX = shShipX + SH_SHIP_W / 2;
  const shipY = shShipY + SH_SHIP_H / 2 + 4;
  const dx = item.x + item.size / 2 - shipX;
  const dy = item.y + item.size / 2 - shipY;

  // النجمة بنسهّل لمسها، والكويكب بنحسبه بدقة
  const reach = item.radius + (item.type === 'star' ? 26 : 14);
  return dx * dx + dy * dy < reach * reach;
}

function shClearArea() {
  document.getElementById('sh-area').innerHTML = '';
  shItems = [];
  shShipEl = null;
}

function shStop() {
  shRunning = false;
  shPaused = false;
  shDragging = false;
  cancelAnimationFrame(shFrameId);
  shClearArea();
}

function shFinish(survived) {
  const score = Math.floor(shScore);
  const base = survived ? SH_REWARD_SURVIVED : SH_REWARD_DIED;
  const earned = Math.min(SH_REWARD_MAX, base + Math.floor(score / SH_POINTS_PER_EXTRA_STAR));

  shStop();
  earnStars(earned, 'سفينة الفضاء');
  showRoundEnd({ gameId: 'ship', score: score, earned: earned });
}

function shHitRock() {
  shLives--;
  shInvulnerable = SH_INVULNERABLE_TIME;
  shShipEl.classList.add('hurt');
  shRenderLives();
  shShake();
}

function shFrame(now) {
  if (!shRunning || shPaused) {
    return;
  }

  let dt = (now - shLastTime) / 1000;
  shLastTime = now;
  if (dt > 0.05) {
    dt = 0.05;
  }

  shTimeLeft -= dt;
  if (shTimeLeft <= 0) {
    shTimeLeft = 0;
    shUpdateTimer();
    shFinish(true);
    return;
  }

  const progress = 1 - shTimeLeft / SH_DURATION;
  shScore += dt * 4;

  // السفينة بتتحرك ناحية الإصبع بنعومة
  shShipX += (shShipTargetX - shShipX) * Math.min(1, dt * 14);
  shShipEl.style.transform = 'translate3d(' + shShipX + 'px,' + shShipY + 'px,0)';

  if (shInvulnerable > 0) {
    shInvulnerable -= dt;
    if (shInvulnerable <= 0) {
      shShipEl.classList.remove('hurt');
    }
  }

  shNextRock -= dt;
  shNextStar -= dt;

  if (shNextRock <= 0) {
    shSpawn('rock');
    shNextRock = 0.9 - 0.45 * progress;
  }
  if (shNextStar <= 0) {
    shSpawn('star');
    shNextStar = 1.4 - 0.4 * progress;
  }

  for (let i = shItems.length - 1; i >= 0; i--) {
    const item = shItems[i];

    item.y += item.speed * dt;
    item.element.style.transform = 'translate3d(' + item.x + 'px,' + item.y + 'px,0)';

    if (shTouches(item)) {
      if (item.type === 'star') {
        shScore += 10;
        shFloatText(item.x + 16, item.y, '+10', false);
        item.element.remove();
        shItems.splice(i, 1);
        continue;
      }

      // الكويكب بيضرب بس لو السفينة مش في فترة الحماية
      if (shInvulnerable <= 0) {
        item.element.remove();
        shItems.splice(i, 1);
        shHitRock();

        if (shLives <= 0) {
          shFinish(false);
          return;
        }
        continue;
      }
    }

    if (item.y > shAreaHeight) {
      item.element.remove();
      shItems.splice(i, 1);
    }
  }

  shUpdateScore();
  shUpdateTimer();
  shFrameId = requestAnimationFrame(shFrame);
}

function shResume() {
  if (!shRunning || !shPaused) {
    return;
  }

  shPaused = false;
  shLastTime = performance.now();
  shFrameId = requestAnimationFrame(shFrame);
}

function shQuit() {
  shStop();
  showScreen('screen-games');
}

function shPause() {
  if (!shRunning || shPaused) {
    return;
  }

  shPaused = true;
  shDragging = false;
  cancelAnimationFrame(shFrameId);

  showPopup({
    icon: 'star',
    title: 'اللعبة متوقفة',
    text: '',
    buttons: [
      { label: 'كمّل', style: 'main', onClick: shResume },
      { label: 'خروج', style: 'ghost', onClick: shQuit }
    ]
  });
}

function startShip() {
  closePopup();
  shClearArea();

  shRunning = true;
  shPaused = false;
  shDragging = false;
  shScore = 0;
  shLives = SH_LIVES;
  shTimeLeft = SH_DURATION;
  shNextRock = 1.2;
  shNextStar = 1.8;
  shInvulnerable = 0;
  shShownScore = -1;
  shShownSeconds = -1;

  showScreen('screen-ship');

  // بنقيس مساحة اللعب بعد ما الشاشة تظهر
  const area = document.getElementById('sh-area');
  shAreaWidth = area.clientWidth;
  shAreaHeight = area.clientHeight;

  shShipX = (shAreaWidth - SH_SHIP_W) / 2;
  shShipTargetX = shShipX;
  shShipY = shAreaHeight - SH_SHIP_H - 70;

  shShipEl = makeEl('div', 'ship');
  shShipEl.innerHTML = SH_SHIP_SVG;
  shShipEl.style.transform = 'translate3d(' + shShipX + 'px,' + shShipY + 'px,0)';
  area.appendChild(shShipEl);

  shRenderLives();
  shUpdateScore();
  shUpdateTimer();

  shLastTime = performance.now();
  shFrameId = requestAnimationFrame(shFrame);
}

function initShip() {
  const area = document.getElementById('sh-area');

  area.addEventListener('pointerdown', function (event) {
    if (!shRunning || shPaused) {
      return;
    }
    shDragging = true;
    shMoveTo(event);
  });

  area.addEventListener('pointermove', function (event) {
    if (shDragging) {
      shMoveTo(event);
    }
  });

  area.addEventListener('pointerup', function () {
    shDragging = false;
  });
  area.addEventListener('pointercancel', function () {
    shDragging = false;
  });

  document.getElementById('sh-pause').addEventListener('click', function () {
    // لو اللعبة واقفة (قفلنا النافذة بالضغط برا) الضغطة دي بتكمّل
    if (shPaused) {
      closePopup();
      shResume();
    } else {
      shPause();
    }
  });

  // لو الصفحة اتخبت (خرجت من التطبيق) نوقف اللعبة
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && shRunning && !shPaused) {
      shPause();
    }
  });
}

registerGame('ship', startShip);