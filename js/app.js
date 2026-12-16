 // js/app.js : التنقل بين الشاشات والنافبار وبدء التطبيق

// ترتيب الأيقونات في النافبار (من اليمين لليسار)
const TAB_ORDER = ['home', 'library', 'games', 'stars', 'settings'];

function updateNavbar(tab) {
  const navbar = document.getElementById('navbar');
  const index = TAB_ORDER.indexOf(tab);
  
  if (index === -1) {
    navbar.classList.add('hidden');
    return;
  }
  
  navbar.classList.remove('hidden');
  navbar.style.setProperty('--active-index', index);
  
  document.querySelectorAll('.nav-btn').forEach(function(button) {
    button.classList.toggle('active', button.getAttribute('data-tab') === tab);
  });
}

function showScreen(id) {
  const target = document.getElementById(id);
  if (!target) {
    console.error('الشاشة مش موجودة: ' + id);
    return;
  }
  
  const screens = document.querySelectorAll('.screen');
  screens.forEach(function(screen) {
    screen.classList.remove('active', 'visible');
  });
  
  target.classList.add('active');
  updateNavbar(target.getAttribute('data-tab'));
  
  // رسالة داخلية: أي شاشة تقدر تسمعها وتحدّث نفسها لما تتفتح
  document.dispatchEvent(new CustomEvent('screen:shown', { detail: id }));
  
  // ننتظر لحظة صغيرة عشان الأنيميشن يشتغل بعد ما الشاشة تظهر
  setTimeout(function() {
    target.classList.add('visible');
  }, 50);
}

function startApp() {
  const splash = document.getElementById('screen-splash');
  splash.removeEventListener('click', startApp);
  
  showScreen('screen-home');
  
  // رسالة داخلية: المشغل والنجوم بيسمعوها (لازم تحصل جوه الضغطة نفسها)
  document.dispatchEvent(new CustomEvent('app:started'));
}

function initApp() {
  document.getElementById('splash-name').textContent = CONFIG.appName;
  
  document.querySelectorAll('.nav-btn').forEach(function(button) {
    button.addEventListener('click', function() {
      showScreen('screen-' + button.getAttribute('data-tab'));
    });
  });
  
  initPopups();
  initHome();
  initLibrary();
  initDetails();
  initReader();
  initPlayer();
  initEconomy();
  initStars();
  initBackup();
  initGamesHub();
  initStarCatcher();
  initShip();
  initMemory();
  
  showScreen('screen-splash');
  document.getElementById('screen-splash').addEventListener('click', startApp);
  
  // لو وصلنا هنا يبقى كل حاجة اشتغلت لحد دلوقتي، فنخفي رسالة التحميل
  document.getElementById('boot-msg').style.display = 'none';
  
  startSky();
}

initApp();