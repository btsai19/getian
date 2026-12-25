import { rollOf, readyAt, nextRollAt, daysUntil, bags, left } from '../js/day.js';
let bad = 0, n = 0;
const eq = (name, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; print(`✗ ${name}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); } };
const T = (...a) => new Date(a[0], a[1] - 1, ...a.slice(2)).getTime();
const F = ms => { const d = new Date(ms); return [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()]; };

eq('3:59 算前一天', rollOf(T(2026, 5, 10, 3, 59, 59)), '2026-05-09');
eq('4:00 算新的一天', rollOf(T(2026, 5, 10, 4, 0, 0)), '2026-05-10');
eq('半夜 1 點拍，當天 8 點好', F(readyAt(T(2026, 5, 10, 1))), [2026, 5, 10, 8, 0]);
eq('3:59 拍，當天 8 點好', F(readyAt(T(2026, 5, 10, 3, 59))), [2026, 5, 10, 8, 0]);
eq('4:00 拍，隔天 8 點好', F(readyAt(T(2026, 5, 10, 4))), [2026, 5, 11, 8, 0]);
eq('晚上拍，隔天 8 點好', F(readyAt(T(2026, 5, 10, 23, 59))), [2026, 5, 11, 8, 0]);
eq('跨月', [rollOf(T(2026, 5, 1, 2)), F(readyAt(T(2026, 4, 30, 12)))], ['2026-04-30', [2026, 5, 1, 8, 0]]);
eq('跨年', [rollOf(T(2027, 1, 1, 3, 59)), F(readyAt(T(2026, 12, 31, 20))), F(readyAt(T(2027, 1, 1, 0, 5)))], ['2026-12-31', [2027, 1, 1, 8, 0], [2027, 1, 1, 8, 0]]);
eq('閏年 2/28', F(readyAt(T(2028, 2, 28, 12))), [2028, 2, 29, 8, 0]);
eq('換底片時間', [F(nextRollAt(T(2026, 5, 10, 3, 59))), F(nextRollAt(T(2026, 5, 10, 4)))], [[2026, 5, 10, 4, 0], [2026, 5, 11, 4, 0]]);
eq('今天／明天', [daysUntil(T(2026, 5, 10, 1), T(2026, 5, 10, 8)), daysUntil(T(2026, 5, 10, 23), T(2026, 5, 11, 8)), daysUntil(T(2026, 12, 31, 23), T(2027, 1, 1, 8))], [0, 1, 1]);
/* 日光節約時間切換的兩天（紐約 2026-03-08、2026-11-01），洗好仍是當地早上 8 點 */
eq('換日光節約', [F(readyAt(T(2026, 3, 7, 12))), F(readyAt(T(2026, 10, 31, 12)))], [[2026, 3, 8, 8, 0], [2026, 11, 1, 8, 0]]);
eq('日光節約當天的 4 點界線', [rollOf(T(2026, 3, 8, 3, 59)), rollOf(T(2026, 3, 8, 4)), rollOf(T(2026, 11, 1, 3, 59)), rollOf(T(2026, 11, 1, 4))], ['2026-03-07', '2026-03-08', '2026-10-31', '2026-11-01']);

const P = (at, opened) => ({ at, roll: rollOf(at), readyAt: readyAt(at), opened: !!opened });
const ps = [P(T(2026, 5, 10, 12)), P(T(2026, 5, 9, 12)), P(T(2026, 5, 9, 9)), P(T(2026, 5, 8, 9), 1), P(T(2026, 5, 11, 1))];
eq('7:59 只有前天那袋好', bags(ps, T(2026, 5, 11, 7, 59)).map(b => [b.roll, b.list.length, b.ready]), [['2026-05-09', 2, true], ['2026-05-10', 2, false]]);
eq('8:00 兩袋都好', bags(ps, T(2026, 5, 11, 8)).map(b => b.ready), [true, true]);
eq('袋子裡照拍的順序', bags(ps, 0)[0].list.map(p => F(p.at)[3]), [9, 12]);
eq('剩幾張', [left(ps, T(2026, 5, 11, 3, 59)), left(ps, T(2026, 5, 11, 4)), left(Array(7).fill(P(T(2026, 5, 10, 5))), T(2026, 5, 10, 6))], [3, 5, 0]);
print(`${n - bad}/${n} 通過`);
if (bad) quit(1);
