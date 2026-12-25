/* 暗房：還沒洗好時的等待畫面。白紙泡在水裡，沒有影像，手指晃水面會有波紋 */
import { T } from './text.js';
import { GL, DEV, image } from './gl.js';
import { play } from './sound.js';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, SW = 186, SH = 403;
const RRf = `float rr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}`;
const SIM = `uniform sampler2D s;uniform vec4 m;uniform float tilt;${RRf}void main(){vec2 e=1./vec2(${SW},${SH});vec2 h=texture(s,v).xy;vec2 av=.25*(texture(s,v+vec2(e.x,0)).xy+texture(s,v-vec2(e.x,0)).xy+texture(s,v+vec2(0,e.y)).xy+texture(s,v-vec2(0,e.y)).xy);vec2 p=(v-.5)*vec2(372,806);
 #define S(a,b) (rr(p+vec2(a,b)*2.,vec2(156,270),28.)>0.?h.x:texture(s,v+vec2(a,b)*e).x)
 float l=S(1,0)+S(-1,0)+S(0,1)+S(0,-1)-4.*h.x;h.y=(mix(h.y,av.y,.32)+l*.20)*.988;h.x=(mix(h.x,av.x,.05)+h.y)*.998;vec2 d=p-m.xy;h.y+=m.z*exp(-dot(d,d)/m.w);h.y+=tilt*p.y*.00001;O=vec4(clamp(h,-6.,6.),0,1);}`;
const DRAW = `uniform sampler2D s,tr,ph;uniform float t,lift,lamp,in0,time;uniform vec3 pp;${RRf}${DEV}
vec3 paper(vec2 q,out float a){float d=rr(q,vec2(150,184),2.);a=smoothstep(.6,-.6,d);vec2 e=q+vec2(136,170);vec2 b=smoothstep(vec2(-.5),vec2(.5),e)*smoothstep(vec2(-.5),vec2(.5),vec2(272,340)-e);vec3 im=pow(texture(ph,e/vec2(272,340)).rgb,vec3(2.2));return .80*mix(vec3(1),dev(im,vec2(e.x,340.-e.y),t),b.x*b.y);}
void main(){vec2 p=(v-.5)*vec2(372,806),e=1./vec2(${SW},${SH});float in1=smoothstep(1.,-1.,rr(p,vec2(156,270),28.));
 float hx=texture(s,v+vec2(e.x,0)).x-texture(s,v-vec2(e.x,0)).x,hy=texture(s,v+vec2(0,e.y)).x-texture(s,v-vec2(0,e.y)).x;vec2 sl=vec2(hx,hy)*in1;sl+=in1*.010*vec2(sin(p.y*.021+time*.9)+sin(p.x*.017-time*.7),cos(p.x*.024+time*.8)+sin(p.y*.013+time*.5));
 float lap=(texture(s,v+vec2(e.x,0)*2.).x+texture(s,v-vec2(e.x,0)*2.).x+texture(s,v+vec2(0,e.y)*2.).x+texture(s,v-vec2(0,e.y)*2.).x-4.*texture(s,v).x)*in1;
 vec2 rf=sl*-34.;vec3 c=pow(texture(tr,v+rf/vec2(372,806)).rgb,vec3(2.2));c*=1.-.25*in1;
 float ca=cos(pp.z),sa=sin(pp.z);mat2 M=mat2(ca,sa,-sa,ca);float z=.86+.14*lift;vec2 o=vec2(4.,-6.)*(1.+lift*4.);float ds=rr(M*(p+rf-pp.xy-o)/z,vec2(150,184),4.);c*=mix(1.,.38,smoothstep(7.+lift*26.,-7.-lift*10.,ds)*(1.-.35*lift));
 float a;vec2 q=M*(p+rf*.75*(1.-lift)-pp.xy)/z;vec3 pc=paper(q,a);float lit=1.+.16*smoothstep(-300.,400.,p.y-p.x);pc*=lit*mix(.62,.82,lift);
 float cau=1.+clamp(-lap*2.2,-.35,1.3);vec3 wet=mix(c,pc,a*(1.-lift))*mix(1.,cau,in1);
 vec3 N=normalize(vec3(-sl*3.2,1.));vec3 r=reflect(vec3(0,0,-1),N);vec2 k=(r.xy-vec2(-.16,.34))/vec2(.17,.10);float sp=smoothstep(1.4,.3,length(k));float fr=.035+.2*pow(1.-N.z,2.);
 wet+=in1*(sp*.55+fr*.5+smoothstep(.0,.5,r.y)*.05);c=mix(wet,pc+smoothstep(.5,.0,abs(q.y*.0022+q.x*.0012-.12))*.035,a*lift);
 float L=dot(c,vec3(.32,.58,.10)),vg=smoothstep(620.,120.,length((p-vec2(-30,120))*vec2(1.15,.8)));vec3 red=vec3(1.,.052,.020)*pow(L,.92)*1.75*mix(.22,1.12,vg);red+=vec3(.0,.10,.045)*smoothstep(.55,1.3,L)*.6;
 vec3 wh=c*vec3(1.04,1.,.95)*1.28;c=mix(red,wh,lamp)*in0;c=c/(1.+max(c-.78,0.)*.75);O=vec4(pow(max(c,0.),vec3(1./2.2))+(hh(gl_FragCoord.xy+fract(time)*91.)-.5)*.012,1);}`;
let tray;

export async function openBath(root, tell, onClose) {
  tray = tray || await image('img/tray.webp');
  root.textContent = ''; root.hidden = false; root.style.opacity = 0;
  let live = true, X, pt = [0, 0, 0, 1], time = 0, last = performance.now(), in0 = 0, wet = 0;
  const box = document.createElement('div'); box.className = 'tell'; const say = () => { const [a, b] = tell(); box.innerHTML = '<b></b><span></span>'; box.firstChild.textContent = a; box.lastChild.textContent = b; };
  const foot = document.createElement('div'); foot.className = 'foot'; const back = document.createElement('button'); back.className = 'pill on'; back.textContent = T.back; foot.append(back);
  try {
    X = GL(744, 1612, { alpha: false }); const { gl } = X, sim = [X.target(SW, SH), X.target(SW, SH)], sP = X.prog(SIM), wP = X.prog(DRAW), tr = X.image(tray);
    const w = document.createElement('canvas'); w.width = w.height = 1; const wg = w.getContext('2d'); wg.fillStyle = '#fff'; wg.fillRect(0, 0, 1, 1); const ph = X.image(w); root.append(X.canvas);
    const frame = () => {
      if (!live) return; requestAnimationFrame(frame); const n = performance.now(), dt = Math.min(.25, (n - last) / 1000); last = n; time += dt; in0 = Math.min(1, in0 + dt * 1.6);
      const steps = Math.max(1, Math.min(14, Math.round(dt * 180)));
      for (let k = 0; k < steps; k++) { X.pass(sP, sim[1].f, SW, SH, u => { X.bind(0, sim[0].t); gl.uniform1i(u('s'), 0); gl.uniform4f(u('m'), ...(k ? [0, 0, 0, 1] : pt)); gl.uniform1f(u('tilt'), calm ? 0 : Math.sin(time * 1.7) * .3); }); sim.reverse(); }
      pt = [0, 0, 0, 1];
      X.pass(wP, null, 744, 1612, u => { [sim[0].t, tr, ph].forEach((t, i) => X.bind(i, t)); ['s', 'tr', 'ph'].forEach((n, i) => gl.uniform1i(u(n), i)); for (const [k, x] of [['t', 0], ['lift', 0], ['lamp', 0], ['in0', in0], ['time', time]]) gl.uniform1f(u(k), x); const b = calm ? 0 : 1; gl.uniform3f(u('pp'), b * Math.sin(time * .6) * 2.4, b * Math.cos(time * .47) * 3, .022 + b * Math.sin(time * .39) * .008); });
    };
    requestAnimationFrame(frame);
  } catch (e) { console.warn('水面算不出來，改用靜態圖', e); X?.free(); X = null; const i = new Image(); i.src = tray.src; i.className = 'fall'; const r = document.createElement('div'); r.className = 'red'; root.append(i, r); }
  root.append(box, foot); say(); const timer = setInterval(say, 1000);
  root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm ? 1 : 450 }); root.style.opacity = 1; play('water', .8);
  /* 畫面是 cover 裁切，手指位置要換回 372×806 的座標 */
  const at = e => { const s = Math.max(innerWidth / 372, innerHeight / 806); return [(e.clientX - innerWidth / 2) / s, (innerHeight / 2 - e.clientY) / s]; };
  let p = null; const splash = v => { const n = performance.now(); if (n - wet > 300) { wet = n; play('water', v); } };
  root.onpointerdown = e => { if (e.target.closest('button')) return; p = at(e); pt = [...p, -.35, 120]; splash(.5); };
  root.onpointermove = e => { if (!p) return; const q = at(e), v = Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; pt = [...q, Math.min(.32, v * .018), 110]; if (v > 8) splash(.5); };
  root.onpointerup = root.onpointercancel = () => { p = null; };
  const close = () => { if (!live) return; live = false; clearInterval(timer); play('key'); const a = root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm ? 1 : 300 }); a.onfinish = () => { root.hidden = true; root.textContent = ''; X?.free(); onClose(); }; };
  back.onclick = close; return { close };
}
