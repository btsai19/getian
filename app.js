import { T } from './js/text.js';
import { PER_DAY, rollOf, readyAt, daysUntil, bags, left } from './js/day.js';
import { now, TEST, LOCAL } from './js/clock.js';
import * as store from './js/store.js';
import { Camera, toJpeg } from './js/camera.js';
import { play, buzz, setSound } from './js/sound.js';
import { image } from './js/gl.js';
import { printed } from './js/bag.js';
import { preload, openBag } from './js/pickup.js';
import { openBath } from './js/bath.js';
import { openAlbum } from './js/album.js';
import { ORDER } from './js/film.js';
import { stampText } from './js/stamp.js';
import { opening as unfold } from './js/opening.js';
import { ios, standalone, inApp, openGuide } from './js/guide.js';

const $ = (s, r = document) => r.querySelector(s), R = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const C = x => Math.max(0, Math.min(1, x)), ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, io = t => t * t * (3 - 2 * t);

/* ---- 版面：整台相機放進安全範圍，不被瀏海和底部橫條擋到 ---- */
function fit() {
  const b = $('#safe').getBoundingClientRect(), z = Math.min(b.width / 372, b.height / 806);
  R.style.setProperty('--z', z); R.style.setProperty('--x', `${b.left + (b.width - 372 * z) / 2}px`); R.style.setProperty('--y', `${b.top + (b.height - 806 * z) / 2}px`);
}
addEventListener('resize', fit); fit();
$('#turn').textContent = T.rotate;

/* 電腦打開只顯示說明 */
const phone = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) <= 600;
if (!phone && !TEST) {
  const g = $('#gate'); g.innerHTML = '<img src="img/icon-192.png" alt=""><h1></h1><p></p><code></code>';
  $('h1', g).textContent = T.desk[0]; $('p', g).textContent = T.desk[1]; $('code', g).textContent = location.host + location.pathname; g.hidden = false;
} else main();

async function main() {
  const flag = (k, v) => { try { if (v === undefined) return localStorage.getItem('getian.' + k); localStorage.setItem('getian.' + k, v); } catch { return null; } };
  /* ---- 機身上的零件 ---- */
  const P = { sh: [186, 638], wh: [306, 638], ct: [66, 638], fl: [66, 552], fz: [306, 552], al: [306, 750], fm: [186, 547] }, HAND = 11, PITCH = 8.8;
  const cam = $('#cam'), stage = $('.stage', cam), body = $('.body', cam), slot = $('.slot', cam), msg = $('.msg', cam), note = $('.note', cam), dark = $('.dark', cam), dim = $('.blind', cam), video = $('video', cam);
  const parts = { shut: [P.sh, 150, 150], wheel: [P.wh, 52, 112], count: [P.ct, 60, 72], film: [P.fm, 72, 34], flip: [P.fl, 44, 44, 'key'], flash: [P.fz, 44, 44, 'key'], album: [P.al, 44, 44, 'key'] };
  const box = (e, p, w, h) => Object.assign(e.style, { left: `${p[0] - w / 2}px`, top: `${p[1] - h / 2}px`, width: `${w}px`, height: `${h}px` });
  const I = {}, G = {};
  for (const [k, [p, w, h, c]] of Object.entries(parts)) { const e = document.createElement('canvas'); e.width = w * 3; e.height = h * 3; e.className = `sp ${c || ''}`; box(e, p, w, h); body.insertBefore(e, slot); G[k] = e.getContext('2d'); }
  const B = {}; for (const [k, p, w, h, c] of [['shutter', P.sh, 122, 122, 'drag'], ['wheel', P.wh, 72, 128, 'r drag'], ['film', P.fm, 92, 44, 'r'], ['flip', P.fl, 54, 54, ''], ['flash', P.fz, 54, 54, ''], ['album', P.al, 56, 54, ''], ['slot', [147, 772], 206, 66, 'r']]) { const e = document.createElement('button'); e.className = `hit ${c}`; e.setAttribute('aria-label', T.aria[k]); box(e, p, w, h); stage.append(e); B[k] = e; }
  const fr = (k, i) => { const c = G[k].canvas; G[k].drawImage(I[k], 0, i * c.height, c.width, c.height, 0, 0, c.width, c.height); };
  const mod = (a, n) => ((a % n) + n) % n, dW = a => fr('wheel', Math.floor(mod(a, 1) * 10)), dF = f => fr('film', mod(Math.round(f * 6), 18));
  const dC = c => fr('count', Math.max(0, Math.min(30, Math.round((PER_DAY - c) * 6))));
  cam.hidden = false;
  /* 開場：24 小時內第一次打開播長版，其他播短版 */
  const seen = +flag('open') || 0, long = !(now() - seen < 864e5 && now() >= seen); if (long) flag('open', now());
  const intro = unfold($('.vf', cam), video, { long, live: () => C1.live, skip: () => msg.classList.contains('on') && msg.dataset.k !== 'open' + T.opening + ',', shade: () => need() ? .62 : 0 });
  await Promise.all([...Object.keys(parts).map(async k => { I[k] = await image(`img/${k}.webp`); }), $('.shell').decode?.().catch(() => { })]);
  ['shut', 'flip', 'flash', 'album', 'film'].forEach(k => fr(k, 0)); dW(0);

  intro.play();

  /* ---- 狀態 ---- */
  const S = { photos: [], roll: '', n: PER_DAY, wound: HAND, busy: false, front: false, flash: false, scene: 'cam', bag: '', asked: false, loaded: false, film: ORDER[0], sound: true, stamp: false };
  const need = () => S.wound < HAND;
  let noteT; const tell = t => { note.textContent = t; note.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => note.classList.remove('on'), 1900); };
  const panel = (k, a, fn, fn2) => {
    if (!a) { msg.classList.remove('on'); msg.dataset.k = ''; return; }
    const id = k + a.join(); if (msg.dataset.k === id) return; msg.dataset.k = id; msg.textContent = '';
    const b = document.createElement('b'), s = document.createElement('span'); b.textContent = a[0]; s.textContent = a[1]; msg.append(b, s);
    if (a[2]) { const x = document.createElement('button'); x.textContent = a[2]; x.onclick = fn; msg.append(x); }
    if (a[3]) { const x = document.createElement('button'); x.className = 'soft'; x.textContent = a[3]; x.onclick = fn2; msg.append(x); }
    msg.classList.add('on');
  };
  const dayWord = at => T.day(daysUntil(now(), at));

  /* ---- 相機開關 ---- */
  const C1 = new Camera(video, () => S.scene === 'cam' && !document.hidden && startCam());
  let trouble = null, opening = false;
  const torchUi = () => { $('.noflash').hidden = flag('torch') === '1'; B.flash.hidden = G.flash.canvas.hidden = flag('torch') !== '1'; };
  const setFlash = v => { S.flash = v; G.flash.canvas.classList.toggle('on', v); };
  async function startCam() {
    trouble = null; opening = true; screenState();
    try {
      if (!await C1.start(S.front)) return;
      opening = false; flag('allowed', '1'); if (!S.front) flag('torch', C1.hasTorch ? '1' : '0'); video.classList.toggle('front', S.front); torchUi();
    } catch (e) {
      opening = false; C1.stop(); console.warn('camera', e.name, e.message);
      trouble = { NotAllowedError: ios ? T.denied.ios : T.denied.other, SecurityError: ios ? T.denied.ios : T.denied.other, NotFoundError: T.noCam, OverconstrainedError: T.noCam, Insecure: T.insecure }[e.name] || T.busyCam;
      if (e.name === 'NotAllowedError') flag('allowed', '0');
    }
    screenState();
  }
  const guide = () => { play('key'); cam.inert = true; openGuide($('#guide'), () => { cam.inert = false; }); };
  const copy = async () => { play('key'); const u = location.origin + location.pathname; let t = T.copied; try { await navigator.clipboard.writeText(u); } catch { t = u.replace('https://', ''); } tell(t); };
  /* 觀景窗現在該顯示什麼 */
  function screenState() {
    if (S.scene !== 'cam') return;
    if (!S.loaded) return;
    if (S.n === 0 && !need()) { const mine = S.photos.filter(p => p.roll === S.roll); C1.stop(); opening = false; const t = T.end(dayWord(mine.length ? Math.max(...mine.map(p => p.readyAt)) : readyAt(now()))); return standalone || inApp ? panel('end', t) : panel('end', [...t, T.guide.open], guide); }
    if (S.fail) return panel('fail', T.saveFail, () => { S.fail = false; screenState(); });
    if (trouble) return panel('bad', trouble, startCam);
    if (!S.asked) {
      const go = () => { S.asked = true; startCam(); };
      if (inApp) return panel('ask', T.inApp(ios), copy, go);
      return ios && !standalone ? panel('ask', T.installFirst, guide, go) : panel('ask', T.allow, go);
    }
    if (opening) return panel('open', [T.opening, '']);
    if (!C1.stream && !document.hidden) return startCam();
    panel();
  }

  /* ---- 讀資料、換日、紙袋 ---- */
  let whole;
  async function showBag() {
    const b = bags(S.photos, now()).find(x => x.ready), id = b ? `${b.roll}/${b.list.length}` : '';
    if (id === S.bag) return; S.bag = id;
    if (!b) { slot.classList.remove('on'); slot.textContent = ''; return; }
    whole = whole || (await preload()).whole; const c = printed(whole, b.roll, b.list.length); slot.textContent = ''; slot.append(c); void c.offsetWidth; requestAnimationFrame(() => slot.classList.add('on'));
  }
  async function refresh(force) {
    const roll = rollOf(now());
    if (force || roll !== S.roll) {
      let list, un; try { list = await store.current(roll); un = await store.getMeta('unwound'); } catch (e) { console.warn(e); S.loaded = true; return panel('load', T.loadFail, () => refresh(true)); }
      const changed = S.roll && roll !== S.roll;
      /* 今天開拍了就用今天那款，還沒拍就用上次選的 */
      const mine = list.find(p => p.roll === roll); if (mine) S.film = mine.film; else S.film = S.pickFilm || S.film; filmUi();
      S.photos = list; S.roll = roll; S.loaded = true; S.n = left(list, now()); S.wound = un === roll ? 0 : HAND;
      dC(S.n + (need() ? 1 : 0)); dim.style.opacity = need() ? .62 : 0; if (changed) play('done');
      B.shutter.setAttribute('aria-label', `${T.aria.shutter}，${T.aria.count(S.n)}`);
    }
    await showBag(); screenState();
  }
  const tick = () => { if (!document.hidden && S.scene === 'cam' && !S.busy && !held) refresh(); };
  setInterval(tick, 2000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { C1.stop(); setFlash(false); } else if (S.scene === 'cam') tick(); });
  addEventListener('pagehide', () => C1.stop());

  /* ---- 快門：手指放開才拍，滑開就取消 ---- */
  let p = 0, to = 0, raf = 0, held = false;
  const press = x => { to = x; cancelAnimationFrame(raf); (function t() { p += (to - p) * (to > p ? .75 : .34); if (Math.abs(to - p) < .02) p = to; fr('shut', Math.round(p * 4)); if (p !== to) raf = requestAnimationFrame(t); })(); };
  const inside = e => { const b = B.shutter.getBoundingClientRect(); return Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < b.width * .62; };
  const depth = () => need() || S.busy || !S.n || !C1.live ? .3 : 1;
  B.shutter.onpointerdown = e => { intro.end(140); held = true; try { B.shutter.setPointerCapture(e.pointerId); } catch { /* 沒關係 */ } press(depth()); };
  B.shutter.onpointermove = e => { if (held) { const d = inside(e) ? depth() : 0; if (d !== to) press(d); } };
  B.shutter.onpointerup = e => { if (!held) return; held = false; press(0); if (inside(e)) shoot(); };
  B.shutter.onpointercancel = () => { held = false; press(0); };
  B.shutter.onclick = e => { if (!e.detail) { press(depth()); setTimeout(() => press(0), 110); shoot(); } };

  async function shoot() {
    if (S.busy || !S.loaded) return;
    if (rollOf(now()) !== S.roll) { await refresh(); if (S.busy) return; }
    if (need()) { play('stuck'); nudge(); return tell(T.windFirst); }
    if (!S.n) return play('stuck');
    if (!C1.live) { play('stuck'); return msg.classList.contains('on') || tell(T.camWait); }
    S.busy = true; let photo, lift;
    try {
      if (S.flash && !S.front) { await C1.torch(true); await new Promise(r => setTimeout(r, 300)); }
      const at = now(), frame = C1.grab(); if (S.flash) C1.torch(false);
      play('shot'); buzz(16); dark.style.opacity = 1;
      /* 固定黑 0.2 秒就打開；存檔在後面跑，存好之前轉輪撥不動 */
      lift = setTimeout(() => { dim.style.opacity = .62; dark.style.opacity = 0; dark.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120 }); }, 200);
      if (!calm) body.animate([{ translate: '0 0' }, { translate: '0 1.5px', offset: .3 }, { translate: '0 -.6px', offset: .65 }, { translate: '0 0' }], { duration: 130 });
      const roll = rollOf(at), blob = await toJpeg(frame);
      photo = await store.addPhoto({ roll, no: PER_DAY - S.n + 1, at, readyAt: readyAt(at), film: S.film, seed: Math.random() * 1000, leak: Math.random() < 1 / 20, front: S.front, stamp: S.stamp ? stampText(at) : '', opened: 0, blob });
    } catch (e) { console.warn('save', e); if (S.flash) C1.torch(false); clearTimeout(lift); dark.style.opacity = dim.style.opacity = 0; S.busy = false; S.fail = true; return screenState(); }
    /* 確定存好了才扣張數 */
    S.photos.push(photo); S.n--; S.wound = 0;
    B.shutter.setAttribute('aria-label', `${T.aria.shutter}，${T.aria.count(S.n)}`);
    S.busy = false; navigator.storage?.persist?.().catch(() => { });
  }

  /* ---- 過片：只能往下，每一齒一聲 ---- */
  function wind(a) {
    if (!need() || S.busy) return; const w0 = S.wound; S.wound = Math.min(HAND, w0 + a); dW(S.wound);
    const k = S.wound / HAND; dim.style.opacity = .62 * (1 - k * k); dC(S.n + 1 - ease(C((k - .35) / .65)));
    if (!need()) { play('done'); buzz(22); store.setMeta('unwound', '').catch(() => { }); screenState(); }
    else if (Math.floor(S.wound) > Math.floor(w0)) { play('tooth'); buzz(6); }
  }
  function nudge() { const t0 = performance.now(); (function t() { const k = C((performance.now() - t0) / 260); if (!wy) dW(S.wound + Math.sin(k * Math.PI) * .8); if (k < 1) requestAnimationFrame(t); })(); }
  let wy = null; const W = B.wheel;
  W.onpointerdown = e => { wy = e.clientY; try { W.setPointerCapture(e.pointerId); } catch { /* 沒關係 */ } };
  W.onpointermove = e => { if (wy === null) return; const z = stage.getBoundingClientRect().height / 806, d = (e.clientY - wy) / z / PITCH; wy = e.clientY; if (d > 0) wind(d); };
  W.onpointerup = W.onpointercancel = () => { wy = null; if (need()) wind(Math.ceil(S.wound) - S.wound); };
  W.onkeydown = e => { if (['ArrowDown', 'Enter', ' '].includes(e.key)) { e.preventDefault(); wind(1); } };

  /* ---- 小鍵 ---- */
  const key = (k, fn) => { const e = B[k], up = () => { fr(k, 1); setTimeout(() => fr(k, 0), 50); }; e.onpointerdown = () => fr(k, 2); ['pointerup', 'pointerleave', 'pointercancel'].forEach(x => e.addEventListener(x, up)); e.onclick = () => { play('key'); fn(); }; };
  key('flip', async () => { if (S.busy || !C1.live) return; S.busy = true; setFlash(false); dark.style.opacity = 1; S.front = !S.front; await startCam(); dark.style.opacity = 0; dark.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180 }); S.busy = false; });
  key('flash', () => { if (S.front) return tell(T.noFlash); setFlash(!S.flash); tell(T.flash(S.flash)); });
  key('album', async () => {
    if (S.busy || S.scene !== 'cam' || !S.loaded) return; leave('album'); cam.inert = true;
    try { S.album = await openAlbum($('#album'), { get: k => S[k], set: (k, v) => { S[k] = v; if (k === 'sound') setSound(v); store.setMeta(k, v).catch(e => console.warn(e)); }, onClose: home }); } catch (e) { console.warn('album', e); $('#album').hidden = true; home(); tell(T.loadFail[0]); }
  });
  /* 底片窗：第一張之前可以換，開拍後鎖住 */
  let rolling = false; const filmUi = () => { if (!rolling) dF(ORDER.indexOf(S.film)); B.film.setAttribute('aria-label', T.film(T.films[S.film])); };
  B.film.onclick = () => {
    if (rolling || S.busy || !S.loaded) return; rolling = true; const lock = S.n < PER_DAY, f0 = ORDER.indexOf(S.film), t0 = performance.now();
    if (lock) { play('stuck'); tell(T.filmLocked(T.films[S.film])); } else { play('key'); S.film = S.pickFilm = ORDER[(f0 + 1) % 3]; tell(T.film(T.films[S.film])); store.setMeta('film', S.film).catch(e => console.warn(e)); }
    (function t() { const k = C((performance.now() - t0) / (lock ? 240 : 380)); dF(lock ? f0 + Math.sin(k * Math.PI) * .2 : f0 + io(k)); if (k < 1) requestAnimationFrame(t); else { rolling = false; filmUi(); } })();
  };

  /* ---- 出片口：洗好了就拿紙袋，還沒好就進暗房 ---- */
  const leave = s => { intro.end(0); S.scene = s; C1.stop(); setFlash(false); panel(); }, home = () => { S.scene = 'cam'; S.bag = null; cam.inert = false; refresh(true); };
  B.slot.onclick = async () => {
    if (S.busy || S.scene !== 'cam' || !S.loaded) return; const all = bags(S.photos, now()), b = all.find(x => x.ready);
    if (b) {
      leave('pick'); cam.inert = true; slot.classList.remove('on'); slot.textContent = '';
      try { S.pick = await openBag($('#pick'), b, { onKeep: async () => { try { await store.markOpened(b.list.map(x => x.id)); } catch (e) { console.warn(e); return false; } }, onClose: home }); } catch (e) { console.warn('pickup', e); $('#pick').hidden = true; home(); }
      return;
    }
    if (!all.length) { play('stuck'); return tell(T.noneInBath); }
    const n = all.reduce((a, x) => a + x.list.length, 0), at = Math.min(...all.map(x => x.readyAt));
    leave('bath'); cam.inert = true; play('key');
    try { await openBath($('#bath'), () => at <= now() ? [T.bathDone, ''] : [T.bath(n), T.bathReady(dayWord(at))], home); } catch (e) { console.warn('bath', e); $('#bath').hidden = true; home(); }
  };

  torchUi(); S.asked = flag('allowed') === '1';
  try { const [f, s, d] = await Promise.all(['film', 'sound', 'stamp'].map(store.getMeta)); if (ORDER.includes(f)) S.pickFilm = f; S.sound = s !== false; S.stamp = d === true; setSound(S.sound); } catch (e) { console.warn(e); }
  await refresh(true);
  if (TEST) (await import('./js/test.js')).panel({ S, refresh: () => refresh(true) });
  if ('serviceWorker' in navigator && !LOCAL) navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e));
  window.READY = true;
}
