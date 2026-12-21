/* Generated from runtime/mxdify.js by tools/site_scenes.py: the same shaders Mxdify draws inside Spotify. */
(() => {
  const GLSL_HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes; uniform float uTime; uniform vec3 uC1, uC2, uC3;
uniform sampler2D uTex0, uTex1; uniform float uMix, uHasTex; uniform vec2 uMouse;
varying vec2 vUv;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y); }
float fbm(vec2 p) { float v = 0., a = .5; mat2 r = mat2(.8, .6, -.6, .8); for (int i = 0; i < 5; i++) { v += a * noise(p); p = r * p * 2.02; a *= .5; } return v; }
vec3 art(vec2 uv, float bias) { return mix(texture2D(uTex0, uv, bias).rgb, texture2D(uTex1, uv, bias).rgb, uMix); }
vec2 coverFit(vec2 uv) { float a = uRes.x / uRes.y; return (uv - .5) * (a > 1. ? vec2(1., 1. / a) : vec2(a, 1.)) + .5; }
float stars(vec2 p, float dens, float t) { vec2 g = floor(p); vec2 f = fract(p) - .5; float h = hash(g);
  vec2 o = (vec2(hash(g + 3.1), hash(g + 7.7)) - .5) * .7; float d = length(f - o);
  return step(1. - dens, h) * smoothstep(.09, 0., d) * (.55 + .45 * sin(t * (1. + h * 3.) + h * 50.)); }
vec3 grain(vec3 c, vec2 uv) { return c + (hash(uv * uRes + fract(uTime * 7.)) - .5) * .025; }
`;
  const SCENES = {
    liquid: { name: 'Liquid', desc: 'Slow flowing color, like ink in water', cat: 'abstract', frag: `
void main() {
  vec2 uv = vUv; vec2 p = (uv - .5) * vec2(uRes.x / uRes.y, 1.);
  float t = uTime * .055;
  vec2 q = vec2(fbm(p * 1.3 + vec2(0., t)), fbm(p * 1.3 + vec2(5.2, -t)));
  vec2 r = vec2(fbm(p * 1.5 + 3. * q + vec2(1.7, 9.2) + t * .7), fbm(p * 1.5 + 3. * q + vec2(8.3, 2.8) - t * .5));
  float f = fbm(p * 1.1 + 2.6 * r);
  vec3 col = mix(uC3 * .7 + uC1 * .08, uC1, smoothstep(.2, .8, f));
  col = mix(col, uC2 * 1.1, smoothstep(.35, .9, r.x) * .9);
  col = mix(col, mix(uC1, vec3(1.), .5), pow(smoothstep(.5, 1., q.y * f * 1.8), 2.) * .7);
  col = pow(col, vec3(.9));
  col *= 1. - .55 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    cover: { name: 'Living cover', desc: 'Your album art, melted into slow motion', tex: true, cat: 'abstract', frag: `
vec3 swirl(vec2 p, float k, float t, float bias) {
  vec2 c = p - .5; float a = t * k + length(c) * 1.4;
  mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a));
  return art(r * c * (1.05 + .22 * sin(t * .6 + k * 3.)) + .5, bias);
}
void main() {
  vec2 uv = vUv; vec2 p = coverFit(uv);
  float t = uTime * .045;
  vec2 w = vec2(fbm(p * 2.2 + t), fbm(p * 2.2 - t + 3.)) - .5;
  vec3 col;
  if (uHasTex > .5) {
    col = swirl(p + w * .28, .7, t, 5.) * .5 + swirl(p.yx + w * .35, -.5, t + 2., 5.5) * .3 + swirl(1. - p + w * .22, .35, t + 5., 6.) * .2;
    col = mix(col, col * col * 1.7, .3);
  } else {
    float f = fbm(p * 2.5 + w * 2. + t);
    col = mix(uC3, uC1, f); col = mix(col, uC2, smoothstep(.5, .9, fbm(p * 3. - t)));
  }
  col *= .92 - .4 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    rain: { name: 'Rain on glass', desc: 'Drops sliding down a fogged window', tex: true, cat: 'city', frag: `
vec3 bokeh(vec2 uv, float soft) {
  vec2 p = uv * vec2(uRes.x / uRes.y, 1.);
  vec3 col = mix(uC3 * .6, uC3 * .25 + vec3(.01, .02, .04), uv.y);
  for (int l = 0; l < 3; l++) {
    float fl = float(l); float sc = 5. + fl * 3.;
    vec2 g = p * sc + vec2(fl * 7.3, fl * 3.1); vec2 id = floor(g); vec2 f = fract(g) - .5;
    float h = hash(id + fl);
    vec2 o = (vec2(hash(id + 2.2), hash(id + 5.5)) - .5) * .6;
    float r = mix(.18, .42, hash(id + 8.8));
    float d = length(f - o);
    float on = step(.45, h) * smoothstep(.15, .45, 1. - uv.y);
    vec3 lc = h > .8 ? mix(uC1, vec3(1.), .2) : h > .62 ? vec3(1., .62, .28) : mix(uC2, vec3(.3, .8, 1.), .5);
    col += lc * on * smoothstep(r, r - .02 - soft * .05, d) * (.35 + .3 * hash(id + 4.4)) * (.6 + .4 * sin(uTime * .5 + h * 20.));
  }
  return col;
}
vec3 bg(vec2 uv, float bias) {
  if (uHasTex > .5) return art(coverFit(uv), bias) * .8 + bokeh(uv, 1.) * .25;
  return bokeh(uv, bias / 6.);
}
// small droplets that appear and dry up
vec3 dots(vec2 uv, float t) {
  vec2 a = vec2(uRes.x / uRes.y, 1.) * 38.;
  vec2 g = uv * a; vec2 id = floor(g); vec2 f = fract(g) - .5;
  vec2 o = (vec2(hash(id + 1.3), hash(id + 7.1)) - .5) * .6;
  float r = mix(.14, .34, hash(id + 3.3));
  float life = fract(t * .04 + hash(id));
  float alive = smoothstep(0., .04, life) * smoothstep(1., .55, life) * step(.5, hash(id + 9.1));
  vec2 d = f - o; float m = smoothstep(r, r * .55, length(d)) * alive;
  return vec3(d * m * .9 / a, m);
}
// bigger drops that slide down and leave a clear trail
vec3 slides(vec2 uv, float t, float s) {
  float asp = uRes.x / uRes.y;
  vec2 a = vec2(asp * 4.5, 1.8) * s;
  vec2 g = uv * a; float col = floor(g.x); float n = hash(vec2(col, s * 13.));
  g.y += t * (.22 + .25 * n) + n * 9.;
  vec2 id = floor(g); vec2 f = fract(g) - .5;
  float h = hash(id + s);
  float wob = sin(g.y * 9. + h * 30.) * .05 + sin(g.y * 3.1) * .04;
  vec2 c = vec2((h - .5) * .45 + wob, -.25 + .1 * sin(h * 20.));
  vec2 k = vec2(asp / a.x, 1. / a.y);                         // cell size in screen units
  vec2 d = (f - c) * k * vec2(1., .82);
  float rr = mix(.01, .022, h) * 1.25;
  float drop = smoothstep(rr, rr * .55, length(d)) * step(.35, h);
  float above = smoothstep(c.y, c.y + .04, f.y);
  float lane = smoothstep(.05, .0, abs(f.x - c.x)) * above * step(.35, h);
  float tr = fract(f.y * 7.);
  vec2 td = vec2(f.x - c.x, tr - .5) * vec2(k.x, k.y / 7.);
  float trail = smoothstep(.006, .003, length(td)) * lane * (1. - f.y) * step(.4, hash(vec2(id.x, floor(f.y * 7.) + id.y * 7.)));
  vec2 off = d / rr * drop * .02 + td * trail * 2.;
  return vec3(off, max(drop, trail));
}
void main() {
  vec2 uv = vUv; float t = uTime;
  vec3 a = dots(uv, t), b = slides(uv, t, 1.), c = slides(uv + vec2(.37, .19), t * 1.2, 1.7);
  vec2 off = a.xy * 1.6 + b.xy + c.xy;
  float clear = clamp(a.z + b.z + c.z, 0., 1.);
  float laneClear = clamp(b.z + c.z, 0., 1.);
  vec3 fog = bg(uv, 6.);
  vec3 sharp = bg(uv - off * 9., 1.);
  vec3 col = mix(fog * .75 + .04, sharp * 1.15, clear);
  col *= 1. - .35 * smoothstep(.0, .015, length(off)) * clear;
  col += vec3(.22) * smoothstep(.006, .014, -off.y + off.x * .5) * clear;
  col *= 1. - .45 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    synthwave: { name: 'Neon drive', desc: 'Retro sunset and an endless grid', cat: 'city', frag: `
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = vec2((uv.x - .5) * asp, uv.y);
  float hor = .4, t = uTime;
  vec3 skyTop = mix(uC3 * .5, vec3(.03, .01, .09), .6), skyLow = mix(uC1, vec3(1., .3, .55), .55);
  vec3 col = mix(skyLow * .9, skyTop, pow(smoothstep(hor, 1., uv.y), .6));
  col += vec3(1.) * stars(p * 90., .04, t) * smoothstep(hor + .25, 1., uv.y);
  vec2 sc = vec2(0., hor + .19); float sr = .19; float sd = length(p - sc);
  vec3 sunC = mix(vec3(1., .9, .35), mix(uC1, vec3(1., .15, .55), .4), smoothstep(sc.y + sr, sc.y - sr, p.y));
  float below = clamp((sc.y + .02 - p.y) / (sr * 1.1), 0., 1.);
  float band = fract((p.y - sc.y) * 22. + t * .25);
  float cut = step(below * .85 + .04, band);
  float sun = smoothstep(sr, sr - .003, sd) * mix(1., cut, step(.001, below));
  col += sunC * .45 * exp(-max(sd - sr, 0.) * 7.) * step(hor, uv.y);
  col = mix(col, sunC, sun * step(hor, uv.y));
  float m1 = hor + .085 * fbm(vec2(p.x * 2.2 + 3., 0.)) + .04 * (1. - abs(sin(p.x * 1.4)));
  float m2 = hor + .05 * fbm(vec2(p.x * 3.4 + 9., 1.));
  vec3 mc = mix(uC3 * .25, vec3(.06, .01, .12), .5);
  col = mix(col, mc + uC1 * .12 * smoothstep(m1 - .06, m1, uv.y), smoothstep(m1, m1 - .002, uv.y) * step(hor, uv.y));
  col = mix(col, mc * .7, smoothstep(m2, m2 - .002, uv.y) * step(hor, uv.y));
  if (uv.y < hor) {
    float d = hor - uv.y; float z = .14 / d;
    float gx = abs(fract(p.x * z * 2.4) - .5), gz = abs(fract(z * 1.5 + t * .55) - .5);
    float w = .02 + .01 * z;
    float line = max(smoothstep(w + .02, w, gx), smoothstep(w * .6 + .02, w * .6, gz));
    vec3 floorC = mix(vec3(.02, .0, .05), uC3 * .2, .5);
    vec3 lineC = mix(uC1, vec3(1., .2, .9), .35);
    float fade = smoothstep(0., .06, d);
    col = floorC + lineC * line * fade * (1.2 - d * 1.4) + lineC * .35 * exp(-d * 18.);
  }
  col += mix(uC1, vec3(1., .3, .6), .5) * .25 * exp(-abs(uv.y - hor) * 30.);
  col *= 1. - .4 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    aurora: { name: 'Northern lights', desc: 'Aurora curtains over a snowy ridge', cat: 'nature', frag: `
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = vec2((uv.x - .5) * asp, uv.y); float t = uTime * .5;
  vec3 col = mix(vec3(.01, .02, .05) + uC3 * .2, vec3(.0, .01, .03), uv.y);
  col += vec3(.85, .9, 1.) * stars(p * 110., .05, uTime) * .8;
  vec3 g1 = mix(uC1, vec3(.25, 1., .6), .5), g2 = mix(uC2, vec3(.5, .3, 1.), .4);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float base = .5 + fi * .055 + .09 * sin(p.x * (1.1 + fi * .3) + t * .35 + fi * 1.7) + .07 * (fbm(vec2(p.x * 1.4 + fi * 3., t * .12)) - .5);
    float rays = .55 + .45 * noise(vec2(p.x * 34. + fi * 11., t * .9));
    float h = uv.y - base;
    float curtain = smoothstep(-.015, .01, h) * exp(-max(h, 0.) * (5. + fi * 1.5)) * rays;
    vec3 c = mix(g1, g2, smoothstep(.0, .25, h) + fi * .18);
    col += c * curtain * (.55 - fi * .08);
  }
  float lake = .2;
  float ridge = lake + .05 + .08 * fbm(vec2(p.x * 1.6, 2.)) + .035 * fbm(vec2(p.x * 6., 5.));
  vec3 rock = vec3(.015, .02, .035) + g1 * .05 * smoothstep(ridge - .08, ridge, uv.y);
  col = mix(col, rock, smoothstep(ridge + .002, ridge - .002, uv.y));
  if (uv.y < lake) {
    float dl = lake - uv.y;
    float rh = .05 + .08 * fbm(vec2(p.x * 1.6, 2.));
    float ry = .4 + max(dl - rh * .8, 0.) * 1.5;
    float rip = .004 * sin(uv.y * 260. + uTime * 1.5) + .003 * noise(vec2(p.x * 20., uv.y * 80. + uTime));
    vec3 refl = vec3(0.);
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float base = .5 + fi * .055 + .09 * sin((p.x + rip) * (1.1 + fi * .3) + t * .35 + fi * 1.7) + .07 * (fbm(vec2(p.x * 1.4 + fi * 3., t * .12)) - .5);
      float h = ry - base;
      refl += mix(g1, g2, fi * .18) * smoothstep(-.015, .01, h) * exp(-max(h, 0.) * (5. + fi * 1.5)) * (.5 - fi * .08);
    }
    refl = mix(refl, rock, smoothstep(rh * .8 + .002, rh * .8 - .002, dl));
    col = vec3(.01, .02, .035) + refl * 1.05 * (1. - dl * 2.);
    col += vec3(.6) * smoothstep(.002, .0, abs(uv.y - lake + .001)) * .08;
  }
  col *= 1. - .35 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    ocean: { name: 'Moonlit sea', desc: 'Moonlight glittering on slow waves', cat: 'nature', frag: `
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = vec2((uv.x - .5) * asp, uv.y); float t = uTime;
  float hor = .42;
  vec3 skyHi = vec3(.01, .02, .06) + uC3 * .25, skyLo = mix(uC2, vec3(.35, .45, .7), .5) * .45;
  vec3 col = mix(skyLo, skyHi, pow(smoothstep(hor, 1., uv.y), .7));
  vec2 mc = vec2(.28 * asp * .5, .74); float md = length(p - mc);
  vec3 moonC = vec3(1., .97, .9);
  col += moonC * .35 * exp(-md * 5.) + moonC * .15 * exp(-md * 1.5);
  col += vec3(.9, .92, 1.) * stars(p * 100., .04, t) * smoothstep(hor + .1, 1., uv.y) * smoothstep(.06, .25, md);
  float moon = smoothstep(.055, .052, md);
  float crater = .9 - .12 * fbm((p - mc) * 40.);
  col = mix(col, moonC * crater, moon);
  float cl = fbm(vec2(p.x * 1.2 + t * .01, uv.y * 4.)) * smoothstep(hor + .05, .65, uv.y) * smoothstep(.95, .6, uv.y);
  col = mix(col, skyLo * 1.2 + moonC * .1 * exp(-md * 3.), smoothstep(.5, .8, cl) * .5);
  if (uv.y < hor) {
    float d = hor - uv.y; float z = .1 / d;
    vec2 w = vec2(p.x * z, z);
    float wave = fbm(w * vec2(1.5, 3.) + vec2(t * .08, t * .25)) + .5 * fbm(w * vec2(4., 7.) - vec2(t * .2, t * .4));
    vec3 sea = mix(vec3(.01, .02, .05), skyLo * .6, smoothstep(.0, .15, -d + .15));
    float path = exp(-pow((p.x - mc.x) * (2.2 + d * 7.), 2.));
    float glit = pow(smoothstep(.55, 1.05, wave), 3.) * path;
    col = sea + moonC * glit * 1.4 + moonC * path * .06 + uC1 * .05 * wave;
    col = mix(col, skyLo * .8, exp(-d * 40.) * .6);
  }
  col *= 1. - .35 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    galaxy: { name: 'Andromeda', desc: 'A slowly turning spiral galaxy', cat: 'space', frag: `
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = (uv - vec2(.62, .55)) * vec2(asp, 1.);
  float t = uTime * .02;
  float ca = cos(.5), sa = sin(.5); p = mat2(ca, -sa, sa, ca) * p; p.y /= .45;
  float r = length(p), a = atan(p.y, p.x);
  vec3 col = vec3(.005, .006, .02) + uC3 * .12;
  vec2 sp = uv * vec2(asp, 1.);
  col += vec3(.8, .85, 1.) * stars(sp * 140., .05, uTime) * .9 + vec3(1.) * stars(sp * 60. + 7., .02, uTime) * .6;
  float arms = .5 + .5 * sin(a * 2. - log(r + .001) * 4.2 + t * 6.);
  float dust = fbm(vec2(a * 2. - log(r + .001) * 4.2 + t * 6., r * 6.) * 1.5);
  float disk = exp(-r * 2.4);
  float band = pow(arms, 2.5) * disk * (.6 + .8 * dust);
  vec3 armC = mix(uC1, vec3(.55, .65, 1.), .35), outC = mix(uC2, vec3(1., .5, .75), .3);
  col += mix(armC, outC, smoothstep(.15, .7, r)) * band * 1.3;
  col -= vec3(.25, .2, .15) * smoothstep(.55, .75, dust) * pow(arms, 1.5) * disk * 1.3;
  col += vec3(1., .88, .7) * (exp(-r * 14.) * 1.3 + exp(-r * 5.) * .35);
  col += vec3(1.) * stars(p * 30. + vec2(t * 20., 0.), .05, uTime) * disk * 1.5;
  col = max(col, 0.);
  col *= 1. - .4 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    lava: { name: 'Lava lamp', desc: 'Glossy blobs rising and merging', cat: 'abstract', frag: `
float field(vec2 p, float t) {
  float v = 0.;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    vec2 c = vec2(sin(t * (.21 + fi * .043) + fi * 2.3) * .55 * uRes.x / uRes.y, mod(fi * .37 + t * (.045 + .02 * fract(fi * .61)), 1.6) - .8);
    c.x += .08 * sin(t * .9 + fi);
    float r = .11 + .07 * fract(fi * .73);
    v += r * r / dot(p - c, p - c);
  }
  return v;
}
void main() {
  vec2 uv = vUv; vec2 p = (uv - .5) * vec2(uRes.x / uRes.y, 1.) * 1.1; float t = uTime;
  float f = field(p, t);
  float e = .006;
  float hc = 1. - 1. / max(f, .2);
  vec2 grad = vec2((1. - 1. / max(field(p + vec2(e, 0.), t), .2)) - hc, (1. - 1. / max(field(p + vec2(0., e), t), .2)) - hc) / e;
  vec3 back = mix(uC3 * .45, mix(uC2, uC3, .7) * .7, uv.y) + uC1 * .12 * exp(-length(p) * 2.);
  float inside = smoothstep(.95, 1.05, f);
  vec3 n = normalize(vec3(-grad * .05, 1.));
  float light = clamp(dot(n, normalize(vec3(-.4, .6, .7))), 0., 1.);
  float spec = pow(clamp(dot(reflect(-normalize(vec3(-.4, .6, .7)), n), vec3(0., 0., 1.)), 0., 1.), 24.);
  vec3 blob = mix(uC1, mix(uC1, vec3(1., .75, .3), .55), smoothstep(-.6, .6, p.y + .2 * sin(t * .3))) * (.35 + .8 * light) + spec * .55;
  blob = mix(blob * .55, blob, smoothstep(1., 1.6, f));
  vec3 col = mix(back, blob, inside);
  col += uC1 * .25 * smoothstep(.45, 1., f) * (1. - inside);
  col *= 1. - .4 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    starfield: { name: 'Starlight', desc: 'A deep sky with the Milky Way and shooting stars', cat: 'space', frag: `
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = (uv - .5) * vec2(asp, 1.); float t = uTime;
  vec3 col = mix(vec3(.012, .015, .04) + uC3 * .3, vec3(.0, .0, .012), uv.y * .7);
  vec2 q = mat2(.8, -.6, .6, .8) * p;
  float band = exp(-pow(q.y * 2.4 + .18 * (fbm(q * 2.) - .5), 2.));
  float dust = fbm(q * 3. + vec2(t * .004, 0.));
  col += mix(uC1, vec3(.92, .86, 1.), .55) * band * (.1 + .3 * dust);
  col += mix(uC2, vec3(1., .7, .8), .5) * band * .12 * smoothstep(.5, .9, fbm(q * 2.2 + 5.));
  col -= vec3(.05) * band * smoothstep(.55, .8, fbm(q * 7. + 3.));
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 sp = p * (34. + fi * 30.) + vec2(t * (.25 + fi * .22), 0.);
    col += mix(vec3(.78, .86, 1.), mix(uC1, vec3(1.), .65), hash(vec2(fi, 3.))) * stars(sp, .1 + band * .15, t * 1.3 + fi) * (1.7 - fi * .3);
  }
  vec2 g = floor(p * 7.); vec2 f = fract(p * 7.) - .5; float hh = hash(g + 11.);
  if (hh > .9) {
    vec2 d = f - (vec2(hash(g + 1.), hash(g + 2.)) - .5) * .6;
    float tw = .55 + .45 * sin(t * 1.7 + hh * 40.);
    float spike = exp(-abs(d.x) * 120.) * exp(-abs(d.y) * 9.) + exp(-abs(d.y) * 120.) * exp(-abs(d.x) * 9.);
    col += mix(vec3(1.), uC1, .25) * (spike * .7 + .0025 / dot(d, d)) * tw * .45;
  }
  float k = floor(t / 6.5), ph = fract(t / 6.5);
  vec2 head = vec2((hash(vec2(k, 1.)) - .2) * asp, .1 + .35 * hash(vec2(k, 2.))) + normalize(vec2(-1., -.42)) * ph * 1.4;
  vec2 dir = normalize(vec2(-1., -.42)); vec2 rel = p - head; float al = dot(rel, -dir); float pe = length(rel + dir * al);
  col += vec3(1., .96, .9) * smoothstep(.4, 0., al) * step(0., al) * smoothstep(.0035, 0., pe) * smoothstep(0., .12, ph) * smoothstep(.55, .3, ph) * 1.6;
  col *= 1. - .35 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    nebula: { name: 'Nebula', desc: 'Glowing clouds of gas and dust', cat: 'space', frag: `
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = (uv - .5) * vec2(asp, 1.); float t = uTime * .025;
  vec3 col = vec3(.008, .006, .02);
  vec2 w = vec2(fbm(p * 1.4 + t), fbm(p * 1.4 - t + 4.));
  float n1 = fbm(p * 1.7 + w * 1.7 + vec2(t, 0.));
  float n2 = fbm(p * 2.5 - w * 1.3 + vec2(0., t * 1.3) + 7.);
  float n3 = fbm(p * 4. + w * 2.2);
  vec3 c3 = mix(uC1, vec3(.25, .55, 1.), .6);
  col += uC1 * pow(smoothstep(.25, .9, n1), 1.3) * 1.5;
  col += uC2 * pow(smoothstep(.3, .95, n2), 1.5) * 1.25;
  col += c3 * pow(smoothstep(.45, 1., n3 * n1 * 1.5), 2.) * .9;
  col += vec3(1., .9, .95) * pow(smoothstep(.7, 1., n1 * n2 * 1.7), 3.) * .7;
  col *= 1. - .65 * smoothstep(.55, .8, fbm(p * 5. + w * 3. + 11.)) * smoothstep(.3, .7, n1);
  col += vec3(.85, .9, 1.) * stars(p * 120., .05, uTime) * .8 + vec3(1.) * stars(p * 45. + 3., .025, uTime) * .8;
  col *= 1. - .4 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    ribbons: { name: 'Aurora ribbons', desc: 'Silky ribbons of light drifting overhead', cat: 'abstract', frag: `
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = (uv - .5) * vec2(asp, 1.); float t = uTime * .22;
  vec3 col = mix(uC3 * .55, vec3(.0, .008, .02), uv.y);
  col += vec3(.9) * stars(p * 90., .03, uTime) * .45;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float y = .22 * sin(p.x * (1.1 + fi * .23) + t * (1. + fi * .17) + fi * 2.1) + .1 * sin(p.x * 2.6 - t * 1.3 + fi) + (fi - 2.5) * .075;
    float th = .05 + .035 * sin(p.x * 1.4 + t + fi * 1.7);
    float d = (p.y - y) / th;
    float sheen = .5 + .5 * sin(p.x * 3.2 - t * 2.2 + fi + d * 1.4);
    vec3 c = mix(uC1, uC2, fract(fi * .37 + .15)); c = mix(c, vec3(1.), sheen * sheen * .35);
    col += c * exp(-d * d) * (.3 + .5 * sheen) * (1. - fi * .09);
    col += c * .05 * exp(-abs(d) * .45);
  }
  col *= 1. - .35 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    meteors: { name: 'Meteor shower', desc: 'Shooting stars over desert dunes', cat: 'space', frag: `
float meteor(vec2 p, float t, float s) {
  float per = 2.2 + s * 1.9; float k = floor(t / per + s * 13.); float ph = fract(t / per + s * 13.);
  vec2 dir = normalize(vec2(-1., -.5 - .3 * hash(vec2(k, 3.))));
  vec2 head = vec2((hash(vec2(k, s)) - .25) * uRes.x / uRes.y * 1.2, .45 + .5 * hash(vec2(s, k + 1.))) + dir * ph * 1.2;
  vec2 rel = p - head; float al = dot(rel, -dir); float pe = length(rel + dir * al);
  float life = smoothstep(0., .08, ph) * smoothstep(.65, .3, ph);
  return (smoothstep(.42, 0., al) * step(0., al) * smoothstep(.003, 0., pe) * (1. - al * 1.8) + .00012 / (dot(rel, rel) + .00015)) * life;
}
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = vec2((uv.x - .5) * asp, uv.y); float t = uTime;
  vec3 col = mix(mix(uC2, vec3(.3, .16, .38), .6) * .4, vec3(.01, .01, .03), smoothstep(.12, .85, uv.y));
  col += vec3(.92) * stars(p * 110., .06, t) * smoothstep(.25, .6, uv.y);
  col += mix(uC1, vec3(.9, .85, 1.), .6) * .06 * exp(-pow((p.y - .7 + p.x * .3) * 3., 2.)) * fbm(p * 3.);
  float m = 0.;
  for (int i = 0; i < 7; i++) m += meteor(p, t, float(i) * .173 + .05);
  col += mix(vec3(1., .92, .8), uC1, .3) * m;
  float d1 = .24 + .06 * sin(p.x * 2.1 + 1.) + .025 * fbm(vec2(p.x * 3., 1.));
  float d2 = .14 + .05 * sin(p.x * 1.3 + 3.) + .02 * fbm(vec2(p.x * 5., 2.));
  vec3 duneC = mix(uC3 * .35, vec3(.03, .02, .04), .5);
  col = mix(col, duneC + uC1 * .06 * smoothstep(d1 - .1, d1, uv.y), smoothstep(d1 + .002, d1 - .002, uv.y));
  col = mix(col, duneC * .45, smoothstep(d2 + .002, d2 - .002, uv.y));
  col *= 1. - .35 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    snowforest: { name: 'Winter', desc: 'Snow falling over a misty pine forest', cat: 'nature', frag: `
float pines(vec2 p, float sp, float hmin, float hmax, float seed) {
  float m = 0.;
  float cell = floor(p.x / sp);
  for (int i = -1; i <= 1; i++) {
    float c = cell + float(i);
    float x0 = (c + .5 + (hash(vec2(c, seed)) - .5) * .6) * sp;
    float h = mix(hmin, hmax, hash(vec2(seed, c)));
    float y = p.y / h;
    if (y > 0. && y < 1.) {
      float tier = fract(y * 6.);
      float w = sp * .55 * (1. - y) * (.6 + .4 * (1. - tier));
      m = max(m, smoothstep(w + .002, w - .002, abs(p.x - x0)));
    }
    m = max(m, step(abs(p.x - x0), sp * .03) * step(p.y, h * .15) * step(0., p.y));
  }
  return m;
}
float snow(vec2 uv, float sc, float t, float sp) {
  vec2 g = uv * sc; g.y += t * sp; g.x += sin(g.y * .7 + t * .5) * .3;
  vec2 id = floor(g); vec2 f = fract(g) - .5;
  vec2 o = (vec2(hash(id), hash(id + 3.7)) - .5) * .7;
  float r = mix(.04, .11, hash(id + 1.9));
  return smoothstep(r, r * .2, length(f - o)) * step(.45, hash(id + 5.3));
}
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = vec2((uv.x - .5) * asp, uv.y); float t = uTime;
  vec3 sky = mix(mix(uC1, vec3(.75, .85, 1.), .55) * .35, vec3(.02, .03, .06) + uC3 * .2, smoothstep(.25, 1., uv.y));
  vec3 col = sky;
  vec2 mc = vec2(.3 * asp, .78); col += vec3(.9, .95, 1.) * (.25 * exp(-length(p - mc) * 6.) + smoothstep(.045, .04, length(p - mc)) * .8);
  vec3 fog = mix(sky, vec3(.75, .82, .95), .25);
  float l1 = pines(p - vec2(t * .004, .3), .14, .12, .24, 1.);
  col = mix(col, mix(fog, uC3 * .4, .35), l1 * .7);
  float l2 = pines(p - vec2(t * .008, .2), .2, .18, .34, 2.);
  col = mix(col, mix(fog * .55, vec3(.03, .05, .08), .5), l2 * .9);
  col = mix(col, fog * .9, smoothstep(.25, .0, uv.y) * .5 * (1. - l2));
  float l3 = pines(p - vec2(t * .015, .07), .32, .3, .55, 3.);
  col = mix(col, vec3(.015, .025, .04), l3);
  col = mix(col, mix(vec3(.75, .82, .92), sky, .4), smoothstep(.1, .05, uv.y + .015 * sin(p.x * 3.)));
  col += vec3(.95) * snow(uv * vec2(asp, 1.), 40., t, 1.2) * .6;
  col += vec3(1.) * snow(uv * vec2(asp, 1.) + 3.1, 22., t, 1.8) * .75;
  col += vec3(1.) * snow(uv * vec2(asp, 1.) + 7.7, 9., t, 2.6) * .5;
  col *= 1. - .35 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    sakura: { name: 'Cherry blossom', desc: 'Petals drifting from a blossoming branch at sunset', cat: 'nature', frag: `
float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h); }
float petals(vec2 p, float sc, float t, out float shade) {
  vec2 g = p * sc; g += vec2(-t * .35, t * .55);
  vec2 id = floor(g); vec2 f = fract(g) - .5;
  float h = hash(id);
  vec2 o = (vec2(hash(id + 2.1), hash(id + 4.3)) - .5) * .5 + vec2(sin(t + h * 6.) * .15, 0.);
  float a = t * (1. + h * 2.) + h * 6.28;
  vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * (f - o);
  q.x *= 1. + .5 * sin(t * 2. + h * 9.);
  float r = mix(.12, .2, hash(id + 6.6));
  float d = length(q * vec2(1., 1.8)) - r;
  d = max(d, -(length(q - vec2(0., r * .62)) - r * .22));
  shade = .5 + .5 * q.x / r;
  return smoothstep(.02, -.01, d) * step(.55, h);
}
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = vec2((uv.x - .5) * asp, uv.y); float t = uTime;
  vec3 hiSky = mix(uC3 * .6, vec3(.25, .12, .28), .5), loSky = mix(uC1, vec3(1., .75, .6), .5);
  vec3 col = mix(loSky, hiSky, smoothstep(.2, .95, uv.y));
  vec2 sc = vec2(.25 * asp, .4); float sd = length(p - sc);
  col += vec3(1., .85, .7) * (.35 * exp(-sd * 4.) + smoothstep(.07, .066, sd) * .7);
  float h1 = .36 + .07 * fbm(vec2(p.x * 1.3, 1.)) + .03 * sin(p.x * 2.);
  float h2 = .24 + .08 * fbm(vec2(p.x * 1.8 + 4., 2.));
  float h3 = .12 + .06 * fbm(vec2(p.x * 2.5 + 8., 3.));
  col = mix(col, mix(loSky, hiSky, .5) * .85, smoothstep(h1 + .002, h1 - .002, uv.y) * .8);
  col = mix(col, mix(uC3, uC1, .25) * .45, smoothstep(h2 + .002, h2 - .002, uv.y));
  col = mix(col, uC3 * .25, smoothstep(h3 + .002, h3 - .002, uv.y));
  vec2 bp = p - vec2(-asp * .5, 1.);
  float br = sdSeg(bp, vec2(-.05, -.02), vec2(.45, -.2)) - .018;
  br = min(br, sdSeg(bp, vec2(.45, -.2), vec2(.85, -.24)) - .011);
  br = min(br, sdSeg(bp, vec2(.3, -.15), vec2(.42, -.35)) - .008);
  br = min(br, sdSeg(bp, vec2(.62, -.22), vec2(.74, -.08)) - .007);
  col = mix(col, vec3(.12, .05, .07), smoothstep(.003, 0., br));
  vec2 bg2 = bp * 26.; vec2 bid = floor(bg2); vec2 bf = fract(bg2) - .5;
  float near = smoothstep(.09, .02, br + .03);
  float bl = smoothstep(.38, .18, length(bf - (vec2(hash(bid), hash(bid + 1.)) - .5) * .4)) * step(.3, hash(bid + 2.)) * near;
  col = mix(col, mix(vec3(1., .78, .86), uC1, .3) * (.8 + .3 * hash(bid + 3.)), bl);
  float sh; float pm = petals(p, 9., t, sh); col = mix(col, mix(vec3(1., .72, .82), vec3(1., .92, .95), sh), pm * .9);
  float sh2; float pm2 = petals(p + 3.3, 4.5, t * 1.2, sh2); col = mix(col, mix(vec3(1., .7, .8), vec3(1., .9, .95), sh2), pm2);
  col *= 1. - .3 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    autumn: { name: 'Autumn', desc: 'Golden-hour woods with falling leaves', cat: 'nature', frag: `
float leaves(vec2 p, float sc, float t, out vec3 lc) {
  vec2 g = p * sc; g += vec2(-t * .3, t * .45);
  vec2 id = floor(g); vec2 f = fract(g) - .5; float h = hash(id);
  vec2 o = (vec2(hash(id + 2.1), hash(id + 4.3)) - .5) * .5 + vec2(sin(t * 1.3 + h * 6.) * .18, 0.);
  float a = t * (.8 + h * 1.6) + h * 6.28;
  vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * (f - o);
  q.y *= 1. + .6 * sin(t * 2.2 + h * 7.);
  float r = mix(.13, .2, hash(id + 6.6));
  float d = length(q * vec2(1.9, 1.)) - r;
  float vein = smoothstep(.012, 0., abs(q.x)) * step(abs(q.y), r);
  lc = mix(mix(vec3(1., .55, .12), vec3(.85, .18, .08), hash(id + 8.)), vec3(1., .82, .25), step(.75, hash(id + 9.)));
  lc *= 1. - vein * .35;
  return smoothstep(.015, -.01, d) * step(.5, h);
}
float trunks(vec2 p, float sp, float w0, float seed) {
  float c = floor(p.x / sp); float m = 0.;
  for (int i = -1; i <= 1; i++) {
    float cc = c + float(i);
    float x0 = (cc + .5 + (hash(vec2(cc, seed)) - .5) * .5) * sp + p.y * (hash(vec2(seed, cc)) - .5) * .12;
    float w = w0 * (.7 + .6 * hash(vec2(cc, seed + 3.))) * (1.2 - p.y * .4);
    m = max(m, smoothstep(w + .003, w - .003, abs(p.x - x0)) * step(hash(vec2(cc, seed + 7.)), .8));
  }
  return m;
}
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = vec2((uv.x - .5) * asp, uv.y); float t = uTime;
  vec3 warm = mix(uC1, vec3(1., .62, .25), .5);
  vec3 col = mix(warm * .8, mix(uC3, vec3(.2, .1, .05), .5) * .6, smoothstep(.1, 1., uv.y));
  vec2 sun = vec2(.15 * asp, .62); vec2 ds = p - sun;
  float ang = atan(ds.y, ds.x);
  float rays = pow(noise(vec2(ang * 9., t * .05)) * .5 + noise(vec2(ang * 23., -t * .07)) * .5, 2.5);
  col += vec3(1., .82, .5) * (exp(-length(ds) * 3.) * .7 + rays * exp(-length(ds) * 1.2) * .45);
  float can = fbm(p * vec2(3., 4.) + vec2(t * .01, 0.));
  float canopy = smoothstep(.62, .78, uv.y + can * .25);
  col = mix(col, mix(vec3(.55, .16, .05), vec3(.85, .4, .08), fbm(p * 8.)) * (.55 + .5 * rays), canopy * .85);
  float t1 = trunks(p + vec2(3., 0.), .17, .012, 1.);
  col = mix(col, mix(col, vec3(.25, .12, .06), .55), t1 * (1. - canopy * .5));
  float t2 = trunks(p, .3, .025, 2.);
  col = mix(col, vec3(.07, .035, .02), t2 * smoothstep(1., .55, uv.y + can * .2));
  float ground = smoothstep(.16, .1, uv.y + .02 * fbm(vec2(p.x * 6., 1.)));
  col = mix(col, mix(vec3(.4, .13, .03), vec3(.75, .35, .06), fbm(p * 12.)) * .7, ground);
  vec3 lc; float lm = leaves(p, 7., t, lc); col = mix(col, lc, lm);
  vec3 lc2; float lm2 = leaves(p + 5.5, 3.8, t * 1.15, lc2); col = mix(col, lc2 * 1.1, lm2);
  col *= 1. - .4 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    city: { name: 'Rainy night', desc: 'Rain over a glowing city skyline', cat: 'city', frag: `
vec3 skyline(vec2 p, float uvy, float t) {
  vec3 col = mix(mix(uC2, vec3(1., .5, .25), .55) * .35, vec3(.01, .015, .03) + uC3 * .2, smoothstep(.15, .9, uvy));
  for (int l = 0; l < 3; l++) {
    float fl = float(l);
    float sp = .09 + fl * .05;
    float c = floor((p.x + fl * 3.7) / sp);
    float hgt = .2 + .18 * fl * .4 + (.25 - fl * .05) * hash(vec2(c, fl + 1.)) + .1 * step(.85, hash(vec2(c, fl + 9.)));
    float x0 = c * sp - fl * 3.7, gap = sp * (.06 + .1 * hash(vec2(c, fl)));
    float inB = step(x0 + gap, p.x) * step(p.x, x0 + sp - gap) * step(p.y, hgt);
    vec3 bc = mix(vec3(.05, .06, .1), vec3(.01, .012, .02), fl / 2.) + uC3 * .05;
    vec2 wg = vec2((p.x - x0) / sp * (5. + fl), p.y * (32. + fl * 8.));
    vec2 wid = floor(wg); vec2 wf = fract(wg);
    float lit = step(.58, hash(wid + c * 7.1 + fl)) * step(.2, wf.x) * step(wf.x, .8) * step(.25, wf.y) * step(wf.y, .75);
    lit *= .65 + .35 * step(.03, fract(t * .05 + hash(wid + 3.) * 9.));
    vec3 wc = mix(vec3(1., .78, .45), mix(uC1, vec3(.6, .8, 1.), .4), step(.7, hash(wid + 5.)));
    vec3 b = bc + wc * lit * (.55 + fl * .25);
    col = mix(col, b, inB);
  }
  return col;
}
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = vec2((uv.x - .5) * asp, uv.y); float t = uTime;
  float street = .2;
  vec3 col;
  if (uv.y > street) col = skyline(vec2(p.x, uv.y - street), uv.y, t);
  else {
    float d = street - uv.y;
    float rip = .006 * sin(d * 120. - t * 3.) + .004 * (noise(vec2(p.x * 30., d * 60. + t * 2.)) - .5);
    col = skyline(vec2(p.x + rip, d * 1.6), street + d, t) * (.45 - d * .8);
    col += mix(uC1, vec3(1., .6, .3), .5) * .04;
  }
  vec2 rp = mat2(.97, .24, -.24, .97) * (uv * vec2(asp, 1.));
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    vec2 g = rp * vec2(90. + fi * 70., 2.5 + fi) + vec2(0., t * (5. + fi * 3.));
    vec2 id = floor(g); vec2 f = fract(g);
    float drop = step(.82, hash(id + fi)) * smoothstep(.12, 0., abs(f.x - .5)) * smoothstep(0., .4, f.y) * smoothstep(1., .6, f.y);
    col += vec3(.65, .75, .9) * drop * (.18 + fi * .1);
  }
  col *= 1. - .4 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    fireflies: { name: 'Firefly forest', desc: 'Fireflies drifting through a misty forest', cat: 'nature', frag: `
float trunks(vec2 p, float sp, float w0, float seed) {
  float c = floor(p.x / sp); float m = 0.;
  for (int i = -1; i <= 1; i++) {
    float cc = c + float(i);
    float x0 = (cc + .5 + (hash(vec2(cc, seed)) - .5) * .5) * sp + p.y * (hash(vec2(seed, cc)) - .5) * .1;
    float w = w0 * (.6 + .7 * hash(vec2(cc, seed + 3.)));
    m = max(m, smoothstep(w + .003, w - .003, abs(p.x - x0)));
  }
  return m;
}
vec3 flies(vec2 p, float sc, float t, float seed) {
  vec2 g = p * sc; vec2 id = floor(g); vec3 acc = vec3(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 cid = id + vec2(float(x), float(y)); float h = hash(cid + seed);
    if (h < .55) continue;
    vec2 c = cid + .5 + .45 * vec2(sin(t * (.3 + h * .4) + h * 20.), cos(t * (.25 + h * .3) + h * 13.));
    float d = length(g - c);
    float blink = pow(.5 + .5 * sin(t * (1.2 + h) + h * 30.), 3.);
    acc += mix(uC1, vec3(.85, 1., .4), .45) * (exp(-d * 9.) * 1.2 + .015 / (d * d + .02)) * blink;
  }
  return acc;
}
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = vec2((uv.x - .5) * asp, uv.y); float t = uTime;
  vec3 col = mix(mix(uC3, vec3(.03, .08, .07), .5) * .9, vec3(.005, .015, .02), smoothstep(.0, 1., uv.y));
  col += mix(uC1, vec3(.6, .8, .9), .6) * .08 * exp(-length(p - vec2(.2 * asp, .85)) * 3.);
  float mist = fbm(p * vec2(2., 5.) + vec2(t * .02, 0.));
  float t1 = trunks(p + vec2(5., 0.), .12, .006, 1.);
  col = mix(col, mix(col, vec3(.06, .14, .13), .6), t1 * .7);
  col += vec3(.1, .2, .2) * mist * smoothstep(.6, .1, uv.y) * .35;
  col += flies(p, 7., t, 1.) * .4;
  float t2 = trunks(p, .23, .014, 2.);
  col = mix(col, vec3(.012, .03, .03), t2);
  float grass = smoothstep(.1, .02, uv.y - .05 * pow(noise(vec2(p.x * 60., 1.)), 2.) - .02 * noise(vec2(p.x * 9., 3.)));
  col = mix(col, vec3(.01, .03, .02), grass);
  col += flies(p + 9., 3.2, t * .8, 2.);
  col *= 1. - .4 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    campfire: { name: 'Campfire', desc: 'A crackling fire under the stars', cat: 'nature', frag: `
float pines(vec2 p, float sp, float hmin, float hmax, float seed) {
  float m = 0.; float cell = floor(p.x / sp);
  for (int i = -1; i <= 1; i++) {
    float c = cell + float(i);
    float x0 = (c + .5 + (hash(vec2(c, seed)) - .5) * .6) * sp;
    float h = mix(hmin, hmax, hash(vec2(seed, c)));
    float y = p.y / h;
    if (y > 0. && y < 1.) { float w = sp * .5 * (1. - y) * (.6 + .4 * (1. - fract(y * 6.))); m = max(m, smoothstep(w + .002, w - .002, abs(p.x - x0))); }
  }
  return m;
}
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = vec2((uv.x - .5) * asp, uv.y); float t = uTime;
  vec2 fp = vec2(p.x + .22 * asp, uv.y - .1);
  float flick = .85 + .15 * noise(vec2(t * 6., 1.));
  vec3 fireC = mix(uC1, vec3(1., .5, .15), .5);
  vec3 col = mix(vec3(.02, .015, .03) + uC3 * .2, vec3(.0, .0, .01), uv.y);
  col += vec3(.9) * stars(p * 100., .05, t) * smoothstep(.35, .7, uv.y);
  col += fireC * .45 * exp(-length(fp * vec2(.6, 1.)) * 2.3) * flick;
  float far = pines(p - vec2(0., .15), .11, .12, .3, 1.);
  col = mix(col, vec3(.02, .015, .02) + fireC * .05 * exp(-length(fp) * 2.), far);
  float ground = smoothstep(.16, .12, uv.y + .015 * fbm(vec2(p.x * 4., 1.)));
  col = mix(col, vec3(.03, .02, .015) + fireC * .3 * exp(-length(fp * vec2(.5, 2.5)) * 3.) * flick, ground);
  vec2 q = fp; q.x += .03 * (noise(vec2(q.y * 8. - t * 4., t)) - .5) * q.y * 6.;
  float n = fbm(vec2(q.x * 6., q.y * 3. - t * 2.6));
  float shape = smoothstep(.2 + .05, 0., length(vec2(q.x * 3.2, max(q.y, 0.) * .55 + min(q.y, 0.) * 3.)) - n * .17 + q.y * .55);
  float core = smoothstep(.1, 0., length(vec2(q.x * 4.5, q.y * 1.2 - .05)) - n * .06);
  vec3 flame = mix(vec3(.75, .1, .02), mix(vec3(1., .55, .1), vec3(1., .95, .7), core), smoothstep(.0, .6, shape));
  col = mix(col, flame * 1.3, clamp(shape * 1.4, 0., 1.));
  float logs = max(smoothstep(.016, .01, abs(dot(fp - vec2(0., .005), normalize(vec2(.35, 1.))))) * step(abs(fp.x), .13),
                   smoothstep(.016, .01, abs(dot(fp - vec2(0., .005), normalize(vec2(-.35, 1.))))) * step(abs(fp.x), .13)) * step(fp.y, .04);
  col = mix(col, vec3(.08, .03, .015) + fireC * .2, logs);
  vec2 eg = vec2(fp.x * 14., fp.y * 6. - t * 1.8); vec2 eid = floor(eg); vec2 ef = fract(eg) - .5;
  vec2 eo = (vec2(hash(eid), hash(eid + 2.)) - .5) * .6 + vec2(sin(t * 2. + eid.y) * .2, 0.);
  float ember = smoothstep(.06, .0, length(ef - eo)) * step(.8, hash(eid + 4.)) * smoothstep(.9, .1, fp.y) * smoothstep(.45, .1, abs(fp.x)) * step(.02, fp.y);
  col += vec3(1., .6, .2) * ember * 1.4;
  float near = pines(p - vec2(-.9 * asp * .4, -.05), .35, .45, .8, 7.) * step(.25 * asp, abs(p.x + .05 * asp));
  col = mix(col, vec3(.005), near);
  col *= 1. - .45 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    deepsea: { name: 'Deep sea', desc: 'Sun rays and caustics under the waves', cat: 'nature', frag: `
float caustic(vec2 p, float t) {
  float a = fbm(p * .9 + vec2(t * .15, -t * .1));
  float b = fbm(p * 1.3 - vec2(t * .1, t * .12) + 4.);
  return pow(1. - abs(sin((a + b) * 9.)), 7.) * 1.6;
}
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = vec2((uv.x - .5) * asp, uv.y); float t = uTime;
  vec3 top = mix(uC1, vec3(.25, .8, .9), .45) * .55, deep = mix(uC3, vec3(.0, .03, .07), .5) * .6;
  vec3 col = mix(deep, top, pow(uv.y, 1.6));
  float x = p.x + (1. - uv.y) * .35;
  float rays = 0.;
  for (int i = 0; i < 3; i++) { float fi = float(i); rays += pow(noise(vec2(x * (4. + fi * 3.) + t * (.1 + fi * .05), fi * 7.)), 3.); }
  col += mix(top, vec3(.8, 1., 1.), .4) * rays * .35 * smoothstep(.0, 1., uv.y);
  col += vec3(.7, 1., 1.) * caustic(p * 5. + vec2(0., t * .1), t * .6) * smoothstep(.75, 1., uv.y) * .18;
  float bed = .14 + .05 * fbm(vec2(p.x * 2.5, 1.)) + .03 * sin(p.x * 3.);
  float onBed = smoothstep(bed + .003, bed - .003, uv.y);
  vec3 bedC = mix(deep * .7, top * .25, .4) + vec3(.5, .9, .9) * caustic(vec2(p.x * 6., uv.y * 14.), t) * .07;
  col = mix(col, bedC, onBed);
  for (int k = 0; k < 2; k++) {
    float fk = float(k);
    float sp = .11 + fk * .07; float c = floor((p.x + fk * 2.) / sp);
    float x0 = (c + .5) * sp - fk * 2. + (hash(vec2(c, fk)) - .5) * sp * .5;
    float hk = (.2 + .35 * hash(vec2(fk, c))) * (1. - fk * .3);
    float y = uv.y - bed + .02;
    float sway = sin(t * .8 + c + y * 7.) * .03 * y * 3.;
    float kelp = smoothstep(.009 + fk * .004, .003, abs(p.x - x0 - sway)) * step(0., y) * step(y, hk) * step(.4, hash(vec2(c, fk + 3.)));
    col = mix(col, mix(vec3(.02, .12, .09), deep * .5, fk * .5), kelp * .9);
  }
  vec2 bg = vec2(p.x * 9., uv.y * 4. - t * .5); vec2 bid = floor(bg); vec2 bf = fract(bg) - .5;
  vec2 bo = (vec2(hash(bid), .5) - .5) * .6 + vec2(sin(t * 2. + bid.y * 3.) * .1, 0.);
  float bd = length((bf - bo) * vec2(1., 2.25));
  float bub = (smoothstep(.09, .07, bd) - smoothstep(.07, .04, bd) * .7) * step(.8, hash(bid + 1.));
  col += vec3(.7, 1., 1.) * bub * .5;
  col += vec3(.8, .95, 1.) * stars(p * 70. + vec2(t * .3, -t * .2), .04, t) * .25;
  col *= 1. - .4 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    matrix: { name: 'Terminal', desc: 'Glowing code raining down the screen', cat: 'city', frag: `
float glyph(vec2 f, float id) {
  vec2 b = floor(f * vec2(5., 7.)); vec2 bf = fract(f * vec2(5., 7.));
  b.x = min(b.x, 4. - b.x);
  float on = step(.5, hash(b + id * 7.31));
  return on * smoothstep(.5, .3, max(abs(bf.x - .5), abs(bf.y - .5))) * step(.08, f.x) * step(f.x, .92) * step(.06, f.y) * step(f.y, .94);
}
vec3 rain(vec2 p, float cols, float t, float dim) {
  vec2 g = p * vec2(cols, cols * .55);
  float c = floor(g.x); float sp = .6 + hash(vec2(c, cols)) * 1.2; float off = hash(vec2(cols, c)) * 50.;
  float head = t * sp * 6. + off;
  float row = floor(g.y);
  float dist = mod(row + head, 40.);
  float trail = smoothstep(18., 0., dist) * step(0., dist);
  float headGlow = smoothstep(1.5, 0., dist);
  float id = hash(vec2(c, row)) + floor(t * (1. + 3. * hash(vec2(row, c)))) * .37;
  float gl = glyph(fract(g), id);
  vec3 green = mix(uC1, vec3(.25, 1., .45), .4);
  return (green * trail + vec3(.85, 1., .9) * headGlow * 1.3) * gl * dim;
}
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = vec2(uv.x * asp, uv.y); float t = uTime;
  vec3 col = mix(uC3 * .3, vec3(.0, .015, .005), uv.y);
  col += rain(p + vec2(.013, 0.), 70., t * .7, .35);
  col += rain(p, 38., t, 1.);
  col += mix(uC1, vec3(.2, 1., .4), .5) * .05 * fbm(p * 3. + t * .05);
  col *= .9 + .1 * sin(uv.y * uRes.y * 1.5);
  col *= 1. - .45 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
    stardust: { name: 'Stardust', desc: 'A golden whirl of glittering dust', cat: 'space', frag: `
void main() {
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 p = (uv - vec2(.58, .5)) * vec2(asp, 1.); float t = uTime * .05;
  float r = length(p), a = atan(p.y, p.x);
  float sw = a + log(r + .02) * 2.2 - t * 2.;
  vec2 sp = vec2(cos(sw), sin(sw)) * r;
  vec3 gold = mix(uC1, vec3(1., .8, .4), .55), rose = mix(uC2, vec3(1., .55, .6), .4);
  vec3 col = mix(uC3 * .5, vec3(.02, .012, .01), smoothstep(0., 1., r));
  float haze = fbm(vec2(sw * 1.5, r * 5.)) * exp(-r * 1.6);
  float arm = pow(.5 + .5 * sin(sw * 2.), 3.);
  col += mix(gold, rose, smoothstep(.1, .8, r)) * haze * arm * .9;
  col += gold * exp(-r * 9.) * .6;
  vec2 g = vec2(sw * 18., r * 60.); vec2 id = floor(g); vec2 f = fract(g) - .5;
  float h = hash(id);
  float tw = pow(.5 + .5 * sin(uTime * (1. + h * 3.) + h * 40.), 4.);
  float sparkle = smoothstep(.12, 0., length(f - (vec2(hash(id + 1.), hash(id + 2.)) - .5) * .5)) * step(.7, h) * arm * exp(-r * 1.5);
  col += mix(vec3(1., .95, .8), gold, .3) * sparkle * (.5 + 1.5 * tw);
  vec2 gp = p * 6.; vec2 gid = floor(gp); vec2 gf = fract(gp) - .5; float gh = hash(gid + 9.);
  if (gh > .92) {
    vec2 d = gf - (vec2(hash(gid + 3.), hash(gid + 4.)) - .5) * .5;
    float gt = pow(.5 + .5 * sin(uTime * 1.3 + gh * 50.), 6.);
    col += vec3(1., .92, .75) * (exp(-abs(d.x) * 90.) * exp(-abs(d.y) * 8.) + exp(-abs(d.y) * 90.) * exp(-abs(d.x) * 8.)) * gt * .9;
  }
  col += vec3(.95, .9, .8) * stars(uv * vec2(asp, 1.) * 90., .04, uTime) * .5;
  col *= 1. - .4 * dot(uv - .5, uv - .5);
  gl_FragColor = vec4(grain(col, uv), 1.);
}` },
  };
  const SCENE_VERT = 'attribute vec2 aPos; varying vec2 vUv; void main() { vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }';
  const SCENE_QUALITY = { smooth: { scale: 0.75, fps: 60 }, balanced: { scale: 0.5, fps: 30 }, battery: { scale: 0.34, fps: 15 } };

  /** A small WebGL renderer. One for the live wallpaper, one shared for theme-card previews. */
  function makeSceneRenderer(canvas) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    if (!gl) return null;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const progs = {};
    const compile = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const e = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error(e); }
      return s;
    };
    const program = (id) => {
      if (progs[id]) return progs[id];
      const pr = gl.createProgram();
      gl.attachShader(pr, compile(gl.VERTEX_SHADER, SCENE_VERT));
      gl.attachShader(pr, compile(gl.FRAGMENT_SHADER, GLSL_HEAD + SCENES[id].frag));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      const u = {};
      for (const n of ['uRes', 'uTime', 'uC1', 'uC2', 'uC3', 'uTex0', 'uTex1', 'uMix', 'uHasTex', 'uMouse']) u[n] = gl.getUniformLocation(pr, n);
      return (progs[id] = { pr, u, pos: gl.getAttribLocation(pr, 'aPos') });
    };
    const mkTex = () => {
      const tx = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 30, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tx;
    };
    const tex = [mkTex(), mkTex()];
    let front = 0, mixStart = 0, hasTex = false;
    return {
      gl, canvas,
      /** Upload album art (any size): drawn into a 512px square so mipmaps give us cheap blur. */
      setImage(img) {
        if (!img) { hasTex = false; return; }
        const c = document.createElement('canvas'); c.width = c.height = 512;
        const x = c.getContext('2d');
        x.drawImage(img, 0, 0, 512, 512);
        const back = 1 - front;
        gl.bindTexture(gl.TEXTURE_2D, tex[back]);
        try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); }
        catch { return; } // tainted (no CORS): keep the old one
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        if (!hasTex) { // first image: show it on both slots
          gl.bindTexture(gl.TEXTURE_2D, tex[front]);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        }
        front = back; mixStart = performance.now(); hasTex = true;
      },
      draw(id, t, colors, mouse = [0.5, 0.5]) {
        const P = program(id);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(P.pr);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(P.pos);
        gl.vertexAttribPointer(P.pos, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(P.u.uRes, canvas.width, canvas.height);
        gl.uniform1f(P.u.uTime, t % 3600);
        gl.uniform3fv(P.u.uC1, colors[0]); gl.uniform3fv(P.u.uC2, colors[1]); gl.uniform3fv(P.u.uC3, colors[2]);
        const m = Math.min(1, (performance.now() - mixStart) / 1400);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[1 - front]); gl.uniform1i(P.u.uTex0, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[front]); gl.uniform1i(P.u.uTex1, 1);
        gl.uniform1f(P.u.uMix, m * m * (3 - 2 * m));
        gl.uniform1f(P.u.uHasTex, hasTex ? 1 : 0);
        gl.uniform2f(P.u.uMouse, mouse[0], mouse[1]);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      },
      get hasTex() { return hasTex; },
    };
  }
  window.MxScenes = { SCENES, makeSceneRenderer };
})();
