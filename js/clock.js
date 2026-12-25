/* 現在時間。測試模式可以快轉，平常就是手機的時間 */
const q = new URLSearchParams(location.search);
export const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
export const TEST = q.has('test') || (LOCAL && !q.has('real'));
let off = TEST ? +(localStorage.getItem('getian.offset') || 0) : 0;
export const now = () => Date.now() + off;
export function jump(ms) { off = ms === null ? 0 : ms - Date.now(); localStorage.setItem('getian.offset', off); }
