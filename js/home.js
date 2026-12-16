// js/home.js : شاشة الرئيسية

function pickNickname() {
  const names = CONFIG.nicknames;
  return names[Math.floor(Math.random() * names.length)];
}

function renderStars() {
  document.getElementById('home-stars').textContent = getStars();
}

function renderContinueCard() {
  const last = getLastRead();
  let novel = null;
  let part = 0;
  
  if (last) {
    novel = findNovel(last.novelId);
    part = last.part;
  } else {
    // لسه ما بدأتش: نعرض أول رواية مفتوحة
    for (let i = 0; i < NOVELS.length; i++) {
      if (NOVELS[i].free) {
        novel = NOVELS[i];
        break;
      }
    }
  }
  
  if (!novel) {
    return;
  }
  
  const percent = Math.round((part / CONFIG.partsPerNovel) * 100);
  const thumb = document.getElementById('continue-thumb');
  thumb.innerHTML = '';
  thumb.appendChild(createCoverImage(novel));
  
  document.getElementById('continue-label').textContent = last ? 'كمّل القراءة' : 'ابدأ القراءة';
  document.getElementById('continue-title').textContent = novel.title;
  document.getElementById('continue-part').textContent =
    'البارت ' + Math.max(part, 1) + ' من ' + CONFIG.partsPerNovel;
  document.getElementById('continue-fill').style.width = percent + '%';
  document.getElementById('continue-card').setAttribute('data-id', novel.id);
}

function renderHomeLibrary() {
  const grid = document.getElementById('home-grid');
  grid.innerHTML = '';
  
  NOVELS.slice(0, 4).forEach(function(novel, index) {
    grid.appendChild(createNovelCard(novel, index));
  });
}

function renderAvatar() {
  const avatar = document.getElementById('home-avatar');
  const image = document.createElement('img');
  image.alt = '';
  image.addEventListener('error', function() {
    image.remove();
  });
  image.src = 'images/her.jpg';
  avatar.appendChild(image);
}

function initHome() {
  document.getElementById('home-greeting').textContent = 'أهلاً يا ' + pickNickname();
  
  renderAvatar();
  renderStars();
  renderContinueCard();
  renderHomeLibrary();
  
  document.addEventListener('stars:changed', renderStars);
  
  // لما رواية تتفتح أو القراءة تتقدم نحدّث الكارت والكروت
  document.addEventListener('novels:changed', function() {
    renderContinueCard();
    renderHomeLibrary();
  });
  document.addEventListener('reading:changed', renderContinueCard);
  
  const continueCard = document.getElementById('continue-card');
  continueCard.addEventListener('click', function() {
    const novelId = continueCard.getAttribute('data-id');
    document.dispatchEvent(new CustomEvent('novel:open', { detail: novelId }));
  });
  
  document.getElementById('home-play').addEventListener('click', function() {
    showScreen('screen-games');
  });
  
  document.getElementById('home-all').addEventListener('click', function() {
    showScreen('screen-library');
  });
} 