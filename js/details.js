// js/details.js : شاشة تفاصيل الرواية

const CHECK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';

let detailsNovel = null;
let detailsBackTo = 'screen-library';

function openPart(novelId, part) {
  document.dispatchEvent(
    new CustomEvent('part:open', { detail: { novelId: novelId, part: part } })
  );
}

function requestUnlock(novelId) {
  document.dispatchEvent(new CustomEvent('novel:unlock-request', { detail: novelId }));
}

// رقم البارت الحالي في الرواية دي (0 لو لسه ما بدأتش)
function getCurrentPart(novel) {
  const last = getLastRead();
  if (last && last.novelId === novel.id) {
    return last.part;
  }
  return 0;
}

function renderDetailsHeader(novel) {
  const index = NOVELS.indexOf(novel);
  document.getElementById('details-hero').className = 'details-hero grad-' + (index % 4);
  
  const cover = document.getElementById('details-cover');
  cover.innerHTML = '';
  cover.appendChild(createCoverImage(novel));
  
  document.getElementById('details-number').textContent = novel.id.replace('novel-', '');
  document.getElementById('details-title').textContent = novel.title;
  document.getElementById('details-tag').textContent = novel.tag || GENRES[novel.genre];
  document.getElementById('details-desc').textContent = novel.description;
  
  const meta = document.getElementById('details-meta');
  meta.innerHTML = '';
  meta.appendChild(makeEl('span', 'meta-chip', CONFIG.partsPerNovel + ' بارت'));
  meta.appendChild(makeEl('span', 'meta-chip', CONFIG.wordsLabel));
}

function renderDetailsActions(novel, unlocked, currentPart) {
  const actions = document.getElementById('details-actions');
  actions.innerHTML = '';
  
  if (unlocked) {
    const label = currentPart > 0 ? 'كمّل القراءة (البارت ' + currentPart + ')' : 'ابدأ القراءة';
    const readButton = makeEl('button', 'btn-main', label);
    
    readButton.addEventListener('click', function() {
      openPart(novel.id, Math.max(currentPart, 1));
    });
    
    actions.appendChild(readButton);
    return;
  }
  
  const unlockButton = makeEl('button', 'btn-gold', 'افتح الرواية (' + CONFIG.novelPrice + ' نجمة)');
  unlockButton.addEventListener('click', function() {
    requestUnlock(novel.id);
  });
  actions.appendChild(unlockButton);
  
  if (CONFIG.freePreviewParts > 0) {
    const previewButton = makeEl('button', 'btn-ghost', 'اقرأ البارت المجاني');
    previewButton.addEventListener('click', function() {
      openPart(novel.id, 1);
    });
    actions.appendChild(previewButton);
  }
}

function renderPartsList(novel, unlocked, currentPart) {
  const list = document.getElementById('parts-list');
  list.innerHTML = '';
  
  const readParts = getReadParts(novel.id);
  
  for (let part = 1; part <= CONFIG.partsPerNovel; part++) {
    const partLocked = !unlocked && part > CONFIG.freePreviewParts;
    
    let className = 'part-row';
    if (part === currentPart) {
      className += ' current';
    }
    
    const row = makeEl('button', className);
    row.appendChild(makeEl('span', '', 'البارت ' + part));
    
    const state = makeEl('span', 'part-state');
    if (part === currentPart) {
      state.textContent = 'الحالي';
    } else if (partLocked) {
      state.innerHTML = LOCK_ICON;
    } else if (readParts.indexOf(part) !== -1) {
      state.innerHTML = CHECK_ICON;
    }
    row.appendChild(state);
    
    row.addEventListener('click', function() {
      if (partLocked) {
        requestUnlock(novel.id);
      } else {
        openPart(novel.id, part);
      }
    });
    
    list.appendChild(row);
  }
}

function renderDetails() {
  if (!detailsNovel) {
    return;
  }
  
  const unlocked = isNovelUnlocked(detailsNovel);
  const currentPart = getCurrentPart(detailsNovel);
  const percent = Math.round((currentPart / CONFIG.partsPerNovel) * 100);
  
  renderDetailsHeader(detailsNovel);
  document.getElementById('details-fill').style.width = percent + '%';
  renderDetailsActions(detailsNovel, unlocked, currentPart);
  renderPartsList(detailsNovel, unlocked, currentPart);
}

function openDetails(novelId) {
  const novel = findNovel(novelId);
  if (!novel) {
    console.error('رواية مش موجودة: ' + novelId);
    return;
  }
  
  // نفتكر الشاشة اللي جينا منها عشان زر الرجوع
  const activeScreen = document.querySelector('.screen.active');
  if (activeScreen && activeScreen.id !== 'screen-details') {
    detailsBackTo = activeScreen.id;
  }
  
  detailsNovel = novel;
  renderDetails();
  showScreen('screen-details');
  document.querySelector('#screen-details .scroll').scrollTop = 0;
}

function initDetails() {
  document.addEventListener('novel:open', function(event) {
    openDetails(event.detail);
  });
  
  document.getElementById('details-back').addEventListener('click', function() {
    showScreen(detailsBackTo);
  });
  
  // بتتبعت لما رواية تتفتح (جزء 7) أو لما البارت الحالي يتغير (جزء 5ب)
  document.addEventListener('novels:changed', renderDetails);
  document.addEventListener('reading:changed', renderDetails);
}