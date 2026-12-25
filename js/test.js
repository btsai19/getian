/* 測試面板：快轉時間。只在本機或網址加 ?test 時出現，資料跟平常的分開存 */
import { now, jump } from './clock.js';
import { nextRollAt, bags } from './day.js';
import { wipe } from './store.js';
export function panel({ S, refresh }) {
  const d = document.createElement('details'); d.id = 'test'; const s = document.createElement('summary'); d.append(s); document.body.append(d);
  window.__S = S;
  const clock = () => { const t = new Date(now()); s.textContent = `測試 ${t.getMonth() + 1}/${t.getDate()} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`; }; clock(); setInterval(clock, 500);
  const add = (t, fn) => { const b = document.createElement('button'); b.textContent = t; b.onclick = async () => { await fn(); clock(); refresh(); }; d.append(b); };
  add('快轉到下一袋洗好', () => { const b = bags(S.photos, now()).find(x => !x.ready); if (b) jump(b.readyAt + 1000); });
  add('快轉到換日前 10 秒', () => jump(nextRollAt(now()) - 1e4));
  add('快轉到新的一天', () => jump(nextRollAt(now()) + 1000));
  add('回到現在', () => jump(null));
  add('清空測試照片', () => wipe());
}
