// js/games/star-catcher.js : لعبة صيد النجوم

const SC_DURATION = 60;
const SC_ITEM_SIZE = 56;
const SC_REWARD_MIN = 10;
const SC_REWARD_MAX = 25;
const SC_POINTS_PER_EXTRA_STAR = 100;

const SC_STAR_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>';

let scRunning = false;
let scPaused = false;
let scItems = [];
let scScore = 0;
let scCombo = 0;
let scTimeLeft = SC_DURATION;
let scLastTime = 0;
let scNextStar = 0;
let scNextRock = 0;
let scAreaWidth = 0;
let scAreaHeight = 0;
let scFrameId = 0;
let scShownSeconds = -1;

// المضاعف: كل 5 نجوم ورا بعض بيزيد واحد، وأقصى حاجة x4
function scGetMultiplier() {
  return Math.min(1 + Math.floor(scCombo / 5), 4);
}

function scUpdateScore() {
  document.getElementById('sc-score').textContent = scScore;

  const combo = document.getElementById('sc-combo');
  combo.innerHTML = '';

  const multiplier = scGetMultiplier();
  if (multiplier > 1) {
    combo.appendChild(makeEl('span', '', 'x' + multiplier + ' سلسلة'));
  }
}

function scUpdateTimer() {
  const seconds = Math.max(0, Math.ceil(scTimeLeft));

  if (seconds !== scShownSeconds) {
    scShownSeconds = seconds;
    const minutes = Math.floor(seconds / 60);
    const rest = String(seconds % 60).padStart(2, '0');
    document.getElementById('sc-timer').textContent = minutes + ':' + rest;
  }

  document.getElementById('sc-timebar').style.width = (scTimeLeft / SC_DURATION) * 100 + '%';
}

// رقم بيطلع ويختفي مكان الضغطة (+10 أو -15)
function scFloatText(x, y, text, isBad) {
  const label = makeEl('span', 'float-text' + (isBad ? ' bad' : ''), text);
  label.style.left = x + 'px';
  label.style.top = y + 'px';

  document.getElementById('sc-area').appendChild(label);
  setTimeout(function () {
    label.remove();
  }, 700);
}

function scShake() {
  const area = document.getElementById('sc-area');
  area.classList.add('hit-bad');
  setTimeout(function () {
    area.classList.remove('hit-bad');
  }, 300);
}

function scTap(item) {
  if (item.done || !scRunning || scPaused) {
    return;
  }

  item.done = true;
  item.element.remove();

  if (item.type === 'star') {
    scCombo++;
    const points = 10 * scGetMultiplier();
    scScore += points;
    scFloatText(item.x + 16, item.y, '+' + points, false);
  } else {
    scCombo = 0;
    const lost = Math.min(scScore, 15);
    scScore -= lost;
    scFloatText(item.x + 16, item.y, '-' + lost, true);
    scShake();
  }

  scUpdateScore();
}

function scSpawn(type) {
  const element = makeEl('div', 'game-item');

  if (type === 'star') {
    element.innerHTML = SC_STAR_SVG;
  } else {
    element.appendChild(makeEl('div', 'game-rock-body'));
  }

  const progress = 1 - scTimeLeft / SC_DURATION;
  const item = {
    element: element,
    type: type,
    x: Math.random() * (scAreaWidth - SC_ITEM_SIZE),
    y: -SC_ITEM_SIZE,
    speed: 110 + Math.random() * 70 + progress * 90,
    done: false
  };

  element.addEventListener('pointerdown', function (event) {
    event.preventDefault();
    scTap(item);
  });

  document.getElementById('sc-area').appendChild(element);
  scItems.push(item);
}

function scClearArea() {
  document.getElementById('sc-area').innerHTML = '';
  scItems = [];
}

function scStop() {
  scRunning = false;
  scPaused = false;
  cancelAnimationFrame(scFrameId);
  scClearArea();
}

function scFinish() {
  const score = scScore;
  const earned = Math.min(SC_REWARD_MAX, SC_REWARD_MIN + Math.floor(score / SC_POINTS_PER_EXTRA_STAR));

  scStop();
  earnStars(earned, 'صيد النجوم');
  showRoundEnd({ gameId: 'star-catcher', score: score, earned: earned });
}

function scFrame(now) {
  if (!scRunning || scPaused) {
    return;
  }

  let dt = (now - scLastTime) / 1000;
  scLastTime = now;
  if (dt > 0.05) {
    dt = 0.05;
  }

  scTimeLeft -= dt;
  if (scTimeLeft <= 0) {
    scTimeLeft = 0;
    scUpdateTimer();
    scFinish();
    return;
  }

  // الجولة بتسخن: النجوم والكويكبات بتنزل أسرع وأكتر مع الوقت
  const progress = 1 - scTimeLeft / SC_DURATION;

  scNextStar -= dt;
  scNextRock -= dt;

  if (scNextStar <= 0) {
    scSpawn('star');
    scNextStar = 0.75 - 0.25 * progress;
  }
  if (scNextRock <= 0) {
    scSpawn('rock');
    scNextRock = 1.7 - 0.6 * progress;
  }

  for (let i = scItems.length - 1; i >= 0; i--) {
    const item = scItems[i];

    if (item.done) {
      scItems.splice(i, 1);
      continue;
    }

    item.y += item.speed * dt;
    item.element.style.transform = 'translate3d(' + item.x + 'px,' + item.y + 'px,0)';

    if (item.y > scAreaHeight) {
      // نجمة وقعت من غير ما نمسكها: السلسلة بتتقطع
      if (item.type === 'star' && scCombo > 0) {
        scCombo = 0;
        scUpdateScore();
      }
      item.element.remove();
      scItems.splice(i, 1);
    }
  }

  scUpdateTimer();
  scFrameId = requestAnimationFrame(scFrame);
}

function scResume() {
  if (!scRunning || !scPaused) {
    return;
  }

  scPaused = false;
  scLastTime = performance.now();
  scFrameId = requestAnimationFrame(scFrame);
}

function scQuit() {
  scStop();
  showScreen('screen-games');
}

function scPause() {
  if (!scRunning || scPaused) {
    return;
  }

  scPaused = true;
  cancelAnimationFrame(scFrameId);

  showPopup({
    icon: 'star',
    title: 'اللعبة متوقفة',
    text: '',
    buttons: [
      { label: 'كمّل', style: 'main', onClick: scResume },
      { label: 'خروج', style: 'ghost', onClick: scQuit }
    ]
  });
}

function startStarCatcher() {
  closePopup();
  scClearArea();

  scRunning = true;
  scPaused = false;
  scScore = 0;
  scCombo = 0;
  scTimeLeft = SC_DURATION;
  scNextStar = 0.3;
  scNextRock = 1.5;
  scShownSeconds = -1;

  showScreen('screen-star-catcher');

  // بنقيس مساحة اللعب بعد ما الشاشة تظهر
  const area = document.getElementById('sc-area');
  scAreaWidth = area.clientWidth;
  scAreaHeight = area.clientHeight;

  scUpdateScore();
  scUpdateTimer();

  scLastTime = performance.now();
  scFrameId = requestAnimationFrame(scFrame);
}

function initStarCatcher() {
  document.getElementById('sc-pause').addEventListener('click', function () {
    // لو اللعبة واقفة (قفلنا النافذة بالضغط برا) الضغطة دي بتكمّل
    if (scPaused) {
      closePopup();
      scResume();
    } else {
      scPause();
    }
  });

  // لو الصفحة اتخبت (خرجت من التطبيق) نوقف اللعبة
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && scRunning && !scPaused) {
      scPause();
    }
  });
}

registerGame('star-catcher', startStarCatcher);