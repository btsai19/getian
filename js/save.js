/* 存檔和分享：重新算一張大的，寫入拍攝時間，交給手機 */
import { develop } from './film.js';
import { toJpeg } from './camera.js';
import { image } from './gl.js';
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);

/* 在 JPEG 前面加一小段 EXIF，只有拍攝時間，沒有位置也沒有機型。這樣存進手機相簿會排在對的日子 */
export async function withDate(blob, ms) {
  const d = new Date(ms), p = n => String(n).padStart(2, '0'), s = `${d.getFullYear()}:${p(d.getMonth() + 1)}:${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}\0`;
  const b = new Uint8Array(4 + 6 + 8 + 30 + 18 + 40), v = new DataView(b.buffer), str = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
  v.setUint16(0, 0xffe1); v.setUint16(2, b.length - 2); str(4, 'Exif\0\0'); const t = 10; str(t, 'MM'); v.setUint16(t + 2, 42); v.setUint32(t + 4, 8);
  const tag = (o, id, type, n, val) => { v.setUint16(t + o, id); v.setUint16(t + o + 2, type); v.setUint32(t + o + 4, n); v.setUint32(t + o + 8, val); };
  v.setUint16(t + 8, 2); tag(10, 0x0132, 2, 20, 56); tag(22, 0x8769, 4, 1, 38); v.setUint32(t + 34, 0);
  v.setUint16(t + 38, 1); tag(40, 0x9003, 2, 20, 76); v.setUint32(t + 52, 0); str(t + 56, s); str(t + 76, s);
  return new Blob([blob.slice(0, 2), b, blob.slice(2)], { type: 'image/jpeg' });
}
export async function makeFile(p) {
  const u = URL.createObjectURL(p.blob);
  try {
    const im = await image(u), out = await withDate(await toJpeg(develop(im, p, Math.max(960, Math.min(1440, im.naturalWidth)))), p.at);
    return new File([out], `getian-${p.roll}-${p.no}.jpg`, { type: 'image/jpeg', lastModified: p.at });
  } finally { URL.revokeObjectURL(u); }
}
export const canShare = f => { try { return !!navigator.canShare?.({ files: [f] }); } catch { return false; } };
/* 回傳 'ok'、'cancel'、'again'（系統要求再點一次）；其他錯誤往外丟 */
export async function share(f) {
  try { await navigator.share({ files: [f] }); return 'ok'; }
  catch (e) { if (e.name === 'AbortError') return 'cancel'; if (e.name === 'NotAllowedError') return 'again'; throw e; }
}
/* iPhone 的網頁不能直接寫進相簿，要從分享選單選「儲存影像」；其他手機直接下載 */
export const viaSheet = f => ios && canShare(f);
export function download(f) {
  const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
