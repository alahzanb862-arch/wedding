const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const envelopeScreen = $('envelope-screen'), openBtn = $('openBtn'), invitation = $('invitation-content');
const audioBtn = $('audioBtn'), bgMusic = $('bgMusic');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* 1. إمالة ثلاثية الأبعاد: بالماوس أو بميلان الموبايل (جيروسكوب) */
const tilt = { rx: 0, ry: 0, mx: 50, my: 30, trx: 0, try: 0 };
addEventListener('pointermove', (e) => {
  const x = e.clientX / innerWidth, y = e.clientY / innerHeight;
  tilt.try = (x - .5) * 22; tilt.trx = -(y - .5) * 18; tilt.mx = x * 100; tilt.my = y * 100;
});
addEventListener('deviceorientation', (e) => {
  if (e.gamma == null) return;
  tilt.try = clamp(e.gamma / 2.5, -14, 14);
  tilt.trx = clamp(-(e.beta - 50) / 3, -12, 12);
  tilt.mx = 50 + tilt.try * 3; tilt.my = 40 + tilt.trx * 3;
});
const rxEls = [$('scene'), $('arch'), $('countdown'), ...document.querySelectorAll('.couple-in')].filter(Boolean);
const heroEl = $('arch');
const mxEls = [...document.querySelectorAll('.sl-gloss,.shine,.royal')];
let lastKey = '';
(function loop() {
  tilt.rx += (tilt.trx - tilt.rx) * .08; tilt.ry += (tilt.try - tilt.ry) * .08;
  const rx = tilt.rx.toFixed(2) + 'deg', ry = tilt.ry.toFixed(2) + 'deg', mx = tilt.mx.toFixed(0) + '%', my = tilt.my.toFixed(0) + '%';
  const px = clamp(tilt.ry / 12, -1, 1).toFixed(3), py = clamp(tilt.rx / 10, -1, 1).toFixed(3);
  const key = rx + ry + mx + my;
  if (key !== lastKey) {
    lastKey = key;
    rxEls.forEach(e => { e.style.setProperty('--rx', rx); e.style.setProperty('--ry', ry); });
    if (heroEl) { heroEl.style.setProperty('--px', px); heroEl.style.setProperty('--py', py); }
    mxEls.forEach(e => { e.style.setProperty('--mx', mx); e.style.setProperty('--my', my); });
  }
  requestAnimationFrame(loop);
})();

/* 2. غبار ذهبي + انفجار شرر عند فتح الختم */
let spark = () => {};
(function dust() {
  const c = $('dust'); if (!c || reduce) return;
  const x = c.getContext('2d'); let w, h;
  const fit = () => { w = c.width = c.offsetWidth; h = c.height = c.offsetHeight; };
  fit(); addEventListener('resize', fit);
  const ps = Array.from({ length: 46 }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 2 + .4, v: Math.random() * .4 + .1, s: Math.random() * 6 }));
  const bs = [], cols = ['#fff6dc', '#f6dfa6', '#e6c28b', '#ffffff', '#ffd9a0'];
  spark = (cx, cy, n = 120) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, sp = Math.random() * 9 + 1.5;
      bs.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 0, max: 55 + Math.random() * 70, r: Math.random() * 2.2 + .6, star: Math.random() < .22, c: cols[Math.random() * cols.length | 0] });
    }
  };
  const star = (p, r) => { x.beginPath(); x.moveTo(p.x - r * 3.4, p.y); x.lineTo(p.x, p.y - r * .5); x.lineTo(p.x, p.y - r * 3.4); x.lineTo(p.x + r * .5, p.y); x.lineTo(p.x + r * 3.4, p.y); x.lineTo(p.x, p.y + r * .5); x.lineTo(p.x, p.y + r * 3.4); x.lineTo(p.x - r * .5, p.y); x.closePath(); x.fill(); };
  (function f(t) {
    if (!document.body.contains(c)) return;
    x.clearRect(0, 0, w, h);
    ps.forEach(p => {
      p.y -= p.v; if (p.y < -6) { p.y = h + 6; p.x = Math.random() * w; }
      x.globalAlpha = .2 + .6 * Math.abs(Math.sin(t / 800 + p.s)); x.fillStyle = '#f6dfa6';
      x.beginPath(); x.arc(p.x + Math.sin(t / 1400 + p.s) * 9, p.y, p.r, 0, 7); x.fill();
    });
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = bs.length - 1; i >= 0; i--) {
      const p = bs[i]; p.life++; p.vx *= .955; p.vy = p.vy * .955 + .035; p.x += p.vx; p.y += p.vy;
      const k = 1 - p.life / p.max; if (k <= 0) { bs.splice(i, 1); continue; }
      x.globalAlpha = k; x.fillStyle = p.c;
      if (p.star) star(p, p.r * (.6 + k)); else { x.beginPath(); x.arc(p.x, p.y, p.r * (.5 + k), 0, 7); x.fill(); }
    }
    x.restore();
    requestAnimationFrame(f);
  })(0);
})();

/* 2b. إشعاع فانتازي انسيابي: Shader (WebGL) بدون مكتبات – ضوء حجمي + سديم ذهبي + موجة نور ناعمة */
const fx = { pow: .1, target: .1, shock: -1, t0: 0, el: null };
(function fxInit() {
  const cv = $('fx'); if (!cv) return;
  const gl = !reduce && cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { cv.remove(); return; }
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 uRes,uC;uniform float uTime,uPow,uShock;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}
float fbm3(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void main(){
  vec2 uv=(gl_FragCoord.xy-uC)/uRes.y;
  float r=length(uv),t=uTime;
  vec2 dir=uv/max(r,.0001);
  float s1=fbm(dir*2.2+vec2(t*.10,-t*.07)+r*.35);
  float s2=fbm3(dir*5.0-vec2(t*.14,t*.09)+r*.9);
  float shafts=smoothstep(.26,.92,s1*.65+s2*.55);
  shafts*=exp(-r*1.45)*(.35+.65*smoothstep(0.,.3,r));
  vec2 q=uv*rot(r*2.4+t*.22);
  float w1=fbm3(q*3.+t*.12);
  float neb=smoothstep(.32,.88,fbm(q*4.5+w1*1.7-t*.1))*exp(-r*2.1);
  float breath=.92+.08*sin(t*2.1);
  float core=(exp(-r*9.)*1.1+exp(-r*3.)*.35)*breath;
  float on=step(0.,uShock);
  float warp=sin(dir.x*5.+t*1.3)*cos(dir.y*4.-t)*.035;
  float d1=(r-uShock*1.15+warp)*7.;
  float d2=(r-max(uShock-.16,0.)*1.15+warp)*6.;
  float fade=1.-smoothstep(0.,1.,uShock);
  float ring=(exp(-d1*d1)+.55*exp(-d2*d2))*fade*on;
  float flash=exp(-max(uShock,0.)*5.)*exp(-r*3.5)*2.6*on;
  float I=(shafts*1.3+neb*.95+core)*uPow+ring*1.1+flash;
  vec3 gold=vec3(1.,.70,.30),warm=vec3(1.,.94,.76),rose=vec3(1.,.5,.46);
  vec3 col=mix(gold,warm,clamp(core*1.1+shafts*.5+flash,0.,1.))+rose*neb*.14;
  col*=I;
  col=vec3(1.)-exp(-col*1.35);
  float a=clamp(max(col.r,max(col.g,col.b)),0.,1.);
  gl_FragColor=vec4(col,a);
}`;
  const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : (console.warn(gl.getShaderInfoLog(s)), null); };
  const vs = mk(gl.VERTEX_SHADER, VS), fs = mk(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) { cv.remove(); return; }
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n);
  const uRes = U('uRes'), uC = U('uC'), uTime = U('uTime'), uPow = U('uPow'), uShock = U('uShock');
  let w = 0, h = 0, cx = null, cy = 0, last = performance.now();
  const fit = () => { const k = Math.min(devicePixelRatio || 1, 1.25) * .5; w = cv.width = Math.max(2, Math.round(cv.clientWidth * k)); h = cv.height = Math.max(2, Math.round(cv.clientHeight * k)); gl.viewport(0, 0, w, h); };
  fit(); addEventListener('resize', fit);
  (function frame(now) {
    if (!document.body.contains(cv)) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    fx.pow += (fx.target - fx.pow) * (1 - Math.exp(-dt * 3.2));
    const sh = fx.t0 ? (now - fx.t0) / 2300 : -1;
    fx.shock = sh >= 0 && sh <= 1 ? sh : -1;
    const el = fx.el || openBtn, cr = cv.getBoundingClientRect(), r = el.getBoundingClientRect();
    const tx = (r.left + r.width / 2 - cr.left) * w / cr.width, ty = (cr.bottom - (r.top + r.height / 2)) * h / cr.height;
    if (cx === null) { cx = tx; cy = ty; } else { const f = 1 - Math.exp(-dt * 4); cx += (tx - cx) * f; cy += (ty - cy) * f; }
    gl.uniform2f(uRes, w, h); gl.uniform2f(uC, cx, cy); gl.uniform1f(uTime, now / 1000); gl.uniform1f(uPow, fx.pow); gl.uniform1f(uShock, fx.shock);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    requestAnimationFrame(frame);
  })(performance.now());
})();

/* 3. تسلسل الفتح: إشعاع الختم ← الغطاء ← الرسالة ترتفع ← يستوي الظرف ← الرسالة تتمدد لتصير الدعوة */
let opened = false;
openBtn.addEventListener('click', () => {
  if (opened) return; opened = true;
  try { const r = window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission && DeviceOrientationEvent.requestPermission(); r && r.catch && r.catch(() => {}); } catch (e) {}
  if (navigator.vibrate) navigator.vibrate([20, 30, 70]);
  const s = envelopeScreen.classList, k = reduce ? 0 : 1, at = (ms, fn) => setTimeout(fn, ms * k);
  const cr = $('dust').getBoundingClientRect(), br = openBtn.getBoundingClientRect();
  const cx = br.left + br.width / 2 - cr.left, cy = br.top + br.height / 2 - cr.top;
  s.add('crack'); spark(cx, cy, 90); fx.t0 = performance.now(); fx.target = 1.05;
  at(1100, () => (fx.target = .62));
  if (bgMusic) startMusic();
  at(350, () => s.add('opened'));
  at(1150, () => { s.add('rise'); fx.el = $('letter'); fx.target = .95; spark(cx, cy - 50, 50); });
  at(1500, () => s.add('level'));
  at(2350, unfold);
});

/* الرسالة تتحول إلى بطاقة تتمدد من مكانها بالضبط حتى تملأ عمود الدعوة، ثم تذوب لتظهر الصفحة الأولى */
function unfold() {
  const L = $('letter'), r = L.getBoundingClientRect(), sc = envelopeScreen.getBoundingClientRect();
  const card = document.createElement('div'); card.className = 'cardfly';
  card.innerHTML = '<i class="cardfly-bg"></i><div class="cardfly-in"></div>';
  const bg = card.firstChild, inn = card.lastChild; inn.appendChild(L.querySelector('.letter-in').cloneNode(true));
  const box = (b) => ({ left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' });
  Object.assign(card.style, box(r)); document.body.appendChild(card);
  envelopeScreen.classList.add('fly'); fx.target = 1.5;
  const done = () => {
    invitation.classList.remove('hidden'); audioBtn.classList.remove('hidden');
    document.body.classList.remove('locked'); scrollTo(0, 0);
    envelopeScreen.remove(); const v = $('veil'); if (v) v.remove();
    watchReveal(); if (!reduce) petals(); startChandelier(); setTimeout(startAutoScroll, 3800);
    if (reduce) return card.remove();
    card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, easing: 'ease-out', fill: 'forwards' }).onfinish = () => card.remove();
  };
  if (reduce) return done();
  const from = Object.assign(box(r), { borderRadius: '6px', backgroundColor: '#f0e1cf', boxShadow: '0 0 0 2px #c9a15e inset,0 0 0 6px #f7ecdc inset,0 0 0 7px rgba(168,128,63,.7) inset,0 0 60px 14px rgba(255,226,160,.8)' });
  const to = Object.assign(box(sc), { borderRadius: '0px', backgroundColor: '#ece5dc', boxShadow: '0 0 0 2px rgba(201,161,94,0) inset,0 0 0 6px rgba(247,236,220,0) inset,0 0 0 7px rgba(168,128,63,0) inset,0 0 0 0 rgba(255,226,160,0)' });
  const a = card.animate([from, to], { duration: 1200, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'forwards' });
  bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, easing: 'ease-in', fill: 'forwards' });
  inn.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 850, easing: 'ease-in', fill: 'forwards' });
  a.onfinish = done;
}

function startMusic() {
  bgMusic.muted = false; bgMusic.volume = 0;
  const ok = () => { audioBtn.classList.remove('paused'); fade(bgMusic, .7, 3000); setTimeout(() => { if (!bgMusic.paused) bgMusic.volume = .7; }, 3300); };
  const p = bgMusic.play();
  if (!p || !p.then) return ok();
  p.then(ok).catch(e => {
    console.warn('Music play failed:', e && e.name, e && e.message);
    audioBtn.classList.add('paused');
    addEventListener('pointerdown', () => { if (bgMusic.paused && !window.__musicFailed) { bgMusic.volume = .7; bgMusic.play().then(() => audioBtn.classList.remove('paused')).catch(() => {}); } }, { once: true });
  });
}
function fade(a, to, ms) { const t0 = performance.now(); (function f(n) { const k = Math.min(1, (n - t0) / ms); a.volume = to * k; if (k < 1) requestAnimationFrame(f); })(t0); }

/* 4. بتلات ورد وشرر ذهبي يتساقط بدوران ثلاثي الأبعاد */
function petals() {
  const c = $('petals'), x = c.getContext('2d'); let w, h;
  const fit = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
  fit(); addEventListener('resize', fit);
  const cols = [['#c23a46', '#7b1e26'], ['#e0707a', '#a22b37'], ['#8f2530', '#4d0f15'], ['#f3d9a0', '#a8803f']];
  const mk = (top) => ({ x: Math.random() * w, y: top ? -20 : Math.random() * h, z: Math.random() * .8 + .5, vy: Math.random() * .7 + .5, ph: Math.random() * 6.3,
    rot: Math.random() * 6.3, vr: (Math.random() - .5) * .03, c: cols[Math.random() * (Math.random() < .2 ? 4 : 3) | 0] });
  const ps = Array.from({ length: 20 }, () => mk(false));
  (function f(t) {
    if (document.hidden) return requestAnimationFrame(f);
    x.clearRect(0, 0, w, h);
    ps.forEach((p, i) => {
      p.y += p.vy * p.z; p.rot += p.vr; p.x += Math.sin(t / 1100 + p.ph) * .7 + tilt.ry * .03;
      if (p.y > h + 24) ps[i] = mk(true);
      const flip = Math.cos(t / 520 + p.ph), s = 9 * p.z;
      x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.scale(1, flip);
      const g = x.createLinearGradient(-s, -s, s, s); g.addColorStop(0, p.c[0]); g.addColorStop(1, p.c[1]);
      x.fillStyle = g; x.globalAlpha = .88 * p.z; x.beginPath();
      x.moveTo(0, -s); x.bezierCurveTo(s * 1.2, -s * .6, s * .9, s * .9, 0, s * 1.1); x.bezierCurveTo(-s * .9, s * .9, -s * 1.2, -s * .6, 0, -s);
      x.fill(); x.restore();
    });
    requestAnimationFrame(f);
  })(0);
}

/* 5. حركة الكرت مع التمرير + ظهور العناصر */
addEventListener('scroll', () => root.style.setProperty('--p', clamp(scrollY / 520, 0, 1).toFixed(3)), { passive: true });
function watchReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) return els.forEach(e => e.classList.add('in'));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
  els.forEach(e => io.observe(e));
}

/* 6. الموسيقى */
audioBtn.addEventListener('click', () => {
  if (bgMusic.paused) { bgMusic.volume = .7; bgMusic.play().catch(() => {}); audioBtn.classList.remove('paused'); }
  else { bgMusic.pause(); audioBtn.classList.add('paused'); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !bgMusic.paused) { bgMusic.pause(); bgMusic.dataset.auto = 1; }
  else if (!document.hidden && bgMusic.dataset.auto) { bgMusic.play().catch(() => {}); delete bgMusic.dataset.auto; }
});

/* 7. عدّاد ملكي: محراب عاجي لكل وحدة، مؤشر ذهبي يرسم القوس ويتناقص، وأرقام تنزلق بأناقة. 17/12/2026 الساعة 6:00 مساءً */
const targetDate = new Date('2026-12-17T18:00:00').getTime();
const orbs = ['days', 'hours', 'minutes', 'seconds'].map(id => { const el = $(id), o = el.closest('.orb'); return { id, el, o, arc: o.querySelector('.arc'), tip: o.querySelector('.tip') }; });
const daysMax = Math.max(1, Math.ceil(Math.max(1, targetDate - Date.now()) / 864e5));
const setNum = (ob, v, first) => {
  v = String(v).padStart(2, '0'); if (ob.el.textContent === v) return;
  if (first || reduce) { ob.el.textContent = v; return; }
  ob.el.classList.remove('roll'); void ob.el.offsetWidth; ob.el.classList.add('roll');
  setTimeout(() => (ob.el.textContent = v), 320);
  if (ob.id !== 'seconds') { ob.o.classList.remove('glint'); void ob.o.offsetWidth; ob.o.classList.add('glint'); }
};
let firstTick = true;
function updateCountdown() {
  const d = Math.max(0, targetDate - Date.now());
  [Math.floor(d / 864e5), Math.floor(d / 36e5) % 24, Math.floor(d / 6e4) % 60, Math.floor(d / 1e3) % 60].forEach((v, i) => setNum(orbs[i], v, firstTick));
  firstTick = false;
}
updateCountdown(); setInterval(updateCountdown, 1000);
/* نقطة على مسار المحراب: ضلع يسار 68، نصف دائرة (r=34)، ضلع يمين 68 */
const ARCH = 68 + Math.PI * 34 + 68;
function archPoint(p) {
  const s = p * ARCH;
  if (s <= 68) return [6, 114 - s];
  if (s <= 68 + Math.PI * 34) { const f = Math.PI - (s - 68) / 34; return [40 + 34 * Math.cos(f), 46 - 34 * Math.sin(f)]; }
  return [74, 46 + (s - 68 - Math.PI * 34)];
}
let orbsVisible = false;
function drawRings() {
  requestAnimationFrame(drawRings); if (!orbsVisible || document.hidden) return;
  const d = Math.max(0, targetDate - Date.now()), f = [d / 864e5 / daysMax, (d / 36e5 % 24) / 24, (d / 6e4 % 60) / 60, (d / 1e3 % 60) / 60];
  orbs.forEach((ob, i) => {
    const p = clamp(f[i], 0, 1), pt = archPoint(p);
    ob.arc.style.strokeDashoffset = (100 - p * 100).toFixed(2);
    ob.tip.setAttribute('transform', 'translate(' + pt[0].toFixed(2) + ' ' + pt[1].toFixed(2) + ')');
  });
}
drawRings();
if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => (orbsVisible = e.isIntersecting))).observe($('countdown'));

/* 8. إضافة الموعد إلى التقويم */
$('calBtn').addEventListener('click', () => {
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Invite//AR', 'BEGIN:VEVENT', 'UID:wedding-hussam-rayan-2026@invite', 'DTSTAMP:20261128T000000Z',
    'DTSTART:20261217T180000', 'DTEND:20261217T233000', 'SUMMARY:زفاف حسام وريان', 'LOCATION:صالة برادايس، حلب، سوريا (54XC+GMF)',
    'DESCRIPTION:يسعدنا حضوركم ومشاركتنا فرحتنا', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  a.download = 'wedding.ics'; a.click(); URL.revokeObjectURL(a.href);
});


/* 9. ثريا كريستال ثلاثية الأبعاد (three.js): تدور وتتأرجح وتميل مع الجهاز، شموع بلهب متذبذب وانعكاسات على الكريستال */
function chandelier() {
  const cv = $('chandelier'); if (!cv || !window.THREE) return;
  const T = THREE; let R;
  try { R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { cv.remove(); return; }
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.outputEncoding = T.sRGBEncoding;
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1,100);
  cam.position.set(0, 1, 16); cam.lookAt(0, 1, 0);

  /* بيئة انعكاس مرسومة (نوافذ ضوء) تعطي الكريستال بريقه */
  const ec = document.createElement('canvas'); ec.width = 512; ec.height = 256; const g = ec.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#6b5238'); gr.addColorStop(.5, '#2b1d14'); gr.addColorStop(1, '#110a07');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256); g.fillStyle = '#fff';
  for (let i = 0; i < 22; i++) { g.globalAlpha = .6 + Math.random() * .4; g.fillStyle = i % 4 ? '#fff3d6' : '#ffb347'; g.fillRect(Math.random() * 480, 14 + Math.random() * 150, 6 + Math.random() * 26, 6 + Math.random() * 58); }
  const et = new T.CanvasTexture(ec); et.mapping = T.EquirectangularReflectionMapping; et.encoding = T.sRGBEncoding;
  S.environment = new T.PMREMGenerator(R).fromEquirectangular(et).texture;

  const brass = new T.MeshStandardMaterial({ color: 0x8c6122, metalness: 1, roughness: .32, envMapIntensity: 1.8 });
  const glass = new T.MeshPhysicalMaterial({ color: 0xc9a05a, metalness: .45, roughness: .04, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: .9, flatShading: true, envMapIntensity: 2.4, depthWrite: false, side: T.DoubleSide });
  const wax = new T.MeshStandardMaterial({ color: 0xdcc79a, roughness: .55 });
  const lathe = (pts, seg = 28) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg);

  const pivot = new T.Group(), body = new T.Group(); pivot.position.y = 6.4; body.position.y = -6.4; pivot.add(body); S.add(pivot);

  /* العمود الرئيسي + القبة + السلسلة */
  body.add(new T.Mesh(lathe([[0, 2.9], [.22, 2.85], [.34, 2.6], [.2, 2.4], [.16, 2.1], [.42, 1.7], [.52, 1.3], [.3, 1], [.16, .8], [.14, .5], [.36, .2], [.5, -.15], [.28, -.5], [.14, -.8], [.18, -1.1], [.34, -1.35], [.2, -1.6], [0, -1.68]]), brass));
  body.add(new T.Mesh(lathe([[0, 3.85], [.16, 3.8], [.5, 3.4], [.62, 3.05], [.3, 2.95], [0, 2.9]]), brass));
  const link = new T.TorusGeometry(.1, .028, 8, 14);
  for (let y = 3.95, i = 0; y < 10; y += .3, i++) { const m = new T.Mesh(link, brass); m.position.y = y; m.rotation.y = (i % 2) * Math.PI / 2; m.scale.y = 1.55; body.add(m); }
  const ring = new T.Mesh(new T.TorusGeometry(.62, .05, 10, 40), brass); ring.rotation.x = Math.PI / 2; ring.position.y = 2.35; body.add(ring);

  /* الأذرع الثمانية بالشموع واللهب */
  const RR = 2.5, arm = new T.CatmullRomCurve3([[.35, .25], [1, -.45], [1.9, -.3], [RR, .6], [RR + .05, 1.05]].map(p => new T.Vector3(p[0], p[1], 0)));
  const armGeo = new T.TubeGeometry(arm, 32, .056, 8, false);
  const cupGeo = lathe([[0, -.05], [.14, -.02], [.3, .06], [.35, .11], [.22, .13], [.1, .17], [0, .17]], 20);
  const candleGeo = new T.CylinderGeometry(.095, .1, .9, 16);
  const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 64; const fg = cv2.getContext('2d');
  const fr = fg.createRadialGradient(32, 38, 2, 32, 34, 30); fr.addColorStop(0, '#fff'); fr.addColorStop(.25, '#ffe9a8'); fr.addColorStop(.55, 'rgba(255,170,70,.55)'); fr.addColorStop(1, 'rgba(255,140,40,0)');
  fg.fillStyle = fr; fg.fillRect(0, 0, 64, 64);
  const ft = new T.CanvasTexture(cv2);
  const flameMat = new T.SpriteMaterial({ map: ft, color: 0xffa83a, depthWrite: false, transparent: true });
  const haloMat = new T.SpriteMaterial({ map: ft, color: 0xff9a2e, depthWrite: false, transparent: true, opacity: .28 });
  const flames = [], drops = [];
  const addDrop = (x, y, z, sx, sy) => drops.push([x, y, z, sx, sy]);

  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), grp = new T.Group(); grp.rotation.y = a; body.add(grp);
    grp.add(new T.Mesh(armGeo, brass));
    const cup = new T.Mesh(cupGeo, brass); cup.position.set(RR + .05, 1.05, 0); grp.add(cup);
    const cd = new T.Mesh(candleGeo, wax); cd.position.set(RR + .05, 1.68, 0); grp.add(cd);
    const fl = new T.Sprite(flameMat); fl.position.set(RR + .05, 2.3, 0); grp.add(fl);
    const hl = new T.Sprite(haloMat); hl.position.set(RR + .05, 2.3, 0); hl.scale.set(1.5, 1.7, 1); grp.add(hl);
    flames.push({ fl, ph: Math.random() * 6 });
    [.32, .56, .8].forEach((t, k) => { const p = arm.getPoint(t); addDrop(p.x * c, p.y - .2 - k * .02, -p.x * s, .1 + k * .015, .2 + k * .03); });
    for (let k = 0; k < 3; k++) { const q = k / 3 * Math.PI * 2 + a, rx = RR + .05 + Math.cos(q) * .3, rz = Math.sin(q) * .3; addDrop(rx * c + rz * s, .86, -rx * s + rz * c, .065, .15); }
  }
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + .2; addDrop(Math.cos(a) * 2.1, -.85 - (i % 2) * .15, Math.sin(a) * 2.1, .14, .3 + (i % 2) * .08); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; addDrop(Math.cos(a) * 1, -1.85, Math.sin(a) * 1, .16, .4); }
  addDrop(0, -2.65, 0, .42, .98);
  const dropGeo = lathe([[0, -1], [.32, -.62], [.5, -.15], [.4, .4], [.14, .9], [0, 1]], 6);
  const inst = new T.InstancedMesh(dropGeo, glass, drops.length), d = new T.Object3D();
  drops.forEach((p, i) => { d.position.set(p[0], p[1], p[2]); d.scale.set(p[3], p[4], p[3]); d.rotation.y = i * 1.3; d.updateMatrix(); inst.setMatrixAt(i, d.matrix); });
  body.add(inst);

  S.add(new T.AmbientLight(0xffffff, .38));
  const key = new T.DirectionalLight(0xffffff, 1.1); key.position.set(3, 5, 7); S.add(key);
  const warm = new T.PointLight(0xffc27a, 1.7, 14); warm.position.set(0, 1.2, 0); body.add(warm);
  const glint = new T.PointLight(0xffffff, 1.4, 16); S.add(glint);

  let t0 = 0, size = '';
  (function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || !cv.clientWidth || cv.getBoundingClientRect().bottom < 0) return;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (size !== w + 'x' + h) { size = w + 'x' + h; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    if (!t0) t0 = now;
    const t = (now - t0) / 1000, k = Math.min(1, t / 2), e = 1 - Math.pow(1 - k, 3);
    pivot.position.y = 6.4 + (1 - e) * 8 + Math.sin(t * 7) * Math.exp(-t * 1.6) * .12 * (t > 1.2 ? 1 : 0);
    pivot.rotation.z = Math.sin(t * .8) * .035 - tilt.ry * .004;
    pivot.rotation.x = Math.cos(t * .65) * .02 + tilt.rx * .004;
    body.rotation.y = t * .27 + tilt.ry * .02;
    flames.forEach(f => { const q = t * 13 + f.ph; f.fl.scale.set(.5 + .05 * Math.sin(q) + .03 * Math.sin(q * 1.9), .82 + .08 * Math.sin(q * 1.3) + .04 * Math.sin(q * 2.7), 1); });
    warm.intensity = 1.6 + .2 * Math.sin(t * 9);
    glint.position.set(Math.cos(t * .7) * 5.5, 2 + Math.sin(t * .5) * 2.4, 5);
    R.render(S, cam);
  })(0);
}

/* 10. قمر النوم الهادئ: لمسة تُوقظه لحظة ثم يغفو، حروف Z تطفو، نجوم تتلألأ، وصوت الموسيقى يخفت */
(function moon() {
  const b = $('moonBtn'); if (!b) return;
  const zz = b.querySelector('.zzz'), hint = $('moonHint');
  const lines = ['نوماً هنيئاً لأطفالكم', 'أحلاماً سعيدة', 'ليلة هادئة'];
  let n = 0, t1, t2, td;
  b.addEventListener('click', () => {
    b.classList.add('awake', 'burst'); clearTimeout(t1); clearTimeout(t2);
    t1 = setTimeout(() => b.classList.remove('awake'), 1000);
    t2 = setTimeout(() => b.classList.remove('burst'), 800);
    for (let i = 0; i < 3; i++) setTimeout(() => {
      const z = document.createElement('span'); z.className = 'z'; z.textContent = i === 1 ? 'Z' : 'z';
      z.style.setProperty('--dx', (Math.random() * 44 + 8) + 'px'); z.style.setProperty('--dr', (Math.random() * 30 - 5) + 'deg');
      z.style.fontSize = (1.05 + i * .38) + 'rem'; zz.appendChild(z); setTimeout(() => z.remove(), 3000);
    }, i * 350);
    if (hint) hint.textContent = lines[n++ % lines.length];
    if (navigator.vibrate) navigator.vibrate(12);
    if (bgMusic && !bgMusic.paused) {
      bgMusic.volume = Math.min(bgMusic.volume, .22); clearTimeout(td);
      td = setTimeout(() => { const from = bgMusic.volume, s = performance.now(); (function f(now) { const k = Math.min(1, (now - s) / 1500); bgMusic.volume = from + (.7 - from) * k; if (k < 1) requestAnimationFrame(f); })(s); }, 4200);
    }
  });
})();


/* 11. على خط البرنامج تتفتح زهرة مكان كل محطة تباعاً مع التمرير، ويمتلئ الخط خلفها */
(function bloomStations() {
  const tl = document.querySelector('.timeline'), fill = $('tlFill'), fl = $('trav'); if (!tl || !fill) return;
  const items = [...tl.querySelectorAll('.timeline-item')]; let ys = [], cur = null, run = false;
  const measure = () => { ys = items.map(i => i.offsetTop + i.offsetHeight / 2); fill.style.top = ys[0] + 'px'; };
  const tick = () => {
    run = false; measure(); if (!ys.length || (!ys[0] && !ys[ys.length - 1])) return;
    const r = tl.getBoundingClientRect(), raw = clamp(innerHeight * .6 - r.top, ys[0] - 40, ys[ys.length - 1]);
    cur = cur === null ? raw : (reduce ? raw : cur + (raw - cur) * .16);
    fill.style.height = Math.max(0, cur - ys[0]).toFixed(1) + 'px';
    if (fl) { fl.style.setProperty('--ty', Math.max(cur, ys[0]).toFixed(1) + 'px'); fl.style.setProperty('--tr', (cur * .9).toFixed(1) + 'deg'); if (r.top < innerHeight * .85 && r.bottom > 0) fl.classList.add('on'); }
    let last = -1;
    items.forEach((it, i) => { const on = raw >= ys[i] - 14; it.classList.toggle('bloomed', on); if (on) last = i; });
    items.forEach((it, i) => it.classList.toggle('active', i === last));
    if (Math.abs(raw - cur) > .3) { run = true; requestAnimationFrame(tick); }
  };
  const kick = () => { if (!run) { run = true; requestAnimationFrame(tick); } };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  new MutationObserver(kick).observe($('invitation-content'), { attributes: true, attributeFilter: ['class'] });
  setTimeout(kick, 1200);
})();


/* 12. الموسيقى: إن لم يُعثر على الملف يُخفى الزر بصمت للضيوف. لرؤية السبب افتح الصفحة بإضافة ?debug لآخر الرابط */
(function musicCheck() {
  if (!bgMusic) return;
  const debug = /[?&]debug/.test(location.search);
  const srcs = [...bgMusic.querySelectorAll('source')]; let failed = 0;
  const note = (t) => { if (!debug) return; const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;bottom:80px;transform:translateX(-50%);max-width:90vw;padding:10px 16px;border-radius:12px;background:#16060a;color:#f3e6d3;font:13px/1.7 Tajawal,sans-serif;z-index:99;text-align:center;direction:ltr'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 12000); };
  srcs.forEach(s => s.addEventListener('error', () => {
    if (++failed === srcs.length) {
      window.__musicFailed = true; audioBtn.classList.add('nomusic');
      console.warn('Music: no audio file found (tried ' + srcs.map(x => x.getAttribute('src')).join(', ') + ')');
      note('Audio not found. Tried: ' + srcs.map(x => x.getAttribute('src')).join(' , '));
    }
  }));
  bgMusic.addEventListener('playing', () => note('Audio is playing: ' + (bgMusic.currentSrc.split('/').pop())));
})();


/* 13. صورة العروسين: إن لم يوجد assets/bride.png يرجع الشكل الدوّار بصمت */
(function couple() {
  const img = $('coupleImg'); if (!img) return;
  const st = img.closest('.story'), fail = () => st && st.classList.add('nofig');
  img.addEventListener('error', fail);
})();


/* 14. ظهور سينمائي لقسم "حكاية": يبدأ لما يدخل القسم الشاشة، وبعدها تنطلق ذرات ذهبية من خط النور */
(function storyIntro() {
  const st = document.querySelector('.story'); if (!st || reduce || !('IntersectionObserver' in window)) return;
  const split = (el, base) => {
    const words = el.textContent.trim().split(/\s+/); el.textContent = '';
    words.forEach((w, i) => { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; s.style.setProperty('--i', i); el.appendChild(s); if (i < words.length - 1) el.appendChild(document.createTextNode(' ')); });
    if (base) el.style.setProperty('--b', base);
  };
  split(st.querySelector('.story-title'));
  const ps = st.querySelectorAll('.story-text'); if (ps[0]) split(ps[0], '2.2s'); if (ps[1]) split(ps[1], '3.5s');
  st.classList.add('pre');
  const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); st.classList.remove('pre'); st.classList.add('play'); setTimeout(() => storyFx(st), 350); }, { threshold: .3 });
  io.observe(st);
  function storyFx(st) {
    const w = st.offsetWidth + 60, h = st.offsetHeight + 60, c = document.createElement('canvas');
    c.width = w; c.height = h; c.style.cssText = 'position:absolute;left:-30px;top:-30px;width:' + w + 'px;height:' + h + 'px;pointer-events:none;z-index:9'; st.appendChild(c);
    const x = c.getContext('2d'), ps = [];
    for (let i = 0; i < 110; i++) { const s = Math.random() < .5 ? -1 : 1; ps.push({ x: w / 2 + (Math.random() - .5) * w * .3, y: h / 2 + (Math.random() - .5) * 8, vx: (Math.random() * 4.6 + 1) * s, vy: (Math.random() - .5) * 3 - .5, r: Math.random() * 1.8 + .6, l: 0, m: 70 + Math.random() * 90, d: Math.random() * 28 }); }
    let f = 0;
    (function loop() {
      x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
      ps.forEach(p => {
        if (f < p.d) return; p.l++; p.vx *= .965; p.vy = p.vy * .965 - .012; p.x += p.vx; p.y += p.vy;
        const k = 1 - p.l / p.m; if (k <= 0) return;
        x.globalAlpha = k * .22; x.fillStyle = '#ffd58a'; x.beginPath(); x.arc(p.x, p.y, p.r * 3.2, 0, 7); x.fill();
        x.globalAlpha = k; x.fillStyle = '#fff3cf'; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill();
      });
      if (++f < 210) requestAnimationFrame(loop); else c.remove();
    })();
  }
})();


/* 15. تحميل كسول: نؤخّر الثقيل (three.js والصوت) إلى وقت الفراغ بعد ظهور الصفحة، فلا يعيق أول عرض */
const idle = (fn, t = 1200) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: t + 2500 }) : setTimeout(fn, t));
let threeP = null, chandelierOn = false;
function loadThree() {
  if (window.THREE) return Promise.resolve();
  return threeP || (threeP = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; s.async = true;
    s.onload = res; s.onerror = rej; document.head.appendChild(s);
  }));
}
function startChandelier() {
  if (chandelierOn) return;
  loadThree().then(() => { if (!chandelierOn) { chandelierOn = true; chandelier(); } }).catch(() => {});
}
function warm() {
  startChandelier();                                            /* مكتبة 3D + بناء الثريا أثناء ظهور الظرف */
  idle(() => { if (bgMusic && !opened && bgMusic.paused) { bgMusic.preload = 'auto'; bgMusic.load(); } }, 2500);   /* الأغنية تُحمَّل بعد ذلك */
}
const kickoff = () => setTimeout(() => idle(warm), 900);
if (document.readyState === 'complete') kickoff(); else addEventListener('load', kickoff, { once: true });


/* 16. تمرير تلقائي هادئ: ينبّه الزائر أن الصفحة تُسحب، ويتوقف فوراً عند أي لمسة أو عجلة ماوس أو زر أو سحب بنفسه */
function startAutoScroll() {
  if (reduce || scrollY > 20) return;
  const SPEED = 46;                                   /* بكسل بالثانية: زِد الرقم لتسريع التمرير */
  const de = document.documentElement, prev = de.style.scrollBehavior, evs = ['wheel', 'touchstart', 'mousedown', 'keydown'];
  de.style.scrollBehavior = 'auto';
  let y = scrollY, v = 0, last = performance.now(), raf = 0, on = true;
  const stop = () => { if (!on) return; on = false; cancelAnimationFrame(raf); de.style.scrollBehavior = prev; evs.forEach(e => removeEventListener(e, stop)); };
  evs.forEach(e => addEventListener(e, stop, { passive: true }));
  const step = (t) => {
    if (!on) return;
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    if (Math.abs(scrollY - y) > 6) return stop();      /* الزائر حرّك الصفحة بنفسه */
    v += (SPEED - v) * (1 - Math.exp(-dt * 1.6)); y += v * dt;
    const max = de.scrollHeight - innerHeight;
    if (y >= max - 1) { scrollTo(0, max); return stop(); }
    scrollTo(0, y); raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}