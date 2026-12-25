/* WebGL 小工具，加上「照片怎麼浮現」的算式（紙袋和暗房共用） */
const VS = '#version 300 es\nin vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}';
export function GL(w, h, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const gl = c.getContext('webgl2', o); if (!gl) throw new Error('no webgl2');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const prog = fs => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;in vec2 v;out vec4 O;' + fs]]) {
      const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) || 'shader');
      gl.attachShader(p, x);
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    const u = {}; return { p, u: n => u[n] ?? (u[n] = gl.getUniformLocation(p, n)) };
  };
  const wrap = m => { [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, m)); };
  const image = im => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); wrap(gl.CLAMP_TO_EDGE); return t; };
  const target = (w, h) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); wrap(gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('no float target');
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, w, h };
  };
  const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
  const pass = (p, t, w, h, set) => { gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, t); gl.viewport(0, 0, w, h); set(p.u); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  return { gl, canvas: c, prog, image, target, bind, pass, wrap, free: () => gl.getExtension('WEBGL_lose_context')?.loseContext() };
}
/* 暗的地方先出來，亮的地方後出來；三層顏色出來的時間也差一點 */
export const DEV = `
float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1)),f.x),f.y);}
vec3 dev(vec3 c,vec2 q,float t){float l=dot(c,vec3(.3,.6,.1)),n=vn(q*.022)*.6+vn(q*.07+9.)*.25+vn(q*.6)*.15;vec3 s=vec3(.10,.05,.0)+.30*sqrt(l)+.20*n;vec3 p=smoothstep(s,s+.50,vec3(t));
 vec3 base=mix(vec3(.72,.77,.70),vec3(1),smoothstep(.35,.95,t));return pow(max(c,.004),p)*base;}`;
export const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image ' + src)); i.src = src; });
