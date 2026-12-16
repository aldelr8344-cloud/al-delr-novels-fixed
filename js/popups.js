// js/popups.js : النوافذ الصغيرة والإشعارات السريعة

const POPUP_ICONS = {
  lock:
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',
  star:
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>',
  offline:
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M2 8.8a15 15 0 0120 0M5 12.5a10 10 0 0114 0M9 16a5 5 0 016 0M3 3l18 18"/></svg>',
  refresh:
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/></svg>'
};

let toastTimer = null;

function closePopup() {
  document.getElementById('popup-overlay').classList.remove('show');
}

// options: { icon, title, text, textarea (اختياري), buttons }
// textarea: { value, placeholder, readonly }
// كل زر: { label, style: 'main' أو 'gold' أو 'ghost', onClick, keepOpen }
// الدالة onClick بتاخد نص الخانة وعنصر الخانة (لو فيه خانة)
function showPopup(options) {
  const popup = document.getElementById('popup');
  popup.innerHTML = '';

  const icon = makeEl('div', 'popup-icon');
  icon.innerHTML = POPUP_ICONS[options.icon] || '';
  popup.appendChild(icon);

  popup.appendChild(makeEl('div', 'popup-title', options.title));
  popup.appendChild(makeEl('div', 'popup-text', options.text));

  let field = null;
  if (options.textarea) {
    field = makeEl('textarea', 'popup-textarea');
    field.value = options.textarea.value || '';
    field.placeholder = options.textarea.placeholder || '';
    field.readOnly = Boolean(options.textarea.readonly);
    popup.appendChild(field);
  }

  const row = makeEl('div', 'popup-buttons');

  options.buttons.forEach(function (config) {
    const button = makeEl('button', 'popup-btn ' + config.style, config.label);

    button.addEventListener('click', function () {
      if (!config.keepOpen) {
        closePopup();
      }
      if (config.onClick) {
        config.onClick(field ? field.value : '', field);
      }
    });

    row.appendChild(button);
  });

  popup.appendChild(row);
  document.getElementById('popup-overlay').classList.add('show');
}

// إشعار صغير فوق بيختفي بعد ثانيتين
function showToast(text) {
  const toast = document.getElementById('toast');
  toast.textContent = text;
  toast.classList.add('show');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.classList.remove('show');
  }, 2200);
}

function initPopups() {
  const overlay = document.getElementById('popup-overlay');

  // الضغط على الخلفية الداكنة (برا النافذة) يقفلها
  overlay.addEventListener('click', function (event) {
    if (event.target === overlay) {
      closePopup();
    }
  });
}