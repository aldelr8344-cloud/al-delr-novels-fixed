 // js/sky.js : خلفية النجوم اللي بتلمع وبتنزل ببطء (canvas)

let skyCanvas = null;
let skyCtx = null;
let skyWidth = 0;
let skyHeight = 0;
let skyStars = [];
let skyMeteors = [];
let skyMode = 'full';
let skyTime = 0;
let skyLastTime = 0;
let skyNextMeteor = 3;
let skyRunning = false;

// ألوان النجوم (أحمر,أخضر,أزرق): أبيض ووردي فاتح ووردي وذهبي
const SKY_COLORS = ['255,255,255', '255,214,234', '255,156,203', '242,210,122'];

function createSkyStars() {
  const area = skyWidth * skyHeight;
  let count = Math.round(area / 4500);
  count = Math.max(60, Math.min(160, count));
  
  if (skyMode === 'light') {
    count = Math.round(count / 2);
  }
  
  skyStars = [];
  for (let i = 0; i < count; i++) {
    skyStars.push({
      x: Math.random() * skyWidth,
      y: Math.random() * skyHeight,
      size: 0.6 + Math.random() * 1.6,
      color: SKY_COLORS[Math.floor(Math.random() * SKY_COLORS.length)],
      speed: 2 + Math.random() * 6,
      twinkleRate: 0.6 + Math.random() * 1.8,
      twinklePhase: Math.random() * Math.PI * 2
    });
  }
}

function createSkyMeteor() {
  skyMeteors.push({
    x: skyWidth * (0.4 + Math.random() * 0.6),
    y: Math.random() * skyHeight * 0.4,
    vx: -(320 + Math.random() * 200),
    vy: 180 + Math.random() * 120,
    life: 0.9,
    maxLife: 0.9
  });
}

function resizeSky() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  skyWidth = window.innerWidth;
  skyHeight = window.innerHeight;
  skyCanvas.width = skyWidth * ratio;
  skyCanvas.height = skyHeight * ratio;
  skyCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
  createSkyStars();
}

function updateSky(dt) {
  skyTime += dt;
  
  for (let i = 0; i < skyStars.length; i++) {
    const star = skyStars[i];
    star.y += star.speed * dt;
    if (star.y > skyHeight + 3) {
      star.y = -3;
      star.x = Math.random() * skyWidth;
    }
  }
  
  if (skyMode === 'full') {
    skyNextMeteor -= dt;
    if (skyNextMeteor <= 0) {
      createSkyMeteor();
      skyNextMeteor = 4 + Math.random() * 4.5;
    }
  }
  
  for (let i = skyMeteors.length - 1; i >= 0; i--) {
    const meteor = skyMeteors[i];
    meteor.x += meteor.vx * dt;
    meteor.y += meteor.vy * dt;
    meteor.life -= dt;
    if (meteor.life <= 0) {
      skyMeteors.splice(i, 1);
    }
  }
}

function drawSky() {
  skyCtx.clearRect(0, 0, skyWidth, skyHeight);
  
  for (let i = 0; i < skyStars.length; i++) {
    const star = skyStars[i];
    const wave = 0.5 + 0.5 * Math.sin(skyTime * star.twinkleRate + star.twinklePhase);
    const alpha = 0.08 + 0.92 * wave * wave;
    
    skyCtx.fillStyle = 'rgba(' + star.color + ',' + alpha.toFixed(3) + ')';
    skyCtx.beginPath();
    skyCtx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    skyCtx.fill();
    
    if (star.size > 1.5 && skyMode === 'full') {
      skyCtx.fillStyle = 'rgba(' + star.color + ',' + (alpha * 0.18).toFixed(3) + ')';
      skyCtx.beginPath();
      skyCtx.arc(star.x, star.y, star.size * 3, 0, Math.PI * 2);
      skyCtx.fill();
    }
  }
  
  for (let i = 0; i < skyMeteors.length; i++) {
    const meteor = skyMeteors[i];
    const alpha = meteor.life / meteor.maxLife;
    const tailX = meteor.x - meteor.vx * 0.12;
    const tailY = meteor.y - meteor.vy * 0.12;
    
    skyCtx.strokeStyle = 'rgba(255,214,234,' + (alpha * 0.8).toFixed(3) + ')';
    skyCtx.lineWidth = 1.5;
    skyCtx.beginPath();
    skyCtx.moveTo(meteor.x, meteor.y);
    skyCtx.lineTo(tailX, tailY);
    skyCtx.stroke();
  }
}

function skyFrame(now) {
  if (!skyRunning) {
    return;
  }
  
  let dt = (now - skyLastTime) / 1000;
  skyLastTime = now;
  if (dt > 0.05) {
    dt = 0.05;
  }
  
  updateSky(dt);
  drawSky();
  requestAnimationFrame(skyFrame);
}

function startSky() {
  skyCanvas = document.getElementById('sky');
  if (!skyCanvas) {
    console.error('عنصر الخلفية (sky) مش موجود في index.html');
    return;
  }
  
  skyCtx = skyCanvas.getContext('2d');
  if (!skyCtx) {
    console.error('المتصفح مش بيدعم canvas');
    return;
  }
  
  resizeSky();
  window.addEventListener('resize', resizeSky);
  
  skyRunning = true;
  skyLastTime = performance.now();
  requestAnimationFrame(skyFrame);
}

function stopSky() {
  skyRunning = false;
}

// بتتنادى من الإعدادات (جزء 9): 'full' كامل، أو 'light' خفيف
function setSkyMode(mode) {
  skyMode = mode;
  skyMeteors = [];
  createSkyStars();
}