// Draws two copies of the Digimouse anatomy in one WebGL2 canvas.
// Everything is added light on black, like a light-sheet microscope image.
window.Mouse3D = function (canvas, data, keys) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  const [NX, NY, NZ] = data.size;

  const prog = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;' + s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'n'); gl.linkProgram(p);
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); }
    return { p, u };
  };
  const common = 'uniform mat3 R;uniform vec4 V;uniform vec3 C;vec4 place(vec3 q){vec3 r=R*(q/64.-C);float w=1.-r.z/2600.;return vec4(r.x*V.x+V.z*w,r.y*V.y+V.w*w,-r.z/1200.*w,w);}';
  const mesh = prog('in vec3 p;in vec3 n;out vec3 N;' + common + 'void main(){N=R*n;gl_Position=place(p);}',
    'in vec3 N;out vec4 o;uniform vec3 col;uniform float fill,rim,pw;void main(){float f=1.-abs(normalize(N).z);float l=.55+.45*max(0.,dot(normalize(N),normalize(vec3(-.4,.6,.7))));o=vec4(col*(fill*l+rim*pow(f,pw)),1.);}');
  const pick = prog('in vec3 p;' + common + 'void main(){gl_Position=place(p);}', 'out vec4 o;uniform float id;void main(){o=vec4(id/255.,0.,0.,1.);}');
  const dots = prog('in vec3 p;uniform float size;' + common + 'void main(){gl_Position=place(p);gl_PointSize=size;}',
    'out vec4 o;uniform vec3 col;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;o=vec4(col*(1.-d*1.6),1.);}');

  const organs = keys.map((k, i) => {
    const m = data.organs[k]; if (!m) return null;
    const v = new Uint16Array(bytes(m.v)), ix = m.n > 65535 ? new Uint32Array(bytes(m.i)) : new Uint16Array(bytes(m.i));
    const nrm = new Float32Array(m.n * 3), c = [0, 0, 0];
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, d = ix[t + 2] * 3;
      const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[d] - v[a], wy = v[d + 1] - v[a + 1], wz = v[d + 2] - v[a + 2];
      const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx;
      for (const q of [a, b, d]) { nrm[q] += x; nrm[q + 1] += y; nrm[q + 2] += z; }
    }
    for (let q = 0; q < v.length; q++) c[q % 3] += v[q] / 64 / m.n;
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = (d, loc, type) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, type, false, 0, 0); };
    buf(v, 0, gl.UNSIGNED_SHORT); buf(nrm, 1, gl.FLOAT);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    const pts = new Uint16Array(bytes(m.p)), pv = gl.createVertexArray(); gl.bindVertexArray(pv); buf(pts, 0, gl.UNSIGNED_SHORT);
    return { k, i, vao, pv, np: pts.length / 3, n: ix.length, type: m.n > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, c };
  });
  const list = organs.filter(Boolean), skin = list.find(o => o.k === 'skin'), bone = list.find(o => o.k === 'skeleton'), inner = list.filter(o => o !== skin && o !== bone);

  const fb = gl.createFramebuffer(), tex = gl.createTexture(), rb = gl.createRenderbuffer(); let fw = 0, fh = 0;
  const S = { yaw: 0.35, pitch: 0.06, zoom: 1, sel: -1, score: [[], []], col: [[.2, .55, .93], [.91, .4, .14]] };
  const centre = [NX / 2, NY / 2, NZ / 2];
  const rot = () => {
    const a = Math.cos(S.yaw), b = Math.sin(S.yaw), c = Math.cos(S.pitch), d = Math.sin(S.pitch);
    // columns; the mouse stands head up
    // the atlas is stored head down, so turn it half a circle about the left-right axis
    return [a, b * d, -b * c, 0, -c, -d, -b, a * d, -a * c];
  };
  const viewOf = s => {
    const w = canvas.width / 2, h = canvas.height, k = Math.min(h * .98 / NY, w * .86 / (NX * .94)) * 2 * S.zoom;
    return [k / w, k / h, 0, .07];
  };
  const setup = (P, s) => { gl.useProgram(P.p); gl.uniformMatrix3fv(P.u.R, false, rot()); gl.uniform4fv(P.u.V, viewOf(s)); gl.uniform3fv(P.u.C, centre); };
  const port = s => { const w = canvas.width >> 1; gl.viewport(s * w, 0, w, canvas.height); gl.scissor(s * w, 0, w, canvas.height); };

  function draw() {
    const r = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientHeight * r);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.CULL_FACE);
    for (const s of [0, 1]) {
      port(s); setup(mesh, s); const u = mesh.u;
      const put = (o, col, fill, rim, pw) => { gl.uniform3fv(u.col, col); gl.uniform1f(u.fill, fill); gl.uniform1f(u.rim, rim); gl.uniform1f(u.pw, pw); gl.bindVertexArray(o.vao); gl.drawElements(gl.TRIANGLES, o.n, o.type, 0); };
      const grey = [.62, .68, .74], mix = v => S.col[s].map((c, j) => grey[j] * .5 * (1 - v) + c * v + (v > .75 ? (v - .75) * .5 : 0));
      const val = o => S.score[s][o.i] || 0, hot = o => S.sel === o.i ? .3 : 0;
      put(skin, mix(val(skin)), .03 + val(skin) * .04 + hot(skin) * .3, .95 + val(skin) * .3, 2.2);
      put(bone, mix(val(bone)), .13 + val(bone) * .16 + hot(bone) * .5, .28 + val(bone) * .3, 1.4);
      for (const o of inner) { const v = val(o); put(o, mix(v), .12 + v * .6 + hot(o), .4 + v * .5 + hot(o), 1.6); }
      setup(dots, s); gl.uniform1f(dots.u.size, Math.max(2, 2.6 * r * Math.sqrt(S.zoom)));
      for (const o of list) { const v = val(o); if (v < .02) continue; gl.uniform3fv(dots.u.col, S.col[s].map(c => Math.min(1, c * .75 + .22))); gl.bindVertexArray(o.pv); gl.drawArrays(gl.POINTS, 0, Math.round(o.np * v * (o === skin || o === bone ? .5 : .35))); }
    }
  }
  // which organ is under this point (CSS pixels)? skeleton and skin only count when no organ is hit
  function hit(x, y) {
    const r = canvas.width / canvas.clientWidth; x = Math.floor(x * r); y = Math.floor(canvas.height - 1 - y * r);
    const s = x < canvas.width >> 1 ? 0 : 1;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    if (fw !== canvas.width || fh !== canvas.height) {
      fw = canvas.width; fh = canvas.height;
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, fw, fh);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    }
    port(s); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, 1, 1); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    setup(pick, s);
    for (const set of [[skin], [bone], inner]) { gl.clear(gl.DEPTH_BUFFER_BIT); for (const o of set) { gl.uniform1f(pick.u.id, o.i + 1); gl.bindVertexArray(o.vao); gl.drawElements(gl.TRIANGLES, o.n, o.type, 0); } }
    const px = new Uint8Array(4); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { side: s, organ: px[0] - 1 };
  }
  // CSS-pixel position of an organ's centre in one of the two views
  function where(i, s) {
    const o = organs[i]; if (!o) return null;
    const m = rot(), q = o.c.map((v, j) => v - centre[j]), V = viewOf(s), g = j => m[j] * q[0] + m[j + 3] * q[1] + m[j + 6] * q[2], w = 1 - g(2) / 2600, W = canvas.clientWidth / 2;
    return [s * W + (g(0) * V[0] / w + V[2] + 1) / 2 * W, (1 - (g(1) * V[1] / w + V[3])) / 2 * canvas.clientHeight];
  }
  return { state: S, draw, hit, where };
};
