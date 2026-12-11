const $ = id => document.getElementById(id), c = $('wheel'), x = c.getContext('2d'), tau = Math.PI * 2;
const bgm = $('bgm');
bgm.volume = .8;
function updateMusicButton() {
  const muted = bgm.muted;
  const button = $('musicToggle');
  button.classList.toggle('is-muted', muted);
  button.setAttribute('aria-pressed', String(muted));
  const label = muted ? '배경음악 소리 켜기' : '배경음악 음소거';
  button.setAttribute('aria-label', label);
  button.title = label;
}
function startMusic() {
  if (!bgm.paused) return;
  bgm.play().then(() => {
    document.removeEventListener('pointerdown', startMusic);
    document.removeEventListener('keydown', startMusic);
  }).catch(() => { });
}
$('musicToggle').onclick = () => {
  bgm.muted = !bgm.muted;
  updateMusicButton();
  startMusic();
};
bgm.addEventListener('volumechange', updateMusicButton);
document.addEventListener('pointerdown', startMusic, { passive: true });
document.addEventListener('keydown', startMusic);
startMusic();
let angle = 0, history = [], busy = false, lastBoundary = null, audioContext = null;
const count = () => Math.max(2, Math.min(200, parseInt($('count').value, 10) || 2));
function draw() {
  const total = count(), step = tau / total;
  x.clearRect(0, 0, 1000, 1000);
  // Front-facing gold rim, lit from above without perspective or extruded depth.
  const rim = x.createLinearGradient(0, 7, 0, 993);
  rim.addColorStop(0, '#FFF0BF'); rim.addColorStop(.4, '#E8C77A'); rim.addColorStop(1, '#A7833E');
  x.beginPath(); x.arc(500, 500, 493, 0, tau); x.fillStyle = rim; x.fill();
  x.save(); x.translate(500, 500); x.rotate(angle);
  for (let i = 0; i < total; i++) {
    let a = i * step - Math.PI / 2;
    x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 465, a - step / 2, a + step / 2); x.closePath();
    x.fillStyle = history.includes(i + 1) ? '#727A78' : (i % 2 ? '#D94A56' : '#24705A'); x.fill();
    x.strokeStyle = '#ffffff99'; x.lineWidth = 2; x.stroke();
    x.save(); x.rotate(i * step); x.fillStyle = '#FFF5E8';
    x.shadowBlur = 0; x.shadowOffsetY = 0;
    x.font = `900 ${Math.max(13, Math.min(31, Math.floor(1450 / total)))}px system-ui`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, 0, -414); x.restore();
  }
  x.restore();
  // Apply light in fixed canvas coordinates after restoring the wheel's rotation.
  x.save();
  x.beginPath(); x.arc(500, 500, 465, 0, tau); x.clip();
  const light = x.createRadialGradient(470, 90, 0, 470, 90, 720);
  light.addColorStop(0, '#FFF5E84D');
  light.addColorStop(.5, '#FFF5E81A');
  light.addColorStop(1, '#FFF5E800');
  x.fillStyle = light; x.fillRect(35, 35, 930, 930);
  const shade = x.createLinearGradient(0, 35, 0, 965);
  shade.addColorStop(0, '#00000000');
  shade.addColorStop(.45, '#00000000');
  shade.addColorStop(1, '#00000038');
  x.fillStyle = shade; x.fillRect(35, 35, 930, 930);
  x.restore();
  // Keep the smaller center circle and give it a restrained highlight and contact shadow.
  x.save();
  x.shadowColor = '#00000055'; x.shadowBlur = 12; x.shadowOffsetY = 5;
  const hub = x.createLinearGradient(0, 458.5, 0, 541.5);
  hub.addColorStop(0, '#FFF0BF'); hub.addColorStop(.5, '#E8C77A'); hub.addColorStop(1, '#BC964D');
  x.beginPath(); x.arc(500, 500, 41.5, 0, tau); x.fillStyle = hub; x.fill();
  x.restore();
  x.strokeStyle = '#FFF5E8'; x.lineWidth = 2.5; x.stroke();
}
function renderExcluded() {
  const el = $('excluded'); el.innerHTML = '';
  if (!history.length) return;
  history.slice().sort((a, b) => a - b).forEach(n => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'capsule'; b.textContent = n + '번'; b.title = n + '번을 다시 추첨에 포함';
    b.onclick = () => { if (busy) return; history = history.filter(v => v !== n); update(); refreshRound() }; el.appendChild(b);
  });
}
function update() { renderExcluded(); draw() }
draw();
function tickPointer(direction) {
  const pointer = $('pointer');
  pointer.style.setProperty('--tick-angle', `${-15 * direction}deg`);
  pointer.classList.remove('tick'); void pointer.offsetWidth; pointer.classList.add('tick');
  if (!audioContext) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioContext = new AC() }
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    const osc = audioContext.createOscillator(), gain = audioContext.createGain(), now = audioContext.currentTime;
    osc.type = 'triangle'; osc.frequency.setValueAtTime(1450, now); osc.frequency.exponentialRampToValueAtTime(720, now + .028);
    gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.5, now + .004); gain.gain.exponentialRampToValueAtTime(.0001, now + .045);
    osc.connect(gain); gain.connect(audioContext.destination); osc.start(now); osc.stop(now + .05);
  }
}
function checkBoundary() {
  const step = tau / count(), boundary = Math.floor((angle + step / 2) / step);
  if (lastBoundary === null) { lastBoundary = boundary; return }
  const crossed = boundary - lastBoundary;
  if (crossed !== 0) {
    const direction = Math.sign(crossed);
    // One visual deflection per frame; the sign follows the wheel's current direction.
    tickPointer(direction);
    lastBoundary = boundary;
  }
}
const fx = $('fx'), f = fx.getContext('2d'); let particles = [];
function resize() {
  const dpr = window.devicePixelRatio || 1;
  fx.width = Math.round(innerWidth * dpr); fx.height = Math.round(innerHeight * dpr);
  f.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize(); addEventListener('resize', resize);
function burst(n = 100) {
  const originX = innerWidth * .5, originY = innerHeight * .3;
  for (let i = 0; i < n; i++) {
    const direction = Math.random() * tau, speed = 3 + Math.random() * 17;
    particles.push({
      x: originX, y: originY,
      vx: Math.cos(direction) * speed, vy: Math.sin(direction) * speed - 5,
      gravity: .08 + Math.random() * .19, drag: .985 + Math.random() * .013,
      wind: (Math.random() - .5) * .035,
      rotation: Math.random() * tau, spin: (Math.random() - .5) * .3,
      flutter: Math.random() * tau, flutterSpeed: .06 + Math.random() * .12,
      width: 4 + Math.random() * 5, height: 7 + Math.random() * 7,
      life: 260 + Math.random() * 160, h: Math.random() * 360
    });
  }
}
let lastFxTime = null;
function animateFx(now) {
  const dt = lastFxTime === null || now === undefined ? 1 : Math.min(3, (now - lastFxTime) / (1000 / 60));
  if (now !== undefined) lastFxTime = now;
  f.clearRect(0, 0, innerWidth, innerHeight);
  particles = particles.filter(p => p.life > 0 && p.y < innerHeight + 40);
  for (const p of particles) {
    p.vx = p.vx * Math.pow(p.drag, dt) + p.wind * dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    p.rotation += p.spin * dt; p.flutter += p.flutterSpeed * dt;
    f.save(); f.translate(p.x, p.y); f.rotate(p.rotation);
    f.fillStyle = `hsl(${p.h} 95% 65%)`;
    const width = p.width * (.25 + .75 * Math.abs(Math.cos(p.flutter)));
    f.fillRect(-width / 2, -p.height / 2, width, p.height); f.restore();
  }
  requestAnimationFrame(animateFx);
}
animateFx();
function animal(delayWindow = 1250) {
  const state = activeDraw;
  if (!state || state.done) return;
  slowTurtle(state);
  const layer = $('animal'), animations = new Set(), completions = [];
  const passageWidth = layer.getBoundingClientRect().width;
  const emojis = [
    '🐈', '🐕', '🦆', '🐇', '🦊', '🐺', '🦝', '🐻', '🐼',
    '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🦍', '🐒', '🐴',
    '🦄', '🦓', '🦌', '🦒', '🐘', '🦏', '🦛', '🐪', '🦙', '🐑',
    '🐐', '🦘', '🦥', '🦦', '🦔', '🐿️', '🐭', '🐹', '🐧', '🐥',
    '🐓', '🦉', '🦜', '🦚', '🦩', '🦢', '🦇', '🐊', '🦎', '🐍',
    '🐬', '🐳', '🦈', '🐙', '🦀', '🐠', '🐡', '🦋', '🐝', '🐞'
  ];
  const sounds = ['멈멈', '야옹', '짹짹', '꽥꽥', '삐약삐약', '음메', '꿀꿀'];
  const cancel = () => {
    for (const animation of animations) animation.cancel();
    animations.clear(); layer.replaceChildren();
  };
  state.effects.add(cancel);
  for (let i = 0; i < 250; i++) {
    const emoji = document.createElement('span');
    const isSound = i >= 200;
    const size = isSound ? 24 + Math.random() * 32 : 22 + Math.random() * 108;
    emoji.textContent = isSound ? sounds[(i - 200) % sounds.length] : emojis[Math.floor(Math.random() * emojis.length)];
    if (isSound) emoji.className = 'animal-sound';
    emoji.style.fontSize = size + 'px';
    emoji.style.left = '0';
    // Distribute across the full height while keeping large emojis inside the viewport.
    const position = isSound ? Math.random() : (i + Math.random()) / 200;
    emoji.style.top = `calc((100% - ${size}px) * ${position})`;
    layer.appendChild(emoji);
    const tilt = Math.random() * 40 - 20;
    const animation = emoji.animate([
      { transform: `translateX(calc(-100% - 40px)) rotate(${-tilt}deg)` },
      { transform: `translateX(${passageWidth + 80}px) rotate(${tilt}deg)` }
    ], { duration: 600 + Math.random() * 1200, delay: Math.random() * delayWindow, easing: 'linear', fill: 'both' });
    animations.add(animation);
    const remove = () => {
      animations.delete(animation); emoji.remove();
      if (!animations.size) state.effects.delete(cancel);
    };
    completions.push(animation.finished.then(remove, remove));
  }
  return Promise.all(completions);
}
function slowTurtle(state) {
  if (state.done) return;
  const turtle = document.createElement('span');
  turtle.className = 'slow-turtle';
  turtle.setAttribute('aria-hidden', 'true');
  const character = document.createElement('span');
  character.textContent = '🐢';
  const caption = document.createElement('span');
  caption.className = 'slow-turtle-caption';
  caption.textContent = '엉금엉금';
  turtle.append(character, caption);
  turtle.style.left = '0';
  turtle.style.top = '72%';
  $('animal').appendChild(turtle);
  const passageWidth = $('animal').getBoundingClientRect().width;
  const animation = turtle.animate([
    { transform: 'translateX(calc(-100% - 40px))' },
    { transform: `translateX(${passageWidth + 80}px)` }
  ], { duration: 16000, easing: 'linear', fill: 'both' });
  const turtleSpeed = (passageWidth + 192) / 16;
  // Counteract the turtle's movement while the text waits, then rush back behind it.
  const following = caption.animate([
    { offset: 0, transform: 'translateX(0)' },
    { offset: .8, transform: `translateX(${-turtleSpeed * .8}px)` },
    { offset: 1, transform: 'translateX(0)' }
  ], { duration: 1000, iterations: Infinity, easing: 'linear' });
  following.startTime = animation.startTime = document.timeline.currentTime;
  const cancel = () => { following.cancel(); animation.cancel(); turtle.remove() };
  state.effects.add(cancel);
  const finish = () => { state.effects.delete(cancel); cancel() };
  // Deliberately excluded from animal()'s completion promise so later stages keep running.
  animation.finished.then(finish, finish);
}
function pick(arr) { let a = new Uint32Array(1), limit = Math.floor(4294967296 / arr.length) * arr.length; do { crypto.getRandomValues(a) } while (a[0] >= limit); return arr[a[0] % arr.length] }
let round = 0, activeDraw = null, eventMessages = false;
function setMessage(message) {
  $('msg').hidden = false;
  $('msg').textContent = round >= 4 ? '끝!' : (message === '준비!' ? message : (eventMessages ? message : '출발!'));
}
function refreshRound() {
  $('go').textContent = '돌리기';
  $('go').disabled = busy || round >= 4 || history.length >= count();
  $('skip').disabled = !busy;
  $('close').textContent = round >= 4 ? '확인' : '확인';
}
function finishDraw(state, skipped = false) {
  if (state !== activeDraw || state.done) return;
  state.done = true;
  for (const cancel of state.effects) cancel();
  state.effects.clear();
  $('animal').classList.remove('run');
  $('pointer').classList.remove('tick');
  particles = [];
  if (skipped) clearDart();
  angle = state.end;
  history.push(state.winner); round++; update();
  setMessage(`${state.winner}번 당첨!`);
  $('number').textContent = state.winner + '번';
  $('result').style.display = 'grid'; burst(520);
  busy = false;
  $('reset').disabled = $('count').disabled = false;
  refreshRound();
}
$('skip').onclick = () => { if (busy && activeDraw) finishDraw(activeDraw, true) };
function spinTo(target, seconds, message, easing = u => 1 - Math.pow(1 - u, 4), onStop = null) {
  const state = activeDraw;
  if (state.done) return Promise.resolve();
  setMessage(message);
  const start = angle, begin = performance.now();
  return new Promise(resolve => {
    function frame(now) {
      if (state.done) { resolve(); return }
      const u = Math.min(1, (now - begin) / (seconds * 1000));
      angle = start + (target - start) * easing(u);
      draw(); checkBoundary();
      if (u < 1) requestAnimationFrame(frame);
      else { if (onStop) onStop(); resolve() }
    }
    requestAnimationFrame(frame);
  });
}
function naturalSpinEasing(u) {
  const acceleration = .2;
  if (u <= acceleration) {
    const t = u / acceleration;
    return 2 * acceleration * (t * t * t - .5 * t * t * t * t);
  }
  const t = (u - acceleration) / (1 - acceleration);
  return acceleration + (1 - acceleration) * (t + Math.sin(Math.PI * t) / Math.PI);
}
function waitForEvent(state, milliseconds) {
  if (state.done) return Promise.resolve();
  return new Promise(resolve => {
    const finish = () => {
      clearTimeout(timer);
      state.effects.delete(finish);
      resolve();
    };
    const timer = setTimeout(finish, milliseconds);
    state.effects.add(finish);
  });
}
async function spinWithAnimals(state) {
  const start = angle, begin = performance.now();
  const speed = tau / 1.1;
  let animalsFinished = false;
  setMessage('잠시 지나갈게요~');
  const passage = (async () => {
    if (!state.done) {
      await animal();
    }
    animalsFinished = true;
  })();
  const rotation = new Promise(resolve => {
    function frame(now) {
      if (state.done) { resolve(); return }
      const elapsed = (now - begin) / 1000;
      // Keep the restarted rotation continuous throughout the entire animal passage.
      const travel = elapsed;
      angle = start + speed * travel;
      draw(); checkBoundary();
      if (animalsFinished) resolve();
      else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  await Promise.all([rotation, passage]);
  if (state.done) return;
  // Match the running speed, then brake smoothly over two seconds after every animal exits.
  await spinTo(angle + speed, 2, '잠시 지나갈게요~', u => 2 * u - u * u);
}
function puffImpactDust(state, centerX, centerY) {
  if (state.done) return;
  const cloud = document.createElement('div');
  cloud.className = 'impact-dust';
  cloud.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cloud);
  const animations = [];
  const cancel = () => { for (const animation of animations) animation.cancel(); cloud.remove() };
  state.effects.add(cancel);
  for (let i = 0; i < 90; i++) {
    const puff = document.createElement('span');
    const size = 28 + Math.random() * 65;
    Object.assign(puff.style, {
      left: `${centerX + (Math.random() - .5) * Math.min(innerWidth * .65, 520)}px`,
      top: `${centerY + (Math.random() - .5) * Math.min(innerHeight * .2, 160)}px`,
      width: `${size}px`, height: `${size * .7}px`
    });
    cloud.appendChild(puff);
    const driftX = (i % 2 ? 1 : -1) * (70 + Math.random() * Math.min(innerWidth * .3, 280));
    const driftY = -15 - Math.random() * 130;
    animations.push(puff.animate([
      { transform: 'translate(-50%, -50%) scale(.25)', opacity: 0 },
      { offset: .08, opacity: .8 },
      { transform: `translate(calc(-50% + ${driftX}px), calc(-50% + ${driftY}px)) scale(2.2)`, opacity: 0 }
    ], { duration: 1300 + Math.random() * 900, easing: 'cubic-bezier(.15,.65,.3,1)', fill: 'forwards' }));
  }
  const finish = () => { state.effects.delete(cancel); cancel() };
  Promise.all(animations.map(animation => animation.finished)).then(finish, finish);
}
async function catPawFinale(state) {
  if (state.done) return;
  const overlay = document.createElement('div');
  overlay.className = 'cat-paw-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  const image = document.createElement('img');
  image.src = './assets/images/cat-paw-only.png';
  image.alt = '';
  image.draggable = false;
  const board = $('stage').getBoundingClientRect();
  const imageWidth = Math.max(280, board.width * 1.25);
  const aspect = image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 2 / 3;
  const imageHeight = imageWidth / aspect;
  const imageTop = board.top + board.height * .65 - imageHeight * .95;
  const hiddenY = -Math.ceil(Math.max(innerHeight + imageHeight, imageTop + imageHeight + 40));
  image.style.width = `${imageWidth}px`;
  image.style.height = `${imageHeight}px`;
  image.style.left = `${board.left + board.width / 2}px`;
  image.style.top = `${imageTop}px`;
  image.style.transform = `translateX(-50%) translateY(${-innerHeight - imageHeight}px)`;
  overlay.appendChild(image);
  document.body.appendChild(overlay);
  let entry, exit, impacted = false;
  const cancel = () => { if (entry) entry.cancel(); if (exit) exit.cancel(); overlay.remove() };
  state.effects.add(cancel);
  try {
    await Promise.all([
      spinTo(state.end, 2, '뻥이야~', u => u, () => {
        impacted = true;
        if (entry) entry.finish();
        image.style.transform = 'translateX(-50%)';
        playHeavyImpact(state);
        const contact = $('stage').getBoundingClientRect();
        puffImpactDust(state, contact.left + contact.width / 2, contact.top + contact.height * .6);
      }),
      (async () => {
        await waitForEvent(state, 1750);
        if (state.done || impacted) return;
        entry = image.animate([
          { transform: `translateX(-50%) translateY(${-innerHeight - imageHeight}px)` },
          { transform: 'translateX(-50%)' }
        ], { duration: 250, easing: 'cubic-bezier(.6,0,1,1)', fill: 'forwards' });
        await entry.finished;
      })()
    ]);
    if (state.done) return;
    await waitForEvent(state, 2000);
    if (state.done) return;
    exit = image.animate([
      { offset: 0, transform: 'translateX(-50%)' },
      { offset: 1000 / 1200, transform: 'translateX(-50%) translateY(-18vh)' },
      { offset: 1, transform: `translateX(-50%) translateY(${hiddenY}px)` }
    ], { duration: 1200, easing: 'linear', fill: 'forwards' });
    await exit.finished;
  }
  finally { state.effects.delete(cancel); cancel() }
}
async function runSecondRound(state, start, initialEnd) {
  const halfOldPeak = (initialEnd - start) / 3 * .7;
  const maxDistance = halfOldPeak * 10 / 2;
  const firstStop = initialEnd + tau * Math.floor((start + maxDistance - initialEnd) / tau);
  // Reserve a valid result angle for skipping before the animal passage ends.
  state.end = firstStop + 7 * tau;
  await spinTo(firstStop, 10, '출발!', naturalSpinEasing);
  if (state.done) return;
  await spinWithAnimals(state);
  if (state.done) return;
  const reverseEnd = angle - 4 * tau;
  state.end = initialEnd + tau * Math.ceil((reverseEnd + 10 * tau - initialEnd) / tau);
  const reverseDuration = 8 * .8;
  const reverseSpeed = 4 * tau / reverseDuration;
  // Keep three 0.3-second stalls; shorten reverse motion to 80% of its previous duration.
  for (let attempt = 0; attempt < 3; attempt++) {
    if (state.done) return;
    const message = Array(attempt + 1).fill('잠깐').join(', ');
    await spinTo(angle - reverseSpeed * .12, .12, message, u => u);
    if (state.done) return;
    await waitForEvent(state, 300);
  }
  if (state.done) return;
  await spinTo(reverseEnd, reverseDuration - 3 * .12, '반대로 갑니다~', u => Math.sin(u * Math.PI / 2));
  if (state.done) return;
  setMessage('축하합니..');
  burst(60);
  await waitForEvent(state, 1000);
  if (state.done) return;
  await catPawFinale(state);
}
const dartCanvas = $('dartCanvas'), dartContext = dartCanvas.getContext('2d');
let dartHit = null;
const dartFaces = [];
// A small actual 3D mesh: pointed steel tip, faceted brass barrel, shaft and four flights.
function dartTube(z1, z2, r1, r2, colors) {
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12, b = (i + 1) * tau / 12;
    dartFaces.push({
      color: colors[i % colors.length], vertices: [
        [Math.cos(a) * r1, Math.sin(a) * r1, z1], [Math.cos(b) * r1, Math.sin(b) * r1, z1],
        [Math.cos(b) * r2, Math.sin(b) * r2, z2], [Math.cos(a) * r2, Math.sin(a) * r2, z2]
      ]
    });
  }
}
dartTube(0, -38, 0, 3, ['#fff5e8', '#8e9ba5', '#dce5e9', '#52636d']);
dartTube(-38, -102, 7, 7, ['#e8c77a', '#9d7734', '#fff0b8', '#bd9850']);
for (let z = -44; z > -100; z -= 7) dartTube(z, z - 2, 7.8, 7.8, ['#705323', '#b59148']);
dartTube(-102, -190, 2.8, 2.8, ['#fff5e8', '#80949b', '#c4d1d2']);
for (let i = 0; i < 4; i++) {
  const a = i * Math.PI / 2 + Math.PI / 4;
  dartFaces.push({
    color: i % 2 ? '#e8c77a' : '#d94a56', vertices: [
      [0, 0, -148], [Math.cos(a) * 28, Math.sin(a) * 28, -181],
      [Math.cos(a) * 25, Math.sin(a) * 25, -222], [0, 0, -210]
    ]
  });
}
function dartLandingPoint(winner) {
  const theta = angle + (winner - 1) * tau / count() - Math.PI / 2;
  const marker = $('dartTarget');
  marker.style.left = `${50 + 35 * Math.cos(theta)}%`;
  marker.style.top = `${50 + 35 * Math.sin(theta)}%`;
  const rect = marker.getBoundingClientRect();
  return { x: rect.left, y: rect.top };
}
function paintDart(position, depth, yaw, pitch, roll, hit = false, size = 1) {
  const dpr = window.devicePixelRatio || 1;
  if (dartCanvas.width !== Math.round(innerWidth * dpr) || dartCanvas.height !== Math.round(innerHeight * dpr)) {
    dartCanvas.width = Math.round(innerWidth * dpr); dartCanvas.height = Math.round(innerHeight * dpr);
  }
  const d = dartContext;
  d.setTransform(dpr, 0, 0, dpr, 0, 0); d.clearRect(0, 0, innerWidth, innerHeight);
  function transform([vx, vy, vz]) {
    const rx = vx * Math.cos(roll) - vy * Math.sin(roll), ry = vx * Math.sin(roll) + vy * Math.cos(roll);
    const py = ry * Math.cos(pitch) - vz * Math.sin(pitch), pz = ry * Math.sin(pitch) + vz * Math.cos(pitch);
    return [rx * Math.cos(yaw) + pz * Math.sin(yaw), py, -rx * Math.sin(yaw) + pz * Math.cos(yaw)];
  }
  const faces = dartFaces.map(face => {
    const vertices = face.vertices.map(transform);
    return { color: face.color, vertices, z: vertices.reduce((sum, v) => sum + v[2], 0) / vertices.length };
  }).sort((a, b) => b.z - a.z);
  if (hit) {
    d.fillStyle = '#071a14aa'; d.beginPath(); d.ellipse(position.x + 3, position.y + 4, 8, 4, .3, 0, tau); d.fill();
    d.strokeStyle = '#e8c77aaa'; d.lineWidth = 1.5; d.beginPath(); d.arc(position.x, position.y, 12, 0, tau); d.stroke();
  }
  for (const face of faces) {
    d.beginPath();
    face.vertices.forEach(([vx, vy, vz], i) => {
      const scale = 700 / (700 + depth + vz);
      const px = position.x + vx * scale * size, py = position.y + vy * scale * size;
      if (i === 0) d.moveTo(px, py); else d.lineTo(px, py);
    });
    d.closePath(); d.fillStyle = face.color; d.fill();
    d.strokeStyle = '#fff5e82b'; d.lineWidth = .5; d.stroke();
  }
}
function clearDart() {
  dartHit = null;
  dartContext.clearRect(0, 0, dartCanvas.width, dartCanvas.height);
}
function playDartSound(state, hit = false, duration = .633) {
  if (!audioContext || state.done) return () => { };
  if (audioContext.state === 'suspended') audioContext.resume();
  const now = audioContext.currentTime;
  const output = audioContext.createGain(); output.gain.value = 1;
  output.connect(audioContext.destination);
  const buffer = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate * duration), audioContext.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const noise = audioContext.createBufferSource(), filter = audioContext.createBiquadFilter(), envelope = audioContext.createGain();
  noise.buffer = buffer;
  filter.type = hit ? 'lowpass' : 'bandpass'; filter.Q.value = hit ? .7 : 1.1;
  filter.frequency.setValueAtTime(hit ? 2800 : 4200, now);
  filter.frequency.exponentialRampToValueAtTime(hit ? 350 : 650, now + duration);
  envelope.gain.setValueAtTime(.001, now);
  envelope.gain.exponentialRampToValueAtTime(hit ? .8 : .5, now + .008);
  envelope.gain.exponentialRampToValueAtTime(.001, now + duration);
  noise.connect(filter); filter.connect(envelope); envelope.connect(output);
  let body, bodyGain;
  if (hit) {
    body = audioContext.createOscillator(); bodyGain = audioContext.createGain();
    body.frequency.setValueAtTime(230, now); body.frequency.exponentialRampToValueAtTime(80, now + .16);
    bodyGain.gain.setValueAtTime(.001, now); bodyGain.gain.exponentialRampToValueAtTime(.65, now + .004);
    bodyGain.gain.exponentialRampToValueAtTime(.001, now + duration);
    body.connect(bodyGain); bodyGain.connect(output); body.start(now); body.stop(now + duration);
  }
  const silence = () => { output.gain.cancelScheduledValues(audioContext.currentTime); output.gain.setValueAtTime(0, audioContext.currentTime) };
  state.effects.add(silence);
  noise.onended = () => {
    state.effects.delete(silence);
    noise.disconnect(); filter.disconnect(); envelope.disconnect(); output.disconnect();
    if (body) { body.disconnect(); bodyGain.disconnect() }
  };
  noise.start(now); noise.stop(now + duration);
  return silence;
}
async function throwDart(winner) {
  const state = activeDraw;
  setMessage('다트를 던집니다. 꽂히는 칸이 당첨!');
  // Bring the board into view before computing the shared, CSS-transformed impact point.
  $('stage').scrollIntoView({ block: 'center', behavior: 'instant' });
  const launch = { x: innerWidth * .72, y: innerHeight * .90 };
  const begin = performance.now();
  const flightDuration = 475 / 1.5 * 2;
  const stopWhoosh = playDartSound(state, false, flightDuration / 1000);
  const landingDepth = 1500;
  let finalYaw = 0, finalPitch = 0, finalRoll = 0;
  await new Promise(resolve => {
    function frame(now) {
      if (state.done) { resolve(); return }
      const elapsed = Math.min(1, (now - begin) / flightDuration);
      // Perspective timing: fast near the viewer, progressively slower near the board.
      // Keep a small forward speed at impact instead of hovering before contact.
      const t = 4 * elapsed / (1 + 3 * elapsed), target = dartLandingPoint(winner);
      const dx = target.x - launch.x, dy = target.y - launch.y;
      // Solve one parabola whose apex is visibly above the landing point.
      const apexY = Math.max(24, Math.min(target.y - 100, innerHeight * .18));
      const rise = Math.max(1, launch.y - apexY);
      const lift = 2 * rise + 2 * Math.sqrt(rise * Math.max(0, target.y - apexY));
      const position = { x: launch.x + dx * t, y: launch.y - lift * t + (dy + lift) * t * t };
      // Tangent-aligned orientation and perspective shrink make the dart travel away from the viewer.
      finalYaw = Math.atan2(dx, 1700);
      finalPitch = -Math.atan2(-lift + 2 * (dy + lift) * t, 1900);
      finalRoll = .35 + t * .7;
      // Start close to the camera with an oversized flight, then recede dramatically.
      const size = 1 + 49 * Math.pow(1 - t, 2);
      paintDart(position, -400 + (landingDepth + 400) * t, finalYaw, finalPitch, finalRoll, false, size);
      if (elapsed < 1) requestAnimationFrame(frame); else resolve();
    }
    requestAnimationFrame(frame);
  });
  stopWhoosh();
  if (state.done) return;
  playDartSound(state, true, .28);
  dartHit = { winner, yaw: finalYaw, pitch: finalPitch, roll: finalRoll, depth: landingDepth };
  setMessage(`명중! ${winner}번 당첨!`);
  const settleStart = performance.now();
  // Leave the embedded dart visible before opening the result modal.
  await new Promise(resolve => {
    function settle(now) {
      if (state.done) { resolve(); return }
      const elapsed = now - settleStart;
      const wobble = Math.sin(elapsed / 32) * .13 * Math.exp(-elapsed / 140);
      paintDart(dartLandingPoint(winner), landingDepth, finalYaw + wobble, finalPitch, finalRoll, true);
      if (elapsed < 1300) requestAnimationFrame(settle); else resolve();
    }
    requestAnimationFrame(settle);
  });
}
addEventListener('resize', () => {
  if (dartHit && !busy) paintDart(dartLandingPoint(dartHit.winner), dartHit.depth, dartHit.yaw, dartHit.pitch, dartHit.roll, true);
});
addEventListener('scroll', () => {
  if (dartHit && !busy) paintDart(dartLandingPoint(dartHit.winner), dartHit.depth, dartHit.yaw, dartHit.pitch, dartHit.roll, true);
}, { passive: true });
function playHeavyImpact(state) {
  if (!audioContext || state.done) return;
  if (audioContext.state === 'suspended') audioContext.resume();
  const now = audioContext.currentTime;
  const impact = audioContext.createGain();
  impact.gain.value = 2;
  impact.connect(audioContext.destination);
  // A falling bass tone supplies the weight; filtered noise supplies the stone impact.
  const bass = audioContext.createOscillator(), bassGain = audioContext.createGain();
  bass.type = 'sine';
  bass.frequency.setValueAtTime(95, now);
  bass.frequency.exponentialRampToValueAtTime(38, now + .12);
  bass.frequency.exponentialRampToValueAtTime(25, now + 1.1);
  bassGain.gain.setValueAtTime(.001, now);
  bassGain.gain.exponentialRampToValueAtTime(.9, now + .008);
  bassGain.gain.exponentialRampToValueAtTime(.38, now + .25);
  bassGain.gain.exponentialRampToValueAtTime(.001, now + 1.2);
  bass.connect(bassGain); bassGain.connect(impact);
  // An audible upper bass layer keeps the heavy thud present on smaller speakers.
  const body = audioContext.createOscillator(), bodyGain = audioContext.createGain();
  body.type = 'triangle';
  body.frequency.setValueAtTime(115, now); body.frequency.exponentialRampToValueAtTime(55, now + .6);
  bodyGain.gain.setValueAtTime(.001, now); bodyGain.gain.exponentialRampToValueAtTime(.25, now + .012);
  bodyGain.gain.exponentialRampToValueAtTime(.001, now + .9);
  body.connect(bodyGain); bodyGain.connect(impact);
  body.start(now); body.stop(now + .95);
  const buffer = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate * .55), audioContext.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const noise = audioContext.createBufferSource(), filter = audioContext.createBiquadFilter(), noiseGain = audioContext.createGain();
  noise.buffer = buffer;
  filter.type = 'lowpass'; filter.Q.value = .7;
  filter.frequency.setValueAtTime(550, now);
  filter.frequency.exponentialRampToValueAtTime(65, now + .5);
  noiseGain.gain.setValueAtTime(.001, now);
  noiseGain.gain.exponentialRampToValueAtTime(.3, now + .004);
  noiseGain.gain.exponentialRampToValueAtTime(.001, now + .5);
  noise.connect(filter); filter.connect(noiseGain); noiseGain.connect(impact);
  const silence = () => { impact.gain.cancelScheduledValues(audioContext.currentTime); impact.gain.setValueAtTime(0, audioContext.currentTime) };
  state.effects.add(silence);
  bass.onended = () => {
    state.effects.delete(silence);
    bass.disconnect(); bassGain.disconnect(); body.disconnect(); bodyGain.disconnect(); noise.disconnect(); filter.disconnect(); noiseGain.disconnect(); impact.disconnect();
  };
  bass.start(now); bass.stop(now + 1.25);
  noise.start(now); noise.stop(now + .55);
}
async function rockImpact(index, onImpact) {
  const state = activeDraw;
  if (state.done) return;
  const stage = $('stage').getBoundingClientRect();
  const rock = document.createElement('img');
  rock.src = './assets/images/falling-boulder.png'; rock.alt = ''; rock.setAttribute('aria-hidden', 'true');
  Object.assign(rock.style, { position: 'fixed', left: `${stage.left + stage.width / 2}px`, top: '0', width: 'clamp(300px, 48vw, 480px)', aspectRatio: '3 / 2', height: 'auto', filter: 'drop-shadow(0 12px 8px #0008)', zIndex: '7', pointerEvents: 'none' });
  document.body.appendChild(rock);
  const rockHeight = Math.max(300, Math.min(innerWidth * .48, 480)) * 2 / 3;
  const impactY = stage.top + stage.height * .18;
  const bounce = [
    { drift: -.32, angle: 145, rotation: -210, duration: 675 },
    { drift: .18, angle: 70, rotation: 175, duration: 750 },
    { drift: -.27, angle: 118, rotation: -120, duration: 625 },
    { drift: .10, angle: 35, rotation: 285, duration: 800 },
    { drift: -.22, angle: 100, rotation: -310, duration: 725 }
  ][index - 1];
  let shake;
  const cancel = () => {
    for (const animation of rock.getAnimations()) animation.cancel();
    if (shake) shake.cancel();
    rock.remove();
  };
  state.effects.add(cancel);
  try {
    await rock.animate([
      { transform: `translate(-50%, ${-rockHeight - 80}px) rotate(-25deg)` },
      { transform: `translate(-50%, ${impactY}px) rotate(15deg)` }
    ], { duration: 240, easing: 'cubic-bezier(.6,0,1,1)', fill: 'forwards' }).finished;
    if (state.done) return;
    setMessage(`쿵! ${index}/5 — 또 움직였어요!`);
    const shakeOffsets = [[0, 0], [-48, 32], [48, -24], [-32, 16], [24, -12], [0, 0]];
    shake = document.querySelector('main').animate(shakeOffsets.map(([x, y]) => ({
      transform: `translate(${x}px, ${y}px)`
    })), { duration: 450 });
    // Independent translation adds the same camera shake to the rock's ballistic transform.
    const rockShake = rock.animate(shakeOffsets.map(([x, y]) => ({
      translate: `${x}px ${y}px`
    })), { duration: 450 });
    shake.startTime = rockShake.startTime = document.timeline.currentTime;
    playHeavyImpact(state);
    // One ballistic rebound, then gravity carries the opaque rock below the viewport.
    const drop = innerHeight + rockHeight - impactY;
    // Set the actual launch angle from horizontal, independently of the rock's rotation.
    const launchAngle = bounce.angle * Math.PI / 180;
    const horizontal = innerWidth * Math.abs(bounce.drift) * Math.sign(Math.cos(launchAngle));
    const lift = Math.abs(horizontal * Math.tan(launchAngle));
    const reboundFrames = Array.from({ length: 41 }, (_, frame) => {
      const t = frame / 40;
      const x = horizontal * t;
      const y = impactY - lift * t + (drop + lift) * t * t;
      const rotation = 15 + bounce.rotation * t;
      return { offset: t, transform: `translate(calc(-50% + ${x}px), ${y}px) rotate(${rotation}deg)` };
    });
    await Promise.all([onImpact(), shake.finished, rockShake.finished, rock.animate(reboundFrames, {
      duration: bounce.duration, easing: 'linear', fill: 'forwards'
    }).finished]);
  } finally { state.effects.delete(cancel); cancel() }
}
$('go').onclick = async () => {
  if (busy || round >= 4) return;
  eventMessages = round === 1;
  setMessage('출발!');
  startMusic();
  if (!audioContext) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioContext = new AC() }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
  const total = count();
  history = history.filter(n => n <= total);
  let pool = Array.from({ length: total }, (_, i) => i + 1).filter(n => !history.includes(n));
  if (!pool.length) { setMessage('모든 번호가 당첨되었습니다.'); return }
  clearDart();
  let winner = pick(pool), step = tau / total; busy = true;
  const state = { winner, end: angle, done: false, effects: new Set() };
  activeDraw = state;
  $('go').disabled = $('reset').disabled = $('count').disabled = true; lastBoundary = null;
  $('skip').disabled = false;
  try {
    let start = angle, target = -(winner - 1) * step, base = start + tau * 6.5;
    let end = target + tau * Math.round((base - target) / tau);
    state.end = round === 3 ? angle : end;
    if (round === 0 || round === 2) {
      // Two seconds of smooth acceleration, then eight seconds of gradual deceleration.
      // Integrate the velocity curve so both speed and acceleration join continuously.
      const halfOldPeak = (end - start) / 3 * .7;
      const maxDistance = halfOldPeak * 10 / 2;
      const stopTarget = round === 2 ? end - 15 * step : end;
      const firstStop = stopTarget + tau * Math.floor((start + maxDistance - stopTarget) / tau);
      end = round === 2 ? firstStop + 15 * step : firstStop;
      state.end = end;
    }
    if (round === 0) {
      await spinTo(end, 10, '행운의 번호를 추첨합니다!', naturalSpinEasing);
    } else if (round === 2) {
      // Five impacts advance exactly three slots each, ending on the chosen winner.
      const beforeImpact = end - 15 * step;
      await spinTo(beforeImpact, 10, '이번에는 바로 당첨…?', naturalSpinEasing);
      if (state.done) return;
      await new Promise(resolve => {
        const finishPause = () => {
          clearTimeout(timer);
          state.effects.delete(finishPause);
          resolve();
        };
        const timer = setTimeout(finishPause, 500);
        state.effects.add(finishPause);
      });
      for (let i = 1; i <= 5; i++) {
        if (state.done) return;
        await rockImpact(i, () => spinTo(beforeImpact + i * 3 * step, .85, `쿵! ${i}/5 — 돌림판이 밀려납니다!`));
      }
      await waitForEvent(state, 500);
    } else if (round === 3) {
      // This round is decided by the dart's landing position, not by the top pointer.
      end = angle;
      await throwDart(winner);
    } else {
      await runSecondRound(state, start, end);
    }
    finishDraw(state);
  } catch (error) {
    if (state.done) return;
    state.done = true;
    for (const cancel of state.effects) cancel();
    state.effects.clear();
    console.error(error);
    clearDart();
    setMessage('연출을 불러오지 못했습니다. 다시 추첨해 주세요.');
  } finally {
    if (activeDraw === state) {
      busy = false; $('reset').disabled = $('count').disabled = false; refreshRound();
    }
  }
};
$('close').onclick = () => {
  $('result').style.display = 'none';
  eventMessages = false;
  setMessage('준비!');
};
$('reset').onclick = () => {
  if (busy) return;
  if (!confirm('당첨 기록과 추첨 회차를 모두 초기화할까요?')) return;
  clearDart();
  history = [];
  round = 0;
  angle = 0;
  lastBoundary = null;
  eventMessages = false;
  update();
  refreshRound();
  setMessage('준비!');
};
$('count').onchange = () => { if (busy) return; clearDart(); $('count').value = count(); history = history.filter(n => n <= count()); angle = 0; lastBoundary = null; update(); refreshRound() };
refreshRound();
function makeSnow() {
  const layer = $('snowLayer');
  for (let i = 0; i < 120; i++) {
    const flake = document.createElement('span'); flake.className = 'snowflake';
    const crystal = document.createElement('span');
    crystal.textContent = i % 3 === 0 ? '❄' : '✦';
    flake.appendChild(crystal);
    flake.style.setProperty('--sway-width', (14 + Math.random() * 34) + 'px');
    flake.style.setProperty('--sway-duration', (2 + Math.random() * 3) + 's');
    flake.style.setProperty('--sway-delay', (-Math.random() * 5) + 's');
    flake.style.fontSize = (7 + Math.random() * 16) + 'px';
    flake.style.left = (Math.random() * 100) + '%';
    flake.style.setProperty('--drift', (Math.random() * 160 - 80) + 'px');
    flake.style.setProperty('--snow-opacity', .25 + Math.random() * .5);
    flake.style.setProperty('--snow-rotation', (Math.random() * 360 - 180) + 'deg');
    const duration = 12 + Math.random() * 16;
    flake.style.animationDuration = duration + 's';
    flake.style.animationDelay = (-Math.random() * duration) + 's';
    layer.appendChild(flake);
  }
}
makeSnow();
