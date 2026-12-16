// js/backup.js : النسخة الاحتياطية (نسخ كود البيانات واسترجاعه)

const BACKUP_MARKER = 'ALDELR1:';

// بيحول كل بيانات التطبيق المحفوظة لكود نصي. بيرجع null لو حصل خطأ
function createBackupCode() {
  try {
    const data = {};
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.indexOf(STORAGE_PREFIX) === 0) {
        data[key] = localStorage.getItem(key);
      }
    }
    
    return BACKUP_MARKER + btoa(encodeURIComponent(JSON.stringify(data)));
  } catch (error) {
    console.error('فشل عمل النسخة الاحتياطية: ' + error.message);
    return null;
  }
}

// بيرجع { ok: true } لو نجح، أو { ok: false, message: '...' } لو فشل
function restoreFromCode(code) {
  const text = code.trim();
  
  if (text.indexOf(BACKUP_MARKER) !== 0) {
    return { ok: false, message: 'الكود مش صحيح' };
  }
  
  let data = null;
  try {
    data = JSON.parse(decodeURIComponent(atob(text.slice(BACKUP_MARKER.length))));
  } catch (error) {
    return { ok: false, message: 'الكود تالف أو ناقص' };
  }
  
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, message: 'الكود تالف أو ناقص' };
  }
  
  // نتأكد إن كل مفتاح تابع للتطبيق وكل قيمة نص، قبل ما نمسح أي حاجة
  const keys = Object.keys(data);
  for (let i = 0; i < keys.length; i++) {
    if (keys[i].indexOf(STORAGE_PREFIX) !== 0 || typeof data[keys[i]] !== 'string') {
      return { ok: false, message: 'الكود مش صحيح' };
    }
  }
  
  try {
    const oldKeys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.indexOf(STORAGE_PREFIX) === 0) {
        oldKeys.push(key);
      }
    }
    
    oldKeys.forEach(function(key) {
      localStorage.removeItem(key);
    });
    keys.forEach(function(key) {
      localStorage.setItem(key, data[key]);
    });
  } catch (error) {
    console.error('فشل الاسترجاع: ' + error.message);
    return { ok: false, message: 'فشل الحفظ على الجهاز' };
  }
  
  return { ok: true };
}

// بيحاول ينسخ النص بالطريقة القديمة (لو المتصفح ما يدعمش الجديدة)
function fallbackCopy(field) {
  field.focus();
  field.select();
  
  const copied = document.execCommand('copy');
  showToast(copied ? 'تم النسخ' : 'انسخ الكود يدوي: اضغط مطولاً عليه');
}

function copyText(text, field) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(function() {
        showToast('تم النسخ');
      })
      .catch(function() {
        fallbackCopy(field);
      });
    return;
  }
  
  fallbackCopy(field);
}

function showBackupCode() {
  const code = createBackupCode();
  if (code === null) {
    showToast('تعذر عمل نسخة احتياطية');
    return;
  }
  
  showPopup({
    icon: 'lock',
    title: 'كود النسخة الاحتياطية',
    text: 'انسخ الكود واحفظه في مكان آمن، مثلاً في رسائلك.',
    textarea: { value: code, readonly: true },
    buttons: [
      {
        label: 'نسخ',
        style: 'main',
        keepOpen: true,
        onClick: function(value, field) {
          copyText(value, field);
        }
      },
      { label: 'تمام', style: 'ghost' }
    ]
  });
}

function applyRestore(code) {
  const result = restoreFromCode(code);
  
  if (!result.ok) {
    showToast(result.message);
    return;
  }
  
  closePopup();
  showToast('تم الاسترجاع، جاري إعادة التشغيل...');
  setTimeout(function() {
    location.reload();
  }, 900);
}

function showRestoreInput() {
  showPopup({
    icon: 'refresh',
    title: 'استرجاع نسخة',
    text: 'الصق الكود هنا. هيتم استبدال بيانات التطبيق الحالية بيه.',
    textarea: { value: '', placeholder: 'الصق الكود هنا' },
    buttons: [
      {
        label: 'استرجاع',
        style: 'main',
        keepOpen: true,
        onClick: function(value) {
          applyRestore(value);
        }
      },
      { label: 'إلغاء', style: 'ghost' }
    ]
  });
}

function openBackupMenu() {
  showPopup({
    icon: 'star',
    title: 'النسخة الاحتياطية',
    text: 'احفظ كود نجومك وتقدمك، أو استرجعهم لو غيرت الموبايل.',
    buttons: [
      { label: 'نسخ كود', style: 'main', onClick: showBackupCode },
      { label: 'استرجاع', style: 'gold', onClick: showRestoreInput },
      { label: 'إغلاق', style: 'ghost' }
    ]
  });
}

function initBackup() {
  document.getElementById('stars-backup').addEventListener('click', openBackupMenu);
}