/* 「隔天」字標：自己畫的筆畫，每個字 100×100 */
const MARK = [['M12 10V92', 'M12 10H34L23 32', 'M23 32Q36 42 35 52Q34 62 22 61', 'M43 11H94', 'M53 22H84V40H53Z', 'M45 92V51H92V84Q92 91 84 91', 'M58 58L64 68', 'M79 58L73 68', 'M55 71H82', 'M68.5 71V92'], ['M14 16H86', 'M6 46H94', 'M50 16V46', 'M50 46Q46 78 8 92', 'M50 46Q54 78 92 92']];
export const markW = (s, gap) => s * (2 + gap / 100);
export function mark(g, x, y, s, w, gap) {
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.lineWidth = w; g.lineCap = g.lineJoin = 'round';
  MARK.forEach((ch, i) => { g.save(); g.translate(i * (100 + gap), 0); ch.forEach(p => g.stroke(new Path2D(p))); g.restore(); }); g.restore();
}
