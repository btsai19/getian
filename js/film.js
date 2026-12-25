/* 底片效果。原始影像不動，每次要看的時候才用「底片種類＋種子」重新算一次，所以結果永遠一樣。
   不用 ctx.filter（Safari 不支援），全部用 WebGL 算。 */
import { GL } from './gl.js';
import { stamp } from './stamp.js';
const W = 960, H = 1200;
/* 順序跟機身小窗的底片片一樣 */
export const ORDER = ['warm', 'cool', 'bw'];
/* gain 三色靈敏度、g 反差、lift 最暗處底色、hi 亮部顏色、sat 飽和、grain 顆粒、halo 紅暈、bloom 柔光、vig 暗角 */
export const FILMS = {
  warm: { gain:[1.05,.955,.90],g:[1.05,1.03,1.0],lift:[.040,.030,.026],hi:[1,.98,.94],sat:.94,grain:.040,size:1.0,halo:.55,bloom:.16,vig:.34 },
  cool: { gain:[.93,1.0,1.07],g:[1.10,1.03,.98],lift:[.016,.032,.042],hi:[.965,.99,.985],sat:.84,grain:.034,size:.9,halo:.32,bloom:.12,vig:.30 },
  bw: { gain:[1,1,1],g:[1.20,1.20,1.20],lift:[.030,.028,.025],hi:[.985,.975,.95],sat:0,bw:[.36,.48,.16],grain:.060,size:1.25,halo:.30,bloom:.15,vig:.40 },
};
const LIN = `vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}`;
let X;
function setup() {
  const x = GL(W, H, { preserveDrawingBuffer: true, alpha: false }), { gl } = x;
  /* 先把亮部挑出來，再模糊：紅暈用小範圍，柔光用大範圍 */
  const pH = x.prog(`uniform sampler2D s;uniform float th;${LIN}void main(){vec3 c=vec3(0);for(int i=0;i<9;i++)c+=lin(texture(s,v+(vec2(i%3,i/3)-1.)/vec2(960,1200)).rgb);c/=9.;float l=max(c.r,max(c.g,c.b));O=vec4(c*smoothstep(th,1.,l),1);}`);
  const pG = x.prog(`uniform sampler2D s;uniform vec2 d;void main(){vec3 c=vec3(0);float w=0.;for(int i=-12;i<=12;i++){float k=exp(-float(i*i)/50.);c+=texture(s,v+d*float(i)).rgb*k;w+=k;}O=vec4(c/w,1);}`);
  const pF = x.prog(`uniform sampler2D s,h1,h2,gr;uniform vec3 gain,g,lift,hi,bw;uniform float gs,k,sat,grain,size,halo,bloom,vig,isbw,leak;uniform vec4 sd;${LIN}
void main(){vec2 px=1./vec2(960,1200);vec3 c=lin(texture(s,v).rgb);
 /* 底片解析度比數位低一點 */ vec3 n=lin(texture(s,v+px*vec2(1,0)).rgb)+lin(texture(s,v-px*vec2(1,0)).rgb)+lin(texture(s,v+px*vec2(0,1)).rgb)+lin(texture(s,v-px*vec2(0,1)).rgb);c=mix(c,n*.25,.34*min(k,1.2));
 c=mix(c,texture(h2,v).rgb,0.)+texture(h2,v).rgb*bloom*min(k,1.25);c+=texture(h1,v).rgb*vec3(1.,.26,.06)*halo*k*.55;
 vec2 q=(v-.5)*vec2(.8,1.)*2.;c*=1.-vig*k*smoothstep(.25,1.65,dot(q,q));
 if(leak>.5){float e=sd.x<.5?v.x:1.-v.x;float y=v.y+.35*(sd.y-.5);float w=.10+.10*sd.z+.07*sin(y*5.+sd.w*6.)+.03*sin(y*13.+sd.x*9.);float a=exp(-pow(max(e,0.)/w,1.5));float a2=exp(-pow(e/(w*2.6),1.4));a*=smoothstep(0.,.4,y)*smoothstep(1.15,.55,y);a2*=smoothstep(-.1,.5,y)*smoothstep(1.2,.5,y);c+=(vec3(1.,.34,.05)*a*.95+vec3(.8,.09,.02)*a2*.32)*mix(.7,1.15,k*.6);}
 float L=dot(c,vec3(.2126,.7152,.0722));
 if(isbw>.5)c=vec3(dot(c,bw));else{c*=mix(vec3(1),gain,k);float l2=dot(c,vec3(.25,.65,.10));c=max(mix(vec3(l2),c,mix(1.,sat,k)),0.);c=mix(c,vec3(c.r*.96+c.g*.04,c.g*.95+c.r*.03+c.b*.02,c.b*.94+c.g*.06),k);}
 /* 底片曲線：暗部慢慢沉下去，亮部慢慢收住，不會死黑死白 */
 vec3 gg=mix(vec3(.98),g,k)*.97;vec3 x=pow(max(c*.86,1e-5),gg),m=pow(vec3(.205),gg);vec3 d=x/(x+m)*(1.+m)*.985;d=1.-pow(1.-min(d*.985,.999),vec3(1.06));
 float y=dot(d,vec3(.3,.6,.1));vec2 gp=gl_FragCoord.xy*gs/512./size+sd.xy;vec3 n1=texture(gr,gp).rgb-.5,n2=texture(gr,gp*.53+sd.zw).rgb-.5;vec3 N=n1*1.0+n2*.55;N=isbw>.5?vec3(N.g):mix(vec3(N.g),N,.42);d+=N*grain*k*4.2*(.30+.70*smoothstep(0.,.32,y)*smoothstep(1.06,.55,y));
 d=mix(lift*k,mix(vec3(1),hi,min(k,1.3)),clamp(d,0.,1.));O=vec4(d,1);}`);
  /* 顆粒：高斯亂數稍微糊開，像銀粒結成的小團 */
  const gr = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, gr); x.wrap(gl.REPEAT);
  const n = 512; { let d=new Float32Array(n*n*3);let s=7;const r=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;for(let i=0;i<d.length;i++)d[i]=Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(6.2832*r());const o=new Uint8Array(n*n*4),k=[.25,.5,.25],m=n-1;for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let ch=0;ch<3;ch++){let a=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)a+=k[i+1]*k[j+1]*d[(((y+j)&m)*n+((x+i)&m))*3+ch];o[(y*n+x)*4+ch]=Math.max(0,Math.min(255,127.5+a*2.67*32))}; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, o); }
  return { ...x, pH, pG, pF, gr, A: [x.target(320, 400), x.target(320, 400)], B: [x.target(160, 200), x.target(160, 200)] };
}
function crop(im, W, H) {
  const k = document.createElement('canvas'); k.width = W; k.height = H;
  const g = k.getContext('2d'), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, s = Math.max(W / iw, H / ih);
  g.imageSmoothingQuality = 'high'; g.drawImage(im, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s); return k;
}
const rnd = (seed, n) => { const x = Math.sin((seed + n) * 127.1) * 43758.5453; return x - Math.floor(x); };

/* 影像 → 套好底片的 canvas。看的時候 960×1200，存檔時可以大一點；顆粒跟著放大，看起來是同一張 */
export function develop(im, { film = 'warm', seed = 1, leak = false, stamp: date = '' } = {}, W = 960) {
  const H = W * 1.25, src = crop(im, W, H), out = document.createElement('canvas'); out.width = W; out.height = H;
  try {
    if (X?.gl.isContextLost()) X = null;
    X = X || setup();
    if (X.canvas.width !== W) { X.canvas.width = W; X.canvas.height = H; }
    const { gl, bind, pass, A, B } = X, f = FILMS[film] || FILMS.warm, tex = X.image(src), k = 1;
    const blur = (R, th, r) => {
      pass(X.pH, R[0].f, R[0].w, R[0].h, u => { bind(0, tex); gl.uniform1i(u('s'), 0); gl.uniform1f(u('th'), th); });
      for (let n = 0; n < 2; n++) for (const [a, b, d] of [[0, 1, [r / R[0].w, 0]], [1, 0, [0, r / R[0].h]]]) pass(X.pG, R[b].f, R[0].w, R[0].h, u => { bind(0, R[a].t); gl.uniform1i(u('s'), 0); gl.uniform2f(u('d'), ...d); });
    };
    blur(A, .62, .75); blur(B, .45, 1.1);
    pass(X.pF, null, W, H, u => {
      [tex, A[0].t, B[0].t, X.gr].forEach((t, i) => bind(i, t)); ['s', 'h1', 'h2', 'gr'].forEach((n, i) => gl.uniform1i(u(n), i));
      for (const n of ['gain', 'g', 'lift', 'hi']) gl.uniform3f(u(n), ...f[n]);
      gl.uniform3f(u('bw'), ...(f.bw || [0, 0, 0]));
      for (const n of ['sat', 'grain', 'size', 'halo', 'bloom', 'vig']) gl.uniform1f(u(n), f[n]);
      gl.uniform1f(u('k'), k); gl.uniform1f(u('gs'), 960 / W); gl.uniform1f(u('isbw'), f.bw ? 1 : 0); gl.uniform1f(u('leak'), leak ? 1 : 0);
      gl.uniform4f(u('sd'), rnd(seed, 1), rnd(seed, 2), rnd(seed, 3), rnd(seed, 4));
    });
    out.getContext('2d').drawImage(X.canvas, 0, 0); gl.deleteTexture(tex);
  } catch (e) { console.warn('底片效果算不出來，先給原圖', e); X = null; out.getContext('2d').drawImage(src, 0, 0); }
  if (date) stamp(out, date, film === 'bw');
  return out;
}
