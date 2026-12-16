// js/economy.js : النجوم (كسب وصرف وفتح الروايات)

const STARS_LOG_LIMIT = 20;

function getStarsLog() {
  const log = loadValue('starsLog', []);
  if (!Array.isArray(log)) {
    return [];
  }
  return log;
}

// بيسجل عملية على النجوم (موجب = كسب، سالب = صرف). بنحتفظ بآخر 20 بس
function logStars(label, amount) {
  const log = getStarsLog();
  log.unshift({ label: label, amount: amount, time: Date.now() });
  saveValue('starsLog', log.slice(0, STARS_LOG_LIMIT));
}

// كسب نجوم: بيضيف ويسجل ويعرض إشعار صغير (الألعاب هتستخدمها في جزء 8)
function earnStars(amount, label) {
  if (amount <= 0) {
    return;
  }
  
  addStars(amount);
  logStars(label, amount);
  showToast('+' + amount + ' نجمة · ' + label);
}

function unlockNovel(novelId) {
  const novel = findNovel(novelId);
  if (!novel || isNovelUnlocked(novel)) {
    return false;
  }
  
  const price = CONFIG.novelPrice;
  const starsBefore = getStars();
  if (starsBefore < price) {
    return false;
  }
  
  setStars(starsBefore - price);
  
  const ids = getUnlockedIds();
  ids.push(novel.id);
  
  // لو الحفظ فشل نرجع النجوم زي ما كانت
  if (!saveValue('unlocked', ids)) {
    setStars(starsBefore);
    return false;
  }
  
  logStars('فتح ' + novel.title, -price);
  document.dispatchEvent(new CustomEvent('novels:changed'));
  showToast('اتفتحت: ' + novel.title);
  return true;
}

function handleUnlockRequest(event) {
  const novel = findNovel(event.detail);
  if (!novel || isNovelUnlocked(novel)) {
    return;
  }
  
  const stars = getStars();
  const price = CONFIG.novelPrice;
  
  if (stars >= price) {
    showPopup({
      icon: 'lock',
      title: 'فتح ' + novel.title + '؟',
      text: 'هتتخصم ' + price + ' نجمة، ويفضل معاك ' + (stars - price),
      buttons: [
        {
          label: 'افتح',
          style: 'main',
          onClick: function() {
            unlockNovel(novel.id);
          }
        },
        { label: 'إلغاء', style: 'ghost' }
      ]
    });
    return;
  }
  
  showPopup({
    icon: 'star',
    title: 'نجومك مش كفاية',
    text: 'محتاج ' + (price - stars) + ' نجمة كمان عشان تفتح ' + novel.title,
    buttons: [
      {
        label: 'العب واكسب',
        style: 'gold',
        onClick: function() {
          showScreen('screen-games');
        }
      },
      { label: 'تمام', style: 'ghost' }
    ]
  });
}

// نجوم قراءة البارت: أول مرة بس
function handlePartCompleted(event) {
  if (event.detail.firstTime) {
    earnStars(CONFIG.partReadBonus, 'قراءة بارت');
  }
}

// تاريخ النهارده بالشكل 2026-12-13 (بتوقيت الجهاز)
function getTodayKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return now.getFullYear() + '-' + month + '-' + day;
}

function checkDailyBonus() {
  const today = getTodayKey();
  if (loadValue('lastDaily', '') === today) {
    return;
  }
  
  saveValue('lastDaily', today);
  earnStars(CONFIG.dailyBonus, 'هدية اليوم');
}

function initEconomy() {
  document.addEventListener('novel:unlock-request', handleUnlockRequest);
  document.addEventListener('part:completed', handlePartCompleted);
  document.addEventListener('app:started', checkDailyBonus);
  
  // زر اختبار مؤقت (هيتشال في جزء 12)
  const testButton = document.getElementById('test-add-stars');
  if (testButton) {
    testButton.addEventListener('click', function() {
      addStars(100);
      showToast('النجوم: ' + getStars());
    });
  }
}