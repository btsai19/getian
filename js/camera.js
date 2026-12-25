/* 相機：開、關、換鏡頭、閃光燈、抓一格畫面 */
export class Camera {
  constructor(video, onLost) { this.v = video; this.onLost = onLost; this.turn = 0; this.stream = null; this.hasTorch = false; }
  get live() { const t = this.track; return !!t && t.readyState === 'live' && this.v.readyState >= 2 && this.v.videoWidth > 0; }
  get track() { return this.stream?.getVideoTracks()[0]; }

  async start(front) {
    const my = ++this.turn;
    this.release();
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera api'), { name: 'Insecure' });
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: front ? 'user' : 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } } });
    if (my !== this.turn) { s.getTracks().forEach(t => t.stop()); return false; }
    this.stream = s; this.v.srcObject = s;
    const t = this.track;
    t.addEventListener('ended', () => { if (my === this.turn) { this.release(); this.onLost(); } });
    try { await this.v.play(); } catch (e) { if (e.name !== 'AbortError') throw e; }
    if (my !== this.turn) return false;
    try { this.hasTorch = !!t.getCapabilities?.().torch; } catch { this.hasTorch = false; }
    return true;
  }
  release() { this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; this.v.srcObject = null; }
  stop() { this.turn++; this.release(); }
  async torch(on) { try { await this.track.applyConstraints({ advanced: [{ torch: on }] }); return true; } catch { return false; } }

  /* 裁成 4:5，跟觀景窗看到的一樣；最多 1440×1800，不放大 */
  grab() {
    const { videoWidth: W, videoHeight: H } = this.v, w = Math.min(W, H * .8), h = w / .8, k = Math.min(1, 1440 / w);
    const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.drawImage(this.v, (W - w) / 2, (H - h) / 2, w, h, 0, 0, c.width, c.height);
    return c;
  }
}
export const toJpeg = c => new Promise((ok, no) => c.toBlob(b => b && b.size > 1000 ? ok(b) : no(new Error('encode failed')), 'image/jpeg', .95));
