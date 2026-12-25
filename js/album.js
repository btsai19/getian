/* 相簿：印樣。每天一條底片，往下捲看以前；點一格放大，可以存、可以分享 */
import { T } from './text.js';
import { image } from './gl.js';
import { develop, FILMS } from './film.js';
import { digits } from './bag.js';
import { PER_DAY } from './day.js';
import { now } from './clock.js';
import * as store from './store.js';
import { play } from './sound.js';
import { makeFile, canShare, viaSheet, share, download } from './save.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, io = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (p, t, c, src) => { const e = document.createElement(t); if (c) e.className = c; if (src) { e.src = src.src; e.alt = ''; } p.append(e); return e; };
const anim = (ms, fn) => new Promise(r => { const t0 = performance.now(); (function k() { const t = clamp((performance.now() - t0) / (calm ? 1 : ms)); fn(t); t < 1 ? requestAnimationFrame(k) : r(); })(); });
const wait = ms => new Promise(r => setTimeout(r, ms));
/* 亂數跟著日期走，捲出去再捲回來會長得一樣 */
const dice = s => { let n = 7; for (const c of s) n = (n * 31 + c.charCodeAt(0)) % 2147483647; return () => (n = n * 16807 % 2147483647) / 2147483647; };

/* 白鉛筆字：自己畫的筆畫 */
const DG = { 0: [[.5, .02, .08, .3, .12, 1.15, .5, 1.36, .9, 1.1, .9, .25, .46, .03]], 1: [[.32, .25, .6, .02, .56, .7, .54, 1.36]], 2: [[.12, .32, .45, -.05, .92, .28, .6, .8, .1, 1.32], [.1, 1.32, .5, 1.27, .95, 1.31]], 3: [[.15, .12, .6, -.06, .9, .3, .4, .62], [.4, .62, 1.02, .7, .85, 1.25, .1, 1.3]], 4: [[.66, .02, .35, .5, .08, .92, .98, .88], [.72, .5, .7, .95, .66, 1.38]], 5: [[.88, .05, .25, .06], [.25, .06, .2, .35, .18, .6], [.18, .6, .95, .45, .95, 1.2, .1, 1.3]], 6: [[.75, .02, .2, .5, .05, 1.2, .5, 1.4, .95, 1.1, .6, .7, .15, .95]], 7: [[.08, .08, .5, .1, .92, .06, .6, .6, .38, 1.37]], 8: [[.8, .2, .4, -.12, .1, .35, .9, .85, .7, 1.38, .15, 1.3, .1, .95, .85, .4, .8, .18]], 9: [[.85, .35, .4, -.05, .1, .4, .45, .72, .87, .35, .8, .9, .62, 1.37]] };
function chalk(g, s, x, y, h, rnd) {
  const u = h / 1.38; g.save(); g.lineCap = g.lineJoin = 'round';
  for (const ch of s) {
    if (ch === '.') { g.fillStyle = 'rgba(236,232,222,.95)'; g.beginPath(); g.arc(x + u * .1, y + h - 1.2, 1.5, 0, 7); g.fill(); x += u * .42; continue; }
    for (const p of DG[ch]) for (let n = 0; n < 5; n++) {
      g.strokeStyle = 'rgba(236,232,222,.32)'; g.lineWidth = (.5 + rnd() * .75) * 1.25; g.beginPath(); const J = () => (rnd() - .5) * 1.1, q = [];
      for (let i = 0; i < p.length; i += 2) q.push([x + p[i] * u * .92 + J(), y + p[i + 1] * u + J()]);
      g.moveTo(...q[0]); for (let i = 1; i < q.length - 1; i++) g.quadraticCurveTo(...q[i], ...(i === q.length - 2 ? q[i + 1] : [(q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2])); if (q.length === 2) g.lineTo(...q[1]); g.stroke();
    }
    x += u * 1.16;
  }
  g.restore(); return x;
}

/* 一條底片，342×134 的座標；第 i 格在 (8+66.4i, 27)，60×75 */
const RW = 342, RH = 134, FX = i => 8 + i * 66.4, FY = 27;
function strip(g, day) {
  const roll = day?.roll || '', rnd = dice(roll || 'x');
  for (let i = 0; i < 620; i++) { g.fillStyle = `rgba(255,255,255,${rnd() * .035})`; g.fillRect(rnd() * RW, rnd() * RH, 1, 1); }
  if (day) {
    const [y, m, d] = roll.split('-').map(Number), x = chalk(g, `${y === new Date(now()).getFullYear() ? '' : y + '.'}${m}.${d}`, 11, 0, 15, rnd);
    g.fillStyle = '#d9d5cb'; g.font = '12px -apple-system,"PingFang TC","Noto Sans TC",sans-serif'; g.fillText(T.weekday(T.week[new Date(y, m - 1, d).getDay()]), x + 8, 13); g.textAlign = 'right'; g.fillText(T.films[day.list[0].film] || '', 331, 13); g.textAlign = 'left';
  }
  g.save(); g.translate(171, 68); g.rotate((rnd() - .5) * .012);
  const q = g.createLinearGradient(0, -48, 0, 48); q.addColorStop(0, '#1b1918'); q.addColorStop(.1, '#121110'); q.addColorStop(.9, '#121110'); q.addColorStop(1, '#1d1b19'); g.fillStyle = q; g.fillRect(-170, -47, 340, 95); g.strokeStyle = '#38342f'; g.lineWidth = .6; g.strokeRect(-169.7, -46.7, 339.4, 94.4);
  for (let i = 0; i < PER_DAY; i++) {
    const x = FX(i) - 171, Y = FY - 68; g.fillStyle = '#050505'; g.fillRect(x, Y, 60, 75); g.strokeStyle = '#2a2724'; g.lineWidth = .6; g.strokeRect(x + .3, Y + .3, 59.4, 74.4);
    g.fillStyle = g.strokeStyle = '#c98f4e'; digits(g, String(i + 1), x + 1, Y + 78, 7); g.beginPath(); g.moveTo(x + 9, Y + 79); g.lineTo(x + 13, Y + 81.5); g.lineTo(x + 9, Y + 84); g.fill(); g.globalAlpha = .55; g.fillRect(x + 30, Y + 79, .7, 5); g.fillRect(x + 33, Y + 79, 1.6, 5); g.fillRect(x + 36.4, Y + 79, .7, 5); g.globalAlpha = 1;
  }
  const at = g.getTransform(); g.restore(); return at;
}

let IM, SH;
async function preload() {
  if (!IM) { const ks = ['desk', 'paper', 'gloss', 'shade']; const l = await Promise.all(ks.map(k => image(`img/${k}.webp`))); IM = Object.fromEntries(ks.map((k, i) => [k, l[i]])); }
  /* 窗影換成「黑色＋透明度」，跟相乘的結果一樣，但是捲動時手機輕鬆很多 */
  if (!SH) { SH = document.createElement('canvas'); SH.width = 186; SH.height = 403; const g = SH.getContext('2d', { willReadFrequently: true }); g.drawImage(IM.shade, 0, 0, 186, 403); const d = g.getImageData(0, 0, 186, 403), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i + 3] = 255 - (p[i] + p[i + 1] + p[i + 2]) / 3; p[i] = p[i + 1] = p[i + 2] = 0; } g.putImageData(d, 0, 0); }
}
/* 一張實體照片：影像乘上紙的明暗，再加紙面反光。312×380 的座標 */
function onPaper(c, im) {
  const g = c.getContext('2d'); g.setTransform(c.width / 312, 0, 0, c.height / 380, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'copy'; g.drawImage(IM.paper, 0, 0, 312, 380);
  if (!im) return; g.imageSmoothingQuality = 'high'; g.globalCompositeOperation = 'multiply'; g.drawImage(im, 20, 20, 272, 340);
  g.save(); g.beginPath(); g.rect(20, 20, 272, 340); g.clip(); g.globalCompositeOperation = 'screen'; g.globalAlpha = .55; g.drawImage(IM.gloss, 0, 0, 312, 380); g.restore();
}
const decode = async (p, fn) => { const u = URL.createObjectURL(p.blob); try { return fn(await image(u)); } finally { URL.revokeObjectURL(u); } };

/* 小圖：第一次看的時候算好存起來。一次只算一張，手機才不會卡住 */
let line = Promise.resolve();
function thumb(p, want) {
  const job = async () => {
    if (!want()) return null;
    let b; try { b = await store.getThumb(p.id); } catch { /* 重算就好 */ }
    if (!b) {
      const s = document.createElement('canvas'); s.width = 240; s.height = 300; const g = s.getContext('2d'); g.imageSmoothingQuality = 'high';
      await decode(p, im => g.drawImage(develop(im, p), 0, 0, 240, 300)); b = await new Promise(r => s.toBlob(r, 'image/jpeg', .9)); await wait(0);
      store.putThumb(p.id, b).catch(() => { });
    }
    const u = URL.createObjectURL(b); try { return await image(u); } finally { URL.revokeObjectURL(u); }
  };
  const r = line.then(job); line = r.catch(() => { }); return r;
}

export async function openAlbum(root, { get, set, onClose }) {
  await preload(); const days = await store.album();
  root.textContent = ''; root.hidden = false; root.style.opacity = 0; let live = true;
  el(root, 'img', 'bg', IM.desk); const sc = el(root, 'div', 'scr'), sheet = el(sc, 'div', 'sheet'), sh = document.createElement('canvas'); sh.className = 'shadow'; sh.width = 186; sh.height = 403; sh.getContext('2d').drawImage(SH, 0, 0);
  const rows = new Map(), see = new IntersectionObserver(l => l.forEach(e => { const r = rows.get(e.target); e.isIntersecting ? r.paint() : r.drop(); }), { root: sc, rootMargin: '500px 0px' });
  const row = day => {
    const e = el(sheet, 'div', 'row'), c = el(e, 'canvas'), im = {}, r = { im, day, on: 0, hot: [] }; c.width = c.height = 0;
    r.paint = () => {
      if (r.on) return; const my = r.on = Math.random(), k = Math.min(3, devicePixelRatio || 1) * e.clientWidth / RW; c.width = Math.round(RW * k); c.height = Math.round(RH * k); const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); const at = strip(g, day);
      day?.list.forEach((p, i) => thumb(p, () => live && r.on === my).then(t => { if (!t || r.on !== my) return; im[i] = t; g.setTransform(at); g.imageSmoothingQuality = 'high'; const x = FX(p.no - 1) - 171, y = FY - 68; g.drawImage(t, x, y, 60, 75); g.strokeStyle = '#0009'; g.lineWidth = 1; g.strokeRect(x + .3, y + .3, 59.4, 74.4); r.n = (r.n || 0) + 1; }).catch(err => console.warn('thumb', err)));
    };
    r.drop = () => { if (!r.on) return; r.on = 0; r.n = 0; c.width = c.height = 0; for (const i in im) delete im[i]; };
    day?.list.forEach((p, i) => { const b = el(e, 'button', 'fr'); b.setAttribute('aria-label', T.aria.photo(day.roll.slice(5).replace('-', '.'), p.no)); b.style.left = `${FX(p.no - 1) / RW * 100}%`; b.onclick = () => { play('key'); zoom(root, r, i); }; r.hot[i] = b; });
    rows.set(e, r); see.observe(e);
  };
  days.forEach(row); if (!days.length) { row(null); el(sc, 'p', 'none').textContent = T.empty; }
  el(root, 'div', 'sheen'); root.append(sh);

  const foot = el(root, 'div', 'foot'), back = el(foot, 'button', 'pill on'), gear = el(foot, 'button', 'gear'); back.textContent = T.back; gear.setAttribute('aria-label', T.settings);
  gear.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 8h7M17 8h3M4 16h3M13 16h7"/><circle cx="14" cy="8" r="2.6"/><circle cx="10" cy="16" r="2.6"/></svg>';
  gear.onclick = () => { play('key'); settings(root, get, set, gear); };
  const close = async () => { if (!live) return; live = false; play('key'); await anim(260, t => { root.style.opacity = 1 - t; }); see.disconnect(); rows.forEach(r => r.drop()); root.hidden = true; root.style.opacity = ''; root.textContent = ''; onClose(); };
  back.onclick = close;
  play('slide', .2); await anim(360, t => { root.style.opacity = clamp(t * 1.6); sheet.style.transform = `translateY(${(1 - out(t)) * 46}px)`; }); sheet.style.transform = '';
  return { close, days, rows };
}

/* 放大：從印樣那一格拿起來，再點放回去；左右滑看同一天的其他張 */
function zoom(root, r, i) {
  const L = r.day.list, b = el(root, 'div', 'big'), dim = el(b, 'i'), bar = el(b, 'div', 'bar'), note = el(b, 'p', 'say'); note.setAttribute('role', 'status');
  b.tabIndex = 0; b.setAttribute('role', 'group'); b.setAttribute('aria-label', T.aria.big);
  let live = true, busy = true, x0 = null, dx = 0, c, noteT; const full = {}, files = {};
  const W = innerWidth, H = innerHeight, S = Math.min(W * .9 / 312, (H - 230) / 380, 1.5), X = W / 2, Y = (H - 66) / 2;
  const put = (e, x, y, a, s) => { e.style.transform = `translate(${x}px,${y}px) rotate(${a}deg) scale(${s})`; };
  const spot = k => { const q = r.hot[k].getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, s: q.width / 272 }; };
  const hide = (k, v) => r.hot[k].classList.toggle('out', v);
  const make = k => { const e = document.createElement('canvas'); e.className = 'pt'; e.width = 936; e.height = 1140; onPaper(e, full[k] || r.im[k]); b.insertBefore(e, bar); return e; };
  const at = (o, k) => { put(c, mix(o.x, X, k), mix(o.y, Y, k) - Math.sin(k * Math.PI) * 16, -.6 * k, mix(o.s, S, k)); dim.style.opacity = k * .72; };
  const say = (t, ms = 2600) => { note.textContent = t; note.classList.add('on'); clearTimeout(noteT); if (ms) noteT = setTimeout(() => note.classList.remove('on'), ms); };
  /* 先用小圖拿起來，停下來以後換成清楚的，再把隔壁幾張和存檔用的準備好 */
  const load = async k => { if (full[k] || !L[k]) return; full[k] = await decode(L[k], im => develop(im, L[k])); };
  const file = k => files[k] = files[k] || makeFile(L[k]).then(f => { files[k].f = f; return f; }).catch(e => { delete files[k]; throw e; });
  async function sharp() {
    const k = i, e = c; try { await load(k); } catch (err) { console.warn('photo', err); return say(T.photoBad, 0); }
    if (!live || e !== c) return; onPaper(e, full[k]); bar.classList.add('on');
    await wait(260); if (!live || k !== i || busy) return; file(k).catch(err => console.warn('file', err));
    for (const n of [k + 1, k - 1]) { await wait(120); if (!live || k !== i) return; await load(n).catch(() => { }); }
  }
  const close = async () => { if (busy) return; busy = true; live = false; play('slide', .12); bar.classList.remove('on'); note.classList.remove('on'); root.classList.remove('zoom'); const o = spot(i); await anim(340, t => at(o, 1 - io(t))); hide(i, false); b.remove(); r.hot[i].focus({ preventScroll: true }); };
  async function go(d) {
    const j = i + d, s = dx; busy = true; dx = 0;
    if (j < 0 || j >= L.length) { await anim(220, t => put(c, X + s * (1 - out(t)), Y, -.6, S)); busy = false; return; }
    const o = c, n = make(j), far = W * 1.1; hide(i, false); hide(j, true); note.classList.remove('on'); put(n, X + d * far, Y, 0, S); play('slide', .12);
    await anim(320, t => { const k = out(t); put(o, X + mix(s, -d * far, k), Y, -.6 - d * 4 * k, S); put(n, X + mix(d * far, 0, k), Y, mix(d * 4, 0, k) - .6, S); });
    o.remove(); c = n; i = j; busy = false; sharp();
  }
  /* 系統只允許「剛點下去」的時候打開分享，所以檔案先準備好，點了就馬上開 */
  const act = (k, fn) => { const e = el(bar, 'button', 'pill'); e.textContent = T[k]; e.onclick = async () => { if (busy || e.ariaBusy === 'true') return; play('key'); e.ariaBusy = 'true'; try { const p = files[i]; let f = p?.f; if (!f) { say(T.saving, 0); f = await file(i); } note.classList.remove('on'); await fn(f); } catch (err) { console.warn(k, err); say(T.shareFail); } e.ariaBusy = 'false'; }; return e; };
  const sheetOut = async f => { if (await share(f) === 'again') say(T.again); };
  act('save', async f => { if (viaSheet(f)) { say(T.saveIos, 6000); await sheetOut(f); } else { download(f); say(T.saved); } });
  if (canShare(new File([new Uint8Array(4)], 'a.jpg', { type: 'image/jpeg' }))) act('share', sheetOut);

  root.classList.add('zoom'); c = make(i); hide(i, true); const o = spot(i); at(o, 0); b.focus({ preventScroll: true }); anim(400, t => at(o, io(t))).then(() => { busy = false; sharp(); });
  b.onpointerdown = e => { if (e.target.closest('button') || x0 !== null) return; x0 = e.clientX; dx = 0; try { b.setPointerCapture(e.pointerId); } catch { /* 沒關係 */ } };
  b.onpointermove = e => { if (x0 === null || busy) return; dx = e.clientX - x0; put(c, X + dx, Y, -.6 + dx * .01, S); };
  b.onpointerup = () => { if (x0 === null) return; x0 = null; if (busy) return; Math.abs(dx) < 8 ? close() : go(Math.abs(dx) < 55 ? 99 : dx < 0 ? 1 : -1); };
  b.onpointercancel = () => { x0 = null; if (!busy) go(99); };
  b.onkeydown = e => { if (e.target !== b) { if (e.key === 'Escape') close(); return; } if (busy) return; dx = 0; if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); close(); } };
}

function settings(root, get, set, from) {
  const w = el(root, 'div', 'set'), box = el(w, 'div', 'box'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', T.settings); el(box, 'h2').textContent = T.settings;
  for (const k of ['sound', 'stamp']) {
    const r = el(box, 'label', 'line'), t = el(r, 'span'); el(t, 'b').textContent = T[k][0]; el(t, 'small').textContent = T[k][1];
    const s = el(r, 'button', 'sw'); s.setAttribute('role', 'switch'); s.setAttribute('aria-label', T[k][0]); s.setAttribute('aria-checked', get(k)); s.onclick = () => { const v = !get(k); set(k, v); s.setAttribute('aria-checked', v); play('key'); };
  }
  el(box, 'p').textContent = T.privacy; const ok = el(box, 'button', 'pill'); ok.textContent = T.done;
  const close = () => { play('key'); w.classList.remove('on'); setTimeout(() => { w.remove(); from.focus({ preventScroll: true }); }, calm ? 0 : 280); };
  ok.onclick = close; w.onclick = e => { if (e.target === w) close(); }; w.onkeydown = e => { if (e.key === 'Escape') close(); };
  void w.offsetWidth; w.classList.add('on'); ok.focus({ preventScroll: true });
}
