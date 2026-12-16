// js/stars.js : شاشة نجومي

const STARS_HISTORY_COUNT = 5;

// أول رواية لسه مقفولة (الرواية القادمة)
function findNextLockedNovel() {
  for (let i = 0; i < NOVELS.length; i++) {
    if (!isNovelUnlocked(NOVELS[i])) {
      return NOVELS[i];
    }
  }
  return null;
}

// مجموع البارتات اللي اتقرت في كل الروايات
function countReadParts() {
  const all = loadValue('readParts', {});
  if (!all || typeof all !== 'object' || Array.isArray(all)) {
    return 0;
  }

  let total = 0;
  for (const novelId in all) {
    if (Array.isArray(all[novelId])) {
      total += all[novelId].length;
    }
  }
  return total;
}

function renderStarsBalance() {
  document.getElementById('stars-balance').textContent = getStars();
}

function renderNextNovel() {
  const novel = findNextLockedNovel();
  const card = document.getElementById('stars-next');
  const label = document.getElementById('stars-next-label');
  const amount = document.getElementById('stars-next-amount');
  const fill = document.getElementById('stars-next-fill');

  if (!novel) {
    card.setAttribute('data-id', '');
    label.textContent = 'فتحت كل الروايات';
    amount.textContent = '';
    fill.style.width = '100%';
    return;
  }

  const price = CONFIG.novelPrice;
  const owned = Math.min(getStars(), price);

  card.setAttribute('data-id', novel.id);
  label.textContent = 'الرواية القادمة: ' + novel.title;
  amount.textContent = owned + ' / ' + price;
  fill.style.width = Math.round((owned / price) * 100) + '%';
}

function renderStarsHistory() {
  const list = document.getElementById('stars-history');
  list.innerHTML = '';

  const log = getStarsLog().slice(0, STARS_HISTORY_COUNT);

  if (log.length === 0) {
    list.appendChild(makeEl('div', 'history-empty', 'لسه ما كسبتش نجوم'));
    return;
  }

  log.forEach(function (entry) {
    const row = makeEl('div', 'history-row');
    row.appendChild(makeEl('span', '', entry.label));

    const sign = entry.amount > 0 ? '+' : '';
    const className = entry.amount > 0 ? 'gain' : 'spend';
    row.appendChild(makeEl('b', className, sign + entry.amount));

    list.appendChild(row);
  });
}

function renderStarsStats() {
  const opened = NOVELS.filter(function (novel) {
    return isNovelUnlocked(novel);
  }).length;

  document.getElementById('stat-novels').textContent = opened + ' من ' + NOVELS.length;
  document.getElementById('stat-parts').textContent = countReadParts();
}

function renderStarsScreen() {
  renderStarsBalance();
  renderNextNovel();
  renderStarsHistory();
  renderStarsStats();
}

function renderStarsAvatar() {
  const avatar = document.getElementById('stars-avatar');
  const image = document.createElement('img');
  image.alt = '';
  image.addEventListener('error', function () {
    image.remove();
  });
  image.src = 'images/her.jpg';
  avatar.appendChild(image);
}

function initStars() {
  renderStarsAvatar();
  renderStarsScreen();

  document.addEventListener('stars:changed', renderStarsScreen);
  document.addEventListener('novels:changed', renderStarsScreen);

  // نحدّث الشاشة كل مرة تتفتح (عشان سجل الكسب يبقى جديد)
  document.addEventListener('screen:shown', function (event) {
    if (event.detail === 'screen-stars') {
      renderStarsScreen();
    }
  });

  document.getElementById('stars-next').addEventListener('click', function () {
    const novelId = document.getElementById('stars-next').getAttribute('data-id');
    if (novelId) {
      document.dispatchEvent(new CustomEvent('novel:open', { detail: novelId }));
    }
  });

  document.getElementById('stars-play').addEventListener('click', function () {
    showScreen('screen-games');
  });
}