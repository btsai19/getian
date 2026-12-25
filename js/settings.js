/* 設定：聲音、日期戳、備份和還原、加到主畫面 */
import { T } from './text.js';
import * as store from './store.js';
import { play } from './sound.js';
import { now } from './clock.js';
import { makeBackup, restore } from './backup.js';
import { viaSheet, share, download } from './save.js';
import { openGuide, standalone } from './guide.js';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (p, t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; p.append(e); return e; };

/* onRestore：有照片加回來了，相簿要重畫 */
export function openSettings(root, { get, set, from, onRestore }) {
  const w = el(root, 'div', 'set'), box = el(w, 'div', 'box'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', T.settings);
  let busy = false;
  const close = () => { if (busy) return; play('key'); w.classList.remove('on'); setTimeout(() => { w.remove(); from.focus({ preventScroll: true }); }, calm ? 0 : 280); };
  const words = (r, [a, b]) => { const t = el(r, 'span'); el(t, 'b', '', a); return el(t, 'small', '', b); };
  function main() {
    box.textContent = ''; el(box, 'h2', '', T.settings);
    for (const k of ['sound', 'stamp']) {
      const r = el(box, 'label', 'line'); words(r, T[k]);
      const s = el(r, 'button', 'sw'); s.setAttribute('role', 'switch'); s.setAttribute('aria-label', T[k][0]); s.setAttribute('aria-checked', get(k)); s.onclick = () => { const v = !get(k); set(k, v); s.setAttribute('aria-checked', v); play('key'); };
    }
    const go = (t, fn) => { const r = el(box, 'button', 'line go'), s = words(r, t); el(r, 'i'); r.onclick = () => { play('key'); fn(); }; return s; };
    const sub = go([T.backup.title, T.backup.never], backup); last().then(t => { sub.textContent = t; });
    if (!standalone) go(T.guide.line, () => openGuide(document.querySelector('#guide')));
    el(box, 'p', '', T.privacy); const ok = el(box, 'button', 'pill', T.done); ok.onclick = close; ok.focus({ preventScroll: true });
  }
  async function last() {
    try { const [b, n] = await Promise.all([store.getMeta('backup'), store.count()]); if (!b) return T.backup.never; const d = new Date(b.at); return T.backup.last(`${d.getMonth() + 1}.${d.getDate()}`, Math.max(0, n - b.n)); } catch { return T.backup.never; }
  }
  function backup() {
    box.textContent = ''; el(box, 'h2', '', T.backup.title); el(box, 'p', 'first', T.backup.what);
    const say = el(box, 'p', 'state'); say.setAttribute('role', 'status'); last().then(t => { say.textContent = say.textContent || t; });
    const mk = el(box, 'button', 'pill', T.backup.make), rs = el(box, 'button', 'ghost', T.backup.restore), bk = el(box, 'button', 'ghost', T.backup.back), pick = el(box, 'input'); pick.type = 'file'; pick.accept = '.zip,application/zip'; pick.hidden = true;
    const lock = v => { busy = v; for (const b of [mk, rs, bk]) b.disabled = v; };
    let done = null;
    mk.onclick = async () => {
      play('key');
      if (!done) {
        lock(true); try { const r = await makeBackup((i, n) => { mk.textContent = T.backup.busy(i, n); }); if (r.count) { done = r; mk.textContent = T.backup.out(Math.max(1, Math.round(r.file.size / 1048576))); say.textContent = T.backup.ready(r.count); } else { mk.textContent = T.backup.make; say.textContent = T.backup.none; } }
        catch (e) { console.warn('backup', e); mk.textContent = T.backup.make; say.textContent = T.backup.fail; }
        return lock(false);
      }
      /* 整理好以後再點一次才交出去：系統規定要「剛點下去」才能打開分享 */
      lock(true); let ok = false;
      try { if (viaSheet(done.file)) { say.textContent = T.backup.ios; const r = await share(done.file); ok = r === 'ok'; say.textContent = r === 'again' ? T.again : ok ? T.backup.sent(done.count) : T.backup.ready(done.count); } else { download(done.file); ok = true; say.textContent = T.backup.sent(done.count); } } catch (e) { console.warn('backup out', e); say.textContent = T.backup.fail; }
      if (ok) { store.setMeta('backup', { at: now(), n: done.count }).catch(() => { }); done = null; mk.textContent = T.backup.make; } lock(false);
    };
    rs.onclick = () => { play('key'); pick.click(); };
    pick.onchange = async () => {
      const f = pick.files[0]; pick.value = ''; if (!f) return; lock(true);
      try { const r = await restore(f, (i, n) => { rs.textContent = T.backup.busy(i, n); }); say.textContent = T.backup.result(r); done = null; mk.textContent = T.backup.make; if (r.added) await onRestore(); }
      catch (e) { console.warn('restore', e); say.textContent = e.message === 'not ours' ? T.backup.notOurs : T.backup.readFail; }
      rs.textContent = T.backup.restore; lock(false);
    };
    bk.onclick = () => { play('key'); main(); }; mk.focus({ preventScroll: true });
  }
  w.onclick = e => { if (e.target === w) close(); }; w.onkeydown = e => { if (e.key === 'Escape') close(); };
  main(); void w.offsetWidth; w.classList.add('on');
}
