/* 日期規則：凌晨 4:00 換新的一天，前一天的照片早上 8:00 一起洗好。全部用手機當地時間。 */
export const PER_DAY = 5, NEW_DAY = 4, READY = 8;

const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/* 這個時間算哪一天的底片：4:00 前算前一天 */
export function rollOf(ms) {
  const d = new Date(ms);
  if (d.getHours() < NEW_DAY) d.setDate(d.getDate() - 1);
  return key(d);
}

/* 這張照片洗好的絕對時間。按快門時算一次存起來，之後換時區也不會變 */
export function readyAt(ms) {
  const [y, m, d] = rollOf(ms).split('-').map(Number);
  return new Date(y, m - 1, d + 1, READY).getTime();
}

/* 下一次換新底片的時間 */
export function nextRollAt(ms) {
  const [y, m, d] = rollOf(ms).split('-').map(Number);
  return new Date(y, m - 1, d + 1, NEW_DAY).getTime();
}

/* 洗好的時間離現在幾個日曆天：0 今天、1 明天 */
export function daysUntil(now, then) {
  const a = new Date(now), b = new Date(then);
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
}

/* 還沒拆的照片按底片分成一袋一袋，最早的在前面 */
export function bags(photos, now) {
  const m = new Map();
  for (const p of photos) if (!p.opened) (m.get(p.roll) || m.set(p.roll, []).get(p.roll)).push(p);
  return [...m].map(([roll, list]) => {
    list.sort((a, b) => a.at - b.at);
    const at = Math.max(...list.map(p => p.readyAt));
    return { roll, list, readyAt: at, ready: at <= now };
  }).sort((a, b) => a.readyAt - b.readyAt);
}

export const left = (photos, now) => Math.max(0, PER_DAY - photos.filter(p => p.roll === rollOf(now)).length);
