/* 聲音全部用程式合成，沒有音檔 */
let AC, OUT, on = true;
export const setSound = v => { on = v; };
function ready() {
  AC = AC || new (window.AudioContext || window.webkitAudioContext)();
  if (AC.state !== 'running') AC.resume();
  if (!OUT) { OUT = AC.createDynamicsCompressor(); OUT.threshold.value = -10; OUT.ratio.value = 8; OUT.attack.value = .001; OUT.release.value = .08; OUT.connect(AC.destination); }
}
function noise(at, len, f0, f1, q, vol, shape) {
  const N = AC.sampleRate * len | 0, b = AC.createBuffer(1, N, AC.sampleRate), d = b.getChannelData(0), t = AC.currentTime + at;
  for (let i = 0; i < N; i++) d[i] = (Math.random() * 2 - 1) * shape(i / N);
  const n = AC.createBufferSource(), l = AC.createBiquadFilter(), g = AC.createGain();
  n.buffer = b; l.type = 'bandpass'; l.Q.value = q; l.frequency.setValueAtTime(f0, t); l.frequency.linearRampToValueAtTime(f1, t + len); g.gain.value = vol;
  n.connect(l).connect(g).connect(OUT); n.start(t);
}
const fall = t => Math.exp(-t * 7), hump = t => Math.sin(Math.PI * t) ** 1.3, R = Math.random;
const hit = (at, f, q, len, vol) => noise(at, len, f, f, q, vol, fall);
function thud(at, f, len, vol) {
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + at;
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .5, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(OUT); o.start(t); o.stop(t + len);
}
const S = {
  tooth() { hit(0, 1600 + R() * 250, 2.5, .016, .8); thud(0, 300, .018, .12); },
  shot() { hit(0, 1500, 1.3, .04, 2.2); thud(0, 310, .06, .55); hit(.06, 2300, 1.1, .03, 1.6); thud(.06, 420, .04, .3); },
  done() { hit(0, 1000, 2, .045, 1.3); thud(0, 190, .07, .45); },
  stuck() { hit(0, 700, 1.2, .02, .5); thud(0, 160, .03, .2); },
  key() { hit(0, 2100, 2, .014, .6); thud(0, 340, .02, .14); },
  slide(v = .35) { noise(0, .6, 1800, 900, .6, v, hump); },
  tear() { noise(0, .05 + R() * .04, 2400 + R() * 1800, 1800, .8, .8, t => (1 - t) * (R() < .35 ? 1 : .25)); },
  water(v = .5) { noise(0, .5, 420 + R() * 250, 900, 2.2, v, hump); },
};
export function play(k, v) { if (!on) return; try { ready(); S[k](v); } catch { /* 沒有聲音也能繼續用 */ } }
export const buzz = p => { try { navigator.vibrate?.(p); } catch { /* iPhone 沒有震動 */ } };
