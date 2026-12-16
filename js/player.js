// js/player.js : مشغل الأغاني

const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
const PAUSE_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<rect x="6" y="5" width="4" height="14" rx="1"/>' +
  '<rect x="14" y="5" width="4" height="14" rx="1"/>' +
  '</svg>';

// مشغل الصوت (من غير وسم HTML): بنتحكم فيه كله من الكود
const playerAudio = new Audio();
playerAudio.preload = 'auto';

let playerIndex = 0;
let playerStarted = false;
let playerErrors = 0;

function updatePlayerTitle() {
  const song = SONGS[playerIndex];
  document.getElementById('player-title').textContent = song ? song.title : 'لا توجد أغاني';
}

function setPlayerLoading(isLoading) {
  document.getElementById('player-bar').classList.toggle('loading', isLoading);
  document.getElementById('player-status').textContent = isLoading ? 'قيد التحميل…' : '';
}

function updatePlayButton() {
  document.getElementById('player-play').innerHTML = playerAudio.paused ? PLAY_ICON : PAUSE_ICON;
}

function updatePlayerProgress() {
  const duration = playerAudio.duration;
  if (!duration || !isFinite(duration)) {
    return;
  }
  
  const percent = (playerAudio.currentTime / duration) * 100;
  document.getElementById('player-fill').style.width = percent + '%';
}

// بيجهز الأغنية (من غير ما يشغلها)
function loadSong(index) {
  if (SONGS.length === 0) {
    return;
  }
  
  playerIndex = (index + SONGS.length) % SONGS.length;
  saveValue('songIndex', playerIndex);
  
  updatePlayerTitle();
  setPlayerLoading(true);
  document.getElementById('player-fill').style.width = '0%';
  playerAudio.src = SONGS[playerIndex].file;
}

function playCurrent() {
  const attempt = playerAudio.play();
  
  // play() بترجع وعد (Promise). لو المتصفح رفض التشغيل نسجل الخطأ بدل ما الكود يقف
  if (attempt !== undefined) {
    attempt.catch(function(error) {
      if (error.name !== 'AbortError') {
        console.error('تعذر تشغيل الأغنية: ' + error.message);
      }
    });
  }
}

function playSong(index) {
  loadSong(index);
  playCurrent();
}

function togglePlay() {
  if (SONGS.length === 0) {
    return;
  }
  
  if (playerAudio.paused) {
    if (!playerAudio.src) {
      loadSong(playerIndex);
    }
    playCurrent();
  } else {
    playerAudio.pause();
  }
}

function handlePlayerError() {
  playerErrors++;
  
  // لو كل الأغاني فشلت ورا بعض، نقف ومنفضلش نلف
  if (playerErrors >= SONGS.length) {
    setPlayerLoading(false);
    document.getElementById('player-status').textContent = 'الأغاني مش متاحة';
    return;
  }
  
  playSong(playerIndex + 1);
}

// بتتنادى من الإعدادات (جزء 9) لتشغيل الموسيقى أو إيقافها
function setMusicEnabled(enabled) {
  saveValue('musicOn', enabled);
  
  if (!enabled) {
    playerAudio.pause();
    return;
  }
  
  if (!playerAudio.src) {
    loadSong(playerIndex);
  }
  playCurrent();
}

// بتشتغل مرة واحدة بعد أول لمسة على شاشة البداية
function startMusic() {
  if (playerStarted || SONGS.length === 0) {
    return;
  }
  playerStarted = true;
  
  if (loadValue('musicOn', true) === false) {
    return;
  }
  
  playSong(playerIndex);
}

function initPlayer() {
  const saved = loadValue('songIndex', 0);
  playerIndex = typeof saved === 'number' ? saved : 0;
  
  updatePlayerTitle();
  updatePlayButton();
  
  playerAudio.addEventListener('playing', function() {
    playerErrors = 0;
    setPlayerLoading(false);
    updatePlayButton();
  });
  playerAudio.addEventListener('pause', updatePlayButton);
  playerAudio.addEventListener('waiting', function() {
    setPlayerLoading(true);
  });
  playerAudio.addEventListener('canplay', function() {
    setPlayerLoading(false);
  });
  playerAudio.addEventListener('ended', function() {
    playSong(playerIndex + 1);
  });
  playerAudio.addEventListener('timeupdate', updatePlayerProgress);
  playerAudio.addEventListener('error', handlePlayerError);
  
  document.getElementById('player-play').addEventListener('click', togglePlay);
  document.getElementById('player-next').addEventListener('click', function() {
    playSong(playerIndex + 1);
  });
  document.getElementById('player-prev').addEventListener('click', function() {
    playSong(playerIndex - 1);
  });
  
  document.addEventListener('app:started', startMusic);
}