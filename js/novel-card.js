// js/novel-card.js : بيعمل كارت الرواية (للرئيسية والمكتبة)

const LOCK_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<rect x="5" y="11" width="14" height="9" rx="2"/>' +
  '<path d="M8 11V8a4 4 0 018 0v3"/>' +
  '</svg>';

// بتعمل عنصر HTML بكلاس ونص في سطر واحد
function makeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  if (text) {
    el.textContent = text;
  }
  return el;
}

function getCoverPath(novel) {
  return 'images/covers/' + novel.id + '.jpg';
}

// صورة الغلاف: لو الملف مش موجود بتتشال والغلاف التلقائي (الألوان) يفضل ظاهر
function createCoverImage(novel) {
  const image = document.createElement('img');
  image.alt = '';
  image.loading = 'lazy';
  image.addEventListener('error', function() {
    image.remove();
  });
  image.src = getCoverPath(novel);
  return image;
}

function createNovelCard(novel, index) {
  const unlocked = isNovelUnlocked(novel);
  
  const card = makeEl('button', 'novel-card ' + (unlocked ? 'open' : 'locked'));
  card.setAttribute('data-id', novel.id);
  
  const coverClass = 'card-cover grad-' + (index % 4) + (unlocked ? ' glow' : '');
  const cover = makeEl('div', coverClass);
  
  cover.appendChild(createCoverImage(novel));
  cover.appendChild(makeEl('span', 'card-number', novel.id.replace('novel-', '')));
  
  if (!unlocked) {
    const lock = makeEl('div', 'card-lock');
    lock.innerHTML = LOCK_ICON + '<span>' + CONFIG.novelPrice + '</span>';
    cover.appendChild(lock);
  }
  
  card.appendChild(cover);
  card.appendChild(makeEl('div', 'card-title', novel.title));
  card.appendChild(makeEl('div', 'card-tag', novel.tag || GENRES[novel.genre]));
  
  card.addEventListener('click', function() {
    document.dispatchEvent(new CustomEvent('novel:open', { detail: novel.id }));
  });
  
  return card;
}