// js/storage.js : الحفظ على الجهاز بأمان

const STORAGE_PREFIX = 'aldelr_';

function loadValue(key, fallback) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (raw === null) {
      return fallback;
    }
    return JSON.parse(raw);
  } catch (error) {
    console.error('فشل قراءة ' + key + ': ' + error.message);
    return fallback;
  }
}

function saveValue(key, value) {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('فشل حفظ ' + key + ': ' + error.message);
    return false;
  }
}

function getStars() {
  const value = loadValue('stars', CONFIG.startingStars);
  if (typeof value !== 'number') {
    return CONFIG.startingStars;
  }
  return value;
}

function setStars(amount) {
  const safeAmount = Math.max(0, Math.floor(amount));
  saveValue('stars', safeAmount);
  document.dispatchEvent(new CustomEvent('stars:changed', { detail: safeAmount }));
}

function addStars(amount) {
  setStars(getStars() + amount);
}