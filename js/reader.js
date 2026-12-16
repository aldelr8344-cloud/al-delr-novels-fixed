// js/reader.js : شاشة القراءة وحفظ التقدم

const READER_SIZES = [16, 18, 20, 22, 24];

let readerNovel = null;
let readerPart = 1;
let readerMarked = false;
let readerReady = false;

// بيحمل ملف نص الرواية وقت ما نحتاجه بس، وبعدين ينادي onDone(true أو false)
function loadNovelText(novelId, onDone) {
  if (NOVEL_TEXT[novelId]) {
    onDone(true);
    return;
  }
  
  const script = document.createElement('script');
  script.src = 'data/novels/' + novelId + '.js';
  script.setAttribute('data-optional', 'true');
  
  script.onload = function() {
    onDone(Boolean(NOVEL_TEXT[novelId]));
  };
  script.onerror = function() {
    onDone(false);
  };
  
  document.head.appendChild(script);
}

function getPartText(novelId, part) {
  const parts = NOVEL_TEXT[novelId];
  if (!parts || typeof parts[part - 1] !== 'string') {
    return null;
  }
  return parts[part - 1];
}

function canReadPart(novel, part) {
  return isNovelUnlocked(novel) || part <= CONFIG.partsPerNovel && part <= CONFIG.freePreviewParts;
}

function showReaderMessage(message) {
  const box = document.getElementById('reader-text');
  box.innerHTML = '';
  box.appendChild(makeEl('p', 'reader-empty', message));
}

function renderReaderHeader() {
  const percent = Math.round((readerPart / CONFIG.partsPerNovel) * 100);
  
  document.getElementById('reader-novel').textContent = readerNovel.title;
  document.getElementById('reader-part').textContent =
    'البارت ' + readerPart + ' من ' + CONFIG.partsPerNovel;
  document.getElementById('reader-fill').style.width = percent + '%';
  
  const previous = document.getElementById('reader-prev');
  const next = document.getElementById('reader-next');
  
  previous.disabled = readerPart <= 1;
  next.textContent = readerPart >= CONFIG.partsPerNovel ? 'إنهاء' : 'التالي';
}

function renderReaderText() {
  const text = getPartText(readerNovel.id, readerPart);
  
  if (text === null) {
    showReaderMessage('النص لسه مش جاهز.');
    return;
  }
  
  const box = document.getElementById('reader-text');
  box.innerHTML = '';
  
  text.split(/\n\s*\n/).forEach(function(paragraph) {
    const trimmed = paragraph.trim();
    if (trimmed !== '') {
      box.appendChild(makeEl('p', '', trimmed));
    }
  });
  
  readerReady = true;
}

function markPartRead() {
  if (!readerNovel || readerMarked) {
    return;
  }
  readerMarked = true;
  
  let all = loadValue('readParts', {});
  if (!all || typeof all !== 'object' || Array.isArray(all)) {
    all = {};
  }
  
  const list = Array.isArray(all[readerNovel.id]) ? all[readerNovel.id] : [];
  const firstTime = list.indexOf(readerPart) === -1;
  
  if (firstTime) {
    list.push(readerPart);
    all[readerNovel.id] = list;
    saveValue('readParts', all);
  }
  
  document.dispatchEvent(
    new CustomEvent('part:completed', {
      detail: { novelId: readerNovel.id, part: readerPart, firstTime: firstTime }
    })
  );
  document.dispatchEvent(new CustomEvent('reading:changed'));
}

// بيعلّم البارت مقروء لما توصل لآخر النص بالتمرير
function checkReaderEnd() {
  if (!readerReady) {
    return;
  }
  
  const scroller = document.getElementById('reader-scroll');
  if (scroller.scrollHeight <= scroller.clientHeight + 80) {
    return;
  }
  
  const reachedEnd = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 40;
  if (reachedEnd) {
    markPartRead();
  }
}

function openReader(novelId, part) {
  const novel = findNovel(novelId);
  if (!novel) {
    console.error('رواية مش موجودة: ' + novelId);
    return;
  }
  
  if (part < 1 || part > CONFIG.partsPerNovel) {
    return;
  }
  
  if (!canReadPart(novel, part)) {
    document.dispatchEvent(new CustomEvent('novel:unlock-request', { detail: novelId }));
    return;
  }
  
  readerNovel = novel;
  readerPart = part;
  readerMarked = false;
  readerReady = false;
  
  saveValue('lastRead', { novelId: novel.id, part: part });
  document.dispatchEvent(new CustomEvent('reading:changed'));
  
  renderReaderHeader();
  showReaderMessage('جاري تحميل النص...');
  showScreen('screen-reader');
  document.getElementById('reader-scroll').scrollTop = 0;
  
  loadNovelText(novel.id, function() {
    // لو المستخدمة انتقلت لبارت تاني أثناء التحميل، نتجاهل النتيجة دي
    if (readerNovel !== novel || readerPart !== part) {
      return;
    }
    renderReaderText();
  });
}

function applyReaderSize() {
  const size = loadValue('readerFontSize', 18);
  document.documentElement.style.setProperty('--reader-size', size + 'px');
}

function cycleReaderSize() {
  const current = loadValue('readerFontSize', 18);
  const index = READER_SIZES.indexOf(current);
  const next = READER_SIZES[(index + 1) % READER_SIZES.length];
  
  saveValue('readerFontSize', next);
  applyReaderSize();
}

// الإعدادات (جزء 9) هتغير الاسم المحفوظ وتنادي الدالة دي
function applyReadingFont() {
  const name = loadValue('readingFont', 'Tajawal');
  document.documentElement.style.setProperty('--font-reading', "'" + name + "', sans-serif");
}

function initReader() {
  applyReaderSize();
  applyReadingFont();
  
  document.addEventListener('part:open', function(event) {
    openReader(event.detail.novelId, event.detail.part);
  });
  
  document.getElementById('reader-back').addEventListener('click', function() {
    showScreen('screen-details');
  });
  
  document.getElementById('reader-size').addEventListener('click', cycleReaderSize);
  
  document.getElementById('reader-prev').addEventListener('click', function() {
    openReader(readerNovel.id, readerPart - 1);
  });
  
  document.getElementById('reader-next').addEventListener('click', function() {
    markPartRead();
    
    if (readerPart >= CONFIG.partsPerNovel) {
      showScreen('screen-details');
      return;
    }
    openReader(readerNovel.id, readerPart + 1);
  });
  
  document.getElementById('reader-scroll').addEventListener('scroll', checkReaderEnd);
}