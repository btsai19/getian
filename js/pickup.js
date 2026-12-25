/* 隔天取件：紙袋從出片口拿出來 → 撕開 → 照片滑出來 → 一張一張浮現 → 收好 */
import { T } from './text.js';
import { GL, DEV, image } from './gl.js';
import { develop } from './film.js';
import { printed } from './bag.js';
import { play } from './sound.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, io = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3, inn = t => t * t;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, DEVMS = calm ? 600 : 6200;
const el = (p, t, c, src) => { const e = document.createElement(t); e.className = c; if (src) { e.src = src.src; e.alt = ''; } p.append(e); return e; };
const put = (e, x, y, r = 0, s = 1) => { e.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`; };
let IM;
export async function preload() {
  if (!IM) { const ks = ['desk', 'front', 'back', 'strip', 'whole', 'paper', 'gloss', 'shade']; const l = await Promise.all(ks.map(k => image(`img/${k}.webp`))); IM = Object.fromEntries(ks.map((k, i) => [k, l[i]])); }
  return IM;
}

/* 把照片畫到相紙上：影像 × 紙的明暗 ＋ 紙面反光 */
function printer() {
  const x = GL(936, 1140, { premultipliedAlpha: true, preserveDrawingBuffer: true }), { gl } = x;
  const p = x.prog(`uniform sampler2D ph,pw,pk;uniform float t;${DEV}
void main(){vec2 q=vec2(v.x*312.,(1.-v.y)*380.);vec4 w=texture(pw,v),k=texture(pk,v);vec3 W=pow(w.rgb,vec3(2.2)),K=pow(k.rgb,vec3(2.2)),c=vec3(1);vec2 e=q-20.;vec2 a=smoothstep(vec2(-.3),vec2(.3),e)*smoothstep(vec2(-.3),vec2(.3),vec2(272,340)-e);float m=a.x*a.y;
 vec3 im=pow(texture(ph,vec2(e.x/272.,1.-e.y/340.)).rgb,vec3(2.2));c=mix(vec3(1),dev(im,q,t),m);O=vec4(pow(c*(W-K)+K,vec3(1./2.2))*w.a,w.a);}`);
  const pw = x.image(IM.paper), pk = x.image(IM.gloss), none = document.createElement('canvas'); none.width = none.height = 1; none.getContext('2d').fillRect(0, 0, 1, 1);
  const blank = x.image(none);
  return {
    load: c => x.image(c), free: x.free,
    paint(c, tex, t) {
      x.pass(p, null, 936, 1140, u => { [tex || blank, pw, pk].forEach((t, i) => x.bind(i, t)); ['ph', 'pw', 'pk'].forEach((n, i) => gl.uniform1i(u(n), i)); gl.uniform1f(u('t'), t); });
      const g = c.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(x.canvas, 0, 0);
    },
  };
}

export async function openBag(root, bag, { onKeep, onClose }) {
  await preload();
  const N = bag.list.length, whole = printed(IM.whole, bag.roll, N), P = printer();
  root.textContent = ''; root.hidden = false;
  let live = true, st = 'in', tr = 0, top = 0, acc = 0, grab = false, dv;
  const anim = (ms, fn) => new Promise(r => { const t0 = performance.now(); (function k() { if (!live) return; const t = clamp((performance.now() - t0) / (calm ? 1 : ms)); fn(t); t < 1 ? requestAnimationFrame(k) : r(); })(); });

  const bg = el(root, 'img', 'bg', IM.desk), stage = el(root, 'div', 'stage'), sh = el(root, 'img', 'shade', IM.shade), hint = el(root, 'p', 'hint'), foot = el(root, 'div', 'foot'), keep = el(foot, 'button', 'pill');
  keep.textContent = T.keep; hint.textContent = T.tear;
  /* 照片在背景先算好底片效果，拆的時候就不用等 */
  const tex = [], ready = bag.list.map(() => { let f; const p = new Promise(r => { f = r; }); p.go = f; return p; });
  (async () => { for (let i = 0; i < N && live; i++) { const u = URL.createObjectURL(bag.list[i].blob); try { const im = await image(u); if (live) tex[i] = P.load(develop(im, bag.list[i])); } catch { tex[i] = null; } URL.revokeObjectURL(u); ready[i].go(); await new Promise(r => setTimeout(r)); } })();

  /* 從出片口拿出來：一開始只露出下面一截，邊放大邊抽出來 */
  const take = el(stage, 'canvas', 'env eb'); take.width = whole.width; take.height = whole.height; take.getContext('2d').drawImage(whole, 0, 0);
  bg.style.opacity = sh.style.opacity = 0; play('slide', .3);
  await anim(720, t => { const k = out(t); put(take, -39 * (1 - k), 267 * (1 - k), 0, mix(.47, 1, k)); take.style.clipPath = t < .5 ? `inset(${80 * (1 - io(t * 2))}% -40px -40px -40px)` : 'none'; bg.style.opacity = io(clamp((t - .25) / .75)); sh.style.opacity = io(clamp((t - .4) / .6)); });

  const bk = el(stage, 'img', 'env eb', IM.back);
  const ps = bag.list.map(() => { const c = document.createElement('canvas'); c.className = 'print'; c.width = 936; c.height = 1140; return c; });
  [...ps].reverse().forEach(c => stage.append(c)); ps[0].classList.add('top');
  const fr = el(stage, 'canvas', 'env ef'), s0 = el(stage, 'canvas', 'env'), sp = el(stage, 'canvas', '');
  const fp = printed(IM.front, bag.roll, N); fr.width = fp.width; fr.height = fp.height; fr.getContext('2d').drawImage(fp, 0, 0);
  const K = whole.width / 340; s0.width = whole.width; s0.height = whole.height; const g0 = s0.getContext('2d');
  sp.width = 1000; sp.height = 560; Object.assign(sp.style, { width: '500px', height: '280px', left: '-64px', top: '35px', filter: 'drop-shadow(2px 3px 2px #0006)' }); const g2 = sp.getContext('2d');
  /* 平常最多 5 張；還原合併過的可能更多 */
  const rot = ps.map((_, i) => [-1.3, 1.1, 2.6, -2.4, .4][i % 5]), ofs = ps.map((_, i) => [0, 3, -3, 2, -2][i % 5]);
  ps.forEach((p, i) => { P.paint(p, null, 0); p.style.zIndex = N - i; }); fr.style.zIndex = s0.style.zIndex = N + 5; sp.style.zIndex = N + 6;
  const lay = (py, ey, k) => { ps.forEach((p, i) => put(p, ofs[i] * k, py, rot[i] * k, mix(.98, 1, k))); put(bk, 0, ey); put(fr, 0, ey); }; lay(20, 0, 0);

  /* 撕下來的紙條：切成很多細條，沿著圓弧捲起來 */
  const ks = IM.strip.naturalWidth / 340;
  function strip() {
    sp.style.clipPath = `inset(-20px ${420 - tr}px -20px -20px)`; g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, 1000, 560); g2.setTransform(2, 0, 0, 2, 160, 360);
    const RR = 74, H = 60, s = 2, q = Math.round(tr * K); g0.clearRect(0, 0, s0.width, s0.height); if (q < s0.width) g0.drawImage(whole, q, 0, s0.width - q, 60 * K, q, 0, s0.width - q, 60 * K);
    for (let x = Math.ceil(tr / s) * s - s; x >= 0; x -= s) {
      const d = tr - x, a = Math.min(d / RR, 2.5), far = d > RR * 2.5 ? d - RR * 2.5 : 0, X = tr - Math.sin(a) * RR - Math.cos(2.5) * far, L = (1 - Math.cos(a)) * RR + Math.sin(2.5) * far, w = Math.abs(Math.cos(a)) * s + .9, z = 1 + L * .0011, Y = -L * .62 - (z - 1) * 20;
      g2.save(); g2.translate(X, Y); g2.scale(1, z); g2.drawImage(IM.strip, x * ks, 0, s * ks, H * ks, -w / 2, 0, w, H); g2.restore();
      const dk = a < 1.57 ? .44 * Math.sin(a) ** 2 : .30 - .24 * (a - 1.57); g2.globalCompositeOperation = 'source-atop'; g2.fillStyle = `rgba(38,24,12,${clamp(dk)})`; g2.fillRect(X - w / 2, Y - 1, w, H * z + 2); g2.globalCompositeOperation = 'source-over';
    }
  }
  strip(); take.remove(); st = 'tear'; hint.classList.add('on');

  async function open() {
    st = 'busy'; hint.classList.remove('on'); const t0 = tr;
    await anim(120, t => { tr = mix(t0, 340, t); strip(); });
    anim(620, t => { const k = inn(t); put(sp, k * 230, -k * 420 + Math.sin(t * 3) * -14, k * 38); sp.style.opacity = 1 - clamp((t - .6) / .4); }).then(() => sp.remove());
    await anim(260, () => { }); play('slide');
    await anim(1150, t => { const k = io(t); lay(mix(20, 0, k) - Math.sin(k * Math.PI) * 46, inn(clamp(t * 1.05)) * 900, clamp((t - .45) / .55)); sh.style.opacity = mix(1, .16, k); });
    bk.remove(); fr.remove(); s0.remove(); start();
  }
  const seen = new Set();
  /* 這一張開始浮現 */
  async function start() {
    const i = top; st = 'wait'; await ready[i]; if (!live) return;
    st = 'dev'; let t = 0, rate = 1, last = performance.now(); const c = ps[i]; dv = { skip() { rate = 14; } };
    if (tex[i] === null) { st = 'view'; seen.add(i); hint.textContent = T.photoBad; hint.classList.add('on'); return fin(); }
    (function k() { if (!live) return; const n = performance.now(); t = Math.min(1, t + (n - last) / DEVMS * rate); last = n; P.paint(c, tex[i], t); if (t < 1) return requestAnimationFrame(k); seen.add(i); st = 'view'; fin(); })();
  }
  function fin() { if (seen.size === N) { if (tex[top] !== null) hint.classList.remove('on'); keep.classList.add('on'); } else if (seen.size === 1 && tex[top] !== null) { hint.textContent = T.tapNext; hint.classList.add('on'); } }
  async function next() {
    if (N < 2) return; st = 'busy'; hint.classList.remove('on'); play('slide', .25); const o = top, p = ps[o];
    await anim(330, t => { const k = out(t); put(p, ofs[o] + k * 345, -k * 14, rot[o] + k * 7); });
    ps.forEach(q => { q.style.zIndex = +q.style.zIndex + 1; }); p.style.zIndex = 1; p.classList.remove('top'); top = (top + 1) % N; ps[top].classList.add('top');
    if (!seen.has(top)) start(); else st = 'view';
    await anim(330, t => { const k = 1 - io(t); put(p, ofs[o] + k * 345, -k * 14, rot[o] + k * 7); });
  }
  async function close(ok) {
    st = 'out'; keep.classList.remove('on');
    if (ok) { play('slide', .3); await anim(480, t => ps.forEach((p, i) => put(p, ofs[i], inn(t) * 900, rot[i] * (1 + 3 * t)))); }
    await anim(320, t => { root.style.opacity = 1 - t; });
    live = false; root.hidden = true; root.style.opacity = ''; root.textContent = ''; P.free(); onClose();
  }
  keep.onclick = async () => { if (st === 'out') return; st = 'out'; if (await onKeep(bag) === false) { st = 'view'; return; } close(true); };

  /* 手勢：從三角形往右撕；點一下 = 自動撕、加快、下一張 */
  let x0, y0, lx, ly, mv = false;
  const at = e => { const b = stage.getBoundingClientRect(), z = b.height / 806; return [(e.clientX - b.left) / z, (e.clientY - b.top) / z]; };
  root.onpointerdown = e => { if (e.target.closest('button') || x0 !== undefined) return; [x0, y0] = [lx, ly] = at(e); mv = false; try { root.setPointerCapture(e.pointerId); } catch { /* 沒關係 */ } grab = st === 'tear' && Math.abs(x0 - 16 - tr) < 100 && y0 > 150 && y0 < 350; };
  root.onpointermove = e => {
    if (x0 === undefined) return; const [x, y] = at(e); if (Math.hypot(x - x0, y - y0) > 6) mv = true; lx = x; ly = y;
    if (!mv || !grab || st !== 'tear') return; const X = x - 16; if (X > tr) { acc += X - tr; tr = Math.min(340, X); strip(); if (acc > 5) { acc = 0; play('tear'); } if (tr > 318) open(); }
  };
  root.onpointerup = root.onpointercancel = e => {
    if (x0 === undefined) return; x0 = undefined; if (mv || e.type !== 'pointerup') return;
    if (st === 'tear') { st = 'busy'; let n = 0; anim(900, t => { const o = tr; tr = Math.max(tr, io(t) * 325); strip(); if ((n += tr - o) > 7) { n = 0; play('tear'); } }).then(open); }
    else if (st === 'dev') dv.skip(); else if (st === 'view') next();
  };
  return { get state() { return { st, tr, top, seen: seen.size, N }; } };
}
