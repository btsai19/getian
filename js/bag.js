/* 紙袋上的日期和張數：數字是自己畫的筆畫，蓋印在算好的紙袋圖上 */
import { T } from './text.js';
const DIG = ['M30 6Q52 6 52 28V72Q52 94 30 94Q8 94 8 72V28Q8 6 30 6Z', 'M13 25L33 7V94', 'M9 30Q9 6 30 6Q51 6 51 29Q51 41 41 54L10 94H53', 'M10 25Q12 6 30 6Q50 6 50 27Q50 47 27 47Q53 47 53 70Q53 94 30 94Q10 94 8 74', 'M36 6L8 75H55M43 50V94', 'M49 6H15L12 47Q20 38 31 38Q52 38 52 65Q52 94 29 94Q12 94 8 77', 'M39 6L13 53M30 42Q52 42 52 68Q52 94 30 94Q8 94 8 68Q8 42 30 42Z', 'M8 6H52L24 94', 'M30 6Q49 6 49 27Q49 47 30 47Q11 47 11 27Q11 6 30 6ZM30 47Q53 47 53 70Q53 94 30 94Q7 94 7 70Q7 47 30 47Z', 'M21 94L47 47M30 58Q8 58 8 32Q8 6 30 6Q52 6 52 32Q52 58 30 58Z'];
export function digits(g, s, x, y, h) {
  const k = h / 100;
  for (const c of s) {
    if (c === '.') { g.fillRect(x + 4 * k, y + 84 * k, 14 * k, 14 * k); x += 26 * k; continue; }
    g.save(); g.translate(x, y); g.scale(k, k); g.lineWidth = 13; g.lineJoin = 'round'; g.stroke(new Path2D(DIG[+c])); g.restore(); x += (c === '1' ? 50 : 66) * k;
  }
}
/* 紙袋圖（340×416 的座標）＋ 這一袋的日期、張數 */
export function printed(im, roll, n) {
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const g = c.getContext('2d'), k = c.width / 340, [, m, d] = roll.split('-').map(Number);
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = g.strokeStyle = 'rgba(40,30,24,.72)';
  g.font = '500 11px -apple-system,"PingFang TC","Noto Sans TC",sans-serif'; g.fillText(T.bagDate, 48, 277); g.fillText(T.bagCount, 214, 277);
  digits(g, `${m}.${d}`, 48, 309, 34); digits(g, String(n), 214, 309, 34);
  return c;
}
