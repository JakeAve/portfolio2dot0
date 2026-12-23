import { SKY_FRAG, SKY_VERT, WORD_FRAG, WORD_VERT } from "./shader.ts";

export const GROUPS = [
  [
    "MCP",
    "LangGraph",
    "Agent Orchestration",
    "A2A",
    "LLM Observability",
    "Prompt Versioning",
    "Model Evaluation",
    "Speech-to-Text",
    "Ollama",
  ],
  [
    "CSS",
    "Fresh",
    "HTML",
    "Next.js",
    "React",
    "THREE JS",
    "Tailwind",
    "Typescript",
  ],
  [
    "Node.js",
    "Deno",
    "ExpressJS",
    "GraphQL",
    "RESTful APIs",
    "WebRTC",
    "WebSockets",
    "OAuth",
    "RBAC",
  ],
  [
    "AWS",
    "CI/CD",
    "Datadog",
    "Docker",
    "Firebase",
    "Jest",
    "Kubernetes",
    "MongoDB",
    "Postgres",
    "Redis",
  ],
];
export const SKILLS = GROUPS.flat();

// Stop 0 is the crescent and paragraph, 1 is totality with every name, then
// one stop per group. At END the disc has opened onto the next section.
export const STOPS = 2 + GROUPS.length;
export const END = STOPS;

const { sin, cos, abs, floor, min, max, PI, hypot, exp, log, round, sign } =
  Math;
const TAU = PI * 2;
const N = SKILLS.length;
const groupOf = GROUPS.flatMap((g, k) => g.map(() => k));
let count = 0;
const groupMid = GROUPS.map((g) => (count += g.length) - (g.length + 1) / 2);

const clamp = (v: number, a = 0, b = 1) => max(a, min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  v = clamp((v - a) / (b - a));
  return v * v * (3 - 2 * v);
};

/** Where the sun sits at scroll position `p` (in stops), in CSS px. */
export function pose(w: number, h: number, p: number) {
  const narrow = h >= w; // matches the `landscape:` classes on the text
  const m = min(w, h) / 2;
  const toCentre = smooth(.05, .95, p);
  const toLeft = smooth(.05, .95, p - 1);
  const open = smooth(.04, .96, p - (END - 1));
  const at = (a: number, b: number, c: number) =>
    lerp(lerp(a, b, toCentre), c, toLeft);
  const x = at(narrow ? w * .5 : w * .7, w / 2, narrow ? w * .02 : w * .27);
  const y = at(
    narrow ? h * .7 : h / 2,
    h * (narrow ? .48 : .49),
    h * (narrow ? .47 : .49),
  );
  const full = m * (narrow ? .4 : .41);
  const base = at(narrow ? w * .27 : h * .3, full, narrow ? w * .34 : h * .3);
  const cover = hypot(max(x, w - x), max(y, h - y)) * 1.06;
  const R = base * exp(log(max(1.01, cover / base)) * open);
  return { narrow, m, x, y, R, full, toLeft, open };
}

type RGB = number[];
const rgb = (h: string): RGB =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mix = (a: RGB, b: RGB, t: number) => a.map((v, i) => lerp(v, b[i], t));

// day: the field before the moon arrives [edge, ray]. dusk: at totality.
const LIGHT = {
  day: ["#fddc80", "#ffefb6"].map(rgb),
  dusk: ["#9a3d06", "#b9520c"].map(rgb),
  sun: rgb("#f58a07"),
  moon: rgb("#2a1206"),
  gold: rgb("#ffd98a"),
  trim: rgb("#3a1a06"),
};
const DARK: typeof LIGHT = {
  day: ["#7f3405", "#a14808"].map(rgb),
  dusk: ["#341404", "#5a2706"].map(rgb),
  sun: rgb("#f7a823"),
  moon: rgb("#170903"),
  gold: rgb("#ffc55c"),
  trim: rgb("#fff3dc"),
};
const SPACE = rgb("#171717"); // gray-900, the projects section

const ATLAS = 2048;
const ROW = ATLAS / 18;
const EM = 84;

function program(gl: WebGLRenderingContext, vert: string, frag: string) {
  const p = gl.createProgram()!;
  for (
    const [type, src] of [
      [gl.VERTEX_SHADER, vert],
      [gl.FRAGMENT_SHADER, frag],
    ] as const
  ) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, "a");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) ?? "Eclipse shader failed");
  }
  return p;
}

export interface Frame {
  w: number;
  h: number;
  dpr: number;
  /** Scroll position in stops */
  p: number;
  /** Seconds, for the slow turn of the rays */
  t: number;
  dark: boolean;
  /** The text block, in CSS px */
  copy: { x: number; y: number; w: number; h: number };
}

/** Returns a draw function. Throws if WebGL or the shaders are unavailable. */
export function createScene(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) throw new Error("WebGL is unavailable");
  const sky = program(gl, SKY_VERT, SKY_FRAG);
  const words = program(gl, WORD_VERT, WORD_FRAG);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const verts = new Float32Array(N * 30);
  const wordBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, wordBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, verts.byteLength, gl.DYNAMIC_DRAW);

  // Every skill name, drawn once into one texture.
  const atlas = document.createElement("canvas");
  atlas.width = atlas.height = ATLAS;
  const g = atlas.getContext("2d")!;
  g.font = `400 ${EM}px "Josefin Sans", sans-serif`;
  g.textBaseline = "middle";
  g.fillStyle = "#fff";
  const widths = SKILLS.map((s, i) => {
    g.fillText(
      s,
      (i % 2) * ATLAS / 2 + 8,
      (floor(i / 2) + .5) * ROW + EM * .08,
    );
    return g.measureText(s).width;
  });
  const widest = max(...widths) / EM;
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );

  const at = new Map<string, WebGLUniformLocation | null>();
  const set = (name: string, ...v: number[]) => {
    if (!at.has(name)) at.set(name, gl.getUniformLocation(sky, name));
    const u = at.get(name)!;
    if (v.length === 1) gl.uniform1f(u, v[0]);
    else if (v.length === 2) gl.uniform2fv(u, v);
    else if (v.length === 3) gl.uniform3fv(u, v);
    else gl.uniform4fv(u, v);
  };
  const wordRes = gl.getUniformLocation(words, "res");
  const wordAttrs = ([["a", 2, 0], ["uv", 2, 8], ["o", 1, 16]] as const).map((
    [name, size, offset],
  ) => ({ loc: gl.getAttribLocation(words, name), size, offset }));

  return ({ w, h, dpr: d, p, t, dark, copy }: Frame) => {
    const W = round(w * d), H = round(h * d);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const { narrow, m, x, y, R, full, toLeft, open } = pose(w, h, p);
    const pal = dark ? DARK : LIGHT;
    const dusk = smooth(.2, .95, p);
    const apart = p < 0
      ? lerp(.6, 2.3, smooth(0, 1, -p))
      : lerp(.6, 0, smooth(0, .95, p));
    const beadAngle = lerp(
      PI - .72 + sin(t * .2) * .12,
      sin(t * .25) * .05,
      toLeft,
    );

    gl.viewport(0, 0, W, H);
    gl.useProgram(sky);
    gl.disable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    set("res", W, H);
    set("dpr", d);
    set("sun", x * d, y * d);
    set(
      "moon",
      (x + cos(-.72) * apart * R) * d,
      (y + sin(-.72) * apart * R) * d,
    );
    set("R", R * d);
    set("dir", cos(beadAngle), sin(beadAngle));
    set("reach", lerp(.55, 1, smooth(.1, .9, p)));
    set("disk", 1 - smooth(.88, .96, p));
    set("corona", smooth(.7, .97, p) * (1 - smooth(.4, .85, open)));
    set("bead", smooth(.86, 1, p) * (1 - smooth(.3, .7, open)));
    set("open", open);
    set("spin", t * .0016 + p * .05);
    set("t", t);
    set(
      "copy",
      (copy.x + copy.w / 2) * d,
      (copy.y + copy.h / 2) * d,
      copy.w / 2 * d,
      copy.h / 2 * d,
    );
    set("calm", .9 * (1 - smooth(.1, .6, p)));
    set("field0", ...mix(pal.day[0], pal.dusk[0], dusk));
    set("field1", ...mix(pal.day[1], pal.dusk[1], dusk));
    set("sunEdge", ...pal.sun);
    set("moonCol", ...pal.moon);
    set("gold", ...pal.gold);
    set("trim", ...mix(pal.trim, pal.gold, dusk));
    set("space", ...SPACE);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // The names: a full ring at totality, then a wheel that turns each group
    // to the front, enlarged.
    const gone = 1 - smooth(.05, .38, p - (END - 1));
    if (p < .6 || gone <= 0) return;
    const turn = clamp(p - 2, 0, GROUPS.length - 1);
    const from = min(GROUPS.length - 2, floor(turn));
    const front = lerp(
      groupMid[from],
      groupMid[from + 1],
      smooth(.08, .92, turn - from),
    );
    const half = 5; // names either side of the front that get wide spacing
    const wide = lerp(TAU / N, .15, toLeft);
    const tight = (PI - half * wide) / (N / 2 - half);
    const r0 = R * lerp(1.27, 1.24, toLeft);
    const small = lerp(
      min((m - full * 1.27 - 6) / widest, m * .066),
      narrow ? max(10, w * .014) : h * .0195,
      toLeft,
    );
    const big = min(
      (narrow ? w * .98 - x - r0 : w * .4) / widest,
      narrow ? w * .056 : h * .05,
    );
    let j = 0;
    SKILLS.forEach((_, i) => {
      let off = i - front;
      off -= round(off / N) * N;
      const angle = sign(off) *
          (min(abs(off), half) * wide + max(0, abs(off) - half) * tight) -
        (1 - toLeft) * PI / 4;
      const on = smooth(0, 1, 1 - abs(p - 2 - groupOf[i])) *
        (p < 2 ? toLeft : 1);
      const arrive = smooth(.68 + .2 * i / N, .84 + .16 * i / N, p);
      const dim = .2 + .3 * smooth(PI * .95, PI * .3, abs(angle));
      const alpha = lerp(lerp(.92, dim, toLeft), 1, on) * gone * arrive;
      const k = lerp(small, big, on) / EM;
      const r = r0 + on * R * .05 - (1 - arrive) * R * .2;
      const ca = cos(angle), sa = sin(angle);
      const flip = ca < -.001; // keep names on the left readable
      const near = r - 8 * k, far = r + (widths[i] + 8) * k, tall = ROW * k / 2;
      const u0 = (i % 2) * ATLAS / 2, u1 = u0 + widths[i] + 16;
      const v0 = floor(i / 2) * ROW, v1 = v0 + ROW;
      for (const c of [0, 1, 2, 0, 2, 3]) {
        const outer = c === 1 || c === 2, lower = c > 1;
        const along = outer ? far : near, across = lower ? tall : -tall;
        verts[j++] = (x + ca * along - sa * across) * d;
        verts[j++] = (y + sa * along + ca * across) * d;
        verts[j++] = (outer !== flip ? u1 : u0) / ATLAS;
        verts[j++] = (lower !== flip ? v1 : v0) / ATLAS;
        verts[j++] = alpha;
      }
    });
    gl.useProgram(words);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER, wordBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts);
    for (const { loc, size, offset } of wordAttrs) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 20, offset);
    }
    gl.uniform2f(wordRes, W, H);
    gl.drawArrays(gl.TRIANGLES, 0, N * 6);
  };
}
