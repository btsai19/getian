/* 備份：所有照片收成一個 zip（不壓縮，照片本來就是 JPEG）。
   還沒拆的照片存成打不開的檔案，備份裡也不能先偷看 */
import * as store from './store.js';
import { ORDER } from './film.js';
const TAB = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const veil = b => { const o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b[i] ^ 0x5a; return o; };
const enc = s => new TextEncoder().encode(s), bytes = async b => new Uint8Array(await b.arrayBuffer());
const KEEP = ['roll', 'no', 'at', 'readyAt', 'film', 'seed', 'leak', 'front', 'stamp', 'opened'];

function head(central, name, sum, size, ms, off) {
  const d = new Date(ms), n = enc(name), k = central ? 46 : 30, b = new Uint8Array(k + n.length), v = new DataView(b.buffer), o = central ? 2 : 0;
  v.setUint32(0, central ? 0x02014b50 : 0x04034b50, true); if (central) v.setUint16(4, 20, true);
  v.setUint16(4 + o, 20, true); v.setUint16(6 + o, 0x0800, true); v.setUint16(10 + o, d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, true); v.setUint16(12 + o, (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate(), true);
  v.setUint32(14 + o, sum, true); v.setUint32(18 + o, size, true); v.setUint32(22 + o, size, true); v.setUint16(26 + o, n.length, true); if (central) v.setUint32(42, off, true); b.set(n, k); return b;
}
export async function makeBackup(step) {
  const all = (await store.all()).sort((a, b) => a.at - b.at), body = [], dir = [], list = [], made = Date.now(); let off = 0;
  const add = (name, data, sum, size, ms) => { const h = head(false, name, sum, size, ms); body.push(h, data); dir.push(head(true, name, sum, size, ms, off)); off += h.length + size; };
  for (const [i, p] of all.entries()) {
    step(i + 1, all.length); let b = await bytes(p.blob); const seen = p.opened === 1, file = `getian/${p.roll}/${p.no}-${p.id}.${seen ? 'jpg' : 'film'}`; if (!seen) b = veil(b);
    add(file, seen ? p.blob : new Blob([b]), crc(b), b.length, p.at); list.push({ file, ...Object.fromEntries(KEEP.map(k => [k, p[k]])) });
  }
  const j = enc(JSON.stringify({ app: 'getian', v: 1, made, photos: list })); add('getian/data.json', j, crc(j), j.length, made);
  const size = dir.reduce((a, b) => a + b.length, 0), e = new Uint8Array(22), v = new DataView(e.buffer); if (off + size > 0xfffffff0) throw new Error('too big');
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, dir.length, true); v.setUint16(10, dir.length, true); v.setUint32(12, size, true); v.setUint32(16, off, true);
  const d = new Date(made), z = n => String(n).padStart(2, '0');
  return { count: all.length, file: new File([...body, ...dir, e], `getian-backup-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.zip`, { type: 'application/zip' }) };
}

/* 讀 zip 的目錄。不是隔天的備份就丟出 'not ours' */
async function open(f) {
  const no = () => { throw new Error('not ours'); }, t0 = Math.max(0, f.size - 66000), tail = await bytes(f.slice(t0)), v = new DataView(tail.buffer); let i = tail.length - 22; while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--; if (i < 0) no();
  const size = v.getUint32(i + 12, true), at = v.getUint32(i + 16, true); if (at + size > f.size) no();
  const d = await bytes(f.slice(at, at + size)), w = new DataView(d.buffer), m = new Map(), dec = new TextDecoder();
  for (let o = 0; o + 46 <= d.length;) { if (w.getUint32(o, true) !== 0x02014b50) no(); const n = w.getUint16(o + 28, true); m.set(dec.decode(d.subarray(o + 46, o + 46 + n)), { how: w.getUint16(o + 10, true), sum: w.getUint32(o + 16, true), size: w.getUint32(o + 24, true), off: w.getUint32(o + 42, true) }); o += 46 + n + w.getUint16(o + 30, true) + w.getUint16(o + 32, true); }
  const read = async name => { const e = m.get(name); if (!e || e.how !== 0) return null; const h = new DataView(await f.slice(e.off, e.off + 30).arrayBuffer()); if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) return null; const s = e.off + 30 + h.getUint16(26, true) + h.getUint16(28, true), b = await bytes(f.slice(s, s + e.size)); return b.length === e.size && crc(b) === e.sum ? b : null; };
  const j = await read('getian/data.json'); if (!j) no(); let data; try { data = JSON.parse(dec.decode(j)); } catch { no(); }
  if (data?.app !== 'getian' || !Array.isArray(data.photos)) no(); return { list: data.photos, read };
}
const good = p => p && typeof p.file === 'string' && /^\d{4}-\d\d-\d\d$/.test(p.roll) && ['no', 'at', 'readyAt', 'seed'].every(k => Number.isFinite(p[k])) && p.no >= 1 && ORDER.includes(p.film);

/* 只會加回來，不會蓋掉或刪掉手機裡的照片。同一張（同一天、同一個時間）就跳過 */
export async function restore(f, step) {
  const { list, read } = await open(f), r = { added: 0, same: 0, bad: 0, full: false }, days = new Map();
  for (const p of await store.all()) (days.get(p.roll) || days.set(p.roll, []).get(p.roll)).push(p);
  for (const [i, p] of list.entries()) {
    step(i + 1, list.length); if (!good(p)) { r.bad++; continue; }
    const day = days.get(p.roll) || days.set(p.roll, []).get(p.roll); if (day.some(q => q.at === p.at)) { r.same++; continue; }
    let b = await read(p.file); if (b && p.opened !== 1) b = veil(b); if (!b || b[0] !== 0xff || b[1] !== 0xd8) { r.bad++; continue; }
    /* 那一格已經有別張，就排到後面 */
    let no = Math.floor(p.no); while (day.some(q => q.no === no)) no++;
    const q = { roll: p.roll, no, at: p.at, readyAt: p.readyAt, film: p.film, seed: p.seed, leak: p.leak === true, front: p.front === true, stamp: /^[\d ]{0,10}$/.test(p.stamp || '') ? p.stamp || '' : '', opened: p.opened === 1 ? 1 : 0, blob: new Blob([b], { type: 'image/jpeg' }) };
    try { await store.putBack(q); } catch (e) { console.warn('restore', e); r.full = true; break; }
    day.push(q); r.added++;
  }
  return r;
}
