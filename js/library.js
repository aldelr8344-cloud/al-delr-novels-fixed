// js/library.js : شاشة المكتبة (بحث + فلاتر)

let libraryStatus = 'all';
let libraryGenre = 'all';
let librarySearch = '';

const STATUS_FILTERS = [
  { key: 'all', label: 'الكل' },
  { key: 'open', label: 'مفتوحة' },
  { key: 'locked', label: 'مقفولة' }
];

// بيشيل التشكيل ويوحد شكل الحروف عشان البحث يلاقي "نبض الفجر" حتى لو العنوان مشكّل
function normalizeArabic(text) {
  return text
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .trim();
}

// فلاتر الأنواع بتتاخد من GENRES في data/novels.js
function getGenreFilters() {
  const filters = [];

  for (const key in GENRES) {
    const label = key === 'all' ? 'كل الأنواع' : GENRES[key];
    filters.push({ key: key, label: label });
  }

  return filters;
}

function novelMatches(novel, query) {
  const unlocked = isNovelUnlocked(novel);

  if (libraryStatus === 'open' && !unlocked) {
    return false;
  }
  if (libraryStatus === 'locked' && unlocked) {
    return false;
  }
  if (libraryGenre !== 'all' && novel.genre !== libraryGenre) {
    return false;
  }

  if (query !== '') {
    const text = normalizeArabic(novel.title + ' ' + (novel.tag || '') + ' ' + GENRES[novel.genre]);
    if (text.indexOf(query) === -1) {
      return false;
    }
  }

  return true;
}

function renderChips(containerId, items, currentKey, onSelect) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  items.forEach(function (item) {
    const className = 'chip' + (item.key === currentKey ? ' active' : '');
    const chip = makeEl('button', className, item.label);

    chip.addEventListener('click', function () {
      onSelect(item.key);
    });

    container.appendChild(chip);
  });
}

function renderLibraryChips() {
  renderChips('status-chips', STATUS_FILTERS, libraryStatus, selectStatus);
  renderChips('genre-chips', getGenreFilters(), libraryGenre, selectGenre);
}

function renderLibrary() {
  const grid = document.getElementById('library-grid');
  grid.innerHTML = '';

  const query = normalizeArabic(librarySearch);
  const list = NOVELS.filter(function (novel) {
    return novelMatches(novel, query);
  });

  list.forEach(function (novel) {
    grid.appendChild(createNovelCard(novel, NOVELS.indexOf(novel)));
  });

  document.getElementById('library-empty').hidden = list.length > 0;
}

function selectStatus(key) {
  libraryStatus = key;
  renderLibraryChips();
  renderLibrary();
}

function selectGenre(key) {
  libraryGenre = key;
  renderLibraryChips();
  renderLibrary();
}

function initLibrary() {
  renderLibraryChips();
  renderLibrary();

  document.getElementById('library-search').addEventListener('input', function (event) {
    librarySearch = event.target.value;
    renderLibrary();
  });

  // بتتبعت لما رواية تتفتح (جزء 7) عشان الكروت تتحدث
  document.addEventListener('novels:changed', renderLibrary);
}