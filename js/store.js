/* 資料層：照片和設定都在這支手機的 IndexedDB。其他檔案不直接碰資料庫。
   照片：{ id, roll, no, at, readyAt, film, seed, leak, front, stamp, opened: 0|1, blob（原始影像 JPEG） } */
import { TEST } from './clock.js';
const NAME = TEST ? 'getian-test' : 'getian';
let db;

const done = tx => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error || new Error('write failed')); });
const get = rq => new Promise((ok, no) => { rq.onsuccess = () => ok(rq.result); rq.onerror = () => no(rq.error); });
const write = (...s) => { try { return db.transaction(s, 'readwrite', { durability: 'strict' }); } catch (e) { if (e.name === 'TypeError') return db.transaction(s, 'readwrite'); throw e; } };

export async function open() {
  if (db) return;
  const rq = indexedDB.open(NAME, 2);
  rq.onupgradeneeded = e => {
    /* 第 2 版多了相簿用的小圖，原本的照片不動 */
    rq.result.createObjectStore('thumbs');
    if (e.oldVersion) return;
    const p = rq.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true });
    p.createIndex('roll', 'roll'); p.createIndex('opened', 'opened');
    rq.result.createObjectStore('meta');
  };
  const d = await get(rq);
  d.onversionchange = () => { d.close(); db = null; };
  d.onclose = () => { db = null; };
  db = d;
}

/* 現在用得到的照片：還沒拆的，加上今天這捲的 */
export async function current(roll) {
  await open();
  const s = db.transaction('photos').objectStore('photos');
  const [a, b] = await Promise.all([get(s.index('opened').getAll(0)), get(s.index('roll').getAll(roll))]);
  return [...new Map([...a, ...b].map(p => [p.id, p])).values()];
}

/* 照片和「還沒過片」一起寫入：要嘛都成功，要嘛都沒有 */
export async function addPhoto(photo) {
  await open();
  const tx = write('photos', 'meta'), end = done(tx);
  const rq = tx.objectStore('photos').add(photo);
  tx.objectStore('meta').put(photo.roll, 'unwound');
  await end;
  return { ...photo, id: rq.result };
}

export async function markOpened(ids) {
  await open();
  const tx = write('photos'), end = done(tx), s = tx.objectStore('photos');
  for (const id of ids) { const r = s.get(id); r.onsuccess = () => { if (r.result) s.put({ ...r.result, opened: 1 }); }; }
  await end;
}

/* 相簿：所有拆開過的照片，新的在前面 */
export async function album() {
  await open();
  const m = new Map();
  for (const p of await get(db.transaction('photos').objectStore('photos').index('opened').getAll(1))) (m.get(p.roll) || m.set(p.roll, []).get(p.roll)).push(p);
  return [...m].map(([roll, list]) => ({ roll, list: list.sort((a, b) => a.no - b.no) })).sort((a, b) => a.roll < b.roll ? 1 : -1);
}
/* 備份和還原用 */
export async function all() { await open(); return get(db.transaction('photos').objectStore('photos').getAll()); }
export async function count() { await open(); return get(db.transaction('photos').objectStore('photos').count()); }
export async function putBack(photo) { await open(); const tx = write('photos'), end = done(tx); tx.objectStore('photos').add(photo); await end; }

/* 小圖可以隨時重算，存不進去也沒關係 */
export async function getThumb(id) { await open(); return get(db.transaction('thumbs').objectStore('thumbs').get(id)); }
export async function putThumb(id, blob) { await open(); const tx = write('thumbs'), end = done(tx); tx.objectStore('thumbs').put(blob, id); await end; }

export async function getMeta(k) { await open(); return get(db.transaction('meta').objectStore('meta').get(k)); }
export async function setMeta(k, v) { await open(); const tx = write('meta'), end = done(tx); tx.objectStore('meta').put(v, k); await end; }

/* 只有測試模式會用到 */
export async function wipe() { if (!TEST) return; await open(); const tx = write('photos', 'meta', 'thumbs'), end = done(tx); tx.objectStore('photos').clear(); tx.objectStore('thumbs').clear(); tx.objectStore('meta').clear(); await end; }
