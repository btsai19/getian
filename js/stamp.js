/* 日期戳：相機背後那種七段數字，自己畫的，印在照片右下角 */
const SEG = { a: [[3, 0], [37, 0]], b: [[40, 3], [40, 37]], c: [[40, 43], [40, 77]], d: [[3, 80], [37, 80]], e: [[0, 43], [0, 77]], f: [[0, 3], [0, 37]], g: [[4, 40], [36, 40]] };
const NUM = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
export const stampText = ms => { const d = new Date(ms); return `${d.getFullYear() % 100} ${d.getMonth() + 1} ${d.getDate()}`; };
export function stamp(c, text, white) {
  const g = c.getContext('2d'), k = c.width / 960 * .36, w = [...text].reduce((a, x) => a + (x === ' ' ? 34 : 62), -22);
  g.save(); g.setTransform(k, 0, -.09 * k, k, c.width * .935 - w * k, c.height * .925); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  const path = new Path2D(); let x = 0;
  for (const ch of text) { if (ch === ' ') { x += 34; continue; } for (const s of NUM[+ch]) { const [a, b] = SEG[s]; path.moveTo(x + a[0], a[1]); path.lineTo(x + b[0], b[1]); } x += 62; }
  /* 先暈一圈，再疊亮的字，像光漏進底片 */
  for (const [lw, a] of [[30, .06], [20, .1], [12, .32], [7.5, .75]]) { g.lineWidth = lw; g.strokeStyle = white ? `rgba(235,232,222,${a})` : `rgba(255,${lw > 10 ? 70 : 112},${lw > 10 ? 10 : 34},${a})`; g.stroke(path); }
  g.restore();
}
