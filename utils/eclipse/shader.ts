// The whole eclipse is computed per pixel, so there are no images to load and
// it stays sharp while the disc grows to fill the screen.

export const SKY_VERT = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0., 1.); }`;

export const SKY_FRAG = `
precision highp float;
uniform vec2 res;        // canvas size, device px
uniform float dpr;
uniform vec2 sun, moon;  // centres
uniform float R;         // radius of both discs
uniform vec2 dir;        // towards the last exposed sunlight
uniform float reach;     // how far along dir the light sits: .55 (day) to 1 (totality)
uniform float disk;      // 1 while the sun's surface is visible
uniform float corona, bead, open, spin, t;
uniform vec4 copy;       // text block: centre, half size
uniform float calm;      // how much to flatten the rays behind it
uniform vec3 field0, field1, sunEdge, moonCol, gold, trim, space;

const float TAU = 6.2831853;
const vec3 FILL = vec3(-.45, -.62, .643);  // weak light from the upper left

float h1(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(float x, float per) {
  float i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(h1(mod(i, per)), h1(mod(i + 1., per)), f);
}

// Hard shapes with one pixel of softness at the edge.
float inside(float d) { return clamp(d + .5, 0., 1.); }
float line(float v, float w) { return inside(w * .5 - abs(v)); }

vec3 lin(vec3 v) { return v * v; }
// Light adds up in linear space, then highlights roll off like a photograph.
vec3 film(vec3 v) {
  return sqrt(mix(v, .6 + .4 * (1. - exp(-(v - .6) / .4)), step(.6, v)));
}

float streamers(float a, float x, float o) {
  float len = .22 + 1.5 * noise(a * 13. + o, 13.) * noise(a * 31. + o, 31.) * noise(a * 170., 170.);
  float s = noise(a * 430., 430.);
  return (.25 + 1.5 * s * s) * pow(max(0., 1. - x / len), 1.7);
}

vec3 stars(vec3 c, vec2 p) {
  vec2 u = (p - sun) / (res.y * mix(.3, 1., open)) * 15. + 40., id = floor(u);
  float r = h2(id);
  vec2 o = vec2(h2(id + 7.), h2(id + 19.)) * .7 + .15;
  float s = smoothstep(.055 * (.4 + r), 0., length(fract(u) - o)) * step(.55, r);
  return mix(c, r > .93 ? vec3(.99, .83, .3) : vec3(.9),
    s * smoothstep(.35, 1., open) * (.4 + .6 * h2(id + 3.)));
}

float frame(vec2 p) {
  vec2 e = min(p, res - p);
  float s = (res.x < res.y ? 9. : 15.) * dpr;
  float f = min(min(e.x, e.y), min(max(e.x - 2. * s, e.y - s), max(e.x - s, e.y - 2. * s))) - s * 1.35;
  return max(line(f, 2.5 * dpr), line(f - 6. * dpr, dpr)) * .9;
}

// A surface lit by the sun (a point just above the panel) and the fill light.
vec3 shade(vec3 alb, vec3 n, vec3 L, float att, float metal) {
  vec3 up = vec3(0., 0., 1.);
  float key = max(dot(n, L), 0.) * att, fill = max(dot(n, FILL), 0.);
  vec3 falloff = mix(vec3(.95, .703, .38), vec3(1.), min(att, 1.));
  vec3 ambient = vec3(1., .84, .6) * (.3 + .42 * fill) * (1. + (1. - reach) * 1.1);
  float shine = pow(max(dot(n, normalize(L + up)), 0.), 36.) * att * mix(.12, 1.5, metal)
    + pow(max(dot(n, normalize(FILL + up)), 0.), 24.) * mix(.012, .45, metal);
  return alb * falloff * (ambient + 1.05 * key) + mix(vec3(.9, .55, .25), alb, metal) * shine;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y), q = p - sun;
  float d = length(q), D = d / R, x = max(0., D - 1.);
  float a = atan(q.y, q.x) / TAU + .5;
  float near = 1. - smoothstep(0., .5, open);
  vec2 er = q / max(d, 1.), et = vec2(-er.y, er.x), lq = q - dir * R * reach;
  float ld = length(lq) / R, att = 1. / (1. + ld * ld * .16), facing = .5 + .5 * dot(er, dir);
  vec3 L = normalize(vec3(-lq / R, .75)), brass = lin(gold);

  // The panel: 48 folded ridges in three lengths, standing off a flat field.
  float w = fract(a + spin), tier = mod(floor(w * 48.), 4.);
  float len = tier < .5 ? 1e3 : (tier > 1.5 && tier < 2.5 ? 2.9 : 2.05);
  float s = fract(w * 48.) - .5, arc = d / 48. * TAU, side = (.28 - abs(s)) * arc, end = (len - D) * R;
  float across = inside(side), ray = across * inside(end);
  float fold = clamp(s * arc / dpr, -1., 1.), lip = 1. - smoothstep(0., .05 * R, end);
  vec3 n = normalize(vec3(et * fold * .62 * (1. - lip * .6) + er * lip * .9, 1.));
  float shadow = 1. - .42 * exp(-max(-side, 0.) / (.05 * R + .05 * arc)) * (1. - ray) * step(D, len);
  float past = D - len;
  shadow *= 1. - .5 * across * step(0., past) * exp(-max(past, 0.) * 5.);
  float rings = line(d - 2.05 * R, 1.5 * dpr) + line(d - 2.9 * R, 1.5 * dpr);

  vec3 flat0 = shade(lin(field0), vec3(0., 0., 1.), L, att * 1.15, 0.);
  vec3 c = mix(flat0 * shadow, shade(mix(lin(field0), lin(field1), .85), n, L, att * 1.15, .15), ray);
  c = mix(c, shade(brass, normalize(vec3(er * .35, 1.)), L, att, 1.) * .8, rings * (1. - ray * .6) * .75);
  // Behind the paragraph the relief sinks into the field.
  vec2 bx = max(abs(p - copy.xy) - copy.zw, 0.);
  c = mix(c, mix(flat0, lin(field1), .12), calm * (1. - smoothstep(0., 90. * dpr, length(bx))));
  c += brass * exp(-x * 5.) * .35 * corona * (.4 + facing);
  c = mix(c, lin(trim) * mix(.75, 1.25, att), frame(p));

  // The sun: far brighter than anything it lights, dimmer at its limb.
  float mu = sqrt(max(0., 1. - D * D)), sd = inside(R - d) * disk;
  vec3 glow = mix(lin(sunEdge), vec3(1., .9, .68), .35);
  c += glow * (exp(-x * 7.) * .55 + exp(-x * 1.9) * .22) * disk * (1. - sd) * (.35 + .65 * facing);
  c = mix(c, mix(lin(sunEdge) * vec3(1.1, .8, .6), vec3(2.4, 2.1, 1.5), smoothstep(0., .95, mu)), sd);

  // Totality: the corona, brightest beside the last sunlight.
  if (corona > .001) {
    float cs = streamers(w, x, 0.) + streamers(fract(a - spin * .8 + .37), x, 5.);
    c += mix(brass, vec3(1., .93, .78), exp(-x * 9.))
      * (cs * .5 + exp(-x * 10.) * 1.1 + exp(-x * 3.) * .11) * corona * (.62 + .6 * facing) * step(1., D);
    c = mix(c, vec3(1.7, 1.5, 1.15), inside(R * 1.006 - d) * corona);
  }

  // The moon: a dark sphere with light grazing its edge. It opens onto space.
  vec2 mq = (p - moon) / R;
  float ml = length(mq), mz = sqrt(max(0., 1. - ml * ml));
  vec3 mn = vec3(mq, mz), mc = lin(mix(moonCol, space, smoothstep(.2, .9, open)));
  float graze = pow(1. - mz, 3.5) * pow(max(0., dot(mq / max(ml, .001), dir)), 1.6), body = max(dot(mn, FILL), 0.);
  mc += near * (brass * (graze * .55 + body * body * .02)
    + vec3(1., .85, .65) * .026 * pow(max(dot(mn, normalize(FILL + vec3(0., 0., 1.))), 0.), 10.));
  if (open > .01) mc = lin(stars(sqrt(mc), p));
  c = mix(c, mc, inside((1.002 - ml) * R));

  // Glare spills over the moon's edge, and the bead of the diamond ring.
  c += glow * exp(-length(q - dir * R * mix(.95, 1., corona)) / R * 4.2) * .3 * disk * near;
  float l = length(q - dir * R * 1.004) / R;
  c += (vec3(1., .96, .88) * (exp(-l * l * 1500.) * 5. + exp(-l * 26.) * 1.5)
    + mix(brass, vec3(1., .8, .5), .4) * (exp(-l * 7.) * .34 + exp(-l * 2.4) * .09)) * bead;

  // A little noise hides banding in the dark gradients.
  gl_FragColor = vec4(film(c) + (h2(gl_FragCoord.xy + fract(t)) - .5) / 255., 1.);
}`;

export const WORD_VERT = `
attribute vec2 a, uv;
attribute float o;
uniform vec2 res;
varying vec2 v;
varying float f;
void main() { v = uv; f = o; gl_Position = vec4(a.x / res.x * 2. - 1., 1. - a.y / res.y * 2., 0., 1.); }`;

export const WORD_FRAG = `
precision mediump float;
uniform sampler2D tex;
varying vec2 v;
varying float f;
void main() { float m = texture2D(tex, v, -.6).a * f; gl_FragColor = vec4(vec3(1., .973, .91) * m, m); }`;
