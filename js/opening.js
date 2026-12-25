/* 開場：觀景窗是一張白相紙，字浮出來，再變成眼前的畫面。沒有聲音，點一下可以跳過。
   長版約 2 秒；短版不到半秒，順便蓋住相機打開的那一下 */
import { image } from './gl.js';
import { mark, markW } from './mark.js';
const W = 288, H = 358, TONE = [.965, .95, .915], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const C = x => Math.max(0, Math.min(1, x)), seg = (t, a, b) => C((t - a) / (b - a)), io = t => t * t * (3 - 2 * t);

/* live()：鏡頭有畫面了；skip()：不用等鏡頭（要顯示文字）；shade()：畫面最後要多暗 */
export function opening(vf, video, { long, live, skip, shade }) {
  const box = document.createElement('div'), c = document.createElement('canvas'), gl = document.createElement('i'); box.className = 'open'; gl.className = 'glass'; c.width = W; c.height = H; box.append(c, gl); vf.append(box);
  const g = c.getContext('2d', { willReadFrequently: true }); let on = true, go = null, base, word, grain; if (calm) long = false;
  const end = ms => { if (!on) return; on = false; if (!ms) return box.remove(); box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, fill: 'forwards' }).onfinish = () => box.remove(); };
  box.onpointerdown = () => end(140);
  function draw(a, b, m) {
    if (b > 0) { const vw = video.videoWidth, vh = video.videoHeight, k = Math.min(vw / W, vh / H); g.drawImage(video, (vw - W * k) / 2, (vh - H * k) / 2, W * k, H * k, 0, 0, W, H); }
    const im = b > 0 ? g.getImageData(0, 0, W, H) : g.createImageData(W, H), d = im.data, dark = b > 0 ? 1 - shade() * b : 1;
    const lut = [0, 1, 2].map(n => { const p = C(b * 1.16 - n * .08), L = new Float32Array(256); for (let i = 0; i < 256; i++) L[i] = Math.pow((i + 3) / 258, p); return L; });
    for (let i = 0, j = 0; i < W * H; i++, j += 4) {
      const q = (1 - m * word[i] * C(a * 2.1 - grain[i] * 1.1) * .86) * dark;
      for (let n = 0; n < 3; n++) { const P = base[j + n] / 255 * TONE[n]; d[j + n] = 255 * (P + (1 - P) * b) * (b > 0 ? lut[n][d[j + n]] : 1) * q; }
      d[j + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }
  const start = image('img/paper.webp').then(paper => {
    const pw = paper.naturalWidth, ph = paper.naturalHeight; g.drawImage(paper, pw * .08, ph * .08, pw * .84, ph * .84, 0, 0, W, H); base = g.getImageData(0, 0, W, H).data.slice(); word = new Float32Array(W * H); grain = new Float32Array(W * H);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.strokeStyle = '#000'; mark(g, (W - markW(58, 34)) / 2, H / 2 - 30, 58, 5.6, 34); const k = g.getImageData(0, 0, W, H).data; for (let i = 0; i < W * H; i++) { word[i] = 1 - k[i * 4] / 255; grain[i] = Math.random(); }
    draw(0, 0, 0);
  });
  return {
    get on() { return on; }, end,
    async play() {
      try { await start; } catch { return end(1); }
      const t0 = performance.now(), hold = long ? 1.2 : 0, most = hold + 1.6; let last = -1;
      (function f() {
        if (!on) return; const t = (performance.now() - t0) / 1000;
        try {
          if (go === null) {
            const a = long ? seg(t, .12, 1.05) : 0; if (a !== last) { draw(a, 0, 1); last = a; }
            if (t >= hold) { if (skip() || t > most) return end(calm ? 1 : 320); if (live()) go = t; }
          } else { const b = io(seg(t - go, 0, long ? .85 : .42)); draw(1, b, long ? 1 - io(seg(t - go, .1, .6)) : 0); if (b >= 1) return end(0); if (!live()) return end(200); }
        } catch (e) { console.warn('opening', e); return end(1); }
        requestAnimationFrame(f);
      })();
    },
  };
}
