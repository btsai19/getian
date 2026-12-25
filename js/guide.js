/* 加到主畫面的教學。iPhone 和 Android 步驟不一樣；能直接安裝的就給安裝鈕 */
import { T } from './text.js';
import { play } from './sound.js';
const ua = navigator.userAgent;
export const ios = /iPhone|iPad|iPod/.test(ua);
export const standalone = navigator.standalone === true || matchMedia('(display-mode:standalone)').matches;
/* LINE、IG 這類 app 裡面打開的網頁，不能加到主畫面，相機也常常不能用 */
export const inApp = /\bLine\/|FBAN|FBAV|Instagram|MicroMessenger/.test(ua);
let ask = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
addEventListener('appinstalled', () => { ask = null; });

const S = p => `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICON = {
  share: S('<path d="M12 15V3.5M8 7l4-3.8L16 7M8.5 10.5H6.8A1.8 1.8 0 0 0 5 12.3V18.7a1.8 1.8 0 0 0 1.8 1.8h10.4a1.8 1.8 0 0 0 1.8-1.8V12.3a1.8 1.8 0 0 0-1.8-1.8h-1.7"/>'),
  more: S('<g fill="currentColor" stroke="none"><circle cx="12" cy="5.5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="18.5" r="1.7"/></g>'),
  add: S('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.2v7.6M8.2 12h7.6"/>'),
  app: '<img src="img/icon-192.png" alt="">',
};
export function openGuide(root, onClose = () => { }) {
  const from = document.activeElement; root.textContent = ''; root.hidden = false;
  const el = (p, t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; p.append(e); return e; };
  const box = el(root, 'div', 'inner'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', T.guide.title);
  el(box, 'h2', '', T.guide.title); el(box, 'p', 'why', ios ? T.guide.whyIos : T.guide.why);
  const list = el(box, 'ol'), direct = !ios && ask;
  if (!direct) for (const [k, a, b] of ios ? T.guide.ios : T.guide.android) { const li = el(list, 'li'), i = el(li, 'i', k === 'app' ? 'app' : ''); i.innerHTML = ICON[k]; const t = el(li, 'span'); el(t, 'b', '', a); if (b) el(t, 'small', '', b); }
  else list.remove();
  const close = () => { play('key'); root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 }).onfinish = () => { root.hidden = true; root.textContent = ''; from?.focus?.({ preventScroll: true }); onClose(); }; };
  if (direct) { const b = el(box, 'button', 'pill', T.guide.install); b.onclick = async () => { play('key'); const e = ask; ask = null; try { e.prompt(); await e.userChoice; } catch (x) { console.warn('install', x); } close(); }; }
  const ok = el(box, 'button', direct ? 'ghost' : 'pill', direct ? T.guide.later : T.guide.ok); ok.onclick = close; root.onkeydown = e => { if (e.key === 'Escape') close(); };
  root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240 }); ok.focus({ preventScroll: true });
}
