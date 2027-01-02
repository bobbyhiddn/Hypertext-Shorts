/**
 * The neon renderer: one WebGL 2 canvas per page, drawn once per frame from a scene function.
 * A scene says where the camera is, what the water and light are doing, and what stands in the world;
 * everything here is deterministic in t, so any frame can be rendered on its own.
 */
import { PROGRAMS } from "./shaders";

export type V3 = [number, number, number];
export type Mat = number[]; // column-major 4x4

export const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
export const sat = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (t: number, a: number, b: number) => { const x = sat((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export const easeOut = (x: number) => 1 - Math.pow(1 - sat(x), 3);
export const easeIn = (x: number) => Math.pow(sat(x), 3);
export const easeIO = (x: number) => { x = sat(x); return x * x * x * (x * (6 * x - 15) + 10); };

export const mul = (a: Mat, b: Mat): Mat => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
export const chain = (...m: Mat[]) => m.reduce(mul);
export const move = (x: number, y: number, z: number): Mat => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const size = (x: number, y: number, z: number): Mat => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
export const turn = (ax: "x" | "y" | "z", deg: number): Mat => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  if (ax === "x") return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
  if (ax === "y") return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
};
const persp = (fov: number, asp: number, n: number, f: number): Mat => { const t = 1 / Math.tan((fov * Math.PI) / 360); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]; };
function inv(m: Mat): Mat {
  const a = [0, 1, 2, 3].map((r) => [...[0, 1, 2, 3].map((c) => m[c * 4 + r]), ...[0, 1, 2, 3].map((c) => (c === r ? 1 : 0))]);
  for (let i = 0; i < 4; i++) {
    let p = i; for (let r = i + 1; r < 4; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;
    [a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; a[i] = a[i].map((x) => x / d);
    for (let r = 0; r < 4; r++) if (r !== i) { const k = a[r][i]; a[r] = a[r].map((x, c) => x - k * a[i][c]); }
  }
  const o: Mat = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o.push(a[r][c + 4]); return o;
}

export type Cam = { x: number; y: number; z: number; pitch: number; yaw: number; roll: number; fov: number };
export type CamKey = { t: number } & Partial<Cam>;
const FIELDS = ["x", "y", "z", "pitch", "yaw", "roll", "fov"] as const;
/** One continuous move: a monotone curve through the keys, so the camera never stops and starts between them. */
export function camera(keys: CamKey[]) {
  const ks = [...keys].sort((a, b) => a.t - b.t); let prev: Cam = { x: 0, y: 2, z: 60, pitch: 0, yaw: 0, roll: 0, fov: 58 };
  const full = ks.map((k) => (prev = { ...prev, ...Object.fromEntries(Object.entries(k).filter(([n, v]) => n !== "t" && v !== undefined)) }));
  const T = ks.map((k) => k.t), n = T.length;
  const slopes = FIELDS.map((f) => {
    const y = full.map((c) => c[f]), d: number[] = [], h: number[] = [], m: number[] = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) { h[i] = Math.max(1e-4, T[i + 1] - T[i]); d[i] = (y[i + 1] - y[i]) / h[i]; }
    for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
    return m;
  });
  return (t: number): Cam => {
    if (t <= T[0]) return full[0]; if (t >= T[n - 1]) return full[n - 1];
    let i = 0; while (T[i + 1] < t) i++;
    const h = Math.max(1e-4, T[i + 1] - T[i]), s = (t - T[i]) / h, s2 = s * s, s3 = s2 * s; const o = {} as Cam;
    FIELDS.forEach((f, j) => { o[f] = (2 * s3 - 3 * s2 + 1) * full[i][f] + (s3 - 2 * s2 + s) * h * slopes[j][i] + (-2 * s3 + 3 * s2) * full[i + 1][f] + (s3 - s2) * h * slopes[j][i + 1]; });
    return o;
  };
}

/** What the world is doing at this moment, apart from the things standing in it. */
export type Air = {
  t: number; beat: number; cam: Cam; deep: number;
  day?: number; sunY?: number; dim?: number; swell?: number; shaft?: number; below?: number;
  light?: [number, number, number, number]; peak?: [number, number, number, number]; ripples?: [number, number, number, number][];
  open?: [number, number, number]; walls?: boolean; dust?: number; ca?: number; smear?: number; flash?: number; flashCol?: V3; fade?: number;
  /** 0 to 1: keep pictures and letters out of the caption area; and whether a caption is showing (the water behind it goes calm). */
  shelf?: number; caption?: number;
};
export type Tex = { tex: WebGLTexture; w: number; h: number; asp: number };
type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null };

const CY: V3 = [0.1, 0.92, 1], MG: V3 = [1, 0.12, 0.74], GO: V3 = [1, 0.76, 0.28];
export const COL = { CY, MG, GO, white: [1, 0.95, 1] as V3, red: [1, 0.2, 0.3] as V3 };

export class Neon {
  /** Multisampling for the edges of solid things. Every line and letter is already smoothed in its shader, so 0 looks the same and renders faster. */
  static samples = 0;
  gl: WebGL2RenderingContext; W: number; H: number;
  private P: Record<string, Prog> = {}; private va: Record<string, { v: WebGLVertexArrayObject; n: number; mode: number; idx: boolean; inst?: number }> = {};
  private ms!: WebGLFramebuffer; private hdr!: Target; private mir!: Target; private bl: [Target, Target][] = [];
  private glyphs = new Map<string, Tex>(); private lineBuf!: WebGLBuffer; private lineVa!: WebGLVertexArrayObject;
  private pass: "mirror" | "main" = "main"; private VP: Mat = []; private view: Mat = []; private sky: () => void = () => {}; air!: Air; under = false;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("this browser has no WebGL 2 (npm run build sets chromiumOptions.gl)");
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("no half-float render targets");
    gl.getExtension("OES_texture_float_linear");
    this.gl = gl; this.W = canvas.width; this.H = canvas.height;
    for (const [n, [v, f]] of Object.entries(PROGRAMS)) this.P[n] = this.program(n, v, f);
    this.meshes(); this.targets();
  }

  private program(name: string, vs: string, fs: string): Prog {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [ty, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(ty)!; gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`shader ${name}: ${gl.getShaderInfoLog(s)}`);
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "p"); gl.bindAttribLocation(p, 1, "c"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`program ${name}: ${gl.getProgramInfoLog(p)}`);
    const cache = new Map<string, WebGLUniformLocation | null>();
    return { p, u: (n) => { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(p, n)); return cache.get(n)!; } };
  }

  private meshes() {
    const gl = this.gl;
    const mesh = (name: string, data: Float32Array, dim: number, mode: number, idx?: Uint32Array, inst?: Float32Array) => {
      const v = gl.createVertexArray()!; gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, dim, gl.FLOAT, false, 0, 0);
      if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); }
      if (inst) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1); }
      this.va[name] = { v, n: idx ? idx.length : data.length / dim, mode, idx: !!idx, inst: inst ? inst.length / 2 : undefined }; gl.bindVertexArray(null);
    };
    const grid = (nx: number, ny: number): [Float32Array, Uint32Array] => {
      const d: number[] = [], ix: number[] = [];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d.push((i / (nx - 1)) * 2 - 1, (j / (ny - 1)) * 2 - 1);
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; ix.push(a, a + 1, a + nx, a + 1, a + nx + 1, a + nx); }
      return [new Float32Array(d), new Uint32Array(ix)];
    };
    mesh("full", new Float32Array([-1, -1, 3, -1, -1, 3]), 2, gl.TRIANGLES);
    const sq = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]); mesh("quad", sq, 2, gl.TRIANGLE_STRIP);
    let [d, i] = grid(201, 201); mesh("sea", d, 2, gl.TRIANGLES, i);
    [d, i] = grid(69, 85); mesh("wall", d, 2, gl.TRIANGLES, i);
    [d, i] = grid(260, 22); mesh("tube", d, 2, gl.TRIANGLES, i);
    [d, i] = grid(97, 41); mesh("sheet", d, 2, gl.TRIANGLES, i);
    let s = 4; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
    mesh("dust", new Float32Array(2600 * 3).map(rnd), 3, gl.POINTS);
    const cs: number[] = []; for (let x = -7; x < 8; x++) for (let z = -16; z < 4; z++) cs.push(x * 4.4, z * 4.4);
    mesh("tiles", sq, 2, gl.TRIANGLE_STRIP, undefined, new Float32Array(cs));
    this.lineVa = gl.createVertexArray()!; this.lineBuf = gl.createBuffer()!; gl.bindVertexArray(this.lineVa); gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  }

  private target(w: number, h: number, depth = false): Target {
    const gl = this.gl, tex = gl.createTexture()!, fb = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (depth) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); }
    return { tex, fb, w, h };
  }
  private targets() {
    const gl = this.gl, { W, H } = this;
    this.ms = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms);
    const samples = Neon.samples;
    for (const [fmt, att] of [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, att, gl.RENDERBUFFER, r); }
    this.hdr = this.target(W, H); this.mir = this.target(W >> 1, H >> 1, true);
    for (let i = 0; i < 4; i++) { const w = Math.max(2, W >> (i + 1)), h = Math.max(2, H >> (i + 1)); this.bl.push([this.target(w, h), this.target(w, h)]); }
  }

  // ---- textures
  upload(src: TexImageSource & { width: number; height: number }, old?: Tex, mips = true): Tex {
    const gl = this.gl, tex = old?.tex ?? gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { tex, w: src.width, h: src.height, asp: src.width / src.height };
  }
  /** Letters as a shape: red is the fill, green the lit edge. `box` keeps letters of one word on one line. */
  glyph(text: string, font: string, o: { box?: string; rtl?: boolean; px?: number; edge?: number } = {}): Tex & { ink: number } {
    const px = o.px ?? 300, id = [text, font, o.box, px, o.edge].join("|"); const hit = this.glyphs.get(id); if (hit) return hit as Tex & { ink: number };
    const c = document.createElement("canvas"), x = c.getContext("2d")!; const set = () => { x.font = font.replace("%", `${px}px`); x.direction = o.rtl ? "rtl" : "ltr"; x.textAlign = "left"; x.textBaseline = "alphabetic"; };
    set(); const m = x.measureText(text), b = x.measureText(o.box ?? text), pad = 38;
    const w = Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight + pad * 2), h = Math.ceil(b.actualBoundingBoxAscent + b.actualBoundingBoxDescent + pad * 2);
    c.width = w; c.height = h; set(); const X = pad + m.actualBoundingBoxLeft, Y = pad + b.actualBoundingBoxAscent;
    x.fillStyle = "#f00"; x.fillText(text, X, Y); x.globalCompositeOperation = "source-atop"; x.strokeStyle = "#ff0"; x.lineWidth = (o.edge ?? 7) * 2; x.lineJoin = "round"; x.strokeText(text, X, Y);
    x.globalCompositeOperation = "destination-over"; x.fillStyle = "#000"; x.fillRect(0, 0, w, h);
    const f = document.createElement("canvas"); f.width = w; f.height = h; const fx = f.getContext("2d")!; fx.translate(0, h); fx.scale(1, -1); fx.drawImage(c, 0, 0);
    const t = { ...this.upload(f), ink: (w - pad * 2) / h }; this.glyphs.set(id, t); return t;
  }
  /** A drawn silhouette used the same way as a letter (the boat). */
  shape(id: string, w: number, h: number, draw: (x: CanvasRenderingContext2D) => void): Tex {
    const hit = this.glyphs.get(id); if (hit) return hit; const f = document.createElement("canvas"); f.width = w; f.height = h; const x = f.getContext("2d")!; x.translate(0, h); x.scale(1, -1);
    x.fillStyle = "#f00"; x.strokeStyle = "#f00"; draw(x); x.globalCompositeOperation = "destination-over"; x.fillStyle = "#000"; x.fillRect(0, 0, w, h); const t = this.upload(f); this.glyphs.set(id, t); return t;
  }

  // ---- drawing
  private use(n: string) { const p = this.P[n]; this.gl.useProgram(p.p); return p; }
  private run(n: string) { const gl = this.gl, m = this.va[n]; gl.bindVertexArray(m.v); if (m.inst) gl.drawArraysInstanced(m.mode, 0, m.n, m.inst); else if (m.idx) gl.drawElements(m.mode, m.n, gl.UNSIGNED_INT, 0); else gl.drawArrays(m.mode, 0, m.n); }
  private bind(p: Prog, name: string, t: WebGLTexture, unit = 0) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(name), unit); }
  private f(p: Prog, o: Record<string, number | number[]>) { const gl = this.gl; for (const [k, v] of Object.entries(o)) { const l = p.u(k); if (!l) continue; if (typeof v === "number") gl.uniform1f(l, v); else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v); else gl.uniformMatrix4fv(l, false, v); } }
  private common(p: Prog) {
    const a = this.air, c = a.cam;
    this.f(p, { uT: a.t, uBeat: a.beat, uCam: [c.x, c.y, c.z], uUnder: this.under ? 1 : 0, uDay: a.day ?? 0, uSunY: a.sunY ?? 0.055, uDim: a.dim ?? 0, uSwell: a.swell ?? 1, uShaft: a.shaft ?? 0, uBelow: a.below ?? 0, uDeep: a.deep,
      uLight: a.light ?? [0, 0, 1, 0], uPeak: a.peak ?? [0, 0, 1, 0], uCap: this.pass === "mirror" ? [0, this.H, 0, 0] : [a.shelf ?? 0, this.H, a.caption ?? 0, 0], clipY: this.pass === "mirror" ? 1 : 0 });
    const r = p.u("uRip[0]"); if (r) { const v = new Float32Array(16).fill(-99); (a.ripples ?? []).slice(-4).forEach((x, i) => v.set(x, i * 4)); for (let i = (a.ripples ?? []).length; i < 4; i++) v.set([0, 0, 1e6, 0], i * 4); this.gl.uniform4fv(r, v); }
    this.gl.uniformMatrix4fv(p.u("VP"), false, this.VP);
  }
  get mirror() { return this.pass === "mirror"; }

  letter(g: Tex, pos: V3, h: number, o: { ry?: number; rx?: number; rz?: number; cA?: V3; cB?: V3; cE?: V3; amt?: number; draw?: number; depth?: number; n?: number; chrome?: number; skew?: number } = {}) {
    const p = this.use("letter"); this.common(p); this.bind(p, "tx", g.tex); const n = this.mirror ? 2 : Math.min(12, o.n ?? 12), depth = o.depth ?? 1.4;
    this.f(p, { cA: o.cA ?? [1, 0.55, 0.85], cB: o.cB ?? [0.42, 0.16, 1], cE: o.cE ?? CY, amt: o.amt ?? 1, draw: o.draw ?? 2, chrome: o.chrome ?? 1 });
    const base = chain(move(...pos), turn("y", o.ry ?? 0), turn("x", o.rx ?? 0), turn("z", o.rz ?? 0)), sk: Mat = [1, o.skew ?? 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    for (let i = 0; i < n; i++) { const l = i / (n - 1); this.f(p, { layer: l }); this.gl.uniformMatrix4fv(p.u("M"), false, chain(base, move(0, 0, -l * depth), sk, size(h * g.asp, h, 1))); this.run("quad"); }
  }
  /** Everything drawn as light goes in here, after the solid things (and after the sky, which fills only what they left open). */
  lights(draw: () => void) { const gl = this.gl; if (!this.mirror) { this.sky(); this.sky = () => {}; } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); draw(); gl.disable(gl.BLEND); gl.depthMask(true); }
  holo(t: Tex, pos: V3, w: number, reveal: number, amt: number, o: { ry?: number; rx?: number; spread?: number } = {}) {
    if (amt <= 0.003) return; const p = this.use("holo"); this.common(p); this.bind(p, "tx", t.tex);
    for (let s = 0; s < (this.mirror ? 1 : 4); s++) { this.f(p, { slice: s, reveal, amt }); this.gl.uniformMatrix4fv(p.u("M"), false, chain(move(...pos), turn("y", o.ry ?? 0), turn("x", o.rx ?? 0), move(0, 0, s * (o.spread ?? w * 0.028)), size(w, w / t.asp, 1))); this.run("quad"); }
  }
  text(t: Tex, pos: V3, w: number, amt = 1, o: { ry?: number; rx?: number; gain?: number } = {}) {
    if (amt <= 0.003) return; const p = this.use("text"); this.common(p); this.bind(p, "tx", t.tex); this.f(p, { amt, gain: o.gain ?? 1.25 });
    this.gl.uniformMatrix4fv(p.u("M"), false, chain(move(...pos), turn("y", o.ry ?? 0), turn("x", o.rx ?? 0), size(w, w / t.asp, 1))); this.run("quad");
  }
  card(t: Tex, pos: V3, h: number, o: { ry?: number; rx?: number; rz?: number; amt?: number; lit?: number; cE?: V3 } = {}) {
    const p = this.use("card"); this.common(p); this.bind(p, "tx", t.tex); this.f(p, { amt: o.amt ?? 1, lit: o.lit ?? 0, cE: o.cE ?? GO, asp: t.asp });
    this.gl.uniformMatrix4fv(p.u("M"), false, chain(move(...pos), turn("y", o.ry ?? 0), turn("x", o.rx ?? 0), turn("z", o.rz ?? 0), size(h * t.asp, h, 1))); this.run("quad");
  }
  glow(pos: V3, r: number, col: V3, amt = 1) {
    if (amt <= 0.003) return; const p = this.use("glow"), v = this.view; this.common(p); this.f(p, { pos, size: r, col: col.map((c) => c * amt), right: [v[0], v[4], v[8]], upv: [v[1], v[5], v[9]] }); this.run("quad");
  }
  /** A flat ribbon of light, given as triangles. */
  tris(v: number[], col: V3) { const gl = this.gl, p = this.use("line"); this.common(p); this.f(p, { col }); gl.bindVertexArray(this.lineVa); gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, v.length / 3); }
  rect(x0: number, y0: number, x1: number, y1: number, z: number, col: V3) { this.tris([x0, y0, z, x1, y0, z, x0, y1, z, x1, y0, z, x1, y1, z, x0, y1, z], col); }
  cord(x: number, z: number, y0: number, y1: number, col: V3, w = 0.045) { this.rect(x - w, y0, x + w, y1, z, col.map((c) => c * 1.4) as V3); this.rect(x - w * 3.6, y0, x + w * 3.6, y1, z, col.map((c) => c * 0.2) as V3); }
  floor(y0: number, t0: number, cz = 0) { const p = this.use("tile"); this.common(p); this.f(p, { t0, y0, cz }); this.run("tiles"); }
  serpent(org: V3, grow: number, amt: number) { const p = this.use("serpent"); this.common(p); this.f(p, { org, grow, amt }); this.run("tube"); }
  well(w: [number, number, number, number], bottom: number, amt = 1) { const p = this.use("well"); this.common(p); this.f(p, { well: w, bottom, amt }); this.run("sheet"); }
  net(org: V3, haul: number, amt: number) { const p = this.use("net"); this.common(p); this.f(p, { org, haul, amt }); this.run("sheet"); }

  /** Draw one frame. `scene` is called twice above water: once for the reflection, once for the picture. */
  frame(air: Air, scene: (n: Neon) => void) {
    const gl = this.gl, c = air.cam; this.air = air; this.under = c.y < 0;
    const view = chain(turn("z", -c.roll), turn("x", -c.pitch), turn("y", -c.yaw), move(-c.x, -c.y, -c.z)), pr = persp(c.fov, this.W / this.H, 0.12, 700), VP = mul(pr, view), iVP = inv(VP);
    this.view = view; gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
    const sky = () => { const p = this.use("sky"); this.common(p); gl.uniformMatrix4fv(p.u("iVP"), false, iVP); this.run("full"); };
    gl.enable(gl.DEPTH_TEST);
    this.sky = sky; if (!this.under) { this.pass = "mirror"; gl.bindFramebuffer(gl.FRAMEBUFFER, this.mir.fb); gl.viewport(0, 0, this.mir.w, this.mir.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.VP = VP; sky(); this.VP = mul(VP, size(1, -1, 1)); scene(this); }
    this.pass = "main"; this.VP = VP; gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms); gl.viewport(0, 0, this.W, this.H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (c.y > -90) { const p = this.use("sea"); this.common(p); this.bind(p, "refl", this.mir.tex, 1); this.f(p, { res: [this.W, this.H] }); this.run("sea"); }
    if (this.under && air.walls !== false) for (const side of [-1, 1]) { const p = this.use("wall"); this.common(p); this.f(p, { side, uOpen: [...(air.open ?? [0, 0, 1]), 0] }); this.run("wall"); }
    scene(this);
    if (this.under) this.lights(() => { const p = this.use("particles"); this.common(p); this.f(p, { px: this.H, rise: air.dust ?? 1 }); this.run("dust"); });
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.hdr.fb); gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST); let src = this.hdr;
    this.bl.forEach(([a, b], i) => {
      const to = (t: Target) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.w, t.h); };
      to(a); let p = this.use("down"); this.bind(p, "s", src.tex); this.f(p, { thr: i ? -1 : 0.55, px: [1 / src.w, 1 / src.h] }); this.run("full"); p = this.use("blur");
      for (let k = 0; k < (i ? 2 : 1); k++) { to(b); this.bind(p, "s", a.tex); this.f(p, { d: [1 / a.w, 0] }); this.run("full"); to(a); this.bind(p, "s", b.tex); this.f(p, { d: [0, 1 / a.h] }); this.run("full"); }
      src = a;
    });
    { const [, b] = this.bl[0]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.viewport(0, 0, b.w, b.h); const p = this.use("glowsum"); this.bl.forEach(([a], i) => this.bind(p, `b${i}`, a.tex, i)); this.run("full"); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.W, this.H); const p = this.use("comp"); this.bind(p, "s", this.hdr.tex, 0); this.bind(p, "g", this.bl[0][1].tex, 1);
    const sm = air.smear ?? 0; this.f(p, { uT: air.t, calm: 0.5 * (air.caption ?? 0), ca: air.ca ?? 0.0035 + 0.012 * sm, smear: sm, flash: air.flash ?? 0, flashCol: air.flashCol ?? [0.55, 0.95, 1], fade: air.fade ?? 1 }); this.run("full"); gl.activeTexture(gl.TEXTURE0); gl.finish();
  }
}
type Target = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };
