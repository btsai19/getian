/* 換時區：在台北按快門存下的時間，拿到別的時區看仍是同一個瞬間 */
import { rollOf, readyAt, bags } from '../js/day.js';
const at = Date.UTC(2026, 4, 10, 4, 0);            // 台北 5/10 12:00
const saved = Date.UTC(2026, 4, 11, 0, 0);         // 台北 5/11 08:00
const p = { at, roll: '2026-05-10', readyAt: saved, opened: false };
const ok = [!bags([p], saved - 1)[0].ready, bags([p], saved)[0].ready];
/* 飛到新時區後，同一天日期的底片又多拍一張：整袋等最晚那張洗好才一起給 */
const q = { at: at + 1, roll: '2026-05-10', readyAt: saved + 36e5 * 12, opened: false };
const b = bags([p, q], saved + 1);
ok.push(b.length === 1, !b[0].ready, readyAt(at) > at, /^2026-05-(09|10)$/.test(rollOf(at)));
print(ok.every(Boolean) ? `通過 ${new Date(at).toString().slice(16)}` : '✗ ' + ok);
if (!ok.every(Boolean)) quit(1);
