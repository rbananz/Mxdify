# Making things for Mxdify

You can share three kinds of things:
- **Themes**: colors plus an optional look (animated effect, backdrop, corners, font).
- **Snippets**: one CSS file.
- **Extensions**: one JavaScript file that uses the `window.Mxdify` API.

The easiest way to start is **Mxdify → Create** inside Spotify. It builds the package for you, including a preview image, and shows the publishing steps. Ready-made examples are in [`community/examples`](community/examples).

## Publishing (about 3 minutes)

1. Create a **public** GitHub repository.
2. Upload the files from your package. At minimum, `mxdify.json` goes at the root of the repo.
3. On the repo page, click ⚙ next to **About** and add the topic **`mxdify-addon`**.

Your package then appears in **Mxdify → Community** for everyone. GitHub can take a few minutes to index a new topic. Stars on your repo raise it in the *Popular* list. To update your package, push a new commit; people who installed it get the new version when they reinstall it.

## `mxdify.json`

```json
{
  "name": "Neon Tokyo",
  "type": "theme",
  "description": "Hot pink and cyan city lights with a starfield.",
  "author": "your-github-name",
  "version": "1.0.0",
  "preview": "preview.png",
  "theme": {
    "colors": { "frame": "#07040f", "bg": "#0f0a1e", "surface": "#1e1538", "elevated": "#231a42",
                "text": "#fbefff", "subtext": "#b9a6d9", "accent": "#ff3db8", "onAccent": "#14001f" },
    "look": { "effect": { "type": "stars", "density": 60 }, "layout": { "radius": 14 } }
  }
}
```

**Common fields**

| Field | Rule |
|---|---|
| `type` | `theme`, `visualizer`, `snippet` or `extension` |
| `name` | Up to 60 characters |
| `description` | Up to 280 characters |
| `preview` | Optional image path inside the repo (16:10 looks best) |

**Per type**

| Type | What to include |
|---|---|
| Theme | `theme.colors` with all 8 hex colors. `theme.look` is optional. |
| Snippet | `"css": "snippet.css"`, the path to your CSS file. Mxdify CSS variables such as `--prism-accent` and `--prism-bg` are available. |
| Visualizer | `"script": "visualizer.js"`, the path to your visualizer code (up to 100 KB). Add a `preview` picture: **Create** makes one for you. |
| Extension | `"script": "extension.js"`, the path to your JS file. |

**Allowed `look.effect.type` values:**

| Group | Effects |
|---|---|
| Sky | `stars`, `sparkles`, `nebula`, `aurora`, `meteors`, `galaxy`, `warp` |
| Weather & nature | `snow`, `rain`, `petals`, `leaves`, `fireflies` |
| Other | `embers`, `bubbles`, `coderain`, `bokeh` |

Mxdify validates every package. Packages with bad colors, unknown fields or paths outside the repo are skipped.

## The `window.Mxdify` API (for extensions)

```js
Mxdify.addTheme(name, colors)          // add a theme; returns its id
Mxdify.useTheme(id)                    // switch theme
Mxdify.setEffect('snow', { density: 70 })
Mxdify.addSnippet(id, name, desc, css) // add a toggle to the Snippets page
Mxdify.set('layout.radius', 16)        // change any setting
Mxdify.on('apply', (palette) => {})    // runs whenever colors change
Mxdify.nowPlaying()                    // { title, artist, cover, playing, pos, dur }
Mxdify.toast('Hello!')
Mxdify.lyrics.open()
```

## Safety rules for extensions

Extensions run with the same access as Spotify itself, so Mxdify:
- asks before installing one;
- locks it to the exact commit you installed;
- only runs extensions in the desktop app.

Please keep your code readable, without minifying or obfuscating it, so people can check it before installing.

Optional: `pfx` (profile effect: confetti, petals, hearts, sparkle, lightning, pixels, bubbles), `pfxLoop`, and `theme` (two hex colours that tint the profile page).

## Visualizers

A visualizer is a few lines of JavaScript that draw on a canvas about 60 times a second. Make one in **Look → Visualizer → Make your own**: the preview moves while you type, and every built-in can be remixed as a starting point.

```js
// Ripples: a ring on every beat. Variables up here keep their values between frames.
const rings = [];
return {
  draw(v) {
    const { ctx, w, h, audio, colors } = v;
    ctx.fillStyle = v.rgba(colors.bg, 0.25);
    ctx.fillRect(0, 0, w, h);
    if (audio.beat) rings.push({ r: 10, life: 1 });
    for (const g of rings) {
      g.r += v.dt * Math.min(w, h) * 0.5;
      g.life -= v.dt * 0.6;
      ctx.strokeStyle = v.rgba(colors.accent, Math.max(0, g.life));
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, g.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    while (rings.length && rings[0].life <= 0) rings.shift();
  },
};
```

| What `draw(v)` gets | |
|---|---|
| `v.ctx`, `v.w`, `v.h` | A 2D canvas context, sized in CSS pixels and already scaled for sharp screens |
| `v.audio.bands` | 64 numbers from 0 to 1, deep bass (0) to highest treble (63) |
| `v.audio.wave` | 128 numbers from −1 to 1: the sound wave right now |
| `v.audio.bass`, `.mid`, `.treble`, `.level` | Averages from 0 to 1 |
| `v.audio.beat`, `.kick`, `.pulse`, `.bpm` | `beat` is true on the frame of a beat; `kick` jumps to how hard it hit (0–1) and is gone in about 0.15 s, best for punchy moves; `pulse` jumps to 1 and fades over about 0.3 s; `bpm` once the tempo is steady (0 until then) |
| `return { bloom, punch, draw }` | Optional, full screen and wallpaper only: `bloom` (0–1) adds a soft glow to the bright parts; `punch` (0–1) zooms the picture a little on every kick |
| `return { gl: true, draw, overlay }` | 3D: `draw(v)` gets WebGL as `v.gl` and the screen's `v.aspect`. `overlay(v)`, if present, draws on top with `v.ctx`. Start from “Blank 3D” in the editor or remix a 3D built-in |
| `v.program(vs, fs)` → `p` | Compiles GLSL ES 1.00 shaders (kept for you). `p.use({ uName: value })` sets uniforms by name: numbers, arrays (`uBands: v.audio.bands`), `[r, g, b]`, matrices, textures |
| `v.mesh({ aName: [size, numbers] }, { mode, index })` → `m` | Vertex data. `mode`: `points`, `lines`, `lineStrip`, `triangles`, `strip`. `m.draw(p, uniforms[, mode])` draws it; `m.set(aName, numbers)` changes it (same length is fastest) |
| `v.m4` | Matrices: `perspective(fovDeg, aspect)`, `lookAt(eye, target)`, `mul(a, b)`, `translate`, `scale`, `rotateX/Y/Z` |
| `v.clear(hex)`, `v.blend('add' \| 'normal' \| 'off')`, `v.depth(test, write)` | Clear, how colors combine, depth testing. Fragment shaders output premultiplied color: `vec4(rgb * a, a)` |
| `v.rgb(hex)`, `v.texture(image)` | A color as `[r, g, b]` for shaders; a texture from an image such as `v.cover` |

All 3D visualizers share one WebGL context, so keep everything you make (programs, meshes) in variables created on the first `draw` and reused after that. Mxdify frees them when your visualizer stops.
