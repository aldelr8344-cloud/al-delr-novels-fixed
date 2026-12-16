// js/novel-state.js : حالة الروايات (مفتوحة؟ آخر قراءة؟ البارتات المقروءة؟)

function findNovel(id) {
  for (let i = 0; i < NOVELS.length; i++) {
    if (NOVELS[i].id === id) {
      return NOVELS[i];
    }
  }
  return null;
}

function getUnlockedIds() {
  const ids = loadValue('unlocked', []);
  if (!Array.isArray(ids)) {
    return [];
  }
  return ids;
}

function isNovelUnlocked(novel) {
  if (novel.free) {
    return true;
  }
  return getUnlockedIds().indexOf(novel.id) !== -1;
}

// آخر رواية اتقرت: { novelId: 'novel-01', part: 7 } أو null لو لسه ما بدأتش
function getLastRead() {
  const last = loadValue('lastRead', null);
  if (!last || !findNovel(last.novelId)) {
    return null;
  }
  return last;
}

// أرقام البارتات اللي اتقرت في رواية معينة، مثلاً [1, 2, 3]
function getReadParts(novelId) {
  const all = loadValue('readParts', {});
  if (!all || !Array.isArray(all[novelId])) {
    return [];
  }
  return all[novelId];
}