/*!
 * Mxdify — themes & deep customization for Spotify (desktop app + web player)
 * One runtime, injected straight into Spotify's own UI. No separate app.
 * MIT License.
 */
(() => {
const BUILT_VERSION = '0.3.4'; // beta: Mxdify stays below 1.0 until it's finished
function main() {
  'use strict';
  if (window.__PRISM_LOADED__) return;
  window.__PRISM_LOADED__ = true;

  const VERSION = BUILT_VERSION;
  const VERSION_LABEL = VERSION + ' beta';
  const STORE_KEY = 'prism:settings:v1';
  const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  // The Spotify desktop app on Windows: its top strip drags the window, and Windows draws its own
  // minimize / maximize / close buttons in the top-right corner. Overlays must stay clear of both.
  const IS_WIN_APP = /Win/.test(navigator.platform || navigator.userAgent) && !/(^|\.)open\.spotify\.com$/.test(location.hostname);
  const MOD = IS_MAC ? '⌘⌥' : 'Ctrl+Alt+';
  const REDUCED = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================================================================
   * Startup animation — the logo draws itself while Spotify loads (desktop app only).
   * Self-contained so it can show before anything else is ready. Never takes clicks; leaves as soon as
   * Spotify's main area exists (after the animation has played), and after 3.5 s at the latest.
   * ================================================================ */
  // Mxdify mark: a wrench with a sound wave cut into its handle, mint to violet, with two sparkles. No background; __K__ makes ids unique.
  const LOGO_MARK_SRC = "<defs><linearGradient id=\"__K__g\" gradientUnits=\"userSpaceOnUse\" x1=\"100\" y1=\"10\" x2=\"100\" y2=\"280\"><stop offset=\"0\" stop-color=\"#5dffd0\"/><stop offset=\".45\" stop-color=\"#4fc8ff\"/><stop offset=\"1\" stop-color=\"#8a5cff\"/></linearGradient><linearGradient id=\"__K__sh\" gradientUnits=\"userSpaceOnUse\" x1=\"40\" y1=\"0\" x2=\"160\" y2=\"0\"><stop offset=\".45\" stop-color=\"#000\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#1b0b4a\" stop-opacity=\".32\"/></linearGradient><linearGradient id=\"__K__sp\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#7dffd9\"/><stop offset=\"1\" stop-color=\"#3aa8ff\"/></linearGradient><linearGradient id=\"__K__sp2\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#6fd8ff\"/><stop offset=\"1\" stop-color=\"#8a5cff\"/></linearGradient><mask id=\"__K__m\" maskUnits=\"userSpaceOnUse\" x=\"-50\" y=\"-50\" width=\"300\" height=\"400\"><g fill=\"#fff\"><circle cx=\"100\" cy=\"70\" r=\"52\"/><path d=\"M60 98 C74 118 78 128 78 146 L122 146 C122 128 126 118 140 98 Z\"/><rect x=\"78\" y=\"110\" width=\"44\" height=\"168\" rx=\"22\"/></g><path d=\"M81 -4 L119 -4 L116 64 A16 16 0 0 1 84 64 Z\" fill=\"#000\"/><circle cx=\"100\" cy=\"257\" r=\"8\" fill=\"#000\"/><rect x=\"95.0\" y=\"150\" width=\"10\" height=\"7\" rx=\"3.5\" fill=\"#000\"/><rect x=\"88.0\" y=\"166\" width=\"24\" height=\"7\" rx=\"3.5\" fill=\"#000\"/><rect x=\"84.0\" y=\"182\" width=\"32\" height=\"7\" rx=\"3.5\" fill=\"#000\"/><rect x=\"92.0\" y=\"198\" width=\"16\" height=\"7\" rx=\"3.5\" fill=\"#000\"/><rect x=\"86.0\" y=\"214\" width=\"28\" height=\"7\" rx=\"3.5\" fill=\"#000\"/><rect x=\"94.0\" y=\"230\" width=\"12\" height=\"7\" rx=\"3.5\" fill=\"#000\"/></mask></defs><g transform=\"rotate(38 100 150)\"><g mask=\"url(#__K__m)\"><rect x=\"-50\" y=\"-50\" width=\"300\" height=\"400\" fill=\"url(#__K__g)\"/><rect x=\"-50\" y=\"-50\" width=\"300\" height=\"400\" fill=\"url(#__K__sh)\"/><path d=\"M58 52 A44 44 0 0 1 76 30\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".55\" stroke-width=\"5\" stroke-linecap=\"round\"/><path d=\"M86 128 V140\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".4\" stroke-width=\"4\" stroke-linecap=\"round\"/><path d=\"M85 245 V262\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".35\" stroke-width=\"4\" stroke-linecap=\"round\"/></g></g><g transform=\"translate(170 46)\"><path d=\"M0 -15 C1.5 -4 4 -1.5 15 0 C4 1.5 1.5 4 0 15 C-1.5 4 -4 1.5 -15 0 C-4 -1.5 -1.5 -4 0 -15 Z\" fill=\"url(#__K__sp)\"/></g><g transform=\"translate(192 82)\"><path d=\"M0 -7 C.8 -2 2 -.8 7 0 C2 .8 .8 2 0 7 C-.8 2 -2 .8 -7 0 C-2 -.8 -.8 -2 0 -7 Z\" fill=\"url(#__K__sp2)\"/></g>";
  const LOGO_MARK = (id = 'mxw') => LOGO_MARK_SRC.replaceAll('__K__', id + '-');
  const LOGO_SVG = (id = 'mxl') => `<svg viewBox="-13.0 12.5 248.5 248.5" aria-hidden="true" overflow="visible">${LOGO_MARK(id)}</svg>`;
  (function bootSplash() {
    if (/(^|\.)open\.spotify\.com$/.test(location.hostname) || document.getElementById('mxdify-splash')) return;
    try { const st = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); if (st.startup && st.startup.splash === false) return; } catch {}
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const host = document.createElement('div');
    host.id = 'mxdify-splash';
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483600;pointer-events:none;';
    const sr = host.attachShadow({ mode: 'open' });
    sr.innerHTML = `<style>
.s { position: fixed; inset: 0; display: grid; place-items: center; background: radial-gradient(60% 55% at 50% 45%, #171428 0%, #0b0a12 70%); font-family: system-ui, -apple-system, "Segoe UI", sans-serif; transition: opacity .45s ease, transform .45s ease; }
.s.out { opacity: 0; }
.box { display: grid; justify-items: center; gap: 22px; }
.tile { position: relative; width: 112px; height: 112px; animation: pop .55s cubic-bezier(.2,.9,.3,1.25) both; filter: drop-shadow(0 14px 34px rgba(56,182,255,.35)); }
.tile svg { width: 100%; height: 100%; display: block; }
.wr { transform-box: view-box; transform-origin: 50% 52%; animation: turn .75s cubic-bezier(.2,.9,.3,1.2) .12s both; }
.disc { transform-box: fill-box; transform-origin: 50% 50%; animation: spin 1.1s cubic-bezier(.3,.7,.2,1) .35s both; }
.sp { transform-box: fill-box; transform-origin: 50% 50%; animation: twinkle .7s cubic-bezier(.2,.9,.3,1.4) .7s both; }
.sp2 { animation-delay: .82s; } .sp3 { animation-delay: .94s; }
@keyframes turn { from { opacity: 0; transform: rotate(-38deg) scale(.7); } to { opacity: 1; transform: none; } }
@keyframes spin { from { transform: rotate(-300deg); } to { transform: none; } }
@keyframes twinkle { from { opacity: 0; transform: scale(0) rotate(-90deg); } to { opacity: 1; transform: none; } }
.ring { display: none; position: absolute; inset: 0; border-radius: 27px; box-shadow: 0 0 0 2px rgba(143,180,255,.55); opacity: 0; animation: ring 1s ease-out .95s; }
.word { color: #fff; font-weight: 800; font-size: 26px; letter-spacing: -.02em; display: flex; align-items: center; gap: 9px; opacity: 0; transform: translateY(6px); animation: rise .5s ease-out .62s forwards; }
.word span { font-size: 11px; font-weight: 700; letter-spacing: .02em; color: #9ff5d9; background: rgba(77,255,195,.12); padding: 3px 8px; border-radius: 99px; }
.s.out .tile { transform: scale(1.06); transition: transform .45s ease; }
@keyframes pop { from { opacity: 0; transform: scale(.82); } to { opacity: 1; transform: none; } }
@keyframes pulse { 0%, 100% { opacity: .55; } 50% { opacity: .95; } }
@keyframes ring { 0% { opacity: .9; transform: scale(1); } 100% { opacity: 0; transform: scale(1.55); } }
@keyframes rise { to { opacity: 1; transform: none; } }
.still .wr, .still .disc, .still .sp { animation: none; }
.still .tile, .still .word { animation: none; opacity: 1; transform: none; }
.still .ring { display: none; }
</style><div class="s${reduce ? ' still' : ''}" role="presentation"><div class="box"><div class="tile">${LOGO_SVG('mxs')}<div class="ring"></div></div><div class="word">Mxdify<span>beta</span></div></div></div>`;
    (document.body || document.documentElement).appendChild(host);
    const t0 = performance.now(), minMs = reduce ? 500 : 1350, maxMs = 3500;
    const ready = () => !!document.querySelector('#main-view, .Root__main-view, [data-testid="now-playing-bar"]');
    const leave = () => {
      const el = sr.querySelector('.s');
      el.classList.add('out');
      setTimeout(() => host.remove(), 480);
    };
    (function wait() {
      const t = performance.now() - t0;
      if (!host.isConnected) return;
      if (host.parentNode === document.documentElement && document.body) document.body.appendChild(host);
      if (window.__mxdifySplashHold) { setTimeout(wait, 60); return; } // tests hold it to take pictures
      if ((t >= minMs && ready()) || t >= maxMs) return leave();
      setTimeout(wait, 60);
    })();
  })();

  /* ================================================================
   * Color utilities
   * ================================================================ */
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  function hexToRgb(hex) {
    hex = String(hex || '#000').trim().replace('#', '');
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    const n = parseInt(hex.slice(0, 6), 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgbToHex = (rgb) =>
    '#' + rgb.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => {
    const A = hexToRgb(a), B = hexToRgb(b);
    return rgbToHex(A.map((v, i) => v + (B[i] - v) * t));
  };
  function rgbToHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }
  function hslToRgb([h, s, l]) {
    h = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) [r, g, b] = [c, x, 0];
    else if (h < 120) [r, g, b] = [x, c, 0];
    else if (h < 180) [r, g, b] = [0, c, x];
    else if (h < 240) [r, g, b] = [0, x, c];
    else if (h < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  }
  const hsl = (h, s, l) => rgbToHex(hslToRgb([h, clamp(s), clamp(l)]));
  const toHsl = (hex) => rgbToHsl(hexToRgb(hex));
  function luminance(hex) {
    const c = hexToRgb(hex).map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  const contrast = (a, b) => {
    const L1 = luminance(a), L2 = luminance(b);
    return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
  };
  const isLight = (hex) => luminance(hex) > 0.35;
  const onColor = (hex) => (contrast(hex, '#000000') >= contrast(hex, '#ffffff') ? '#000000' : '#ffffff');
  /** Nudge lightness of fg until it reaches min contrast against bg. */
  function ensureContrast(fg, bg, min = 4.5) {
    if (contrast(fg, bg) >= min) return fg;
    let [h, s, l] = toHsl(fg);
    const dir = isLight(bg) ? -1 : 1;
    for (let i = 0; i < 40 && contrast(hsl(h, s, l), bg) < min; i++) l = clamp(l + dir * 0.025);
    return hsl(h, s, l);
  }
  function fitAccent(hex, bg) {
    let [h, s, l] = toHsl(hex);
    s = Math.max(s, 0.55);
    l = isLight(bg) ? clamp(l, 0.32, 0.5) : clamp(l, 0.52, 0.72);
    return ensureContrast(hsl(h, s, l), bg, 3);
  }
  const validHex = (v) => /^#?[0-9a-f]{6}$/i.test(String(v || '').trim());
  const normHex = (v) => '#' + String(v).trim().replace('#', '').toLowerCase();

  /* ================================================================
   * Built-in themes
   * ================================================================ */
  const T = (id, name, c, extra = {}) => ({
    id, name, builtin: true,
    colors: { frame: c[0], bg: c[1], surface: c[2], elevated: c[3], text: c[4], subtext: c[5], accent: c[6], onAccent: c[7] },
    ...extra,
  });
  const PRESETS = [
    T('classic', 'Spotify Classic', ['#000000', '#121212', '#1f1f1f', '#282828', '#ffffff', '#b3b3b3', '#1ed760', '#000000']),
    T('midnight', 'Midnight', ['#05060a', '#0c0e14', '#161a24', '#1c2130', '#e8ecf4', '#8b93a7', '#7aa2ff', '#0a0f1f']),
    T('amoled', 'AMOLED', ['#000000', '#000000', '#0e0e0e', '#161616', '#ffffff', '#9a9a9a', '#ffffff', '#000000']),
    T('dracula', 'Dracula', ['#191a21', '#282a36', '#343746', '#3a3d4e', '#f8f8f2', '#b6b9d0', '#bd93f9', '#1b1c26']),
    T('nord', 'Nord', ['#242933', '#2e3440', '#3b4252', '#434c5e', '#eceff4', '#a3adbf', '#88c0d0', '#1f2530']),
    T('catppuccin', 'Catppuccin Mocha', ['#11111b', '#1e1e2e', '#313244', '#2a2b3c', '#cdd6f4', '#a6adc8', '#cba6f7', '#1e1e2e']),
    T('gruvbox', 'Gruvbox', ['#1d2021', '#282828', '#3c3836', '#32302f', '#ebdbb2', '#a89984', '#fabd2f', '#1d2021']),
    T('tokyo', 'Tokyo Night', ['#16161e', '#1a1b26', '#24283b', '#292e42', '#c0caf5', '#8b92b8', '#7dcfff', '#15161e']),
    T('rosepine', 'Rosé Pine', ['#121019', '#191724', '#26233a', '#1f1d2e', '#e0def4', '#908caa', '#ebbcba', '#191724']),
    T('synthwave', 'Synthwave', ['#120320', '#1a0b2e', '#2b1450', '#2a1748', '#fdf2ff', '#c2a8de', '#ff4fd8', '#1a0b2e']),
    T('ocean', 'Deep Ocean', ['#021018', '#06202e', '#0c3043', '#0f374c', '#e3f6ff', '#8fb6c9', '#2ee6d6', '#032029']),
    T('forest', 'Forest', ['#0b120d', '#111a14', '#1c2a20', '#213226', '#e6f2e8', '#9db8a4', '#7bd88f', '#0b1a10']),
    T('ember', 'Ember', ['#120a08', '#1a0f0c', '#2a1915', '#2f1d18', '#fbeee8', '#c4a59a', '#ff7a45', '#1a0f0c']),
    T('solarized', 'Solarized Light', ['#e4ddc8', '#fdf6e3', '#eee8d5', '#fffbf0', '#073642', '#586e75', '#268bd2', '#ffffff']),
    T('paper', 'Paper', ['#e6e6e9', '#fafafa', '#ececf0', '#ffffff', '#18181b', '#5f5f6b', '#6d28d9', '#ffffff']),
    T('sakura', 'Sakura', ['#f3dfe5', '#fff5f7', '#fbe4ea', '#ffffff', '#3b1d27', '#84596a', '#d63a72', '#ffffff']),
    // Scene themes: a full animated wallpaper drawn on the GPU behind glass panels.
    ...[
      ['neondrive', 'Neon Drive', 'synthwave', ['#0e0219', '#170828', '#2a1248', '#2d1550', '#fff1fd', '#c7a9e0', '#ff4fd8', '#1a0222']],
      ['rainglass', 'Rain on Glass', 'rain', ['#06080b', '#0c1016', '#161c24', '#1b222b', '#e9eff6', '#97a4b3', '#8ab4ff', '#08101c']],
      ['northern', 'Northern Lights', 'aurora', ['#020a0c', '#06131a', '#0e222b', '#122a34', '#e8fbff', '#93b9c2', '#4dffc3', '#032019']],
      ['moonlit', 'Moonlit Sea', 'ocean', ['#03060d', '#081020', '#111c33', '#15223d', '#eaf0ff', '#97a6c6', '#9db8ff', '#0a1226']],
      ['liquid', 'Liquid', 'liquid', ['#07050f', '#0e0a1c', '#1b1533', '#211a3d', '#f6f1ff', '#b2a6d0', '#b48cff', '#120a26']],
      ['livingcover', 'Living Cover', 'cover', ['#060607', '#0d0d10', '#19191e', '#1f1f25', '#f6f6f8', '#a5a5b0', '#f2f2f5', '#0b0b0d']],
      ['andromeda', 'Andromeda', 'galaxy', ['#04040b', '#090a17', '#14162b', '#181a33', '#eef0ff', '#9ea3c4', '#8fa8ff', '#090c1f']],
      ['lavalamp', 'Lava Lamp', 'lava', ['#0d0507', '#170a0d', '#2a1318', '#31161c', '#fff0ef', '#cba3a1', '#ff5a4e', '#1a0503']],
    ].map(([id, name, sc, c]) => T(id, name, c, { look: {
      effect: { type: 'none' },
      background: { type: 'scene', scene: sc, dim: 0, blur: 0, saturate: 100, panelAlpha: 20, panelBlur: 2, sceneSpeed: 50, sceneQuality: 'balanced' },
      layout: { radius: 14, floatingBar: true } } })),
    // More scene themes (these used to be particle effects).
    ...[
      ['starlight', 'Starlight', 'starfield', ['#03040c', '#080b1c', '#131833', '#171d3b', '#eef1ff', '#9aa3c9', '#a9b8ff', '#070a1a']],
      ['nebula', 'Nebula', 'nebula', ['#06020e', '#0d0620', '#1c1036', '#211441', '#f6efff', '#b7a6d6', '#c084fc', '#12051f']],
      ['aurora', 'Aurora Ribbons', 'ribbons', ['#020a0c', '#06131a', '#0e222b', '#122a34', '#e8fbff', '#93b9c2', '#4dffc3', '#032019']],
      ['meteors', 'Meteor Shower', 'meteors', ['#04030a', '#0a0816', '#16122a', '#1b1631', '#f4f1ff', '#a39fc0', '#ffb86b', '#1a0f02']],
      ['winter', 'Winter', 'snowforest', ['#060b12', '#0b1420', '#15222f', '#1a2938', '#eef7ff', '#9eb3c6', '#8fd3ff', '#06121c']],
      ['blossom', 'Cherry Blossom', 'sakura', ['#14080c', '#1d0d13', '#2d1620', '#331a25', '#ffeef3', '#d3a5b5', '#ff8fb3', '#2a0a16']],
      ['autumn', 'Autumn', 'autumn', ['#0d0805', '#16100b', '#251b13', '#2b2016', '#fff4e6', '#c9b29a', '#ff9a3c', '#1f0e00']],
      ['rainynight', 'Rainy Night', 'city', ['#05070a', '#0b0f14', '#151b22', '#1a2129', '#e2e8ef', '#8d98a6', '#6fb6ff', '#061321']],
      ['fireflies', 'Firefly Forest', 'fireflies', ['#040a06', '#08120b', '#112116', '#14281a', '#e9f5e6', '#98b597', '#d7f36b', '#0b1504']],
      ['campfire', 'Campfire', 'campfire', ['#0c0503', '#160906', '#26120c', '#2c160f', '#fff1e8', '#c9a596', '#ff8a3d', '#1a0700']],
      ['deepsea', 'Deep Sea', 'deepsea', ['#010a12', '#03121f', '#08243a', '#0a2b44', '#e0f7ff', '#86b4c9', '#38e1ff', '#011824']],
      ['hacker', 'Terminal', 'matrix', ['#000000', '#020a03', '#071a0a', '#0a200d', '#c8ffd0', '#5fae6c', '#39ff6a', '#001a05']],
      ['stardust', 'Stardust', 'stardust', ['#0a0710', '#120d1b', '#1f182c', '#251c35', '#fff8ec', '#c9b9a6', '#ffd479', '#1a1205']],
    ].map(([id, name, sc, c]) => T(id, name, c, { look: {
      effect: { type: 'none' },
      background: { type: 'scene', scene: sc, dim: 0, blur: 0, saturate: 100, panelAlpha: 20, panelBlur: 2, sceneSpeed: 50, sceneQuality: 'balanced' },
      layout: { radius: 14, floatingBar: true } } })),
  ];
  const COLOR_KEYS = [
    ['frame', 'Window frame', 'Gaps and edges around the panels'],
    ['bg', 'Panels', 'Main background of the sidebar, main view and queue'],
    ['surface', 'Cards & hover', 'Hovered rows, cards, inputs'],
    ['elevated', 'Menus & popups', 'Context menus, dialogs, tooltips'],
    ['text', 'Text', 'Primary text and icons'],
    ['subtext', 'Secondary text', 'Artists, metadata, timestamps'],
    ['accent', 'Accent', 'Play buttons, progress, active states'],
    ['onAccent', 'Text on accent', 'Icon inside the play button'],
  ];

  /* ================================================================
   * Hide-able elements, snippets, fonts
   * ================================================================ */
  const HIDEABLE = [
    ['upgrade', 'Premium / Upgrade buttons', 'button[aria-label*="Premium" i], a[href*="spotify.com/premium"], [data-testid="upgrade-button"]'],
    ['install', '“Install app” button (web)', 'a[href*="/download"], button[aria-label*="Install" i]'],
    ['whatsnew', 'What’s New bell', 'button[aria-label="What\'s New"], button[aria-label="What’s New"], [data-testid="whats-new-feed-button"]'],
    ['friends', 'Friend Activity button', 'button[aria-label="Friend Activity"], [data-testid="friend-activity-button"]'],
    ['navarrows', 'Back / forward arrows', '[data-testid="top-bar-back-button"], [data-testid="top-bar-forward-button"]'],
    ['npv', 'Now Playing view button', '[data-testid="control-button-npv"]'],
    ['lyrics', 'Lyrics button', '[data-testid="lyrics-button"]'],
    ['queue', 'Queue button', '[data-testid="control-button-queue"]'],
    ['devices', 'Connect-to-device button', '[data-testid="control-button-device-picker"], button[aria-label="Connect to a device"]'],
    ['miniplayer', 'Mini player button', '[data-testid="pip-toggle-button"]'],
    ['fullscreen', 'Full screen button', '[data-testid="fullscreen-mode-button"]'],
    ['volume', 'Volume slider', '[data-testid="volume-bar"]'],
    ['createpl', '“Create playlist” (+) button', 'button[aria-label="Create playlist or folder"], button[aria-label="Create"]'],
  ];

  const SNIPPETS = [
    {
      id: 'smooth-ui', name: 'Smooth everything', desc: 'Silky hover fades on rows, cards and list items.',
      css: `[data-testid="tracklist-row"], [data-encore-id="card"], .main-card-card, [data-encore-id="listRow"], [role="row"] { transition: background-color .22s ease, box-shadow .25s ease, transform .25s cubic-bezier(.2,.8,.2,1) !important; }
[data-encore-id="card"]:hover img, .main-card-card:hover img { filter: brightness(1.06) saturate(1.08); transition: filter .3s; }`,
    },
    {
      id: 'progress-glow', name: 'Glowing progress bar', desc: 'A soft accent glow on the seek bar.',
      css: `.Root__now-playing-bar [data-testid="progress-bar"] [class*="fillColor"], .Root__now-playing-bar [data-testid="progress-bar"] [class*="progressBar-fill"], .Root__now-playing-bar .x-progressBar-fillColor { box-shadow: 0 0 10px color-mix(in srgb, var(--prism-accent) 70%, transparent) !important; }`,
    },
    {
      id: 'soft-shadows', name: 'Soft depth', desc: 'Gentle shadows that lift panels and menus off the background.',
      css: `.Root__nav-bar, .Root__main-view, .Root__right-sidebar, #Desktop_LeftSidebar_Id, #main-view { box-shadow: 0 10px 40px rgba(0,0,0,.28) !important; }
#context-menu ul, [role="menu"] { box-shadow: 0 18px 50px rgba(0,0,0,.45) !important; }`,
    },
    {
      id: 'card-lift', name: 'Card hover lift', desc: 'Album and playlist cards float up when hovered.',
      css: `[data-encore-id="card"], .main-card-card { transition: transform .25s cubic-bezier(.2,.8,.2,1), box-shadow .25s !important; }
[data-encore-id="card"]:hover, .main-card-card:hover { transform: translateY(-4px); box-shadow: 0 14px 32px rgba(0,0,0,.35); }`,
    },
    {
      id: 'vinyl', name: 'Spinning vinyl', desc: 'The cover in the player bar spins like a record while music plays.',
      css: `.Root__now-playing-bar [data-testid="cover-art-image"], [data-testid="now-playing-widget"] img { border-radius: 50% !important; animation: prism-spin 9s linear infinite; animation-play-state: paused; }
html[data-prism-playing="true"] .Root__now-playing-bar [data-testid="cover-art-image"], html[data-prism-playing="true"] [data-testid="now-playing-widget"] img { animation-play-state: running; }
@keyframes prism-spin { to { transform: rotate(360deg); } }`,
    },
    {
      id: 'accent-progress', name: 'Accent progress bars', desc: 'Seek and volume bars always use your accent instead of white.',
      css: `[data-testid="progress-bar"], [data-testid="progress-bar"] *, [data-testid="playback-progressbar"], [data-testid="playback-progressbar"] *, [data-testid="volume-bar"], [data-testid="volume-bar"] *, .progress-bar, .Root__now-playing-bar [style*="--fg-color"] { --fg-color: var(--prism-accent) !important; }`,
    },
    {
      id: 'gradient-progress', name: 'Gradient progress bar', desc: 'Two-tone gradient fill on the seek bar.',
      css: `[data-testid="progress-bar"] [class*="fillColor"], [data-testid="progress-bar"] [class*="progressBar-fill"], .x-progressBar-fillColor { background: linear-gradient(90deg, var(--prism-accent), var(--prism-accent2)) !important; }`,
    },
    {
      id: 'glow', name: 'Play button glow', desc: 'Soft accent glow around play buttons.',
      css: `.Root__now-playing-bar [data-testid="control-button-playpause"], [data-testid="action-bar-row"] [data-testid="play-button"] { box-shadow: 0 0 22px color-mix(in srgb, var(--prism-accent) 55%, transparent) !important; border-radius: 999px; }`,
    },
    {
      id: 'frosted-menus', name: 'Frosted menus', desc: 'Context menus and popovers become translucent glass.',
      css: `#context-menu ul, [role="menu"], .main-contextMenu-menu, [data-tippy-root] > div { background: color-mix(in srgb, var(--prism-elev) 78%, transparent) !important; backdrop-filter: blur(22px) saturate(1.4) !important; }`,
    },
    {
      id: 'thin-scroll', name: 'Slim accent scrollbars', desc: 'Thin, rounded scrollbars tinted with the accent.',
      css: `::-webkit-scrollbar { width: 8px !important; height: 8px !important; }
::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--prism-text) 22%, transparent) !important; border-radius: 8px !important; }
::-webkit-scrollbar-thumb:hover, .os-scrollbar-handle:hover { background: var(--prism-accent) !important; }
.os-scrollbar-handle { background: color-mix(in srgb, var(--prism-text) 22%, transparent) !important; border-radius: 8px !important; }`,
    },
    {
      id: 'no-scroll', name: 'Hide scrollbars', desc: 'Scrolling still works, the bars just disappear.',
      css: `::-webkit-scrollbar { width: 0 !important; height: 0 !important; } .os-scrollbar { opacity: 0 !important; }`,
    },
    {
      id: 'big-lyrics', name: 'Big lyrics', desc: 'Larger, bolder lyrics text.',
      css: `.lyrics-lyricsContent-lyric, [data-testid="fullscreen-lyric"] { font-size: 2.4rem !important; line-height: 1.25 !important; letter-spacing: -.01em; }`,
    },
    {
      id: 'tabular', name: 'Tabular numbers', desc: 'Durations and track numbers line up perfectly.',
      css: `[data-testid="tracklist-row"], [data-testid="playback-position"], [data-testid="playback-duration"] { font-variant-numeric: tabular-nums !important; }`,
    },
    {
      id: 'dim-unfocused', name: 'Dim when unfocused', desc: 'The window dims a little when you switch to another app.',
      css: `html[data-prism-focus="false"] #main { filter: brightness(.72) saturate(.8); transition: filter .4s; } #main { transition: filter .4s; }`,
    },
    {
      id: 'no-motion', name: 'Reduce motion', desc: 'Turns off Spotify’s transitions and animations.',
      css: `*, *::before, *::after { transition-duration: 0s !important; animation-duration: 0s !important; }`,
    },
  ];

  const FONTS = {
    default: { label: 'Spotify default', stack: null },
    system: { label: 'System UI', stack: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
    Inter: { label: 'Inter', stack: '"Inter", system-ui, sans-serif', google: 'Inter' },
    Manrope: { label: 'Manrope', stack: '"Manrope", system-ui, sans-serif', google: 'Manrope' },
    Outfit: { label: 'Outfit', stack: '"Outfit", system-ui, sans-serif', google: 'Outfit' },
    Nunito: { label: 'Nunito', stack: '"Nunito", system-ui, sans-serif', google: 'Nunito' },
    'Space Grotesk': { label: 'Space Grotesk', stack: '"Space Grotesk", system-ui, sans-serif', google: 'Space+Grotesk' },
    'JetBrains Mono': { label: 'JetBrains Mono', stack: '"JetBrains Mono", ui-monospace, monospace', google: 'JetBrains+Mono' },
    custom: { label: 'Custom…', stack: null },
  };

  /* ================================================================
   * Settings
   * ================================================================ */
  const DEFAULTS = {
    v: 4,
    themeId: 'midnight',
    customThemes: [],
    dynamic: 'off', // off | album-accent | album-full | rainbow
    headers: 'theme', // keep | theme | off
    background: { type: 'none', imageUrl: '', blur: 60, dim: 55, saturate: 130, panelAlpha: 26, panelBlur: 10, scene: 'liquid', sceneSpeed: 50, sceneQuality: 'balanced', vizId: 'aurora' },
    layout: { radius: 10, gap: 8, coverRadius: 6, floatingBar: false, font: 'default', customFont: '', smooth: true },
    hide: { upgrade: true, install: true },
    customHide: [],
    snippets: { 'card-lift': true, 'thin-scroll': true, 'accent-progress': true, 'smooth-ui': true, 'progress-glow': true, 'soft-shadows': true },
    customCss: '',
    schedule: { mode: 'off', day: 'paper', night: 'midnight', dayStart: '07:00', nightStart: '19:00' },
    zen: { idleMinutes: 0, clock: true, style: 'cover', effect: 'theme' },
    fab: { show: true, position: 'auto', mode: 'page' }, // auto = button in Spotify's top bar; mode: open as a page inside Spotify, or as a window
    effect: { type: 'none', density: 50, speed: 50, opacity: 85, layer: 'auto', color: 'theme', interactive: true },
    lookFrom: null, // id of the animated theme whose look is currently applied
    lookSaved: null, // user's own look before an animated theme replaced it
    favorites: [],
    ext: { stats: true, blocklist: false, toasts: false, notify: false, keys: true, pomodoro: false },
    blocklist: [],
    pomodoro: { work: 25, rest: 5, pauseOnBreak: true },
    onboarded: false,
    community: {}, // installed gallery items: { "owner/repo": { type, name, ... } }
    smartFx: false, // Match my music may also swap the effect (only when on)
    recolorGreen: true, // recolor leftover Spotify-green bits to the theme accent
    recolor: [], // user-picked elements to recolor
    lyrics: { source: 'ask', size: 46, offset: 0, style: '3d', button: true },
    page: { wide: false, smooth: true }, // Mxdify's page: also cover Now Playing; eased wheel scrolling
    viz: { id: 'sphere', sens: 100, button: true, mini: true }, // music visualizers
    startup: { splash: true }, // the logo animation while Spotify starts
    sceneMigrated: false,
    updates: { auto: true },
    rules: [], rulesBase: null,
    discord: { on: false, clientId: '', appName: '', line1: '{title}', line2: 'by {artist}', imageText: '{theme} theme · Mxdify', cover: true, button: true, paused: 'show', statusShows: 'song' },
    profile: { on: true, myId: '', banner: { type: 'theme', colors: ['#ff3db8', '#7a5cff', '#0b0a1a'], angle: 135, motion: true, darken: 35, image: '', scene: 'aurora', ix: 50, iy: 35, zoom: 100, look: 'natural', height: 'normal', vizId: 'aurora' }, effect: 'stars', density: 60, ring: 'spin', name: 'gradient', tagline: '', nowPlaying: true, showOthers: false, hidden: [],
      deco: 'none', nameFont: 'default', badges: true, stats: true, onRepeat: true, song: null,
      shape: 'circle', parallax: true, intro: true, week: true, about: { text: '', links: [] },
      status: { k: 'none', text: '', until: 0 }, top4: [], level: true,
      pfx: 'none', pfxLoop: false, theme: { on: false, c1: '#4dffc3', c2: '#7c4dff' }, anim: false },
  };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  function deepMerge(base, over) {
    if (Array.isArray(base)) return Array.isArray(over) ? over : base;
    if (base && typeof base === 'object') {
      const out = { ...base };
      if (over && typeof over === 'object' && !Array.isArray(over))
        for (const k of Object.keys(over)) out[k] = k in base ? deepMerge(base[k], over[k]) : over[k];
      return out;
    }
    return over === undefined ? base : over;
  }
  function load() {
    let s;
    try { s = deepMerge(clone(DEFAULTS), JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); }
    catch { s = clone(DEFAULTS); }
    if (s.v < 2) { // 1.2: move the launcher into Spotify's top bar, theme-tinted headers
      s.fab.position = 'auto';
      if (s.headers === 'keep' || s.headers === 'tint') s.headers = 'theme';
      s.v = 2;
    }
    if (s.v < 4) { if (s.effect && s.effect.layer === 'back') s.effect.layer = 'auto'; }
    if (s.v < 3) { // 1.4: polish pack on; animated looks re-applied with the new in-panel renderer
      Object.assign(s.snippets, { 'smooth-ui': true, 'progress-glow': true, 'soft-shadows': true });
      if (s.lookFrom) s.reapplyLook = true;
      s.v = 3;
    }
    s.v = 4;
    return s;
  }
  let S = load();
  // 0.3.1: seeing other people's shared looks is now opt-in (it asks GitHub about the profile you're viewing).
  try { if (!localStorage.getItem('prism:clear033')) { localStorage.setItem('prism:clear033', '1'); const b = S.background;
    if (b && b.type !== 'none' && b.panelAlpha > 14 && b.panelAlpha < 80) { b.panelAlpha = Math.max(12, Math.round(b.panelAlpha * 0.6)); if (b.type === 'scene') b.panelBlur = Math.min(b.panelBlur, 3); }
    if (S.page) S.page.wide = false; setTimeout(() => save(), 0); } } catch {}
  try { if (!localStorage.getItem('prism:glass032')) { localStorage.setItem('prism:glass032', '1'); const b = S.background; if (b && b.panelAlpha === 68 && b.panelBlur === 20) { b.panelAlpha = 40; b.panelBlur = 16; setTimeout(() => save(), 0); } } } catch {}
  try { if (!localStorage.getItem('prism:privacy031')) { localStorage.setItem('prism:privacy031', '1'); if (S.profile && S.profile.showOthers) { S.profile.showOthers = false; setTimeout(() => save(), 0); } } } catch {}
  // 0.2.9: visualizers went 3D. Anyone still on the old default gets the new 3D one, once.
  try { if (!localStorage.getItem('prism:viz3d')) { localStorage.setItem('prism:viz3d', '1'); if (S.viz.id === 'halo') { S.viz.id = 'sphere'; setTimeout(() => save(), 0); } } } catch {}
  let saveTimer;
  const save = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch {} }, 150);
  };
  const getPath = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), S);
  function setPath(path, v) {
    const keys = path.split('.');
    let o = S;
    for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]] ??= {};
    o[keys[keys.length - 1]] = v;
    // Tweaking an animated theme's look means you've adopted it: keep it when switching colors later.
    if (S.lookFrom && /^(effect|background|layout|headers)\b/.test(path)) { S.lookFrom = null; S.lookSaved = null; }
    save();
    apply();
  }

  /* ================================================================
   * Live state
   * ================================================================ */
  const state = {
    track: { cover: '', title: '', artist: '', playing: false, key: '' },
    dyn: null, // { dominant, vibrant } from album art
    dynUrl: '',
    hue: 0,
    sleep: null, // { endAt } | { track: key }
    lastActivity: Date.now(),
    zenOpen: false,
    zenFromIdle: false,
    picking: false,
    skippedKey: '',
    fxCovered: null, // effect type that Spotify turned out to be hiding (rendered in front instead)
    coverStrikes: 0,
    listenSec: 0, // seconds the current track has actually played (stats)
    pomo: null, // { phase: 'work' | 'rest', endAt }
  };
  const listeners = {};
  const on = (ev, fn) => ((listeners[ev] ??= []).push(fn), () => (listeners[ev] = listeners[ev].filter((f) => f !== fn)));
  const emit = (ev, data) => (listeners[ev] || []).forEach((fn) => { try { fn(data); } catch (e) { console.warn('[Mxdify]', e); } });

  /* ================================================================
   * Themes / palette
   * ================================================================ */
  const allThemes = () => [...S.customThemes, ...PRESETS];
  const themeById = (id) => allThemes().find((t) => t.id === id);

  /* ---- Looks: animated themes carry effect + backdrop + shape + font ---- */
  const lookOf = () => ({
    effect: { ...S.effect },
    background: { ...S.background },
    layout: { radius: S.layout.radius, font: S.layout.font, customFont: S.layout.customFont, floatingBar: S.layout.floatingBar, coverRadius: S.layout.coverRadius },
  });
  function applyLookObject(look) {
    S.effect = { ...DEFAULTS.effect, ...(look.effect || {}) };
    S.background = { ...DEFAULTS.background, imageUrl: S.background.imageUrl, ...(look.background || {}) };
    S.layout = { ...S.layout, radius: DEFAULTS.layout.radius, font: 'default', floatingBar: false, ...(look.layout || {}) };
  }
  const defaultLook = () => ({
    effect: { ...DEFAULTS.effect },
    background: { ...DEFAULTS.background, imageUrl: S.background.imageUrl },
    layout: { radius: DEFAULTS.layout.radius, font: 'default', customFont: '', floatingBar: false, coverRadius: DEFAULTS.layout.coverRadius },
  });
  /** Select a theme; animated themes swap in their look, and leaving one restores yours. */
  function selectTheme(id) {
    const t = themeById(id);
    if (!t) return;
    if (t.look) {
      if (!S.lookFrom) S.lookSaved = lookOf();
      applyLookObject(t.look);
      S.lookFrom = t.id;
    } else if (S.lookFrom) {
      if (S.lookSaved) {
        S.effect = { ...DEFAULTS.effect, ...S.lookSaved.effect };
        S.background = { ...DEFAULTS.background, ...S.lookSaved.background };
        S.layout = { ...S.layout, ...S.lookSaved.layout };
      }
      S.lookFrom = null;
      S.lookSaved = null;
    }
    S.themeId = t.id;
    save();
    apply();
  }
  function scheduledThemeId() {
    const sc = S.schedule;
    if (sc.mode === 'system') return matchMedia('(prefers-color-scheme: light)').matches ? sc.day : sc.night;
    if (sc.mode === 'time') {
      const now = new Date();
      const mins = now.getHours() * 60 + now.getMinutes();
      const p = (s) => { const [h, m] = String(s).split(':').map(Number); return (h || 0) * 60 + (m || 0); };
      const d = p(sc.dayStart), n = p(sc.nightStart);
      const isDay = d < n ? mins >= d && mins < n : !(mins >= n && mins < d);
      return isDay ? sc.day : sc.night;
    }
    return null;
  }
  // 2.4: particle themes became scenes. Re-apply the new look for whoever is using one.
  (function migrateSceneThemes() {
    try {
      if (S.sceneMigrated) return;
      S.sceneMigrated = true;
      const t = themeById(S.lookFrom || '');
      if (t && t.look && t.look.background && t.look.background.type === 'scene' && S.background.type !== 'scene') applyLookObject(t.look);
      save();
    } catch {}
  })();
  const activeTheme = () => themeById(scheduledThemeId() || S.themeId) || PRESETS[1];

  function paletteFromSeed(seed, vibrant, light) {
    const [h, s] = toHsl(seed);
    const sat = Math.min(s, 0.55);
    const p = light
      ? { frame: hsl(h, sat * 0.5, 0.86), bg: hsl(h, sat * 0.6, 0.97), surface: hsl(h, sat * 0.5, 0.91), elevated: '#ffffff', text: hsl(h, 0.3, 0.1), subtext: hsl(h, 0.15, 0.36) }
      : { frame: hsl(h, sat * 0.5, 0.035), bg: hsl(h, sat * 0.5, 0.08), surface: hsl(h, sat * 0.42, 0.135), elevated: hsl(h, sat * 0.42, 0.16), text: hsl(h, 0.25, 0.96), subtext: hsl(h, 0.14, 0.72) };
    p.accent = fitAccent(vibrant || seed, p.bg);
    p.onAccent = onColor(p.accent);
    return p;
  }

  function resolvePalette() {
    const t = activeTheme();
    let p = { ...t.colors };
    const light = isLight(p.bg);
    if (state.dyn && S.dynamic === 'album-accent') {
      p.accent = fitAccent(state.dyn.vibrant, p.bg);
      p.onAccent = onColor(p.accent);
    } else if (state.dyn && (S.dynamic === 'album-full' || S.dynamic === 'album-smart')) {
      p = paletteFromSeed(state.dyn.dominant, state.dyn.vibrant, light);
    } else if (S.dynamic === 'rainbow') {
      p.accent = fitAccent(hsl(state.hue, 0.8, 0.6), p.bg);
      p.onAccent = onColor(p.accent);
    }
    const [ah, as, al] = toHsl(p.accent);
    p.accent2 = hsl(ah + 45, as, al);
    p.light = light;
    return p;
  }

  /* ================================================================
   * Album-art color extraction
   * ================================================================ */
  const hiRes = (url) => String(url || '').replace(/^spotify:image:/, 'https://i.scdn.co/image/').replace(/ab67616d0000(4851|1e02)/, 'ab67616d0000b273');
  /** Album art comes in 64 / 300 / 640 px versions that only differ by a size code, so any of them can be upgraded. */
  const upgradable = (u) => /ab67616d0000(4851|1e02|b273)[0-9a-f]{8,}/i.test(String(u || ''));
  function srcsetBest(img) {
    let best = null;
    for (const part of (img.getAttribute('srcset') || '').split(',')) {
      const [u, d] = part.trim().split(/\s+/);
      const w = parseInt(d) || 0;
      if (u && (!best || w > best.w)) best = { u, w };
    }
    return best;
  }
  /* When Spotify only hands us a small picture we can't upgrade, ask Spotify's public link preview
   * (oEmbed) for the song: it answers with a standard cover link that upgrades to 640 px. Cached per song. */
  const COVER_KEY = 'prism:covers:v1';
  const coverCache = (() => { try { return new Map(Object.entries(JSON.parse(localStorage.getItem(COVER_KEY) || '{}'))); } catch { return new Map(); } })();
  const coverPending = new Set();
  let coverFails = 0;
  function saveCoverCache() {
    try {
      const keys = [...coverCache.keys()];
      if (keys.length > 600) keys.slice(0, keys.length - 600).forEach((k) => coverCache.delete(k));
      localStorage.setItem(COVER_KEY, JSON.stringify(Object.fromEntries(coverCache)));
    } catch {}
  }
  function resolveCover(id, onDone) {
    if (!id || coverCache.has(id) || coverPending.has(id) || coverFails > 8) return;
    coverPending.add(id);
    const path = id.includes(':') ? id.replace(':', '/') : 'track/' + id;
    net('https://open.spotify.com/oembed?url=' + encodeURIComponent('https://open.spotify.com/' + path), 'json')
      .then((j) => {
        const u = j && j.thumbnail_url;
        if (u && upgradable(u)) { coverCache.set(id, u); saveCoverCache(); coverFails = 0; coverLastErr = ''; onDone && onDone(hiRes(u)); }
        else coverLastErr = 'preview had no usable cover: ' + String(u).slice(0, 80);
      })
      .catch((e) => { coverFails++; coverLastErr = String((e && e.message) || e).slice(0, 120); })
      .finally(() => coverPending.delete(id));
  }
  /** Set a cover as an element's background now, and swap in a sharp one when the lookup finishes. */
  function coverBg(el, c, id, key = '') {
    const u = sharpCover(c, id, 'mid', key);
    if (u) el.style.backgroundImage = `url("${cssUrl(u)}")`;
    if (!upgradable(u) && id) resolveCover(id, (big) => { if (el.isConnected) el.style.backgroundImage = `url("${cssUrl(coverMid(big))}")`; });
    return el;
  }
  const trackIdOf = (url) => {
    const s = String(url || '');
    const t = s.match(/track[:/]([A-Za-z0-9]{22})/); if (t) return t[1];
    const o = s.match(/\/(album|episode|show)\/([A-Za-z0-9]{22})/); return o ? o[1] + ':' + o[2] : '';
  };
  const songKey = (t, a) => 't:' + String(t || '').toLowerCase() + '\u0000' + String(a || '').toLowerCase();
  let coverLastErr = '';
  /** The sharpest cover we know for a history entry or song. */
  function sharpCover(c, id, size = 'mid', key = '') {
    let u = c && upgradable(c) ? c : id && coverCache.get(id) ? coverCache.get(id) : key && coverCache.get(key) ? coverCache.get(key) : c || '';
    return size === 'big' ? hiRes(u) : coverMid(u);
  }

  /** Every place Spotify shows the current cover; pick the one that gives the sharpest picture. */
  function bestCover(ms, widget, bar) {
    const cands = [];
    for (const a of (ms && ms.artwork) || []) if (a && a.src) cands.push({ u: a.src, w: parseInt(a.sizes) || 0 });
    const imgs = [];
    if (widget) imgs.push(...widget.querySelectorAll('img'));
    if (bar) imgs.push(...bar.querySelectorAll('[data-testid="cover-art-image"]'));
    for (const sel of ['[data-testid="now-playing-view"] [data-testid="cover-art-image"]', '.main-nowPlayingView-coverArt img', '[data-testid="NPV_Panel_OpenDiv"] img', '[data-testid="fullscreen-mode-container"] [data-testid="cover-art-image"]']) {
      const im = document.querySelector(sel); if (im) imgs.push(im);
    }
    for (const im of imgs) {
      const ss = srcsetBest(im); if (ss) cands.push({ u: ss.u, w: ss.w });
      const u = im.currentSrc || im.src; if (u) cands.push({ u, w: im.naturalWidth || 0 });
    }
    let best = null, bestScore = -1;
    for (const c of cands) {
      if (/^(blob|data):/.test(c.u) && cands.some((x) => !/^(blob|data):/.test(x.u))) continue; // prefer real links
      const score = upgradable(c.u) ? 100000 : c.w; // any upgradable link becomes 640 px; the earliest source wins ties
      if (score > bestScore) { best = c.u; bestScore = score; }
    }
    return best || '';
  }
  const paletteCache = new Map();
  async function extractColors(url) {
    if (!url) return null;
    if (paletteCache.has(url)) return paletteCache.get(url);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    try { await img.decode(); }
    catch (e) {
      // CORS blocked? Ask the loader (e.g. the browser extension) to fetch it for us.
      if (typeof window.__PRISM_FETCH_IMAGE__ !== 'function') throw e;
      img.src = await window.__PRISM_FETCH_IMAGE__(url);
      await img.decode();
    }
    const N = 36;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, N, N);
    const d = ctx.getImageData(0, 0, N, N).data;
    const buckets = Array.from({ length: 24 }, () => ({ n: 0, r: 0, g: 0, b: 0, s: 0 }));
    let ar = 0, ag = 0, ab = 0, total = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      ar += r; ag += g; ab += b; total++;
      const [h, s, l] = rgbToHsl([r, g, b]);
      if (s < 0.18 || l < 0.1 || l > 0.9) continue;
      const k = Math.floor(h / 15) % 24;
      const bk = buckets[k];
      bk.n++; bk.r += r; bk.g += g; bk.b += b; bk.s += s;
    }
    const avg = rgbToHex([ar / total, ag / total, ab / total]);
    let best = null, bestScore = 0, dom = null, domN = 0;
    for (const bk of buckets) {
      if (!bk.n) continue;
      const score = bk.n * (bk.s / bk.n) ** 2;
      if (score > bestScore) { bestScore = score; best = bk; }
      if (bk.n > domN) { domN = bk.n; dom = bk; }
    }
    const col = (bk) => rgbToHex([bk.r / bk.n, bk.g / bk.n, bk.b / bk.n]);
    const res = { dominant: dom ? col(dom) : avg, vibrant: best ? col(best) : avg, average: avg };
    paletteCache.set(url, res);
    if (paletteCache.size > 60) paletteCache.delete(paletteCache.keys().next().value);
    return res;
  }

  /* ================================================================
   * Spotify DOM helpers (no internal APIs — works on desktop & web)
   * ================================================================ */
  const $ = (sel, root = document) => { try { return root.querySelector(sel); } catch { return null; } };
  const $first = (...sels) => { for (const s of sels) { const el = $(s); if (el) return el; } return null; };
  /** Spotify's main content area: .Root__main-view in older builds, #main-view in newer ones. */
  const mainArea = () => $first('.Root__main-view', '#main-view');
  /* Now playing. Sources, most reliable first:
     1) Media Session metadata (what Spotify publishes for media keys / the OS media overlay)
     2) the now-playing widget's links and aria-label
     3) known test ids
     4) the window title ("Song • Artist") */
  const txt = (el) => (el ? el.textContent.trim() : '');
  function readNowPlaying() {
    const bar = $first('[data-testid="now-playing-bar"]', '.Root__now-playing-bar', 'footer');
    const widget = $first('[data-testid="now-playing-widget"]', '[aria-label^="Now playing" i]') || bar;
    let title = '', artist = '', cover = '';
    const ms = navigator.mediaSession && navigator.mediaSession.metadata;
    if (ms && ms.title) {
      title = ms.title; artist = ms.artist || '';
    }
    cover = bestCover(ms, widget, bar);
    if (!title) title = txt($first('[data-testid="context-item-info-title"]', '[data-testid="nowplaying-track-link"]'))
      || txt(widget && $('[data-testid="context-item-link"], a[href*="/track/"], a[href*="/album/"], a[href*="/episode/"]', widget));
    if (!artist) artist = txt($first('[data-testid="context-item-info-subtitles"]', '[data-testid="context-item-info-artist"]'))
      || (widget ? [...widget.querySelectorAll('a[href*="/artist/"], a[href*="/show/"]')].map(txt).filter(Boolean).join(', ') : '');
    if (!title && widget) {
      const m = (widget.getAttribute('aria-label') || '').match(/^now playing:?\s*(.+?)\s+by\s+(.+)$/i);
      if (m) { title = m[1]; artist = artist || m[2]; }
    }
    if (!title) {
      const m = document.title.match(/^(.+?)\s+[•·–-]\s+(.+)$/);
      if (m && !/^spotify/i.test(m[1])) { title = m[1]; artist = artist || m[2]; }
    }
    if (!cover) {
      const img = (widget && $('img', widget)) || (bar && ($('[data-testid="cover-art-image"]', bar) || $('img', bar)));
      cover = img ? srcsetBest(img)?.u || img.currentSrc || img.src : '';
    }
    const sk = title ? songKey(title, artist) : '';
    if (!upgradable(cover) && title) {
      const id = trackIdOf(trackLink());
      if (id && coverCache.has(id)) cover = coverCache.get(id);
      else if (coverCache.has(sk)) cover = coverCache.get(sk);
      else if (id) resolveCover(id, (big) => { coverCache.set(sk, big); saveCoverCache(); });
    } else if (sk && upgradable(cover) && coverCache.get(sk) !== cover) { coverCache.set(sk, cover); saveCoverCache(); }
    let playing;
    const st = navigator.mediaSession && navigator.mediaSession.playbackState;
    if (st === 'playing' || st === 'paused') playing = st === 'playing';
    else {
      const btn = $first('[data-testid="control-button-playpause"]', 'button[aria-label="Pause"]', 'button[aria-label="Play"]');
      playing = /pause/i.test((btn && btn.getAttribute('aria-label')) || '');
    }
    return {
      cover, title, artist, playing,
      pos: txt($first('[data-testid="playback-position"]')),
      dur: txt($first('[data-testid="playback-duration"]')),
    };
  }
  const control = (which) => {
    const ids = { play: 'control-button-playpause', next: 'control-button-skip-forward', prev: 'control-button-skip-back' };
    const labels = { play: 'button[aria-label="Pause"], button[aria-label="Play"]', next: 'button[aria-label="Next"]', prev: 'button[aria-label="Previous"]' };
    const el = $first(`[data-testid="${ids[which]}"]`, labels[which]);
    if (el) el.click();
    return !!el;
  };
  const toSec = (t) => String(t || '').split(':').reduce((a, v) => a * 60 + (Number(v) || 0), 0);

  /* ================================================================
   * Style engine
   * ================================================================ */
  const styleVars = document.createElement('style');
  styleVars.id = 'prism-vars';
  const styleMain = document.createElement('style');
  styleMain.id = 'prism-theme';
  const styleUser = document.createElement('style');
  styleUser.id = 'prism-user';
  let fontLink = null;

  // Registered properties let colors glide smoothly between album changes.
  const COLOR_PROPS = ['frame', 'bg', 'surface', 'elev', 'text', 'sub', 'accent', 'accent2', 'on-accent'];
  try {
    for (const k of COLOR_PROPS)
      CSS.registerProperty({ name: `--prism-${k}`, syntax: '<color>', inherits: true, initialValue: '#000000' });
  } catch {}

  function varsCSS(p) {
    const smooth = S.layout.smooth ? COLOR_PROPS.map((k) => `--prism-${k} .9s ease`).join(', ') : 'none';
    return `:root {
  --prism-frame: ${p.frame}; --prism-bg: ${p.bg}; --prism-surface: ${p.surface}; --prism-elev: ${p.elevated};
  --prism-text: ${p.text}; --prism-sub: ${p.subtext}; --prism-accent: ${p.accent}; --prism-accent2: ${p.accent2};
  --prism-on-accent: ${p.onAccent};
  --prism-hue-shift: ${Math.round(((toHsl(p.accent)[0] - 141 + 540) % 360) - 180)}deg; --prism-sat-k: ${Math.max(0.2, Math.min(1.6, toHsl(p.accent)[1] / 0.76)).toFixed(2)};
  --prism-radius: ${S.layout.radius}px; --prism-gap: ${S.layout.gap}px; --prism-alpha: ${S.background.panelAlpha}%;
  color-scheme: ${p.light ? 'light' : 'dark'};
  transition: ${smooth};
}`;
  }

  function mainCSS(p) {
    const B = S.background, L = S.layout;
    const glass = B.type !== 'none'; // a backdrop image needs see-through panels
    const fxOnly = !glass && fxBack(); // effects are drawn inside the panels — Spotify's colors stay solid
    const openFrame = glass || fxOnly;
    // In glass mode only the three panels get a (translucent) fill. Everything inside them is transparent,
    // otherwise Spotify's nested layers stack up and the backdrop/effects disappear behind them.
    const panelFill = 'color-mix(in srgb, var(--prism-bg) var(--prism-alpha), transparent)';
    const bgVal = glass ? 'transparent' : 'var(--prism-bg)';
    const hi = glass ? 'color-mix(in srgb, var(--prism-text) 9%, transparent)' : 'color-mix(in srgb, var(--prism-text) 7%, var(--prism-bg))';
    const press = glass ? 'color-mix(in srgb, var(--prism-text) 4%, transparent)' : 'color-mix(in srgb, var(--prism-frame) 55%, var(--prism-bg))';
    const scope = [
      ':root', 'body', '.encore-dark-theme', '.encore-light-theme', '.encore-base-set',
      '.encore-dark-theme .encore-base-set', '.encore-light-theme .encore-base-set',
      '.encore-dark-theme .encore-base-set .encore-base-set',
    ].join(',\n');
    const accentScope = ['.encore-bright-accent-set', '.encore-dark-theme .encore-bright-accent-set', '.encore-light-theme .encore-bright-accent-set', '.encore-dark-theme .encore-base-set .encore-bright-accent-set'].join(',\n');
    const invScope = ['.encore-inverted-light-set', '.encore-dark-theme .encore-inverted-light-set', '.encore-dark-theme .encore-base-set .encore-inverted-light-set'].join(',\n');
    const panels = PANEL_SEL;
    const cardA = Math.round(Math.min(100, B.panelAlpha * 0.55 + 12));
    const elevVal = glass ? `color-mix(in srgb, var(--prism-elev) ${cardA}%, transparent)` : 'var(--prism-elev)';
    const elevHi = glass ? `color-mix(in srgb, var(--prism-text) 8%, color-mix(in srgb, var(--prism-elev) ${Math.min(100, cardA + 10)}%, transparent))` : 'color-mix(in srgb, var(--prism-text) 7%, var(--prism-elev))';
    const SOLID = ':is(#context-menu, [data-tippy-root], [role="menu"], [role="dialog"], [role="listbox"], [role="tooltip"])';
    let css = `/* Mxdify ${VERSION} — generated */
${scope} {
  --background-base: ${bgVal} !important;
  --background-highlight: ${hi} !important;
  --background-press: ${press} !important;
  --background-elevated-base: ${elevVal} !important;
  --background-elevated-highlight: ${elevHi} !important;
  --background-elevated-press: color-mix(in srgb, var(--prism-frame) 45%, var(--prism-elev)) !important;
  --background-tinted-base: color-mix(in srgb, var(--prism-text) 8%, transparent) !important;
  --background-tinted-highlight: color-mix(in srgb, var(--prism-text) 13%, transparent) !important;
  --background-tinted-press: color-mix(in srgb, var(--prism-text) 5%, transparent) !important;
  --background-unsafe-for-small-text-base: ${bgVal} !important;
  --background-unsafe-for-small-text-highlight: ${hi} !important;
  --background-unsafe-for-small-text-press: ${press} !important;
  --text-base: var(--prism-text) !important;
  --text-subdued: var(--prism-sub) !important;
  --text-bright-accent: var(--prism-accent) !important;
  --essential-base: var(--prism-text) !important;
  --essential-subdued: color-mix(in srgb, var(--prism-sub) 70%, var(--prism-bg)) !important;
  --essential-bright-accent: var(--prism-accent) !important;
  --decorative-base: var(--prism-text) !important;
  --decorative-subdued: color-mix(in srgb, var(--prism-text) 14%, var(--prism-bg)) !important;
}
${accentScope} {
  --background-base: var(--prism-accent) !important;
  --background-highlight: color-mix(in srgb, var(--prism-accent) 86%, white) !important;
  --background-press: color-mix(in srgb, var(--prism-accent) 80%, black) !important;
  --text-base: var(--prism-on-accent) !important;
  --text-subdued: color-mix(in srgb, var(--prism-on-accent) 70%, transparent) !important;
  --essential-base: var(--prism-on-accent) !important;
}
${invScope} {
  --background-base: var(--prism-text) !important;
  --background-highlight: color-mix(in srgb, var(--prism-text) 88%, var(--prism-bg)) !important;
  --background-press: color-mix(in srgb, var(--prism-text) 78%, var(--prism-bg)) !important;
  --text-base: var(--prism-bg) !important;
  --essential-base: var(--prism-bg) !important;
}
/* Newer Spotify builds redefine accent tokens in extra "set" scopes; pin them everywhere. */
*, *::before, *::after {
  --text-bright-accent: var(--prism-accent) !important; --essential-bright-accent: var(--prism-accent) !important;
  --text-positive: var(--prism-accent) !important; --essential-positive: var(--prism-accent) !important;
}
${glass ? `${SOLID}, ${SOLID} * { --background-elevated-base: var(--prism-elev) !important; --background-elevated-highlight: color-mix(in srgb, var(--prism-text) 7%, var(--prism-elev)) !important; }
` : ''}html { background: var(--prism-frame) !important; }
body, #main, .Root, .Root__top-container { background: ${openFrame ? 'transparent' : 'var(--prism-frame)'} !important; }
${fxOnly ? `#main > div, .Root__globalNav, #global-nav-bar { background: transparent !important; }
${PANEL_SEL} { background-color: var(--prism-bg) !important; }` : ''}
.prism-fxhost { isolation: isolate !important; }
.prism-fxrel { position: relative !important; }
.prism-mirror { position: absolute !important; left: 0; top: 0; width: 100% !important; height: 100% !important; z-index: -1 !important; pointer-events: none !important; border-radius: inherit; }
${glass ? `#main > div, .Root__globalNav, #global-nav-bar { background: transparent !important; }
${panels} { background-color: ${panelFill} !important; }
` : ''}
#prism-topbtn { all: unset; box-sizing: border-box; flex: none; height: 32px; margin: 0 8px; padding: 0 14px 0 11px; border-radius: 999px; display: inline-flex; align-items: center; gap: 7px; cursor: pointer;
  font: 700 13px/1 var(--encore-body-font-stack, "SpotifyMixUI", "CircularSp", system-ui, sans-serif); letter-spacing: .01em; white-space: nowrap;
  color: var(--prism-on-accent); background: linear-gradient(135deg, var(--prism-accent), var(--prism-accent2));
  box-shadow: 0 2px 12px color-mix(in srgb, var(--prism-accent) 40%, transparent), inset 0 0 0 1px color-mix(in srgb, white 18%, transparent);
  -webkit-app-region: no-drag; transition: transform .2s, filter .2s, box-shadow .2s; }
#prism-topbtn:hover { filter: brightness(1.08); transform: translateY(-1px); box-shadow: 0 4px 18px color-mix(in srgb, var(--prism-accent) 55%, transparent), inset 0 0 0 1px color-mix(in srgb, white 25%, transparent); }
#prism-topbtn:active { transform: none; filter: brightness(.95); }
#prism-topbtn.prism-on { box-shadow: 0 0 0 2px var(--prism-text), 0 4px 18px color-mix(in srgb, var(--prism-accent) 55%, transparent); }
#prism-topbtn svg { width: 17px; height: 17px; flex: none; }
#prism-lyricsbtn { all: unset; box-sizing: border-box; height: 32px; padding: 0 8px; margin: 0 2px; border-radius: 99px; display: inline-flex; align-items: center; gap: 4px; cursor: pointer;
  color: var(--prism-sub); font: 800 11px/1 system-ui, sans-serif; letter-spacing: .04em; transition: color .2s, background-color .2s; }
#prism-lyricsbtn:hover { color: var(--prism-text); background: color-mix(in srgb, var(--prism-text) 10%, transparent); }
#prism-lyricsbtn svg { width: 16px; height: 16px; }
#prism-vizbtn { all: unset; box-sizing: border-box; height: 32px; min-width: 32px; padding: 0 7px; margin: 0 2px; border-radius: 99px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; color: var(--prism-sub); transition: color .2s, background-color .2s; }
#prism-vizbtn:hover { color: var(--prism-text); background: color-mix(in srgb, var(--prism-text) 10%, transparent); }
#prism-vizbtn svg { width: 17px; height: 17px; }
#prism-vizbtn canvas { display: none; width: 30px; height: 18px; }
#prism-vizbtn.mini svg { display: none; }
#prism-vizbtn.mini canvas { display: block; }
#prism-topbtn.prism-pulse { animation: prism-pulse 1.8s ease-out infinite; }
@keyframes prism-pulse { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--prism-accent) 60%, transparent); } 100% { box-shadow: 0 0 0 14px transparent; } }
#prism-topbtn { position: relative; }
#prism-topbtn[data-badge]::after { content: attr(data-badge); position: absolute; top: -5px; right: -9px; padding: 0 5px; border-radius: 99px; font: 700 10px/16px system-ui, sans-serif; background: var(--prism-accent); color: var(--prism-on-accent); }
[data-prism-clear] { background-color: transparent !important; }
[data-prism-clear="g"] { background-image: none !important; }
.Root__top-container { --panel-gap: ${L.gap}px !important; gap: ${L.gap}px !important; }
${panels}, .Root__nav-bar > *, .Root__main-view > *, .Root__right-sidebar > *, #main-view > * { border-radius: ${L.radius}px !important; }
::selection { background: color-mix(in srgb, var(--prism-accent) 40%, transparent); }
input, textarea { caret-color: var(--prism-accent); }
`;
    if (glass && B.panelBlur > 0)
      css += `${panels} { backdrop-filter: blur(${B.panelBlur}px) saturate(1.25); -webkit-backdrop-filter: blur(${B.panelBlur}px) saturate(1.25); }\n`;
    if (L.floatingBar)
      css += `.Root__now-playing-bar, aside[data-testid="now-playing-bar"], footer[data-testid="now-playing-bar"]:not(.Root__now-playing-bar footer) { margin: 0 ${Math.max(L.gap, 6)}px ${Math.max(L.gap, 6)}px !important; border-radius: ${L.radius + 4}px !important; background: color-mix(in srgb, var(--prism-elev) ${glass ? Math.round(Math.min(92, B.panelAlpha * 0.5 + 34)) : 96}%, transparent) !important; backdrop-filter: blur(24px) saturate(1.3); box-shadow: 0 12px 36px rgba(0,0,0,.35), inset 0 0 0 1px color-mix(in srgb, var(--prism-text) 8%, transparent); overflow: hidden; }
.Root__now-playing-bar footer, .Root__now-playing-bar > div, [data-testid="now-playing-bar"] > div { background: transparent !important; }\n`;
    else if (glass)
      css += `.Root__now-playing-bar, .Root__now-playing-bar footer, [data-testid="now-playing-bar"] { background: transparent !important; }\n`;
    css += `img[data-testid="cover-art-image"], .main-image-image, [data-testid="card-image"] img { border-radius: ${L.coverRadius}px !important; }\n`;
    const HEAD = '[data-prism-header], .main-entityHeader-backgroundColor, .main-actionBarBackground-background, [data-testid="action-bar-background"], .main-home-homeHeader';
    if (S.headers === 'off') css += `${HEAD} { background-color: transparent !important; background-image: none !important; }\n`;
    if (S.headers === 'theme') css += `${HEAD} { background-color: transparent !important; background-image: linear-gradient(180deg, color-mix(in srgb, var(--prism-accent) ${glass ? Math.round(10 + B.panelAlpha * 0.18) : 24}%, transparent) 0%, color-mix(in srgb, var(--prism-accent) 8%, transparent) 55%, transparent 100%) !important; }\n`;
    // font
    let stack = FONTS[L.font] ? FONTS[L.font].stack : null;
    if (L.font === 'custom' && L.customFont.trim()) stack = `"${L.customFont.trim().replace(/"/g, '')}", system-ui, sans-serif`;
    if (stack)
      css += `:root { --encore-body-font-stack: ${stack} !important; --encore-title-font-stack: ${stack} !important; --encore-variable-font-stack: ${stack} !important; --font-family: ${stack} !important; }
body, body *:not([class*="spoticon"]):not([class*="icon"]) { font-family: ${stack} !important; }\n`;
    // leftover Spotify green → theme accent (skipped when the accent is green anyway)
    const accentHue = toHsl(p.accent)[0], greenTheme = accentHue > 115 && accentHue < 165;
    const recolorSel = [...(S.recolorGreen && !greenTheme ? ['[data-prism-recolor="pseudo"]'] : []), ...S.recolor.filter(Boolean)];
    if (recolorSel.length) css += `${recolorSel.join(',\n')} { filter: hue-rotate(var(--prism-hue-shift)) saturate(var(--prism-sat-k)) !important; }\n`;
    // hidden elements
    const hideSel = HIDEABLE.filter(([id]) => S.hide[id]).map((x) => x[2]).concat(S.customHide.filter(Boolean));
    if (hideSel.length) css += `${hideSel.join(',\n')} { display: none !important; }\n`;
    // snippets
    for (const sn of SNIPPETS) if (S.snippets[sn.id]) css += `/* snippet: ${sn.id} */\n${sn.css}\n`;
    return css;
  }

  function ensureStyles() {
    const host = document.head || document.documentElement;
    // Keep our sheets last so they win ties against lazily-loaded Spotify chunks.
    for (const el of [styleVars, styleMain, styleUser]) if (el.parentNode !== host || host.lastElementChild !== styleUser) host.appendChild(el);
  }
  function loadFont() {
    const f = FONTS[S.layout.font];
    const family = f && f.google ? f.google : S.layout.font === 'custom' && S.layout.customFont.trim() ? encodeURIComponent(S.layout.customFont.trim()).replace(/%20/g, '+') : null;
    const href = family ? `https://fonts.googleapis.com/css2?family=${family}:wght@400;500;600;700;800&display=swap` : null;
    if (!href) { if (fontLink) fontLink.remove(), (fontLink = null); return; }
    if (fontLink && fontLink.href === href) return;
    if (!fontLink) { fontLink = document.createElement('link'); fontLink.rel = 'stylesheet'; }
    fontLink.href = href;
    const host = document.head || document.documentElement;
    if (styleVars.parentNode === host) host.insertBefore(fontLink, styleVars);
    else host.appendChild(fontLink);
  }

  let lastPalette = null;
  function apply() {
    const p = resolvePalette();
    lastPalette = p;
    const v = varsCSS(p), m = mainCSS(p);
    if (styleVars.textContent !== v) styleVars.textContent = v;
    if (styleMain.textContent !== m) styleMain.textContent = m;
    const userCss = S.customCss + communityCSS();
    if (styleUser.textContent !== userCss && !studio.previewSnippet) styleUser.textContent = userCss;
    ensureStyles();
    loadFont();
    applyBackdrop();
    applyEffect();
    emit('apply', p);
    setTimeout(() => { try { scanLayout(); refreshRecolor(); } catch {} }, 60);
    try { profileRefresh(); } catch {}
  }
  // Rainbow mode only touches the accent variables for efficiency.
  function applyAccentOnly() {
    const p = resolvePalette();
    lastPalette = p;
    const r = document.documentElement.style;
    r.setProperty('--prism-accent', p.accent);
    r.setProperty('--prism-accent2', p.accent2);
    r.setProperty('--prism-on-accent', p.onAccent);
  }
  function clearInlineAccent() {
    const r = document.documentElement.style;
    ['--prism-accent', '--prism-accent2', '--prism-on-accent', 'transition'].forEach((k) => r.removeProperty(k));
  }

  /* ================================================================
   * Scenes: full animated wallpapers drawn on the GPU (WebGL) behind Spotify's glass panels.
   * Each scene is a fragment shader fed the theme colors, the time and (optionally) the album art.
   * ================================================================ */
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
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' }); // nothing reads the canvas after the frame it was drawn in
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
      /** Give the graphics memory back now, instead of whenever the browser gets round to it. */
      dispose() {
        try {
          for (const k in progs) gl.deleteProgram(progs[k].pr);
          tex.forEach((t) => gl.deleteTexture(t)); gl.deleteBuffer(buf);
          const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
        } catch {}
        canvas.width = canvas.height = 1;
      },
    };
  }
  const rgb01 = (hex) => { const [r, g, b] = hexToRgb(hex); return [r / 255, g / 255, b / 255]; };
  function sceneColors(p) {
    p = p || lastPalette || resolvePalette();
    return [rgb01(p.accent), rgb01(p.accent2 || p.accent), rgb01(p.bg)];
  }

  /* --- the live wallpaper --- */
  const scene = { r: null, failed: false, raf: 0, last: 0, t: 0, id: '', coverUrl: '', mouse: [0.5, 0.5], err: '', covered: false, parked: false };
  function sceneStop() {
    cancelAnimationFrame(scene.raf); scene.raf = 0;
    const cv = document.getElementById('prism-scene');
    if (scene.r) scene.r.dispose();
    if (cv) cv.remove();
    scene.r = null; scene.coverUrl = '';
  }
  function sceneSize() {
    if (!scene.r) return;
    const q = SCENE_QUALITY[S.background.sceneQuality] || SCENE_QUALITY.balanced;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(64, Math.round(innerWidth * dpr * q.scale)), h = Math.max(64, Math.round(innerHeight * dpr * q.scale));
    if (scene.r.canvas.width !== w || scene.r.canvas.height !== h) { scene.r.canvas.width = w; scene.r.canvas.height = h; }
  }
  function sceneCover() {
    if (!scene.r || !SCENES[scene.id] || !SCENES[scene.id].tex) return;
    const url = hiRes(state.track.cover);
    if (!url || url === scene.coverUrl) return;
    scene.coverUrl = url;
    const done = (im) => { if (scene.coverUrl === url && scene.r && im) scene.r.setImage(im); };
    loadImg(url).then((im) => {
      if (im) return done(im);
      if (typeof window.__PRISM_FETCH_IMAGE__ === 'function') window.__PRISM_FETCH_IMAGE__(url).then(loadImg).then(done).catch(() => {});
    });
  }
  function sceneStart() {
    const B = S.background;
    if (!document.body) return;
    if (scene.failed) return;
    if (scene.covered) { scene.parked = true; return; } // the full-screen visualizer hides it: don't hold its memory meanwhile
    let cv = document.getElementById('prism-scene');
    if (!cv || !scene.r) {
      if (cv) cv.remove();
      cv = h('canvas', { id: 'prism-scene', 'aria-hidden': 'true' });
      Object.assign(cv.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', zIndex: '-1', pointerEvents: 'none', display: 'block' });
      document.body.prepend(cv);
      scene.r = makeSceneRenderer(cv);
      if (!scene.r) { scene.failed = true; scene.err = 'WebGL is off in this Spotify'; cv.remove(); toast('Scenes need graphics acceleration. Using a gradient instead.'); return; }
      cv.addEventListener('webglcontextlost', (e) => { if (!scene.r || scene.r.canvas !== cv) return; e.preventDefault(); sceneStop(); setTimeout(applyBackdrop, 1000); });
    }
    scene.id = SCENES[B.scene] ? B.scene : 'liquid';
    cv.style.filter = `brightness(${(100 - B.dim) / 100}) saturate(${B.saturate / 100})${B.blur > 0 ? ` blur(${Math.min(B.blur, 40)}px)` : ''}`;
    sceneSize(); sceneCover();
    if (scene.raf) return;
    const loop = (now) => {
      scene.raf = requestAnimationFrame(loop);
      if (!scene.r) return;
      const q = SCENE_QUALITY[S.background.sceneQuality] || SCENE_QUALITY.balanced;
      let covered = false; try { covered = pageCovers(); } catch {}
      const fps = covered ? Math.min(q.fps, 24) : q.fps; // behind the blurred page nobody sees the extra frames
      if (now - scene.last < 1000 / fps - 2) return;
      const dt = Math.min(0.1, (now - (scene.last || now)) / 1000);
      scene.last = now;
      if (document.hidden) return;
      scene.t += dt * (0.25 + (S.background.sceneSpeed / 100) * 1.5);
      try { scene.r.draw(scene.id, scene.t, sceneColors(), scene.mouse); }
      catch (e) { scene.failed = true; scene.err = String(e.message || e).slice(0, 200); console.warn('[Mxdify scene]', e); sceneStop(); applyBackdrop(); }
    };
    scene.raf = requestAnimationFrame(loop);
  }
  addEventListener('resize', () => sceneSize());

  /* --- previews for theme cards and the scene picker (one shared GL canvas) --- */
  let previewR = null;
  const previewCache = new Map();
  function demoArt() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, '#ff4f8b'); g.addColorStop(0.5, '#7c4dff'); g.addColorStop(1, '#14b8d4');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    for (const [cx, cy, r, col] of [[70, 80, 70, '#ffb347'], [190, 170, 90, '#ff2e63'], [150, 60, 40, '#fff1a8'], [60, 200, 55, '#2de2e6']]) {
      const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = rg; x.fillRect(0, 0, 256, 256);
    }
    return c;
  }
  let previewIdle = 0;
  function ensurePreviewR() {
    clearTimeout(previewIdle);
    previewIdle = setTimeout(() => { if (previewR && !hoverScene) { previewR.dispose(); previewR = null; } }, 20000);
    if (previewR) return previewR;
    const c = document.createElement('canvas');
    previewR = makeSceneRenderer(c);
    if (previewR) previewR.setImage(demoArt());
    return previewR;
  }
  function scenePreview(id, colors, w = 320, hgt = 200, t = 14, q = 0.82) {
    if (!SCENES[id]) return '';
    const key = id + (colors ? colors.accent + colors.bg + (colors.accent2 || '') : '') + w + 'x' + hgt + q;
    if (previewCache.has(key)) { const u = previewCache.get(key); previewCache.delete(key); previewCache.set(key, u); return u; }
    try {
      if (!ensurePreviewR()) return '';
      previewR.canvas.width = w; previewR.canvas.height = hgt;
      const pal = colors ? { accent: colors.accent, accent2: colors.accent2 || mix(colors.accent, '#ffffff', 0.25), bg: colors.bg } : null;
      previewR.draw(id, t, sceneColors(pal));
      const url = previewR.canvas.toDataURL('image/jpeg', q);
      previewCache.set(key, url);
      if (previewCache.size > 60) previewCache.delete(previewCache.keys().next().value); // oldest first
      return url;
    } catch (e) { console.warn('[Mxdify scene preview]', e); return ''; }
  }
  /* Sharp previews: a small placeholder right away, then the picture is drawn again at its real on-screen
     size (times the screen's pixel density) once it scrolls into view, a few per frame so scrolling stays smooth. */
  const sharpQ = [];
  let sharpIO = null;
  function sharpScene(el, id, colors) {
    if (!SCENES[id]) return el;
    el.dataset.scene = id; el._sceneColors = colors;
    const lo = scenePreview(id, colors, 160, 100);
    if (lo) el.style.backgroundImage = `url("${lo}")`;
    if (!window.IntersectionObserver) return el;
    sharpIO = sharpIO || new IntersectionObserver((ents) => { for (const en of ents) if (en.isIntersecting) { sharpIO.unobserve(en.target); queueSharp(en.target); } }, { rootMargin: '300px' });
    requestAnimationFrame(() => el.isConnected && sharpIO.observe(el));
    return el;
  }
  function queueSharp(el) { sharpQ.push(el); if (sharpQ.length === 1) requestAnimationFrame(drainSharp); }
  function drainSharp() {
    const t0 = performance.now();
    while (sharpQ.length && performance.now() - t0 < 14) {
      const el = sharpQ.shift();
      if (!el.isConnected) continue;
      const r = el.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.min(1280, Math.ceil((r.width * dpr) / 16) * 16), hh = Math.min(800, Math.ceil((r.height * dpr) / 16) * 16);
      if (w < 48 || hh < 32) continue;
      const url = scenePreview(el.dataset.scene, el._sceneColors, w, hh, 14, 0.9);
      if (url) el.style.backgroundImage = `url("${url}")`;
    }
    if (sharpQ.length) requestAnimationFrame(drainSharp);
  }
  /** Live animation on hover (theme cards and scene tiles). */
  let hoverScene = null;
  function sceneHover(canvas, id, colors) {
    if (hoverScene) { cancelAnimationFrame(hoverScene.raf); hoverScene = null; }
    if (!canvas || !SCENES[id]) return;
    if (!ensurePreviewR()) return;
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.round(r.width); canvas.height = Math.round(r.height);
    const x = canvas.getContext('2d');
    const pal = colors ? { accent: colors.accent, accent2: colors.accent2 || mix(colors.accent, '#ffffff', 0.25), bg: colors.bg } : null;
    const st = { raf: 0, t: 14 };
    hoverScene = st;
    let last = performance.now();
    const step = (now) => {
      if (hoverScene !== st || !canvas.isConnected) { if (hoverScene === st) hoverScene = null; return; }
      if (!ensurePreviewR()) return; // also keeps it from being let go while it animates
      st.t += (now - last) / 1000 * 1.2; last = now;
      previewR.canvas.width = canvas.width; previewR.canvas.height = canvas.height;
      try { previewR.draw(id, st.t, sceneColors(pal)); x.drawImage(previewR.canvas, 0, 0); } catch { return; }
      st.raf = requestAnimationFrame(step);
    };
    st.raf = requestAnimationFrame(step);
  }

  /* ================================================================
   * Backdrop (album art / image / animated gradient)
   * ================================================================ */
  let backdrop, layers, activeLayer = 0, backdropUrl = '';
  function buildBackdrop() {
    backdrop = document.createElement('div');
    backdrop.id = 'prism-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    layers = [document.createElement('div'), document.createElement('div')];
    layers.forEach((l) => backdrop.appendChild(l));
    const st = document.createElement('style');
    st.textContent = `#prism-backdrop { position: fixed; inset: -12%; z-index: -1; pointer-events: none; }
#prism-backdrop > div { position: absolute; inset: 0; background-size: cover; background-position: center; opacity: 0; transition: opacity 1.1s ease; }
#prism-backdrop > div.on { opacity: 1; }
#prism-backdrop.grad > div.on { background: radial-gradient(40% 50% at 20% 25%, var(--prism-accent), transparent 70%), radial-gradient(45% 55% at 80% 30%, var(--prism-accent2), transparent 70%), radial-gradient(60% 60% at 50% 90%, color-mix(in srgb, var(--prism-accent) 50%, var(--prism-bg)), transparent 70%), var(--prism-frame); animation: prism-drift 26s ease-in-out infinite alternate; }
@keyframes prism-drift { 0% { transform: scale(1) rotate(0deg); } 50% { transform: scale(1.15) rotate(6deg); } 100% { transform: scale(1.05) rotate(-5deg); } }`;
    backdrop.appendChild(st);
  }
  function applyBackdrop() {
    const B = S.background;
    if (!document.body) return;
    if (B.type === 'visualizer') {
      sceneStop();
      if (backdrop && backdrop.isConnected) backdrop.remove();
      backdropUrl = '';
      vizBgStart();
      return;
    }
    vizBgStop();
    if (B.type === 'scene' && !scene.failed) {
      if (backdrop && backdrop.isConnected) backdrop.remove();
      backdropUrl = '';
      sceneStart();
      return;
    }
    sceneStop();
    if (B.type === 'none') { if (backdrop && backdrop.isConnected) backdrop.remove(); backdropUrl = ''; return; }
    if (!backdrop) buildBackdrop();
    if (!backdrop.isConnected) document.body.prepend(backdrop);
    backdrop.style.filter = `blur(${B.blur}px) brightness(${(100 - B.dim) / 100}) saturate(${B.saturate / 100})`;
    const gradLike = B.type === 'gradient' || B.type === 'scene'; // a scene falls back to the gradient without WebGL
    backdrop.classList.toggle('grad', gradLike);
    if (gradLike) {
      layers[0].classList.add('on'); layers[1].classList.remove('on');
      layers.forEach((l) => (l.style.backgroundImage = ''));
      backdropUrl = '';
      return;
    }
    const url = B.type === 'album' ? hiRes(state.track.cover) : B.imageUrl.trim();
    if (url === backdropUrl) { if (!layers.some((l) => l.classList.contains('on'))) layers[activeLayer].classList.add('on'); return; }
    backdropUrl = url;
    const next = layers[1 - activeLayer], cur = layers[activeLayer];
    const swap = () => { next.classList.add('on'); cur.classList.remove('on'); activeLayer = 1 - activeLayer; };
    if (!url) { next.style.backgroundImage = ''; swap(); return; }
    const im = new Image();
    im.onload = () => { if (backdropUrl !== url) return; next.style.backgroundImage = `url("${url.replace(/"/g, '%22')}")`; swap(); };
    im.onerror = () => {};
    im.src = url;
  }


  /* ================================================================
   * Animated effects (canvas): stars, snow, petals, rain, fireflies…
   * ================================================================ */
  /** Effect actually running: "Match my music" picks one from the album's mood. */
  function curFx() {
    if (S.dynamic === 'album-smart' && state.dyn && state.dyn.mood && (S.effect.type === 'none' || S.smartFx)) return state.dyn.mood;
    return S.effect.type;
  }
  function moodEffect(dyn) {
    const [hh, ss, ll] = toHsl(dyn.vibrant || dyn.dominant);
    if (ss < 0.18 || ll < 0.12) return 'stars';
    if (hh < 22 || hh >= 345) return 'embers';
    if (hh < 48) return 'leaves';
    if (hh < 70) return 'sparkles';
    if (hh < 160) return 'fireflies';
    if (hh < 195) return 'bubbles';
    if (hh < 235) return 'aurora';
    if (hh < 262) return 'meteors';
    if (hh < 305) return 'nebula';
    return 'petals';
  }
  const EFFECTS = {
    stars: { name: 'Starfield', layer: 'back', base: 260 },
    sparkles: { name: 'Sparkles', layer: 'front', base: 26 },
    snow: { name: 'Snow', layer: 'front', base: 150 },
    petals: { name: 'Sakura petals', layer: 'front', base: 42 },
    rain: { name: 'Rain', layer: 'front', base: 190 },
    fireflies: { name: 'Fireflies', layer: 'back', base: 40 },
    embers: { name: 'Embers', layer: 'back', base: 80 },
    bubbles: { name: 'Bubbles', layer: 'back', base: 40 },
    coderain: { name: 'Code rain', layer: 'back', base: 0 },
    nebula: { name: 'Nebula', layer: 'back', base: 170 },
    aurora: { name: 'Aurora', layer: 'back', base: 0 },
    meteors: { name: 'Meteor shower', layer: 'back', base: 120 },
    leaves: { name: 'Autumn leaves', layer: 'front', base: 34 },
    warp: { name: 'Hyperspace', layer: 'back', base: 320 },
    galaxy: { name: 'Spiral galaxy', layer: 'back', base: 1600 },
    bokeh: { name: 'Bokeh lights', layer: 'back', base: 26 },
  };
  const fxLayer = () => (S.effect.layer === 'back' ? 'back' : 'front'); // 'auto' = Blend (on top, light-only)
  // The three big panels (library, main view, now-playing). Class names first, known ids as a fallback.
  // Spotify's layout areas. Older builds use Root__ classes; newer ones (late 2026 on) use ids like #main-view.
  const PANEL_SEL = '.Root__nav-bar, .Root__main-view, .Root__right-sidebar, #Desktop_LeftSidebar_Id, #main-view';
  function panelEls() {
    const all = [...new Set(document.querySelectorAll(PANEL_SEL))];
    return all.filter((el) => !all.some((o) => o !== el && o.contains(el)));
  }
  const fxOn = () => curFx() !== 'none' && !!EFFECTS[curFx()];
  const fxBack = () => fxOn() && fxLayer() === 'back';
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Cursor position (smoothed) so effects can react to the mouse.
  const pointer = { x: -9999, y: -9999, sx: -9999, sy: -9999, active: false, last: 0 };
  document.addEventListener('mousemove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; pointer.last = performance.now(); }, { passive: true, capture: true });
  document.addEventListener('mouseleave', () => { pointer.active = false; }, { passive: true });
  function pointerTick(dt) {
    if (pointer.active && performance.now() - pointer.last > 4000) pointer.active = false;
    if (pointer.sx < -999) { pointer.sx = pointer.x; pointer.sy = pointer.y; }
    const k = Math.min(1, dt * 6);
    pointer.sx += (pointer.x - pointer.sx) * k; pointer.sy += (pointer.y - pointer.sy) * k;
  }
  /** Push a particle away from the cursor (main overlay only). */
  function repel(W, p, dt, radius = 140, strength = 700) {
    if (W !== fx || !pointer.active || !S.effect.interactive) return;
    const dx = p.x - pointer.x, dy = p.y - pointer.y, d2 = dx * dx + dy * dy;
    if (d2 > radius * radius || d2 < 1) return;
    const d = Math.sqrt(d2), f = (1 - d / radius) ** 2 * strength * dt;
    p.x += (dx / d) * f; p.y += (dy / d) * f;
  }
  const fx = { canvas: null, ctx: null, raf: 0, last: 0, w: 0, h: 0, dpr: 1, parts: [], type: null, extra: {}, t: 0, key: '' };

  function fxColors() {
    const p = lastPalette || resolvePalette();
    const accent = S.effect.color === 'accent';
    const pick = (natural) => (accent ? p.accent : natural);
    return {
      star: pick(mix(p.text, '#ffffff', 0.6)), snow: pick('#ffffff'), petal: pick('#ffb7cf'), rain: pick(mix(p.text, '#9fc8ff', 0.4)),
      fly: pick('#e9ff7a'), ember: pick('#ff8a3d'), bubble: pick(mix(p.text, '#bff4ff', 0.5)), code: pick(p.accent), sparkle: pick(mix(p.accent, '#ffffff', 0.35)),
      neb1: p.accent, neb2: p.accent2, neb3: mix(p.accent, '#3b2bd9', 0.55), bok3: mix(p.text, p.accent, 0.4),
      gal0: '#fff1d6', gal1: accent ? p.accent : mix(p.accent, '#9fc4ff', 0.5), gal2: accent ? p.accent2 : mix(p.accent2, '#ffd6f0', 0.4),
      aur1: accent ? p.accent : '#3cffb0', aur2: accent ? p.accent2 : '#38d4ff', aur3: accent ? mix(p.accent, '#ffffff', 0.3) : '#b06bff',
    };
  }

  // Effects run in "worlds" so the main overlay and the little previews share one engine.
  const makeWorld = () => ({ ctx: null, w: 0, h: 0, parts: [], type: null, extra: {}, t: 0 });
  function fxSpawn(W, type, initial) {
    const w = W.w, h = W.h;
    const y0 = initial ? rnd(0, h) : null;
    switch (type) {
      case 'stars': case 'nebula': case 'meteors': {
        const z = Math.random() ** 1.6; // 0 = far, 1 = near
        return { x: rnd(0, w), y: rnd(0, h), z, r: 0.35 + z * 1.9, ph: rnd(0, 6.28), sp: rnd(0.5, 2.2), tint: Math.random() };
      }
      case 'leaves': return { z: 0.35 + Math.random() * 0.65, x: rnd(-50, w), y: y0 ?? rnd(-60, -10), s: rnd(7, 13), vy: rnd(30, 65), vx: rnd(15, 45), rot: rnd(0, 6.28), vr: rnd(-2, 2), ph: rnd(0, 6.28), flip: rnd(0, 6.28), hue: rnd(8, 48) };
      case 'sparkles': return { x: rnd(0, w), y: rnd(0, h), r: rnd(4, 11), life: 0, max: rnd(1.8, 3.6), rot: rnd(0, 1) };
      case 'snow': { const z = Math.random() ** 1.4; return { x: rnd(0, w), y: y0 ?? rnd(-40, -5), z, r: 0.6 + z * 3.4, vy: 14 + z * 58, ph: rnd(0, 6.28), sw: 6 + z * 26 }; }
      case 'warp': return { x: rnd(-1, 1), y: rnd(-1, 1), z: initial ? rnd(0.05, 1) : 1, pz: 1, tint: Math.random() };
      case 'galaxy': {
        const arm = (Math.random() * 3) | 0, r = Math.random() ** 0.7;
        return { r, a: (arm * 2 * Math.PI) / 3 + r * 5.2 + rnd(-0.35, 0.35) * (1.2 - r), y3: rnd(-1, 1) * 0.06 * (1 - r), b: Math.random(), tint: Math.random() };
      }
      case 'bokeh': { const z = Math.random(); return { x: rnd(0, w), y: rnd(0, h), z, r: 18 + z * 70, vx: rnd(-8, 8), vy: rnd(-10, -2), ph: rnd(0, 6.28), c: (Math.random() * 3) | 0 }; }
      case 'petals': return { z: 0.35 + Math.random() * 0.65, x: rnd(-50, w), y: y0 ?? rnd(-60, -10), s: rnd(6, 12), vy: rnd(28, 60), vx: rnd(10, 40), rot: rnd(0, 6.28), vr: rnd(-1.5, 1.5), ph: rnd(0, 6.28), flip: rnd(0, 6.28) };
      case 'rain': return { x: rnd(0, w * 1.2), y: y0 ?? rnd(-h * 0.3, 0), len: rnd(10, 26), vy: rnd(650, 1050), a: rnd(0.15, 0.45) };
      case 'fireflies': return { x: rnd(0, w), y: rnd(h * 0.2, h), vx: rnd(-15, 15), vy: rnd(-15, 15), ph: rnd(0, 6.28), sp: rnd(0.8, 2), r: rnd(1.8, 3.2) };
      case 'embers': return { x: rnd(0, w), y: y0 ?? h + rnd(0, 40), vy: rnd(-90, -30), vx: rnd(-12, 12), r: rnd(0.8, 2.4), life: 0, max: rnd(4, 10), ph: rnd(0, 6.28) };
      case 'bubbles': return { z: Math.random(), x: rnd(0, w), y: y0 ?? h + rnd(10, 60), r: rnd(3, 14), vy: rnd(-45, -15), ph: rnd(0, 6.28), sw: rnd(6, 20) };
      default: return {};
    }
  }

  function fxReset(W = fx, type = curFx(), density = S.effect.density) {
    const area = (W.w * W.h) / (1440 * 900);
    const n = Math.round((EFFECTS[type].base || 0) * (density / 50) * Math.max(W === fx ? 0.35 : 0.12, area));
    W.parts = Array.from({ length: n }, () => fxSpawn(W, type, true));
    W.extra = { shoot: null, nextShoot: 3, cols: [] };
    if (type === 'coderain') {
      const size = 16;
      const cols = Math.ceil(W.w / size);
      const keep = Math.max(0.15, density / 100);
      W.extra.cols = Array.from({ length: cols }, (_, i) => (Math.random() < keep ? { x: i * size, y: rnd(-W.h, 0), v: rnd(60, 160) } : null)).filter(Boolean);
      W.extra.size = size;
    }
    W.type = type;
  }

  function fxResize() {
    if (!fx.canvas) return;
    fx.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    fx.w = window.innerWidth;
    fx.h = window.innerHeight;
    fx.canvas.width = Math.round(fx.w * fx.dpr);
    fx.canvas.height = Math.round(fx.h * fx.dpr);
    fx.ctx.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0);
    fxReset();
  }

  // Pre-rendered glow sprites: much cheaper than building gradients every frame.
  const spriteCache = new Map();
  function glow(color, soft = 0.5) {
    const key = color + soft;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.12, color); gr.addColorStop(soft, color + '55'); gr.addColorStop(1, color + '00');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    if (spriteCache.size > 60) spriteCache.clear();
    spriteCache.set(key, c);
    return c;
  }
  function cloud(color) {
    const key = 'cloud' + color;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, color + 'aa'); gr.addColorStop(0.45, color + '44'); gr.addColorStop(1, color + '00');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    spriteCache.set(key, c);
    return c;
  }
  function ribbon(color) {
    const key = 'rib' + color;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const c = document.createElement('canvas');
    c.width = 2; c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, color + '00'); gr.addColorStop(0.55, color + '66'); gr.addColorStop(0.82, color + 'dd'); gr.addColorStop(1, color + '00');
    g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
    spriteCache.set(key, c);
    return c;
  }
  const STAR_TINTS = ['#ffffff', '#cfe0ff', '#ffe9c9', '#e6dcff'];
  function drawStars(W, dt, C, drift = 1) {
    const { ctx, w } = W;
    const par = W === fx && pointer.active && S.effect.interactive;
    const ox = par ? (pointer.sx - w / 2) * -0.025 : 0, oy = par ? (pointer.sy - W.h / 2) * -0.025 : 0;
    for (const p0 of W.parts) {
      p0.x -= (0.6 + p0.z * 5) * drift * dt;
      if (p0.x < -4) p0.x = w + 4;
      const p = par ? { ...p0, x: p0.x + ox * p0.z, y: p0.y + oy * p0.z } : p0;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(p.ph + W.t * p.sp));
      const col = S.effect.color === 'accent' ? C.star : STAR_TINTS[(p.tint * STAR_TINTS.length) | 0];
      if (p.z > 0.72) {
        const sz = p.r * 9 * (0.75 + 0.25 * tw);
        ctx.globalAlpha = tw * 0.9;
        ctx.drawImage(glow(col, 0.35), p.x - sz / 2, p.y - sz / 2, sz, sz);
      } else {
        ctx.globalAlpha = tw * (0.45 + p.z * 0.55);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.5, p.r * 0.6), 0, 6.283); ctx.fill();
      }
    }
  }
  function drawShooting(W, dt, C, every) {
    const { ctx, w, h } = W, ex = W.extra;
    ex.shots = ex.shots || [];
    ex.nextShoot = (ex.nextShoot ?? 2) - dt;
    if (ex.nextShoot <= 0) {
      const ang = rnd(0.35, 0.6);
      const sp = rnd(650, 1000);
      ex.shots.push({ x: rnd(w * 0.25, w * 1.1), y: rnd(-h * 0.1, h * 0.35), vx: -Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 0, max: rnd(0.7, 1.3), len: rnd(0.1, 0.2) });
      ex.nextShoot = rnd(every[0], every[1]);
    }
    ctx.lineCap = 'round';
    ex.shots = ex.shots.filter((s) => {
      s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      const k = Math.sin(Math.min(1, s.life / s.max) * Math.PI);
      const tx = s.x - s.vx * s.len, ty = s.y - s.vy * s.len;
      const g = ctx.createLinearGradient(s.x, s.y, tx, ty);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.15, C.star); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = k; ctx.strokeStyle = g; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.globalAlpha = k; ctx.drawImage(glow(C.star, 0.3), s.x - 9, s.y - 9, 18, 18);
      return s.life < s.max;
    });
  }
  function star4(ctx, x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
    for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.22 : r; const a = (i * Math.PI) / 4; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  function fxFrame(now) {
    fx.raf = requestAnimationFrame(fxFrame);
    if (document.hidden || state.zenOpen) { fx.last = now; return; }
    const dt = Math.min(0.05, (now - (fx.last || now)) / 1000) * (S.effect.speed / 50);
    fx.last = now;
    pointerTick(dt);
    fxStep(fx, dt, fxColors());
    fx.frames = (fx.frames || 0) + 1;
    paintMirrors();
  }

  /* "Behind" effects are copied into a canvas inside each panel, sitting just above the panel's own
     background and below all of Spotify's content. Works no matter how Spotify stacks its wrappers. */
  const mirrors = new Map();
  function syncMirrors() {
    const want = fxOn() && fxLayer() === 'back';
    const panels = want ? panelEls() : [];
    for (const [panel, cv] of mirrors) if (!panels.includes(panel) || !panel.isConnected) { cv.remove(); panel.classList.remove('prism-fxhost', 'prism-fxrel'); mirrors.delete(panel); }
    for (const panel of panels) {
      let cv = mirrors.get(panel);
      if (!cv) { cv = document.createElement('canvas'); cv.className = 'prism-mirror'; cv.setAttribute('aria-hidden', 'true'); mirrors.set(panel, cv); }
      if (panel.firstElementChild !== cv) panel.prepend(cv);
      panel.classList.add('prism-fxhost');
      if (getComputedStyle(panel).position === 'static') panel.classList.add('prism-fxrel');
      cv.style.opacity = String(S.effect.opacity / 100);
    }
  }
  function paintMirrors() {
    if (!mirrors.size || !fx.canvas) return;
    const dpr = fx.dpr;
    for (const [panel, cv] of mirrors) {
      const r = panel.getBoundingClientRect();
      const cw = Math.max(1, Math.round(r.width * dpr)), ch = Math.max(1, Math.round(r.height * dpr));
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      const c = cv.getContext('2d');
      c.clearRect(0, 0, cw, ch);
      c.drawImage(fx.canvas, Math.round(r.left * dpr), Math.round(r.top * dpr), cw, ch, 0, 0, cw, ch);
    }
  }
  function fxStep(W, dt, C) {
    W.t += dt;
    const { ctx, w, h } = W;
    const type = W.type;
    if (type === 'coderain') {
      // fade previous frame instead of clearing → glowing trails
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = `rgba(0,0,0,${Math.min(0.5, 1.1 * dt + 0.015)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
    } else ctx.clearRect(0, 0, w, h);

    switch (type) {
      case 'stars': {
        drawStars(W, dt, C);
        drawShooting(W, dt, C, [3.5, 9]);
        break;
      }
      case 'meteors': {
        drawStars(W, dt, C, 0.4);
        drawShooting(W, dt, C, [0.25, 0.9]);
        break;
      }
      case 'nebula': {
        const ex = W.extra;
        if (!ex.clouds) ex.clouds = Array.from({ length: 6 }, (_, i) => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(0.35, 0.65) * Math.max(w, h), ph: rnd(0, 6.28), sp: rnd(0.02, 0.06), c: i % 3 }));
        const cols = [C.neb1, C.neb2, C.neb3];
        ctx.globalCompositeOperation = 'lighter';
        for (const cl of ex.clouds) {
          cl.ph += cl.sp * dt;
          const x = cl.x + Math.sin(cl.ph) * w * 0.08, y = cl.y + Math.cos(cl.ph * 0.8) * h * 0.06;
          ctx.globalAlpha = 0.32 + 0.1 * Math.sin(cl.ph * 3);
          ctx.drawImage(cloud(cols[cl.c]), x - cl.r, y - cl.r, cl.r * 2, cl.r * 2);
        }
        ctx.globalCompositeOperation = 'source-over';
        drawStars(W, dt, C, 0.5);
        drawShooting(W, dt, C, [6, 14]);
        break;
      }
      case 'aurora': {
        // drawn at low resolution and scaled up: soft, banding-free curtains
        const ex = W.extra;
        const q = 6, ow = Math.ceil(w / q), oh = Math.ceil(h / q);
        if (!ex.off || ex.off.width !== ow || ex.off.height !== oh) { ex.off = document.createElement('canvas'); ex.off.width = ow; ex.off.height = oh; }
        const o = ex.off.getContext('2d');
        o.clearRect(0, 0, ow, oh);
        o.globalCompositeOperation = 'lighter';
        const cols = [C.aur1, C.aur2, C.aur3];
        for (let k = 0; k < 3; k++) {
          const spr = ribbon(cols[k]);
          const base = oh * (0.2 + k * 0.1), amp = oh * (0.08 + k * 0.02), height = oh * (0.34 - k * 0.05);
          for (let x = 0; x < ow; x++) {
            const X = x * q;
            const y = base + Math.sin(X * 0.0032 + W.t * (0.3 + k * 0.1) + k) * amp + Math.sin(X * 0.008 - W.t * 0.5 + k * 2) * amp * 0.35;
            o.globalAlpha = 0.22 * (0.65 + 0.35 * Math.sin(X * 0.004 + W.t * 0.9 + k * 1.7));
            o.drawImage(spr, x, y - height, 1, height);
          }
        }
        ctx.globalAlpha = 1;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(ex.off, 0, 0, w, h);
        break;
      }
      case 'leaves': {
        W.parts.forEach((p, i) => {
          const zs = 0.45 + p.z * 0.75;
          p.y += p.vy * dt * zs; p.x += (p.vx + Math.sin(p.ph) * 30) * dt * zs; p.ph += dt * 1.1; p.rot += p.vr * dt; p.flip += dt * 2.5;
          repel(W, p, dt, 150, 900);
          if (p.y > h + 20 || p.x > w + 40) W.parts[i] = fxSpawn(W, 'leaves');
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(zs * (0.5 + 0.5 * Math.abs(Math.sin(p.flip))), zs);
          ctx.globalAlpha = 0.5 + p.z * 0.45;
          ctx.fillStyle = S.effect.color === 'accent' ? C.petal : `hsl(${p.hue} 85% 52%)`;
          const s2 = p.s;
          ctx.beginPath(); ctx.moveTo(0, -s2);
          ctx.quadraticCurveTo(s2 * 0.9, -s2 * 0.2, 0, s2);
          ctx.quadraticCurveTo(-s2 * 0.9, -s2 * 0.2, 0, -s2);
          ctx.fill();
          ctx.globalAlpha = 0.45; ctx.strokeStyle = `hsl(${p.hue} 70% 30%)`; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(0, -s2 * 0.8); ctx.lineTo(0, s2 * 1.15); ctx.stroke();
          ctx.restore();
        });
        break;
      }
      case 'sparkles': {
        ctx.fillStyle = C.sparkle;
        W.parts.forEach((p, i) => {
          p.life += dt;
          if (p.life > p.max) { W.parts[i] = fxSpawn(W, 'sparkles'); return; }
          const k = Math.sin((p.life / p.max) * Math.PI);
          ctx.globalAlpha = k;
          star4(ctx, p.x, p.y, p.r * (0.5 + 0.5 * k), p.rot + p.life * 0.6);
        });
        break;
      }
      case 'snow': {
        ctx.fillStyle = C.snow;
        W.parts.forEach((p, i) => {
          p.y += p.vy * dt; p.ph += dt * (0.6 + p.z);
          repel(W, p, dt);
          const x = p.x + Math.sin(p.ph) * p.sw;
          if (p.y > h + 10) W.parts[i] = fxSpawn(W, 'snow');
          if (p.z > 0.86) { // close flakes: soft out-of-focus bokeh
            const sz = p.r * 6;
            ctx.globalAlpha = 0.55; ctx.drawImage(glow(C.snow, 0.6), x - sz / 2, p.y - sz / 2, sz, sz);
          } else {
            ctx.globalAlpha = 0.3 + p.z * 0.6;
            ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.283); ctx.fill();
          }
        });
        break;
      }
      case 'warp': {
        // 3D hyperspace: stars fly toward you; the vanishing point follows the cursor
        const ex = W.extra;
        const tx = W === fx && pointer.active ? pointer.sx : w / 2, ty = W === fx && pointer.active ? pointer.sy : h / 2;
        ex.cx = ex.cx ?? w / 2; ex.cy = ex.cy ?? h / 2;
        ex.cx += (tx - ex.cx) * Math.min(1, dt * 1.5); ex.cy += (ty - ex.cy) * Math.min(1, dt * 1.5);
        const f = Math.min(w, h) * 0.6;
        ctx.lineCap = 'round';
        W.parts.forEach((p, i) => {
          p.z -= dt * 0.32; p.pz = Math.min(1, p.z + 0.035 + (1 - p.z) * 0.03);
          if (p.z <= 0.03) { W.parts[i] = fxSpawn(W, 'warp'); return; }
          const sx = ex.cx + (p.x * w * 0.5) / p.z * (f / w), sy = ex.cy + (p.y * h * 0.5) / p.z * (f / h);
          const px = ex.cx + (p.x * w * 0.5) / p.pz * (f / w), py = ex.cy + (p.y * h * 0.5) / p.pz * (f / h);
          if (sx < -50 || sx > w + 50 || sy < -50 || sy > h + 50) { W.parts[i] = fxSpawn(W, 'warp'); return; }
          const k = 1 - p.z;
          ctx.globalAlpha = Math.min(1, k * 1.3);
          ctx.strokeStyle = S.effect.color === 'accent' ? C.star : STAR_TINTS[(p.tint * STAR_TINTS.length) | 0];
          ctx.lineWidth = 0.4 + k * 2.4;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sx, sy); ctx.stroke();
        });
        break;
      }
      case 'galaxy': {
        // a slowly turning 3D spiral galaxy, tilted toward you
        const ex = W.extra;
        ex.rot = (ex.rot || 0) + dt * 0.05;
        const cx = w * 0.6, cy = h * 0.46, R = Math.min(w, h) * 0.5;
        const tilt = 0.36 + (W === fx && pointer.active ? (pointer.sy / h - 0.5) * 0.2 : 0);
        const spin = W === fx && pointer.active ? (pointer.sx / w - 0.5) * 0.4 : 0;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.85; const core = R * 0.55;
        ctx.drawImage(glow(C.gal0, 0.35), cx - core, cy - core * tilt * 1.4, core * 2, core * 2 * tilt * 1.4);
        for (const p of W.parts) {
          const a = p.a + ex.rot * (1.4 - p.r) + spin;
          const x = Math.cos(a) * p.r * R, z = Math.sin(a) * p.r * R;
          const sx = cx + x, sy = cy + z * tilt + p.y3 * R;
          ctx.globalAlpha = (0.25 + p.b * 0.75) * (1 - p.r * 0.55);
          ctx.fillStyle = p.r < 0.18 ? C.gal0 : p.tint < 0.5 ? C.gal1 : C.gal2;
          const sz = 0.6 + p.b * 1.3;
          ctx.fillRect(sx, sy, sz, sz);
        }
        ctx.globalCompositeOperation = 'source-over';
        drawStars({ ...W, parts: W.extra.bg || (W.extra.bg = Array.from({ length: 90 }, () => fxSpawn(W, 'stars', true))) }, dt * 0.3, C, 0.2);
        break;
      }
      case 'bokeh': {
        const cols = [C.neb1, C.neb2, C.bok3];
        ctx.globalCompositeOperation = 'lighter';
        for (const p of W.parts) {
          p.x += p.vx * dt * (0.4 + p.z); p.y += p.vy * dt * (0.4 + p.z); p.ph += dt * 0.6;
          if (W === fx && pointer.active && S.effect.interactive) { p.x += (pointer.sx - w / 2) * -0.0006 * p.z; p.y += (pointer.sy - h / 2) * -0.0006 * p.z; }
          if (p.y < -p.r) { p.y = h + p.r; p.x = rnd(0, w); }
          if (p.x < -p.r) p.x = w + p.r; if (p.x > w + p.r) p.x = -p.r;
          ctx.globalAlpha = (0.18 + 0.12 * Math.sin(p.ph)) * (0.5 + p.z * 0.5);
          ctx.drawImage(glow(cols[p.c], 0.75 - p.z * 0.25), p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
        }
        ctx.globalCompositeOperation = 'source-over';
        break;
      }
      case 'petals': {
        W.parts.forEach((p, i) => {
          const zs = 0.4 + p.z * 0.8;
          p.y += p.vy * dt * zs; p.x += (p.vx + Math.sin(p.ph) * 25) * dt * zs; p.ph += dt * 1.3; p.rot += p.vr * dt; p.flip += dt * 3;
          repel(W, p, dt, 150, 900);
          if (p.y > h + 20 || p.x > w + 40) W.parts[i] = fxSpawn(W, 'petals');
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(zs, zs * (0.55 + 0.45 * Math.abs(Math.sin(p.flip))));
          ctx.globalAlpha = 0.45 + p.z * 0.5; ctx.fillStyle = C.petal;
          ctx.beginPath(); ctx.moveTo(0, -p.s);
          ctx.bezierCurveTo(p.s * 0.9, -p.s * 0.6, p.s * 0.7, p.s * 0.7, 0, p.s);
          ctx.bezierCurveTo(-p.s * 0.7, p.s * 0.7, -p.s * 0.9, -p.s * 0.6, 0, -p.s);
          ctx.fill();
          ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.ellipse(-p.s * 0.2, -p.s * 0.2, p.s * 0.18, p.s * 0.4, 0.4, 0, 6.283); ctx.fill();
          ctx.restore();
        });
        break;
      }
      case 'rain': {
        ctx.strokeStyle = C.rain; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
        W.parts.forEach((p, i) => {
          p.y += p.vy * dt; p.x -= p.vy * 0.12 * dt;
          if (p.y > h + 30) W.parts[i] = fxSpawn(W, 'rain');
          ctx.globalAlpha = p.a;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.len * 0.12, p.y - p.len); ctx.stroke();
        });
        break;
      }
      case 'fireflies': {
        for (const p of W.parts) {
          p.vx += rnd(-30, 30) * dt; p.vy += rnd(-30, 30) * dt;
          if (W === fx && pointer.active && S.effect.interactive) {
            const dx = pointer.sx - p.x, dy = pointer.sy - p.y, d = Math.hypot(dx, dy);
            if (d < 320 && d > 30) { p.vx += (dx / d) * 40 * dt; p.vy += (dy / d) * 40 * dt; }
          }
          p.vx = clamp(p.vx, -22, 22); p.vy = clamp(p.vy, -22, 22);
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
          if (p.y < -10) p.y = h + 10; if (p.y > h + 10) p.y = -10;
          const a = Math.max(0, Math.sin(p.ph + W.t * p.sp)) ** 1.5;
          const sz = p.r * 16;
          ctx.globalAlpha = a;
          ctx.drawImage(glow(C.fly, 0.45), p.x - sz / 2, p.y - sz / 2, sz, sz);
        }
        break;
      }
      case 'embers': {
        W.parts.forEach((p, i) => {
          p.life += dt; p.y += p.vy * dt; p.x += (p.vx + Math.sin(p.ph + p.life * 2) * 18) * dt;
          if (p.life > p.max || p.y < -10) W.parts[i] = fxSpawn(W, 'embers');
          const k = 1 - p.life / p.max;
          const sz = p.r * 12;
          ctx.globalAlpha = k * (0.75 + 0.25 * Math.sin(p.life * 20));
          ctx.drawImage(glow(C.ember, 0.4), p.x - sz / 2, p.y - sz / 2, sz, sz);
        });
        break;
      }
      case 'bubbles': {
        W.parts.forEach((p, i) => {
          const zs = 0.5 + p.z * 0.9;
          p.y += p.vy * dt * zs; p.ph += dt;
          repel(W, p, dt, 120, 600);
          const x = p.x + Math.sin(p.ph) * p.sw, r = p.r * zs;
          if (p.y < -30) W.parts[i] = fxSpawn(W, 'bubbles');
          const g = ctx.createRadialGradient(x - r * 0.3, p.y - r * 0.3, r * 0.1, x, p.y, r);
          g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(0.78, C.bubble + '18'); g.addColorStop(0.95, C.bubble + 'aa'); g.addColorStop(1, C.bubble + '00');
          ctx.globalAlpha = 0.35 + p.z * 0.5; ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(x, p.y, r, 0, 6.283); ctx.fill();
          ctx.globalAlpha = 0.7; ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.ellipse(x - r * 0.38, p.y - r * 0.42, r * 0.22, r * 0.12, -0.6, 0, 6.283); ctx.fill();
        });
        break;
      }
      case 'coderain': {
        const size = W.extra.size;
        const glyphs = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEF<>/{}=+*';
        ctx.font = `${size - 2}px ui-monospace, Menlo, monospace`;
        ctx.textAlign = 'center';
        for (const c of W.extra.cols) {
          const prevRow = Math.floor(c.y / size);
          c.y += c.v * dt;
          const row = Math.floor(c.y / size);
          if (row !== prevRow) {
            ctx.globalAlpha = 1; ctx.fillStyle = mix(C.code, '#ffffff', 0.55);
            ctx.fillText(glyphs[(Math.random() * glyphs.length) | 0], c.x + size / 2, row * size);
            ctx.globalAlpha = 0.85; ctx.fillStyle = C.code;
            ctx.fillText(glyphs[(Math.random() * glyphs.length) | 0], c.x + size / 2, (row - 1) * size);
          }
          if (c.y > h + rnd(0, h)) { c.y = rnd(-200, 0); c.v = rnd(60, 160); }
        }
        break;
      }
    }
    ctx.globalAlpha = 1;
  }

  /* Theme-card hover preview: the real effect, in that theme's colors */
  let hoverRaf = 0;
  function hoverPreview(cv, theme) {
    if (hoverRaf) cancelAnimationFrame(hoverRaf), (hoverRaf = 0);
    if (!cv) return;
    const W = makeWorld();
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W.w = r.width; W.h = r.height;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    W.ctx = cv.getContext('2d'); W.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const type = theme.look.effect.type;
    fxReset(W, type, 85);
    const c = theme.colors;
    const C = { ...fxColors(), star: mix(c.text, '#ffffff', 0.6), code: c.accent, sparkle: mix(c.accent, '#ffffff', 0.35), neb1: c.accent, neb2: hsl(toHsl(c.accent)[0] + 45, 0.7, 0.6), neb3: mix(c.accent, '#3b2bd9', 0.55) };
    let last = 0;
    const step = (now) => {
      if (!cv.isConnected) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      fxStep(W, dt, C);
      hoverRaf = requestAnimationFrame(step);
    };
    hoverRaf = requestAnimationFrame(step);
  }
  /* Live mini previews for the Effects tab */
  let previewRaf = 0;
  function stopPreviews() { if (previewRaf) cancelAnimationFrame(previewRaf); previewRaf = 0; }
  function startPreviews() {
    stopPreviews();
    if (!mainEl) return;
    const worlds = [...mainEl.querySelectorAll('canvas.fxprev')].map((cv) => {
      const W = makeWorld();
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W.w = Math.max(40, r.width); W.h = Math.max(30, r.height);
      cv.width = Math.round(W.w * dpr); cv.height = Math.round(W.h * dpr);
      W.ctx = cv.getContext('2d');
      W.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fxReset(W, cv.dataset.fx, 70);
      W.cv = cv;
      return W;
    });
    if (!worlds.length) return;
    let last = 0;
    const step = (now) => {
      if (!worlds[0].cv.isConnected || !panel.classList.contains('open')) return stopPreviews();
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      const C = fxColors();
      for (const W of worlds) fxStep(W, dt, C);
      previewRaf = requestAnimationFrame(step);
    };
    previewRaf = requestAnimationFrame(step);
  }
  function stopFx() {
    for (const [panel, cv] of mirrors) { cv.remove(); panel.classList.remove('prism-fxhost', 'prism-fxrel'); }
    mirrors.clear();
    if (fx.raf) cancelAnimationFrame(fx.raf);
    fx.raf = 0;
    if (fx.canvas) fx.canvas.remove();
    fx.key = '';
  }
  function applyEffect() {
    if (!document.body) return;
    if (!fxOn()) return stopFx();
    if (!fx.canvas) {
      fx.canvas = document.createElement('canvas');
      fx.canvas.id = 'prism-fx';
      fx.canvas.setAttribute('aria-hidden', 'true');
      fx.ctx = fx.canvas.getContext('2d');
      window.addEventListener('resize', () => fx.raf && fxResize());
    }
    const back = fxLayer() === 'back';
    // Blend (default): drawn on top with a light-only blend — glows over dark areas, disappears into white text,
    // and never touches Spotify's own layout. Works the same on every Spotify version.
    const blend = S.effect.layer === 'auto' && !(lastPalette && lastPalette.light);
    Object.assign(fx.canvas.style, {
      position: 'fixed', inset: '0', width: '100vw', height: '100vh', pointerEvents: 'none',
      zIndex: back ? '-1' : '2147482000', opacity: String(S.effect.opacity / 100),
      mixBlendMode: blend ? 'screen' : 'normal',
    });
    if (!fx.canvas.isConnected) {
      if (back) document.body.prepend(fx.canvas);
      else document.body.appendChild(fx.canvas);
    } else if (back && document.body.firstChild !== fx.canvas && !(backdrop && backdrop.nextSibling === fx.canvas)) {
      document.body.prepend(fx.canvas);
    }
    if (back && backdrop && backdrop.isConnected) backdrop.after(fx.canvas); // stars above the backdrop image
    const key = [curFx(), S.effect.density, back].join('|');
    if (key !== fx.key || !fx.w) {
      const swap = !!fx.key && fx.key.split('|')[0] !== curFx();
      fx.key = key;
      if (swap) { // fade out, switch, fade back in
        const target = fx.canvas.style.opacity;
        fx.canvas.style.transition = 'opacity .5s'; fx.canvas.style.opacity = '0';
        setTimeout(() => { fxResize(); fx.canvas.style.opacity = target; }, 500);
      } else fxResize();
    }
    syncMirrors();
    if (!fx.raf) { fx.last = 0; fx.raf = requestAnimationFrame(fxFrame); }
  }

  /* ================================================================
   * Tiny DOM builder for the UI
   * ================================================================ */
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'value' || k === 'checked' || k === 'selected' || k === 'disabled') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return el;
  }
  const ICONS = {
    viz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 13v5M8 8v10M12 4v14M16 9v9M20 12v6"/></svg>',
    logo: '<svg viewBox="-13.0 12.5 248.5 248.5"><mask id="mxi-m" maskUnits="userSpaceOnUse" x="-50" y="-50" width="400" height="400"><g transform="rotate(38 100 150)"><g fill="#fff"><circle cx="100" cy="70" r="52"/><path d="M60 98 C74 118 78 128 78 146 L122 146 C122 128 126 118 140 98 Z"/><rect x="78" y="110" width="44" height="168" rx="22"/></g><path d="M81 -4 L119 -4 L116 64 A16 16 0 0 1 84 64 Z" fill="#000"/><circle cx="100" cy="257" r="10" fill="#000"/><rect x="93.0" y="160" width="14" height="10" rx="5" fill="#000"/><rect x="85.0" y="184" width="30" height="10" rx="5" fill="#000"/><rect x="90.0" y="208" width="20" height="10" rx="5" fill="#000"/></g></mask><rect x="-50" y="-50" width="400" height="400" fill="currentColor" mask="url(#mxi-m)"/><path transform="translate(170 46)" d="M0 -17 C1.5 -4 4 -1.5 17 0 C4 1.5 1.5 4 0 17 C-1.5 4 -4 1.5 -17 0 C-4 -1.5 -1.5 -4 0 -17 Z" fill="currentColor"/></svg>',
    themes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.3" fill="currentColor"/><circle cx="12" cy="7.5" r="1.3" fill="currentColor"/><circle cx="16" cy="10" r="1.3" fill="currentColor"/><path d="M12 21a3 3 0 0 1 0-6h2a3 3 0 0 0 3-3"/></svg>',
    colors: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/></svg>',
    background: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.5"/></svg>',
    discord: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3v-3h0A1.5 1.5 0 0 1 4 15.5Z"/><path d="M9 9.5v3M12 8.5v5M15 10v2"/></svg>',
    myext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 7 4 12l4.5 5M15.5 7 20 12l-4.5 5"/><path d="M13.2 5.5 10.8 18.5"/></svg>',
    insights: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    automations: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
    profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10" cy="8.5" r="3.6"/><path d="M3.5 20c.8-3.6 3.4-5.6 6.5-5.6 1.6 0 3 .5 4.1 1.4"/><path d="M18 13.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z" fill="currentColor" stroke="none"/></svg>',
    layout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="18" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="13" y="14" width="8" height="7" rx="2"/></svg>',
    hide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-3.2 3.6M6.4 7.6C4.2 9.2 3 12 3 12s4 6 9 6c1.4 0 2.7-.4 3.8-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
    snippets: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1v-9.5Z"/></svg>',
    community: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9.5" r="2.5"/><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5M15 14.6c2.6-.3 4.9 1.2 5.5 4.4"/></svg>',
    create: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
    lyrics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 11h12M4 16h9"/><circle cx="18" cy="17" r="2.5"/><path d="M20.5 17V9"/></svg>',
    zen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 4v16"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L12 3.5Z"/></svg>',
    starFill: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L12 3.5Z"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.1 6.2 6.4 2.3-6.4 2.3L12 19.5l-2.1-6.2L3.5 11l6.4-2.3L12 2.5Z"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>',
    block: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/></svg>',
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    keyboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M7.5 14h9"/></svg>',
    timer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.5l2.2 2.2M9.5 2.5h5"/></svg>',
    activity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>',
    off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/></svg>',
    effects: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 3v4M3 5h4M18 15v5M15.5 17.5h5"/><path d="m12 6 1.6 3.9L17.5 11l-3.9 1.6L12 16.5l-1.6-3.9L6.5 11l3.9-1.1L12 6Z"/></svg>',
    extensions: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 4h4v3a2 2 0 1 0 4 0V4h3v6h-3a2 2 0 1 0 0 4h3v6h-6v-3a2 2 0 1 0-4 0v3H4v-6h3a2 2 0 1 0 0-4H4V4h5Z"/></svg>',
    css: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>',
    extras: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3Z"/></svg>',
    backup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v12M7 10l5 5 5-5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    popout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="6.5" width="13" height="13" rx="2.5"/><path d="M13 3.5h7.5V11M20.5 3.5 11 13"/></svg>',
    dock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9 4.5v15"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m5 12 5 5 9-10"/></svg>',
  };
  const icon = (name, cls = 'ic') => h('span', { class: cls, html: ICONS[name] });

  /* ================================================================
   * UI styles (rendered in Shadow DOM so Spotify never touches them)
   * ================================================================ */
  const UI_CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.ic { display: inline-grid; place-items: center; width: 18px; height: 18px; flex: none; }
.ic svg { width: 100%; height: 100%; }
.ic.xs { width: 11px; height: 11px; } .ic.sm { width: 15px; height: 15px; }
.root { font: 400 14px/1.5 var(--p-font); color: var(--p-text); -webkit-font-smoothing: antialiased; letter-spacing: -.003em; }
button { font: inherit; color: inherit; cursor: pointer; }
::-webkit-scrollbar { width: 10px; height: 10px; } ::-webkit-scrollbar-thumb { background: var(--p-line2); border-radius: 10px; border: 3px solid transparent; background-clip: content-box; }
kbd { font: 600 11.5px ui-monospace, SFMono-Regular, Menlo, monospace; padding: 2px 7px; border-radius: 6px; background: var(--p-input); border: 1px solid var(--p-line); }

/* ---------- launcher ---------- */
.fab { position: fixed; z-index: 2147483000; height: 38px; padding: 0 16px 0 12px; border-radius: 999px; border: 0; display: inline-flex; align-items: center; gap: 8px; font-weight: 700; font-size: 13px;
  color: var(--p-on-accent); background: linear-gradient(135deg, var(--p-accent), var(--p-accent2)); box-shadow: 0 8px 24px color-mix(in srgb, var(--p-accent) 35%, rgba(0,0,0,.35)), inset 0 0 0 1px rgba(255,255,255,.18); transition: transform .2s, filter .2s; }
.fab:hover { transform: translateY(-2px); filter: brightness(1.08); }
.fab.bottom-right { right: 18px; bottom: 104px; } .fab.bottom-left { left: 18px; bottom: 104px; } .fab.top-left { left: 90px; top: 14px; }
.fab .badge { position: absolute; top: -6px; right: -6px; padding: 1px 6px; border-radius: 99px; font-size: 10.5px; font-weight: 800; background: var(--p-text); color: var(--p-bg); }

/* ---------- window ---------- */
.scrim { position: fixed; inset: 0; z-index: 2147483001; background: rgba(0,0,0,.5); backdrop-filter: blur(3px); opacity: 0; pointer-events: none; transition: opacity .3s; }
.scrim.open { opacity: 1; pointer-events: auto; }
.panel { position: fixed; z-index: 2147483002; left: 50%; top: 50%; width: min(1140px, calc(100vw - 40px)); height: min(820px, calc(100vh - 48px));
  display: grid; grid-template-columns: 236px 1fr; overflow: hidden; border-radius: 22px;
  background: color-mix(in srgb, var(--p-elev) 96%, transparent); backdrop-filter: blur(30px) saturate(1.4);
  box-shadow: 0 50px 140px rgba(0,0,0,.65), 0 0 0 1px color-mix(in srgb, var(--p-text) 9%, transparent), inset 0 1px 0 color-mix(in srgb, var(--p-text) 6%, transparent);
  transform: translate(-50%, -48%) scale(.97); opacity: 0; pointer-events: none; transition: transform .32s cubic-bezier(.2,.9,.25,1), opacity .22s; }
.panel.open { transform: translate(-50%, -50%) scale(1); opacity: 1; pointer-events: auto; }
.side { display: flex; flex-direction: column; min-height: 0; padding: 18px 12px 14px; background: color-mix(in srgb, var(--p-elev) 70%, #000); border-right: 1px solid var(--p-line); }
.brand { display: flex; align-items: center; gap: 11px; padding: 2px 8px 16px; }
.brand .mark { width: 36px; height: 36px; border-radius: 11px; display: grid; place-items: center; color: #fff; background: conic-gradient(from 210deg, var(--p-accent), var(--p-accent2), color-mix(in srgb, var(--p-accent) 50%, #fff), var(--p-accent)); box-shadow: 0 6px 18px color-mix(in srgb, var(--p-accent) 40%, transparent), inset 0 0 0 1px rgba(255,255,255,.2); }
.brand .mark .ic { width: 20px; height: 20px; }
.brand .bt { display: flex; flex-direction: column; line-height: 1.1; font-weight: 800; font-size: 18px; letter-spacing: -.02em; }
.brand .bt small { font-size: 11px; font-weight: 500; color: var(--p-sub); letter-spacing: 0; margin-top: 3px; }
nav { flex: 1; overflow: auto; display: flex; flex-direction: column; gap: 1px; padding-right: 2px; }
nav .grp { font-size: 12.5px; font-weight: 600; color: var(--p-sub); opacity: .8; padding: 16px 12px 6px; }
nav button { display: flex; align-items: center; gap: 11px; height: 38px; padding: 0 12px; border: 0; border-radius: 10px; background: transparent; color: var(--p-sub); text-align: left; font-weight: 600; font-size: 13.5px; transition: background .15s, color .15s; }
nav button:hover { background: var(--p-hover); color: var(--p-text); }
nav button.on { background: color-mix(in srgb, var(--p-text) 10%, transparent); color: var(--p-text); }
nav button.on .ic { color: var(--p-accent); }
nav button .new { margin-left: auto; font-size: 9.5px; font-weight: 800; padding: 1px 6px; border-radius: 99px; background: var(--p-accent); color: var(--p-on-accent); letter-spacing: .04em; }
.sidefoot { display: flex; flex-direction: column; gap: 8px; padding: 12px 4px 0; border-top: 1px solid var(--p-line); margin-top: 8px; }
.sidefoot .ver { font-size: 11px; color: var(--p-sub); text-align: center; opacity: .7; }
.mainwrap { position: relative; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.closebtn { position: absolute; top: 16px; right: 16px; z-index: 3; }
main { flex: 1; overflow: auto; padding: 34px 44px 60px; scroll-behavior: smooth; }
.page { animation: pageIn .26s cubic-bezier(.2,.9,.25,1); }
.ptop { display: none; }
.winbtns { position: absolute; top: 16px; right: 16px; z-index: 3; display: flex; gap: 6px; }

.btn.primary kbd { background: rgba(0,0,0,.18); color: inherit; border-color: rgba(0,0,0,.15); }
/* ---------- page mode: Mxdify as its own page inside Spotify ---------- */
/* Spotify's top strip is a window-drag area on Windows, which eats clicks; open Mxdify surfaces opt out of it. */
.panel.open, .modal, .pal-wrap, .coach, .pick-tip { -webkit-app-region: no-drag; }
.panel.pagemode { z-index: 900; transform: translateY(10px); grid-template-columns: minmax(0, 1fr); border-radius: var(--pm-radius, 8px); box-shadow: none; backdrop-filter: none;
  background: linear-gradient(180deg, color-mix(in srgb, var(--p-accent) 26%, var(--p-bg)) 0, var(--p-bg) 300px), var(--p-bg); transition: transform .28s cubic-bezier(.2,.9,.25,1), opacity .2s; }
.panel.pagemode.glass { background: linear-gradient(180deg, color-mix(in srgb, var(--p-accent) 22%, transparent) 0, transparent 300px), color-mix(in srgb, var(--p-bg) 62%, transparent); backdrop-filter: blur(26px) saturate(1.3); }
.panel.pagemode.open { transform: none; }
.panel.pagemode .side, .panel.pagemode .winbtns { display: none; }
.panel.pagemode .ptop { display: flex; flex-direction: column; gap: 14px; padding: 18px clamp(18px, 3vw, 36px) 12px; position: relative; z-index: 2; transition: background .2s, box-shadow .2s; }
.panel.pagemode .ptop.scrolled { background: color-mix(in srgb, var(--p-bg) 88%, transparent); backdrop-filter: blur(18px); box-shadow: 0 8px 24px rgba(0,0,0,.25); }
.panel.pagemode main { padding: 14px clamp(18px, 3vw, 36px) 64px; }
.panel.pagemode .page, .panel.pagemode .page-static { max-width: 1180px; margin: 0 auto; }
.panel.pagemode .phead { margin-right: 0; }
/* page feel: open softly, more air, quieter labels, tiles without hard outlines */
.panel.pagemode { opacity: 0; transform: scale(.985); transform-origin: 50% 0; transition: transform .42s cubic-bezier(.16,1,.3,1), opacity .3s ease; }
.panel.pagemode.open { opacity: 1; transform: none; }
.panel.pagemode main { padding: 18px clamp(22px, 4vw, 56px) 80px; scroll-behavior: auto; overscroll-behavior: contain; }
.panel.pagemode .ptop { padding: 20px clamp(22px, 4vw, 56px) 10px; gap: 16px; }
.panel.pagemode .page, .panel.pagemode .page-static { max-width: 1100px; }
.panel.pagemode .page { animation: pageGlide .45s cubic-bezier(.16,1,.3,1) both; }
@keyframes pageGlide { from { opacity: 0; transform: translateX(calc(var(--dir, 1) * 18px)); } }
.panel.pagemode .phead { margin-bottom: 26px; }
.panel.pagemode .lead { font-size: 15px; line-height: 1.55; }
.panel.pagemode h3 { margin: 36px 0 14px; }
.panel.pagemode .card, .panel.pagemode .qa { border-color: transparent; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--p-text) 7%, transparent); background: color-mix(in srgb, var(--p-bg) 38%, transparent); }
.panel.pagemode .qa:hover { background: color-mix(in srgb, var(--p-text) 9%, transparent); border-color: transparent; transform: translateY(-2px); }
.panel.pagemode button { transition-property: background, color, border-color, transform, box-shadow, opacity; }
.panel.pagemode button:active { transform: scale(.97); }
.panel.pagemode .pt-tabs.slid, .panel.pagemode .pt-sub.slid { position: relative; }
.panel.pagemode .pt-tabs .ind, .panel.pagemode .pt-sub .ind { position: absolute; left: 0; top: 0; pointer-events: none; border-radius: 99px; }
.panel.pagemode .pt-tabs .ind { background: var(--p-text); }
.panel.pagemode .pt-sub .ind { background: color-mix(in srgb, var(--p-text) 11%, transparent); }
.panel.pagemode .pt-tabs .ind.go, .panel.pagemode .pt-sub .ind.go { transition: transform .42s cubic-bezier(.16,1,.3,1), width .42s cubic-bezier(.16,1,.3,1); }
.panel.pagemode .pt-tabs.slid button, .panel.pagemode .pt-sub.slid button { position: relative; z-index: 1; }
.panel.pagemode .pt-tabs.slid button.on { background: transparent; }
.panel.pagemode .pt-tabs button { transition: background .2s, color .3s; }
.panel.pagemode .pt-sub { border-bottom: 0; gap: 6px; margin: 0; padding: 2px 0; }
.panel.pagemode .pt-sub button { height: 36px; border-radius: 99px; border: 0; margin: 0; padding: 0 14px; }
.panel.pagemode .pt-sub button:hover { background: color-mix(in srgb, var(--p-text) 6%, transparent); }
.panel.pagemode .pt-sub.slid button:hover { background: transparent; color: var(--p-text); }
.panel.pagemode .pt-sub button.on { border: 0; }
/* the header lines up with the content, and fades into the page instead of ending in a hard band */
.panel.pagemode .ptop { align-items: center; }
.panel.pagemode .ptop > * { width: 100%; max-width: 1100px; }
.panel.pagemode .ptop.scrolled { background: color-mix(in srgb, var(--p-bg) 40%, transparent); backdrop-filter: blur(24px); box-shadow: none; }
.panel.pagemode .ptop.scrolled::after { content: ""; position: absolute; left: 0; right: 0; top: 100%; height: 22px; pointer-events: none; background: linear-gradient(color-mix(in srgb, var(--p-bg) 30%, transparent), transparent); }
/* denser glass: the scene still glows through, but Spotify's own colours no longer bleed into the page */
.panel.pagemode.glass { background: linear-gradient(180deg, color-mix(in srgb, var(--p-accent) 12%, transparent) 0, transparent 320px), color-mix(in srgb, var(--p-bg) 52%, transparent); backdrop-filter: blur(30px) saturate(1.2) brightness(.82); }
/* one tile style everywhere */
.panel.pagemode .step, .panel.pagemode .dstat { border: 0; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--p-text) 7%, transparent); background: color-mix(in srgb, var(--p-bg) 38%, transparent); border-radius: 18px; padding: 18px; }
.panel.pagemode .steps { grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
.panel.pagemode .step p { font-size: 13.5px; line-height: 1.5; }
.panel.pagemode .row { padding-top: 16px; padding-bottom: 16px; }
.phead > .hsw { flex: none; }
.hsw { display: flex; align-items: center; gap: 12px; padding: 8px 10px 8px 16px; border-radius: 99px; background: color-mix(in srgb, var(--p-text) 6%, transparent); font-weight: 600; font-size: 14px; white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .panel.pagemode, .panel.pagemode .page, .pt-tabs .ind, .pt-sub .ind { transition: none !important; animation: none !important; } }
.pt-row { display: flex; align-items: center; gap: 18px; min-width: 0; }
.pt-brand { display: flex; align-items: center; gap: 11px; flex: none; }
.pt-brand .mark { width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; color: #fff; background: linear-gradient(135deg, #ff3db8, #7c4dff 55%, #3424c4); box-shadow: 0 6px 20px rgba(124,77,255,.4), inset 0 0 0 1px rgba(255,255,255,.2); }
.pt-brand .mark .ic { width: 21px; height: 21px; }
.brand .mark.full, .pt-brand .mark.full { background: none; box-shadow: none; border-radius: 0; padding: 0; overflow: visible; filter: drop-shadow(0 4px 12px rgba(56,182,255,.28)); }
.mark.full svg { width: 100%; height: 100%; display: block; }
.mark.full svg { width: 100%; height: 100%; display: block; }
.mark.full .wr, .mark.full .disc, .mark.full .sp { animation: none; }
.pt-brand b { display: block; font-size: 24px; font-weight: 900; letter-spacing: -.035em; line-height: 1; }
.pt-brand small { display: block; font-size: 11px; color: var(--p-sub); font-weight: 600; margin-top: 3px; }
.pt-tabs { display: flex; gap: 8px; min-width: 0; overflow-x: auto; scrollbar-width: none; padding: 2px; margin-top: 2px; }
.pt-tabs::-webkit-scrollbar { display: none; }
.pt-tabs button { position: relative; flex: none; height: 34px; padding: 0 15px; border: 0; border-radius: 99px; background: color-mix(in srgb, var(--p-text) 8%, transparent); color: var(--p-text); font-weight: 650; font-size: 13.5px; transition: background .15s, color .15s; }
.pt-tabs button:hover { background: color-mix(in srgb, var(--p-text) 14%, transparent); }
.pt-tabs button.on { background: var(--p-text); color: var(--p-bg); }
.pt-tabs .dot { position: absolute; top: 5px; right: 6px; width: 6px; height: 6px; border-radius: 50%; background: var(--p-accent); }
.pt-actions { display: flex; align-items: center; gap: 6px; flex: none; }
.pt-search { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 10px 0 12px; border: 0; border-radius: 99px; background: color-mix(in srgb, var(--p-text) 8%, transparent); color: var(--p-sub); font-weight: 600; font-size: 13px; }
.pt-search:hover { color: var(--p-text); background: color-mix(in srgb, var(--p-text) 13%, transparent); }
.pt-search kbd { font-size: 10.5px; }
.pt-sub { display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; border-bottom: 1px solid var(--p-line); margin: 0 -4px; padding: 0 4px; }
.pt-sub::-webkit-scrollbar { display: none; }
.pt-sub button { flex: none; display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 12px; border: 0; background: transparent; color: var(--p-sub); font-weight: 650; font-size: 13.5px; border-bottom: 2px solid transparent; margin-bottom: -1px; transition: color .15s, border-color .15s; }
.pt-sub button:hover { color: var(--p-text); }
.pt-sub button.on { color: var(--p-text); border-bottom-color: var(--p-accent); }
.pt-sub button.on .ic { color: var(--p-accent); }
.pt-sub .new { font-size: 9.5px; font-weight: 800; padding: 1px 6px; border-radius: 99px; background: var(--p-accent); color: var(--p-on-accent); }
@media (max-width: 1100px) { .pt-search span, .pt-search kbd { display: none; } .pt-search { padding: 0 10px; } }
@keyframes pageIn { from { opacity: 0; transform: translateY(8px); } }

/* ---------- typography ---------- */
.phead { display: flex; align-items: flex-end; gap: 16px; margin: 0 56px 22px 0; }
.phead > div { flex: 1; min-width: 0; }
h2 { font-size: 30px; line-height: 1.1; font-weight: 800; letter-spacing: -.03em; margin: 0 0 6px; }
h3 { font-size: 15px; letter-spacing: -.005em; color: var(--p-text); margin: 30px 0 12px; font-weight: 700; }
.lead { color: var(--p-sub); margin: 0 0 16px; font-size: 14px; max-width: 640px; }
.phead .lead { margin: 0; }

/* ---------- controls ---------- */
.card { background: var(--p-card); border: 1px solid var(--p-line); border-radius: 16px; padding: 2px 18px; }
.row { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 14px 0; border-bottom: 1px solid var(--p-line); }
.row:last-child { border-bottom: 0; }
.row .lbl { min-width: 0; } .row .t { font-weight: 650; } .row .d { color: var(--p-sub); font-size: 12.5px; margin-top: 2px; }
.switch { position: relative; width: 42px; height: 24px; flex: none; border-radius: 99px; border: 0; background: var(--p-line2); transition: background .2s; }
.switch::after { content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: #fff; transition: transform .22s cubic-bezier(.3,1.4,.5,1); box-shadow: 0 2px 6px rgba(0,0,0,.35); }
.switch.on { background: linear-gradient(135deg, var(--p-accent), var(--p-accent2)); } .switch.on::after { transform: translateX(18px); }
.range { display: flex; align-items: center; gap: 12px; flex: none; width: 250px; }
.range input { -webkit-appearance: none; appearance: none; flex: 1; height: 6px; border-radius: 9px; outline: none; cursor: pointer;
  background: linear-gradient(90deg, var(--p-accent) 0 var(--pct, 50%), var(--p-line2) var(--pct, 50%)); }
.range input::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,.4); transition: transform .15s; }
.range input:hover::-webkit-slider-thumb { transform: scale(1.2); }
.range output { width: 50px; text-align: right; color: var(--p-sub); font-variant-numeric: tabular-nums; font-size: 12.5px; }
select, input[type=text], input[type=time], textarea { font: inherit; font-size: 13.5px; color: var(--p-text); background: var(--p-input); border: 1px solid var(--p-line); border-radius: 10px; padding: 0 12px; height: 38px; outline: none; transition: border-color .15s, box-shadow .15s; }
textarea { height: auto; padding: 10px 12px; }
select:focus, input:focus, textarea:focus { border-color: var(--p-accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--p-accent) 22%, transparent); }
select option { background: var(--p-elev); }
.seg { display: inline-flex; padding: 3px; gap: 2px; background: var(--p-input); border: 1px solid var(--p-line); border-radius: 999px; flex-wrap: wrap; }
.seg button { border: 0; background: transparent; padding: 7px 14px; border-radius: 999px; color: var(--p-sub); font-weight: 650; font-size: 12.5px; transition: background .15s, color .15s; }
.seg button:hover { color: var(--p-text); }
.seg button.on { background: var(--p-text); color: var(--p-elev); }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; height: 36px; padding: 0 16px; border-radius: 999px; border: 0; background: color-mix(in srgb, var(--p-text) 8%, transparent); font-weight: 700; font-size: 13px; transition: background .15s, transform .15s, filter .15s; white-space: nowrap; }
.btn:hover { background: color-mix(in srgb, var(--p-text) 14%, transparent); }
.btn:active { transform: scale(.97); }
.btn:disabled { opacity: .45; cursor: not-allowed; }
.btn.primary { background: linear-gradient(135deg, var(--p-accent), var(--p-accent2)); color: var(--p-on-accent); box-shadow: 0 6px 18px color-mix(in srgb, var(--p-accent) 28%, transparent); }
.btn.primary:hover { filter: brightness(1.08); }
.btn.danger:hover { background: #e5484d; color: #fff; }
.btn.wide { width: 100%; }
.btn .ic { margin-left: -2px; }
.btns { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0; align-items: center; }
.iconbtn { width: 36px; height: 36px; border-radius: 50%; border: 0; background: transparent; display: grid; place-items: center; color: var(--p-sub); transition: background .15s, color .15s; flex: none; }
.iconbtn:hover { background: var(--p-hover); color: var(--p-text); }
.pill { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 99px; font-size: 11.5px; font-weight: 700; }
.pill.ok { background: color-mix(in srgb, #3ccf6e 16%, transparent); color: #5fe08a; }
.pill.bad { background: color-mix(in srgb, #ff6b6b 16%, transparent); color: #ff8a8a; }
.note { padding: 12px 14px; border-radius: 14px; background: color-mix(in srgb, var(--p-accent) 9%, transparent); border: 1px solid color-mix(in srgb, var(--p-accent) 24%, transparent); font-size: 13px; margin: 12px 0; }
textarea { width: 100%; resize: vertical; font-family: ui-monospace, "JetBrains Mono", Menlo, monospace; font-size: 12.5px; line-height: 1.55; }
textarea.code { min-height: 320px; tab-size: 2; }
.chips { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
.chip { display: flex; align-items: center; gap: 10px; padding: 6px 6px 6px 12px; border-radius: 12px; background: var(--p-input); border: 1px solid var(--p-line); font-size: 12.5px; }
.chip code { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: ui-monospace, Menlo, monospace; }
.swatch { display: flex; align-items: center; gap: 8px; flex: none; }
.dgrid { display: grid; grid-template-columns: minmax(0, 340px) minmax(0, 1fr); gap: 14px; align-items: stretch; margin: 4px 0 6px; }
.dcard { background: #1e1f22; border-radius: 12px; padding: 14px 16px; color: #dbdee1; font: 14px/1.35 "gg sans", var(--p-font); box-shadow: inset 0 0 0 1px rgba(255,255,255,.06); }
.dc-head { font-size: 12px; font-weight: 700; color: #b5bac1; margin-bottom: 10px; }
.dc-head b { color: #f2f3f5; }
.dc-body { display: flex; gap: 12px; align-items: center; }
.dc-art { width: 72px; height: 72px; border-radius: 8px; object-fit: cover; flex: none; }
.dc-noart { display: grid; place-items: center; background: linear-gradient(135deg, #ff3db8, #7c4dff); color: #fff; }
.dc-noart .ic { width: 34px; height: 34px; }
.dc-txt { min-width: 0; display: flex; flex-direction: column; gap: 1px; flex: 1; }
.dc-txt b { color: #f2f3f5; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dc-txt span { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dc-bar { height: 4px; border-radius: 2px; background: #4e5058; margin-top: 8px; overflow: hidden; }
.dc-bar i { display: block; height: 100%; background: #f2f3f5; border-radius: 2px; }
.dc-times { display: flex; justify-content: space-between; font-size: 11px; color: #b5bac1; margin-top: 3px; }
.dc-btn { margin-top: 12px; text-align: center; padding: 7px; border-radius: 6px; background: #4e5058; color: #fff; font-size: 13px; font-weight: 600; }
.dstat { display: flex; gap: 12px; align-items: flex-start; padding: 16px; border-radius: 14px; background: var(--p-elev); box-shadow: inset 0 0 0 1px var(--p-line2); }
.dstat .dot { width: 10px; height: 10px; border-radius: 50%; margin-top: 5px; flex: none; background: var(--p-sub); }
.dstat.ok .dot { background: #3ddc84; box-shadow: 0 0 0 4px rgba(61,220,132,.18); }
.dstat.bad .dot { background: #ff6b6b; box-shadow: 0 0 0 4px rgba(255,107,107,.16); }
.dstat b { display: block; font-size: 15px; }
.dstat p { margin: 4px 0 0; color: var(--p-sub); font-size: 13px; line-height: 1.45; }
.step input[type=text] { margin-top: 8px; }
.extlist { display: flex; flex-direction: column; gap: 8px; }
.extrow { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 14px; background: var(--p-elev); box-shadow: inset 0 0 0 1px var(--p-line2); }
.extrow .lbl { flex: 1; min-width: 0; }
.extrow .t { font-weight: 700; display: flex; align-items: center; gap: 8px; }
.extrow .d { color: var(--p-sub); font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ext-top { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.ext-top input[type=text] { font-size: 16px; }
.ext-code { width: 100%; box-sizing: border-box; min-height: 340px; margin: 10px 0 12px; font: 13px/1.55 ui-monospace, "Cascadia Code", Menlo, Consolas, monospace; tab-size: 2; }
.ext-out { max-height: 180px; overflow: auto; padding: 10px 12px; border-radius: 12px; background: rgba(0,0,0,.35); font: 12px/1.5 ui-monospace, Menlo, Consolas, monospace; box-shadow: inset 0 0 0 1px var(--p-line2); }
.ext-out .ln { white-space: pre-wrap; word-break: break-word; }
.ext-out .ln time { color: var(--p-sub); margin-right: 8px; }
.ext-out .ln.error { color: #ff8a8a; }
.ext-out .ln.muted { color: var(--p-sub); }
.apiref { margin-top: 16px; }
.apiref summary { cursor: pointer; font-weight: 700; padding: 8px 0; }
.apilist { display: grid; gap: 8px; padding: 6px 0 4px; }
.apilist div { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 12px; font-size: 12.5px; color: var(--p-sub); }
.apilist code { color: var(--p-text); font: 12px ui-monospace, Menlo, Consolas, monospace; word-break: break-word; }
.btn.danger { color: #ff8a8a; }
.sidesearch { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 8px; width: calc(100% - 4px); margin: 0 2px 10px; padding: 8px 10px; border-radius: 10px; cursor: pointer; color: var(--p-sub); font-size: 13px; background: var(--p-line2); box-shadow: inset 0 0 0 1px var(--p-line); }
.sidesearch:hover { color: var(--p-text); }
.sidesearch span { flex: 1; }
.sidesearch kbd { font-size: 10px; padding: 2px 5px; border-radius: 5px; background: rgba(0,0,0,.25); }
.pal-wrap { position: fixed; inset: 0; z-index: 2147483600; display: flex; justify-content: center; align-items: flex-start; padding-top: 12vh; background: rgba(0,0,0,.42); -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px); pointer-events: auto; animation: palin .14s ease-out; }
@keyframes palin { from { opacity: 0; } }
.pal { width: min(640px, 92vw); max-height: 64vh; display: flex; flex-direction: column; border-radius: 16px; overflow: hidden; background: color-mix(in srgb, var(--p-elev) 94%, transparent); box-shadow: 0 30px 80px rgba(0,0,0,.55), inset 0 0 0 1px var(--p-line2); font-family: var(--p-font); color: var(--p-text); }
.pal-in { display: flex; align-items: center; gap: 10px; padding: 14px 16px; border-bottom: 1px solid var(--p-line); }
.pal-in input { all: unset; flex: 1; font-size: 16px; color: var(--p-text); }
.pal-in kbd { font-size: 10.5px; color: var(--p-sub); padding: 2px 6px; border-radius: 5px; background: var(--p-line2); }
.pal-list { overflow: auto; padding: 6px; }
.pal-g { font-size: 12.5px; font-weight: 600; color: var(--p-sub); padding: 10px 10px 4px; }
.pal-it { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 10px; cursor: pointer; font-size: 14px; }
.pal-it span { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pal-it small { color: var(--p-sub); font-size: 11.5px; }
.pal-it.on { background: color-mix(in srgb, var(--p-accent) 22%, transparent); }
.pal-empty { padding: 22px; text-align: center; color: var(--p-sub); }
.ins-stats { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; margin: 6px 0 16px; }
.ins-stat { padding: 14px; border-radius: 14px; background: var(--p-elev); box-shadow: inset 0 0 0 1px var(--p-line2); min-width: 0; }
.ins-stat b { display: block; font-size: 22px; font-weight: 900; letter-spacing: -.02em; white-space: nowrap; }
.ins-stat span { font-size: 11.5px; color: var(--p-sub); }
.ins-grid { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 14px; }
.ins-card { padding: 16px 18px; border-radius: 16px; background: var(--p-elev); box-shadow: inset 0 0 0 1px var(--p-line2); min-width: 0; }
.ins-card h3 { margin: 0 0 12px; }
.ins-bars { display: flex; flex-direction: column; gap: 9px; }
.ins-bar { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; gap: 10px; align-items: center; }
.ins-bar .rk { font-weight: 900; color: var(--p-sub); text-align: right; }
.ins-bar .nm b { display: block; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ins-bar .nm i { display: block; height: 6px; margin-top: 4px; border-radius: 3px; background: linear-gradient(90deg, var(--p-accent), color-mix(in srgb, var(--p-accent) 40%, transparent)); }
.ins-bar small { color: var(--p-sub); font-size: 12px; }
.clock { width: 100%; max-width: 230px; display: block; margin: 0 auto; color: var(--p-text); }
.clock .wedge { fill: var(--p-accent); }
.clock .lbl { font-size: 9px; fill: var(--p-sub); font-family: var(--p-font); }
.ins-note { text-align: center; color: var(--p-sub); font-size: 12.5px; margin: 8px 0 0; }
.ins-note b { color: var(--p-text); }
.ins-songs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 14px; }
.ins-song { display: flex; align-items: center; gap: 12px; padding: 6px; border-radius: 12px; min-width: 0; }
.ins-song:hover { background: var(--p-line2); }
.ins-song .cv { position: relative; width: 48px; height: 48px; border-radius: 8px; flex: none; background: var(--p-line2) center / cover; }
.ins-song .cv span { position: absolute; left: -6px; top: -6px; width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; font-size: 11px; font-weight: 900; background: var(--p-accent); color: var(--p-on-accent, #000); }
.ins-song .tx { flex: 1; min-width: 0; } .ins-song .tx b, .ins-song .tx small { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ins-song .tx small { color: var(--p-sub); font-size: 12px; }
.ins-song em { font-style: normal; font-weight: 800; color: var(--p-sub); font-size: 12.5px; }
.heat { display: grid; grid-auto-flow: column; grid-template-rows: repeat(7, 1fr); gap: 3px; }
.heat i { aspect-ratio: 1; border-radius: 3px; background: var(--p-line2); }
.heat i.fut { background: transparent; }
.heat i.l1 { background: color-mix(in srgb, var(--p-accent) 30%, var(--p-line2)); } .heat i.l2 { background: color-mix(in srgb, var(--p-accent) 55%, transparent); }
.heat i.l3 { background: color-mix(in srgb, var(--p-accent) 80%, transparent); } .heat i.l4 { background: var(--p-accent); }
.heat-key { display: flex; align-items: center; justify-content: flex-end; gap: 4px; margin-top: 10px; font-size: 11px; color: var(--p-sub); }
.heat-key i { width: 11px; height: 11px; border-radius: 3px; background: var(--p-line2); }
.heat-key i.l1 { background: color-mix(in srgb, var(--p-accent) 30%, var(--p-line2)); } .heat-key i.l2 { background: color-mix(in srgb, var(--p-accent) 55%, transparent); } .heat-key i.l3 { background: color-mix(in srgb, var(--p-accent) 80%, transparent); } .heat-key i.l4 { background: var(--p-accent); }
.ins-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.ins-chips span { padding: 5px 11px; border-radius: 99px; font-size: 12.5px; font-weight: 600; background: var(--p-line2); }
.ins-share { display: grid; grid-template-columns: 220px 1fr; gap: 18px; align-items: center; padding: 14px; border-radius: 16px; background: var(--p-elev); box-shadow: inset 0 0 0 1px var(--p-line2); }
.ins-share img, .ins-ph { width: 220px; aspect-ratio: 4 / 5; border-radius: 12px; object-fit: cover; }
.ins-ph { display: grid; place-items: center; align-content: center; gap: 8px; color: var(--p-sub); font-size: 12px; background: var(--p-line2); }
.rules { display: flex; flex-direction: column; gap: 10px; }
.rule { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "a c" "b c"; gap: 8px 14px; padding: 14px; border-radius: 14px; background: var(--p-elev); box-shadow: inset 0 0 0 1px var(--p-line2); align-items: center; }
.rule.off { opacity: .55; }
.rule.live { box-shadow: inset 0 0 0 1.5px var(--p-accent), 0 0 24px color-mix(in srgb, var(--p-accent) 20%, transparent); }
.rule .rl { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.rule .rl:first-child { grid-area: a; } .rule .rl:nth-child(2) { grid-area: b; }
.rule .ra { grid-area: c; display: flex; gap: 8px; align-items: center; }
.rule .kw { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--p-accent); width: 40px; }
.pprev { position: relative; height: 216px; border-radius: 16px; overflow: hidden; display: flex; align-items: flex-end; gap: 22px; padding: 24px; margin: 4px 0 14px; background: #222; box-shadow: inset 0 0 0 1px var(--p-line2); }
.pp-av { width: 124px; height: 124px; border-radius: 50%; overflow: hidden; flex: none; background: linear-gradient(135deg, #555, #333); display: grid; place-items: center; font: 800 46px var(--p-font); color: #fff; box-shadow: 0 10px 32px rgba(0,0,0,.45); }
.pp-av img { width: 100%; height: 100%; object-fit: cover; display: block; }
.pp-txt { position: relative; min-width: 0; color: #fff; }
.pp-txt small { font-size: 12px; font-weight: 700; }
.pp-name { margin: 2px 0 4px; font: 900 46px/1.05 var(--p-font); letter-spacing: -0.03em; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pp-meta { font-size: 13px; color: rgba(255,255,255,.82); }
.pprev.dragimg { cursor: grab; touch-action: none; }
.pprev.dragimg:active { cursor: grabbing; }
.pp-hint { position: absolute; right: 12px; top: 12px; z-index: 5; font-size: 11.5px; font-weight: 700; padding: 4px 10px; border-radius: 99px; background: rgba(0,0,0,.55); color: #fff; pointer-events: none; }
.linkrow { display: flex; gap: 8px; align-items: center; }
.linkrow select { width: 140px; flex: none; }
.swatch input[type=color] { width: 38px; height: 38px; padding: 0; border: 1px solid var(--p-line2); border-radius: 11px; background: none; cursor: pointer; }
.swatch input[type=color]::-webkit-color-swatch-wrapper { padding: 3px; } .swatch input[type=color]::-webkit-color-swatch { border: 0; border-radius: 8px; }
.swatch input[type=text] { width: 96px; font-family: ui-monospace, monospace; font-size: 12.5px; text-transform: lowercase; }
.empty { display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; padding: 48px 20px; border: 1px dashed var(--p-line2); border-radius: 18px; color: var(--p-sub); }
.empty b { color: var(--p-text); font-size: 16px; }
.toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 8px; }
.toolbar .search { flex: 1; min-width: 200px; padding-left: 14px; border-radius: 999px; }

/* ---------- home ---------- */
.hero { position: relative; display: grid; grid-template-columns: 1.15fr 1fr; gap: 28px; align-items: center; padding: 22px; border-radius: 22px; overflow: hidden;
  background: radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, var(--p-accent) 22%, transparent), transparent 60%), var(--p-card); border: 1px solid var(--p-line); }
.hero .mock { border-radius: 14px; box-shadow: 0 20px 50px rgba(0,0,0,.45); }
.hero h2 { font-size: 34px; margin-top: 4px; }
.kicker { font-size: 13px; font-weight: 700; color: var(--p-accent); }
.quick { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
.qa { display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: 16px; border: 1px solid var(--p-line); background: var(--p-card); text-align: left; transition: transform .18s, background .18s, border-color .18s; }
.qa:hover { transform: translateY(-2px); background: var(--p-hover); border-color: var(--p-line2); }
.qa .qi { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; flex: none; color: var(--p-on-accent); background: linear-gradient(135deg, var(--p-accent), var(--p-accent2)); }
.qa .qi .ic { width: 20px; height: 20px; }
.qa b { display: block; font-size: 13.5px; } .qa small { color: var(--p-sub); font-size: 12px; }

/* ---------- mock preview (themes, gallery, studio) ---------- */
.mock { position: relative; aspect-ratio: 16 / 10; width: 100%; border-radius: 10px; overflow: hidden; display: grid; grid-template-columns: 26% 1fr; grid-template-rows: 1fr 13%; gap: 4%; padding: 5% 5% 0; }
.mk-side { border-radius: 6px; padding: 9% 10%; display: flex; flex-direction: column; gap: 9%; }
.mk-side i { display: block; height: 13%; border-radius: 4px; }
.mk-main { border-radius: 6px; padding: 7% 7%; display: flex; flex-direction: column; gap: 5%; }
.mk-main b { display: block; height: 11%; width: 55%; border-radius: 4px; } .mk-main s { display: block; height: 6%; width: 38%; border-radius: 4px; opacity: .7; }
.mk-cards { margin-top: auto; display: grid; grid-template-columns: repeat(3, 1fr); gap: 6%; height: 36%; } .mk-cards span { border-radius: 5px; }
.mk-bar { grid-column: 1 / -1; display: flex; align-items: center; gap: 6%; padding: 0 30%; }
.mk-bar em { width: 6%; aspect-ratio: 1; border-radius: 50%; flex: none; } .mk-bar u { flex: 1; height: 14%; border-radius: 9px; }
.fxp { position: absolute; inset: 0; pointer-events: none; }
.mk-scene > div { position: relative; z-index: 1; -webkit-backdrop-filter: blur(5px); backdrop-filter: blur(5px); box-shadow: inset 0 0 0 1px rgba(255,255,255,.06); }
.mk-scene .mk-bar { border-radius: 6px 6px 0 0; }
.mk-live { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 0; opacity: 0; transition: opacity .35s; }
.theme.scn:hover .mk-live { opacity: 1; }
.scgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; margin: 14px 0 16px; }
.sctile { all: unset; cursor: pointer; border-radius: 14px; overflow: hidden; background: var(--p-elev); box-shadow: inset 0 0 0 1px var(--p-line2); transition: transform .2s, box-shadow .2s; }
.sctile:hover { transform: translateY(-2px); }
.sctile.on { box-shadow: 0 0 0 2px var(--p-accent), 0 10px 30px rgba(0,0,0,.35); }
.scimg { position: relative; aspect-ratio: 16 / 10; background-size: cover; background-position: center; }
.sclive { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; transition: opacity .3s; }
.sctile:hover .sclive { opacity: 1; }
.scname { padding: 10px 12px 12px; display: flex; flex-direction: column; gap: 2px; }
.scname b { font-size: 14px; }
.scgrid.sm { grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 8px; margin: 10px 14px 12px; }
.scgrid.sm .scname { padding: 6px 8px 8px; } .scgrid.sm .scname b { font-size: 12px; }
.badgegrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 8px; margin: 10px 0 4px; }
.bdg { display: flex; gap: 10px; align-items: center; padding: 10px 12px; border-radius: 12px; background: var(--p-elev); box-shadow: inset 0 0 0 1px var(--p-line2); opacity: .55; }
.bdg.got { opacity: 1; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--p-accent) 45%, transparent); }
.bdg .bi { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; flex: none; background: var(--p-line2); color: var(--p-sub); }
.bdg.got .bi { background: linear-gradient(135deg, var(--p-accent), var(--p-accent2, var(--p-accent))); color: var(--p-on-accent, #000); }
.bdg .bi svg { width: 16px; height: 16px; }
.bdg b { display: block; font-size: 13px; } .bdg small { display: block; font-size: 11.5px; color: var(--p-sub); line-height: 1.35; } .scname small { color: var(--p-sub); font-size: 12px; line-height: 1.35; }
.fxlive { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; opacity: 0; transition: opacity .3s; }

/* ---------- themes ---------- */
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(196px, 1fr)); gap: 18px; }
.theme { position: relative; border: 0; padding: 0; background: transparent; text-align: left; }
.theme .prev { position: relative; border-radius: 14px; overflow: hidden; box-shadow: 0 0 0 1px var(--p-line); transition: transform .22s cubic-bezier(.2,.9,.25,1), box-shadow .22s; }
.theme:hover .prev { transform: translateY(-3px); box-shadow: 0 0 0 1px var(--p-line2), 0 14px 34px rgba(0,0,0,.4); }
.theme.on .prev { box-shadow: 0 0 0 2px var(--p-accent), 0 14px 34px color-mix(in srgb, var(--p-accent) 25%, transparent); }
.theme.anim .fxp { animation: tw 2.6s ease-in-out infinite alternate; transition: opacity .3s; }
.theme.anim:hover .fxlive { opacity: 1; } .theme.anim:hover .fxp { opacity: 0; }
@keyframes tw { from { opacity: .45; } to { opacity: 1; } }
.theme .nm { padding: 10px 2px 0; font-weight: 700; font-size: 13.5px; display: flex; align-items: center; gap: 6px; }
.theme .nm .nmt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.theme .nm small { margin-left: auto; color: var(--p-sub); font-weight: 600; font-size: 11px; }
.theme .nm .fav { margin-left: auto; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; color: var(--p-sub); flex: none; transition: color .15s, background .15s; }
.theme .nm small + .fav { margin-left: 4px; }
.theme .nm .fav .ic { width: 16px; height: 16px; } .theme .nm .fav:hover { color: var(--p-text); background: var(--p-hover); } .theme .nm .fav.on { color: #f5c542; }
.theme .tick { position: absolute; top: 10px; right: 10px; width: 24px; height: 24px; border-radius: 50%; background: var(--p-accent); color: var(--p-on-accent); display: grid; place-items: center; box-shadow: 0 4px 12px rgba(0,0,0,.35); }
.theme .tick .ic { width: 13px; height: 13px; }
.theme .acts { position: absolute; top: 8px; left: 8px; display: none; gap: 4px; z-index: 2; }
.theme:hover .acts { display: flex; }
.theme .acts span { width: 28px; height: 28px; border-radius: 8px; background: rgba(0,0,0,.6); backdrop-filter: blur(6px); color: #fff; display: grid; place-items: center; }
.theme .acts span:hover { background: #000; } .theme .acts .ic { width: 14px; height: 14px; }
.animbadge { position: absolute; z-index: 3; right: 8px; top: 8px; display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px 3px 7px; border-radius: 99px; font-size: 10.5px; font-weight: 700; color: #fff; background: rgba(0,0,0,.5); backdrop-filter: blur(8px); }
.newtheme { border: 2px dashed var(--p-line2); background: transparent; border-radius: 14px; aspect-ratio: 16 / 10; color: var(--p-sub); font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 8px; transition: border-color .2s, color .2s; }
.newtheme:hover { color: var(--p-text); border-color: var(--p-accent); }

/* ---------- effects ---------- */
.fxgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; }
.fxtile { display: flex; flex-direction: column; gap: 8px; padding: 0; border: 0; background: transparent; text-align: left; font-weight: 650; font-size: 13px; }
.fxprev { display: block; width: 100%; aspect-ratio: 16 / 10; height: auto; border-radius: 12px; background: radial-gradient(120% 90% at 50% 0%, color-mix(in srgb, var(--p-accent) 18%, #0b0d14), #06070b); box-shadow: 0 0 0 1px var(--p-line); transition: transform .2s, box-shadow .2s; }
.fxprev.off { display: grid; place-items: center; color: var(--p-sub); background: var(--p-input); }
.fxprev.off .ic { width: 26px; height: 26px; }
.fxtile:hover .fxprev { transform: translateY(-2px); box-shadow: 0 0 0 1px var(--p-line2), 0 10px 26px rgba(0,0,0,.35); }
.fxtile.on .fxprev { box-shadow: 0 0 0 2px var(--p-accent); }
.fxname { padding: 0 2px; }

/* ---------- community ---------- */
.ggrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 18px; }
.gcard { border-radius: 18px; overflow: hidden; background: var(--p-card); border: 1px solid var(--p-line); display: flex; flex-direction: column; transition: transform .2s, box-shadow .2s; }
.gcard:hover { transform: translateY(-3px); box-shadow: 0 16px 40px rgba(0,0,0,.4); }
.gshot { position: relative; aspect-ratio: 16 / 10; background: var(--p-input); overflow: hidden; }
.gshot img { width: 100%; height: 100%; object-fit: cover; display: block; }
.gshot .mock { border-radius: 0; }
.gtype-art { position: absolute; inset: 0; display: grid; place-items: center; color: var(--p-accent); background: radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--p-accent) 22%, transparent), transparent 70%); }
.gtype-art .ic { width: 44px; height: 44px; }
.gbody { padding: 14px 16px 14px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
.gtop { display: flex; align-items: center; justify-content: space-between; }
.chip-type { font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .08em; padding: 2px 8px; border-radius: 99px; background: color-mix(in srgb, var(--p-accent) 16%, transparent); color: var(--p-accent); }
.chip-type.t-visualizer { background: color-mix(in srgb, #3ddc84 16%, transparent); color: #6ee7a8; }
.chip-type.t-3d { background: color-mix(in srgb, #7aa2ff 18%, transparent); color: #a9c1ff; }
.vzgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 14px; margin: 10px 0 22px; }
.vzgrid.small { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.vzcard { background: var(--p-card); border: 1px solid var(--p-line); border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; }
.vzcard.on { border-color: var(--p-accent); box-shadow: 0 0 0 1px var(--p-accent); }
.vzshot { all: unset; display: block; cursor: pointer; aspect-ratio: 16 / 9; background: var(--p-bg); position: relative; overflow: hidden; }
.vzshot:focus-visible { outline: 2px solid var(--p-accent); outline-offset: -2px; }
.vzc { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.vzbody { padding: 12px 14px 14px; display: flex; flex-direction: column; gap: 3px; flex: 1; }
.vzname { font-weight: 750; display: flex; gap: 8px; align-items: center; }
.vzdesc { color: var(--p-sub); font-size: 12.5px; flex: 1; }
.vzbtns { display: flex; gap: 6px; margin-top: 10px; flex-wrap: wrap; }
.btn.sm { height: 30px; padding: 0 12px; font-size: 12.5px; }
.btn.on { box-shadow: inset 0 0 0 1.5px var(--p-accent); }
.vzpick { all: unset; cursor: pointer; border-radius: 12px; overflow: hidden; background: var(--p-card); border: 1px solid var(--p-line); display: flex; flex-direction: column; }
.vzpick b { padding: 8px 10px; font-size: 12.5px; }
.vzpick.on { border-color: var(--p-accent); box-shadow: 0 0 0 1px var(--p-accent); }
.stchips { display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 14px; }
.stchip { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 7px; height: 32px; padding: 0 13px; border-radius: 99px; font-size: 13px; font-weight: 650; background: color-mix(in srgb, var(--p-text) 7%, transparent); }
.stchip:hover { background: color-mix(in srgb, var(--p-text) 12%, transparent); }
.stchip.on { background: var(--p-text); color: var(--p-bg); }
.stchip:focus-visible { outline: 2px solid var(--p-accent); outline-offset: 2px; }
.stchip i { width: 8px; height: 8px; border-radius: 50%; }
.t4grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; padding: 14px; }
.t4slot { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.t4slot b { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 6px; }
.t4slot small { font-size: 12px; color: var(--p-sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.t4cover { position: relative; aspect-ratio: 1; border-radius: 9px; background: var(--p-card) center / cover; box-shadow: 0 6px 16px rgba(0,0,0,.3); }
.t4cover span, .t4slot.empty span { position: absolute; left: 8px; top: 6px; font-weight: 900; font-size: 20px; color: #fff; text-shadow: 0 2px 10px rgba(0,0,0,.6); }
.t4slot.empty { position: relative; aspect-ratio: 1; border-radius: 9px; border: 1.5px dashed var(--p-line); display: grid; place-items: center; color: var(--p-sub); }
.t4slot.empty span { color: var(--p-sub); text-shadow: none; }
.t4btns { display: flex; gap: 2px; margin-top: 4px; }
.t4btns .iconbtn { width: 28px; height: 28px; }
.t4btns .iconbtn svg { width: 14px; height: 14px; }
@media (max-width: 700px) { .t4grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.vzstat { display: flex; gap: 12px; align-items: flex-start; padding: 4px 2px; }
.vzstat i { width: 10px; height: 10px; border-radius: 50%; background: var(--p-sub); margin-top: 6px; flex: none; }
.vzstat.live i { background: #3ddc84; box-shadow: 0 0 10px #3ddc84; }
.vzstat p { margin: 3px 0 0; color: var(--p-sub); font-size: 13px; line-height: 1.45; }
.vzedit { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 16px; align-items: start; margin-top: 6px; }
.vzleft { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.vzleft select { align-self: flex-start; }
.vz-code { min-height: 480px; width: 100%; resize: vertical; white-space: pre; overflow-wrap: normal; overflow-x: auto; tab-size: 2; }
.vzprevwrap { position: relative; aspect-ratio: 16 / 9; border-radius: 12px; overflow: hidden; background: var(--p-bg); border: 1px solid var(--p-line); }
.vzprevwrap canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.vzout { max-height: 150px; }
@media (max-width: 900px) { .vzedit { grid-template-columns: minmax(0, 1fr); } }
.chip-type.t-snippet { background: color-mix(in srgb, #5ab0ff 16%, transparent); color: #7cc0ff; } .chip-type.t-extension { background: color-mix(in srgb, #ff9f5a 16%, transparent); color: #ffb27a; }
.gstars { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; color: var(--p-sub); font-weight: 600; } .gstars .ic { color: #f5c542; }
.gname { font-weight: 800; font-size: 15px; letter-spacing: -.01em; }
.gdesc { color: var(--p-sub); font-size: 12.5px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 2.9em; }
.gfoot { display: flex; align-items: center; gap: 6px; margin-top: auto; padding-top: 6px; }
.gauthor { display: inline-flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 600; color: var(--p-sub); min-width: 0; }
.gauthor img { width: 22px; height: 22px; border-radius: 50%; flex: none; object-fit: cover; }
.gauthor span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gskel, .skeleton .gshot { background: linear-gradient(90deg, var(--p-input), var(--p-hover), var(--p-input)); background-size: 200% 100%; animation: shimmer 1.3s infinite; border-radius: 8px; }
.gskel { height: 80px; }
@keyframes shimmer { to { background-position: -200% 0; } }

/* ---------- studio ---------- */
.studio { display: grid; grid-template-columns: 1fr 300px; gap: 24px; margin-top: 18px; }
.studio-form { display: flex; flex-direction: column; gap: 14px; }
.studio-form label { display: flex; flex-direction: column; gap: 6px; font-size: 12.5px; font-weight: 700; color: var(--p-sub); }
.studio-form label > input, .studio-form label > select, .studio-form label > textarea { color: var(--p-text); font-weight: 400; }
.studio-side { display: flex; flex-direction: column; gap: 10px; }
.studio-prev { border-radius: 16px; padding: 12px; background: var(--p-card); border: 1px solid var(--p-line); display: flex; flex-direction: column; gap: 10px; margin-bottom: 6px; }
.studio-prev b { font-size: 15px; padding: 0 2px 2px; }
.studio-prev.icon-prev { align-items: center; padding: 26px 12px; color: var(--p-accent); } .studio-prev.icon-prev .ic { width: 46px; height: 46px; }
.steps { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px; }
.step { display: flex; gap: 12px; padding: 16px; border-radius: 16px; background: var(--p-card); border: 1px solid var(--p-line); }
.step .num { width: 28px; height: 28px; border-radius: 50%; flex: none; display: grid; place-items: center; font-weight: 800; font-size: 13px; color: var(--p-on-accent); background: linear-gradient(135deg, var(--p-accent), var(--p-accent2)); }
.step b { display: block; margin-bottom: 4px; } .step p { margin: 0 0 10px; color: var(--p-sub); font-size: 12.5px; }

/* ---------- extensions / stats ---------- */
.ext { background: var(--p-card); border: 1px solid var(--p-line); border-radius: 18px; margin-bottom: 12px; overflow: hidden; transition: border-color .2s; }
.ext.on { border-color: color-mix(in srgb, var(--p-accent) 35%, var(--p-line)); }
.exthead { display: flex; align-items: center; gap: 14px; padding: 16px 18px; }
.exticon { width: 42px; height: 42px; padding: 10px; border-radius: 12px; flex: none; color: var(--p-accent); background: color-mix(in srgb, var(--p-accent) 13%, transparent); }
.ext.on .exticon { color: var(--p-on-accent); background: linear-gradient(135deg, var(--p-accent), var(--p-accent2)); }
.exthead .lbl { flex: 1; } .exthead .t { font-weight: 750; font-size: 14.5px; } .exthead .d { color: var(--p-sub); font-size: 12.5px; }
.extbody { padding: 4px 18px 16px; border-top: 1px solid var(--p-line); }
.extbody > .seg { margin: 14px 0 4px; }
.tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 14px 0; }
.tile { background: var(--p-input); border-radius: 14px; padding: 12px 14px; color: var(--p-sub); font-size: 12px; }
.tile b { display: block; color: var(--p-text); font-size: 24px; letter-spacing: -.02em; }
.extbody .sub { font-size: 13px; color: var(--p-sub); font-weight: 600; margin: 16px 0 6px; }
.barrow { display: grid; grid-template-columns: 34% 1fr 30px; gap: 10px; align-items: center; padding: 4px 0; font-size: 12.5px; }
.barrow .bn { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
.bb { height: 8px; background: var(--p-input); border-radius: 9px; overflow: hidden; } .bb i { display: block; height: 100%; background: linear-gradient(90deg, var(--p-accent), var(--p-accent2)); border-radius: 9px; }
.bc { color: var(--p-sub); font-size: 12px; text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.songrow { display: flex; align-items: center; gap: 10px; padding: 5px 0; }
.songrow img { width: 36px; height: 36px; border-radius: 7px; object-fit: cover; }
.songrow .st { flex: 1; min-width: 0; display: flex; flex-direction: column; font-size: 12.5px; }
.songrow .st b, .songrow .st span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .songrow .st span { color: var(--p-sub); }

/* ---------- overlays ---------- */
.toast { position: fixed; z-index: 2147483600; left: 50%; bottom: 110px; transform: translate(-50%, 16px); opacity: 0; padding: 11px 18px; border-radius: 14px; background: color-mix(in srgb, var(--p-text) 96%, transparent); color: var(--p-elev); font-weight: 700; font-size: 13.5px; box-shadow: 0 14px 40px rgba(0,0,0,.45); transition: .28s cubic-bezier(.2,.9,.25,1); pointer-events: none; }
.toast.show { opacity: 1; transform: translate(-50%, 0); }
.nptoast { position: fixed; z-index: 2147483400; left: 18px; bottom: 104px; display: flex; align-items: center; gap: 12px; padding: 10px 18px 10px 10px; max-width: 380px;
  background: color-mix(in srgb, var(--p-elev) 88%, transparent); backdrop-filter: blur(18px); border: 1px solid var(--p-line2); border-radius: 18px; box-shadow: 0 16px 40px rgba(0,0,0,.4);
  transform: translateY(20px) scale(.96); opacity: 0; pointer-events: none; transition: .35s cubic-bezier(.2,.85,.2,1); }
.nptoast.show { transform: none; opacity: 1; }
.nptoast img { width: 54px; height: 54px; border-radius: 10px; object-fit: cover; }
.nptoast .npm { display: flex; flex-direction: column; min-width: 0; }
.nptoast small { color: var(--p-accent); font-weight: 800; font-size: 10.5px; text-transform: uppercase; letter-spacing: .1em; }
.nptoast b, .nptoast span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .nptoast span { color: var(--p-sub); font-size: 12.5px; }
.pick-box { position: fixed; z-index: 2147483500; pointer-events: none; border: 2px solid var(--p-accent); background: color-mix(in srgb, var(--p-accent) 16%, transparent); border-radius: 8px; transition: all .06s; }
.pick-tip { position: fixed; z-index: 2147483501; left: 50%; top: 16px; transform: translateX(-50%); padding: 10px 16px; border-radius: 14px; background: var(--p-elev); border: 1px solid var(--p-line2); box-shadow: 0 12px 34px rgba(0,0,0,.45); pointer-events: none; font-size: 13px; }
.pick-tip code { color: var(--p-accent); font-family: ui-monospace, monospace; }
.modal { position: fixed; inset: 0; z-index: 2147483500; display: grid; place-items: center; background: rgba(0,0,0,.55); backdrop-filter: blur(6px); animation: fadeIn .2s; }
.mbox { background: var(--p-elev); border: 1px solid var(--p-line2); border-radius: 20px; padding: 18px; box-shadow: 0 30px 90px rgba(0,0,0,.6); animation: popIn .28s cubic-bezier(.2,.9,.25,1); }
.mbox img { display: block; height: min(70vh, 640px); border-radius: 12px; }
.fixbox { width: min(540px, 92vw); padding: 22px 24px; }
.fixbox .ct { font-weight: 800; font-size: 19px; margin-bottom: 4px; letter-spacing: -.01em; }
.fixbox .chip { font-family: inherit; } .fixbox .chip code { font-family: inherit; font-weight: 650; }
@keyframes fadeIn { from { opacity: 0; } } @keyframes popIn { from { opacity: 0; transform: scale(.96) translateY(6px); } }
.coach { position: fixed; z-index: 2147483300; padding: 16px 18px; border-radius: 16px; background: var(--p-elev); color: var(--p-text); border: 1px solid var(--p-line2); box-shadow: 0 18px 50px rgba(0,0,0,.5); animation: popIn .35s cubic-bezier(.2,.85,.2,1); }
.coach::before { content: ""; position: absolute; top: -7px; left: calc(var(--arrow-x, 50%) - 7px); width: 14px; height: 14px; background: var(--p-elev); border-left: 1px solid var(--p-line2); border-top: 1px solid var(--p-line2); transform: rotate(45deg); }
.coach.above::before { top: auto; bottom: -7px; transform: rotate(225deg); }
.coach .ct { font-weight: 800; font-size: 15px; margin-bottom: 4px; } .coach .cd { color: var(--p-sub); font-size: 12.5px; }
.coach .ca { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; }
@media (max-width: 900px) { .panel { grid-template-columns: 1fr; } .side { display: none; } .hero, .studio { grid-template-columns: 1fr; } main { padding: 28px 22px 50px; } }
`;

  const ZEN_CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.zen.open { -webkit-app-region: no-drag; }
.zen.oswin .close { top: 50px; }
.zen { position: fixed; inset: 0; z-index: 2147483300; display: grid; place-items: center; color: #fff; font: 15px/1.4 var(--p-font); opacity: 0; pointer-events: none; transition: opacity .45s; overflow: hidden; background: #000; }
.zen.open { opacity: 1; pointer-events: auto; }
.bg { position: absolute; inset: -15%; background-size: cover; background-position: center; filter: blur(80px) brightness(.55) saturate(1.5); transform: scale(1.1); transition: background-image 1s; animation: zdrift 30s ease-in-out infinite alternate; }
@keyframes zdrift { to { transform: scale(1.3) rotate(4deg); } }
.vignette { position: absolute; inset: 0; background: radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,.55)); }
.inner { position: relative; display: flex; align-items: center; gap: 56px; padding: 40px; max-width: 1200px; width: 100%; }
.art { width: min(46vh, 42vw); aspect-ratio: 1; border-radius: 18px; box-shadow: 0 40px 100px rgba(0,0,0,.6); object-fit: cover; background: rgba(255,255,255,.06); transition: transform .5s; }
.zen.playing .art { animation: breathe 6s ease-in-out infinite; }
@keyframes breathe { 50% { transform: scale(1.015); } }
.meta { flex: 1; min-width: 0; }
.title { font-size: clamp(28px, 4.6vw, 64px); font-weight: 800; letter-spacing: -.03em; line-height: 1.05; margin-bottom: 10px; }
.artist { font-size: clamp(16px, 1.8vw, 24px); opacity: .75; margin-bottom: 34px; }
.prog { display: flex; align-items: center; gap: 12px; font-variant-numeric: tabular-nums; font-size: 13px; opacity: .85; max-width: 520px; }
.bar { flex: 1; height: 5px; border-radius: 9px; background: rgba(255,255,255,.2); overflow: hidden; }
.fill { height: 100%; width: 0; background: #fff; border-radius: 9px; transition: width 1s linear; }
.ctrls { display: flex; align-items: center; gap: 18px; margin-top: 28px; }
.ctrls button { border: 0; background: transparent; color: #fff; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; opacity: .85; cursor: pointer; }
.ctrls button:hover { opacity: 1; background: rgba(255,255,255,.1); }
.ctrls button svg { width: 24px; height: 24px; }
.ctrls .pp { width: 64px; height: 64px; background: #fff; color: #000; opacity: 1; }
.ctrls .pp:hover { background: #fff; transform: scale(1.05); }
.ctrls .pp svg { width: 28px; height: 28px; }
.close { position: absolute; top: 22px; right: 22px; width: 40px; height: 40px; border-radius: 50%; border: 0; background: rgba(255,255,255,.1); color: #fff; display: grid; place-items: center; cursor: pointer; }
.close svg { width: 18px; height: 18px; }
.clock { position: absolute; top: 26px; left: 32px; font-size: 15px; font-weight: 700; opacity: .7; font-variant-numeric: tabular-nums; letter-spacing: .02em; }
.zfx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; opacity: .9; }
.foot { position: absolute; bottom: 22px; left: 0; right: 0; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.hint { font-size: 12px; opacity: .45; }
.styles { display: inline-flex; gap: 4px; padding: 4px; border-radius: 99px; background: rgba(255,255,255,.08); backdrop-filter: blur(12px); }
.styles button { border: 0; background: transparent; color: #fff; opacity: .7; padding: 7px 14px; border-radius: 99px; font: 600 12.5px var(--p-font); cursor: pointer; }
.footrow { display: flex; gap: 8px; align-items: center; }
.lyricsbtn { border: 0; padding: 9px 16px; border-radius: 99px; background: rgba(255,255,255,.14); color: #fff; font: 700 12.5px var(--p-font); cursor: pointer; backdrop-filter: blur(12px); }
.lyricsbtn:hover { background: rgba(255,255,255,.24); }
.styles button:hover { opacity: 1; } .styles button.on { opacity: 1; background: rgba(255,255,255,.18); }
.vinyl, .bigclock { display: none; }
.zen[data-style="vinyl"] .art { display: none; }
.zen[data-style="vinyl"] .vinyl { display: block; position: relative; width: min(50vh, 44vw); aspect-ratio: 1; flex: none; }
.disc { position: absolute; inset: 0; border-radius: 50%; display: grid; place-items: center; box-shadow: 0 40px 100px rgba(0,0,0,.65);
  background: radial-gradient(circle, transparent 31%, #111 31.5%), repeating-radial-gradient(circle, #151517 0 2px, #1d1d21 2px 4px); animation: spin 3.2s linear infinite; animation-play-state: paused; }
.disc::after { content: ""; position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(from 30deg, transparent 0 40deg, rgba(255,255,255,.09) 60deg, transparent 80deg 220deg, rgba(255,255,255,.06) 240deg, transparent 260deg); }
.zen.playing .disc { animation-play-state: running; }
.label { width: 62%; aspect-ratio: 1; border-radius: 50%; object-fit: cover; }
.hole { position: absolute; width: 3.5%; aspect-ratio: 1; border-radius: 50%; background: #0a0a0c; }
.arm { position: absolute; top: -6%; right: -14%; width: 24%; transform-origin: 66% 9%; transform: rotate(-24deg); transition: transform .8s cubic-bezier(.2,.8,.2,1); filter: drop-shadow(0 8px 12px rgba(0,0,0,.5)); }
.zen.playing .arm { transform: rotate(0deg); }
@keyframes spin { to { transform: rotate(360deg); } }
.zen[data-style="ambient"] .bg { filter: blur(26px) brightness(.62) saturate(1.3); inset: -6%; }
.zen[data-style="ambient"] .art { display: none; }
.zen[data-style="ambient"] .inner { align-self: end; padding: 0 64px 120px; max-width: none; }
.zen[data-style="ambient"] .title { font-size: clamp(36px, 6vw, 88px); }
.zen[data-style="minimal"] .art { display: none; }
.zen[data-style="minimal"] .bigclock { display: flex; flex-direction: column; align-items: center; position: absolute; top: 22%; left: 0; right: 0; }
.bigclock b { font-size: clamp(80px, 16vw, 220px); font-weight: 800; letter-spacing: -.05em; line-height: 1; font-variant-numeric: tabular-nums; }
.bigclock small { font-size: clamp(16px, 1.8vw, 24px); opacity: .7; margin-top: 8px; }
.zen[data-style="minimal"] .inner { align-self: end; justify-content: center; padding-bottom: 110px; text-align: center; }
.zen[data-style="minimal"] .title { font-size: clamp(20px, 2.4vw, 32px); margin-bottom: 4px; }
.zen[data-style="minimal"] .artist { margin-bottom: 16px; }
.zen[data-style="minimal"] .prog, .zen[data-style="minimal"] .ctrls { margin-left: auto; margin-right: auto; justify-content: center; }
@media (max-aspect-ratio: 1/1) { .inner { flex-direction: column; text-align: center; gap: 28px; } .prog, .ctrls { margin-left: auto; margin-right: auto; justify-content: center; } }
`;

  /* ================================================================
   * UI
   * ================================================================ */
  let uiHost, ui, panel, scrim, fab, mainEl, navEl, pageTop, toastEl, activeTab = 'home';
  const TAB_GROUPS = [
    ['', [['home', 'Home'], ['insights', 'Insights', 'NEW']]],
    ['Look', [['themes', 'Themes'], ['visualizer', 'Visualizer', 'NEW'], ['effects', 'Effects'], ['colors', 'Colors'], ['background', 'Background'], ['layout', 'Layout'], ['profile', 'Profile', 'NEW']]],
    ['Community', [['community', 'Browse'], ['create', 'Create'], ['myext', 'My extensions', 'NEW']]],
    ['Tweak', [['automations', 'Automations', 'NEW'], ['hide', 'Hide elements'], ['snippets', 'Snippets'], ['css', 'Custom CSS']]],
    ['More', [['discord', 'Discord status', 'NEW'], ['extensions', 'Extensions'], ['extras', 'Extras'], ['backup', 'Backup']]],
  ];
  const TABS = TAB_GROUPS.flatMap((g) => g[1]);

  function uiVars(p) {
    const font = '"SpotifyMixUI", "CircularSp", "CircularSpUI", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';
    const elev = p.elevated;
    return {
      '--p-font': font, '--p-bg': p.bg, '--p-elev': elev, '--p-text': p.text, '--p-sub': p.subtext,
      '--p-accent': p.accent, '--p-accent2': p.accent2, '--p-on-accent': p.onAccent,
      '--p-card': mix(elev, p.text, 0.04), '--p-input': mix(elev, p.text, 0.06), '--p-hover': mix(elev, p.text, 0.09),
      '--p-line': mix(elev, p.text, 0.1), '--p-line2': mix(elev, p.text, 0.2),
    };
  }
  function paintUiVars(p) {
    const vars = uiVars(p);
    for (const host of [uiHost, zenHost, lyr.host, vz.host]) if (host) for (const [k, v] of Object.entries(vars)) host.style.setProperty(k, v);
  }

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  function buildUI() {
    uiHost = h('div', { id: 'prism-ui' });
    ui = uiHost.attachShadow({ mode: 'open' });
    ui.append(h('style', null, UI_CSS));
    const root = h('div', { class: 'root' });
    fab = h('button', { class: 'fab', title: `Mxdify — themes & effects (${MOD}P)`, 'aria-label': 'Open Mxdify', onClick: () => togglePanel() }, icon('logo'), h('span', null, 'Customize'));
    scrim = h('div', { class: 'scrim', onClick: () => togglePanel(false) });
    navEl = h('nav');
    mainEl = h('main');
    smoothWheel(mainEl);
    panel = h('div', { class: 'panel', role: 'dialog', 'aria-label': 'Mxdify' },
      h('aside', { class: 'side' },
        h('div', { class: 'brand' }, h('span', { class: 'mark full', html: LOGO_SVG('mxb') }), h('span', { class: 'bt' }, 'Mxdify', h('small', null, 'Make Spotify yours'))),
        h('button', { class: 'sidesearch', title: 'Search themes, scenes, settings and actions', onClick: () => openPalette() }, icon('search', 'ic sm'), h('span', null, 'Search'), h('kbd', null, MOD + 'K')),
        navEl,
        h('div', { class: 'sidefoot' },
          h('button', { class: 'btn wide', title: `Click anything in Spotify that looks wrong — Mxdify finds the cause (${MOD}F)`, onClick: () => startPicker('fix') }, icon('target', 'ic sm'), 'Fix something'),
          h('span', { class: 'ver' }, 'Mxdify ' + VERSION_LABEL + ' · ' + MOD + 'P'))),
      h('div', { class: 'mainwrap' },
        pageTop = h('header', { class: 'ptop' }),
        h('div', { class: 'winbtns' },
          h('button', { class: 'iconbtn', title: 'Open as a page inside Spotify', onClick: () => setUiMode('page') }, icon('dock')),
          h('button', { class: 'iconbtn', title: 'Close (Esc)', onClick: () => togglePanel(false) }, icon('close'))),
        mainEl));
    mainEl.addEventListener('scroll', () => pageTop.classList.toggle('scrolled', mainEl.scrollTop > 8), { passive: true });
    toastEl = h('div', { class: 'toast' });
    npEl = h('div', { class: 'nptoast' });
    root.append(fab, scrim, panel, toastEl, npEl);
    ui.append(root);
    document.body.appendChild(uiHost);
    renderNav();
    updateFab();
  }

  let npEl;
  function showNowPlaying(tr) {
    if (!npEl || !tr || !tr.title) return;
    npEl.replaceChildren(tr.cover ? h('img', { src: hiRes(tr.cover), alt: '' }) : '', h('div', { class: 'npm' }, h('small', null, 'Now playing'), h('b', null, tr.title), h('span', null, tr.artist)));
    npEl.classList.add('show');
    clearTimeout(showNowPlaying.t);
    showNowPlaying.t = setTimeout(() => npEl.classList.remove('show'), 4200);
  }
  /* Launcher: a native-looking button in Spotify's top bar (next to the bell / avatar).
     Falls back to a small floating button only if the top bar can't be found. */
  let topBtn = null;
  const bootAt = Date.now();
  function findTopbarAnchor() {
    const sels = ['[data-testid="user-widget-link"]', 'button[aria-label="What\'s New"]', 'button[aria-label="What’s New"]', '[data-testid="whats-new-feed-button"]',
      'button[aria-label="Friend Activity"]', '[data-testid="friend-activity-button"]', '.Root__globalNav button[aria-label*="profile" i]', '#global-nav-bar button[aria-label*="profile" i]'];
    for (const sel of sels) for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (r.width && r.top < 90) return el;
    }
    return null;
  }
  function ensureTopButton() {
    if (!(S.fab.show && S.fab.position === 'auto')) { if (topBtn) topBtn.remove(); return false; }
    if (topBtn && topBtn.isConnected && topBtn.getBoundingClientRect().width) return true;
    const anchor = findTopbarAnchor();
    if (!anchor) return false;
    let target = anchor;
    while (target.parentElement && target.parentElement.children.length === 1 && target.parentElement !== document.body) target = target.parentElement;
    if (!topBtn) {
      topBtn = document.createElement('button');
      topBtn.id = 'prism-topbtn';
      topBtn.type = 'button';
      topBtn.setAttribute('aria-label', 'Mxdify — themes & effects');
      topBtn.title = `Mxdify — themes & effects (${MOD}P)`;
      topBtn.innerHTML = ICONS.logo + '<span>Customize</span>';
      topBtn.addEventListener('click', (e) => { e.stopPropagation(); togglePanel(); });
    }
    target.parentElement.insertBefore(topBtn, target);
    return true;
  }
  let lastBadge = null, coachEl = null;
  /** One-time hint that points at the launcher so people know where Mxdify lives. */
  function showCoach(target) {
    if (S.onboarded || !target || !ui || panel.classList.contains('open')) { if (coachEl && (S.onboarded || !target)) coachEl.remove(), (coachEl = null); return; }
    const r = target.getBoundingClientRect();
    if (!r.width) return;
    if (!coachEl) {
      const done = () => { S.onboarded = true; save(); coachEl && coachEl.remove(); coachEl = null; topBtn && topBtn.classList.remove('prism-pulse'); };
      coachEl = h('div', { class: 'coach', role: 'dialog' },
        h('div', { class: 'ct' }, 'Customize Spotify here'),
        h('div', { class: 'cd' }, 'Themes, animated effects, backgrounds and extensions — all in Mxdify. Shortcut: ', h('kbd', null, MOD + 'P')),
        h('div', { class: 'ca' }, h('button', { class: 'btn', onClick: done }, 'Got it'), h('button', { class: 'btn primary', onClick: () => { done(); togglePanel(true); } }, 'Open Mxdify')));
      ui.querySelector('.root').append(coachEl);
      topBtn && topBtn.classList.add('prism-pulse');
    }
    const w = 300;
    const left = Math.min(window.innerWidth - w - 12, Math.max(12, r.left + r.width / 2 - w / 2));
    const below = r.top < window.innerHeight / 2;
    Object.assign(coachEl.style, { left: left + 'px', top: below ? r.bottom + 12 + 'px' : '', bottom: below ? '' : window.innerHeight - r.top + 12 + 'px', width: w + 'px' });
    coachEl.style.setProperty('--arrow-x', Math.round(r.left + r.width / 2 - left) + 'px');
    coachEl.classList.toggle('above', !below);
  }
  function updateFab() {
    if (!fab) return;
    const inTop = ensureTopButton();
    const floating = S.fab.show && (S.fab.position !== 'auto' || (!inTop && Date.now() - bootAt > 8000));
    fab.className = 'fab ' + (S.fab.position === 'auto' ? 'bottom-right' : S.fab.position);
    fab.style.display = floating ? '' : 'none';
    let badge = '';
    if (state.pomo) badge = Math.max(0, Math.ceil((state.pomo.endAt - Date.now()) / 60000)) + 'm';
    else if (state.sleep) badge = state.sleep.endAt ? Math.max(0, Math.ceil((state.sleep.endAt - Date.now()) / 60000)) + 'm' : 'zz';
    if (topBtn) { if (badge) topBtn.setAttribute('data-badge', badge); else topBtn.removeAttribute('data-badge'); }
    showCoach(inTop ? topBtn : floating ? fab : null);
    if (badge !== lastBadge) {
      lastBadge = badge;
      fab.querySelector('.badge')?.remove();
      if (badge) fab.append(h('span', { class: 'badge' }, badge));
    }
  }

  /* Self-healing layout scan (runs every couple of seconds):
     1) big inline-colored header blocks in the main view get re-tinted to match the theme;
     2) in glass mode, large layers that still paint a solid fill over a panel are made transparent,
        so the backdrop and "behind" effects actually show through. */
  const alphaOf = (c) => {
    c = String(c || '').trim();
    if (!c || c === 'transparent') return 0;
    const slash = c.match(/\/\s*([\d.]+%?)\s*\)$/);
    if (slash) return slash[1].endsWith('%') ? parseFloat(slash[1]) / 100 : parseFloat(slash[1]);
    const m = c.match(/^rgba?\(([^)]+)\)$/);
    if (m) { const parts = m[1].split(',').map((x) => x.trim()); return parts.length > 3 ? parseFloat(parts[3]) : 1; }
    return 1;
  };
  const glassOn = () => S.background.type !== 'none' || fxBack(); // any mode where Spotify's big layers must be cleared
  function scanLayout() {
    const mainView = mainArea();
    // Header blocks: full-width, header-height, with a literal inline color (Spotify computes these per playlist/album).
    const isHeader = (el, mr) => {
      const st = el.getAttribute('style') || '';
      if (el.tagName === 'IMG' || /url\(/.test(st) || !/background(-color)?\s*:\s*(rgb|#|hsl)/i.test(st)) return false;
      const r = el.getBoundingClientRect();
      return r.width >= mr.width * 0.8 && r.height >= 120 && r.height <= mr.height * 0.7;
    };
    document.querySelectorAll('[data-prism-header]').forEach((el) => { if (!mainView || S.headers === 'keep' || !isHeader(el, mainView.getBoundingClientRect())) el.removeAttribute('data-prism-header'); });
    if (mainView && S.headers !== 'keep') {
      const mr = mainView.getBoundingClientRect();
      mainView.querySelectorAll('[style*="background"]').forEach((el) => { if (!el.hasAttribute('data-prism-header') && isHeader(el, mr)) el.setAttribute('data-prism-header', ''); });
    }
    if (!glassOn()) {
      document.querySelectorAll('[data-prism-clear]').forEach((el) => el.removeAttribute('data-prism-clear'));
      return;
    }
    const mark = (el) => {
      if (el.hasAttribute('data-prism-clear') || el.hasAttribute('data-prism-header') || el.id === 'prism-fx' || el.id === 'prism-backdrop') return;
      const cs = getComputedStyle(el);
      const grad = /gradient\(/.test(cs.backgroundImage);
      if (alphaOf(cs.backgroundColor) > 0.01 || grad) el.setAttribute('data-prism-clear', grad ? 'g' : '');
    };
    for (const panel of panelEls()) {
      const pr = panel.getBoundingClientRect();
      if (pr.width < 60 || pr.height < 60) continue;
      const big = pr.width * pr.height * 0.45;
      for (const [fx_, fy] of [[0.5, 0.5], [0.5, 0.88], [0.2, 0.3], [0.8, 0.3], [0.5, 0.12]]) {
        let el = document.elementFromPoint(pr.left + pr.width * fx_, pr.top + pr.height * fy);
        if (!el || !panel.contains(el)) continue;
        for (; el && el !== panel; el = el.parentElement) {
          if (/^(IMG|VIDEO|CANVAS|svg|path)$/i.test(el.tagName)) continue;
          const r = el.getBoundingClientRect();
          if (r.width * r.height >= big) mark(el);
        }
      }
      // wrappers between <body> and the panels
      for (let w = panel.parentElement; w && w !== document.body; w = w.parentElement) mark(w);
    }
  }

  /** Plain-text report of how Mxdify sees this Spotify build — paste it to whoever is helping you. */
  function diagnose() {
    const n = (sel) => { try { return document.querySelectorAll(sel).length; } catch { return 'err'; } };
    const lines = [`Mxdify ${VERSION} diagnostics — ${new Date().toISOString()}`, `UA: ${navigator.userAgent}`, `Window: ${innerWidth}x${innerHeight} @${devicePixelRatio}x`, ''];
    lines.push('Layout:', ...['.Root__top-container', '.Root__globalNav', '#global-nav-bar', '.Root__nav-bar', '#Desktop_LeftSidebar_Id', '.Root__main-view', '#main-view', '.Root__right-sidebar', '.Root__now-playing-bar', '.encore-dark-theme', '.encore-base-set', '.encore-bright-accent-set', '.encore-inverted-light-set'].map((s) => `  ${s}: ${n(s)}`));
    lines.push('Test ids:', ...['now-playing-bar', 'now-playing-widget', 'cover-art-image', 'context-item-info-title', 'context-item-info-subtitles', 'control-button-playpause', 'control-button-skip-forward', 'playback-position', 'playback-duration', 'progress-bar', 'user-widget-link', 'home-page'].map((t) => `  ${t}: ${n(`[data-testid="${t}"]`)}`));
    lines.push(`Top-bar button: ${topBtn && topBtn.isConnected ? 'in top bar' : 'not placed'} (anchor ${findTopbarAnchor() ? 'found' : 'missing'})`);
    lines.push(`Theme: ${activeTheme().id}  lookFrom: ${S.lookFrom}  glass: ${glassOn()}  headers: ${S.headers}`);
    lines.push(`Effect: ${curFx()}${curFx() !== S.effect.type ? ' (matched to music)' : ''} layer=${fxLayer()} canvas=${fx.canvas && fx.canvas.isConnected ? `${fx.canvas.width}x${fx.canvas.height} z=${fx.canvas.style.zIndex}` : 'none'} running=${!!fx.raf} particles=${fx.parts.length}`);
    lines.push(`Panels found: ${panelEls().length}  in-panel effect layers: ${mirrors.size}`);
    lines.push(`Recolored green bits: ${n('[data-prism-recolor]')}`);
    lines.push(`Cleared layers: ${n('[data-prism-clear]')}  re-tinted headers: ${n('[data-prism-header]')}`);
    const mv = mainArea();
    if (mv) {
      const r = mv.getBoundingClientRect();
      lines.push('Paint stack at main-view centre (top → bottom):');
      let el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      for (let i = 0; el && i < 24; el = el.parentElement, i++) {
        const cs = getComputedStyle(el);
        const cls = [...el.classList].slice(0, 3).join('.');
        const tid = el.getAttribute('data-testid');
        lines.push(`  ${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls ? '.' + cls : ''}${tid ? `[${tid}]` : ''}  bg=${cs.backgroundColor}${cs.backgroundImage !== 'none' ? ' +image' : ''}${el.hasAttribute('data-prism-clear') ? ' (cleared)' : ''}`);
      }
    }
    const ms = navigator.mediaSession && navigator.mediaSession.metadata;
    lines.push('', `Media session: ${ms ? JSON.stringify({ title: ms.title, artist: ms.artist, art: (ms.artwork || []).map((a) => (a.sizes || '?') + ' ' + String(a.src).slice(0, 90)) }) : 'none'} state=${navigator.mediaSession && navigator.mediaSession.playbackState}`);
    lines.push(`Cover used: ${String(state.track.cover).slice(0, 120)} (sharp version: ${upgradable(state.track.cover) ? 'yes' : 'no'})`);
    {
      const bar = $first('[data-testid="now-playing-bar"]', '.Root__now-playing-bar', 'footer');
      const wid = $first('[data-testid="now-playing-widget"]', '[aria-label^="Now playing" i]');
      lines.push(`Cover sources: bar=${bar ? (bar.getAttribute('data-testid') || bar.className || bar.tagName).toString().slice(0, 40) : 'none'} widget=${wid ? 'yes' : 'no'} link=${trackLink() || 'none'} cache=${coverCache.size} lookups failed=${coverFails}${coverLastErr ? ' last error: ' + coverLastErr : ''}`);
      [...(bar ? bar.querySelectorAll('img') : [])].slice(0, 4).forEach((im, i) => lines.push(`  bar img ${i}: ${im.naturalWidth}x${im.naturalHeight} src=${String(im.currentSrc || im.src).slice(0, 100)}${im.getAttribute('srcset') ? ' srcset=yes' : ''}`));
    }
    lines.push(`Cover lookup: song=${trackIdOf(trackLink()) || 'not found'} cached=${coverCache.size} failures=${coverFails}`);
    for (const im of document.querySelectorAll('[data-testid="now-playing-widget"] img')) lines.push(`Player cover: src=${String(im.currentSrc || im.src).slice(0, 110)} srcset=${(im.getAttribute('srcset') || '').slice(0, 160)} natural=${im.naturalWidth}px`);
    lines.push(`Window title: ${document.title}`);
    const w = $first('[data-testid="now-playing-widget"]', '[aria-label^="Now playing" i]');
    lines.push(`Widget: ${w ? (w.getAttribute('aria-label') || '(no label)') + ' · links=' + w.querySelectorAll('a').length : 'not found'}`);
    lines.push('Now playing: ' + JSON.stringify(readNowPlaying()));
    lines.push('Position source: ' + JSON.stringify(readPosition()) + `  lyrics button: ${lyrBtn && lyrBtn.isConnected ? 'placed' : 'not placed'}`);
    lines.push(`Updates: ${upd.state}${upd.msg ? ' (' + upd.msg + ')' : ''} · running ${RUNNING} ${VERSION} · app ${SHELL}`);
    lines.push(`Lyrics clock: ${clk.src} · playing=${clk.playing} (reported ${state.track.playing}) · media-session position ${msPos.at ? Math.round((performance.now() - msPos.at) / 1000) + 's ago' : 'never sent'} · lyrics ${lyr.data ? lyr.data.kind + ' (' + (lyr.data.source || '') + ')' : 'not loaded'}`);
    return lines.join('\n');
  }

  /* Page mode: Mxdify opens as its own page inside Spotify, covering just the main view (like a Spicetify app),
     so your library, the now-playing panel and the player stay usable. Window mode is the floating dialog. */
  const pageMode = () => S.fab.mode !== 'window' && !!mainArea();
  let pageRO = null, pageTimer = 0;
  /** Spotify's right sidebar (Now Playing), when it sits right next to the main view. */
  function sidePanel(r) {
    const el = $first('.Root__right-sidebar', '#Desktop_PanelContainer_Id');
    if (!el) return null;
    const s = el.getBoundingClientRect();
    if (s.width < 40 || s.left < r.right - 2 || s.left - r.right > 24 || Math.abs(s.top - r.top) > 40) return null;
    return s;
  }
  const pageCovers = () => !!(panel && panel.classList.contains('open') && panel.classList.contains('pagemode'));
  /** Eased mouse-wheel scrolling for Mxdify's page (trackpads and keyboards keep their own native feel). */
  function smoothWheel(sc) {
    let target = 0, raf = 0;
    sc.addEventListener('wheel', (e) => {
      if (!S.page.smooth || REDUCED() || e.ctrlKey || e.shiftKey || e.deltaMode === 2 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      if (Math.abs(dy) < 40 && !raf) return; // small steps come from trackpads: leave them native
      for (let el = e.target; el && el !== sc; el = el.parentElement) { // something inside that scrolls on its own keeps the wheel
        if (el.scrollHeight > el.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) return;
        if (el.matches && el.matches('textarea, select, input[type=range], .vz-code')) return;
      }
      e.preventDefault();
      if (!raf) target = sc.scrollTop;
      target = Math.max(0, Math.min(sc.scrollHeight - sc.clientHeight, target + dy));
      const step = () => {
        const d = target - sc.scrollTop;
        if (Math.abs(d) < 0.6) { sc.scrollTop = target; raf = 0; return; }
        sc.scrollTop += d * 0.16;
        raf = requestAnimationFrame(step);
      };
      if (!raf) raf = requestAnimationFrame(step);
    }, { passive: false });
    sc.addEventListener('pointerdown', () => { cancelAnimationFrame(raf); raf = 0; });
  }
  function placePage() {
    const mv = mainArea();
    if (!mv || !panel) return false;
    const m = mv.getBoundingClientRect();
    if (m.width < 240 || m.height < 240) return false;
    // Wide (the default): Mxdify also covers the Now Playing sidebar while it's open, so it has room to breathe.
    const sp = S.page.wide ? sidePanel(m) : null;
    const r = sp ? { left: m.left, top: Math.min(m.top, sp.top), width: sp.right - m.left, height: Math.max(m.bottom, sp.bottom) - Math.min(m.top, sp.top) } : m;
    Object.assign(panel.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    const rads = [mv, mv.firstElementChild].filter(Boolean).map((el) => getComputedStyle(el).borderTopLeftRadius);
    const rad = rads.find((x) => x && x !== '0px');
    panel.style.setProperty('--pm-radius', rad && rad !== '0px' ? rad : '8px');
    return true;
  }
  function trackPage(on) {
    if (pageRO) { pageRO.disconnect(); pageRO = null; }
    clearInterval(pageTimer); removeEventListener('resize', placePage);
    if (!on) return;
    const mv = mainArea();
    if (window.ResizeObserver && mv) { pageRO = new ResizeObserver(() => placePage()); pageRO.observe(mv); const sp = $first('.Root__right-sidebar', '#Desktop_PanelContainer_Id'); if (sp) pageRO.observe(sp); }
    addEventListener('resize', placePage);
    pageTimer = setInterval(() => { if (!placePage()) togglePanel(false); }, 1000);
  }
  function applyUiMode() {
    const pm = pageMode();
    panel.classList.toggle('pagemode', pm);
    panel.classList.toggle('glass', pm && glassOn());
    panel.setAttribute('role', pm ? 'region' : 'dialog');
    if (!pm) for (const k of ['left', 'top', 'width', 'height']) panel.style.removeProperty(k);
    return pm;
  }
  function setUiMode(mode) {
    S.fab.mode = mode; save();
    const wasOpen = panel.classList.contains('open');
    if (wasOpen) { trackPage(false); panel.classList.remove('open'); scrim.classList.remove('open'); }
    applyUiMode();
    renderNav();
    if (wasOpen) requestAnimationFrame(() => togglePanel(true));
    toast(mode === 'page' ? 'Mxdify now opens as a page inside Spotify' : 'Mxdify now opens as a window');
  }
  function togglePanel(force) {
    const open = force ?? !panel.classList.contains('open');
    const pm = applyUiMode();
    if (open && pm && !placePage()) { panel.classList.remove('pagemode', 'glass'); for (const k of ['left', 'top', 'width', 'height']) panel.style.removeProperty(k); } // no main view yet: use the window this time
    panel.classList.toggle('open', open);
    scrim.classList.toggle('open', open && !panel.classList.contains('pagemode'));
    trackPage(open && panel.classList.contains('pagemode'));
    if (topBtn) topBtn.classList.toggle('prism-on', open);
    if (open) { renderNav(); renderTab(); if (!S.onboarded) { S.onboarded = true; save(); coachEl && coachEl.remove(); coachEl = null; topBtn && topBtn.classList.remove('prism-pulse'); } }
    else stopPreviews();
  }
  // Leaving the page: anything in Spotify that navigates (Home, Search, a library item, back/forward) closes it.
  document.addEventListener('click', (e) => {
    if (!panel || !panel.classList.contains('open') || !panel.classList.contains('pagemode')) return;
    const t = e.target;
    if (!(t instanceof Element) || t.closest('#prism-ui, #prism-topbtn, [data-testid="now-playing-bar"], .Root__now-playing-bar, footer, [role="menu"], [data-tippy-root]')) return;
    if (t.closest('a[href], [role="link"], [data-testid="home-button"], [data-testid="search-input"], [data-encore-id="listRow"], [role="row"], button[aria-label="Go back"], button[aria-label="Go forward"]')) togglePanel(false);
  }, true);
  document.addEventListener('focusin', (e) => {
    if (panel && panel.classList.contains('open') && panel.classList.contains('pagemode') && e.target instanceof Element && e.target.matches('input[data-testid="search-input"], input[role="combobox"]') && !e.target.closest('#prism-ui')) togglePanel(false);
  }, true);

  const lastInGroup = {};
  function renderPageTop() {
    if (!pageTop) return;
    const groupOf = (id) => TAB_GROUPS.find(([, tabs]) => tabs.some(([t]) => t === id));
    const cur = groupOf(activeTab) || TAB_GROUPS[0];
    if (cur[0]) lastInGroup[cur[0]] = activeTab;
    const go = (id) => {
      const order = TAB_GROUPS.flatMap(([, tabs]) => tabs.map((t) => t[0]));
      panel.style.setProperty('--dir', order.indexOf(id) < order.indexOf(activeTab) ? '-1' : '1');
      activeTab = id; stopPreviews(); renderNav(); renderTab(true);
    };
    const top = TAB_GROUPS.flatMap(([grp, tabs]) => (grp ? [[grp, tabs]] : tabs.map((t) => [t[1], [t], t[0]])));
    const isOn = ([label, tabs, single]) => (single ? activeTab === single : cur[0] === label);
    pageTop.replaceChildren(
      h('div', { class: 'pt-row' },
        h('div', { class: 'pt-brand' }, h('span', { class: 'mark full', html: LOGO_SVG('mxp') }), h('span', null, h('b', null, 'Mxdify'), h('small', null, 'Version ' + VERSION_LABEL))),
        h('div', { style: { flex: '1' } }),
        h('div', { class: 'pt-actions' },
          h('button', { class: 'pt-search', title: 'Search themes, scenes, settings and actions', onClick: () => openPalette() }, icon('search', 'ic sm'), h('span', null, 'Search'), h('kbd', null, MOD + 'K')),
          h('button', { class: 'iconbtn', title: `Click anything in Spotify that looks wrong — Mxdify finds the cause (${MOD}F)`, onClick: () => startPicker('fix') }, icon('target')),
          h('button', { class: 'iconbtn', title: 'Open as a window instead', onClick: () => setUiMode('window') }, icon('popout')),
          h('button', { class: 'iconbtn', title: 'Close (Esc)', onClick: () => togglePanel(false) }, icon('close')))),
      h('div', { class: 'pt-tabs', role: 'tablist' }, top.map((t) => h('button', { class: isOn(t) ? 'on' : '', role: 'tab', 'aria-selected': String(isOn(t)),
        onClick: () => go(t[2] || lastInGroup[t[0]] || t[1][0][0]) }, t[0], t[2] && (t[1][0][2]) && h('i', { class: 'dot' })))),
      cur[0] && cur[1].length > 1 && h('div', { class: 'pt-sub', role: 'tablist' }, cur[1].map(([id, label, badge]) =>
        h('button', { class: id === activeTab ? 'on' : '', role: 'tab', 'aria-selected': String(id === activeTab), onClick: () => go(id) }, icon(ICONS[id] ? id : 'logo', 'ic sm'), label, badge && h('span', { class: 'new' }, badge)))));
  }
  const indAt = {};
  /** A pill that glides from the last selected tab to the new one. */
  function slideInd(bar, key) {
    if (!bar) return;
    const on = bar.querySelector('button.on');
    if (!on) return;
    const ind = h('span', { class: 'ind', 'aria-hidden': 'true' });
    bar.classList.add('slid'); // positions are measured inside the bar
    bar.prepend(ind);
    const to = { x: on.offsetLeft, w: on.offsetWidth, y: on.offsetTop, h: on.offsetHeight };
    const from = indAt[key] || to;
    const put = (r) => { ind.style.transform = `translate(${r.x}px, ${r.y}px)`; ind.style.width = r.w + 'px'; ind.style.height = r.h + 'px'; };
    put(from);
    if (from !== to && !REDUCED()) {
      void ind.offsetWidth; ind.classList.add('go');
      bar.classList.add('moving'); // the label turns dark only once the pill is under it
      const done = () => bar.classList.remove('moving');
      setTimeout(done, 150); // the pill is most of the way there; the label fades dark as it lands
    }
    put(to);
    indAt[key] = to;
  }
  function renderNav() {
    renderPageTop();
    if (pageTop) { slideInd(pageTop.querySelector('.pt-tabs'), 'top'); slideInd(pageTop.querySelector('.pt-sub'), 'sub:' + (pageTop.querySelector('.pt-tabs button.on') || {}).textContent); }
    navEl.replaceChildren(...TAB_GROUPS.flatMap(([grp, tabs]) => [grp && h('div', { class: 'grp' }, grp), ...tabs.map(([id, label, badge]) =>
      h('button', { class: id === activeTab ? 'on' : '', onClick: () => { activeTab = id; stopPreviews(); renderNav(); renderTab(true); } }, icon(ICONS[id] ? id : 'logo'), label, badge && h('span', { class: 'new' }, badge)))].filter(Boolean)));
  }
  function renderTab(fresh) {
    const scroll = fresh ? 0 : mainEl.scrollTop;
    const fn = { home: tabHome, visualizer: tabVisualizer, community: tabCommunity, create: tabCreate, themes: tabThemes, colors: tabColors, effects: tabEffects, background: tabBackground, layout: tabLayout, profile: tabProfile, discord: tabDiscord, myext: tabMyExt, insights: tabInsights, automations: tabAutomations, hide: tabHide, snippets: tabSnippets, css: tabCss, extensions: tabExtensions, extras: tabExtras, backup: tabBackup }[activeTab];
    const kids = [fn()].flat(Infinity).filter((c) => c != null && c !== false && c !== true && c !== '');
    mainEl.replaceChildren(h('div', { class: fresh ? 'page' : 'page-static' }, kids));
    mainEl.scrollTop = scroll;
    for (const el of mainEl.querySelectorAll('.mk-scene[data-scene]')) { try { sharpScene(el, el.dataset.scene, JSON.parse(el.dataset.colors || 'null')); } catch {} }
  }
  const rerender = () => panel && panel.classList.contains('open') && renderTab();

  /* ---------- controls ---------- */
  const row = (title, desc, control) => h('div', { class: 'row' }, h('div', { class: 'lbl' }, h('div', { class: 't' }, title), desc && h('div', { class: 'd' }, desc)), control);
  function sw(get, set) {
    const b = h('button', { class: 'switch' + (get() ? ' on' : ''), role: 'switch', 'aria-checked': String(!!get()) });
    b.addEventListener('click', () => { const v = !get(); set(v); b.classList.toggle('on', v); b.setAttribute('aria-checked', String(v)); });
    return b;
  }
  const swPath = (path) => sw(() => getPath(path), (v) => setPath(path, v));
  function range(path, min, max, step = 1, unit = '') {
    const out = h('output', null, getPath(path) + unit);
    const inp = h('input', { type: 'range', min, max, step, value: getPath(path) });
    const fill = () => inp.style.setProperty('--pct', ((inp.value - min) / (max - min)) * 100 + '%');
    fill();
    inp.addEventListener('input', () => { fill(); out.textContent = inp.value + unit; setPath(path, Number(inp.value)); });
    return h('div', { class: 'range' }, inp, out);
  }
  const GLASS = [['clear', 'Clear', 8, 0], ['glass', 'Glass', 20, 4], ['frosted', 'Frosted', 40, 18], ['solid', 'Solid', 82, 28]];
  function seg(options, get, set) {
    const wrap = h('div', { class: 'seg' });
    const draw = () => wrap.replaceChildren(...options.map(([v, l]) => h('button', { class: get() === v ? 'on' : '', onClick: () => { set(v); draw(); } }, l)));
    draw();
    return wrap;
  }
  const segPath = (path, options, after) => seg(options, () => getPath(path), (v) => { setPath(path, v); after && after(v); });
  function select(options, get, set) {
    const s = h('select', null, options.map(([v, l]) => h('option', { value: v, selected: get() === v }, l)));
    s.addEventListener('change', () => set(s.value));
    return s;
  }
  const card = (...kids) => h('div', { class: 'card' }, ...kids);


  /* ---------- page header + Home ---------- */
  const pageHead = (title, lead, action) => h('div', { class: 'phead' }, h('div', null, h('h2', null, title), lead && h('p', { class: 'lead' }, lead)), action);
  function tabHome() {
    const t = activeTheme();
    const fxT = curFx();
    const go = (tab) => { activeTab = tab; renderNav(); renderTab(true); };
    const qa = (ic, title, sub, fn) => h('button', { class: 'qa', onClick: fn }, h('span', { class: 'qi' }, icon(ic)), h('span', null, h('b', null, title), h('small', null, sub)));
    const featured = PRESETS.filter((x) => x.look).slice(0, 4);
    return [
      updatesCard(true),
      h('div', { class: 'hero' },
        h('div', null,
          h('div', { class: 'kicker' }, 'Now wearing'),
          h('h2', null, t.name),
          h('p', { class: 'lead' }, fxT !== 'none' && EFFECTS[fxT] ? `${EFFECTS[fxT].name} · ${S.dynamic !== 'off' ? 'colors follow your music' : 'fixed colors'}` : 'No animated effect · ' + (S.dynamic !== 'off' ? 'colors follow your music' : 'fixed colors')),
          h('div', { class: 'btns' },
            h('button', { class: 'btn primary', onClick: () => go('themes') }, icon('themes', 'ic sm'), 'Change theme'),
            h('button', { class: 'btn', onClick: () => go('community') }, icon('community', 'ic sm'), 'Browse community'))),
        mockPreview(t.colors, fxT !== 'none' ? fxT : null)),
      h('h3', null, 'Quick actions'),
      h('div', { class: 'quick' },
        qa('effects', 'Effects', fxT !== 'none' && EFFECTS[fxT] ? EFFECTS[fxT].name : 'Off', () => go('effects')),
        qa('colors', 'Match my music', S.dynamic === 'album-smart' ? 'On' : 'Colors follow the album', () => { setPath('dynamic', S.dynamic === 'album-smart' ? 'off' : 'album-smart'); clearInlineAccent(); updateDynamic(true); renderTab(); }),
        qa('lyrics', '3D Lyrics', MOD + 'L', () => openLyrics()),
        qa('zen', 'Zen mode', MOD + 'Z', () => { togglePanel(false); openZen(); }),
        qa('create', 'Create & share', 'Publish to the community', () => go('create')),
        qa('target', 'Fix something', 'Click what looks wrong', () => startPicker('fix')),
        qa('profile', 'Profile makeover', 'Banner, ring and tagline', () => go('profile'))),
      h('h3', null, 'Featured'),
      h('div', { class: 'grid' }, featured.map((x) => themeCard(x, t.id))),
    ];
  }

  /* ---------- Themes tab ---------- */
  function fxPreview(type, c) {
    if (!type || type === 'none') return null;
    const col = { stars: '#ffffff', sparkles: mix(c.accent, '#ffffff', 0.3), snow: '#ffffff', petals: '#ffb7cf', rain: 'rgba(190,215,255,.65)', fireflies: '#e9ff7a', embers: '#ff8a3d', bubbles: 'rgba(205,245,255,.9)', coderain: c.accent, nebula: mix(c.accent, '#ffffff', 0.3), meteors: '#ffffff', leaves: '#ff9a3c', aurora: '#3cffb0', warp: '#ffffff', galaxy: '#fff1d6', bokeh: c.accent }[type] || '#fff';
    if (type === 'aurora') return `linear-gradient(172deg, transparent 18%, #3cffb055 34%, #38d4ff44 48%, transparent 64%)`;
    if (type === 'nebula') return `radial-gradient(40% 50% at 30% 40%, ${c.accent}55, transparent 70%), radial-gradient(35% 45% at 72% 60%, ${mix(c.accent, '#3b2bd9', 0.5)}55, transparent 70%)`;
    if (type === 'rain') return `repeating-linear-gradient(102deg, transparent 0 11px, ${col} 11px 12px, transparent 12px 23px)`;
    if (type === 'coderain') return `repeating-linear-gradient(90deg, transparent 0 9px, color-mix(in srgb, ${col} 55%, transparent) 9px 11px, transparent 11px 21px)`;
    const pts = [[12, 18], [34, 62], [58, 26], [80, 70], [90, 14], [22, 84], [68, 48], [46, 88], [8, 50], [76, 34]];
    const big = type === 'petals' || type === 'bubbles' || type === 'sparkles' ? 2.6 : type === 'fireflies' || type === 'embers' ? 2 : 1.1;
    return pts.map(([x, y], i) => `radial-gradient(circle at ${x}% ${y}%, ${col} 0 ${big * (i % 3 ? 0.8 : 1.3)}px, transparent ${big * (i % 3 ? 0.8 : 1.3) + 0.8}px)`).join(',');
  }
  function themeCard(t, current) {
    const c = t.colors;
    const fav = S.favorites.includes(t.id);
    const sceneId = t.look && t.look.background && t.look.background.type === 'scene' && SCENES[t.look.background.scene] ? t.look.background.scene : null;
    const fxType = !sceneId && t.look && t.look.effect && t.look.effect.type !== 'none' ? t.look.effect.type : null;
    const el = h('button', { class: 'theme' + (t.id === current ? ' on' : '') + (fxType ? ' anim' : '') + (sceneId ? ' scn' : ''), title: t.name,
      onMouseenter: (e) => { if (sceneId) sceneHover(e.currentTarget.querySelector('canvas.mk-live'), sceneId, c); else if (fxType) hoverPreview(e.currentTarget.querySelector('canvas.fxlive'), t); },
      onMouseleave: () => { hoverPreview(null); sceneHover(null); }, onClick: () => {
      selectTheme(t.id); renderTab();
      if (S.schedule.mode !== 'off') toast('Heads up: Theme schedule is on and may override this');
    } },
      h('div', { class: 'prev' },
        mockPreview(c, fxType, sceneId),
        fxType && h('canvas', { class: 'fxlive', 'data-fx': fxType }),
        sceneId && h('span', { class: 'animbadge' }, icon('sparkle', 'ic xs'), 'Scene'),
        fxType && h('span', { class: 'animbadge', title: (EFFECTS[fxType] || {}).name }, icon('sparkle', 'ic xs'), (EFFECTS[fxType] || {}).name || '')),
      h('div', { class: 'nm' }, h('span', { class: 'nmt' }, t.name),
        !fxType && isLight(c.bg) && h('small', null, 'light'),
        h('span', { class: 'fav' + (fav ? ' on' : ''), role: 'button', title: fav ? 'Remove from favorites' : 'Add to favorites', onClick: (e) => {
          e.stopPropagation();
          S.favorites = fav ? S.favorites.filter((f) => f !== t.id) : [...S.favorites, t.id];
          save(); renderTab();
        } }, icon(fav ? 'starFill' : 'star'))),
      t.id === current && h('span', { class: 'tick' }, icon('check')));
    if (!t.builtin) {
      el.append(h('div', { class: 'acts' },
        h('span', { title: 'Edit colors', onClick: (e) => { e.stopPropagation(); selectTheme(t.id); activeTab = 'colors'; renderNav(); renderTab(); } }, icon('edit')),
        h('span', { title: 'Delete', onClick: (e) => {
          e.stopPropagation();
          if (!confirm(`Delete “${t.name}”?`)) return;
          S.customThemes = S.customThemes.filter((x) => x.id !== t.id);
          S.favorites = S.favorites.filter((f) => f !== t.id);
          if (S.themeId === t.id) selectTheme('midnight');
          save(); apply(); renderTab(); toast(`Deleted “${t.name}”`);
        } }, icon('trash'))));
    }
    return el;
  }
  function newTheme(colors, name, look) {
    const t = { id: 'custom-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name || 'My theme', colors: { ...colors } };
    if (look) t.look = clone(look);
    S.customThemes.unshift(t);
    selectTheme(t.id);
    return t;
  }
  function tabThemes() {
    const cur = activeTheme().id;
    const favs = S.favorites.map(themeById).filter(Boolean);
    const isScene = (t) => t.look && t.look.background && t.look.background.type === 'scene';
    const scenes = PRESETS.filter(isScene);
    const animated = PRESETS.filter((t) => t.look && !isScene(t));
    const plain = PRESETS.filter((t) => !t.look);
    return [
      h('h2', null, 'Themes'),
      h('p', { class: 'lead' }, 'Scenes are full animated wallpapers behind frosted glass. Hover a card to see it move. Star the ones you love — ', h('kbd', null, MOD + 'T'), ' cycles through favorites.'),
      favs.length > 0 && [h('h3', null, 'Favorites'), h('div', { class: 'grid' }, favs.map((t) => themeCard(t, cur)))],
      h('h3', null, 'Your themes'),
      h('div', { class: 'grid' },
        h('button', { class: 'newtheme', onClick: () => { newTheme(activeTheme().colors, 'My theme', S.lookFrom ? lookOf() : null); activeTab = 'colors'; renderNav(); renderTab(); } }, '+ New theme'),
        S.customThemes.map((t) => themeCard(t, cur))),
      [['space', 'Space'], ['nature', 'Nature'], ['city', 'City and retro'], ['abstract', 'Abstract']].map(([k, label]) => {
        const list = scenes.filter((t) => (SCENES[t.look.background.scene] || {}).cat === k);
        return list.length > 0 && [h('h3', null, label), h('div', { class: 'grid' }, list.map((t) => themeCard(t, cur)))];
      }),
      animated.length > 0 && [h('h3', null, 'Particles'), h('div', { class: 'grid' }, animated.map((t) => themeCard(t, cur)))],
      h('h3', null, 'Color themes'),
      h('div', { class: 'grid' }, plain.map((t) => themeCard(t, cur))),
    ];
  }

  /* ---------- Effects tab ---------- */
  function tabEffects() {
    const E = S.effect;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tile = (id, name) => h('button', { class: 'fxtile' + (E.type === id ? ' on' : ''), onClick: () => { setPath('effect.type', id); renderTab(); } },
      id === 'none' ? h('div', { class: 'fxprev off' }, icon('off', 'ic')) : h('canvas', { class: 'fxprev', 'data-fx': id }), h('span', { class: 'fxname' }, name));
    setTimeout(startPreviews, 0);
    return [
      h('h2', null, 'Effects'),
      h('p', { class: 'lead' }, 'Animated layers that live in your Spotify. They never block clicks, and Blend keeps them glowing in the dark areas without washing over text.'),
      h('div', { class: 'fxgrid' }, tile('none', 'None'), Object.entries(EFFECTS).map(([id, e]) => tile(id, e.name))),

      reduced && h('div', { class: 'note' }, 'Your system asks for reduced motion — effects still run because you turned them on, but keep speed low if motion bothers you.'),
      E.type !== 'none' && [
        h('h3', null, 'Tune it'),
        card(
          row('Amount', null, range('effect.density', 5, 100, 1, '%')),
          row('Speed', null, range('effect.speed', 5, 100, 1, '%')),
          row('Visibility', null, range('effect.opacity', 10, 100, 1, '%')),
          row('Layer', 'Blend works on every Spotify version. Behind is experimental.', segPath('effect.layer', [['auto', 'Blend'], ['front', 'On top'], ['back', 'Behind (experimental)']])),
          row('Color', null, segPath('effect.color', [['theme', 'Natural'], ['accent', 'Accent']])),
          row('React to the mouse', 'Snow and petals swirl away from your cursor, fireflies follow it, stars shift with depth.', swPath('effect.interactive'))),
      ],
      S.lookFrom && h('div', { class: 'note' }, 'These came with the “' + (themeById(S.lookFrom) || {}).name + '” theme. Change anything and it becomes yours — it’ll stay even when you switch color themes.'),
    ];
  }

  /* ---------- Colors tab ---------- */
  function editableTheme() {
    let t = themeById(S.themeId) || activeTheme();
    if (t.builtin) {
      t = newTheme(t.colors, t.name + ' (custom)', t.look ? lookOf() : null);
      toast(`Saved as a copy: “${t.name}”`);
    }
    return t;
  }
  function randomPalette() {
    const h0 = Math.random() * 360;
    const light = Math.random() < 0.2;
    const s = 0.12 + Math.random() * 0.25;
    const base = light
      ? { frame: hsl(h0, s, 0.86), bg: hsl(h0, s, 0.97), surface: hsl(h0, s, 0.92), elevated: '#ffffff', text: hsl(h0, 0.3, 0.1), subtext: hsl(h0, 0.15, 0.38) }
      : { frame: hsl(h0, s, 0.035), bg: hsl(h0, s, 0.08), surface: hsl(h0, s, 0.14), elevated: hsl(h0, s, 0.165), text: hsl(h0, 0.2, 0.95), subtext: hsl(h0, 0.12, 0.7) };
    base.accent = fitAccent(hsl(h0 + 120 + Math.random() * 120, 0.75, 0.6), base.bg);
    base.onAccent = onColor(base.accent);
    return base;
  }
  function tabColors() {
    const t = themeById(S.themeId) || activeTheme();
    const c = t.colors;
    const setColor = (k, v) => {
      const et = editableTheme();
      et.colors[k] = v;
      save(); apply();
      return et;
    };
    const rows = COLOR_KEYS.map(([k, label, desc]) => {
      const picker = h('input', { type: 'color', value: c[k] });
      const text = h('input', { type: 'text', value: c[k], spellcheck: 'false' });
      let forked = !t.builtin;
      const commit = (v) => { const et = setColor(k, v); if (!forked) { forked = true; const b = mainEl.querySelector('.lead b'); if (b) b.textContent = et.name; } return et; };
      picker.addEventListener('input', () => { text.value = picker.value; commit(picker.value); });
      text.addEventListener('change', () => { if (validHex(text.value)) { const v = normHex(text.value); picker.value = v; commit(v); } else text.value = picker.value; });
      return row(label, desc, h('div', { class: 'swatch' }, text, picker));
    });
    const cr = (a, b, min) => { const r = contrast(a, b); return h('span', { class: 'pill ' + (r >= min ? 'ok' : 'bad') }, r.toFixed(1) + ':1'); };
    return [
      h('h2', null, 'Colors'),
      h('p', { class: 'lead' }, 'Editing ', h('b', null, t.name), t.builtin ? ' — your first change saves a copy, so built-ins stay intact.' : '.'),
      h('div', { class: 'btns' },
        h('button', { class: 'btn primary', onClick: () => { const et = editableTheme(); et.colors = randomPalette(); save(); apply(); renderTab(); } }, icon('shuffle', 'ic sm'), 'Randomize'),
        h('button', { class: 'btn', onClick: () => {
          if (!state.dyn) return toast('Play something first — no album colors yet');
          newTheme(paletteFromSeed(state.dyn.dominant, state.dyn.vibrant, false), (state.track.title || 'Album') + ' palette'); renderTab(); toast('Created a theme from the album art');
        } }, 'From current album'),
        h('button', { class: 'btn', onClick: () => {
          const et = editableTheme();
          et.colors.text = ensureContrast(et.colors.text, et.colors.bg, 7);
          et.colors.subtext = ensureContrast(et.colors.subtext, et.colors.bg, 4.5);
          et.colors.accent = ensureContrast(et.colors.accent, et.colors.bg, 3);
          et.colors.onAccent = onColor(et.colors.accent);
          save(); apply(); renderTab(); toast('Contrast fixed');
        } }, 'Auto-fix contrast'),
        !t.builtin && h('button', { class: 'btn', onClick: () => {
          const n = prompt('Theme name', t.name);
          if (n && n.trim()) { t.name = n.trim().slice(0, 40); save(); renderTab(); }
        } }, 'Rename'),
        !t.builtin && h('button', { class: 'btn', title: 'Store your current effect, background, corners and font inside this theme', onClick: () => {
          t.look = lookOf(); S.lookFrom = t.id; S.lookSaved = S.lookSaved || defaultLook(); save(); renderTab(); toast(`“${t.name}” now includes your effects & style`);
        } }, icon('sparkle', 'ic sm'), 'Save look into theme')),
      card(...rows),
      h('div', { class: 'btns', style: { alignItems: 'center' } },
        h('span', { style: { color: 'var(--p-sub)' } }, 'Readability:'),
        'Text ', cr(c.text, c.bg, 4.5), ' Secondary ', cr(c.subtext, c.bg, 4.5), ' Accent ', cr(c.accent, c.bg, 3)),
      h('h3', null, 'Dynamic color'),
      card(
        row('Follow the music', 'Recolor Spotify live from the playing album’s cover art.',
          segPath('dynamic', [['off', 'Off'], ['album-accent', 'Accent'], ['album-full', 'Full palette'], ['album-smart', 'Match my music'], ['rainbow', 'Rainbow']], () => { clearInlineAccent(); updateDynamic(true); })),
        S.dynamic === 'album-smart' && row('Also change the effect with the album', 'Off: your theme’s effect stays. On: green albums get fireflies, purple gets a nebula, and so on.', swPath('smartFx')),
        row('Recolor leftover Spotify green', 'Finds bits Spotify still paints green and shifts them to your accent.', swPath('recolorGreen')),
        row('Playlist & album headers', 'Spotify paints a gradient behind every header.', segPath('headers', [['theme', 'Match theme'], ['keep', 'Spotify'], ['off', 'Off']]))),
      S.dynamic !== 'off' && S.dynamic !== 'rainbow' && h('div', { class: 'note' }, state.dyn ? 'Live colors from: ' + (state.track.title || 'current track') : 'Waiting for album art… start playing something.'),
    ];
  }

  /* ---------- Background tab ---------- */
  function tabBackground() {
    const B = S.background;
    const url = h('input', { type: 'text', value: B.imageUrl, placeholder: 'https://… .jpg / .png / .gif', style: { width: '100%' } });
    url.addEventListener('change', () => setPath('background.imageUrl', url.value.trim()));
    return [
      h('h2', null, 'Background'),
      h('p', { class: 'lead' }, 'Put art behind the whole app. Panels turn into frosted glass so it shows through.'),
      card(row('Background', null, segPath('background.type', [['none', 'None'], ['scene', 'Animated scene'], ['visualizer', 'Visualizer'], ['album', 'Album art'], ['gradient', 'Gradient'], ['image', 'Image']], () => renderTab()))),
      B.type === 'visualizer' && [
        h('p', { class: 'lead' }, 'A visualizer that moves with your music, behind the whole app.'),
        h('div', { class: 'vzgrid small' }, vizList().map((d) => {
          const cv = h('canvas', { class: 'vzc' });
          vizMount(cv, d, 'card', { fps: 30 });
          return h('button', { class: 'vzpick' + (B.vizId === d.id ? ' on' : ''), onClick: () => { setPath('background.vizId', d.id); renderTab(); } }, h('span', { class: 'vzshot' }, cv), h('b', null, d.name));
        })),
      ],
      B.type === 'scene' && [
        scene.failed && h('div', { class: 'note' }, 'Scenes need graphics acceleration, which seems to be off in this Spotify (' + scene.err + '). Showing a gradient instead.'),
        h('div', { class: 'scgrid' }, Object.entries(SCENES).map(([id, sc]) => {
          const cv = h('canvas', { class: 'sclive' });
          return h('button', { class: 'sctile' + (B.scene === id ? ' on' : ''), onClick: () => { setPath('background.scene', id); renderTab(); },
            onMouseenter: () => sceneHover(cv, id, activeTheme().colors), onMouseleave: () => sceneHover(null) },
            sharpScene(h('div', { class: 'scimg' }, cv), id, null),
            h('div', { class: 'scname' }, h('b', null, sc.name), h('small', null, sc.desc + (sc.tex ? ' (uses your album art)' : ''))));
        })),
        card(
          row('Speed', null, range('background.sceneSpeed', 0, 100, 1, '%')),
          row('Quality', 'Lower quality saves battery.', segPath('background.sceneQuality', [['battery', 'Battery'], ['balanced', 'Balanced'], ['smooth', 'Smooth']]))),
      ],
      B.type === 'image' && h('div', { style: { margin: '12px 0' } }, url, h('div', { class: 'd', style: { color: 'var(--p-sub)', fontSize: '12px', marginTop: '6px' } }, 'Paste any image URL and press Enter.')),
      B.type !== 'none' && [
        h('h3', null, 'Backdrop'),
        card(
          B.type !== 'scene' && row('Blur', null, range('background.blur', 0, 140, 1, 'px')),
          row('Darken', null, range('background.dim', 0, 90, 1, '%')),
          row('Saturation', null, range('background.saturate', 0, 250, 5, '%'))),
        h('h3', null, 'Glass panels'),
        card(
          row('Transparency', 'How much of the backdrop shows through Spotify. Fine-tune it below.', seg(GLASS.map(([k, n]) => [k, n]), () => (GLASS.find(([, , a, b]) => a === B.panelAlpha && b === B.panelBlur) || [''])[0], (k) => { const g = GLASS.find(([id]) => id === k); setPath('background.panelAlpha', g[2]); setPath('background.panelBlur', g[3]); renderTab(); })),
          row('Panel opacity', 'Lower shows more of the backdrop.', range('background.panelAlpha', 0, 100, 1, '%')),
          row('Panel blur', 'Frost behind the panels (0 for clear glass).', range('background.panelBlur', 0, 60, 1, 'px'))),
      ],
    ];
  }

  /* ================================================================
   * Profile makeover: banner, effects, photo ring, name style and tagline on Spotify profile pages.
   * Your own page uses your settings. Other people's pages show their shared look (from a public GitHub
   * repo tagged mxdify-profile) — colors, effect and styles only, never images or text.
   * ================================================================ */
  const PROFILE_TOPIC = 'mxdify-profile';
  const PB_IMG_KEY = 'prism:pbanner:v1';
  const PCACHE_KEY = 'prism:pcache:v1';
  const RINGS = [['none', 'None'], ['glow', 'Glow'], ['spin', 'Spinning'], ['pulse', 'Pulse'], ['beat', 'Beat']];
  const NAME_STYLES = [['plain', 'Plain'], ['gradient', 'Gradient'], ['rainbow', 'Rainbow'], ['shimmer', 'Shimmer'], ['neon', 'Neon'], ['chrome', 'Chrome'], ['glow', 'Glow'], ['outline', 'Outline']];
  const SHAPES = [['circle', 'Circle'], ['squircle', 'Squircle'], ['rounded', 'Rounded square']];
  const SHAPE_RADIUS = { circle: '50%', squircle: '34%', rounded: '16%' };
  const LOOKS = [['natural', 'Natural'], ['cinematic', 'Cinematic'], ['dreamy', 'Dreamy'], ['tint', 'Theme tint'], ['duotone', 'Duotone']];
  const HEIGHTS = [['normal', 'Normal'], ['tall', 'Tall'], ['xtall', 'Extra tall']];
  const HEIGHT_PX = { tall: 400, xtall: 520 };
  const LINK_KINDS = [['website', 'Website'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['youtube', 'YouTube'], ['x', 'X'], ['twitch', 'Twitch'], ['soundcloud', 'SoundCloud'], ['discord', 'Discord'], ['github', 'GitHub']];
  const BANNERS = [['theme', 'Theme'], ['scene', 'Scene'], ['visualizer', 'Visualizer'], ['gradient', 'Gradient'], ['aurora', 'Aurora'], ['covers', 'My covers'], ['image', 'Image']];
  // Status next to your name: [key, label, dot colour]
  const STATUSES = [['none', 'No status', ''], ['focus', 'Focusing', '#4dd2ff'], ['study', 'Studying', '#ffd166'], ['gym', 'At the gym', '#ff6b6b'], ['chill', 'Chilling', '#4dffc3'],
    ['gaming', 'Gaming', '#b48cff'], ['party', 'Party mode', '#ff4fd8'], ['road', 'On the road', '#ffa94d'], ['sleep', 'Winding down', '#8fa8ff'], ['custom', 'Custom', '#e8e8ee']];
  const STATUS_FOR = [['0', 'Until I clear it'], ['1', '1 hour'], ['4', '4 hours'], ['day', 'Until tomorrow']];
  /** The status to show now, or null (none set, or it has run out). */
  function statusNow(st) {
    if (!st || !st.k || st.k === 'none') return null;
    if (st.until && Date.now() > st.until) return null;
    const def = STATUSES.find(([k]) => k === st.k);
    if (!def) return null;
    const text = String(st.text || '').trim().slice(0, 40);
    const label = st.k === 'custom' ? text : def[1];
    if (!label) return null;
    return { label, note: st.k === 'custom' ? '' : text, color: def[2] };
  }
  // Listener level: grows with all the time you've listened (level 2 at 5 h, 10 at 135 h, 20 at 415 h, 30 at 780 h).
  const LEVEL_HOURS = (lv) => 5 * Math.pow(Math.max(0, lv - 1), 1.5);
  const LEVEL_TITLES = [[30, 'Legend'], [20, 'Audiophile'], [10, 'Devotee'], [5, 'Regular'], [1, 'Listener']];
  function levelOf(secs) {
    const hrs = Math.max(0, secs) / 3600;
    let lv = 1;
    while (lv < 99 && hrs >= LEVEL_HOURS(lv + 1)) lv++;
    const lo = LEVEL_HOURS(lv), hi = LEVEL_HOURS(lv + 1);
    return { lv, title: LEVEL_TITLES.find(([n]) => lv >= n)[1], pct: Math.max(0, Math.min(1, (hrs - lo) / (hi - lo))), toNext: Math.max(0, hi - hrs) };
  }
  const DECOS = [['none', 'None'], ['stars', 'Orbiting stars'], ['hearts', 'Orbiting hearts'], ['notes', 'Music notes'], ['sparkles', 'Sparkles'], ['flames', 'Flames'], ['snow', 'Snow'], ['vinyl', 'Spinning vinyl']];
  const NAME_FONTS = () => [['default', 'Spotify default'], ...Object.entries(FONTS).filter(([k]) => !['default', 'custom', 'system'].includes(k)).map(([k, v]) => [k, v.label])];
  const BADGE_ICONS = {
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5c.6 3.2 4.8 5.3 4.8 10.1A4.8 4.8 0 0 1 12 21.5a4.8 4.8 0 0 1-4.8-4.9c0-2.2 1.2-3.7 2.3-4.8.2 1.4.9 2.4 2 2.9-.6-3.6.3-7.1.5-12.2Z"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>',
    compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" fill="currentColor"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9c0 5.6-7.5 10-7.5 10Z"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6l1-8Z"/></svg>',
  };
  const PVARS = ['--mx-pbi', '--mx-pbs', '--mx-pbp', '--mx-pbc', '--mx-c1', '--mx-c2', '--mx-c3'];
  const hex6 = (c) => (/^#[0-9a-f]{6}$/i.test(String(c)) ? String(c).toLowerCase() : validHex(c) ? normHex(c) : null);
  const clampNum = (v, lo, hi, d) => (Number.isFinite(+v) && v !== '' && v != null ? Math.min(hi, Math.max(lo, +v)) : d);
  const tint = (c, pct) => `color-mix(in srgb, ${c} ${pct}%, transparent)`;
  const hasFx = (t) => Object.prototype.hasOwnProperty.call(EFFECTS, t);

  const PROFILE_CSS = `
.mx-prof.mx-prof.mx-prof { background-color: transparent !important; background-image: none !important; }
.mx-pbwrap { position: absolute; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; border-radius: inherit; -webkit-mask-image: linear-gradient(180deg, #000 0%, #000 58%, transparent 100%); mask-image: linear-gradient(180deg, #000 0%, #000 58%, transparent 100%); }
.mx-pbwrap.pv { -webkit-mask-image: none; mask-image: none; }
.mx-pbanner { position: absolute; inset: 0; background-image: var(--mx-pbi); background-size: var(--mx-pbs); background-repeat: no-repeat; background-color: var(--mx-pbc); background-position: var(--mx-pbp); will-change: transform; }
.mx-pimg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; user-select: none; }
.mx-plook-cinematic { filter: contrast(1.12) saturate(1.12) brightness(.9); }
.mx-plook-dreamy { inset: -10px; filter: blur(3px) saturate(1.3) brightness(1.06); }
.mx-plook-duotone > img, .mx-plook-duotone > canvas { filter: grayscale(1) contrast(1.15); }
.mx-ptone { position: absolute; inset: 0; mix-blend-mode: color; opacity: .55; }
.mx-plook-duotone .mx-ptone { opacity: .95; }
.mx-pvig { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 45%, transparent 35%, rgba(0,0,0,.6) 100%); }
.mx-pintro .mx-pbanner { animation: mxbin 1.2s cubic-bezier(.2,.8,.2,1) both; }
@keyframes mxbin { from { opacity: 0; transform: scale(1.1); } }
.mx-pintro h1 { animation: mxnin .9s .15s cubic-bezier(.2,.8,.2,1) both; }
.mx-pintro .mx-ptag { animation: mxnin .8s .35s cubic-bezier(.2,.8,.2,1) both; }
@keyframes mxnin { from { opacity: 0; transform: translateY(18px); filter: blur(8px); } }
.mx-prel.mx-prel { position: relative !important; }
.mx-pmove-g { animation: mxpg 18s ease-in-out infinite alternate; }
@keyframes mxpg { from { background-position: 0 0, 0% 40%; } to { background-position: 0 0, 100% 60%; } }
.mx-pmove-a { animation: mxpa 20s ease-in-out infinite alternate; }
@keyframes mxpa { from { background-position: 0 0, 0% 0%, 100% 0%, 50% 100%; } to { background-position: 0 0, 70% 45%, 25% 70%, 15% 10%; } }
.mx-pb-bg.mx-pb-bg { opacity: 0 !important; }
.mx-pb-clear.mx-pb-clear { background-color: transparent !important; background-image: none !important; }
.mx-pfx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 3; mix-blend-mode: screen; border-radius: inherit; }
.mx-pring { position: absolute; z-index: 2; pointer-events: none; border-radius: 50%; box-sizing: border-box; }
.mx-pring-glow { border: 3px solid var(--mx-c1); box-shadow: 0 0 26px 4px ${tint('var(--mx-c1)', 55)}, inset 0 0 14px ${tint('var(--mx-c1)', 35)}; }
.mx-pring-spin { padding: 4px; background: conic-gradient(from var(--mx-ang, 0deg), var(--mx-c1), var(--mx-c2), var(--mx-c3), var(--mx-c1)); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; animation: mxspin2 4s linear infinite; }
@property --mx-ang { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@keyframes mxspin2 { to { --mx-ang: 360deg; } }
.mx-pring-pulse { border: 3px solid var(--mx-c1); animation: mxpulse 2.4s ease-out infinite; }
.mx-pring-beat { --mx-beat: .3; padding: 3px; background: conic-gradient(from 200deg, var(--mx-c1), var(--mx-c2), var(--mx-c1)); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; filter: drop-shadow(0 0 calc(6px + 18px * var(--mx-beat)) var(--mx-c1)); transition: transform .06s linear; }
@keyframes mxspin { to { transform: rotate(360deg); } }
@keyframes mxpulse { 0% { box-shadow: 0 0 0 0 ${tint('var(--mx-c1)', 70)}; } 100% { box-shadow: 0 0 0 18px ${tint('var(--mx-c1)', 0)}; } }
.mx-pname-gradient, .mx-pname-gradient * { color: transparent !important; -webkit-text-fill-color: transparent !important; }
.mx-pname-gradient { filter: drop-shadow(0 2px 14px rgba(0,0,0,.35)); background-image: linear-gradient(90deg, #ffffff, color-mix(in srgb, var(--mx-c1) 60%, #ffffff), color-mix(in srgb, var(--mx-c2) 60%, #ffffff), #ffffff) !important; background-size: 300% 100% !important; -webkit-background-clip: text !important; background-clip: text !important; animation: mxname 9s linear infinite; }
@keyframes mxname { from { background-position: 0% 50%; } to { background-position: 300% 50%; } }
.mx-pname-rainbow, .mx-pname-rainbow *, .mx-pname-shimmer, .mx-pname-shimmer *, .mx-pname-chrome, .mx-pname-chrome * { color: transparent !important; -webkit-text-fill-color: transparent !important; }
.mx-pname-rainbow { background-image: linear-gradient(90deg, #ff5f6d, #ffc371, #47e891, #4facfe, #a66cff, #ff5f6d) !important; background-size: 300% 100% !important; -webkit-background-clip: text !important; background-clip: text !important; animation: mxname 6s linear infinite; filter: drop-shadow(0 2px 14px rgba(0,0,0,.3)); }
.mx-pname-shimmer { background-image: linear-gradient(110deg, #ffffff 42%, color-mix(in srgb, var(--mx-c1) 70%, #fff) 50%, #ffffff 58%) !important; background-size: 260% 100% !important; -webkit-background-clip: text !important; background-clip: text !important; animation: mxshim 3.2s ease-in-out infinite; filter: drop-shadow(0 2px 14px rgba(0,0,0,.3)); }
@keyframes mxshim { from { background-position: 130% 0; } to { background-position: -30% 0; } }
.mx-pname-chrome { background-image: linear-gradient(180deg, #ffffff 0%, #e3e7ef 42%, #7d8596 50%, #d9dee8 58%, #ffffff 100%) !important; -webkit-background-clip: text !important; background-clip: text !important; filter: drop-shadow(0 3px 10px rgba(0,0,0,.45)); }
.mx-pname-neon, .mx-pname-neon * { color: #fff !important; -webkit-text-fill-color: #fff !important; text-shadow: 0 0 6px #fff, 0 0 16px var(--mx-c1), 0 0 34px var(--mx-c1), 0 0 64px var(--mx-c2) !important; }
.mx-pname-neon { animation: mxneon 5s infinite; }
@keyframes mxneon { 0%, 18%, 22%, 25%, 53%, 57%, 100% { opacity: 1; } 20%, 24%, 55% { opacity: .55; } }
.mx-pname-glow, .mx-pname-glow * { text-shadow: 0 0 18px var(--mx-c1), 0 0 44px ${tint('var(--mx-c1)', 60)} !important; }
.mx-pname-outline, .mx-pname-outline * { color: transparent !important; -webkit-text-fill-color: transparent !important; -webkit-text-stroke: 2px var(--mx-c1); }
.mx-ptag { position: relative; z-index: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; margin: 4px 0 8px; max-width: 900px; font: 500 15px/1.4 var(--encore-body-font-stack, "SpotifyMixUI", "CircularSp", system-ui, sans-serif); color: rgba(255,255,255,.94); text-shadow: 0 1px 10px rgba(0,0,0,.4); }
.mx-ptag .mx-ptext { max-width: 60ch; }
.mx-pnow, .mx-pchip { display: inline-flex; align-items: center; gap: 7px; padding: 4px 11px 4px 9px; border-radius: 99px; background: rgba(0,0,0,.38); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); font-size: 12.5px; font-weight: 600; text-shadow: none; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.mx-pnow b { font-weight: 700; }
.mx-pnow i { display: inline-flex; gap: 2px; align-items: flex-end; height: 11px; }
.mx-pnow i u { display: block; width: 2.5px; height: 100%; background: var(--mx-c1); border-radius: 1px; animation: mxeq .9s ease-in-out infinite alternate; transform-origin: bottom; }
.mx-pnow i u:nth-child(2) { animation-delay: -.3s; } .mx-pnow i u:nth-child(3) { animation-delay: -.6s; }
.mx-pnow.paused i u { animation-play-state: paused; }
@keyframes mxeq { from { transform: scaleY(.25); } to { transform: scaleY(1); } }
.mx-pchip { font-weight: 600; }
.mx-pscene, .mx-pshade { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0; border-radius: inherit; display: block; }
.mx-pz.mx-pz { position: relative !important; z-index: 1; }
.mx-pz1.mx-pz1 { z-index: 1; }
.mx-panim { position: absolute; z-index: 3; pointer-events: none; overflow: hidden; }
.mx-panim img, .mx-panim video { width: 100%; height: 100%; object-fit: cover; display: block; }
.mx-ppfx { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 6; pointer-events: none; }
.mx-ptheme.mx-ptheme { background: linear-gradient(180deg, color-mix(in srgb, var(--mx-t1) 38%, #121212) 0px, color-mix(in srgb, var(--mx-t2) 26%, #121212) 480px, color-mix(in srgb, var(--mx-t2) 12%, #121212) 1100px, #121212 1800px) !important; }
.thpre { all: unset; cursor: pointer; width: 26px; height: 26px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(255,255,255,.25); }
.thpre:focus-visible { outline: 2px solid var(--p-accent, #fff); outline-offset: 2px; }
.thprev { margin: 0 14px 14px; height: 70px; border-radius: 10px; display: flex; align-items: flex-end; padding: 10px 12px; font-size: 12px; color: rgba(255,255,255,.75); }
.covmk { display: grid; grid-template-columns: minmax(0, 260px) minmax(0, 1fr); gap: 18px; padding: 14px; align-items: start; }
.covprev canvas { width: 100%; height: auto; border-radius: 6px; display: block; box-shadow: 0 10px 30px rgba(0,0,0,.4); aspect-ratio: 1; }
.covprev { aspect-ratio: 1; border-radius: 6px; background: rgba(255,255,255,.05); }
.covctl { display: grid; gap: 10px; }
.covctl label { display: grid; gap: 4px; font-size: 12.5px; font-weight: 650; }
.covctl button { justify-self: start; }
@media (max-width: 760px) { .covmk { grid-template-columns: minmax(0, 1fr); } }
.mx-pdeco { position: absolute; z-index: 4; pointer-events: none; }
.mx-pvinyl.mx-pvinyl { border-radius: 50% !important; animation: mxspin 7s linear infinite; animation-play-state: paused; }
html[data-prism-playing="true"] .mx-pvinyl.mx-pvinyl { animation-play-state: running; }
.mx-pgroove { position: absolute; z-index: 2; pointer-events: none; border-radius: 50%; background: radial-gradient(circle, rgba(10,10,12,.95) 0 3%, var(--mx-c1) 3.5% 15%, transparent 15.5%), repeating-radial-gradient(circle, rgba(0,0,0,0) 0 3px, rgba(0,0,0,.22) 3px 4px); mix-blend-mode: multiply; box-shadow: inset 0 0 0 3px rgba(0,0,0,.5); }
.mx-pmeta { margin-top: 2px; }
.mx-pstat { font-size: 13px; font-weight: 500; opacity: .92; }
.mx-pstat b { font-weight: 800; }
.mx-pbadge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px 4px 8px; border-radius: 99px; font-size: 12.5px; font-weight: 700; color: #fff; text-shadow: none; background: linear-gradient(135deg, color-mix(in srgb, var(--mx-c1) 55%, rgba(0,0,0,.35)), color-mix(in srgb, var(--mx-c2) 45%, rgba(0,0,0,.35))); box-shadow: inset 0 0 0 1px rgba(255,255,255,.18); }
.mx-pbadge svg { width: 14px; height: 14px; }
.mx-psong { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 9px; padding: 4px 12px 4px 4px; border-radius: 10px; background: rgba(0,0,0,.38); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); font-size: 12.5px; color: #fff; text-shadow: none; max-width: 100%; }
.mx-psong img { width: 34px; height: 34px; border-radius: 6px; object-fit: cover; }
.mx-psong span { display: flex; flex-direction: column; line-height: 1.25; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mx-psong small { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; opacity: .7; }
.mx-psong i { font-style: normal; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: var(--mx-c1); color: #000; font-size: 11px; }
.mx-psong:hover { background: rgba(0,0,0,.5); }
.mx-pextra { padding: 8px 32px 18px; box-sizing: border-box; width: auto; flex: none; display: flex; flex-direction: column; gap: 26px; }
.mx-pduo { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 18px; max-width: 980px; }
.mx-pduo.one { grid-template-columns: minmax(0, 1fr); max-width: 620px; }
.mx-pcard { border-radius: 14px; padding: 18px 20px; background: color-mix(in srgb, var(--text-base, #fff) 6%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text-base, #fff) 8%, transparent); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); min-width: 0; }
.mx-pcard h2 { margin: 0 0 10px; font: 800 20px/1.2 var(--encore-title-font-stack, var(--encore-body-font-stack, system-ui)); color: var(--text-base, #fff); }
.mx-pabout p { margin: 0 0 12px; font-size: 14.5px; line-height: 1.55; color: var(--text-base, #fff); white-space: pre-wrap; overflow-wrap: anywhere; }
.mx-plinks { display: flex; flex-wrap: wrap; gap: 8px; }
.mx-plinks button { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 7px; padding: 6px 13px 6px 10px; border-radius: 99px; font-size: 13px; font-weight: 700; color: var(--text-base, #fff); background: color-mix(in srgb, var(--mx-c1) 22%, rgba(255,255,255,.06)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--mx-c1) 45%, transparent); }
.mx-plinks button:hover { background: color-mix(in srgb, var(--mx-c1) 36%, rgba(255,255,255,.06)); }
.mx-plinks svg { width: 14px; height: 14px; }
.mx-pweek .sub { margin: -4px 0 14px; font-size: 13px; color: var(--text-subdued, #aaa); }
.mx-pweek .sub b { color: var(--text-base, #fff); }
.mx-pbars { display: grid; grid-template-columns: repeat(7, 1fr); gap: 10px; align-items: end; }
.mx-pbars div { display: flex; flex-direction: column; align-items: center; gap: 6px; height: 124px; justify-content: flex-end; }
.mx-pbars i { display: block; width: 100%; max-width: 34px; border-radius: 7px 7px 3px 3px; background: linear-gradient(180deg, var(--mx-c1), color-mix(in srgb, var(--mx-c2) 70%, transparent)); min-height: 4px; box-shadow: 0 6px 18px color-mix(in srgb, var(--mx-c1) 30%, transparent); }
.mx-pbars div.today i { box-shadow: 0 0 0 2px rgba(255,255,255,.7), 0 6px 18px color-mix(in srgb, var(--mx-c1) 40%, transparent); }
.mx-pbars span { font-size: 11.5px; font-weight: 700; color: var(--text-subdued, #aaa); }
.mx-phours { display: grid; grid-template-columns: repeat(24, 1fr); gap: 3px; margin-top: 16px; }
.mx-phours i { display: block; height: 14px; border-radius: 3px; background: var(--mx-c1); }
.mx-phlab { display: flex; justify-content: space-between; font-size: 10.5px; color: var(--text-subdued, #aaa); margin-top: 4px; }
.mx-prepeat { min-width: 0; }
.mx-ptop4 { min-width: 0; }
.mx-p4row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; max-width: 980px; }
.mx-p4 { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.mx-p4 b { font-size: 15px; color: var(--text-base, #fff); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 10px; }
.mx-p4 small { font-size: 13px; color: var(--text-subdued, #aaa); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mx-p4cover { all: unset; position: relative; aspect-ratio: 1; border-radius: 10px; background: #333 center / cover; box-shadow: 0 12px 30px rgba(0,0,0,.4), 0 0 0 1px rgba(255,255,255,.06); overflow: hidden; cursor: pointer; transition: transform .2s; }
.mx-p4cover:hover { transform: translateY(-3px); }
.mx-p4cover span { position: absolute; left: 10px; top: 8px; font: 900 30px/1 var(--encore-title-font-stack, system-ui); color: #fff; text-shadow: 0 2px 14px rgba(0,0,0,.65); }
.mx-p4cover i { position: absolute; right: 10px; bottom: 10px; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 15px; color: #000; background: var(--mx-c1, #1ed760); opacity: 0; transform: translateY(6px); transition: opacity .2s, transform .2s; }
.mx-p4cover:hover i, .mx-p4cover:focus-visible i { opacity: 1; transform: none; }
.mx-pstatus { display: inline-flex; align-items: center; gap: 7px; padding: 4px 12px 4px 10px; border-radius: 99px; font-size: 13px; background: rgba(0,0,0,.35); color: #fff; text-shadow: none; }
.mx-pstatus i { width: 9px; height: 9px; border-radius: 50%; box-shadow: 0 0 8px currentColor; }
.mx-pstatus b { font-weight: 750; }
.mx-pstatus span { opacity: .8; }
.mx-plevel { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 99px; font-size: 12.5px; background: rgba(0,0,0,.35); color: #fff; text-shadow: none; }
.mx-plevel b { font-weight: 800; }
.mx-plbar { width: 46px; height: 5px; border-radius: 99px; background: rgba(255,255,255,.2); overflow: hidden; }
.mx-plbar i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--mx-c1), var(--mx-c2)); }
@media (max-width: 760px) { .mx-p4row { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.mx-prh { display: flex; align-items: baseline; gap: 12px; margin-bottom: 14px; }
.mx-prh h2 { margin: 0; font: 800 24px/1.2 var(--encore-title-font-stack, var(--encore-body-font-stack, system-ui)); color: var(--text-base, #fff); }
.mx-prh span { font-size: 12.5px; color: var(--text-subdued, #aaa); }
.mx-prow { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 18px; max-width: 980px; }
.mx-prc { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.mx-prc b { font-size: 14px; color: var(--text-base, #fff); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 8px; }
.mx-prc small { font-size: 13px; color: var(--text-subdued, #aaa); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mx-prcover { position: relative; aspect-ratio: 1; border-radius: 8px; background: #333 center / cover; box-shadow: 0 8px 24px rgba(0,0,0,.35); overflow: hidden; }
.mx-prcover span { position: absolute; left: 8px; top: 8px; font: 900 22px/1 var(--encore-title-font-stack, system-ui); color: #fff; text-shadow: 0 2px 12px rgba(0,0,0,.6); }
.mx-prcover em { position: absolute; right: 8px; bottom: 8px; font-style: normal; font-size: 11.5px; font-weight: 700; padding: 3px 8px; border-radius: 99px; color: #fff; background: rgba(0,0,0,.55); }
.mx-pchip .mx-dot { width: 8px; height: 8px; border-radius: 50%; background: linear-gradient(135deg, var(--mx-c1), var(--mx-c2)); }
.mx-pchip button { all: unset; cursor: pointer; opacity: .75; font-weight: 700; padding-left: 4px; }
.mx-pchip button:hover { opacity: 1; text-decoration: underline; }
@media (prefers-reduced-motion: reduce) { .mx-pmove-g, .mx-pmove-a, .mx-pring-spin, .mx-pring-pulse, .mx-pname-gradient, .mx-pnow i u { animation: none !important; } }
`;
  function ensureProfileCss(root) {
    const host = root === document ? document.head || document.documentElement : root;
    if (!host || host.querySelector(':scope > #mx-pcss')) return;
    host.append(h('style', { id: 'mx-pcss' }, PROFILE_CSS));
  }

  /* --- banner image (uploads are kept on this computer only) --- */
  let pbImgCache;
  const pbLocalImg = () => {
    if (pbImgCache === undefined) { try { pbImgCache = localStorage.getItem(PB_IMG_KEY) || ''; } catch { pbImgCache = ''; } }
    return pbImgCache;
  };
  async function storeBannerImage(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      for (const [maxW, q] of [[1800, 0.86], [1300, 0.78], [900, 0.7]]) {
        const s = Math.min(1, maxW / img.naturalWidth);
        const cv = document.createElement('canvas');
        cv.width = Math.round(img.naturalWidth * s); cv.height = Math.round(img.naturalHeight * s);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        const data = cv.toDataURL('image/jpeg', q);
        try { localStorage.setItem(PB_IMG_KEY, data); pbImgCache = data; return true; } catch {}
      }
      return false;
    } finally { URL.revokeObjectURL(url); }
  }
  const cssUrl = (u) => String(u).replace(/["\\\n\r]/g, (c) => encodeURIComponent(c));

  function localCfg() {
    const P = S.profile;
    return { banner: { ...P.banner, colors: [...P.banner.colors] }, effect: P.effect, density: P.density, ring: P.ring, name: P.name, tagline: P.tagline, nowPlaying: P.nowPlaying,
      deco: P.deco, nameFont: P.nameFont, badges: P.badges, stats: P.stats, onRepeat: P.onRepeat, song: P.song,
      shape: P.shape, parallax: P.parallax, intro: P.intro, week: P.week, about: P.about,
      status: P.status, top4: P.top4, level: P.level,
      pfx: P.pfx, pfxLoop: P.pfxLoop, theme: P.theme ? { ...P.theme } : null, anim: P.anim };
  }
  function profColors(cfg) {
    if (cfg.banner.type === 'theme' || cfg.banner.type === 'scene') {
      const p = lastPalette || resolvePalette();
      return [hex6(p.accent) || '#7a5cff', hex6(p.accent2) || hex6(p.accent) || '#ff3db8', hex6(p.bg) || '#121212'];
    }
    return cfg.banner.colors.map((c, i) => hex6(c) || ['#ff3db8', '#7a5cff', '#0b0a1a'][i]);
  }
  function recentCovers(n) {
    const seen = new Set(), out = [];
    const hist = loadHistory();
    for (let i = hist.length - 1; i >= 0 && out.length < n; i--) {
      const c = hist[i].c;
      if (c && /^https?:\/\//.test(c) && !seen.has(c)) { seen.add(c); out.push(c); }
    }
    return out;
  }
  function bannerLayers(cfg, w, hgt, fade) {
    const b = cfg.banner;
    const bright = profColors(cfg);
    let [c1, c2, c3] = bright;
    if (b.type === 'theme' || b.type === 'scene') { c1 = mix(bright[0], bright[2], 0.3); c2 = mix(bright[1], bright[2], 0.55); } // deeper, so the name stands out
    let d = clampNum(b.darken, 0, 80, 35) / 100;
    if (b.type === 'covers') d = Math.max(d, 0.5);
    const end = `rgba(0,0,0,${d.toFixed(2)})`;
    // fade the bottom edge into the page so the banner doesn't stop with a hard line
    const L = [[`linear-gradient(180deg, rgba(0,0,0,${(d * 0.3).toFixed(2)}) 0%, ${end} ${fade ? 74 : 100}%${fade ? `, var(--background-base, ${end}) 100%` : ''})`, '100% 100%', '0 0']];
    let color = mix(c3, '#000000', 0.55), move = '';
    const gradient = () => { L.push([`linear-gradient(${clampNum(b.angle, 0, 360, 135)}deg, ${c1}, ${c2}, ${c3}, ${c1})`, '300% 300%', '0% 50%']); move = b.motion ? 'g' : ''; };
    if (b.type === 'aurora') {
      L.push([`radial-gradient(42% 62% at 25% 35%, ${tint(c1, 85)}, transparent 70%)`, '160% 160%', '0% 0%'],
        [`radial-gradient(36% 58% at 72% 28%, ${tint(c2, 80)}, transparent 70%)`, '160% 160%', '100% 0%'],
        [`radial-gradient(52% 72% at 55% 95%, ${tint(mix(c1, c2, 0.5), 70)}, transparent 70%)`, '160% 160%', '50% 100%']);
      color = mix(c3, '#05050a', 0.75); move = b.motion ? 'a' : '';
    } else if (b.type === 'covers') {
      const rows = 2, cols = Math.max(3, Math.min(10, Math.round((w / Math.max(1, hgt)) * rows)));
      const covers = recentCovers(rows * cols);
      if (!covers.length) gradient();
      else {
        L.push([`linear-gradient(135deg, ${tint(c1, 45)}, ${tint(c2, 45)})`, '100% 100%', '0 0']);
        for (let i = 0; i < rows * cols; i++) {
          const col = i % cols, row = Math.floor(i / cols);
          L.push([`url("${cssUrl(covers[i % covers.length])}")`, `${(100 / cols).toFixed(3)}% ${(100 / rows).toFixed(3)}%`, `${((col / (cols - 1)) * 100).toFixed(3)}% ${row * 100}%`]);
        }
      }
    } else if (b.type === 'image') {
      const src = b.image === 'local' ? pbLocalImg() : /^https:\/\//.test(b.image || '') ? b.image : '';
      if (src) L.push([`url("${cssUrl(src)}")`, 'cover', '50% 50%']);
      else gradient();
    } else gradient();
    return { img: L.map((l) => l[0]).join(', '), size: L.map((l) => l[1]).join(', '), pos: L.map((l) => l[2]).join(', '), color, move, colors: bright, shade: L[0][0] };
  }
  const cfgKeyOf = (cfg) => JSON.stringify(cfg) + profColors(cfg).join() + (cfg.banner.type === 'covers' ? recentCovers(20).join() : '') + (cfg.banner.image === 'local' ? pbLocalImg().length : '');

  /* --- finding the profile page --- */
  const mainViewEl = () => $first('.Root__main-view', '#main-view', 'main', '#main');
  function findAvatar(header, h1) {
    let best = null, bestA = 0;
    for (const el of header.querySelectorAll('img, figure, [role="img"], svg')) {
      if (h1.contains(el) || el.closest('.mx-pring, .mx-ptag, .mx-panim, .mx-pbwrap, .mx-pextra, button, a[href*="/artist/"]')) continue; // skip Mxdify's own layers
      const r = el.getBoundingClientRect();
      if (r.width < 64 || Math.abs(r.width - r.height) > 10) continue;
      if (r.width * r.height > bestA) { bestA = r.width * r.height; best = el; }
    }
    return best;
  }
  function findHeader(h1, main) {
    const mr = main.getBoundingClientRect();
    let el = h1.parentElement, best = null;
    while (el && el !== main && main.contains(el)) {
      const r = el.getBoundingClientRect();
      if (r.height > Math.max(760, mr.height * 0.85)) break;
      if (r.width >= mr.width * 0.7 && r.height >= 150) { best = el; if (findAvatar(el, h1)) return el; }
      el = el.parentElement;
    }
    return best;
  }
  function detectProfile() {
    const main = mainViewEl();
    if (!main) return null;
    const path = location.pathname;
    if (/^\/(playlist|album|artist|track|show|episode|search|collection|genre|section|queue|lyrics|audiobook|concert)\b/.test(path)) return null;
    const sub = path.match(/^\/user\/[^/]+\/./);
    if (sub) return null;
    let id = null;
    for (const a of main.querySelectorAll('a[href*="/user/"]')) {
      const m = (a.getAttribute('href') || '').match(/\/user\/([^/?#]+)\/(followers|following|playlists)\b/);
      if (m) { id = decodeURIComponent(m[1]); break; }
    }
    const m2 = path.match(/^\/user\/([^/?#]+)\/?$/);
    if (!id && m2) id = decodeURIComponent(m2[1]);
    if (!id) return null;
    const h1 = main.querySelector('h1');
    if (!h1) return null;
    const header = findHeader(h1, main);
    if (!header) return null;
    return { id, header, h1, avatar: findAvatar(header, h1), name: h1.textContent.trim(), main };
  }
  const widgetName = () => {
    const wl = $('[data-testid="user-widget-link"]');
    const n = ((wl && (wl.getAttribute('aria-label') || (wl.querySelector('img') || {}).alt)) || '').trim();
    return /^(profile|account|user|)$/i.test(n) ? '' : n;
  };
  const mineChecked = new Map();
  function isMine(info) {
    const P = S.profile;
    if (P.myId) return P.myId === info.id;
    if (mineChecked.has(info.id)) return mineChecked.get(info.id);
    const wn = widgetName();
    const mine = (!!wn && wn === info.name) || /only visible to you/i.test((info.main.textContent || '').slice(0, 40000));
    mineChecked.set(info.id, mine);
    if (mine) { P.myId = info.id; save(); toast('Mxdify recognized your profile'); }
    return mine;
  }

  /* --- drawing --- */
  function effectColorsFor(c1, c2) {
    return { ...fxColors(), star: mix('#ffffff', c1, 0.15), sparkle: mix(c1, '#ffffff', 0.35), code: c1, neb1: c1, neb2: c2, neb3: mix(c1, '#3b2bd9', 0.55),
      gal1: c1, gal2: c2, aur1: c1, aur2: c2, aur3: mix(c1, '#ffffff', 0.3), bok3: mix('#ffffff', c1, 0.4), bubble: mix('#ffffff', c1, 0.4), fly: mix(c1, '#e9ff7a', 0.5) };
  }
  /* --- your listening, for badges, stats and the "On repeat" shelf (all from local history) --- */
  function listeningFacts() {
    const hist = loadHistory(), now = Date.now(), week = now - 7 * 864e5;
    const f = { totalSecs: 0, night: 0, morning: 0, plays: hist.length, weekSecs: 0, weekPlays: 0, streak: 0, maxDay: 0, artists: 0, topArtist: '', topArtistShare: 0, weekTop: '', top: [] };
    const artists = new Map(), weekArtists = new Map(), days = new Map(), tracks = new Map();
    f.hours = new Array(24).fill(0);
    for (const e of hist) {
      const secs = Math.max(0, +e.s || 0), d = new Date(e.at), hr = d.getHours();
      f.totalSecs += secs;
      if (hr >= 22 || hr < 4) f.night += secs;
      if (hr >= 5 && hr < 9) f.morning += secs;
      if (e.a) artists.set(e.a, (artists.get(e.a) || 0) + 1);
      const dk = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
      days.set(dk, (days.get(dk) || 0) + secs);
      if (e.at >= now - 30 * 864e5) f.hours[hr] += secs;
      if (e.at >= week) {
        f.weekSecs += secs; f.weekPlays++;
        if (e.a) weekArtists.set(e.a, (weekArtists.get(e.a) || 0) + 1);
        const k = e.t + '\u0000' + e.a;
        const r = tracks.get(k) || { t: e.t, a: e.a, c: e.c, u: e.u, n: 0 };
        r.n++; if (e.c) r.c = e.c; if (e.u) r.u = e.u; tracks.set(k, r);
      }
    }
    f.artists = artists.size;
    f.maxDay = Math.max(0, ...days.values());
    const best = [...artists.entries()].sort((a, b) => b[1] - a[1])[0];
    if (best) { f.topArtist = best[0]; f.topArtistShare = best[1] / Math.max(1, hist.length); }
    const wb = [...weekArtists.entries()].sort((a, b) => b[1] - a[1])[0];
    if (wb) f.weekTop = wb[0];
    f.top = [...tracks.values()].sort((a, b) => b.n - a.n).slice(0, 5);
    f.days7 = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now - i * 864e5), dk = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
      f.days7.push({ secs: days.get(dk) || 0, short: d.toLocaleDateString([], { weekday: 'narrow' }), long: d.toLocaleDateString([], { weekday: 'long' }) });
    }
    for (let i = 0; i < 400; i++) {
      const d = new Date(now - i * 864e5), dk = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
      if ((days.get(dk) || 0) >= 60) f.streak++;
      else if (i > 0) break;
    }
    return f;
  }
  function profileBadges(f) {
    const hrs = f.totalSecs / 3600, out = [];
    const ms = [500, 250, 100, 50, 25, 10].find((m) => hrs >= m);
    out.push(['clock', ms ? ms + ' hours' : 'First 10 hours', 'Listen to 10, 25, 50, 100+ hours of music', !!ms]);
    out.push(['flame', f.streak >= 3 ? f.streak + '-day streak' : 'Streak', 'Listen every day for 3 days or more', f.streak >= 3]);
    out.push(['moon', 'Night owl', 'Do a third of your listening after 10 pm', f.totalSecs > 7200 && f.night / f.totalSecs >= 0.33]);
    out.push(['sun', 'Early bird', 'Do a third of your listening between 5 and 9 am', f.totalSecs > 7200 && f.morning / f.totalSecs >= 0.3]);
    out.push(['compass', 'Explorer', 'Listen to 40 different artists', f.artists >= 40]);
    out.push(['heart', f.topArtist && f.topArtistShare >= 0.25 && f.plays >= 30 ? 'Superfan · ' + f.topArtist : 'Superfan', 'Make one artist a quarter of everything you play', !!f.topArtist && f.topArtistShare >= 0.25 && f.plays >= 30]);
    out.push(['bolt', 'Marathon', 'Listen for 4 hours in a single day', f.maxDay >= 4 * 3600]);
    return out;
  }
  const fmtHours = (secs) => (secs >= 3600 ? (secs / 3600).toFixed(secs >= 36000 ? 0 : 1) + ' h' : Math.round(secs / 60) + ' min');
  const coverMid = (u) => hiRes(u).replace(/ab67616d0000(4851|b273)/, 'ab67616d00001e02');
  function loadProfileFont(key) {
    const f = FONTS[key];
    if (!f || !f.google || document.getElementById('mx-pfont-' + key)) return;
    document.head.append(h('link', { id: 'mx-pfont-' + key, rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${f.google}:wght@600;800;900&display=swap` }));
  }
  /* photo effects: little things orbiting or sparkling around your picture */
  function startDeco(c, hd, avatar, kind, cols, opts) {
    const place = (el, k) => {
      const hr = hd.getBoundingClientRect(), ar = avatar.getBoundingClientRect(), size = ar.width * k;
      Object.assign(el.style, { left: ar.left - hr.left - hd.clientLeft - (size - ar.width) / 2 + 'px', top: ar.top - hr.top - hd.clientTop - (size - ar.width) / 2 + 'px', width: size + 'px', height: size + 'px' });
      return { size, R: ar.width / 2 };
    };
    if (kind === 'vinyl') {
      const g = h('div', { class: 'mx-pgroove', 'aria-hidden': 'true' });
      hd.append(g); c.added.push(g);
      avatar.classList.add('mx-pvinyl'); c.vinyl = avatar;
      c.placeDeco = () => place(g, 1);
      c.placeDeco();
      return;
    }
    const cv = h('canvas', { class: 'mx-pdeco', 'aria-hidden': 'true' });
    hd.append(cv); c.added.push(cv);
    const ctx = cv.getContext('2d');
    let geo = { size: 100, R: 30 }, dpr = 1;
    c.placeDeco = () => { geo = place(cv, 1.9); dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(geo.size * dpr); cv.height = Math.round(geo.size * dpr); };
    c.placeDeco();
    const N = { stars: 7, hearts: 7, notes: 6, sparkles: 16, flames: 70, snow: 28 }[kind] || 8;
    const parts = Array.from({ length: N }, () => ({ a: Math.random() * Math.PI * 2, life: Math.random(), s: Math.random(), x: 0, y: 0, vx: 0, vy: 0 }));
    const star = (x, y, r) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); };
    const heart = (x, y, r) => { ctx.beginPath(); ctx.moveTo(x, y + r * 0.9); ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.8, y - r * 1.3, x, y - r * 0.45); ctx.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.5, y - r * 0.1, x, y + r * 0.9); ctx.fill(); };
    const note = (x, y, r) => { ctx.beginPath(); ctx.ellipse(x, y + r * 0.6, r * 0.55, r * 0.4, -0.45, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x + r * 0.38, y - r * 1.1, r * 0.16, r * 1.7); ctx.beginPath(); ctx.moveTo(x + r * 0.54, y - r * 1.1); ctx.quadraticCurveTo(x + r * 1.2, y - r * 0.7, x + r * 0.9, y - r * 0.1); ctx.quadraticCurveTo(x + r * 1, y - r * 0.6, x + r * 0.54, y - r * 0.7); ctx.fill(); };
    const glint = (x, y, r) => { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); };
    let last = performance.now();
    const loop = (now) => {
      if (!cv.isConnected) return;
      c.decoRaf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (document.hidden || (opts.preview && !(panel && panel.classList.contains('open')))) return;
      const t = now / 1000, { size, R } = geo, cx = size / 2, cy = size / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, size, size);
      const inside = (x, y, k = 0.97) => (x - cx) ** 2 + (y - cy) ** 2 < (R * k) ** 2;
      if (kind === 'stars' || kind === 'hearts' || kind === 'notes') {
        const draw = kind === 'stars' ? star : kind === 'hearts' ? heart : note;
        const tilt = -0.35, ct = Math.cos(tilt), st = Math.sin(tilt);
        parts.map((p, i) => {
          const a = t * 0.55 + (i * Math.PI * 2) / N, ox = Math.cos(a) * R * 1.28, oy = Math.sin(a) * R * 0.36;
          return { i, depth: Math.sin(a), x: cx + ox * ct - oy * st, y: cy + ox * st + oy * ct };
        }).sort((a, b) => a.depth - b.depth).forEach((q) => {
          if (q.depth < 0 && inside(q.x, q.y)) return;
          const k = 0.72 + 0.28 * q.depth;
          ctx.globalAlpha = 0.55 + 0.45 * (q.depth + 1) / 2;
          ctx.fillStyle = q.i % 2 ? cols[1] : cols[0];
          ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12;
          draw(q.x, q.y + Math.sin(t * 2 + q.i) * R * 0.04, R * 0.12 * k);
        });
      } else if (kind === 'sparkles') {
        for (const p of parts) {
          p.life += dt * (0.35 + p.s * 0.5);
          if (p.life >= 1) { p.life = 0; p.a = Math.random() * Math.PI * 2; p.s = Math.random(); }
          const r = R * (1.06 + p.s * 0.42), x = cx + Math.cos(p.a) * r, y = cy + Math.sin(p.a) * r;
          const k = Math.sin(Math.PI * p.life);
          ctx.globalAlpha = k; ctx.fillStyle = p.s > 0.5 ? '#ffffff' : cols[0]; ctx.shadowColor = cols[0]; ctx.shadowBlur = 14;
          glint(x, y, R * (0.07 + 0.09 * p.s) * k);
        }
      } else if (kind === 'flames') {
        ctx.globalCompositeOperation = 'lighter';
        for (const p of parts) {
          p.life += dt * (0.9 + p.s * 0.8);
          if (p.life >= 1 || p.x === 0) {
            const a = Math.PI * (1.05 + Math.random() * 0.9); // spawn around the top half and the sides
            p.x = cx + Math.cos(a) * R * 0.98; p.y = cy + Math.sin(a) * R * 0.98 + R * 0.35;
            p.vx = Math.sign(Math.cos(a)) * R * (0.15 + Math.random() * 0.25); p.vy = -R * (0.7 + Math.random() * 0.6); p.life = 0; p.s = Math.random();
          }
          p.x += p.vx * dt + Math.sin(t * 7 + p.s * 20) * R * 0.004; p.y += p.vy * dt;
          if (inside(p.x, p.y, 0.92)) continue;
          const k = 1 - p.life, r = R * (0.08 + 0.17 * k) * (0.7 + p.s * 0.6);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, `rgba(255,${Math.round(200 * k + 40)},${Math.round(90 * k)},${0.8 * k})`); g.addColorStop(1, 'rgba(255,60,0,0)');
          ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
      } else if (kind === 'snow') {
        for (const p of parts) {
          if (p.x === 0) { p.x = Math.random() * size; p.y = Math.random() * size; }
          p.y += dt * R * (0.25 + p.s * 0.35); p.x += Math.sin(t + p.s * 9) * dt * R * 0.1;
          if (p.y > size) { p.y = -4; p.x = Math.random() * size; }
          if (inside(p.x, p.y)) continue;
          const d = Math.hypot(p.x - cx, p.y - cy) / (size / 2);
          ctx.globalAlpha = 0.9 * Math.max(0, 1 - Math.max(0, d - 0.75) * 4); ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 6;
          ctx.beginPath(); ctx.arc(p.x, p.y, R * (0.02 + 0.035 * p.s), 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    };
    c.decoRaf = requestAnimationFrame(loop);
  }
  /** Put the "On repeat" shelf where Spotify's own shelves go: right before the first section under the header. */
  function placeShelf(hd, sec) {
    const main = mainViewEl() || document.body;
    const after = (el) => !hd.contains(el) && !el.closest('.mx-pextra') && !!(hd.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    const first = [...main.querySelectorAll('section')].find(after);
    if (first && first.parentElement) {
      const cs = getComputedStyle(first);
      Object.assign(sec.style, { paddingLeft: cs.paddingLeft, paddingRight: cs.paddingRight, marginLeft: cs.marginLeft, marginRight: cs.marginRight });
      first.before(sec);
      return;
    }
    // No section found: climb to the first container that stacks its children vertically.
    let a = hd;
    while (a.parentElement && a.parentElement !== main) {
      const ps = getComputedStyle(a.parentElement);
      const vertical = ps.display === 'block' || ps.display === 'flow-root' || (ps.display.includes('flex') && ps.flexDirection.startsWith('column')) || (ps.display.includes('grid') && ps.gridTemplateColumns.split(' ').length <= 1);
      if (vertical) break;
      a = a.parentElement;
    }
    a.after(sec);
  }
  /** Spotify paints a color fade (taken from your photo) under the profile header. Clear it so the theme shows evenly. */
  function clearProfileBands(c, hd) {
    const main = mainViewEl();
    if (!main) return;
    const mr = main.getBoundingClientRect(), hr = hd.getBoundingClientRect();
    const painted = (cs) => (alphaOf(cs.backgroundColor) > 0.02 || /gradient/.test(cs.backgroundImage));
    c.bands = [];
    const mark = (el, cls) => { el.classList.add(cls); c.bands.push([el, cls]); };
    for (let a = hd; a && a !== main && main.contains(a); a = a.parentElement) {
      if (a !== hd && painted(getComputedStyle(a)) && a.getBoundingClientRect().height < mr.height * 3) mark(a, 'mx-pb-clear');
      if (!a.parentElement) break;
      for (const sib of a.parentElement.children) {
        if (sib === a || sib.matches('.mx-pextra, .mx-ptag, .mx-pring, .mx-pfx, .mx-pdeco') || sib.textContent.trim() || sib.querySelector('img, svg, canvas, video, button, a, h1, h2')) continue;
        const cs = getComputedStyle(sib);
        if ((cs.position === 'absolute' || cs.position === 'fixed') && painted(cs)) {
          const r = sib.getBoundingClientRect();
          if (r.width >= mr.width * 0.6 && r.top <= hr.bottom + 120 && r.bottom >= hr.top) mark(sib, 'mx-pb-bg');
        }
      }
    }
  }
  function decorate(t, cfg, opts = {}) {
    const hd = t.header;
    const c = { header: hd, h1: t.h1, avatar: t.avatar, added: [], raf: 0, ro: null, tagTimer: 0, cfgKey: cfgKeyOf(cfg), opts };
    if (getComputedStyle(hd).position === 'static') hd.classList.add('mx-prel');
    // The banner lives in its own layer (wrap > banner) under the header's content, so it can fade out softly
    // at the bottom, move with parallax and take image filters without touching Spotify's elements.
    const wrap = h('div', { class: 'mx-pbwrap' + (opts.preview ? ' pv' : ''), 'aria-hidden': 'true' });
    const banner = h('div', { class: 'mx-pbanner' });
    wrap.append(banner);
    const B = cfg.banner, isImg = B.type === 'image';
    let imgEl = null;
    const paint = () => {
      const r = hd.getBoundingClientRect();
      const lay = bannerLayers(cfg, r.width, r.height, false);
      hd.style.setProperty('--mx-pbi', isImg ? lay.shade : lay.img); hd.style.setProperty('--mx-pbs', isImg ? '100% 100%' : lay.size);
      hd.style.setProperty('--mx-pbp', isImg ? '0 0' : lay.pos); hd.style.setProperty('--mx-pbc', lay.color);
      lay.colors.forEach((col, i) => hd.style.setProperty('--mx-c' + (i + 1), i === 2 ? mix(lay.colors[0], '#ffffff', 0.45) : col));
      banner.classList.toggle('mx-pmove-g', lay.move === 'g'); banner.classList.toggle('mx-pmove-a', lay.move === 'a');
      return lay;
    };
    const lay = paint();
    hd.classList.add('mx-prof');
    // Spotify paints the header color on a separate, text-less layer: hide it so the banner shows.
    for (const el of hd.children) {
      if (el.matches('.mx-pring, .mx-pfx, .mx-ptag') || el.textContent.trim() || el.querySelector('img, svg, canvas, video, button, a, h1')) continue;
      const cs = getComputedStyle(el);
      if (cs.position !== 'absolute' && cs.position !== 'fixed') continue;
      const r = el.getBoundingClientRect(), hr = hd.getBoundingClientRect();
      if (r.width * r.height >= hr.width * hr.height * 0.4) el.classList.add('mx-pb-bg');
    }
    // lift Spotify's own header content above our banner layer
    for (const el of hd.children) {
      if (el.classList.contains('mx-pb-bg')) continue;
      el.classList.add(getComputedStyle(el).position === 'static' ? 'mx-pz' : 'mx-pz1');
    }
    hd.prepend(wrap); c.added.push(wrap);
    if (!opts.preview) clearProfileBands(c, hd);
    if (t.h1 && cfg.name !== 'plain') t.h1.classList.add('mx-pname-' + cfg.name);
    if (t.h1 && cfg.nameFont && cfg.nameFont !== 'default' && FONTS[cfg.nameFont] && FONTS[cfg.nameFont].stack) {
      loadProfileFont(cfg.nameFont);
      c.oldFont = [t.h1.style.getPropertyValue('font-family'), t.h1.style.getPropertyPriority('font-family')];
      t.h1.style.setProperty('font-family', FONTS[cfg.nameFont].stack, 'important');
    }
    // your own picture: positioned and zoomed the way you set it in the editor
    if (isImg) {
      const src = B.image === 'local' ? pbLocalImg() : /^https:\/\//.test(B.image || '') ? B.image : '';
      if (src) {
        imgEl = h('img', { class: 'mx-pimg', src, alt: '', draggable: 'false' });
        const pos = clampNum(B.ix, 0, 100, 50) + '% ' + clampNum(B.iy, 0, 100, 35) + '%';
        Object.assign(imgEl.style, { objectPosition: pos, transformOrigin: pos, transform: 'scale(' + clampNum(B.zoom, 100, 300, 100) / 100 + ')' });
        banner.prepend(imgEl);
        banner.append(h('div', { class: 'mx-pshade', style: { backgroundImage: lay.shade } }));
      }
    }
    // an animated scene as the banner
    if (B.type === 'scene' && SCENES[B.scene]) {
      const cv = h('canvas', { class: 'mx-pscene' });
      banner.prepend(cv);
      banner.append(h('div', { class: 'mx-pshade', style: { backgroundImage: lay.shade } }));
      const R = makeSceneRenderer(cv);
      if (R) {
        c.sceneR = R;
        const sid = B.scene, pal = sceneColors({ accent: lay.colors[0], accent2: lay.colors[1], bg: lay.colors[2] });
        const fit = () => { const r = hd.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, 1.5) * 0.7; cv.width = Math.max(32, Math.round(r.width * k)); cv.height = Math.max(32, Math.round(r.height * k)); };
        fit(); c.sceneFit = fit;
        if (SCENES[sid].tex && state.track.cover) loadImg(hiRes(state.track.cover)).then((im) => im && R.setImage(im));
        let st = 10, lastS = performance.now(), acc = 0;
        const loop = (now) => {
          if (!cv.isConnected) { R.dispose(); return; }
          c.sceneRaf = requestAnimationFrame(loop);
          const dt = Math.min(0.1, (now - lastS) / 1000); lastS = now; acc += dt;
          if (acc < 1 / 30 || document.hidden || (opts.preview && !(panel && panel.classList.contains('open')))) return;
          st += acc * 0.9; acc = 0;
          try { R.draw(sid, st, pal); } catch { cancelAnimationFrame(c.sceneRaf); }
        };
        c.sceneRaf = requestAnimationFrame(loop);
      }
    }
    // a visualizer as the banner: moves with the song you're playing
    if (B.type === 'visualizer' && opts.own) {
      const cv = h('canvas', { class: 'mx-pscene mx-pviz' });
      banner.prepend(cv);
      banner.append(h('div', { class: 'mx-pshade', style: { backgroundImage: lay.shade } }));
      vizMount(cv, vizById(B.vizId) || vizById('aurora'), 'background', { fps: opts.preview ? 30 : 60 });
    }
    // image looks
    const look = LOOKS.some(([k]) => k === B.look) ? B.look : 'natural';
    if (look !== 'natural') {
      banner.classList.add('mx-plook-' + look);
      if (look === 'tint' || look === 'duotone') banner.append(h('div', { class: 'mx-ptone', style: { backgroundImage: `linear-gradient(135deg, ${lay.colors[0]}, ${lay.colors[1]})` } }));
      if (look === 'cinematic') banner.append(h('div', { class: 'mx-pvig' }));
    }
    // taller banner
    const wantH = !opts.preview && HEIGHT_PX[B.height];
    if (wantH) {
      c.grown = [hd.style.getPropertyValue('height'), hd.style.getPropertyValue('min-height'), hd.style.getPropertyValue('padding-top')];
      hd.style.setProperty('min-height', Math.max(Math.round(hd.getBoundingClientRect().height), wantH) + 'px', 'important');
      hd.style.setProperty('height', 'auto', 'important');
    }
    // parallax: the banner drifts slower than the page and fades as you scroll
    if (cfg.parallax && !opts.preview) {
      let sc = hd.parentElement;
      while (sc && sc !== document.documentElement) {
        const o = getComputedStyle(sc).overflowY;
        if (o === 'auto' || o === 'scroll' || o === 'overlay') break;
        sc = sc.parentElement;
      }
      if (sc && sc !== document.documentElement) {
        const onScroll = () => {
          const y = Math.max(0, sc.scrollTop), hh = hd.offsetHeight || 300;
          banner.style.transform = `translate3d(0, ${Math.round(y * 0.42)}px, 0) scale(${(1 + Math.min(y, hh) * 0.00025).toFixed(4)})`;
          wrap.style.opacity = String(Math.max(0, 1 - y / (hh * 1.15)).toFixed(3));
        };
        sc.addEventListener('scroll', onScroll, { passive: true });
        c.unscroll = () => sc.removeEventListener('scroll', onScroll);
        onScroll();
      }
    }
    // intro: the banner settles in and the name rises when you open a profile
    if (opts.intro && cfg.intro && !opts.preview) {
      hd.classList.add('mx-pintro');
      c.introTimer = setTimeout(() => hd.classList.remove('mx-pintro'), 1800);
    }
    // photo ring
    let ring = null;
    const place = () => {
      if (!ring || !t.avatar || !t.avatar.isConnected) return;
      const hr = hd.getBoundingClientRect(), ar = t.avatar.getBoundingClientRect(), pad = 7;
      Object.assign(ring.style, { left: ar.left - hr.left - hd.clientLeft - pad + 'px', top: ar.top - hr.top - hd.clientTop - pad + 'px', width: ar.width + pad * 2 + 'px', height: ar.height + pad * 2 + 'px' });
    };
    const shape = cfg.deco === 'vinyl' ? 'circle' : SHAPE_RADIUS[cfg.shape] ? cfg.shape : 'circle';
    if (t.avatar && shape !== 'circle') {
      const ar = t.avatar.getBoundingClientRect();
      c.shaped = [];
      for (let el = t.avatar; el && el !== hd; el = el.parentElement) {
        const r = el.getBoundingClientRect();
        if (Math.abs(r.width - ar.width) > 6 || Math.abs(r.height - ar.height) > 6) break;
        c.shaped.push([el, el.style.getPropertyValue('border-radius'), el.style.getPropertyPriority('border-radius')]);
        el.style.setProperty('border-radius', SHAPE_RADIUS[shape], 'important');
      }
    }
    if (cfg.ring !== 'none' && t.avatar) { ring = h('div', { class: 'mx-pring mx-pring-' + cfg.ring, 'aria-hidden': 'true', style: { borderRadius: shape === 'circle' ? '50%' : `calc(${SHAPE_RADIUS[shape]} + 4px)` } }); hd.append(ring); c.added.push(ring); place(); }
    // Beat ring: grows with the bass and flashes on each beat of what you're playing
    if (ring && cfg.ring === 'beat' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      audioUse(true);
      c.beatOff = () => { audioUse(false); c.beatOff = null; };
      const beat = (now) => {
        if (!ring.isConnected) { if (c.beatOff) c.beatOff(); return; }
        c.beatRaf = requestAnimationFrame(beat);
        if (document.hidden) return;
        const a = audioTick(now);
        ring.style.transform = `scale(${(1 + a.bass * 0.07 + a.pulse * 0.045).toFixed(4)})`;
        ring.style.setProperty('--mx-beat', (0.25 + a.level * 0.5 + a.pulse * 0.6).toFixed(3));
      };
      c.beatRaf = requestAnimationFrame(beat);
    }
    if (cfg.deco && cfg.deco !== 'none' && t.avatar) startDeco(c, hd, t.avatar, cfg.deco, [lay.colors[0], lay.colors[1]], opts);
    // Discord-style: animated photo, profile effect, profile theme
    if (cfg.anim && opts.own && t.avatar) startAnimPhoto(c, hd, t.avatar, shape);
    if (cfg.pfx && cfg.pfx !== 'none') {
      if (opts.intro || opts.preview) startPfx(c, hd, cfg.pfx, [lay.colors[0], lay.colors[1]], cfg.pfxLoop);
      else if (cfg.pfxLoop) startPfx(c, hd, cfg.pfx, [lay.colors[0], lay.colors[1]], true, false);
    }
    if (cfg.theme && cfg.theme.on && !opts.preview) applyProfileTheme(c, hd, cfg.theme);
    // Spotify's header keeps settling for a moment (fonts, lazy content), which moves the photo without resizing it
    c.settle = setInterval(() => { c.placeAnim && c.placeAnim(); }, 400);
    c.settleStop = setTimeout(() => { clearInterval(c.settle); c.settle = setInterval(() => { c.placeAnim && c.placeAnim(); }, 2500); }, 4000);
    if (c.placeAnim || c.sizePfx) {
      c.ro2 = new ResizeObserver(() => { c.placeAnim && c.placeAnim(); c.sizePfx && c.sizePfx(); });
      c.ro2.observe(hd);
      if (t.avatar) c.ro2.observe(t.avatar);
    }
    // tagline / now playing (own page), or a small "styled with Mxdify" chip (someone else's page)
    if (t.h1) {
      let tag = null;
      const stNow = opts.own ? statusNow(cfg.status) : null;
      if (opts.own && (cfg.tagline.trim() || cfg.nowPlaying || stNow)) {
        const now = cfg.nowPlaying ? h('span', { class: 'mx-pnow', title: 'What you are listening to (only you see this)' }) : null;
        const stEl = stNow && h('span', { class: 'mx-pstatus', title: 'Your status' }, h('i', { style: { background: stNow.color } }), h('b', null, stNow.label), stNow.note && h('span', null, stNow.note));
        tag = h('div', { class: 'mx-ptag' }, stEl, cfg.tagline.trim() && h('span', { class: 'mx-ptext' }, cfg.tagline.trim().slice(0, 90)), now);
        if (now) {
          const upd = () => {
            const tr = opts.preview && !state.track.title ? { title: 'Your current song', artist: 'Artist', playing: true } : state.track;
            if (!tr.title) { now.style.display = 'none'; return; }
            now.style.display = '';
            now.classList.toggle('paused', !tr.playing);
            const key = tr.title + '|' + tr.artist + '|' + tr.playing;
            if (now.dataset.k === key) return;
            now.dataset.k = key;
            now.replaceChildren(h('i', null, h('u'), h('u'), h('u')), tr.playing ? 'Listening to ' : 'Paused on ', h('b', null, tr.title), tr.artist ? ' · ' + tr.artist : '');
          };
          upd(); c.tagTimer = setInterval(upd, 1500);
        }
      } else if (!opts.own && opts.owner) {
        tag = h('div', { class: 'mx-ptag' }, h('span', { class: 'mx-pchip', title: 'Shared by @' + opts.owner + ' on GitHub' }, h('span', { class: 'mx-dot' }), 'Styled with Mxdify',
          h('button', { onClick: () => { S.profile.hidden = [...new Set([...S.profile.hidden, opts.id])]; save(); profClearPage(); toast('Hidden. Show it again from Mxdify → Profile.'); } }, 'Hide')));
      }
      if (tag) { t.h1.after(tag); c.added.push(tag); }
      // badges, weekly stats and your profile song (only on your own page)
      if (opts.own && (cfg.badges || cfg.stats || cfg.song || cfg.level)) {
        const f = opts.preview && !loadHistory().length ? { weekSecs: 45240, weekPlays: 213, weekTop: 'Your top artist', totalSecs: 512 * 3600, top: [] } : listeningFacts();
        const meta = tag || h('div', { class: 'mx-ptag' });
        if (cfg.level && f.totalSecs > 0) {
          const L = levelOf(f.totalSecs);
          meta.append(h('span', { class: 'mx-plevel', title: `${fmtHours(f.totalSecs)} listened in total. ${L.toNext.toFixed(L.toNext < 10 ? 1 : 0)} h to level ${L.lv + 1}. Only you see this.` },
            h('b', null, 'Level ' + L.lv), ' ' + L.title, h('span', { class: 'mx-plbar' }, h('i', { style: { width: Math.round(L.pct * 100) + '%' } }))));
        }
        if (cfg.stats && f.weekPlays > 0) meta.append(h('span', { class: 'mx-pstat', title: 'From your listening on this computer. Only you see this.' },
          h('b', null, fmtHours(f.weekSecs)), ' this week · ', h('b', null, String(f.weekPlays)), ' songs', f.weekTop ? [' · mostly ', h('b', null, f.weekTop)] : ''));
        if (cfg.badges) for (const [ic, label, how, got] of (opts.preview && !loadHistory().length ? [['clock', '100 hours', '', true], ['moon', 'Night owl', '', true], ['flame', '7-day streak', '', true]] : profileBadges(f))) {
          if (!got) continue;
          const b = h('span', { class: 'mx-pbadge', title: how }); b.innerHTML = BADGE_ICONS[ic]; b.append(label); meta.append(b);
        }
        if (cfg.song && cfg.song.t) {
          const m = String(cfg.song.url || '').match(/track\/([A-Za-z0-9]{22})/);
          meta.append(h('button', { class: 'mx-psong', title: m ? 'Play your profile song' : '', onClick: () => { if (!m) return; if (IS_WEB) openUrl(cfg.song.url); else location.href = 'spotify:track:' + m[1]; } },
            cfg.song.c ? h('img', { src: cfg.song.c, alt: '' }) : null, h('span', null, h('small', null, 'Profile song'), h('b', null, cfg.song.t), ' · ', cfg.song.a), m && h('i', null, '▶')));
        }
        if (!tag && meta.childNodes.length) { t.h1.after(meta); c.added.push(meta); }
      }
    }
    // sections under the header (your own page): About me, Your week, On repeat
    if (opts.own && !opts.preview && (cfg.onRepeat || cfg.week || (cfg.top4 || []).length || (cfg.about && (cfg.about.text || (cfg.about.links || []).length)))) {
      const f = listeningFacts();
      const extra = h('div', { class: 'mx-pextra' });
      ['--mx-c1', '--mx-c2', '--mx-c3'].forEach((k) => extra.style.setProperty(k, hd.style.getPropertyValue(k)));
      const duo = [];
      const ab = cfg.about || {};
      const links = (ab.links || []).filter((l) => /^https:\/\//.test(l.u || ''));
      if ((ab.text || '').trim() || links.length) {
        const chips = links.map((l) => {
          const b = h('button', { title: l.u, onClick: () => openUrl(l.u) });
          b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/></svg>';
          b.append((LINK_KINDS.find(([k]) => k === l.k) || [0, 'Link'])[1]);
          return b;
        });
        duo.push(h('div', { class: 'mx-pcard mx-pabout' }, h('h2', null, 'About'), (ab.text || '').trim() && h('p', null, ab.text.trim().slice(0, 300)), chips.length > 0 && h('div', { class: 'mx-plinks' }, chips)));
      }
      if (cfg.week && f.weekPlays > 0) {
        const max = Math.max(1, ...f.days7.map((d) => d.secs)), hmax = Math.max(1, ...f.hours);
        const busy = f.days7.reduce((a, b) => (b.secs > a.secs ? b : a));
        const peak = f.hours.indexOf(Math.max(...f.hours));
        const hourName = (hh) => (hh % 12 || 12) + (hh < 12 ? ' am' : ' pm');
        duo.push(h('div', { class: 'mx-pcard mx-pweek' },
          h('h2', null, 'Your week in music'),
          h('p', { class: 'sub' }, h('b', null, fmtHours(f.weekSecs)), ' in 7 days · busiest on ', h('b', null, busy.long), ' · most often around ', h('b', null, hourName(peak))),
          h('div', { class: 'mx-pbars' }, f.days7.map((d, i) => h('div', { class: i === 6 ? 'today' : '', title: d.long + ': ' + fmtHours(d.secs) }, h('i', { style: { height: Math.round(Math.max(4, (d.secs / max) * 100)) + 'px' } }), h('span', null, d.short)))),
          h('div', { class: 'mx-phours', title: 'When you listen (last 30 days)' }, f.hours.map((v, hh) => h('i', { title: hourName(hh), style: { opacity: (0.12 + 0.88 * (v / hmax)).toFixed(2) } }))),
          h('div', { class: 'mx-phlab' }, h('span', null, '12 am'), h('span', null, '6 am'), h('span', null, '12 pm'), h('span', null, '6 pm'), h('span', null, '11 pm'))));
      }
      const top4 = (cfg.top4 || []).filter((x) => x && x.t).slice(0, 4);
      if (top4.length) {
        extra.append(h('section', { class: 'mx-ptop4' },
          h('div', { class: 'mx-prh' }, h('h2', null, 'My top ' + top4.length), h('span', null, 'Picked by you')),
          h('div', { class: 'mx-p4row' }, top4.map((r, i) => {
            const id = trackIdOf(r.url);
            const play = () => { if (!id) return; if (IS_WEB) openUrl(r.url); else location.href = 'spotify:track:' + id; };
            return h('div', { class: 'mx-p4' },
              coverBg(h('button', { class: 'mx-p4cover', title: id ? 'Play ' + r.t : r.t, onClick: play }, h('span', null, String(i + 1)), id && h('i', null, '▶')), r.c, r.url, songKey(r.t, r.a)),
              h('b', null, r.t), h('small', null, r.a));
          }))));
      }
      if (duo.length) extra.append(h('div', { class: 'mx-pduo' + (duo.length === 1 ? ' one' : '') }, duo));
      if (cfg.onRepeat && f.top.length >= 3 && f.top[0].n >= 2) {
        extra.append(h('section', { class: 'mx-prepeat' },
          h('div', { class: 'mx-prh' }, h('h2', null, 'On repeat this week'), h('span', null, 'Only you see this')),
          h('div', { class: 'mx-prow' }, f.top.map((r, i) => h('div', { class: 'mx-prc' },
            coverBg(h('div', { class: 'mx-prcover' }, h('span', null, '#' + (i + 1)), h('em', null, r.n + (r.n === 1 ? ' play' : ' plays'))), r.c, r.u, songKey(r.t, r.a)),
            h('b', null, r.t), h('small', null, r.a))))));
      }
      if (extra.children.length) { placeShelf(hd, extra); c.added.push(extra); }
    }
    // animated effect inside the banner
    if (cfg.effect !== 'none' && hasFx(cfg.effect)) {
      const cv = h('canvas', { class: 'mx-pfx', 'aria-hidden': 'true' });
      hd.append(cv); c.added.push(cv);
      const W = makeWorld();
      const size = () => {
        const r = hd.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        W.w = Math.max(50, r.width); W.h = Math.max(50, r.height);
        cv.width = Math.round(W.w * dpr); cv.height = Math.round(W.h * dpr);
        W.ctx = cv.getContext('2d'); W.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        fxReset(W, cfg.effect, clampNum(cfg.density, 10, 100, 60));
      };
      size(); c.size = size;
      const C = effectColorsFor(lay.colors[0], lay.colors[1]);
      let last = 0;
      const step = (now) => {
        if (!cv.isConnected) return;
        const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
        const visible = !document.hidden && (!opts.preview || (panel && panel.classList.contains('open')));
        if (visible) fxStep(W, dt, C);
        c.raf = requestAnimationFrame(step);
      };
      c.raf = requestAnimationFrame(step);
    }
    const fitHeight = () => {
      if (opts.preview || !t.h1) return;
      const hr = hd.getBoundingClientRect(), box = t.h1.parentElement.getBoundingClientRect();
      if (box.top < hr.top + 12 && !c.fit) {
        c.fit = true;
        if (!c.grown) c.grown = [hd.style.getPropertyValue('height'), hd.style.getPropertyValue('min-height'), hd.style.getPropertyValue('padding-top')];
        hd.style.setProperty('min-height', Math.round(hr.height) + 'px', 'important');
        hd.style.setProperty('height', 'auto', 'important');
        hd.style.setProperty('padding-top', '28px', 'important');
      }
    };
    requestAnimationFrame(fitHeight);
    if (window.ResizeObserver) {
      let lastW = 0, lastH = 0;
      c.ro = new ResizeObserver(() => {
        const r = hd.getBoundingClientRect();
        if (Math.abs(r.width - lastW) < 2 && Math.abs(r.height - lastH) < 2) return;
        lastW = r.width; lastH = r.height;
        if (cfg.banner.type === 'covers') paint();
        place(); c.size && c.size(); c.placeDeco && c.placeDeco(); c.sceneFit && c.sceneFit();
      });
      c.ro.observe(hd);
      if (t.avatar) c.ro.observe(t.avatar);
    }
    return c;
  }
  function undecorate(c) {
    if (!c) return;
    cancelAnimationFrame(c.raf); cancelAnimationFrame(c.decoRaf); cancelAnimationFrame(c.sceneRaf); if (c.sceneR) { c.sceneR.dispose(); c.sceneR = null; } cancelAnimationFrame(c.beatRaf); if (c.beatOff) c.beatOff(); if (c.ro) c.ro.disconnect(); clearInterval(c.tagTimer);
    cancelAnimationFrame(c.pfxRaf); if (c.ro2) c.ro2.disconnect(); clearInterval(c.settle); clearTimeout(c.settleStop);
    if (c.themeRoot) { c.themeRoot.classList.remove('mx-ptheme'); c.themeRoot.style.removeProperty('--mx-t1'); c.themeRoot.style.removeProperty('--mx-t2'); }
    c.added.forEach((el) => el.remove());
    const hd = c.header;
    hd.querySelectorAll(':scope > .mx-pz, :scope > .mx-pz1').forEach((e) => e.classList.remove('mx-pz', 'mx-pz1'));
    if (c.bands) for (const [el, cls] of c.bands) el.classList.remove(cls);
    if (c.unscroll) c.unscroll();
    clearTimeout(c.introTimer); hd.classList.remove('mx-pintro');
    if (c.shaped) for (const [el, v, pr] of c.shaped) { if (v) el.style.setProperty('border-radius', v, pr); else el.style.removeProperty('border-radius'); }
    if (c.grown) ['height', 'min-height', 'padding-top'].forEach((k, i) => (c.grown[i] ? hd.style.setProperty(k, c.grown[i]) : hd.style.removeProperty(k)));
    if (c.vinyl) c.vinyl.classList.remove('mx-pvinyl');
    if (c.oldFont && c.h1) { if (c.oldFont[0]) c.h1.style.setProperty('font-family', c.oldFont[0], c.oldFont[1]); else c.h1.style.removeProperty('font-family'); }
    hd.classList.remove('mx-prof', 'mx-prel', 'mx-pmove-g', 'mx-pmove-a');
    PVARS.forEach((k) => hd.style.removeProperty(k));
    hd.querySelectorAll('.mx-pb-bg').forEach((e) => e.classList.remove('mx-pb-bg'));
    if (c.h1) c.h1.classList.remove(...NAME_STYLES.map(([k]) => 'mx-pname-' + k));
  }


  /* ================================================================
   * Discord-style profile extras: profile effects, a profile theme, an animated photo
   * and a playlist cover maker (covers you upload to Spotify yourself, so everyone sees them).
   * ================================================================ */
  const PFX = [['none', 'None'], ['confetti', 'Confetti'], ['petals', 'Falling petals'], ['hearts', 'Floating hearts'], ['sparkle', 'Sparkles'], ['lightning', 'Lightning'], ['pixels', 'Pixel rain'], ['bubbles', 'Bubbles']];
  const THEME_PRESETS = [['#4dffc3', '#7c4dff'], ['#ff4f8b', '#ffb347'], ['#38b6ff', '#0b3d91'], ['#ff8fb3', '#b48cff'], ['#39ff6a', '#0a3d1f'], ['#ffd479', '#ff5a4e']];

  /* --- profile effects: a burst over the whole header when the page opens --- */
  function startPfx(c, hd, kind, cols, keep, burst = true) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = h('canvas', { class: 'mx-ppfx', 'aria-hidden': 'true' });
    hd.append(cv); c.added.push(cv);
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    c.sizePfx = () => { const r = hd.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr)); };
    c.sizePfx();
    const rnd = (a, b) => a + Math.random() * (b - a);
    const pal = [cols[0], cols[1], '#ffffff', mix(cols[0], cols[1], 0.5), '#ffd166'];
    const P = [];
    let bolts = [], flash = 0, nextBolt = 0;
    const t0 = performance.now() - (burst ? 0 : 3000); // no burst: start straight in the gentle part
    let last = performance.now(), acc = 0;
    const add = (burst) => {
      const p = { x: 0, y: 0, vx: 0, vy: 0, r: 4, rot: rnd(0, 6.28), vr: rnd(-4, 4), life: 1, age: 0, max: rnd(2.5, 4.5), col: pal[(Math.random() * pal.length) | 0], ph: rnd(0, 6.28) };
      switch (kind) {
        case 'confetti':
          if (burst) Object.assign(p, { x: W * 0.5 + rnd(-W * 0.1, W * 0.1), y: H * 0.62, vx: rnd(-1, 1) * W * 0.55, vy: rnd(-1.15, -0.45) * H, r: rnd(3, 5.5), max: rnd(2.4, 3.6) });
          else Object.assign(p, { x: rnd(0, W), y: -10, vx: rnd(-20, 20), vy: rnd(30, 60), r: rnd(3, 5), max: 6 });
          break;
        case 'petals': Object.assign(p, { x: rnd(-W * 0.2, W * 0.8), y: rnd(-30, -5), vx: rnd(25, 70), vy: rnd(28, 70), r: rnd(3.5, 6), col: Math.random() < 0.6 ? '#ffc2d6' : '#ff9ec0', max: 9 }); break;
        case 'hearts': Object.assign(p, { x: rnd(W * 0.05, W * 0.95), y: H + 10, vx: rnd(-10, 10), vy: rnd(-95, -45), r: rnd(5, 11), col: [cols[0], cols[1], '#ff4d6d'][(Math.random() * 3) | 0], max: rnd(3, 5) }); break;
        case 'sparkle': Object.assign(p, { x: rnd(0, W), y: rnd(0, H), r: rnd(3, 8), max: rnd(0.8, 1.6), col: Math.random() < 0.5 ? '#ffffff' : cols[0] }); break;
        case 'pixels': Object.assign(p, { x: Math.round(rnd(0, W) / 8) * 8, y: rnd(-H * 0.6, -8), vy: rnd(140, 280), r: 4, max: 5 }); break;
        case 'bubbles': Object.assign(p, { x: rnd(0, W), y: H + 12, vx: rnd(-8, 8), vy: rnd(-70, -30), r: rnd(4, 12), col: Math.random() < 0.5 ? cols[0] : cols[1], max: 7 }); break;
        default: return;
      }
      P.push(p);
    };
    const bolt = () => {
      const pts = []; let x = rnd(W * 0.1, W * 0.9), y = 0;
      while (y < H * rnd(0.6, 1)) { pts.push([x, y]); x += rnd(-W * 0.05, W * 0.05); y += rnd(H * 0.06, H * 0.14); }
      pts.push([x, y]);
      bolts.push({ pts, life: 1 }); flash = 0.35;
    };
    const heart = (x, y, r) => { ctx.beginPath(); ctx.moveTo(x, y + r * 0.9); ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.8, y - r * 1.3, x, y - r * 0.45); ctx.bezierCurveTo(x + r * 0.8, y - r * 1.3, x + r * 1.5, y - r * 0.1, x, y + r * 0.9); ctx.fill(); };
    const star = (x, y, r) => { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); };
    const BURST = { confetti: 170, petals: 55, hearts: 40, sparkle: 70, pixels: 140, bubbles: 45, lightning: 0 }[kind] || 0;
    const KEEP = { confetti: 3, petals: 4, hearts: 2, sparkle: 6, pixels: 10, bubbles: 2.5, lightning: 0 }[kind] || 0; // per second afterwards
    if (kind === 'confetti' && burst) for (let i = 0; i < BURST; i++) add(true);
    const step = (now) => {
      if (!cv.isConnected) return;
      c.pfxRaf = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (document.hidden) return;
      const age = (now - t0) / 1000, bursting = age < 2.6;
      if (kind !== 'confetti' || !bursting) {
        acc += dt * (bursting ? BURST / 2.6 : keep ? KEEP : 0);
        while (acc >= 1) { add(bursting); acc -= 1; }
      }
      if (kind === 'lightning' && ((bursting && (age > nextBolt)) || (keep && !bursting && age > nextBolt))) { bolt(); nextBolt = age + (bursting ? rnd(0.4, 0.9) : rnd(5, 9)); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${(flash * 0.5).toFixed(3)})`; ctx.fillRect(0, 0, W, H); flash = Math.max(0, flash - dt * 1.6); }
      for (const b of bolts) {
        ctx.save(); ctx.globalAlpha = b.life; ctx.lineJoin = 'round';
        for (const [w, col] of [[7, mix(cols[0], '#ffffff', 0.2)], [2.2, '#ffffff']]) {
          ctx.strokeStyle = col; ctx.lineWidth = w; ctx.shadowColor = cols[0]; ctx.shadowBlur = w > 3 ? 18 : 0;
          ctx.beginPath(); b.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
        }
        ctx.restore(); b.life -= dt * 3.2;
      }
      bolts = bolts.filter((b) => b.life > 0);
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        p.age += dt;
        if (p.age > p.max || p.y > H + 30 || p.y < -60 && p.vy < 0) { P.splice(i, 1); continue; }
        const fade = Math.min(1, (p.max - p.age) / 0.6, p.age / 0.15);
        ctx.globalAlpha = Math.max(0, fade);
        ctx.fillStyle = p.col;
        if (kind === 'confetti') {
          p.vy += H * 1.1 * dt; p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 0.9 * dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.age * 9 + p.ph)); ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9); ctx.restore();
        } else if (kind === 'petals') {
          p.x += (p.vx + Math.sin(p.age * 2 + p.ph) * 30) * dt; p.y += p.vy * dt; p.rot += p.vr * 0.4 * dt;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        } else if (kind === 'hearts') {
          p.x += (p.vx + Math.sin(p.age * 3 + p.ph) * 18) * dt; p.y += p.vy * dt;
          heart(p.x, p.y, p.r);
        } else if (kind === 'sparkle') {
          const k = Math.sin((p.age / p.max) * Math.PI);
          ctx.globalAlpha = k; star(p.x, p.y, p.r * (0.4 + k * 0.6));
        } else if (kind === 'pixels') {
          p.y += p.vy * dt;
          for (let j = 0; j < 4; j++) { ctx.globalAlpha = fade * (1 - j * 0.24); ctx.fillRect(p.x, p.y - j * 9, 7, 7); }
        } else if (kind === 'bubbles') {
          p.x += (p.vx + Math.sin(p.age * 2 + p.ph) * 12) * dt; p.y += p.vy * dt;
          ctx.strokeStyle = p.col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha *= 0.5; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.22, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (!bursting && !keep && !P.length && !bolts.length && flash <= 0) { cancelAnimationFrame(c.pfxRaf); ctx.clearRect(0, 0, W, H); }
    };
    c.pfxRaf = requestAnimationFrame(step);
  }

  /* --- profile theme: two colours that tint the whole profile page --- */
  function applyProfileTheme(c, hd, theme) {
    let sc = hd.parentElement;
    while (sc && sc !== document.documentElement) {
      const o = getComputedStyle(sc).overflowY;
      if (o === 'auto' || o === 'scroll' || o === 'overlay') break;
      sc = sc.parentElement;
    }
    if (!sc || sc === document.documentElement) return;
    let root = hd;
    while (root.parentElement && root.parentElement !== sc) root = root.parentElement;
    root.classList.add('mx-ptheme');
    root.style.setProperty('--mx-t1', hex6(theme.c1) || '#4dffc3');
    root.style.setProperty('--mx-t2', hex6(theme.c2) || '#7c4dff');
    c.themeRoot = root;
  }

  /* --- animated photo (GIF, WebP or a short video): kept on this computer --- */
  const IDB = { db: null };
  function idb() {
    if (IDB.db) return Promise.resolve(IDB.db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('mxdify', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('blobs');
      r.onsuccess = () => { IDB.db = r.result; res(r.result); };
      r.onerror = () => rej(r.error);
    });
  }
  const idbGet = (k) => idb().then((db) => new Promise((res) => { const q = db.transaction('blobs').objectStore('blobs').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); })).catch(() => null);
  const idbSet = (k, v) => idb().then((db) => new Promise((res, rej) => { const t = db.transaction('blobs', 'readwrite'); v == null ? t.objectStore('blobs').delete(k) : t.objectStore('blobs').put(v, k); t.oncomplete = () => res(true); t.onerror = () => rej(t.error); }));
  let animPhoto = { blob: null, url: '', loaded: false };
  async function loadAnimPhoto() {
    if (animPhoto.loaded) return animPhoto;
    animPhoto.loaded = true;
    const b = await idbGet('avatar');
    if (b instanceof Blob) { animPhoto.blob = b; animPhoto.url = URL.createObjectURL(b); }
    return animPhoto;
  }
  async function setAnimPhoto(file) {
    if (file && file.size > 8 * 1024 * 1024) { toast('Pick something under 8 MB'); return false; }
    await idbSet('avatar', file || null);
    if (animPhoto.url) URL.revokeObjectURL(animPhoto.url);
    animPhoto = { blob: file || null, url: file ? URL.createObjectURL(file) : '', loaded: true };
    setPath('profile.anim', !!file);
    profileRefresh();
    return true;
  }
  function startAnimPhoto(c, hd, avatar, shape) {
    loadAnimPhoto().then((A) => {
      if (!A.url || !avatar.isConnected || !c.header.isConnected) return;
      const isVid = /^video\//.test(A.blob.type);
      const media = isVid ? h('video', { src: A.url, muted: true, loop: true, autoplay: true, playsinline: true }) : h('img', { src: A.url, alt: '' });
      if (isVid) { media.muted = true; media.play().catch(() => {}); }
      const el = h('div', { class: 'mx-panim', 'aria-hidden': 'true', style: { borderRadius: SHAPE_RADIUS[shape] || '50%' } }, media);
      hd.append(el); c.added.push(el);
      c.placeAnim = () => {
        const hr = hd.getBoundingClientRect(), ar = avatar.getBoundingClientRect();
        Object.assign(el.style, { left: ar.left - hr.left - hd.clientLeft + 'px', top: ar.top - hr.top - hd.clientTop + 'px', width: ar.width + 'px', height: ar.height + 'px' });
      };
      c.placeAnim();
      if (!c.ro2) { c.ro2 = new ResizeObserver(() => { c.placeAnim && c.placeAnim(); c.sizePfx && c.sizePfx(); }); c.ro2.observe(hd); c.ro2.observe(avatar); }
    });
  }

  /* --- images you upload to Spotify yourself (so everyone sees them) --- */
  function saveBlob(blob, name) {
    const a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const coverState = { style: 'banner', scene: 'aurora', title: '', sub: '', font: 'default', align: 'bottom', grain: true };
  /** A square playlist cover in your profile's style. */
  async function makeCover(size = 1000) {
    const cfg = localCfg(), cols = profColors(cfg), st = coverState;
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const x = cv.getContext('2d');
    const bg = x.createLinearGradient(0, 0, size, size);
    bg.addColorStop(0, cols[0]); bg.addColorStop(0.55, cols[1]); bg.addColorStop(1, mix(cols[1], '#000000', 0.55));
    x.fillStyle = bg; x.fillRect(0, 0, size, size);
    if (st.style === 'scene' || (st.style === 'banner' && cfg.banner.type === 'scene')) {
      const id = st.style === 'scene' ? st.scene : cfg.banner.scene;
      const url = SCENES[id] ? scenePreview(id, sceneColors({ accent: cols[0], accent2: cols[1], bg: cols[2] || '#0b0a12' }), size, size, 14, 0.92) : '';
      const im = url ? await loadImg(url).catch(() => null) : null;
      if (im) x.drawImage(im, 0, 0, size, size);
    } else if (st.style === 'mosaic') {
      const urls = recentCovers(9);
      const n = urls.length >= 9 ? 3 : urls.length >= 4 ? 2 : 1, cell = size / n;
      const ims = await Promise.all(urls.slice(0, n * n).map((u) => loadImg(hiRes(u)).catch(() => null)));
      ims.forEach((im, i) => { if (im) x.drawImage(im, (i % n) * cell, Math.floor(i / n) * cell, cell, cell); });
      x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, size, size);
    } else if (st.style === 'banner' && cfg.banner.type === 'image') {
      const src = cfg.banner.image === 'local' ? pbLocalImg() : cfg.banner.image;
      const im = src ? await loadImg(src).catch(() => null) : null;
      if (im) { const s = Math.max(size / im.naturalWidth, size / im.naturalHeight); x.drawImage(im, (size - im.naturalWidth * s) / 2, (size - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s); }
    } else if (st.style === 'glow') {
      x.fillStyle = '#0b0a12'; x.fillRect(0, 0, size, size);
      for (const [cx, cy, r, col] of [[0.25, 0.3, 0.6, cols[0]], [0.8, 0.75, 0.65, cols[1]]]) {
        const rg = x.createRadialGradient(cx * size, cy * size, 0, cx * size, cy * size, r * size);
        rg.addColorStop(0, vizRgba(col, 0.9)); rg.addColorStop(1, vizRgba(col, 0)); x.fillStyle = rg; x.fillRect(0, 0, size, size);
      }
    }
    if (st.grain) { // a little film grain makes flat colour look printed
      const n = x.getImageData(0, 0, size, size), d = n.data;
      for (let i = 0; i < d.length; i += 4) { const v = (Math.random() - 0.5) * 14; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
      x.putImageData(n, 0, 0);
    }
    const title = st.title.trim(), sub = st.sub.trim();
    if (title) {
      const fam = (FONTS[st.font] && FONTS[st.font].stack) || 'system-ui, -apple-system, "Segoe UI", sans-serif';
      if (st.font !== 'default') { loadProfileFont(st.font); try { await document.fonts.load(`800 40px ${fam.split(',')[0]}`); } catch {} }
      const pad = size * 0.075, maxW = size - pad * 2;
      let fs = size * 0.14;
      x.font = `800 ${fs}px ${fam}`;
      while (x.measureText(title).width > maxW && fs > size * 0.06) { fs -= 2; x.font = `800 ${fs}px ${fam}`; }
      const shade = x.createLinearGradient(0, st.align === 'bottom' ? size * 0.45 : 0, 0, st.align === 'bottom' ? size : size * 0.55);
      shade.addColorStop(st.align === 'bottom' ? 0 : 1, 'rgba(0,0,0,0)'); shade.addColorStop(st.align === 'bottom' ? 1 : 0, 'rgba(0,0,0,.45)');
      if (st.align !== 'center') { x.fillStyle = shade; x.fillRect(0, 0, size, size); }
      x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
      x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = size * 0.02;
      const yT = st.align === 'bottom' ? size - pad - (sub ? fs * 0.55 : 0) : st.align === 'top' ? pad + fs * 0.85 : size / 2 + fs * 0.3;
      x.textAlign = st.align === 'center' ? 'center' : 'left';
      const xT = st.align === 'center' ? size / 2 : pad;
      x.fillText(title, xT, yT);
      if (sub) { x.font = `600 ${Math.round(fs * 0.36)}px ${fam}`; x.globalAlpha = 0.85; x.fillText(sub, xT, st.align === 'top' ? yT + fs * 0.55 : yT + fs * 0.5); x.globalAlpha = 1; }
      x.shadowBlur = 0;
    }
    return cv;
  }

  function profReplayPfx() {
    const cfg = localCfg(), cols = profColors(cfg);
    if (!cfg.pfx || cfg.pfx === 'none') return;
    for (const c of [prof.ctx && prof.ctx.own ? prof.ctx : null, prof.prev]) {
      if (!c || !c.header.isConnected) continue;
      cancelAnimationFrame(c.pfxRaf);
      c.header.querySelectorAll(':scope > .mx-ppfx').forEach((e) => e.remove());
      startPfx(c, c.header, cfg.pfx, cols, cfg.pfxLoop);
    }
  }

  /** The new cards on Mxdify → Profile. */
  function profileExtrasCards(set) {
    const P = S.profile;
    const animIn = h('input', { type: 'file', accept: 'image/gif,image/webp,image/png,video/mp4,video/webm', style: { display: 'none' } });
    animIn.addEventListener('change', async () => { const f = animIn.files && animIn.files[0]; if (f && await setAnimPhoto(f)) { toast('Animated photo on'); renderTab(); } });
    // cover maker
    const cvWrap = h('div', { class: 'covprev' });
    let drawT = 0;
    const redraw = () => { clearTimeout(drawT); drawT = setTimeout(async () => { const cv = await makeCover(520); cvWrap.replaceChildren(cv); }, 120); };
    const field = (key, ph) => { const i = h('input', { type: 'text', value: coverState[key], maxlength: 40, placeholder: ph }); i.addEventListener('input', () => { coverState[key] = i.value; redraw(); }); return i; };
    redraw();
    return [
      h('h3', null, 'Like Discord'),
      card(
        row('Animated photo', P.anim ? 'Your GIF or video plays instead of your photo. Only you and this computer see it.' : 'Use a GIF, animated WebP or a short video as your photo. It stays on this computer.',
          h('div', { class: 'btns', style: { margin: '0' } }, animIn, h('button', { class: 'btn', onClick: () => animIn.click() }, P.anim ? 'Change' : 'Choose file'), P.anim && h('button', { class: 'btn', onClick: async () => { await setAnimPhoto(null); renderTab(); } }, 'Remove')))),
      card(
        row('Profile effect', 'A burst that plays over your profile when it opens.', h('div', { class: 'btns', style: { margin: '0', flexWrap: 'nowrap' } },
          select(PFX, () => P.pfx || 'none', (v) => set('profile.pfx', v, true)),
          (P.pfx || 'none') !== 'none' && h('button', { class: 'btn', title: 'Play it again', onClick: () => profReplayPfx() }, 'Play'))),
        (P.pfx || 'none') !== 'none' && row('Keep it going', 'After the burst, a few keep drifting by.', sw(() => !!P.pfxLoop, (v) => set('profile.pfxLoop', v)))),
      card(
        row('Profile theme', 'Two colours that tint your whole profile page, not just the banner.', sw(() => !!(P.theme && P.theme.on), (v) => set('profile.theme.on', v, true))),
        P.theme && P.theme.on && row('Colours', null, h('div', { class: 'btns', style: { margin: '0', alignItems: 'center' } },
          ...[0, 1].map((i) => { const inp = h('input', { type: 'color', value: hex6(P.theme['c' + (i + 1)]) || '#7c4dff' }); inp.addEventListener('change', () => set('profile.theme.c' + (i + 1), inp.value, true)); return inp; }),
          ...THEME_PRESETS.map(([a, b2]) => h('button', { class: 'thpre', title: 'Use these colours', style: { background: `linear-gradient(135deg, ${a}, ${b2})` }, onClick: () => { setPath('profile.theme.c1', a); set('profile.theme.c2', b2, true); } })))),
        P.theme && P.theme.on && h('div', { class: 'thprev', style: { background: `linear-gradient(180deg, ${mix(P.theme.c1, '#121212', 0.62)} 0%, ${mix(P.theme.c2, '#121212', 0.74)} 55%, #121212 100%)` } }, h('span', null, 'Your profile page'))),
      h('h3', null, 'Playlist covers'),
      card(
        h('div', { class: 'covmk' },
          cvWrap,
          h('div', { class: 'covctl' },
            h('label', null, 'Style', select([['banner', 'Like my banner'], ['scene', 'A scene'], ['glow', 'Glow'], ['mosaic', 'Album mosaic'], ['gradient', 'Gradient']], () => coverState.style, (v) => { coverState.style = v; redraw(); renderTab(); })),
            coverState.style === 'scene' && h('label', null, 'Scene', select(Object.entries(SCENES).filter(([, s]) => !s.tex).map(([k, s]) => [k, s.name]), () => coverState.scene, (v) => { coverState.scene = v; redraw(); })),
            h('label', null, 'Title', field('title', 'e.g. Late night drives')),
            h('label', null, 'Small text', field('sub', 'optional')),
            h('label', null, 'Font', select(NAME_FONTS(), () => coverState.font, (v) => { coverState.font = v; redraw(); })),
            h('label', null, 'Text', select([['bottom', 'Bottom'], ['center', 'Middle'], ['top', 'Top']], () => coverState.align, (v) => { coverState.align = v; redraw(); })),
            h('button', { class: 'btn primary', onClick: async () => { const cv = await makeCover(1000); cv.toBlob((b) => { if (b) { saveBlob(b, (coverState.title.trim() || 'playlist').replace(/[^\w -]+/g, '').slice(0, 40) + ' cover.jpg'); toast('Saved to your Downloads folder'); } }, 'image/jpeg', 0.92); } }, 'Save cover'),
            h('p', { class: 'lead', style: { fontSize: '12px', margin: '4px 0 0' } }, 'In Spotify: open the playlist, click ⋯ → Edit details, then pick this picture. Everyone sees it.')))),
    ];
  }

  /* --- other people's shared looks --- */
  function validateProfile(m, id) {
    if (!m || typeof m !== 'object' || m.type !== 'profile' || m.spotifyUser !== id) return null;
    const b = m.banner && typeof m.banner === 'object' ? m.banner : {};
    const colors = Array.isArray(b.colors) ? b.colors.map((c) => (/^#[0-9a-f]{6}$/i.test(String(c)) ? String(c).toLowerCase() : null)) : [];
    if (colors.length !== 3 || colors.some((c) => !c)) return null;
    const fxType = m.effect && typeof m.effect.type === 'string' && hasFx(m.effect.type) ? m.effect.type : 'none';
    return {
      banner: { type: b.type === 'aurora' ? 'aurora' : b.type === 'scene' && SCENES[b.scene] && !SCENES[b.scene].tex ? 'scene' : 'gradient', scene: SCENES[b.scene] && !SCENES[b.scene].tex ? b.scene : 'aurora', colors, angle: clampNum(b.angle, 0, 360, 135), motion: b.motion !== false, darken: clampNum(b.darken, 0, 80, 35), image: '', height: HEIGHTS.some(([k]) => k === b.height) ? b.height : 'normal', look: 'natural' },
      deco: DECOS.some(([k]) => k === m.deco) ? m.deco : 'none', nameFont: NAME_FONTS().some(([k]) => k === m.nameFont) ? m.nameFont : 'default',
      shape: SHAPES.some(([k]) => k === m.shape) ? m.shape : 'circle', parallax: true, intro: true, week: false, about: null,
      badges: false, stats: false, onRepeat: false, song: null,
      effect: fxType, density: clampNum(m.effect && m.effect.density, 10, 100, 60),
      ring: RINGS.some(([k]) => k === m.ring) ? m.ring : 'none', name: NAME_STYLES.some(([k]) => k === m.name) ? m.name : 'plain',
      tagline: '', nowPlaying: false, // shared looks never carry text or images
      pfx: PFX.some(([k]) => k === m.pfx) ? m.pfx : 'none', pfxLoop: m.pfxLoop === true,
      theme: m.theme && hex6(m.theme.c1) && hex6(m.theme.c2) ? { on: true, c1: hex6(m.theme.c1), c2: hex6(m.theme.c2) } : null, anim: false,
    };
  }
  function pcacheAll() { try { return JSON.parse(localStorage.getItem(PCACHE_KEY) || '{}') || {}; } catch { return {}; } }
  function pcacheGet(id) { const e = pcacheAll()[id]; return e && Date.now() - e.at < 36e5 ? e : null; }
  function pcacheSet(id, rec) {
    try {
      const all = pcacheAll();
      all[id] = { at: Date.now(), rec };
      const keys = Object.keys(all);
      if (keys.length > 200) keys.sort((a, b) => all[a].at - all[b].at).slice(0, keys.length - 200).forEach((k) => delete all[k]);
      localStorage.setItem(PCACHE_KEY, JSON.stringify(all));
    } catch {}
  }
  async function lookupShared(id) {
    const q = `"${id}" in:description topic:${PROFILE_TOPIC}`;
    const res = await getJSON(`https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&per_page=5`);
    const found = [];
    for (const it of ((res && res.items) || []).slice(0, 5)) {
      if (!String(it.description || '').includes(id) || !it.owner) continue;
      let m = null;
      try { m = await getJSON(rawUrl(it, null, 'mxdify-profile.json')); } catch {}
      const cfg = validateProfile(m, id);
      if (cfg) found.push({ owner: it.owner.login, repo: it.full_name, url: it.html_url, cfg });
    }
    // Anyone can claim any Spotify id on GitHub, so if two different people do, show nothing.
    const rec = new Set(found.map((f) => f.owner)).size === 1 ? found[0] : null;
    pcacheSet(id, rec);
    return rec;
  }

  /* --- keeping the page decorated as you browse --- */
  const prof = { ctx: null, prev: null, pending: '', failUntil: 0 };
  function profClearPage() { if (prof.ctx) undecorate(prof.ctx); prof.ctx = null; }
  function profileTick() {
    const P = S.profile;
    if (!P.on && !P.showOthers) return profClearPage();
    const info = detectProfile();
    if (!info) return profClearPage();
    const own = isMine(info);
    const c = prof.ctx;
    if (c && c.header === info.header && c.id === info.id && c.header.classList.contains('mx-prof') && (!c.avatar || c.avatar.isConnected)) {
      if (c.own) { if (P.on && cfgKeyOf(localCfg()) === c.cfgKey) return; }
      else if (P.showOthers && !P.hidden.includes(info.id)) return;
    }
    profClearPage();
    ensureProfileCss(document);
    const fresh = !c || c.id !== info.id;
    if (own) { if (P.on) prof.ctx = Object.assign(decorate(info, localCfg(), { own: true, intro: fresh }), { id: info.id, own: true }); return; }
    if (!P.showOthers || P.hidden.includes(info.id)) return;
    const cached = pcacheGet(info.id);
    if (cached) {
      if (cached.rec) prof.ctx = Object.assign(decorate(info, cached.rec.cfg, { owner: cached.rec.owner, id: info.id, intro: fresh }), { id: info.id, own: false });
      return;
    }
    if (prof.pending || Date.now() < prof.failUntil) return;
    prof.pending = info.id;
    lookupShared(info.id).then(() => { prof.pending = ''; profileTick(); }, () => { prof.pending = ''; prof.failUntil = Date.now() + 90e3; });
  }

  /* --- profile card: a picture of your profile to post anywhere --- */
  function roundRectPath(x, X, Y, W, H, r) { x.beginPath(); x.roundRect(X, Y, W, H, r); }
  async function makeProfileCard() {
    const W = 1200, H = 675, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    const cfg = localCfg(), B = cfg.banner, [c1, c2, c3] = profColors(cfg);
    const F = '"SpotifyMixUITitle", "SpotifyMixUI", "Segoe UI", system-ui, sans-serif';
    // background: your banner
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, mix(c1, '#000000', 0.25)); g.addColorStop(0.55, mix(c2, '#000000', 0.45)); g.addColorStop(1, mix(c3, '#000000', 0.7));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    let bg = null;
    try {
      if (B.type === 'scene' && SCENES[B.scene] && !SCENES[B.scene].tex) bg = await loadImg(scenePreview(B.scene, sceneColors({ accent: c1, accent2: c2, bg: c3 }), 960, 540, 14, 0.9));
      else if (B.type === 'image') bg = await loadImg(B.image === 'local' ? pbLocalImg() : B.image);
      else if (B.type === 'covers') { const cs = recentCovers(1); if (cs[0]) bg = await loadImg(hiRes(cs[0])); }
    } catch {}
    if (bg) {
      const k = Math.max(W / bg.width, H / bg.height), bw = bg.width * k, bh = bg.height * k;
      x.save(); if (B.type === 'covers') x.filter = 'blur(28px) saturate(140%)';
      x.drawImage(bg, (W - bw) / 2, (H - bh) / 2, bw, bh); x.restore();
    }
    const shade = x.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, 'rgba(0,0,0,.15)'); shade.addColorStop(1, 'rgba(0,0,0,.72)');
    x.fillStyle = shade; x.fillRect(0, 0, W, H);
    const glow = x.createRadialGradient(250, 260, 20, 250, 260, 420);
    glow.addColorStop(0, rgbaOf(c1, 0.35)); glow.addColorStop(1, rgbaOf(c1, 0));
    x.fillStyle = glow; x.fillRect(0, 0, W, H);
    // photo
    const mine = prof.ctx && prof.ctx.own ? prof.ctx : null;
    const name = (mine && mine.h1 && mine.h1.textContent.trim()) || widgetName() || 'Me';
    const wimg = $('[data-testid="user-widget-link"] img');
    const src = (mine && mine.avatar && mine.avatar.tagName === 'IMG' && mine.avatar.src) || (wimg && wimg.src) || '';
    const av = src ? await loadImg(hiRes(src)) : null;
    const AX = 90, AY = 110, AS = 250, rad = { circle: AS / 2, squircle: AS * 0.34, rounded: AS * 0.16 }[cfg.shape] ?? AS / 2;
    x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 40; x.shadowOffsetY = 14;
    roundRectPath(x, AX, AY, AS, AS, rad); x.fillStyle = mix(c2, '#000000', 0.4); x.fill(); x.restore();
    x.save(); roundRectPath(x, AX, AY, AS, AS, rad); x.clip();
    if (av) { const k = Math.max(AS / av.width, AS / av.height); x.drawImage(av, AX + (AS - av.width * k) / 2, AY + (AS - av.height * k) / 2, av.width * k, av.height * k); }
    else { x.fillStyle = '#fff'; x.font = `800 120px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name.slice(0, 1).toUpperCase(), AX + AS / 2, AY + AS / 2 + 6); }
    x.restore();
    if (cfg.ring !== 'none') {
      const rg = x.createLinearGradient(AX, AY, AX + AS, AY + AS); rg.addColorStop(0, c1); rg.addColorStop(1, c2);
      x.save(); x.strokeStyle = rg; x.lineWidth = 7; x.shadowColor = c1; x.shadowBlur = 24;
      roundRectPath(x, AX - 9, AY - 9, AS + 18, AS + 18, rad + 9); x.stroke(); x.restore();
    }
    // name, status, tagline
    const TX = AX + AS + 60, maxW = W - TX - 70;
    let y = 150;
    const st = statusNow(cfg.status);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    if (st) {
      x.font = `700 22px ${F}`;
      const label = st.label + (st.note ? '  ·  ' + st.note : '');
      const tw = Math.min(maxW, x.measureText(label).width + 52);
      x.fillStyle = 'rgba(0,0,0,.38)'; roundRectPath(x, TX, y - 30, tw, 42, 21); x.fill();
      x.fillStyle = st.color; x.beginPath(); x.arc(TX + 22, y - 9, 6.5, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#fff'; x.fillText(label, TX + 38, y, maxW - 52);
      y += 22;
    }
    let size = 96;
    x.font = `900 ${size}px ${F}`;
    while (size > 44 && x.measureText(name).width > maxW) { size -= 4; x.font = `900 ${size}px ${F}`; }
    y += size * 0.95;
    const ng = x.createLinearGradient(TX, 0, TX + Math.min(maxW, x.measureText(name).width), 0);
    ng.addColorStop(0, '#ffffff'); ng.addColorStop(1, mix(c1, '#ffffff', 0.35));
    x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 24; x.fillStyle = cfg.name === 'plain' ? '#fff' : ng; x.fillText(name, TX, y, maxW); x.restore();
    if ((cfg.tagline || '').trim()) {
      x.font = `500 26px ${F}`; x.fillStyle = 'rgba(255,255,255,.85)';
      y += 46; x.fillText(cfg.tagline.trim().slice(0, 90), TX, y, maxW);
    }
    // level + this week
    const f = listeningFacts();
    y += 58;
    if (cfg.level && f.totalSecs > 0) {
      const L = levelOf(f.totalSecs);
      x.font = `800 24px ${F}`; x.fillStyle = '#fff';
      const lt = 'Level ' + L.lv + '  ' + L.title;
      x.fillText(lt, TX, y);
      const bx = TX + x.measureText(lt).width + 18;
      x.fillStyle = 'rgba(255,255,255,.22)'; roundRectPath(x, bx, y - 15, 160, 10, 5); x.fill();
      const lg = x.createLinearGradient(bx, 0, bx + 160, 0); lg.addColorStop(0, c1); lg.addColorStop(1, c2);
      x.fillStyle = lg; roundRectPath(x, bx, y - 15, Math.max(10, 160 * L.pct), 10, 5); x.fill();
      y += 40;
    }
    if (f.weekPlays > 0) {
      x.font = `500 22px ${F}`; x.fillStyle = 'rgba(255,255,255,.78)';
      x.fillText(`${fmtHours(f.weekSecs)} this week  ·  ${f.weekPlays} songs${f.weekTop ? '  ·  mostly ' + f.weekTop : ''}`, TX, y, maxW);
    }
    // bottom: my top 4 (or what's on repeat)
    const picks = ((cfg.top4 || []).filter((r) => r && r.t).length ? cfg.top4.filter((r) => r && r.t) : f.top.map((r) => ({ t: r.t, a: r.a, c: r.c, url: r.u }))).slice(0, 4);
    if (picks.length) {
      const S2 = 112, gap = 22, by = H - S2 - 74;
      x.font = `800 20px ${F}`; x.fillStyle = 'rgba(255,255,255,.9)';
      x.fillText((cfg.top4 || []).some((r) => r && r.t) ? 'My top ' + picks.length : 'On repeat', AX, by - 16);
      for (let i = 0; i < picks.length; i++) {
        const r = picks[i], px = AX + i * (S2 + gap + 150);
        const im = await loadImg(sharpCover(r.c, r.url, 'mid', songKey(r.t, r.a)));
        x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 20; x.shadowOffsetY = 8;
        roundRectPath(x, px, by, S2, S2, 10); x.fillStyle = '#2a2a33'; x.fill(); x.restore();
        if (im) { x.save(); roundRectPath(x, px, by, S2, S2, 10); x.clip(); x.drawImage(im, px, by, S2, S2); x.restore(); }
        x.fillStyle = '#fff'; x.font = `700 19px ${F}`; x.fillText(r.t, px + S2 + 14, by + 46, 140);
        x.fillStyle = 'rgba(255,255,255,.7)'; x.font = `500 16px ${F}`; x.fillText(r.a || '', px + S2 + 14, by + 72, 140);
      }
    }
    // footer
    x.font = `700 17px ${F}`; x.fillStyle = 'rgba(255,255,255,.6)'; x.textAlign = 'right';
    x.fillText('Made with Mxdify', W - 44, H - 32);
    return cv;
  }
  const rgbaOf = (hex, a) => { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; };
  async function profileCardDialog() {
    let cv;
    try { cv = await makeProfileCard(); } catch (e) { return toast('Couldn’t make the picture'); }
    let url;
    try { url = cv.toDataURL('image/png'); } catch { return toast('One of the pictures can’t be used in an image. Try another banner.'); }
    const close = () => dlg.remove();
    const dlg = h('div', { class: 'modal', onClick: (e) => e.target === dlg && close() },
      h('div', { class: 'mbox' },
        h('img', { src: url, alt: 'Your profile card' }),
        h('div', { class: 'btns', style: { justifyContent: 'flex-end', margin: '14px 0 0' } },
          h('button', { class: 'btn', onClick: close }, 'Close'),
          h('button', { class: 'btn', onClick: async () => {
            try { const blob = await new Promise((r) => cv.toBlob(r, 'image/png')); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast('Picture copied — paste it anywhere'); }
            catch { toast('Copy isn’t allowed here — use Save instead'); }
          } }, 'Copy picture'),
          h('button', { class: 'btn primary', onClick: () => { const a = h('a', { href: url, download: 'mxdify-profile-card.png' }); document.body.append(a); a.click(); a.remove(); } }, 'Save picture'))));
    ui.querySelector('.root').append(dlg);
  }

  function profPreview(pv) {
    if (prof.prev) undecorate(prof.prev);
    prof.prev = null;
    if (!pv || !pv.isConnected) return;
    prof.prev = decorate({ header: pv, h1: pv.querySelector('.pp-name'), avatar: pv.querySelector('.pp-av') }, localCfg(), { own: true, preview: true });
  }
  function profileRefresh() {
    try { profileTick(); } catch {}
    if (prof.prev && prof.prev.header.isConnected && cfgKeyOf(localCfg()) !== prof.prev.cfgKey) profPreview(prof.prev.header);
  }
  function goToProfile() {
    const hint = () => toast('Click your picture at the top right, then Profile');
    const wl = $('[data-testid="user-widget-link"]');
    if (!wl) return hint();
    wl.click();
    setTimeout(() => {
      const item = [...document.querySelectorAll('[role="menuitem"], [role="menu"] a, [role="menu"] button')].find((e) => /^profile$/i.test(e.textContent.trim()));
      if (item) { item.click(); togglePanel(false); } else hint();
    }, 300);
  }
  function shareManifest() {
    const P = S.profile, cfg = localCfg();
    return {
      type: 'profile', spotifyUser: P.myId, version: 1,
      banner: { type: P.banner.type === 'aurora' ? 'aurora' : P.banner.type === 'scene' && SCENES[P.banner.scene] && !SCENES[P.banner.scene].tex ? 'scene' : 'gradient', scene: P.banner.scene, colors: profColors(cfg), angle: P.banner.angle, motion: P.banner.motion, darken: P.banner.darken, height: P.banner.height },
      effect: { type: P.effect, density: P.density }, ring: P.ring === 'beat' ? 'pulse' : P.ring, name: P.name, deco: P.deco, nameFont: P.nameFont, shape: P.shape,
      pfx: P.pfx, pfxLoop: !!P.pfxLoop, theme: P.theme && P.theme.on ? { c1: P.theme.c1, c2: P.theme.c2 } : null,
    };
  }

  /* --- the Profile page in the panel --- */
  function tabProfile() {
    ensureProfileCss(ui);
    const P = S.profile, B = P.banner;
    const set = (path, v, re) => { setPath(path, v); profileRefresh(); if (re) renderTab(); };
    const slider = (path, min, max, unit = '') => {
      const out = h('output', null, getPath(path) + unit);
      const inp = h('input', { type: 'range', min, max, step: 1, value: getPath(path) });
      const fill = () => inp.style.setProperty('--pct', ((inp.value - min) / (max - min)) * 100 + '%');
      fill();
      inp.addEventListener('input', () => { fill(); out.textContent = inp.value + unit; });
      inp.addEventListener('change', () => set(path, Number(inp.value)));
      return h('div', { class: 'range' }, inp, out);
    };
    const pick = (i) => {
      const inp = h('input', { type: 'color', value: hex6(B.colors[i]) || '#7a5cff', title: ['Color 1', 'Color 2', 'Color 3'][i] });
      inp.addEventListener('change', () => { const cols = [...S.profile.banner.colors]; cols[i] = inp.value; set('profile.banner.colors', cols); });
      return inp;
    };
    // preview
    const mine = prof.ctx && prof.ctx.own ? prof.ctx : null;
    let name = (mine && mine.h1.textContent.trim()) || widgetName() || 'Your name';
    const wimg = $('[data-testid="user-widget-link"] img');
    const img = (mine && mine.avatar && mine.avatar.tagName === 'IMG' && mine.avatar.src) || (wimg && wimg.src) || '';
    const pv = h('div', { class: 'pprev' },
      h('div', { class: 'pp-av' }, img ? h('img', { src: img, alt: '' }) : h('span', null, name.slice(0, 1).toUpperCase())),
      h('div', { class: 'pp-txt' }, h('small', null, 'Profile'), h('h1', { class: 'pp-name' }, name), h('div', { class: 'pp-meta' }, 'Public playlists · Followers · Following')));
    setTimeout(() => profPreview(pv), 30);
    if (B.type === 'image' && B.image) {
      pv.classList.add('dragimg');
      pv.append(h('span', { class: 'pp-hint' }, 'Drag to move your picture'));
      let drag = null;
      pv.addEventListener('pointerdown', (e) => {
        const im = pv.querySelector('.mx-pimg'); if (!im) return;
        drag = { x: e.clientX, y: e.clientY, ix: clampNum(S.profile.banner.ix, 0, 100, 50), iy: clampNum(S.profile.banner.iy, 0, 100, 35), im, w: pv.clientWidth, h: pv.clientHeight };
        pv.setPointerCapture(e.pointerId); e.preventDefault();
      });
      pv.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const k = 100 / Math.max(1, clampNum(S.profile.banner.zoom, 100, 300, 100) / 100);
        drag.nx = Math.round(Math.min(100, Math.max(0, drag.ix - ((e.clientX - drag.x) / drag.w) * k * 1.4)));
        drag.ny = Math.round(Math.min(100, Math.max(0, drag.iy - ((e.clientY - drag.y) / drag.h) * k * 1.4)));
        const pos = drag.nx + '% ' + drag.ny + '%';
        drag.im.style.objectPosition = pos; drag.im.style.transformOrigin = pos;
      });
      const end = () => {
        if (!drag) return;
        if (drag.nx != null) { S.profile.banner.ix = drag.nx; S.profile.banner.iy = drag.ny; save(); profileTick(); }
        drag = null;
      };
      pv.addEventListener('pointerup', end); pv.addEventListener('pointercancel', end);
    }

    const here = detectProfile();
    const status = P.myId
      ? row('Your profile', 'Linked to spotify:user:' + P.myId, h('button', { class: 'btn', onClick: () => { S.profile.myId = ''; mineChecked.clear(); save(); profClearPage(); renderTab(); } }, 'Unlink'))
      : row('Your profile', here ? 'You are on a profile page right now. Is it yours?' : 'Open your profile once so Mxdify can recognize it.',
        here ? h('button', { class: 'btn primary', onClick: () => { S.profile.myId = here.id; save(); profClearPage(); profileTick(); renderTab(); } }, 'This is me')
          : h('button', { class: 'btn primary', onClick: goToProfile }, 'Go to my profile'));

    const fxOpts = [['none', 'None'], ...Object.entries(EFFECTS).map(([k, v]) => [k, v.name])];
    const tagIn = h('input', { type: 'text', value: P.tagline, maxlength: 90, placeholder: 'e.g. late-night playlists and lo-fi forever', style: { width: '100%' } });
    tagIn.addEventListener('change', () => set('profile.tagline', tagIn.value.trim()));
    const urlIn = h('input', { type: 'text', value: B.image && B.image !== 'local' ? B.image : '', placeholder: 'https://… image link', style: { flex: '1', minWidth: '0' } });
    urlIn.addEventListener('change', () => { const v = urlIn.value.trim(); if (v && !/^https:\/\//.test(v)) { toast('Use an https:// link'); return; } set('profile.banner.image', v); });
    const upload = () => {
      const f = h('input', { type: 'file', accept: 'image/*' });
      f.addEventListener('change', async () => {
        if (!f.files[0]) return;
        if (await storeBannerImage(f.files[0])) { set('profile.banner.image', 'local', true); toast('Banner image saved on this computer'); }
        else toast('That image is too big to store. Try a smaller one.');
      });
      f.click();
    };
    const covers = recentCovers(1).length;
    function pinSong() {
      const tr = readNowPlaying();
      if (!tr.title) { toast('Play a song first'); return; }
      set('profile.song', { t: tr.title, a: tr.artist, c: storeCover(tr.cover), url: trackLink() }, true);
      toast('Pinned "' + tr.title + '" to your profile');
    }
    const step = (n, title, text, action) => h('div', { class: 'step' }, h('span', { class: 'num' }, String(n)), h('div', null, h('b', null, title), h('p', null, text), action));
    const desc = 'Mxdify profile spotify:user:' + P.myId;
    const download = () => {
      const blob = new Blob([JSON.stringify(shareManifest(), null, 2) + '\n'], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: 'mxdify-profile.json' });
      document.body.append(a); a.click(); a.remove();
      toast('Downloaded mxdify-profile.json');
    };
    const check = async (btn) => {
      btn.disabled = true; btn.textContent = 'Checking…';
      try { const rec = await lookupShared(P.myId); toast(rec ? 'Live! Other Mxdify users now see your profile style.' : 'Not found yet. GitHub can take a few minutes to list a new repo.'); }
      catch (e) { toast(e.message || 'Could not reach GitHub'); }
      btn.disabled = false; btn.textContent = 'Check it worked';
    };
    return [
      pageHead('Profile', 'Restyle your Spotify profile page: a banner, a moving effect, a ring around your photo and a tagline.', sw(() => S.profile.on, (v) => set('profile.on', v))),
      pv,
      card(status),
      h('h3', null, 'Banner'),
      card(
        row('Style', null, segPath('profile.banner.type', BANNERS, () => { profileRefresh(); renderTab(); })),
        B.type === 'visualizer' && h('p', { class: 'lead', style: { padding: '0 14px', margin: '4px 0 0' } }, 'Moves with the song you’re playing. Other people see a gradient instead.'),
        B.type === 'visualizer' && h('div', { class: 'vzgrid small', style: { padding: '0 14px 12px' } }, vizList().map((d) => {
          const cv = h('canvas', { class: 'vzc' });
          vizMount(cv, d, 'card', { fps: 30 });
          return h('button', { class: 'vzpick' + ((B.vizId || 'aurora') === d.id ? ' on' : ''), onClick: () => set('profile.banner.vizId', d.id, true) }, h('span', { class: 'vzshot' }, cv), h('b', null, d.name));
        })),
        B.type === 'scene' && h('div', { class: 'scgrid sm' }, Object.entries(SCENES).map(([id, sc]) => h('button', { class: 'sctile' + (B.scene === id ? ' on' : ''), onClick: () => set('profile.banner.scene', id, true) },
          sharpScene(h('div', { class: 'scimg' }), id, activeTheme().colors), h('div', { class: 'scname' }, h('b', null, sc.name))))),
        (B.type === 'gradient' || B.type === 'aurora') && row('Colors', null, h('div', { class: 'swatch' }, pick(0), pick(1), pick(2))),
        B.type === 'gradient' && row('Angle', null, slider('profile.banner.angle', 0, 360, '°')),
        (B.type === 'gradient' || B.type === 'aurora' || B.type === 'theme') && row('Motion', 'Slowly drift the colors.', sw(() => S.profile.banner.motion, (v) => set('profile.banner.motion', v))),
        B.type === 'covers' && row('Album covers', covers ? 'A mosaic of what you played lately. Only you see it.' : 'Play a few songs first. This needs Listening stats (Extensions page).', null),
        B.type === 'image' && row('Image', 'A link or a file from your computer. Only you see it.', h('div', { class: 'btns', style: { flexWrap: 'nowrap' } }, urlIn, h('button', { class: 'btn', onClick: upload }, 'Upload'))),
        B.type === 'image' && B.image && row('Zoom', 'Drag the preview above to choose what shows.', h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, slider('profile.banner.zoom', 100, 250, '%'),
          h('button', { class: 'btn', onClick: () => { S.profile.banner.ix = 50; S.profile.banner.iy = 35; S.profile.banner.zoom = 100; save(); profileRefresh(); renderTab(); } }, 'Reset'))),
        row('Look', null, select(LOOKS, () => S.profile.banner.look, (v) => set('profile.banner.look', v))),
        row('Height', 'Taller shows more of your banner.', segPath('profile.banner.height', HEIGHTS, () => profileRefresh())),
        row('Darken', 'Keeps your name readable.', slider('profile.banner.darken', 0, 80, '%')),
        row('Parallax', 'The banner drifts and fades as you scroll.', sw(() => S.profile.parallax, (v) => set('profile.parallax', v))),
        row('Intro animation', 'The banner settles in and your name rises when the page opens.', sw(() => S.profile.intro, (v) => set('profile.intro', v)))),
      h('h3', null, 'Effect'),
      card(
        row('Effect', 'Plays inside the banner.', select(fxOpts, () => S.profile.effect, (v) => set('profile.effect', v, true))),
        P.effect !== 'none' && row('Amount', null, slider('profile.density', 10, 100, '%'))),
      h('h3', null, 'Photo'),
      card(
        row('Shape', null, segPath('profile.shape', SHAPES, () => profileRefresh())),
        row('Ring', P.ring === 'beat' ? 'Beat pulses with the music you’re playing.' : null, segPath('profile.ring', RINGS, () => { profileRefresh(); renderTab(); })),
        row('Photo effect', 'Orbiting stars, hearts or notes, sparkles, flames, snow, or a record that spins while music plays.', select(DECOS, () => S.profile.deco, (v) => set('profile.deco', v)))),
      ...profileExtrasCards(set),
      h('h3', null, 'Name'),
      card(
        row('Style', null, select(NAME_STYLES, () => S.profile.name, (v) => set('profile.name', v))),
        row('Font', null, select(NAME_FONTS(), () => S.profile.nameFont, (v) => set('profile.nameFont', v)))),
      h('h3', null, 'Badges and stats'),
      card(
        row('Listening badges', 'Earned from what you play. Only you see them.', sw(() => S.profile.badges, (v) => set('profile.badges', v))),
        row('This week\'s stats', 'Hours, songs and your most-played artist.', sw(() => S.profile.stats, (v) => set('profile.stats', v))),
        row('"Your week in music"', 'A chart of your last 7 days and the hours you listen most.', sw(() => S.profile.week, (v) => set('profile.week', v))),
        row('"On repeat" shelf', 'Your most-played songs this week, under the header.', sw(() => S.profile.onRepeat, (v) => set('profile.onRepeat', v))),
        (() => { const L = levelOf(listeningFacts().totalSecs); return row('Listener level', `A level that grows with your listening. You're level ${L.lv} (${L.title}), ${L.toNext.toFixed(L.toNext < 10 ? 1 : 0)} h from level ${L.lv + 1}.`, sw(() => S.profile.level, (v) => set('profile.level', v))); })()),
      (() => {
        const all = profileBadges(listeningFacts());
        return h('div', { class: 'badgegrid' }, all.map(([ic, label, how, got]) => {
          const el = h('div', { class: 'bdg' + (got ? ' got' : '') }, h('span', { class: 'bi' }), h('div', null, h('b', null, label), h('small', null, got ? 'Earned' : how)));
          el.querySelector('.bi').innerHTML = BADGE_ICONS[ic];
          return el;
        }));
      })(),
      h('h3', null, 'Status'),
      (() => {
        const st = S.profile.status || (S.profile.status = { k: 'none', text: '', until: 0 });
        const live = statusNow(st);
        const note = h('input', { type: 'text', value: st.text || '', maxlength: 40, placeholder: st.k === 'custom' ? 'Your status, e.g. writing my thesis' : 'Add a note (optional)', style: { width: '100%' } });
        note.addEventListener('change', () => { st.text = note.value.trim().slice(0, 40); save(); profileRefresh(); });
        const left = st.until && live ? (() => { const m = Math.round((st.until - Date.now()) / 60000); return m >= 60 ? `Clears in ${Math.round(m / 60)} h` : `Clears in ${Math.max(1, m)} min`; })() : '';
        return card(
          h('div', { class: 'stchips' }, STATUSES.map(([k, label, col]) => h('button', { class: 'stchip' + (st.k === k ? ' on' : ''), onClick: () => {
            st.k = k; if (k === 'none') { st.text = ''; st.until = 0; }
            save(); profileRefresh(); renderTab();
          } }, col && h('i', { style: { background: col } }), label))),
          st.k !== 'none' && h('div', { style: { padding: '0 14px 12px' } }, note),
          st.k !== 'none' && row('Clear it', left || (st.until ? 'Your status has run out. Pick it again to show it.' : 'It stays until you change it.'), select(STATUS_FOR, () => st.forKey || '0', (v) => {
            st.forKey = v;
            const now = new Date();
            st.until = v === '0' ? 0 : v === 'day' ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() : Date.now() + Number(v) * 3600e3;
            save(); profileRefresh(); renderTab();
          })));
      })(),
      h('h3', null, 'My top 4'),
      (() => {
        const T = S.profile.top4 || (S.profile.top4 = []);
        const pin = () => {
          const tr = readNowPlaying();
          if (!tr.title) return toast('Play a song first');
          if (T.some((x) => x && x.t === tr.title && x.a === tr.artist)) return toast('Already in your top 4');
          if (T.length >= 4) return toast('Your top 4 is full — remove one first');
          T.push({ t: tr.title, a: tr.artist, c: storeCover(tr.cover), url: trackLink() });
          save(); profileTick(); renderTab(); toast('Added "' + tr.title + '"');
        };
        const fill = () => {
          const f = listeningFacts();
          for (const r of f.top) { if (T.length >= 4) break; if (!T.some((x) => x.t === r.t && x.a === r.a)) T.push({ t: r.t, a: r.a, c: r.c, url: r.u || '' }); }
          save(); profileTick(); renderTab();
        };
        const slots = [0, 1, 2, 3].map((i) => {
          const r = T[i];
          if (!r) return h('div', { class: 't4slot empty' }, h('span', null, String(i + 1)), h('small', null, 'Empty'));
          const move = (d) => { const j = i + d; if (j < 0 || j >= T.length) return; [T[i], T[j]] = [T[j], T[i]]; save(); profileTick(); renderTab(); };
          return h('div', { class: 't4slot' },
            coverBg(h('div', { class: 't4cover' }, h('span', null, String(i + 1))), r.c, r.url, songKey(r.t, r.a)),
            h('b', null, r.t), h('small', null, r.a),
            h('div', { class: 't4btns' },
              h('button', { class: 'iconbtn', title: 'Move left', disabled: i === 0, onClick: () => move(-1), html: ICONS.prev }),
              h('button', { class: 'iconbtn', title: 'Move right', disabled: i === T.length - 1, onClick: () => move(1), html: ICONS.next }),
              h('button', { class: 'iconbtn', title: 'Remove', onClick: () => { T.splice(i, 1); save(); profileTick(); renderTab(); }, html: ICONS.close })));
        });
        return card(
          h('div', { class: 't4grid' }, slots),
          row('Four songs that say who you are', 'They show as big covers under your header, and play when clicked.', h('div', { class: 'btns', style: { margin: '0' } },
            T.length < 4 && h('button', { class: 'btn primary', onClick: pin }, 'Add the current song'),
            T.length < 4 && listeningFacts().top.length > 0 && h('button', { class: 'btn', onClick: fill }, 'Fill from what I play most'))));
      })(),
      h('h3', null, 'Profile card'),
      card(row('A picture of your profile', 'Your banner colors, photo, name, status, level and top 4 in one image, sized for posting anywhere.', h('button', { class: 'btn primary', onClick: (e) => { e.currentTarget.disabled = true; profileCardDialog().finally(() => renderTab()); } }, 'Make the picture'))),
      h('h3', null, 'About me'),
      (() => {
        const A = S.profile.about || (S.profile.about = { text: '', links: [] });
        const ta = h('textarea', { rows: 3, maxlength: 300, placeholder: 'A few lines about you and your music…', style: { width: '100%', boxSizing: 'border-box', resize: 'vertical' } }, A.text || '');
        ta.value = A.text || '';
        ta.addEventListener('change', () => { A.text = ta.value.slice(0, 300); save(); profileTick(); });
        const linkRow = (l, i) => {
          const u = h('input', { type: 'text', value: l.u || '', placeholder: 'https://…', style: { flex: '1', minWidth: '0' } });
          u.addEventListener('change', () => { const v = u.value.trim(); if (v && !/^https:\/\//.test(v)) { toast('Links need to start with https://'); return; } l.u = v; save(); profileTick(); });
          return h('div', { class: 'linkrow' }, select(LINK_KINDS, () => l.k, (v) => { l.k = v; save(); profileTick(); }), u,
            h('button', { class: 'btn', title: 'Remove', onClick: () => { A.links.splice(i, 1); save(); profileTick(); renderTab(); } }, '×'));
        };
        return card(
          h('div', { style: { padding: '12px 14px' } }, ta, h('div', { class: 'd', style: { color: 'var(--p-sub)', fontSize: '12px', marginTop: '6px' } }, 'Shows as a card under your header. Only you see it.')),
          h('div', { style: { padding: '0 14px 12px', display: 'flex', flexDirection: 'column', gap: '8px' } },
            (A.links || []).map(linkRow),
            (A.links || []).length < 6 && h('button', { class: 'btn', style: { alignSelf: 'flex-start' }, onClick: () => { A.links.push({ k: 'instagram', u: '' }); save(); renderTab(); } }, '+ Add a link')));
      })(),
      h('h3', null, 'Profile song'),
      card(P.song && P.song.t
        ? row(P.song.t, P.song.a + (P.song.url ? '' : ' (no link found, so it can\'t play from your profile)'), h('div', { class: 'btns' },
          h('button', { class: 'btn', onClick: pinSong }, 'Pin current song instead'), h('button', { class: 'btn', onClick: () => set('profile.song', null, true) }, 'Remove')))
        : row('No song pinned', 'Pin what you\'re playing now. It shows on your profile with a play button.', h('button', { class: 'btn primary', onClick: pinSong }, 'Pin current song'))),
      h('h3', null, 'Tagline'),
      card(
        h('div', { style: { padding: '12px 14px' } }, tagIn),
        row('Show what I\'m listening to', 'A live "Listening to…" pill under your name.', sw(() => S.profile.nowPlaying, (v) => set('profile.nowPlaying', v)))),
      h('h3', null, 'Other Mxdify users'),
      card(
        row('See other people\'s styles', 'When you open someone’s profile, Mxdify asks GitHub whether they shared a look. That sends GitHub their Spotify profile ID (nothing about you, no sign-in). Off unless you turn it on.', sw(() => S.profile.showOthers, (v) => set('profile.showOthers', v))),
        P.hidden.length > 0 && row('Hidden profiles', P.hidden.length + ' hidden', h('button', { class: 'btn', onClick: () => { S.profile.hidden = []; save(); profileTick(); renderTab(); } }, 'Show all again'))),
      h('p', { class: 'lead', style: { margin: '14px 0 8px' } }, 'Share your look: other Mxdify users then see your banner colors, effect, photo ring and name style. Images, album covers and your tagline stay private. People without Mxdify see your normal profile.'),
      P.myId
        ? h('div', { class: 'steps' },
          step(1, 'Download your style', 'A small mxdify-profile.json file.', h('button', { class: 'btn primary', onClick: download }, 'Download')),
          step(2, 'Put it in a public GitHub repo', 'Create a repo (any name) and upload the file.', h('button', { class: 'btn', onClick: () => openUrl('https://github.com/new') }, 'Open GitHub')),
          step(3, 'Set the description and topic', 'Description: "' + desc + '". Topic: ' + PROFILE_TOPIC + '.', h('button', { class: 'btn', onClick: () => copy(desc) }, 'Copy description')),
          step(4, 'Check it', 'GitHub can take a few minutes to list a new repo.', h('button', { class: 'btn', onClick: (e) => check(e.currentTarget) }, 'Check it worked')))
        : card(row('Link your profile first', 'Sharing needs to know which Spotify profile is yours.', null)),
    ];
  }

  /* ================================================================
   * Discord status: sends what's playing to the local Mxdify helper, which passes it to Discord.
   * ================================================================ */
  const PRESENCE = 'http://127.0.0.1:47851';
  const dc = { lastKey: '', lastStart: 0, lastAt: 0, sentNull: true, busy: false, status: null, error: '' };
  async function presenceCall(path, body) {
    const opts = body === undefined ? undefined : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    let r;
    try { r = await fetch(PRESENCE + path, opts); }
    catch (e) {
      if (typeof window.__MXDIFY_LOCAL__ === 'function') return window.__MXDIFY_LOCAL__(path, body);
      throw new Error('helper-offline');
    }
    if (!r.ok) throw new Error((await r.text()).trim() || 'HTTP ' + r.status);
    return r.json();
  }
  const fillTpl = (tpl, v) => String(tpl || '').replace(/\{(title|artist|theme)\}/g, (_, k) => v[k] || '').replace(/\s+/g, ' ').replace(/^[\s·•|-]+|[\s·•|-]+$/g, '');
  const validClientId = (id) => /^\d{15,22}$/.test(String(id || '').trim());
  function bigCover(u) {
    u = String(u || '').replace(/^spotify:image:/, 'https://i.scdn.co/image/');
    return u.replace(/ab67616d0000(4851|1e02)/, 'ab67616d0000b273');
  }
  function trackLink() {
    const bar = $first('[data-testid="now-playing-bar"]', '.Root__now-playing-bar', 'footer');
    const links = [...document.querySelectorAll('[data-testid="now-playing-widget"] a[href], [data-testid="context-item-link"], [data-testid="context-item-info-title"] a[href]'),
      ...(bar ? bar.querySelectorAll('a[href*="track"], a[href*="/album/"], a[href*="/episode/"]') : [])];
    for (const a of links) {
      const href = decodeURIComponent(a.getAttribute('href') || '');
      const m = href.match(/track[:/]([A-Za-z0-9]{22})/);
      if (m) return 'https://open.spotify.com/track/' + m[1];
    }
    for (const a of links) { const m = (a.getAttribute('href') || '').match(/\/(album|episode|show)\/([A-Za-z0-9]{22})/); if (m) return `https://open.spotify.com/${m[1]}/${m[2]}`; }
    return '';
  }
  function buildActivity(t = readNowPlaying()) {
    const D = S.discord;
    if (!t.title || (!t.playing && D.paused === 'hide')) return null;
    const v = { title: t.title, artist: t.artist, theme: activeTheme().name };
    // status_display_type: 2 = the member list says "Listening to <song>" like Spotify's own status, 1 = the artist line, 0 = the app name
    const act = { type: 2, status_display_type: { song: 2, artist: 1, app: 0 }[D.statusShows] ?? 2, details: fillTpl(D.line1, v) || t.title, state: fillTpl(D.line2, v) };
    if (!t.playing) act.state = 'Paused' + (act.state ? ' · ' + act.state : '');
    const pos = toSec(t.pos), dur = toSec(t.dur);
    if (t.playing && dur > 0) {
      const start = Math.round((Date.now() - pos * 1000) / 1000) * 1000;
      act.timestamps = { start, end: start + dur * 1000 };
    }
    const cover = bigCover(t.cover);
    if (D.cover && /^https:\/\//.test(cover)) act.assets = { large_image: cover, large_text: fillTpl(D.imageText, v) || t.title };
    const url = trackLink();
    if (url) act.details_url = url;
    const ar = document.querySelector('[data-testid="now-playing-widget"] a[href*="/artist/"], [data-testid="context-item-info-subtitles"] a[href*="/artist/"]');
    const am = ar && (ar.getAttribute('href') || '').match(/\/artist\/([A-Za-z0-9]{22})/);
    if (am) act.state_url = 'https://open.spotify.com/artist/' + am[1];
    if (D.button && url) act.buttons = [{ label: 'Listen on Spotify', url }];
    return act;
  }
  async function discordTick(force) {
    const D = S.discord;
    if (dc.busy) return;
    const now = Date.now();
    if (!D.on || !validClientId(D.clientId)) {
      if (!dc.sentNull) {
        dc.sentNull = true; dc.lastKey = '';
        presenceCall('/presence', { clientId: validClientId(D.clientId) ? D.clientId.trim() : '', activity: null }).catch(() => {});
      }
      return;
    }
    const act = buildActivity();
    const key = JSON.stringify(act ? { ...act, timestamps: undefined } : null);
    const start = act && act.timestamps ? act.timestamps.start : 0;
    if (!force && key === dc.lastKey && Math.abs(start - dc.lastStart) < 2500 && now - dc.lastAt < 20000) return;
    dc.busy = true;
    try {
      dc.status = await presenceCall('/presence', { clientId: D.clientId.trim(), activity: act, ttl: 45 });
      Object.assign(dc, { lastKey: key, lastStart: start, lastAt: now, sentNull: !act, error: '' });
    } catch (e) {
      Object.assign(dc, { status: null, error: e.message, lastAt: now - 15000, lastKey: '' });
    } finally { dc.busy = false; }
  }
  function discordStatusText() {
    const D = S.discord, st = dc.status;
    if (dc.error === 'helper-offline' || (!st && !dc.error)) return ['bad', 'The Discord helper isn\'t running', IS_WEB ? 'It comes with the Mxdify desktop installer. Install it, then reload this page.' : 'Run the Mxdify install command again, or restart your computer. (The helper also keeps Mxdify updated and puts it back after Spotify updates.)'];
    if (dc.error) return ['bad', 'Something went wrong', dc.error];
    if (!D.on) return ['', 'Helper is ready', 'Turn on Discord status above.'];
    if (!validClientId(D.clientId)) return ['', 'Almost there', 'Paste your Application ID in step 2 below.'];
    switch (st.discord) {
      case 'connected': return ['ok', 'Showing on Discord' + (st.user ? ' as ' + st.user : ''), st.active ? 'Still seeing Spotify\'s own status instead? Do step 3 below: Discord shows Spotify\'s status first while it\'s turned on.' : 'Waiting for a song.'];
      case 'connecting': return ['', 'Connecting to Discord…', ''];
      case 'no-discord': return ['bad', 'Discord isn\'t open', 'Open the Discord desktop app on this computer. (The browser version of Discord can\'t show this.)'];
      case 'error': return ['bad', 'Discord said no', st.error || 'Check the Application ID.'];
      default: return ['', 'Waiting for a song', 'Play something and it shows up within a few seconds.'];
    }
  }
  function discordPreview() {
    const D = S.discord, t = state.track.title ? { ...readNowPlaying() } : { title: 'Glass Garden', artist: 'Solenne', playing: true, pos: '1:32', dur: '4:02', cover: '' };
    const act = buildActivity({ ...t, playing: t.playing !== false }) || { details: t.title, state: 'by ' + t.artist };
    const pos = toSec(t.pos), dur = toSec(t.dur) || 1;
    return h('div', { class: 'dcard' },
      h('div', { class: 'dc-head' }, 'Listening to ', h('b', null, D.statusShows === 'song' ? act.details : D.statusShows === 'artist' ? (act.state || t.artist) : D.appName || 'your app')),
      h('div', { class: 'dc-body' },
        D.cover && t.cover ? h('img', { class: 'dc-art', src: t.cover, alt: '' }) : h('div', { class: 'dc-art dc-noart' }, icon('logo')),
        h('div', { class: 'dc-txt' },
          h('b', null, act.details), act.state && h('span', null, act.state),
          act.timestamps && h('div', { class: 'dc-bar' }, h('i', { style: { width: Math.min(100, (pos / dur) * 100) + '%' } })),
          act.timestamps && h('div', { class: 'dc-times' }, h('span', null, t.pos), h('span', null, t.dur)))),
      D.button && h('div', { class: 'dc-btn' }, 'Listen on Spotify'));
  }
  let dcPoll = 0;
  function tabDiscord() {
    const D = S.discord;
    const statusEl = h('div', { class: 'dstat' });
    const prevWrap = h('div', null, discordPreview());
    const paint = () => {
      const [kind, title, text] = discordStatusText();
      statusEl.className = 'dstat ' + kind;
      statusEl.replaceChildren(h('span', { class: 'dot' }), h('div', null, h('b', null, title), text && h('p', null, text)));
    };
    const refresh = async () => {
      if (!statusEl.isConnected) { clearInterval(dcPoll); dcPoll = 0; return; }
      try { dc.status = await presenceCall('/status'); if (dc.error === 'helper-offline') dc.error = ''; } catch (e) { dc.status = null; dc.error = e.message; }
      paint();
      prevWrap.replaceChildren(discordPreview());
    };
    clearInterval(dcPoll); dcPoll = setInterval(refresh, 3000); setTimeout(refresh, 50);
    const setD = (k, v, re) => { S.discord[k] = v; save(); discordTick(true).then(refresh); if (re) renderTab(); else prevWrap.replaceChildren(discordPreview()); };
    const text = (k, ph) => { const el = h('input', { type: 'text', value: D[k], placeholder: ph, maxlength: 120, style: { width: '100%' } }); el.addEventListener('change', () => setD(k, el.value)); return el; };
    const idIn = h('input', { type: 'text', value: D.clientId, placeholder: 'e.g. 1234567890123456789', inputmode: 'numeric', style: { width: '100%' } });
    idIn.addEventListener('change', () => { const v = idIn.value.replace(/\D/g, ''); idIn.value = v; if (v && !validClientId(v)) toast('That doesn\'t look like an Application ID (a 17–20 digit number)'); setD('clientId', v); });
    const nameIn = h('input', { type: 'text', value: D.appName, placeholder: 'e.g. Mxdify', maxlength: 32, style: { width: '100%' } });
    nameIn.addEventListener('input', () => { S.discord.appName = nameIn.value; save(); prevWrap.replaceChildren(discordPreview()); });
    const step = (n, title, body) => h('div', { class: 'step' }, h('span', { class: 'num' }, String(n)), h('div', null, h('b', null, title), body));
    paint();
    return [
      pageHead('Discord status', 'Show the song you\'re playing on your Discord profile, with album art, a progress bar and your own text.', h('div', { class: 'hsw' }, h('span', null, 'Show on Discord'), sw(() => S.discord.on, (v) => setD('on', v)))),
      h('div', { class: 'dgrid' }, prevWrap, statusEl),
      h('h3', null, 'Set up (once)'),
      h('div', { class: 'steps' },
        step(1, 'Create a Discord app', [h('p', null, 'Click New Application and give it a name. That name is what shows after "Listening to", for example Mxdify or Music.'), h('button', { class: 'btn', onClick: () => openUrl('https://discord.com/developers/applications') }, 'Open the portal')]),
        step(2, 'Paste its Application ID', [h('p', null, 'It\'s on the app\'s General Information page.'), idIn, h('p', { style: { marginTop: '8px' } }, 'App name (only for the preview here):'), nameIn]),
        step(3, 'Turn off Spotify\'s own status (needed)', [h('p', null, 'Discord always shows Spotify\'s built-in status first, which hides Mxdify\'s. In Discord open User Settings, Connections, find Spotify and turn off "Display Spotify as your status". Your Spotify account stays connected.')])),
      h('h3', null, 'What it shows'),
      card(
        row('First line', 'Use {title}, {artist} and {theme}.', h('div', { style: { width: '260px' } }, text('line1', '{title}'))),
        row('Second line', null, h('div', { style: { width: '260px' } }, text('line2', 'by {artist}'))),
        row('Album art hover text', null, h('div', { style: { width: '260px' } }, text('imageText', '{theme} theme · Mxdify'))),
        row('Show album art', null, sw(() => S.discord.cover, (v) => setD('cover', v))),
        row('"Listen on Spotify" button', 'Discord hides buttons on your own profile. Your friends see it.', sw(() => S.discord.button, (v) => setD('button', v))),
        row('When paused', null, seg([['show', 'Show "Paused"'], ['hide', 'Hide status']], () => S.discord.paused, (v) => setD('paused', v))),
        row('Member list shows', 'What appears after "Listening to" next to your name.', seg([['song', 'Song'], ['artist', 'Artist'], ['app', 'App name']], () => S.discord.statusShows, (v) => setD('statusShows', v)))),
    ];
  }

  /* ================================================================
   * My extensions: write and run your own scripts, right here.
   * ================================================================ */
  const MYEXT_KEY = 'prism:myext:v1';
  let myExts = (() => { try { const a = JSON.parse(localStorage.getItem(MYEXT_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } })();
  const saveMyExts = () => { try { localStorage.setItem(MYEXT_KEY, JSON.stringify(myExts)); } catch { toast('Couldn\'t save: storage is full'); } };
  const myRun = new Map(); // id -> { disposers, logs, error, running }
  let editingExt = null;
  const EXT_TEMPLATES = [
    ['Hello', 'A pop-up whenever the song changes.', `// Shows a pop-up whenever the song changes.
ext.on('track', (song) => {
  ext.toast('Now playing: ' + song.title + ' by ' + song.artist);
  ext.log('Song changed to', song.title);
});
`],
    ['Skip short songs', 'Skips intros and skits under a minute.', `// Skips songs shorter than MIN_SECONDS (intros, skits, interludes).
const MIN_SECONDS = 60;

ext.on('track', (song) => {
  // the length shows up a moment after the song starts
  ext.after(800, () => {
    const secs = Mxdify.player.duration();
    if (secs > 0 && secs < MIN_SECONDS) {
      ext.log('Skipping', song.title, '(' + secs + 's)');
      Mxdify.player.next();
    }
  });
});
`],
    ['Song button', 'A top-bar button with the current song. Click to copy it.', `// Adds a top-bar button showing the current song. Click it to copy "Title - Artist".
const button = ext.button('Nothing playing', () => {
  const song = Mxdify.nowPlaying();
  navigator.clipboard.writeText(song.title + ' - ' + song.artist);
  ext.toast('Copied!');
});

const update = () => {
  const song = Mxdify.nowPlaying();
  button.label(song.title || 'Nothing playing');
};
ext.on('track', update);
update();
`],
    ['Dim when paused', 'Fades Spotify a little while music is paused.', `// Fades Spotify a little while the music is paused.
const style = ext.css('');

const update = (playing) => {
  style.set(playing ? '' : '.Root__main-view, .Root__nav-bar, #main-view, #Desktop_LeftSidebar_Id { filter: saturate(.55) brightness(.8); }');
};
ext.on('playstate', update);
update(Mxdify.player.playing());
`],
  ];
  const fmtLog = (v) => { if (typeof v === 'string') return v; try { return JSON.stringify(v); } catch { return String(v); } };
  function stopMyExt(id) {
    const rt = myRun.get(id);
    if (!rt) return;
    for (const d of rt.disposers.splice(0).reverse()) { try { d(); } catch (e) { console.warn('[Mxdify ext]', e); } }
    rt.running = false;
    try { delete window.__mxdifyExtCtx[id]; } catch {}
  }
  function extLog(id, kind, msg) {
    const rt = myRun.get(id) || { disposers: [], logs: [], error: '', running: false };
    myRun.set(id, rt);
    rt.logs.push({ kind, msg: String(msg).slice(0, 500), at: Date.now() });
    if (rt.logs.length > 60) rt.logs.shift();
    if (kind === 'error') rt.error = String(msg);
    const out = ui && ui.querySelector('.ext-out[data-id="' + CSS.escape(id) + '"]');
    if (out) paintExtLog(out, id);
  }
  function extButtonsHost() {
    let host = document.getElementById('mx-extbtns');
    const top = document.getElementById('prism-topbtn');
    if (!host) {
      host = h('div', { id: 'mx-extbtns' });
      if (!document.getElementById('mx-extbtn-css')) document.head.append(h('style', { id: 'mx-extbtn-css' }, `#mx-extbtns { display: inline-flex; gap: 6px; align-items: center; flex: none; }
#mx-extbtns.floating { -webkit-app-region: no-drag; position: fixed; top: 12px; right: 180px; z-index: 2147482500; }
#mx-extbtns button { all: unset; box-sizing: border-box; height: 32px; max-width: 220px; padding: 0 13px; border-radius: 999px; font: 600 13px/32px var(--encore-body-font-stack, system-ui); color: var(--prism-text, #fff); background: color-mix(in srgb, var(--prism-text, #fff) 10%, transparent); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
#mx-extbtns button:hover { background: color-mix(in srgb, var(--prism-text, #fff) 18%, transparent); }`));
    }
    if (!host.isConnected || (top && host.nextSibling !== top)) {
      if (top && top.parentElement) { host.classList.remove('floating'); top.parentElement.insertBefore(host, top); }
      else { host.classList.add('floating'); document.body.append(host); }
    }
    return host;
  }
  function makeExt(x, rt) {
    const fail = (e) => { const m = (e && e.message) || String(e); extLog(x.id, 'error', m); console.warn('[Mxdify ext ' + x.name + ']', e); };
    const guard = (fn) => (...a) => { try { const r = fn(...a); if (r && typeof r.catch === 'function') r.catch(fail); return r; } catch (e) { fail(e); } };
    const ext = Object.freeze({
      id: x.id, name: x.name,
      log: (...a) => extLog(x.id, 'log', a.map(fmtLog).join(' ')),
      toast: (m) => toast(String(m)),
      on(ev, fn) { const off = on(ev, guard(fn)); rt.disposers.push(off); return off; },
      every(ms, fn) { const t = setInterval(guard(fn), Math.max(200, +ms || 0)); rt.disposers.push(() => clearInterval(t)); return () => clearInterval(t); },
      after(ms, fn) { const t = setTimeout(guard(fn), Math.max(0, +ms || 0)); rt.disposers.push(() => clearTimeout(t)); return () => clearTimeout(t); },
      css(text) {
        const st = h('style', { 'data-mx-ext': x.id }, String(text || ''));
        document.head.append(st); rt.disposers.push(() => st.remove());
        return { set: (t) => { st.textContent = String(t || ''); }, remove: () => st.remove() };
      },
      button(label, onClick) {
        const b = h('button', { title: x.name, onClick: guard(() => onClick && onClick()) }, String(label));
        extButtonsHost().append(b);
        rt.disposers.push(() => { b.remove(); const host = document.getElementById('mx-extbtns'); if (host && !host.children.length) host.remove(); });
        return { label: (t) => { b.textContent = String(t); }, remove: () => b.remove(), element: b };
      },
      store: {
        get(k, d) { try { const all = JSON.parse(localStorage.getItem('prism:extdata:' + x.id) || '{}'); return k in all ? all[k] : d; } catch { return d; } },
        set(k, v) { try { const all = JSON.parse(localStorage.getItem('prism:extdata:' + x.id) || '{}'); all[k] = v; localStorage.setItem('prism:extdata:' + x.id, JSON.stringify(all)); } catch (e) { fail(e); } },
      },
      onStop(fn) { rt.disposers.push(guard(fn)); },
    });
    return ext;
  }
  // For extensions loaded from files or the Community: the same toolkit, without the editor.
  function extensionContext(name) {
    const id = 'file-' + slug(String(name || 'extension'));
    const rt = myRun.get(id) || { disposers: [], logs: [], error: '', running: true };
    myRun.set(id, rt);
    return makeExt({ id, name: String(name || 'extension') }, rt);
  }
  function runMyExt(x) {
    stopMyExt(x.id);
    const rt = myRun.get(x.id) || { disposers: [], logs: [], error: '', running: false };
    rt.error = ''; rt.running = true;
    myRun.set(x.id, rt);
    const ext = makeExt(x, rt);
    const fail = (e) => extLog(x.id, 'error', (e && e.message) || String(e));
    const code = String(x.code || '');
    let fn = null;
    try { fn = new Function('Mxdify', 'ext', '"use strict";\n' + code); }
    catch (e) {
      if (e instanceof SyntaxError) { rt.running = false; fail(new Error('Syntax error: ' + e.message)); return; }
      // This Spotify build blocks eval: fall back to a blob script.
      (window.__mxdifyExtCtx ??= {})[x.id] = ext;
      const url = URL.createObjectURL(new Blob([`(function (Mxdify, ext) { "use strict";\n${code}\n})(window.Mxdify, window.__mxdifyExtCtx[${JSON.stringify(x.id)}]);`], { type: 'text/javascript' }));
      const sc = h('script', { src: url });
      sc.onerror = () => { rt.running = false; fail(new Error('This Spotify version doesn\'t allow running code from the editor. Use "Save as file" and put it in your Mxdify extensions folder.')); };
      sc.onload = () => URL.revokeObjectURL(url);
      document.head.append(sc); rt.disposers.push(() => sc.remove());
      return;
    }
    try { const r = fn(window.Mxdify, ext); if (r && typeof r.catch === 'function') r.catch(fail); }
    catch (e) { fail(e); }
  }
  function startMyExts() { if (IS_WEB) return; for (const x of myExts) if (x.enabled) runMyExt(x); }
  function newMyExt(name, code) {
    const x = { id: 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name || 'My extension', enabled: false, code: code || '// Your code here. Mxdify and ext are ready to use.\n', at: Date.now() };
    myExts.unshift(x); saveMyExts();
    return x;
  }
  function paintExtLog(out, id) {
    const rt = myRun.get(id);
    const logs = rt ? rt.logs : [];
    out.replaceChildren(...(logs.length ? logs.slice(-40).map((l) => h('div', { class: 'ln ' + l.kind }, h('time', null, new Date(l.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })), l.msg)) : [h('div', { class: 'ln muted' }, 'Output from ext.log() and errors show up here.')]));
    out.scrollTop = out.scrollHeight;
  }
  function extStatus(x) {
    const rt = myRun.get(x.id);
    if (IS_WEB) return h('span', { class: 'pill' }, 'Desktop only');
    if (rt && rt.error) return h('span', { class: 'pill bad' }, 'Error');
    if (x.enabled && rt && rt.running) return h('span', { class: 'pill ok' }, 'Running');
    return h('span', { class: 'pill' }, 'Off');
  }
  function setExtEnabled(x, v) {
    x.enabled = v; saveMyExts();
    if (v && !IS_WEB) runMyExt(x); else { stopMyExt(x.id); const rt = myRun.get(x.id); if (rt) rt.error = ''; }
  }
  function tabMyExt() {
    if (editingExt && !myExts.includes(editingExt)) editingExt = null;
    return editingExt ? extEditor(editingExt) : extList();
  }
  function extList() {
    const open = (x) => { editingExt = x; renderTab(true); };
    return [
      pageHead('My extensions', 'Write small scripts that change how Spotify works. They run only on this computer.', h('button', { class: 'btn primary', onClick: () => open(newMyExt()) }, icon('create', 'ic sm'), 'New extension')),
      IS_WEB && h('div', { class: 'note' }, 'Your extensions run in the Spotify desktop app. You can still write and save them here.'),
      h('h3', null, 'Start from a template'),
      h('div', { class: 'quick' }, EXT_TEMPLATES.map(([name, desc, code]) =>
        h('button', { class: 'qa', onClick: () => open(newMyExt(name, code)) }, h('span', { class: 'qi' }, icon('extensions')), h('span', null, h('b', null, name), h('small', null, desc))))),
      h('h3', null, 'Your extensions'),
      myExts.length
        ? h('div', { class: 'extlist' }, myExts.map((x) => h('div', { class: 'extrow' },
          h('div', { class: 'lbl', style: { cursor: 'pointer' }, onClick: () => open(x) }, h('div', { class: 't' }, x.name, ' ', extStatus(x)), h('div', { class: 'd' }, (x.code.split('\n').find((l) => l.trim().startsWith('//')) || '').replace(/^\s*\/\/\s?/, '') || 'No description')),
          h('button', { class: 'btn', onClick: () => open(x) }, 'Edit'),
          sw(() => x.enabled, (v) => { setExtEnabled(x, v); renderTab(); }))))
        : card(row('Nothing here yet', 'Pick a template above or start from scratch.', null)),
      h('details', { class: 'apiref' }, h('summary', null, 'What can an extension do?'), apiRef()),
    ];
  }
  function apiRef() {
    const L = [
      ['ext.on("track", fn)', 'Runs when the song changes. fn gets { title, artist, cover }.'],
      ['ext.on("playstate", fn)', 'Runs on play/pause. fn gets true or false.'],
      ['ext.on("apply", fn)', 'Runs when the colors change. fn gets the palette.'],
      ['ext.every(ms, fn) / ext.after(ms, fn)', 'Timers that stop when the extension stops.'],
      ['ext.css(text)', 'Adds CSS. Returns { set(text), remove() }.'],
      ['ext.button(label, onClick)', 'Adds a top-bar button. Returns { label(text), remove() }.'],
      ['ext.store.get(key, default) / ext.store.set(key, value)', 'Saves data for this extension.'],
      ['ext.log(...) / ext.toast(text)', 'Writes to the output panel / shows a pop-up.'],
      ['ext.onStop(fn)', 'Clean up when you turn the extension off.'],
      ['Mxdify.nowPlaying()', '{ title, artist, cover, playing, pos, dur }'],
      ['Mxdify.player.next() / .previous() / .toggle()', 'Control playback. Also .playing(), .position(), .duration() in seconds.'],
      ['Mxdify.useTheme(id) / Mxdify.setEffect(type, opts) / Mxdify.set(path, value)', 'Change themes, effects and any setting.'],
      ['Mxdify.lyrics.open()', 'Open the lyrics view.'],
    ];
    return h('div', { class: 'apilist' }, L.map(([c, d]) => h('div', null, h('code', null, c), h('span', null, d))));
  }
  function extEditor(x) {
    const nameIn = h('input', { type: 'text', value: x.name, maxlength: 60, style: { flex: '1', minWidth: '0', fontWeight: '700' } });
    const ta = h('textarea', { class: 'code ext-code', spellcheck: 'false', rows: 20, value: x.code });
    const out = h('div', { class: 'ext-out', 'data-id': x.id });
    const dirty = h('span', { class: 'pill', style: { display: 'none' } }, 'Unsaved');
    const statusSlot = h('span', null, extStatus(x));
    const swEl = sw(() => x.enabled, (v) => { setExtEnabled(x, v); refreshStatus(); paintExtLog(out, x.id); });
    const refreshStatus = () => statusSlot.replaceChildren(extStatus(x));
    const saveRun = () => {
      x.name = nameIn.value.trim() || 'My extension'; x.code = ta.value; x.at = Date.now();
      if (!x.enabled) { x.enabled = true; swEl.classList.add('on'); swEl.setAttribute('aria-checked', 'true'); }
      saveMyExts(); dirty.style.display = 'none';
      const rt = myRun.get(x.id); if (rt) rt.logs = [];
      if (!IS_WEB) runMyExt(x);
      paintExtLog(out, x.id); refreshStatus();
      toast(IS_WEB ? 'Saved. It runs in the desktop app.' : 'Saved and running');
    };
    ta.addEventListener('input', () => { dirty.style.display = ''; });
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); dirty.style.display = ''; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveRun(); }
      e.stopPropagation();
    });
    const download = () => {
      const a = h('a', { href: URL.createObjectURL(new Blob([`// ${x.name} — a Mxdify extension\n(function (Mxdify) {\n  const ext = Mxdify.extensionContext ? Mxdify.extensionContext(${JSON.stringify(x.name)}) : null;\n${ta.value.replace(/^/gm, '  ')}\n})(window.Mxdify);\n`], { type: 'text/javascript' })), download: slug(x.name || 'extension') + '.js' });
      document.body.append(a); a.click(); a.remove();
    };
    const share = () => {
      studio.kind = 'extension'; studio.name = x.name; studio.js = `(function start() {\n  if (!window.Mxdify || !Mxdify.extensionContext) return setTimeout(start, 300);\n  const ext = Mxdify.extensionContext(${JSON.stringify(x.name)});\n${ta.value.replace(/^/gm, '  ')}\n})();\n`;
      editingExt = null; activeTab = 'create'; renderNav(); renderTab(true);
    };
    const del = async () => {
      if (!(await confirmDialog('Delete "' + x.name + '"?', 'Its code and saved data are removed from this computer.', 'Delete'))) return;
      stopMyExt(x.id); myRun.delete(x.id); myExts = myExts.filter((y) => y !== x); saveMyExts();
      try { localStorage.removeItem('prism:extdata:' + x.id); } catch {}
      editingExt = null; renderTab(true);
    };
    setTimeout(() => paintExtLog(out, x.id), 0);
    return [
      h('div', { class: 'ext-top' },
        h('button', { class: 'btn', onClick: () => { editingExt = null; renderTab(true); } }, '‹ All extensions'),
        nameIn, dirty, statusSlot, swEl),
      h('div', { class: 'note' }, 'Extensions can do anything Spotify can. Only paste code from people you trust.'),
      ta,
      h('div', { class: 'btns' },
        h('button', { class: 'btn primary', onClick: saveRun }, 'Save and run', h('kbd', { style: { marginLeft: '6px' } }, (/Mac/i.test(navigator.platform) ? '⌘' : 'Ctrl+') + 'S')),
        h('button', { class: 'btn', onClick: () => { stopMyExt(x.id); x.enabled = false; swEl.classList.remove('on'); swEl.setAttribute('aria-checked', 'false'); saveMyExts(); refreshStatus(); extLog(x.id, 'log', 'Stopped'); } }, 'Stop'),
        h('button', { class: 'btn', onClick: download }, 'Save as file'),
        h('button', { class: 'btn', onClick: share }, 'Share in Community'),
        h('div', { style: { flex: '1' } }),
        h('button', { class: 'btn danger', onClick: del }, 'Delete')),
      h('h3', null, 'Output'),
      out,
      h('details', { class: 'apiref' }, h('summary', null, 'API cheat sheet'), apiRef()),
    ];
  }

  /* ================================================================
   * Insights: a full listening dashboard + a shareable "Wrapped"-style card
   * ================================================================ */
  let insRange = 'month';
  const INS_RANGES = [['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['all', 'All time']];
  const dayKey = (d) => d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
  function insights(range) {
    const hist = loadHistory(), now = Date.now();
    const since = range === 'week' ? now - 7 * 864e5 : range === 'month' ? now - 30 * 864e5 : range === 'year' ? now - 365 * 864e5 : 0;
    const rows = hist.filter((r) => r.at >= since);
    const firstSeen = new Map();
    for (const r of hist) for (const a of splitArtists(r.a)) if (!firstSeen.has(a)) firstSeen.set(a, r.at);
    const artists = new Map(), tracks = new Map(), days = new Map(), hours = new Array(24).fill(0), weekdays = new Array(7).fill(0);
    let secs = 0;
    for (const r of rows) {
      const s = Math.max(0, +r.s || 0), d = new Date(r.at);
      secs += s;
      for (const a of splitArtists(r.a)) { const x = artists.get(a) || { name: a, n: 0, s: 0, c: r.c }; x.n++; x.s += s; if (r.c) x.c = r.c; artists.set(a, x); }
      const k = r.t + '\u0000' + r.a;
      const t = tracks.get(k) || { t: r.t, a: r.a, c: r.c, u: r.u, n: 0, s: 0 }; t.n++; t.s += s; if (r.c) t.c = r.c; if (r.u) t.u = r.u; tracks.set(k, t);
      days.set(dayKey(d), (days.get(dayKey(d)) || 0) + s);
      hours[d.getHours()] += s; weekdays[d.getDay()] += s;
    }
    const allDays = new Map();
    for (const r of hist) { const k = dayKey(new Date(r.at)); allDays.set(k, (allDays.get(k) || 0) + (+r.s || 0)); }
    let streak = 0, best = 0, run = 0;
    for (let i = 0; i < 400; i++) { if ((allDays.get(dayKey(new Date(now - i * 864e5))) || 0) >= 60) streak++; else if (i > 0) break; }
    for (let i = 400; i >= 0; i--) { if ((allDays.get(dayKey(new Date(now - i * 864e5))) || 0) >= 60) { run++; best = Math.max(best, run); } else run = 0; }
    const discoveries = [...firstSeen.entries()].filter(([, at]) => at >= since && since > 0).map(([a]) => a);
    const peakHour = hours.indexOf(Math.max(...hours));
    const peakDay = weekdays.indexOf(Math.max(...weekdays));
    return {
      range, secs, plays: rows.length, artistsN: artists.size, tracksN: tracks.size, streak, best, peakHour, peakDay, hours, allDays,
      topArtists: [...artists.values()].sort((a, b) => b.n - a.n).slice(0, 8),
      topTracks: [...tracks.values()].sort((a, b) => b.n - a.n).slice(0, 10),
      discoveries, repeatShare: rows.length ? 1 - tracks.size / rows.length : 0,
    };
  }
  const hourLabel = (hh) => (hh % 12 || 12) + (hh < 12 ? ' am' : ' pm');
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function heatmap(allDays) {
    const weeks = 26, now = new Date(), cells = [];
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const start = new Date(end); start.setDate(end.getDate() - (weeks * 7 - 1) - end.getDay());
    const max = Math.max(1, ...[...allDays.values()]);
    for (let w = 0; w < weeks + 1; w++) for (let d = 0; d < 7; d++) {
      const day = new Date(start); day.setDate(start.getDate() + w * 7 + d);
      if (day > end) { cells.push(h('i', { class: 'fut' })); continue; }
      const v = allDays.get(dayKey(day)) || 0;
      const lvl = v <= 0 ? 0 : v < max * 0.15 ? 1 : v < max * 0.4 ? 2 : v < max * 0.7 ? 3 : 4;
      cells.push(h('i', { class: 'l' + lvl, title: day.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) + ': ' + fmtHours(v) }));
    }
    return h('div', { class: 'heat', style: { gridTemplateColumns: `repeat(${weeks + 1}, 1fr)` } }, cells);
  }
  function clockChart(hours) {
    const max = Math.max(1, ...hours), R0 = 46, R1 = 92, NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '-100 -100 200 200'); svg.setAttribute('class', 'clock');
    const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
    svg.append(el('circle', { r: R0 - 4, fill: 'none', stroke: 'currentColor', 'stroke-opacity': '.12' }));
    hours.forEach((v, i) => {
      const a0 = ((i - 6) / 24) * Math.PI * 2 + 0.03, a1 = ((i - 5) / 24) * Math.PI * 2 - 0.03, r = R0 + (R1 - R0) * (v / max);
      const p = (a, rr) => `${(Math.cos(a) * rr).toFixed(2)} ${(Math.sin(a) * rr).toFixed(2)}`;
      const path = el('path', { d: `M${p(a0, R0)} L${p(a0, r)} A${r} ${r} 0 0 1 ${p(a1, r)} L${p(a1, R0)} A${R0} ${R0} 0 0 0 ${p(a0, R0)}Z`, class: 'wedge', 'fill-opacity': (0.25 + 0.75 * (v / max)).toFixed(2) });
      path.append(el('title', {})); path.firstChild.textContent = hourLabel(i) + ': ' + fmtHours(v);
      svg.append(path);
    });
    [['12a', 0], ['6a', 6], ['12p', 12], ['6p', 18]].forEach(([t, i]) => {
      const a = ((i - 6) / 24) * Math.PI * 2, tx = el('text', { x: (Math.cos(a) * 30).toFixed(1), y: (Math.sin(a) * 30 + 3).toFixed(1), 'text-anchor': 'middle', class: 'lbl' });
      tx.textContent = t; svg.append(tx);
    });
    return svg;
  }
  async function wrappedCard(ins) {
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'), p = lastPalette || resolvePalette();
    const draw = async (withArt) => {
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, mix(p.accent, '#000000', 0.25)); g.addColorStop(0.55, mix(p.accent2 || p.accent, p.bg, 0.55)); g.addColorStop(1, p.bg);
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${(Math.random() * 0.35).toFixed(2)})`; x.beginPath(); x.arc(Math.random() * W, Math.random() * H * 0.5, Math.random() * 2.2, 0, 7); x.fill(); }
      const font = (w, s) => `${w} ${s}px "SpotifyMixUI", "CircularSp", Inter, system-ui, sans-serif`;
      x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
      x.font = font(700, 34); x.globalAlpha = 0.8; x.fillText({ week: 'MY WEEK IN MUSIC', month: 'MY MONTH IN MUSIC', year: 'MY YEAR IN MUSIC', all: 'MY MUSIC' }[ins.range], 80, 120); x.globalAlpha = 1;
      x.font = font(900, 150); x.fillText(String(Math.round(ins.secs / 60)), 80, 290);
      x.font = font(700, 40); x.fillText('minutes listened', 84, 345);
      const stats = [[String(ins.plays), 'songs played'], [String(ins.artistsN), 'artists'], [String(ins.best), 'day best streak']];
      stats.forEach(([n, l], i) => { x.font = font(900, 64); x.fillText(n, 80 + i * 320, 470); x.font = font(600, 28); x.globalAlpha = 0.8; x.fillText(l, 82 + i * 320, 512); x.globalAlpha = 1; });
      x.font = font(800, 38); x.fillText('Top songs', 80, 610);
      const top = ins.topTracks.slice(0, 5);
      for (let i = 0; i < top.length; i++) {
        const y = 650 + i * 118, t = top[i];
        x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(80, y, 96, 96);
        if (withArt && (t.c || t.u)) { const im = await loadImg(sharpCover(t.c, t.u, 'mid', songKey(t.t, t.a))); if (im) x.drawImage(im, 80, y, 96, 96); }
        x.fillStyle = '#fff'; x.font = font(900, 40); x.fillText(String(i + 1), 200, y + 62);
        x.font = font(800, 36); x.fillText(t.t.length > 30 ? t.t.slice(0, 29) + '…' : t.t, 250, y + 46);
        x.font = font(500, 28); x.globalAlpha = 0.78; x.fillText((t.a.length > 40 ? t.a.slice(0, 39) + '…' : t.a) + ' · ' + t.n + ' plays', 250, y + 84); x.globalAlpha = 1;
      }
      const ta = ins.topArtists[0];
      x.font = font(600, 30); x.globalAlpha = 0.85;
      x.fillText((ta ? 'Top artist: ' + ta.name + '   ·   ' : '') + 'Most often around ' + hourLabel(ins.peakHour), 80, 1270); x.globalAlpha = 1;
      x.font = font(800, 26); x.globalAlpha = 0.6; x.textAlign = 'right'; x.fillText('made with Mxdify', W - 80, 120); x.textAlign = 'left'; x.globalAlpha = 1;
    };
    await draw(true);
    let url;
    try { url = cv.toDataURL('image/png'); } catch { await draw(false); url = cv.toDataURL('image/png'); } // covers without CORS taint the canvas
    return url;
  }
  function tabInsights() {
    const ins = insights(insRange);
    const stat = (n, l) => h('div', { class: 'ins-stat' }, h('b', null, n), h('span', null, l));
    const maxA = Math.max(1, ...ins.topArtists.map((a) => a.n));
    const card = async (btn) => {
      btn.disabled = true; btn.textContent = 'Making your card…';
      try {
        const url = await wrappedCard(ins);
        const a = h('a', { href: url, download: 'my-' + insRange + '-in-music.png' }); document.body.append(a); a.click(); a.remove();
        insCardUrl = url; renderTab();
      } catch (e) { toast('Could not make the card: ' + e.message); }
      btn.disabled = false;
    };
    if (!ins.plays) return [pageHead('Insights', 'Your listening, in charts.'), card_(row('Nothing yet', 'Play some music and come back. Mxdify counts songs you listen to for 30 seconds or more (Listening stats must be on in Extensions).', null))];
    return [
      pageHead('Insights', 'Your listening, in charts. Everything is worked out on this computer.', seg(INS_RANGES, () => insRange, (v) => { insRange = v; renderTab(); })),
      h('div', { class: 'ins-stats' },
        stat(fmtHours(ins.secs), 'listened'), stat(String(ins.plays), 'songs played'), stat(String(ins.artistsN), 'artists'),
        stat(ins.streak + ' d', 'current streak (best ' + ins.best + ')'), stat(hourLabel(ins.peakHour), 'your peak hour'), stat(Math.round(ins.repeatShare * 100) + '%', 'replays')),
      h('div', { class: 'ins-grid' },
        h('div', { class: 'ins-card' }, h('h3', null, 'Top artists'),
          h('div', { class: 'ins-bars' }, ins.topArtists.map((a, i) => h('div', { class: 'ins-bar' },
            h('span', { class: 'rk' }, String(i + 1)), h('div', { class: 'nm' }, h('b', null, a.name), h('i', { style: { width: (a.n / maxA) * 100 + '%' } })), h('small', null, a.n + ' plays'))))),
        h('div', { class: 'ins-card' }, h('h3', null, 'When you listen'), clockChart(ins.hours),
          h('p', { class: 'ins-note' }, 'Busiest day: ', h('b', null, WEEKDAYS[ins.peakDay]), ' · peak around ', h('b', null, hourLabel(ins.peakHour))))),
      h('h3', null, 'Top songs'),
      h('div', { class: 'ins-songs' }, ins.topTracks.map((t, i) => h('div', { class: 'ins-song' },
        coverBg(h('div', { class: 'cv' }, h('span', null, String(i + 1))), t.c, t.u, songKey(t.t, t.a)),
        h('div', { class: 'tx' }, h('b', null, t.t), h('small', null, t.a)), h('em', null, t.n + '×')))),
      h('h3', null, 'Every day you listened (last 6 months)'),
      h('div', { class: 'ins-card' }, heatmap(ins.allDays), h('div', { class: 'heat-key' }, 'Less', [0, 1, 2, 3, 4].map((l) => h('i', { class: 'l' + l })), 'More')),
      ins.discoveries.length > 0 && [h('h3', null, 'New artists you found (' + ins.discoveries.length + ')'), h('div', { class: 'ins-chips' }, ins.discoveries.slice(0, 24).map((a) => h('span', null, a)))],
      h('h3', null, 'Share it'),
      h('div', { class: 'ins-share' },
        insCardUrl ? h('img', { src: insCardUrl, alt: 'Your card' }) : h('div', { class: 'ins-ph' }, icon('sparkle'), 'Your card shows up here'),
        h('div', null, h('p', { class: 'lead' }, 'A picture of your ' + (insRange === 'all' ? 'listening' : insRange) + ' in music: minutes, top songs with covers, your top artist and peak hour. Post it anywhere.'),
          h('button', { class: 'btn primary', onClick: (e) => card(e.currentTarget) }, 'Make my card'))),
    ];
  }
  let insCardUrl = '';
  const card_ = (...k) => h('div', { class: 'card' }, ...k);

  /* Sleep timer: the same one as in Extras, reachable from the command palette */
  function setSleep(mins) {
    if (mins === 'song') mins = 'track';
    state.sleep = mins === 'track' ? { track: state.track.key || '?' } : mins ? { endAt: Date.now() + mins * 60000 } : null;
    toast(state.sleep ? (mins === 'track' ? 'Will pause after this track' : `Sleep timer: ${mins} min`) : 'Sleep timer off');
    try { updateFab(); } catch {}
    rerender();
  }
  const sleepLabel = () => (!state.sleep ? '' : state.sleep.endAt ? 'in ' + Math.max(1, Math.ceil((state.sleep.endAt - Date.now()) / 60000)) + ' min' : 'after this song');

  /* ================================================================
   * Automations: "when X, switch to Y" rules
   * ================================================================ */
  const RULE_WHEN = [['time', 'Time of day is between'], ['artist', 'The artist is'], ['title', 'The song title contains']];
  const RULE_THEN = [['theme', 'Switch to theme'], ['zen', 'Open Zen mode'], ['lyrics', 'Open lyrics']];
  const rulesState = { active: '', edges: {} };
  const timeIn = (from, to, d) => {
    const m = d.getHours() * 60 + d.getMinutes(), p = (s) => { const [a, b] = String(s || '0:0').split(':').map(Number); return (a || 0) * 60 + (b || 0); };
    const f = p(from), t = p(to);
    return f <= t ? m >= f && m < t : m >= f || m < t;
  };
  function ruleMatches(r, tr, now) {
    const v = String(r.value || '').trim().toLowerCase();
    if (r.when === 'time') return timeIn(r.from, r.to, now);
    if (!tr.title || !v) return false;
    if (r.when === 'artist') return splitArtists(tr.artist).some((a) => a.toLowerCase() === v) || tr.artist.toLowerCase().includes(v);
    if (r.when === 'title') return tr.title.toLowerCase().includes(v);
    return false;
  }
  function evalRules() {
    const rules = (S.rules || []).filter((r) => r.on);
    const tr = state.track, now = new Date();
    // theme rules: the first match wins; when none match, go back to your own theme
    const m = rules.find((r) => r.then === 'theme' && themeById(r.theme) && ruleMatches(r, tr, now));
    const key = m ? m.id : '';
    if (key !== rulesState.active) {
      if (m) {
        if (!S.rulesBase) S.rulesBase = S.themeId;
        if (S.themeId !== m.theme) { selectTheme(m.theme); toast('Automation: ' + themeById(m.theme).name); }
      } else if (S.rulesBase) {
        const prev = rules.concat(S.rules || []).find((r) => r.id === rulesState.active);
        if (!prev || S.themeId === prev.theme) selectTheme(S.rulesBase); // don't undo a theme you picked yourself
        S.rulesBase = null;
      }
      rulesState.active = key; save();
    }
    // one-off actions fire when their condition starts
    for (const r of rules) {
      if (r.then === 'theme') continue;
      const on = ruleMatches(r, tr, now), was = !!rulesState.edges[r.id];
      rulesState.edges[r.id] = on;
      if (on && !was) { if (r.then === 'zen' && !state.zenOpen) openZen(); if (r.then === 'lyrics' && !lyr.open) openLyrics(); }
    }
  }
  const RULE_PRESETS = [
    ['Night mode', 'Starlight from 10 pm to 7 am', { when: 'time', from: '22:00', to: '07:00', then: 'theme', theme: 'starlight' }],
    ['Holiday music', 'Winter when Michael Bublé plays', { when: 'artist', value: 'Michael Bublé', then: 'theme', theme: 'winter' }],
    ['Lo-fi rain', 'Rain on Glass for songs with "lofi" in the title', { when: 'title', value: 'lofi', then: 'theme', theme: 'rainglass' }],
    ['Late-night Zen', 'Zen mode at midnight', { when: 'time', from: '00:00', to: '00:30', then: 'zen' }],
  ];
  function tabAutomations() {
    S.rules = S.rules || [];
    const themeOpts = allThemes().map((t) => [t.id, t.name]);
    const add = (r) => { S.rules.push({ id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), on: true, when: 'time', from: '22:00', to: '07:00', value: '', then: 'theme', theme: 'starlight', ...r }); save(); evalRules(); renderTab(); };
    const upd = (r, k, v, re) => { r[k] = v; save(); evalRules(); if (re) renderTab(); };
    const inp = (r, k, ph, type = 'text') => { const el = h('input', { type, value: r[k] || '', placeholder: ph, style: { width: type === 'time' ? '110px' : '200px' } }); el.addEventListener('change', () => upd(r, k, el.value)); return el; };
    const active = (S.rules || []).find((r) => r.id === rulesState.active);
    return [
      pageHead('Automations', 'Let Mxdify change things for you: a theme for the time of day, a scene for an artist, Zen mode at night.'),
      active && h('div', { class: 'note' }, 'Active now: ', h('b', null, (RULE_WHEN.find(([k]) => k === active.when) || [])[1] + ' ' + (active.when === 'time' ? active.from + '–' + active.to : '"' + active.value + '"')), ' → ', (themeById(active.theme) || {}).name || ''),
      h('h3', null, 'Start from an idea'),
      h('div', { class: 'quick' }, RULE_PRESETS.map(([name, desc, r]) => h('button', { class: 'qa', onClick: () => add(r) }, h('span', { class: 'qi' }, icon('sparkle')), h('span', null, h('b', null, name), h('small', null, desc))))),
      h('h3', null, 'Your rules'),
      S.rules.length ? h('div', { class: 'rules' }, S.rules.map((r, i) => h('div', { class: 'rule' + (r.on ? '' : ' off') + (r.id === rulesState.active ? ' live' : '') },
        h('div', { class: 'rl' }, h('span', { class: 'kw' }, 'When'), select(RULE_WHEN, () => r.when, (v) => upd(r, 'when', v, true)),
          r.when === 'time' ? [inp(r, 'from', '22:00', 'time'), h('span', { class: 'kw' }, 'and'), inp(r, 'to', '07:00', 'time')] : inp(r, 'value', r.when === 'artist' ? 'e.g. Laufey' : 'e.g. lofi')),
        h('div', { class: 'rl' }, h('span', { class: 'kw' }, 'Then'), select(RULE_THEN, () => r.then, (v) => upd(r, 'then', v, true)),
          r.then === 'theme' && select(themeOpts, () => r.theme, (v) => upd(r, 'theme', v))),
        h('div', { class: 'ra' },
          i > 0 && h('button', { class: 'btn', title: 'Move up (first match wins)', onClick: () => { S.rules.splice(i - 1, 0, S.rules.splice(i, 1)[0]); save(); evalRules(); renderTab(); } }, '↑'),
          h('button', { class: 'btn', onClick: () => { S.rules.splice(i, 1); save(); evalRules(); renderTab(); } }, 'Delete'),
          sw(() => r.on, (v) => upd(r, 'on', v, true))))))
        : card_(row('No rules yet', 'Pick an idea above or add your own.', null)),
      h('div', { class: 'btns', style: { marginTop: '12px' } }, h('button', { class: 'btn primary', onClick: () => add({}) }, '+ Add a rule')),
      h('p', { class: 'lead', style: { marginTop: '14px', fontSize: '12.5px' } }, 'Theme rules switch back to your own theme when they stop matching. If you pick a different theme yourself, Mxdify leaves it alone. When several rules match, the one higher in the list wins.'),
    ];
  }

  /* ================================================================
   * Command palette (Ctrl+Alt+K / Cmd+Opt+K): search everything
   * ================================================================ */
  let pal = null;
  const RECENT_KEY = 'prism:palette:recent';
  function paletteItems() {
    const items = [];
    const add = (group, label, run, hint = '') => items.push({ group, label, run, hint, id: group + ':' + label });
    const openTab = (id) => () => { togglePanel(true); activeTab = id; renderNav(); renderTab(true); };
    for (const [id, label] of TABS) add('Go to', label, openTab(id), 'page');
    add('Go to', 'Insights', openTab('insights'), 'page');
    for (const t of allThemes()) add('Theme', t.name, () => { selectTheme(t.id); toast('Theme: ' + t.name); rerender(); }, t.look && t.look.background && t.look.background.type === 'scene' ? 'scene' : '');
    for (const [id, sc] of Object.entries(SCENES)) add('Scene', sc.name, () => { setPath('background.type', 'scene'); setPath('background.scene', id); toast('Scene: ' + sc.name); rerender(); }, 'wallpaper');
    for (const [id, fx] of Object.entries(EFFECTS)) add('Effect', fx.name, () => { setPath('effect.type', id); toast('Effect: ' + fx.name); rerender(); });
    add('Effect', 'No effect', () => { setPath('effect.type', 'none'); rerender(); });
    for (const sn of SNIPPETS) add('Snippet', (S.snippets[sn.id] ? 'Turn off: ' : 'Turn on: ') + sn.name, () => { S.snippets[sn.id] = !S.snippets[sn.id]; save(); apply(); toast(sn.name + (S.snippets[sn.id] ? ' on' : ' off')); });
    add('Do', 'Zen mode', () => (state.zenOpen ? closeZen() : openZen()), MOD + 'Z');
    add('Do', 'Lyrics', () => (lyr.open ? closeLyrics() : openLyrics()), MOD + 'L');
    add('Do', 'Visualizer', () => (vz.open ? closeViz() : openViz()), MOD + 'V');
    add('Do', 'Make a visualizer', () => vizEdit({ kind: 'mine', rec: newMyViz() }));
    for (const d of vizList()) add('Visualizer', d.name, () => { togglePanel(false); openViz(d.id); }, 'full screen');
    add('Do', 'Fix something that looks wrong', () => startPicker('fix'), MOD + 'F');
    add('Do', 'Hide an element (click it)', () => startPicker(), MOD + 'H');
    add('Do', 'Random theme', () => { const all = allThemes(); const t = all[Math.floor(Math.random() * all.length)]; selectTheme(t.id); toast('Theme: ' + t.name); });
    add('Do', 'Make my Insights card', () => { insRange = 'month'; openTab('insights')(); });
    add('Do', 'Copy what\'s playing', () => { const t = readNowPlaying(); if (t.title) copy(t.title + ' - ' + t.artist); });
    add('Do', S.discord.on ? 'Turn off Discord status' : 'Turn on Discord status', () => { S.discord.on = !S.discord.on; save(); discordTick(true); toast('Discord status ' + (S.discord.on ? 'on' : 'off')); });
    if (!IS_WEB && liveConfigured()) add('Do', upd.state === 'ready' ? 'Restart to finish updating Mxdify' : 'Check for Mxdify updates', () => (upd.state === 'ready' ? restartForUpdate() : checkLiveUpdate(true).then(() => toast(updStatusText()[1]))));
    add('Player', 'Play / pause', () => control('play'), 'Space');
    add('Player', 'Next song', () => control('next'));
    add('Player', 'Previous song', () => control('prev'));
    for (const m of [15, 30, 45, 60, 90]) add('Sleep timer', 'Stop music in ' + m + ' minutes', () => setSleep(m));
    add('Sleep timer', 'Stop music at the end of this song', () => setSleep('song'));
    if (state.sleep) add('Sleep timer', 'Cancel sleep timer (' + sleepLabel() + ')', () => setSleep(0));
    for (const x of myExts) add('My extension', (x.enabled ? 'Turn off: ' : 'Turn on: ') + x.name, () => { setExtEnabled(x, !x.enabled); toast(x.name + (x.enabled ? ' on' : ' off')); });
    return items;
  }
  function fuzzy(q, s) {
    q = q.toLowerCase(); s = s.toLowerCase();
    if (!q) return 1;
    const i = s.indexOf(q);
    if (i >= 0) return 100 - i + (i === 0 || s[i - 1] === ' ' ? 40 : 0);
    let si = 0, score = 0, streak = 0;
    for (const ch of q) { const j = s.indexOf(ch, si); if (j < 0) return 0; streak = j === si ? streak + 1 : 0; score += 1 + streak * 2; si = j + 1; }
    return score;
  }
  function closePalette() { if (pal) { pal.el.remove(); pal = null; } }
  function openPalette() {
    if (pal) return closePalette();
    const recent = (() => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; } })();
    const all = paletteItems();
    const input = h('input', { type: 'text', placeholder: 'Search themes, scenes, effects, pages and actions…', spellcheck: 'false' });
    const list = h('div', { class: 'pal-list', role: 'listbox' });
    const el = h('div', { class: 'pal-wrap', onClick: (e) => { if (e.target === el) closePalette(); } }, h('div', { class: 'pal' }, h('div', { class: 'pal-in' }, icon('search'), input, h('kbd', null, 'Esc')), list));
    pal = { el, sel: 0, shown: [] };
    const run = (it) => {
      closePalette();
      try { localStorage.setItem(RECENT_KEY, JSON.stringify([it.id, ...recent.filter((r) => r !== it.id)].slice(0, 6))); } catch {}
      it.run();
    };
    const paint = () => {
      const q = input.value.trim();
      let shown;
      if (!q) shown = [...recent.map((id) => all.find((x) => x.id === id)).filter(Boolean).map((x) => ({ ...x, group: 'Recent' })), ...all.filter((x) => x.group === 'Do' || x.group === 'Go to').slice(0, 10)];
      else shown = all.map((x) => ({ x, s: Math.max(fuzzy(q, x.label), fuzzy(q, x.group + ' ' + x.label) * 0.8) })).filter((o) => o.s > 0).sort((a, b) => b.s - a.s).slice(0, 40).map((o) => o.x);
      pal.shown = shown; pal.sel = Math.min(pal.sel, Math.max(0, shown.length - 1));
      let lastGroup = '';
      list.replaceChildren(...(shown.length ? shown.flatMap((it, i) => {
        const out = [];
        if (it.group !== lastGroup) { out.push(h('div', { class: 'pal-g' }, it.group)); lastGroup = it.group; }
        out.push(h('div', { class: 'pal-it' + (i === pal.sel ? ' on' : ''), role: 'option', onMousemove: () => { if (pal.sel !== i) { pal.sel = i; paint(); } }, onClick: () => run(it) }, h('span', null, it.label), it.hint && h('small', null, it.hint)));
        return out;
      }) : [h('div', { class: 'pal-empty' }, 'Nothing matches "' + q + '"')]));
      const on = list.querySelector('.pal-it.on'); if (on) on.scrollIntoView({ block: 'nearest' });
    };
    input.addEventListener('input', () => { pal.sel = 0; paint(); });
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'ArrowDown') { pal.sel = Math.min(pal.shown.length - 1, pal.sel + 1); paint(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { pal.sel = Math.max(0, pal.sel - 1); paint(); e.preventDefault(); }
      else if (e.key === 'Enter') { const it = pal.shown[pal.sel]; if (it) run(it); e.preventDefault(); }
      else if (e.key === 'Escape') { closePalette(); e.preventDefault(); }
    });
    ui.append(el);
    paint();
    setTimeout(() => input.focus(), 0);
  }

  /* ---------- Layout tab ---------- */
  function tabLayout() {
    const L = S.layout;
    const cf = h('input', { type: 'text', value: L.customFont, placeholder: 'Any Google Font or installed font', style: { width: '230px' } });
    cf.addEventListener('change', () => setPath('layout.customFont', cf.value));
    return [
      h('h2', null, 'Layout'),
      h('p', { class: 'lead' }, 'Shape, spacing and type.'),
      card(
        row('Panel corner radius', null, range('layout.radius', 0, 32, 1, 'px')),
        row('Gap between panels', null, range('layout.gap', 0, 24, 1, 'px')),
        row('Cover art corners', null, range('layout.coverRadius', 0, 40, 1, 'px')),
        row('Floating player bar', 'Detach the bottom bar into a rounded, floating dock.', swPath('layout.floatingBar')),
        row('Smooth color transitions', 'Fade between colors when the theme or album changes.', swPath('layout.smooth'))),
      h('h3', null, 'Typography'),
      card(
        row('Font', 'Google Fonts load automatically when available.', select(Object.entries(FONTS).map(([k, f]) => [k, f.label]), () => L.font, (v) => { setPath('layout.font', v); renderTab(); })),
        L.font === 'custom' && row('Font name', null, cf)),
    ];
  }

  /* ---------- Hide tab ---------- */
  function tabHide() {
    const add = h('input', { type: 'text', placeholder: 'CSS selector, e.g. [data-testid="lyrics-button"]', style: { flex: '1' } });
    const addSel = () => {
      const v = add.value.trim();
      if (!v) return;
      try { document.querySelector(v); } catch { return toast('That selector isn’t valid'); }
      S.customHide.push(v); save(); apply(); renderTab();
    };
    add.addEventListener('keydown', (e) => e.key === 'Enter' && addSel());
    return [
      h('h2', null, 'Hide elements'),
      h('p', { class: 'lead' }, 'Declutter Spotify. Or point and click on anything to hide it.'),
      h('div', { class: 'btns' }, h('button', { class: 'btn primary', onClick: () => startPicker() }, icon('target', 'ic sm'), 'Pick an element to hide'), h('span', { style: { alignSelf: 'center', color: 'var(--p-sub)', fontSize: '12px' } }, h('kbd', null, MOD + 'H'), ' works anywhere')),
      card(...HIDEABLE.map(([id, label]) => row(label, null, sw(() => !!S.hide[id], (v) => { S.hide[id] = v; save(); apply(); })))),
      h('h3', null, 'Your hidden elements'),
      h('div', { style: { display: 'flex', gap: '8px' } }, add, h('button', { class: 'btn', onClick: addSel }, 'Add')),
      S.customHide.length
        ? h('div', { class: 'chips' }, S.customHide.map((sel, i) => h('div', { class: 'chip' }, h('code', { title: sel }, sel),
          h('button', { class: 'iconbtn', title: 'Unhide', onClick: () => { S.customHide.splice(i, 1); save(); apply(); renderTab(); } }, icon('trash')))))
        : h('p', { class: 'lead', style: { marginTop: '10px' } }, 'Nothing yet.'),
    ];
  }

  /* ---------- Snippets tab ---------- */
  function tabSnippets() {
    return [
      h('h2', null, 'Snippets'),
      h('p', { class: 'lead' }, 'Small, stackable tweaks. Mix and match.'),
      card(...SNIPPETS.map((sn) => row(sn.name, sn.desc, sw(() => !!S.snippets[sn.id], (v) => { S.snippets[sn.id] = v; save(); apply(); })))),
    ];
  }

  /* ---------- CSS tab ---------- */
  function tabCss() {
    const ta = h('textarea', { class: 'code', spellcheck: 'false', value: S.customCss, placeholder: '/* Your CSS, applied live */\n.Root__main-view {\n  border: 1px solid var(--prism-accent);\n}' });
    let t;
    ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { S.customCss = ta.value; save(); apply(); }, 250); });
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('  ', s, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
      e.stopPropagation();
    });
    return [
      h('h2', null, 'Custom CSS'),
      h('p', { class: 'lead' }, 'Applied live, on top of everything else. Available variables: ',
        ['--prism-accent', '--prism-accent2', '--prism-bg', '--prism-surface', '--prism-elev', '--prism-text', '--prism-sub', '--prism-frame', '--prism-radius', '--prism-gap'].map((v) => [h('kbd', null, v), ' '])),
      ta,
    ];
  }


  /* ---------- Share card (a "Wrapped"-style image of your stats) ---------- */
  const loadImg = (src) => new Promise((res) => { if (!src) return res(null); const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  async function makeShareCard(range) {
    const st = computeStats(range);
    const p = lastPalette || resolvePalette();
    const W = 1080, H = 1350;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const FONT = '"SpotifyMixUI", "CircularSp", system-ui, -apple-system, "Segoe UI", sans-serif';
    const dark = mix(p.bg, '#000000', 0.35);
    g.fillStyle = dark; g.fillRect(0, 0, W, H);
    for (const [x, y, r, c, a] of [[200, 160, 620, p.accent, 0.55], [960, 520, 560, p.accent2, 0.45], [380, 1250, 640, mix(p.accent, '#3b2bd9', 0.5), 0.35]]) {
      g.globalAlpha = a; g.drawImage(cloud(c), x - r, y - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
    const tmp = makeWorld(); tmp.ctx = g; tmp.w = W; tmp.h = H; fxReset(tmp, 'stars', 40); drawStars(tmp, 0, fxColors(), 0);
    g.globalAlpha = 1;
    const txt = (t, x, y, size, weight = 700, color = p.text, align = 'left', maxW) => {
      g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
      let s2 = String(t);
      if (maxW) while (g.measureText(s2).width > maxW && s2.length > 1) s2 = s2.slice(0, -2) + '…';
      g.fillText(s2, x, y);
    };
    const label = { today: 'Today', week: 'Last 7 days', all: 'All time' }[range];
    txt('MY SPOTIFY', 80, 130, 30, 800, p.accent);
    txt(label, 80, 178, 40, 600, mix(p.text, dark, 0.25));
    txt(st.minutes.toLocaleString(), 80, 360, 170, 800);
    txt('minutes listened', 84, 420, 38, 600, mix(p.text, dark, 0.3));
    txt(`${st.plays.toLocaleString()} plays · ${st.artistCount.toLocaleString()} artists`, 84, 476, 32, 500, mix(p.text, dark, 0.45));
    txt('Top artists', 80, 610, 34, 800, p.accent);
    st.topArtists.slice(0, 5).forEach(([a], i) => { txt(String(i + 1), 80, 690 + i * 96, 40, 800, mix(p.text, dark, 0.5)); txt(a, 134, 690 + i * 96, 42, 700, p.text, 'left', 360); });
    txt('Top songs', 560, 610, 34, 800, p.accent);
    const covers = await Promise.all(st.topTracks.slice(0, 5).map((t) => loadImg(hiRes(t.c))));
    st.topTracks.slice(0, 5).forEach((t, i) => {
      const y = 644 + i * 96;
      if (covers[i]) { g.save(); g.beginPath(); g.roundRect(560, y, 72, 72, 10); g.clip(); g.drawImage(covers[i], 560, y, 72, 72); g.restore(); }
      txt(t.t, covers[i] ? 650 : 560, y + 32, 32, 700, p.text, 'left', 350);
      txt(t.a, covers[i] ? 650 : 560, y + 64, 26, 500, mix(p.text, dark, 0.45), 'left', 350);
    });
    g.globalAlpha = 0.12; g.fillStyle = p.text; g.fillRect(80, 1170, W - 160, 2); g.globalAlpha = 1;
    txt(new Date().toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' }), 80, 1240, 28, 600, mix(p.text, dark, 0.45));
    txt('made with Mxdify', W - 80, 1240, 28, 700, mix(p.text, dark, 0.35), 'right');
    return cv;
  }
  async function shareCardDialog(range) {
    let cv;
    try { cv = await makeShareCard(range); } catch (e) { return toast('Couldn’t create the image'); }
    const url = cv.toDataURL('image/png');
    const close = () => dlg.remove();
    const dlg = h('div', { class: 'modal', onClick: (e) => e.target === dlg && close() },
      h('div', { class: 'mbox' },
        h('img', { src: url, alt: 'Your listening stats card' }),
        h('div', { class: 'btns', style: { justifyContent: 'flex-end', margin: '14px 0 0' } },
          h('button', { class: 'btn', onClick: close }, 'Close'),
          h('button', { class: 'btn', onClick: async () => {
            try { const blob = await new Promise((r) => cv.toBlob(r, 'image/png')); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast('Image copied — paste it anywhere'); }
            catch { toast('Copy isn’t allowed here — use Save instead'); }
          } }, 'Copy image'),
          h('button', { class: 'btn primary', onClick: () => { const a = h('a', { href: url, download: `prism-stats-${range}.png` }); document.body.append(a); a.click(); a.remove(); } }, 'Save image'))));
    ui.querySelector('.root').append(dlg);
  }


  /* ================================================================
   * Community gallery (GitHub-hosted) + Creator studio
   *   A package = a public GitHub repo with the topic "mxdify-addon" and a mxdify.json at its root.
   * ================================================================ */
  const TOPIC = 'mxdify-addon';
  const IS_WEB = /(^|\.)open\.spotify\.com$/.test(location.hostname);
  const gal = { items: null, status: 'idle', error: '', type: 'all', sort: 'stars', q: '', manifests: new Map() };
  const GAL_CACHE = 'mxdify:gallery:v1';
  const cleanStr = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  const safePath = (v, ext) => typeof v === 'string' && /^[\w./-]{1,120}$/.test(v) && !v.includes('..') && !v.startsWith('/') && (!ext || v.toLowerCase().endsWith(ext)) ? v : null;
  function validateManifest(m) {
    if (!m || typeof m !== 'object') return null;
    const type = ['theme', 'snippet', 'extension', 'visualizer'].includes(m.type) ? m.type : null;
    if (!type) return null;
    const out = { type, name: cleanStr(m.name, 60) || 'Untitled', description: cleanStr(m.description, 280), author: cleanStr(m.author, 40), version: cleanStr(m.version, 20) || '1.0.0', preview: safePath(m.preview) };
    if (type === 'theme') {
      const c = m.theme && m.theme.colors; if (!c) return null;
      const colors = {};
      for (const [k] of COLOR_KEYS) { if (!validHex(c[k])) return null; colors[k] = normHex(c[k]); }
      out.theme = { colors, look: sanitizeLook(m.theme.look) };
    }
    if (type === 'snippet') { out.css = safePath(m.css, '.css'); if (!out.css) return null; }
    if (type === 'extension' || type === 'visualizer') { out.script = safePath(m.script, '.js'); if (!out.script) return null; }
    return out;
  }
  const rawUrl = (repo, branch, path) => `https://raw.githubusercontent.com/${repo.full_name}/${encodeURIComponent(branch || repo.default_branch)}/${path}`;
  async function loadGallery(force) {
    if (gal.status === 'loading') return;
    if (!force) {
      try { const c = JSON.parse(localStorage.getItem(GAL_CACHE) || 'null'); if (c && Date.now() - c.at < 20 * 60000) { gal.items = c.items; gal.status = 'ready'; return; } } catch {}
    }
    gal.status = 'loading'; gal.error = ''; rerender();
    try {
      const j = await net(`https://api.github.com/search/repositories?q=topic:${TOPIC}&sort=stars&order=desc&per_page=60`);
      gal.items = ((j && j.items) || []).map((r) => ({ full_name: r.full_name, name: r.name, owner: r.owner && r.owner.login, avatar: r.owner && r.owner.avatar_url, stars: r.stargazers_count, updated: r.pushed_at, default_branch: r.default_branch, url: r.html_url, description: r.description || '' }));
      gal.status = 'ready';
      try { localStorage.setItem(GAL_CACHE, JSON.stringify({ at: Date.now(), items: gal.items })); } catch {}
    } catch (e) { gal.status = 'error'; gal.error = e.message || 'Couldn’t reach GitHub'; }
    rerender();
  }
  async function manifestFor(item) {
    if (gal.manifests.has(item.full_name)) return gal.manifests.get(item.full_name);
    const pr = net(rawUrl(item, null, 'mxdify.json')).then(validateManifest).catch(() => null);
    gal.manifests.set(item.full_name, pr);
    return pr;
  }
  const installed = () => S.community;
  /* Add-ons that run code (extensions, visualizers) only run if you allowed that exact version on this computer.
     The list of what you allowed lives outside the settings, so settings pasted in from someone else can't allow
     anything. Each one is pinned to a commit and fingerprinted (SHA-384); the browser refuses an extension whose
     file doesn't match. */
  const TRUST_KEY = 'prism:trusted:v1';
  const PINNED = /^[0-9a-f]{40}$/;
  const REPO_NAME = /^[\w.-]+\/[\w.-]+$/;
  const readTrust = () => { try { const a = JSON.parse(localStorage.getItem(TRUST_KEY) || '[]'); return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []; } catch { return []; } };
  const trustId = (full, r) => `${r.type}:${full}@${r.ref}#${r.integrity}`;
  function allowCode(full, r) {
    const keep = readTrust().filter((k) => !k.startsWith(`${r.type}:${full}@`));
    keep.push(trustId(full, r));
    try { localStorage.setItem(TRUST_KEY, JSON.stringify(keep)); } catch {}
  }
  function forgetCode(full) { try { localStorage.setItem(TRUST_KEY, JSON.stringify(readTrust().filter((k) => !k.includes(`:${full}@`)))); } catch {} }
  const runsCode = (r) => r && (r.type === 'extension' || r.type === 'visualizer');
  const codeAllowed = (full, r) => !!(r && REPO_NAME.test(full) && PINNED.test(r.ref || '') && r.integrity && readTrust().includes(trustId(full, r)));
  async function fingerprint(text) {
    const d = new Uint8Array(await crypto.subtle.digest('SHA-384', new TextEncoder().encode(text)));
    let b = ''; for (const x of d) b += String.fromCharCode(x);
    return 'sha384-' + btoa(b);
  }
  const vizOk = new Set(); // community visualizers whose saved code still matches what you allowed
  async function checkCommunityViz() {
    vizOk.clear();
    for (const [full, r] of Object.entries(S.community || {})) {
      if (r.type !== 'visualizer' || !r.code || !codeAllowed(full, r)) continue;
      try { if ((await fingerprint(r.code)) === r.integrity) vizOk.add(full); } catch {}
    }
  }
  /** For an add-on that's off until you allow it: show the warning again and install a fresh, pinned copy from GitHub. */
  async function allowItem(full) {
    const r = S.community[full];
    if (!r || !REPO_NAME.test(full)) return;
    let man = null;
    try { man = validateManifest(await net(`https://raw.githubusercontent.com/${full}/HEAD/mxdify.json`)); } catch {}
    if (!man || man.type !== r.type) return toast('Couldn’t reach that add-on on GitHub. Try again in a minute.');
    await installItem({ full_name: full, owner: r.author, url: r.url || 'https://github.com/' + full, default_branch: 'HEAD' }, man, true);
  }
  async function installItem(item, man, again) {
    if (!REPO_NAME.test(item.full_name)) return;
    if (man.type === 'extension') {
      if (IS_WEB) return toast('Extensions only run in the Spotify desktop app');
      const ok = await confirmDialog(again ? 'Allow this extension?' : 'Install an extension?', `“${man.name}” by ${item.owner} runs code inside Spotify, with the same access you have. Only install extensions from people you trust — you can read the code on GitHub first. Mxdify keeps exactly this version and won’t run a changed copy.`, again ? 'Allow' : 'Install', item.url);
      if (!ok) return;
    }
    if (man.type === 'visualizer') {
      const ok = await confirmDialog(again ? 'Allow this visualizer?' : 'Install a visualizer?', `“${man.name}” by ${item.owner} is made of code that runs inside Spotify while it’s on screen, with the same access you have. Only install visualizers from people you trust — you can read the code on GitHub first. Mxdify keeps exactly this version and won’t run a changed copy.`, again ? 'Allow' : 'Install', item.url);
      if (!ok) return;
    }
    // Always pin to an exact commit: if GitHub can't say which one, install nothing rather than "whatever's newest".
    let sha = '';
    try { const c = await net(`https://api.github.com/repos/${item.full_name}/commits/${encodeURIComponent(item.default_branch || 'HEAD')}`); sha = (c && c.sha) || ''; } catch {}
    if (!PINNED.test(sha)) return toast('Couldn’t check which version to install (GitHub didn’t answer). Nothing was installed — try again in a minute.');
    const ref = sha;
    const rec = { type: man.type, name: man.name, author: item.owner, version: man.version, ref, url: item.url, enabled: true, at: Date.now() };
    if (man.type === 'theme') {
      const t = newTheme(man.theme.colors, man.name, man.theme.look);
      t.community = item.full_name; rec.themeId = t.id;
    } else if (man.type === 'visualizer') {
      const code = await net(`https://cdn.jsdelivr.net/gh/${item.full_name}@${ref}/${man.script}`, 'text').catch(() => null)
        ?? await net(rawUrl(item, ref, man.script), 'text').catch(() => null);
      if (!code) return toast('Couldn’t download that visualizer');
      if (code.length > 100000) return toast('That visualizer is too big (over 100 KB)');
      rec.code = code; rec.path = man.script;
      rec.integrity = await fingerprint(code);
    } else if (man.type === 'snippet') {
      const css = await net(`https://cdn.jsdelivr.net/gh/${item.full_name}@${ref}/${man.css}`, 'text').catch(() => null)
        ?? await net(rawUrl(item, ref, man.css), 'text').catch(() => null);
      if (!css) return toast('Couldn’t download that snippet');
      rec.css = css.slice(0, 60000);
    } else {
      rec.script = `https://cdn.jsdelivr.net/gh/${item.full_name}@${ref}/${man.script}`; rec.path = man.script;
      const code = await net(rec.script, 'text').catch(() => null);
      if (!code) return toast('Couldn’t download that extension');
      if (code.length > 300000) return toast('That extension is too big (over 300 KB)');
      rec.integrity = await fingerprint(code); // the browser checks the file against this every time it loads
    }
    if (runsCode(rec)) allowCode(item.full_name, rec);
    S.community[item.full_name] = rec;
    save(); apply();
    if (rec.type === 'visualizer') await checkCommunityViz();
    if (rec.type === 'extension') { loadedScripts.delete(item.full_name); loadCommunityScript(item.full_name, rec); }
    rerender();
    toast(`Installed “${man.name}”`);
  }
  function removeItem(full) {
    const rec = S.community[full];
    if (!rec) return;
    if (rec.type === 'theme') { S.customThemes = S.customThemes.filter((t) => t.id !== rec.themeId); if (S.themeId === rec.themeId) selectTheme('midnight'); }
    delete S.community[full];
    forgetCode(full); vizOk.delete(full);
    save(); apply(); rerender();
    if (rec.type === 'visualizer' && S.background.type === 'visualizer' && S.background.vizId === 'c:' + full) setPath('background.type', 'none');
    toast(rec.type === 'extension' ? 'Removed — restart Spotify to fully unload it' : 'Removed');
  }
  const loadedScripts = new Set();
  function loadCommunityScript(full, rec) {
    if (IS_WEB || !rec.enabled || loadedScripts.has(full)) return;
    // Only the exact file you allowed: pinned commit on jsDelivr, fingerprint checked by the browser.
    const okUrl = typeof rec.script === 'string' && rec.script.startsWith(`https://cdn.jsdelivr.net/gh/${full}@${rec.ref}/`) && !rec.script.includes('..');
    if (!okUrl || !codeAllowed(full, rec)) { rec.error = 'Off until you allow it'; return; }
    loadedScripts.add(full);
    const sc = document.createElement('script');
    sc.src = rec.script; sc.async = true; sc.dataset.mxdify = full;
    sc.integrity = rec.integrity; sc.crossOrigin = 'anonymous';
    sc.onerror = () => { rec.error = 'Couldn’t load'; toast(`Extension “${rec.name}” couldn’t load`); };
    document.head.appendChild(sc);
  }
  function communityCSS() {
    let css = '';
    for (const [full, r] of Object.entries(S.community || {})) if (r.type === 'snippet' && r.enabled && r.css) css += `\n/* community: ${full} */\n${r.css}\n`;
    return css;
  }
  function confirmDialog(title, text, okLabel, link) {
    return new Promise((res) => {
      const close = (v) => { dlg.remove(); res(v); };
      const dlg = h('div', { class: 'modal', onClick: (e) => e.target === dlg && close(false) },
        h('div', { class: 'mbox fixbox' }, h('div', { class: 'ct' }, title), h('p', { class: 'lead' }, text),
          h('div', { class: 'btns' },
            link && h('button', { class: 'btn', onClick: () => openUrl(link) }, 'View code'),
            h('div', { style: { flex: '1' } }),
            h('button', { class: 'btn', onClick: () => close(false) }, 'Cancel'),
            h('button', { class: 'btn primary', onClick: () => close(true) }, okLabel))));
      ui.querySelector('.root').append(dlg);
    });
  }
  /* --- mini theme preview (pure CSS) used by gallery cards and the studio --- */
  function mockPreview(c, fxType, sceneId) {
    const fxBg = sceneId ? '' : fxPreview(fxType, c);
    const shot = sceneId ? scenePreview(sceneId, c, 160, 100) : ''; // placeholder; sharpened after render
    const pane = (k) => (shot ? `color-mix(in srgb, ${c[k]} 52%, transparent)` : c[k]);
    return h('div', { class: 'mock' + (shot ? ' mk-scene' : ''), 'data-scene': shot ? sceneId : null, 'data-colors': shot ? JSON.stringify({ accent: c.accent, accent2: c.accent2, bg: c.bg }) : null,
      style: shot ? { backgroundImage: `url("${shot}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : { background: c.frame } },
      shot && h('canvas', { class: 'mk-live' }),
      h('div', { class: 'mk-side', style: { background: pane('bg') } }, [0, 1, 2, 3].map((i) => h('i', { style: { background: i ? c.surface : c.accent, opacity: i ? 1 : 0.9 } }))),
      h('div', { class: 'mk-main', style: { background: shot ? pane('bg') : `linear-gradient(180deg, color-mix(in srgb, ${c.accent} 28%, ${c.bg}), ${c.bg} 55%)` } },
        h('b', { style: { background: c.text } }), h('s', { style: { background: c.subtext } }),
        h('div', { class: 'mk-cards' }, [0, 1, 2].map(() => h('span', { style: { background: c.surface } })))),
      h('div', { class: 'mk-bar', style: { background: shot ? pane('bg') : c.frame } }, h('em', { style: { background: c.text } }), h('u', { style: { background: `linear-gradient(90deg, ${c.accent} 45%, ${c.surface} 45%)` } })),
      fxBg && h('div', { class: 'fxp', style: { backgroundImage: fxBg } }));
  }
  function galleryCard(item) {
    const rec = S.community[item.full_name];
    const body = h('div', { class: 'gbody' }, h('div', { class: 'gskel' }));
    const shot = h('div', { class: 'gshot' });
    const card = h('div', { class: 'gcard' }, shot, body);
    manifestFor(item).then((man) => {
      if (!man) { card.remove(); return; }
      if (gal.type !== 'all' && man.type !== gal.type) { card.remove(); return; }
      if (man.preview) shot.append(h('img', { src: rawUrl(item, null, man.preview), alt: '', loading: 'lazy', onError: (e) => e.target.remove() }));
      else if (man.type === 'theme') shot.append(mockPreview(man.theme.colors, man.theme.look && man.theme.look.effect && man.theme.look.effect.type));
      else shot.append(h('div', { class: 'gtype-art' }, icon(man.type === 'snippet' ? 'snippets' : man.type === 'visualizer' ? 'viz' : 'extensions')));
      const btn = rec
        ? h('button', { class: 'btn', onClick: () => removeItem(item.full_name) }, 'Remove')
        : h('button', { class: 'btn primary', disabled: man.type === 'extension' && IS_WEB, title: man.type === 'extension' && IS_WEB ? 'Extensions run in the desktop app' : '', onClick: () => installItem(item, man) }, 'Install');
      body.replaceChildren(
        h('div', { class: 'gtop' }, h('span', { class: 'chip-type t-' + man.type }, man.type), h('span', { class: 'gstars' }, icon('starFill', 'ic xs'), String(item.stars))),
        h('div', { class: 'gname' }, man.name),
        h('div', { class: 'gdesc' }, man.description || item.description),
        h('div', { class: 'gfoot' },
          h('span', { class: 'gauthor' }, item.avatar && h('img', { src: item.avatar + (item.avatar.includes('?') ? '&' : '?') + 's=40', alt: '', onError: (e) => e.target.remove() }), h('span', null, item.owner)),
          h('div', { style: { flex: '1' } }),
          h('button', { class: 'iconbtn', title: 'Open on GitHub', onClick: () => openUrl(item.url) }, icon('extensions', 'ic sm')),
          rec ? h('span', { class: 'pill ok' }, 'Installed') : null, btn));
    });
    return card;
  }
  function tabCommunity() {
    if (gal.status === 'idle') setTimeout(() => loadGallery(false), 0);
    const search = h('input', { type: 'text', class: 'search', placeholder: 'Search the community…', value: gal.q });
    search.addEventListener('input', () => { gal.q = search.value; clearTimeout(search._t); search._t = setTimeout(() => { renderTab(); const s2 = mainEl.querySelector('.search'); s2 && (s2.focus(), s2.setSelectionRange(99, 99)); }, 250); });
    const mine = Object.entries(S.community || {});
    let items = (gal.items || []).slice();
    if (gal.q) { const q = gal.q.toLowerCase(); items = items.filter((i) => (i.name + ' ' + i.owner + ' ' + i.description).toLowerCase().includes(q)); }
    if (gal.sort === 'new') items.sort((a, b) => String(b.updated).localeCompare(String(a.updated)));
    return [
      pageHead('Community', 'Themes, snippets and extensions made by Mxdify users. Install with one click.',
        h('button', { class: 'btn', onClick: () => { activeTab = 'create'; renderNav(); renderTab(); } }, icon('edit', 'ic sm'), 'Make your own')),
      h('div', { class: 'toolbar' }, search,
        seg([['all', 'All'], ['theme', 'Themes'], ['visualizer', 'Visualizers'], ['snippet', 'Snippets'], ['extension', 'Extensions']], () => gal.type, (v) => { gal.type = v; renderTab(); }),
        seg([['stars', 'Popular'], ['new', 'New']], () => gal.sort, (v) => { gal.sort = v; renderTab(); }),
        h('button', { class: 'iconbtn', title: 'Refresh', onClick: () => loadGallery(true) }, icon('refresh', 'ic sm'))),
      mine.length > 0 && [h('h3', null, 'Installed'), card(...mine.map(([full, r]) => row(r.name, `${r.type} by ${r.author}${runsCode(r) && !codeAllowed(full, r) ? ' — off until you allow it' : r.error ? ' — ' + r.error : ''}`,
        h('div', { class: 'btns', style: { margin: 0 } },
          runsCode(r) && !codeAllowed(full, r) && h('button', { class: 'btn primary', onClick: () => allowItem(full) }, 'Allow…'),
          r.type !== 'theme' && (!runsCode(r) || codeAllowed(full, r)) && sw(() => r.enabled, (v) => { r.enabled = v; save(); apply(); if (v && r.type === 'extension') loadCommunityScript(full, r); if (!v && r.type === 'extension') toast('Restart Spotify to fully unload it'); }),
          h('button', { class: 'btn', onClick: () => removeItem(full) }, 'Remove')))))],
      h('h3', null, 'Browse'),
      gal.status === 'loading' && h('div', { class: 'ggrid' }, [0, 1, 2, 3, 4, 5].map(() => h('div', { class: 'gcard skeleton' }, h('div', { class: 'gshot' }), h('div', { class: 'gbody' }, h('div', { class: 'gskel' }))))),
      gal.status === 'error' && h('div', { class: 'empty' }, h('b', null, 'Couldn’t load the community gallery'), h('span', null, gal.error), h('button', { class: 'btn', onClick: () => loadGallery(true) }, 'Try again')),
      gal.status === 'ready' && (items.length
        ? h('div', { class: 'ggrid' }, items.map(galleryCard))
        : h('div', { class: 'empty' }, h('b', null, gal.q ? 'Nothing matches that search' : 'No community add-ons yet'), h('span', null, 'Be the first — make a theme in Create and publish it in a few minutes.'),
          h('button', { class: 'btn primary', onClick: () => { activeTab = 'create'; renderNav(); renderTab(); } }, 'Create something'))),
    ];
  }

  /* --- Creator studio --- */
  const studio = { kind: 'theme', name: '', desc: '', author: '', themeId: '', css: '/* Your snippet */\n.Root__main-view {\n  border: 1px solid var(--prism-accent);\n}\n', js: `// Your Mxdify extension. window.Mxdify is ready when this runs.
(function start() {
  if (!window.Mxdify) return setTimeout(start, 300);
  Mxdify.on('apply', (palette) => console.log('Theme changed', palette.accent));
  Mxdify.toast('Hello from my extension!');
})();
`, previewSnippet: false, vizCode: '' };
  function zipFiles(files) { // tiny "stored" (uncompressed) zip writer
    const enc = new TextEncoder(), parts = [], central = [];
    let off = 0;
    const crc = (b) => { let c = -1; for (let i = 0; i < b.length; i++) { c ^= b[i]; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return (c ^ -1) >>> 0; };
    for (const f of files) {
      const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, c = crc(data);
      const lh = new DataView(new ArrayBuffer(30));
      [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [14, c, 4], [18, data.length, 4], [22, data.length, 4], [26, name.length, 2]].forEach(([o, v, n]) => (n === 4 ? lh.setUint32(o, v, true) : lh.setUint16(o, v, true)));
      const ch = new DataView(new ArrayBuffer(46));
      [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [16, c, 4], [20, data.length, 4], [24, data.length, 4], [28, name.length, 2], [42, off, 4]].forEach(([o, v, n]) => (n === 4 ? ch.setUint32(o, v, true) : ch.setUint16(o, v, true)));
      parts.push(new Uint8Array(lh.buffer), name, data); central.push(new Uint8Array(ch.buffer), name);
      off += 30 + name.length + data.length;
    }
    const cdLen = central.reduce((a, b) => a + b.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdLen, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
  }
  function renderPreviewPNG(theme) {
    const c = theme.colors, W = 1200, H = 750, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const rr = (x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    g.fillStyle = c.frame; g.fillRect(0, 0, W, H);
    const R = (theme.look && theme.look.layout && theme.look.layout.radius) ?? 12;
    rr(16, 70, 260, 570, R, c.bg); rr(288, 70, 896, 570, R, c.bg);
    const hg = g.createLinearGradient(0, 70, 0, 380); hg.addColorStop(0, mix(c.accent, c.bg, 0.55)); hg.addColorStop(1, c.bg);
    g.save(); g.beginPath(); g.roundRect(288, 70, 896, 570, R); g.clip(); g.fillStyle = hg; g.fillRect(288, 70, 896, 310); g.restore();
    rr(320, 110, 190, 190, 8, c.accent); rr(540, 190, 380, 46, 8, c.text); rr(540, 252, 250, 20, 6, c.subtext);
    for (let i = 0; i < 4; i++) rr(320 + i * 214, 420, 194, 190, 10, c.surface);
    for (let i = 0; i < 6; i++) { rr(36, 100 + i * 82, 56, 56, 6, i ? c.surface : c.accent); rr(106, 112 + i * 82, 140, 14, 5, c.text); rr(106, 136 + i * 82, 90, 10, 5, c.subtext); }
    rr(420, 18, 360, 36, 18, c.elevated);
    rr(470, 688, 260, 6, 3, c.surface); rr(470, 688, 120, 6, 3, c.accent); rr(578, 656, 28, 28, 14, c.text);
    const fxT = theme.look && theme.look.effect && theme.look.effect.type;
    if (fxT && fxT !== 'none' && EFFECTS[fxT]) {
      // effects clear their own canvas every frame → render them separately, then blend on top
      const off = document.createElement('canvas'); off.width = W; off.height = H;
      const W2 = makeWorld(); W2.ctx = off.getContext('2d'); W2.w = W; W2.h = H; fxReset(W2, fxT, 60);
      const C = { ...fxColors(), star: mix(c.text, '#ffffff', 0.6), code: c.accent, sparkle: mix(c.accent, '#ffffff', 0.35), neb1: c.accent, neb2: hsl(toHsl(c.accent)[0] + 45, 0.7, 0.6), neb3: mix(c.accent, '#3b2bd9', 0.55) };
      for (let i = 0; i < 40; i++) fxStep(W2, 0.033, C);
      g.save(); g.globalCompositeOperation = 'screen'; g.drawImage(off, 0, 0); g.restore();
    }
    g.globalAlpha = 1;
    return new Promise((r) => cv.toBlob(r, 'image/png'));
  }
  function slug(s2) { return String(s2 || 'my-addon').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'my-addon'; }
  async function buildPackage() {
    const k = studio.kind, name = studio.name.trim() || 'My ' + k, author = studio.author.trim() || 'your-github-name';
    const man = { name, type: k, description: studio.desc.trim(), author, version: '1.0.0' };
    const files = [];
    if (k === 'theme') {
      const t = themeById(studio.themeId) || activeTheme();
      man.theme = { colors: { ...t.colors }, look: t.look ? clone(t.look) : (S.lookFrom || S.effect.type !== 'none' ? lookOf() : undefined) };
      man.preview = 'preview.png';
      files.push({ name: 'preview.png', data: new Uint8Array(await (await renderPreviewPNG({ colors: t.colors, look: man.theme.look })).arrayBuffer()) });
    } else if (k === 'snippet') { man.css = 'snippet.css'; files.push({ name: 'snippet.css', data: studio.css }); }
    else if (k === 'visualizer') {
      const code = studio.vizCode || VIZ_BLANK;
      man.script = 'visualizer.js'; files.push({ name: 'visualizer.js', data: code });
      const png = await vizSnapshot(code);
      if (png) { man.preview = 'preview.png'; files.push({ name: 'preview.png', data: new Uint8Array(await png.arrayBuffer()) }); }
    }
    else { man.script = 'extension.js'; files.push({ name: 'extension.js', data: studio.js }); }
    files.unshift({ name: 'mxdify.json', data: JSON.stringify(man, null, 2) + '\n' });
    files.push({ name: 'README.md', data: `# ${name}\n\n${man.description || 'A ' + k + ' for Mxdify.'}\n\nInstall it from **Mxdify → Community** inside Spotify.\n\nMade with [Mxdify](https://github.com/topics/${TOPIC}).\n` });
    return { man, files };
  }
  async function downloadPackage() {
    const { man, files } = await buildPackage();
    const blob = zipFiles(files);
    const a = h('a', { href: URL.createObjectURL(blob), download: slug(man.name) + '.zip' });
    document.body.append(a); a.click(); a.remove();
    toast('Package downloaded — next, publish it on GitHub');
  }
  function tabCreate() {
    const input = (key, ph, multi) => {
      const el = h(multi ? 'textarea' : 'input', { type: 'text', value: studio[key], placeholder: ph, class: multi ? 'code' : '', spellcheck: 'false', rows: multi ? 14 : undefined });
      el.addEventListener('input', () => { studio[key] = el.value; if (key === 'css' && studio.previewSnippet) styleUser.textContent = S.customCss + communityCSS() + '\n' + studio.css; });
      el.addEventListener('keydown', (e) => { if (multi && e.key === 'Tab') { e.preventDefault(); el.setRangeText('  ', el.selectionStart, el.selectionEnd, 'end'); } });
      return el;
    };
    const k = studio.kind;
    const t = themeById(studio.themeId) || activeTheme();
    if (!studio.themeId) studio.themeId = t.id;
    const step = (n, title, text, action) => h('div', { class: 'step' }, h('span', { class: 'num' }, String(n)), h('div', null, h('b', null, title), h('p', null, text), action));
    return [
      pageHead('Create', 'Make a theme, visualizer, snippet or extension and share it with everyone using Mxdify.'),
      seg([['theme', 'Theme'], ['visualizer', 'Visualizer'], ['snippet', 'Snippet (CSS)'], ['extension', 'Extension (code)']], () => studio.kind, (v) => { studio.kind = v; renderTab(); }),
      h('div', { class: 'studio' },
        h('div', { class: 'studio-form' },
          h('label', null, 'Name', input('name', k === 'theme' ? 'e.g. Neon Tokyo' : 'e.g. Rounded album art')),
          h('label', null, 'Short description', input('desc', 'What does it do?')),
          h('label', null, 'Your GitHub username', input('author', 'e.g. bananz')),
          k === 'theme' && h('label', null, 'Theme to share', select(allThemes().map((x) => [x.id, x.name + (x.builtin ? ' (built-in)' : '')]), () => studio.themeId, (v) => { studio.themeId = v; renderTab(); })),
          k === 'snippet' && [h('label', null, 'CSS', input('css', '', true)), row('Preview it live', null, sw(() => studio.previewSnippet, (v) => { studio.previewSnippet = v; styleUser.textContent = S.customCss + communityCSS() + (v ? '\n' + studio.css : ''); }))],
          k === 'extension' && [h('label', null, 'JavaScript', input('js', '', true)), h('p', { class: 'lead', style: { fontSize: '12px' } }, 'Your code gets the full window.Mxdify API: themes, snippets, now playing, events, toasts.')],
          k === 'visualizer' && [
            myViz.length ? h('label', null, 'Which of your visualizers', select([['', 'Pick one…'], ...myViz.map((x) => [x.id, x.name])], () => (myViz.find((x) => x.code === studio.vizCode) || {}).id || '', (v) => { const x = myViz.find((y) => y.id === v); if (x) { studio.vizCode = x.code; studio.name = studio.name || x.name; renderTab(); } }))
              : h('p', { class: 'lead' }, 'Make one first under Look → Visualizer → Make your own.'),
            h('label', null, 'Code', input('vizCode', '', true)),
            h('p', { class: 'lead', style: { fontSize: '12px' } }, 'The package gets a preview picture made from your visualizer.')]),
        h('div', { class: 'studio-side' },
          k === 'theme' ? h('div', { class: 'studio-prev' }, mockPreview(t.colors, t.look && t.look.effect && t.look.effect.type), h('b', null, studio.name || t.name))
            : k === 'visualizer' ? h('div', { class: 'studio-prev' }, (() => { const cv = h('canvas', { class: 'vzc' }); vizMount(cv, { id: 'studio-pub', kind: 'mine', code: studio.vizCode || VIZ_BLANK }, 'card', { fps: 30 }); return h('div', { class: 'vzshot', style: { borderRadius: '10px' } }, cv); })(), h('b', null, studio.name || 'My visualizer'))
            : h('div', { class: 'studio-prev icon-prev' }, icon(k === 'snippet' ? 'snippets' : 'extensions'), h('b', null, studio.name || (k === 'snippet' ? 'My snippet' : 'My extension'))),
          h('button', { class: 'btn primary wide', onClick: () => downloadPackage() }, icon('backup', 'ic sm'), 'Download package (.zip)'),
          h('button', { class: 'btn wide', onClick: async () => { const { files } = await buildPackage(); copy(files[0].data); } }, 'Copy mxdify.json'))),
      h('h3', null, 'Publish to the community'),
      h('div', { class: 'steps' },
        step(1, 'Create a public GitHub repository', 'Free account. Name it anything, e.g. “mxdify-' + slug(studio.name || k) + '”.', h('button', { class: 'btn', onClick: () => openUrl('https://github.com/new') }, 'Open GitHub')),
        step(2, 'Upload the files from the zip', 'On the new repo page choose “uploading an existing file” and drop everything in.'),
        step(3, 'Add the topic mxdify-addon', 'Click the ⚙ next to “About” on your repo, add the topic ' + TOPIC + ', save.'),
        step(4, 'Done — it shows up here', 'GitHub can take a few minutes to list it. Stars on your repo push it up the Popular list.')),
    ];
  }

  /* ---------- Extensions tab ---------- */
  let statsRange = 'week';
  function extCard(id, emoji, name, desc, body, onToggle) {
    const on = !!S.ext[id];
    return h('div', { class: 'ext' + (on ? ' on' : '') },
      h('div', { class: 'exthead' }, icon(emoji, 'exticon'), h('div', { class: 'lbl' }, h('div', { class: 't' }, name), h('div', { class: 'd' }, desc)),
        sw(() => !!S.ext[id], (v) => { S.ext[id] = v; save(); onToggle && onToggle(v); renderTab(); })),
      on && body && h('div', { class: 'extbody' }, body()));
  }
  function statsBody() {
    const st = computeStats(statsRange);
    const max = st.topArtists.length ? st.topArtists[0][1] : 1;
    return [
      seg([['today', 'Today'], ['week', '7 days'], ['all', 'All time']], () => statsRange, (v) => { statsRange = v; renderTab(); }),
      h('div', { class: 'tiles' },
        h('div', { class: 'tile' }, h('b', null, st.minutes.toLocaleString()), 'minutes'),
        h('div', { class: 'tile' }, h('b', null, st.plays.toLocaleString()), 'plays'),
        h('div', { class: 'tile' }, h('b', null, st.artistCount.toLocaleString()), 'artists')),
      st.plays === 0 ? h('p', { class: 'lead' }, 'Nothing yet — songs count after 30 seconds of listening.') : [
        h('div', { class: 'sub' }, 'Top artists'),
        st.topArtists.map(([a, n]) => h('div', { class: 'barrow' }, h('span', { class: 'bn' }, a), h('span', { class: 'bb' }, h('i', { style: { width: (100 * n) / max + '%' } })), h('span', { class: 'bc' }, n))),
        h('div', { class: 'sub' }, 'Top songs'),
        st.topTracks.map((t) => h('div', { class: 'songrow' }, t.c && h('img', { src: t.c, alt: '' }), h('div', { class: 'st' }, h('b', null, t.t), h('span', null, t.a)), h('span', { class: 'bc' }, t.n + '×'))),
        h('div', { class: 'sub' }, 'Recently played'),
        st.recent.map((t) => h('div', { class: 'songrow' }, t.c && h('img', { src: t.c, alt: '' }), h('div', { class: 'st' }, h('b', null, t.t), h('span', null, t.a)), h('span', { class: 'bc' }, ago(t.at)))),
      ],
      h('div', { class: 'btns' },
        st.plays > 0 && h('button', { class: 'btn primary', onClick: () => shareCardDialog(statsRange) }, icon('sparkle', 'ic sm'), 'Create share card'),
        h('button', { class: 'btn', onClick: () => copy('title,artist,seconds,played_at\n' + loadHistory().map((r) => [r.t, r.a, r.s, new Date(r.at).toISOString()].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')) }, 'Copy history as CSV'),
        h('button', { class: 'btn danger', onClick: () => { if (confirm('Clear your Mxdify listening history?')) { historyCache = []; saveHistory(); renderTab(); } } }, 'Clear history')),
      h('p', { class: 'lead', style: { fontSize: '12px' } }, 'Stored only on this device. Mxdify never sends it anywhere.'),
    ];
  }
  function blockBody() {
    const add = h('input', { type: 'text', placeholder: 'Word, song or artist…', style: { flex: '1' } });
    const go = () => { const v = add.value.trim(); if (v && !S.blocklist.includes(v)) { S.blocklist.push(v); save(); renderTab(); } };
    add.addEventListener('keydown', (e) => e.key === 'Enter' && go());
    return [
      h('div', { class: 'btns' },
        h('button', { class: 'btn', onClick: () => blockCurrent('song') }, icon('block', 'ic sm'), 'Block this song'),
        h('button', { class: 'btn', onClick: () => blockCurrent('artist') }, icon('block', 'ic sm'), 'Block this artist')),
      h('div', { style: { display: 'flex', gap: '8px' } }, add, h('button', { class: 'btn', onClick: go }, 'Add')),
      S.blocklist.length ? h('div', { class: 'chips' }, S.blocklist.map((w, i) => h('div', { class: 'chip' }, h('code', null, w),
        h('button', { class: 'iconbtn', title: 'Remove', onClick: () => { S.blocklist.splice(i, 1); save(); renderTab(); } }, icon('trash')))))
        : h('p', { class: 'lead', style: { marginTop: '10px' } }, 'Matching songs are skipped automatically (normal Spotify skip rules apply).'),
    ];
  }
  function pomoBody() {
    const C = S.pomodoro, P = state.pomo;
    const left = P ? Math.max(0, Math.ceil((P.endAt - Date.now()) / 60000)) : 0;
    return [
      row('Status', P ? (P.phase === 'work' ? `Focusing — ${left} min left` : `On a break — ${left} min left`) : 'Not running',
        h('button', { class: 'btn primary', onClick: () => {
          state.pomo = P ? null : { phase: 'work', endAt: Date.now() + C.work * 60000 };
          toast(state.pomo ? `Focus for ${C.work} minutes` : 'Focus timer stopped'); updateFab(); renderTab();
        } }, P ? 'Stop' : 'Start focus')),
      row('Focus length', null, select([[15, '15 min'], [25, '25 min'], [45, '45 min'], [50, '50 min'], [90, '90 min']], () => C.work, (v) => { C.work = Number(v); save(); })),
      row('Break length', null, select([[5, '5 min'], [10, '10 min'], [15, '15 min'], [20, '20 min']], () => C.rest, (v) => { C.rest = Number(v); save(); })),
      row('Pause music during breaks', null, sw(() => C.pauseOnBreak, (v) => { C.pauseOnBreak = v; save(); })),
    ];
  }
  function tabExtensions() {
    return [
      h('h2', null, 'Extensions'),
      h('p', { class: 'lead' }, 'Built-in add-ons. Everything runs locally inside Spotify — no accounts, nothing uploaded.'),
      extCard('stats', 'chart', 'Listening stats', 'Your own Wrapped, any day: minutes, top artists, top songs, history.', statsBody),
      extCard('blocklist', 'block', 'Skip blocklist', 'Never hear a song or artist again — it gets skipped automatically.', blockBody),
      extCard('toasts', 'note', 'Now-playing pop-ups', 'A small card with the cover art whenever the song changes.', () => [
        row('Also show system notifications', 'When Spotify is in the background.', sw(() => S.ext.notify, (v) => {
          S.ext.notify = v; save();
          if (v && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
        })),
        h('div', { class: 'btns' }, h('button', { class: 'btn', onClick: () => showNowPlaying(state.track) }, 'Preview')),
      ]),
      extCard('keys', 'keyboard', 'Quick keys', 'Media and lookup shortcuts that work anywhere in Spotify.', () =>
        Object.values(QUICK).map(([label], i) => row(label, null, h('kbd', null, MOD + ['→', '←', 'C', 'G', 'Y', 'B'][i])))),
      extCard('pomodoro', 'timer', 'Focus timer', 'Pomodoro sessions that pause your music on breaks.', pomoBody, (v) => { if (!v) { state.pomo = null; updateFab(); } }),
      h('div', { class: 'note' }, 'Want more? Write your own in ', h('a', { href: '#', onClick: (e) => { e.preventDefault(); activeTab = 'myext'; renderNav(); renderTab(true); } }, 'My extensions'), ', or grab some from the Community.'),
    ];
  }

  /* ---------- Extras tab ---------- */
  function tabExtras() {
    const sc = S.schedule;
    const themeOpts = allThemes().map((t) => [t.id, t.name]);
    const time = (path) => { const i = h('input', { type: 'time', value: getPath(path) }); i.addEventListener('change', () => setPath(path, i.value)); return i; };
    const sleepStatus = state.sleep
      ? state.sleep.endAt ? `Pausing in ${Math.max(0, Math.ceil((state.sleep.endAt - Date.now()) / 60000))} min` : 'Pausing at the end of this track'
      : 'Off';
    const setSleep = (mins) => {
      state.sleep = mins === 'track' ? { track: state.track.key || '?' } : mins ? { endAt: Date.now() + mins * 60000 } : null;
      updateFab(); renderTab();
      toast(state.sleep ? (mins === 'track' ? 'Will pause after this track' : `Sleep timer: ${mins} min`) : 'Sleep timer off');
    };
    return [
      h('h2', null, 'Extras'),
      h('h3', null, 'Zen mode'),
      card(
        row('Full-screen now playing', 'Huge cover art, ambient blur, a clock and controls.', h('button', { class: 'btn primary', onClick: () => { togglePanel(false); openZen(); } }, 'Open  ' + MOD + 'Z')),
        row('Screensaver', 'Open Zen mode automatically when idle while music plays.', select([[0, 'Off'], [2, 'After 2 min'], [5, 'After 5 min'], [10, 'After 10 min'], [20, 'After 20 min']], () => S.zen.idleMinutes, (v) => setPath('zen.idleMinutes', Number(v)))),
        row('Style', 'Press 1–4 inside Zen mode to switch.', select(ZEN_STYLES, () => S.zen.style, (v) => setZenStyle(v))),
        row('Animated background', null, select([['theme', 'Same as my theme'], ['none', 'None'], ...Object.entries(EFFECTS).map(([k, e]) => [k, e.name])], () => S.zen.effect, (v) => setPath('zen.effect', v))),
        row('Show clock', null, swPath('zen.clock'))),
      h('h3', null, '3D Lyrics'),
      card(
        row('Synced lyrics on a rotating 3D drum', 'Follows the song line by line, with your effect and album art behind it.', h('button', { class: 'btn primary', onClick: () => openLyrics() }, 'Open  ' + MOD + 'L')),
        row('Lyrics source', 'LRCLIB is a free public library; it receives only the song title, artist and length.', select([['ask', 'Ask me'], ['lrclib', 'LRCLIB (synced)'], ['spotify', 'Spotify only']], () => S.lyrics.source, (v) => setPath('lyrics.source', v))),
        row('Style', null, segPath('lyrics.style', [['3d', '3D drum'], ['flat', 'Flat']])),
        row('“3D” button in the player bar', 'Next to Spotify’s own lyrics button.', swPath('lyrics.button'))),
      h('h3', null, 'Sleep timer'),
      card(
        row('Status', sleepStatus, h('div', { class: 'seg' }, [[15, '15m'], [30, '30m'], [45, '45m'], [60, '1h'], [90, '1.5h'], ['track', 'End of track'], [0, 'Off']].map(([v, l]) =>
          h('button', { class: (v === 0 && !state.sleep) ? 'on' : '', onClick: () => setSleep(v) }, l))))),
      h('h3', null, 'Theme schedule'),
      card(
        row('Switch themes automatically', null, segPath('schedule.mode', [['off', 'Off'], ['system', 'Follow OS'], ['time', 'By time']], () => renderTab())),
        sc.mode !== 'off' && row('Day theme', sc.mode === 'time' && h('span', null, 'Starts at ', time('schedule.dayStart')), select(themeOpts, () => sc.day, (v) => setPath('schedule.day', v))),
        sc.mode !== 'off' && row('Night theme', sc.mode === 'time' && h('span', null, 'Starts at ', time('schedule.nightStart')), select(themeOpts, () => sc.night, (v) => setPath('schedule.night', v)))),
      h('h3', null, 'Launcher'),
      card(
        row('Show the Mxdify button', `You can always open Mxdify with ${MOD}P.`, sw(() => S.fab.show, (v) => { S.fab.show = v; save(); updateFab(); })),
        row('Startup animation', 'The Mxdify logo draws itself while Spotify starts.', sw(() => S.startup.splash, (v) => setPath('startup.splash', v))),
        row('Open Mxdify as', 'A page inside Spotify (like a Spicetify app) or a floating window.', seg([['page', 'Page'], ['window', 'Window']], () => (S.fab.mode === 'window' ? 'window' : 'page'), (v) => setUiMode(v))),
        row('Use the Now Playing space too', 'The page also covers Spotify’s right sidebar while it’s open, for more room.', sw(() => S.page.wide, (v) => { setPath('page.wide', v); placePage(); })),
        row('Smooth scrolling', 'Mouse-wheel scrolling glides inside Mxdify’s page.', swPath('page.smooth')),
        row('Button position', null, select([['auto', 'Spotify top bar (recommended)'], ['bottom-right', 'Floating · bottom right'], ['bottom-left', 'Floating · bottom left'], ['top-left', 'Floating · top left']], () => S.fab.position, (v) => { S.fab.position = v; save(); updateFab(); }))),
      h('h3', null, 'Keyboard shortcuts'),
      card(
        row('Open / close Mxdify', null, h('kbd', null, MOD + 'P')),
        row('Zen mode', null, h('kbd', null, MOD + 'Z')),
        row('Next theme', null, h('kbd', null, MOD + 'T')),
        row('Pick element to hide', null, h('kbd', null, MOD + 'H'))),
    ];
  }

  /* ---------- Backup tab ---------- */
  const b64 = (s) => btoa(unescape(encodeURIComponent(s)));
  const unb64 = (s) => decodeURIComponent(escape(atob(s)));
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = h('textarea', { value: text, style: { position: 'fixed', opacity: '0' } });
      document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    toast('Copied to clipboard');
  }
  function importThemeCode(code) {
    const m = String(code).trim().match(/^PRISM1:(.+)$/);
    if (!m) throw new Error('Not a Mxdify theme code');
    const t = JSON.parse(unb64(m[1]));
    const colors = {};
    for (const [k] of COLOR_KEYS) { if (!validHex(t.c?.[k])) throw new Error('Missing color ' + k); colors[k] = normHex(t.c[k]); }
    return newTheme(colors, String(t.n || 'Imported theme').slice(0, 40), sanitizeLook(t.l));
  }
  /** Only accept known, well-typed look fields from shared codes. */
  function sanitizeLook(l) {
    if (!l || typeof l !== 'object') return null;
    const num = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d);
    const pick = (v, list, d) => (list.includes(v) ? v : d);
    const e = l.effect || {}, bg = l.background || {}, ly = l.layout || {};
    return {
      effect: {
        type: pick(e.type, ['none', ...Object.keys(EFFECTS)], 'none'), density: num(e.density, 5, 100, 50), speed: num(e.speed, 5, 100, 50),
        opacity: num(e.opacity, 10, 100, 85), layer: pick(e.layer, ['auto', 'back', 'front'], 'auto'), color: pick(e.color, ['theme', 'accent'], 'theme'),
      },
      background: {
        type: pick(bg.type, ['none', 'album', 'gradient', 'image', 'scene', 'visualizer'], 'none'), vizId: pick(bg.vizId, ['halo', 'bars', 'pulsar', 'scope', 'starburst', 'aurora', 'retro', 'orbit'], 'aurora'),
        scene: pick(bg.scene, Object.keys(SCENES), 'liquid'), sceneSpeed: num(bg.sceneSpeed, 0, 100, 50), sceneQuality: pick(bg.sceneQuality, Object.keys(SCENE_QUALITY), 'balanced'),
        imageUrl: typeof bg.imageUrl === 'string' && /^https:\/\//.test(bg.imageUrl) ? bg.imageUrl.slice(0, 500) : '',
        blur: num(bg.blur, 0, 140, 60), dim: num(bg.dim, 0, 90, 55), saturate: num(bg.saturate, 0, 250, 130),
        panelAlpha: num(bg.panelAlpha, 0, 100, 40), panelBlur: num(bg.panelBlur, 0, 60, 16),
      },
      layout: {
        radius: num(ly.radius, 0, 32, 10), coverRadius: num(ly.coverRadius, 0, 40, 6), floatingBar: !!ly.floatingBar,
        font: pick(ly.font, Object.keys(FONTS), 'default'), customFont: typeof ly.customFont === 'string' ? ly.customFont.replace(/[^\w \-]/g, '').slice(0, 40) : '',
      },
    };
  }
  function tabBackup() {
    const t = activeTheme();
    const shareLook = t.look || S.lookFrom || S.effect.type !== 'none' || S.background.type !== 'none' ? lookOf() : null;
    const code = 'PRISM1:' + b64(JSON.stringify(shareLook ? { n: t.name, c: t.colors, l: shareLook } : { n: t.name, c: t.colors }));
    const imp = h('input', { type: 'text', placeholder: 'Paste a PRISM1:… code', style: { flex: '1' } });
    const all = h('textarea', { rows: 6, spellcheck: 'false', placeholder: 'Paste exported settings JSON here to restore…' });
    return [
      h('h2', null, 'Backup & share'),
      h('h3', null, 'Share your theme'),
      h('p', { class: 'lead' }, 'Send this code to a friend; they paste it below to get your exact colors.'),
      h('div', { style: { display: 'flex', gap: '8px' } }, h('input', { type: 'text', value: code, readonly: true, style: { flex: '1', fontFamily: 'ui-monospace, monospace', fontSize: '12px' } }), h('button', { class: 'btn primary', onClick: () => copy(code) }, 'Copy')),
      h('div', { style: { display: 'flex', gap: '8px', marginTop: '10px' } }, imp, h('button', { class: 'btn', onClick: () => {
        try { const nt = importThemeCode(imp.value); toast(`Imported “${nt.name}”`); renderTab(); } catch (e) { toast(e.message); }
      } }, 'Import')),
      h('h3', null, 'All settings'),
      h('div', { class: 'btns' },
        h('button', { class: 'btn', onClick: () => copy(JSON.stringify(S, null, 2)) }, 'Copy settings JSON'),
        h('button', { class: 'btn', title: 'Something looks wrong? Copy this and send it along with a screenshot.', onClick: () => copy(diagnose()) }, icon('activity', 'ic sm'), 'Copy diagnostics'),
        h('button', { class: 'btn', onClick: () => {
          try {
            S = deepMerge(clone(DEFAULTS), JSON.parse(all.value)); save(); apply(); updateFab(); checkCommunityViz().then(() => renderTab());
            const held = Object.entries(S.community || {}).filter(([full, r]) => runsCode(r) && !codeAllowed(full, r)).length;
            toast(held ? `Settings restored. ${held} add-on${held > 1 ? 's' : ''} that run${held > 1 ? '' : 's'} code stay off until you allow ${held > 1 ? 'them' : 'it'} in Community.` : 'Settings restored');
          }
          catch { toast('That doesn’t look like valid settings JSON'); }
        } }, 'Restore from JSON below'),
        h('button', { class: 'btn danger', onClick: () => {
          if (!confirm('Reset all Mxdify settings? Your custom themes will be deleted.')) return;
          S = clone(DEFAULTS); save(); clearInlineAccent(); apply(); updateFab(); renderTab(); toast('Reset to defaults');
        } }, 'Reset everything')),
      all,
      h('h3', null, 'Updates'),
      IS_WEB ? null : row('Install updates automatically', 'New versions download in the background and start the next time Spotify opens. Each one is signature-checked first.', swPath('updates.auto')),
      updatesCard(false),
      h('p', { class: 'lead', style: { marginTop: '18px', fontSize: '12px' } }, 'Mxdify ' + VERSION_LABEL + (RUNNING === 'live' ? ` (live update · app has ${SHELL})` : '') + ' · settings are stored locally in Spotify on this device.'),
    ];
  }


  /* ================================================================
   * Built-in extensions
   * ================================================================ */
  const HISTORY_KEY = 'prism:history:v1';
  let historyCache = null;
  const loadHistory = () => {
    if (!historyCache) { try { historyCache = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch { historyCache = []; } }
    return historyCache;
  };
  const saveHistory = () => { try { localStorage.setItem(HISTORY_KEY, JSON.stringify(loadHistory())); } catch {} };
  const smallCover = (u) => String(u || '').replace(/ab67616d0000(b273|1e02)/, 'ab67616d00004851');
  const storeCover = (u) => { u = hiRes(u); return /^(blob|data):/.test(u) ? '' : u.replace(/ab67616d0000(b273|4851)/, 'ab67616d00001e02'); };
  // Spotify lists several artists with commas; "&" is usually part of one name (Simon & Garfunkel), so it isn't a separator.
  const splitArtists = (a) => String(a || '').split(/,\s*|\s+feat\.?\s+|\s+ft\.\s+/i).map((x) => x.trim()).filter(Boolean);
  function recordPlay(tr, secs) {
    if (!S.ext.stats || !tr || !tr.title || secs < 30) return;
    const hist = loadHistory();
    hist.push({ t: tr.title, a: tr.artist, c: storeCover(tr.cover), u: trackIdOf(trackLink()), s: Math.round(secs), at: Date.now() });
    if (hist.length > 3000) hist.splice(0, hist.length - 3000);
    saveHistory();
  }
  function computeStats(range) {
    const now = new Date();
    const since = range === 'today' ? new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() : range === 'week' ? Date.now() - 7 * 864e5 : 0;
    const rows = loadHistory().filter((r) => r.at >= since);
    const artists = new Map(), tracks = new Map();
    let secs = 0;
    for (const r of rows) {
      secs += r.s;
      for (const a of splitArtists(r.a)) artists.set(a, (artists.get(a) || 0) + 1);
      const k = r.t + '\u0000' + r.a;
      const tr = tracks.get(k) || { t: r.t, a: r.a, c: r.c, n: 0 };
      tr.n++; tracks.set(k, tr);
    }
    const top = (m) => [...m.entries()].sort((x, y) => y[1] - x[1]);
    return {
      minutes: Math.round(secs / 60), plays: rows.length, artistCount: artists.size,
      topArtists: top(artists).slice(0, 6), topTracks: [...tracks.values()].sort((x, y) => y.n - x.n).slice(0, 6), recent: rows.slice(-8).reverse(),
    };
  }
  const ago = (t) => {
    const m = Math.round((Date.now() - t) / 60000);
    return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago';
  };

  const blockedBy = (tr) => {
    const hay = (tr.title + '\n' + tr.artist).toLowerCase();
    return S.blocklist.find((w) => w && hay.includes(w.toLowerCase()));
  };
  function blockCurrent(what) {
    const tr = state.track;
    if (!tr.title) return toast('Nothing is playing');
    const val = what === 'artist' ? splitArtists(tr.artist)[0] || tr.artist : tr.title;
    if (!S.blocklist.includes(val)) S.blocklist.push(val);
    if (!S.ext.blocklist) S.ext.blocklist = true;
    save();
    state.skippedKey = tr.key;
    control('next');
    toast(`Blocked ${what === 'artist' ? 'artist' : 'song'}: ${val}`);
    rerender();
  }

  function onTrackChange(prev, cur, listened) {
    recordPlay(prev, listened);
    if (!cur.title) return;
    if (S.ext.blocklist && state.skippedKey !== cur.key) {
      const hit = blockedBy(cur);
      if (hit) { state.skippedKey = cur.key; setTimeout(() => control('next'), 350); toast(`Skipped “${cur.title}” (blocklist: ${hit})`); return; }
    }
    if (S.ext.toasts) showNowPlaying(cur);
    if (S.ext.notify && 'Notification' in window && Notification.permission === 'granted' && (document.hidden || !document.hasFocus())) {
      try { new Notification(cur.title, { body: cur.artist, icon: hiRes(cur.cover), silent: true, tag: 'prism-np' }); } catch {}
    }
  }

  function pomoTick(np) {
    const P = state.pomo;
    if (!P || Date.now() < P.endAt) return;
    const C = S.pomodoro;
    if (P.phase === 'work') {
      P.wasPlaying = np.playing;
      if (C.pauseOnBreak && np.playing) control('play');
      state.pomo = { phase: 'rest', endAt: Date.now() + C.rest * 60000, wasPlaying: P.wasPlaying };
      toast(`Break time — ${C.rest} minutes. Stretch and hydrate.`);
    } else {
      if (C.pauseOnBreak && P.wasPlaying && !np.playing) control('play');
      state.pomo = { phase: 'work', endAt: Date.now() + C.work * 60000 };
      toast(`Back to focus — ${C.work} minutes`);
    }
    updateFab(); rerender();
  }
  const openUrl = (u) => { try { window.open(u, '_blank', 'noopener'); } catch {} };
  const songQuery = () => encodeURIComponent(`${state.track.title} ${splitArtists(state.track.artist)[0] || ''}`.trim());
  const QUICK = {
    ArrowRight: ['Next track', () => control('next')],
    ArrowLeft: ['Previous track', () => control('prev')],
    KeyC: ['Copy “Song — Artist”', () => state.track.title ? copy(`${state.track.title} — ${state.track.artist}`) : toast('Nothing is playing')],
    KeyG: ['Search lyrics on Genius', () => state.track.title && openUrl('https://genius.com/search?q=' + songQuery())],
    KeyY: ['Find the video on YouTube', () => state.track.title && openUrl('https://www.youtube.com/results?search_query=' + songQuery())],
    KeyB: ['Block this song & skip', () => blockCurrent('song')],
  };


  /* ================================================================
   * Green sweeper: finds anything Spotify still paints in its own green
   * ================================================================ */
  function parseColor(str) {
    const m = String(str).match(/rgba?\(([^)]+)\)/);
    if (m) { const v = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat); return [v[0], v[1], v[2], v[3] ?? 1]; }
    const c = String(str).match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/);
    if (c) return [c[1] * 255, c[2] * 255, c[3] * 255, c[4] !== undefined ? +c[4] : 1];
    return null;
  }
  function isSpotifyGreen(str) {
    const c = parseColor(str);
    if (!c || c[3] < 0.08) return false;
    const [hh, ss, ll] = rgbToHsl([c[0], c[1], c[2]]);
    return hh > 125 && hh < 160 && ss > 0.45 && ll > 0.25 && ll < 0.7;
  }
  function greenIn(cs) {
    if (isSpotifyGreen(cs.backgroundColor) || isSpotifyGreen(cs.color) || isSpotifyGreen(cs.borderTopColor) || isSpotifyGreen(cs.fill) || isSpotifyGreen(cs.stroke)) return true;
    if (cs.boxShadow && cs.boxShadow !== 'none') for (const m of cs.boxShadow.match(/rgba?\([^)]+\)/g) || []) if (isSpotifyGreen(m)) return true;
    return false;
  }
  // Exact swap: each green value is replaced with the accent at the same transparency (no hue-rotate guesswork).
  const recolorMap = new WeakMap(), recolored = new Set();
  const RC_PROPS = [['backgroundColor', 'background-color'], ['color', 'color'], ['borderTopColor', 'border-color'], ['fill', 'fill'], ['stroke', 'stroke'], ['boxShadow', 'box-shadow']];
  const swapGreens = (v, rgb) => v.replace(/rgba?\([^)]+\)|color\(srgb[^)]+\)/g, (m) => (isSpotifyGreen(m) ? `rgba(${rgb.join(',')},${(parseColor(m)[3] ?? 1).toFixed(3)})` : m));
  function paintRecolor(el) {
    const orig = recolorMap.get(el), acc = hexToRgb((lastPalette || resolvePalette()).accent);
    if (orig) for (const [css, v] of Object.entries(orig)) el.style.setProperty(css, swapGreens(v, acc), 'important');
  }
  function recolorEl(el, cs) {
    const orig = {};
    for (const [k, css] of RC_PROPS) {
      const v = cs[k];
      if (!v || v === 'none') continue;
      if (k === 'boxShadow' ? (v.match(/rgba?\([^)]+\)/g) || []).some(isSpotifyGreen) : isSpotifyGreen(v)) orig[css] = v;
    }
    if (!Object.keys(orig).length) return false;
    recolorMap.set(el, orig); recolored.add(el); el.setAttribute('data-prism-recolor', 'x');
    paintRecolor(el);
    return true;
  }
  function refreshRecolor() {
    const p = lastPalette || resolvePalette(), hue = toHsl(p.accent)[0];
    const active = S.recolorGreen && !(hue > 115 && hue < 165);
    for (const el of recolored) {
      if (!el.isConnected) { recolored.delete(el); continue; }
      if (active) paintRecolor(el);
      else { for (const css of Object.keys(recolorMap.get(el) || {})) el.style.removeProperty(css); el.removeAttribute('data-prism-recolor'); recolored.delete(el); }
    }
    if (!active) document.querySelectorAll('[data-prism-recolor]').forEach((e) => e.removeAttribute('data-prism-recolor'));
    return active;
  }
  const sweep = { list: null, i: 0 };
  function sweepGreens(budget = 10) {
    if (!refreshRecolor()) return;
    const t0 = performance.now();
    if (!sweep.list || sweep.i >= sweep.list.length) { sweep.list = document.querySelectorAll('#main *'); sweep.i = 0; }
    const vw = innerWidth * innerHeight;
    while (sweep.i < sweep.list.length && performance.now() - t0 < budget) {
      const el = sweep.list[sweep.i++];
      if (!el.isConnected || el.hasAttribute('data-prism-recolor') || /^(IMG|VIDEO|CANVAS|PICTURE)$/.test(el.tagName)) continue;
      const cs = getComputedStyle(el);
      const own = greenIn(cs);
      let pseudo = false;
      if (!own && el.childElementCount < 6) {
        const a = getComputedStyle(el, '::after'), b = getComputedStyle(el, '::before');
        pseudo = (a.content !== 'none' && greenIn(a)) || (b.content !== 'none' && greenIn(b));
      }
      if (!own && !pseudo) continue;
      const r = el.getBoundingClientRect();
      if (r.width * r.height > vw * 0.2) continue;
      if (own) recolorEl(el, cs);
      else if (!el.querySelector('img, video, canvas')) el.setAttribute('data-prism-recolor', 'pseudo'); // pseudo-elements can't be styled inline
    }
  }

  /* ================================================================
   * "Fix something that looks wrong": click it, Mxdify finds the cause
   * ================================================================ */
  const SIG_PROPS = ['backgroundColor', 'backgroundImage', 'color', 'boxShadow', 'opacity', 'filter', 'borderTopColor', 'outlineStyle', 'transform', 'display', 'visibility', 'fill'];
  // Only what a node actually paints: text color only if it has its own text, fill/stroke only for SVG.
  function signature(el) {
    const parts = [];
    const add = (node, pseudo) => {
      const cs = getComputedStyle(node, pseudo);
      const hasText = !pseudo && [...node.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
      const isSvg = node instanceof SVGElement;
      const bordered = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none';
      parts.push(SIG_PROPS.filter((k) => (k === 'color' ? hasText || (pseudo && cs.content !== 'none') : k === 'fill' ? isSvg : k === 'borderTopColor' ? bordered : true)).map((k) => cs[k]).join('|'));
    };
    add(el); add(el, '::before'); add(el, '::after');
    [...el.querySelectorAll('*')].slice(0, 12).forEach((c) => add(c));
    return parts.join('#');
  }
  function withStyles(fn) {
    const saved = [styleVars.disabled, styleMain.disabled, styleUser.disabled];
    try { return fn(); } finally { [styleVars.disabled, styleMain.disabled, styleUser.disabled] = saved; }
  }
  function diagnoseElement(el) {
    // Freeze transitions/animations so every comparison sees settled values.
    const freeze = document.createElement('style');
    freeze.textContent = '*, *::before, *::after, :root { transition: none !important; animation: none !important; }';
    document.documentElement.appendChild(freeze);
    try { return diagnoseFrozen(el); } finally { freeze.remove(); }
  }
  function diagnoseFrozen(el) {
    const tinted = recolored.has(el) || el.hasAttribute('data-prism-recolor');
    const base = signature(el);
    const p = lastPalette || resolvePalette();
    // 1) Is Mxdify involved at all?
    const off = withStyles(() => {
      styleVars.disabled = styleMain.disabled = styleUser.disabled = true;
      const rc = el.hasAttribute('data-prism-recolor'); if (rc) el.removeAttribute('data-prism-recolor');
      const sig = signature(el);
      if (rc) el.setAttribute('data-prism-recolor', '');
      return sig;
    });
    if (off === base) return { prism: false, recolored: tinted, culprits: [] };
    // 2) Which Mxdify feature? Rebuild the stylesheet with one feature switched off at a time.
    const real = S, full = styleMain.textContent;
    const tests = [];
    for (const sn of SNIPPETS) if (S.snippets[sn.id]) tests.push([sn.name, `snippet:${sn.id}`, (x) => { x.snippets[sn.id] = false; }]);
    tests.push(['Theme-colored headers', 'headers', (x) => { x.headers = 'keep'; }]);
    tests.push(['Recolor leftover Spotify green', 'recolorGreen', (x) => { x.recolorGreen = false; }]);
    if (S.layout.font !== 'default') tests.push(['Custom font', 'font', (x) => { x.layout.font = 'default'; }]);
    if (S.layout.floatingBar) tests.push(['Floating player bar', 'floatingBar', (x) => { x.layout.floatingBar = false; }]);
    if (S.background.type !== 'none') tests.push(['Background image / glass panels', 'background', (x) => { x.background.type = 'none'; }]);
    const culprits = [];
    try {
      for (const [label, id, mut] of tests) {
        const x = clone(real); mut(x);
        S = x;
        styleMain.textContent = mainCSS(p);
        if (signature(el) !== base) culprits.push({ label, id });
      }
      if (S.customCss) { styleUser.disabled = true; if (signature(el) !== base) culprits.push({ label: 'Your custom CSS', id: 'customCss' }); styleUser.disabled = false; }
    } finally { S = real; styleMain.textContent = full; }
    // Only the green sweeper touched it → it's Spotify's own element (already tinted by Mxdify)
    if (culprits.length === 1 && culprits[0].id === 'recolorGreen') return { prism: false, recolored: true, culprits: [] };
    return { prism: true, culprits };
  }
  function turnOff(id) {
    if (id.startsWith('snippet:')) S.snippets[id.slice(8)] = false;
    else if (id === 'headers') S.headers = 'keep';
    else if (id === 'recolorGreen') S.recolorGreen = false;
    else if (id === 'font') S.layout.font = 'default';
    else if (id === 'floatingBar') S.layout.floatingBar = false;
    else if (id === 'background') S.background.type = 'none';
    else if (id === 'customCss') S.customCss = '';
    save(); apply();
  }
  function fixDialog(el) {
    const sel = selectorFor(el);
    const res = diagnoseElement(el);
    const close = () => dlg.remove();
    const done = (msg) => { close(); toast(msg); };
    let body;
    if (!res.prism) {
      body = [
        h('div', { class: 'ct' }, 'This is Spotify’s own design'),
        h('p', { class: 'lead' }, res.recolored ? 'Spotify draws this in its own green; Mxdify already tints it to your theme. You can hide it completely:' : 'Mxdify isn’t changing this element. You can still make it fit:'),
        h('div', { class: 'btns' },
          h('button', { class: 'btn primary', onClick: () => { if (!S.recolor.includes(sel)) S.recolor.push(sel); save(); apply(); done('Recolored to your theme'); } }, 'Recolor to my theme'),
          h('button', { class: 'btn', onClick: () => { if (!S.customHide.includes(sel)) S.customHide.push(sel); save(); apply(); done('Hidden — undo in Hide elements'); } }, 'Hide it'),
          h('button', { class: 'btn', onClick: close }, 'Leave it')),
      ];
    } else {
      body = [
        h('div', { class: 'ct' }, res.culprits.length ? 'Found it' : 'Mxdify affects this, but no single setting'),
        h('p', { class: 'lead' }, res.culprits.length ? 'These Mxdify settings change this element. Turn one off to fix it:' : 'It comes from the theme colors themselves. You can hide it or recolor it:'),
        h('div', { class: 'chips' }, res.culprits.map((c) => h('div', { class: 'chip' }, h('code', null, c.label),
          h('button', { class: 'btn', onClick: () => { turnOff(c.id); done(`Turned off: ${c.label}`); } }, 'Turn off')))),
        h('div', { class: 'btns' },
          h('button', { class: 'btn', onClick: () => { if (!S.customHide.includes(sel)) S.customHide.push(sel); save(); apply(); done('Hidden — undo in Hide elements'); } }, 'Hide it'),
          h('button', { class: 'btn', onClick: close }, 'Close')),
      ];
    }
    const dlg = h('div', { class: 'modal', onClick: (e) => e.target === dlg && close() },
      h('div', { class: 'mbox fixbox' }, ...body,
        h('p', { class: 'lead', style: { fontSize: '11.5px', marginTop: '10px' } }, 'Element: ', h('code', null, sel))));
    ui.querySelector('.root').append(dlg);
  }

  /* ================================================================
   * Element picker
   * ================================================================ */
  const stableClass = (c) => /^(Root__|main-|x-|encore-)/.test(c);
  function selectorFor(el) {
    const attr = (n) => {
      const tid = n.getAttribute('data-testid');
      if (tid) return `[data-testid="${CSS.escape(tid)}"]`;
      const al = n.getAttribute('aria-label');
      if (al && al.length < 60) return `${n.tagName.toLowerCase()}[aria-label="${al.replace(/"/g, '\\"')}"]`;
      if (n.id && !/\d{3,}/.test(n.id)) return '#' + CSS.escape(n.id);
      const sc = [...n.classList].find(stableClass);
      if (sc) return '.' + CSS.escape(sc);
      return null;
    };
    const own = attr(el);
    if (own) return own;
    const parts = [];
    let n = el;
    for (let depth = 0; n && n !== document.body && depth < 6; depth++) {
      const a = attr(n);
      if (a) { parts.unshift(a); break; }
      const tag = n.tagName.toLowerCase();
      const sibs = n.parentElement ? [...n.parentElement.children].filter((x) => x.tagName === n.tagName) : [];
      parts.unshift(sibs.length > 1 ? `${tag}:nth-of-type(${sibs.indexOf(n) + 1})` : tag);
      n = n.parentElement;
    }
    return parts.join(' > ');
  }
  function startPicker(mode = 'hide') {
    if (state.picking) return;
    togglePanel(false);
    state.picking = true;
    const box = h('div', { class: 'pick-box' });
    const verb = mode === 'fix' ? 'Click the thing that looks wrong' : 'Click to hide';
    const tip = h('div', { class: 'pick-tip' }, verb + ' · ', h('kbd', null, '↑'), ' parent · ', h('kbd', null, 'Esc'), ' cancel');
    ui.querySelector('.root').append(box, tip);
    let target = null;
    const show = (el) => {
      target = el;
      const r = el.getBoundingClientRect();
      Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      tip.replaceChildren(verb + ' ', h('code', null, selectorFor(el)), ' · ', h('kbd', null, '↑'), ' parent · ', h('kbd', null, 'Esc'), ' cancel');
    };
    const valid = (el) => el && el !== document.documentElement && el !== document.body && el !== uiHost && el.id !== 'main';
    const move = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY); if (valid(el) && el !== target) show(el); };
    let stopExtra = () => {};
    const stop = () => {
      state.picking = false;
      stopExtra();
      box.remove(); tip.remove();
      document.removeEventListener('mousemove', move, true);
      document.removeEventListener('click', click, true);
      document.removeEventListener('keydown', key, true);
    };
    const click = (e) => {
      e.preventDefault(); e.stopPropagation();
      const picked = target;
      stop();
      if (!picked) return;
      if (mode === 'fix') { fixDialog(picked); return; }
      const sel = selectorFor(picked);
      if (!S.customHide.includes(sel)) S.customHide.push(sel);
      save(); apply(); toast('Hidden. Undo it in Mxdify → Hide elements');
    };
    const key = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); stop(); }
      if (e.key === 'ArrowUp' && target && valid(target.parentElement)) { e.preventDefault(); show(target.parentElement); }
    };
    const swallow = (e) => { e.preventDefault(); e.stopPropagation(); };
    const BLOCK = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick', 'contextmenu'];
    BLOCK.forEach((ev) => document.addEventListener(ev, swallow, true));
    stopExtra = () => BLOCK.forEach((ev) => document.removeEventListener(ev, swallow, true));
    document.addEventListener('mousemove', move, true);
    document.addEventListener('click', click, true);
    document.addEventListener('keydown', key, true);
  }

  /* ================================================================
   * Zen mode
   * ================================================================ */
  let zenHost, zen, zenEls = {};
  const ZEN_STYLES = [['cover', 'Cover'], ['vinyl', 'Vinyl'], ['ambient', 'Ambient'], ['minimal', 'Clock']];
  function buildZen() {
    zenHost = h('div', { id: 'prism-zen' });
    const sr = zenHost.attachShadow({ mode: 'open' });
    sr.append(h('style', null, ZEN_CSS));
    zenEls.bg = h('div', { class: 'bg' });
    zenEls.fx = h('canvas', { class: 'zfx' });
    zenEls.art = h('img', { class: 'art', alt: '' });
    zenEls.label = h('img', { class: 'label', alt: '' });
    zenEls.title = h('div', { class: 'title' });
    zenEls.artist = h('div', { class: 'artist' });
    zenEls.pos = h('span'); zenEls.dur = h('span'); zenEls.fill = h('div', { class: 'fill' });
    zenEls.pp = h('button', { class: 'pp', 'aria-label': 'Play/Pause', onClick: () => control('play') });
    zenEls.clock = h('div', { class: 'clock' });
    zenEls.big = h('div', { class: 'bigclock' }, h('b'), h('small'));
    zenEls.styles = h('div', { class: 'styles' });
    const vinyl = h('div', { class: 'vinyl' }, h('div', { class: 'disc' }, zenEls.label, h('i', { class: 'hole' })),
      h('div', { class: 'arm', html: '<svg viewBox="0 0 60 220"><circle cx="40" cy="20" r="14" fill="#d9d9de"/><circle cx="40" cy="20" r="6" fill="#8a8a92"/><path d="M40 24 L40 150 Q40 175 22 190" stroke="#cfd0d6" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="10" y="182" width="22" height="30" rx="4" transform="rotate(30 21 197)" fill="#2c2c31"/></svg>' }));
    zen = h('div', { class: 'zen' + (IS_WIN_APP ? ' oswin' : ''), 'data-style': S.zen.style, onClick: (e) => { if (e.target === zen || e.target.classList.contains('vignette')) closeZen(); } },
      zenEls.bg, zenEls.fx, h('div', { class: 'vignette' }), zenEls.clock,
      h('button', { class: 'close', 'aria-label': 'Close', html: ICONS.close, onClick: () => closeZen() }),
      zenEls.big,
      h('div', { class: 'inner' }, zenEls.art, vinyl,
        h('div', { class: 'meta' }, zenEls.title, zenEls.artist,
          h('div', { class: 'prog' }, zenEls.pos, h('div', { class: 'bar' }, zenEls.fill), zenEls.dur),
          h('div', { class: 'ctrls' },
            h('button', { 'aria-label': 'Previous', html: ICONS.prev, onClick: () => control('prev') }),
            zenEls.pp,
            h('button', { 'aria-label': 'Next', html: ICONS.next, onClick: () => control('next') })))),
      h('div', { class: 'foot' }, h('div', { class: 'footrow' }, zenEls.styles, h('button', { class: 'lyricsbtn', onClick: (e) => { e.stopPropagation(); openLyrics(); } }, '3D Lyrics')), h('span', { class: 'hint' }, 'Esc to exit · 1–4 to switch style')));
    sr.append(zen);
    document.body.appendChild(zenHost);
    drawZenStyles();
    if (lastPalette) paintUiVars(lastPalette);
  }
  function drawZenStyles() {
    zenEls.styles.replaceChildren(...ZEN_STYLES.map(([id, label]) => h('button', { class: S.zen.style === id ? 'on' : '', onClick: (e) => { e.stopPropagation(); setZenStyle(id); } }, label)));
  }
  function setZenStyle(id) {
    S.zen.style = id; save();
    if (zen) { zen.dataset.style = id; drawZenStyles(); }
  }
  /* The theme's effect keeps running behind Zen mode */
  let zenWorld = null, zenRaf = 0;
  function startZenFx() {
    stopZenFx();
    const type = S.zen.effect === 'theme' ? (fxOn() ? curFx() : 'stars') : S.zen.effect;
    if (!type || type === 'none' || !EFFECTS[type]) { zenEls.fx.style.display = 'none'; return; }
    zenEls.fx.style.display = '';
    const W = makeWorld();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W.w = window.innerWidth; W.h = window.innerHeight;
    zenEls.fx.width = Math.round(W.w * dpr); zenEls.fx.height = Math.round(W.h * dpr);
    W.ctx = zenEls.fx.getContext('2d'); W.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxReset(W, type, Math.max(45, S.effect.density));
    zenWorld = W;
    let last = 0;
    const step = (now) => {
      if (!state.zenOpen) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000) * (S.effect.speed / 50); last = now;
      fxStep(W, dt, fxColors());
      zenRaf = requestAnimationFrame(step);
    };
    zenRaf = requestAnimationFrame(step);
  }
  function stopZenFx() { if (zenRaf) cancelAnimationFrame(zenRaf); zenRaf = 0; zenWorld = null; }
  function updateZen(np) {
    if (!state.zenOpen) return;
    const art = hiRes(np.cover);
    if (art && zenEls.art.src !== art) {
      zenEls.art.src = art; zenEls.label.src = art; zenEls.bg.style.backgroundImage = `url("${art}")`;
      zenEls.art.onload = () => {
        if (zenEls.art.naturalWidth >= 400 || zenEls.art.src !== art) return;
        const id = trackIdOf(trackLink());
        const swap = (big) => { if (zenEls.art.src === art) { zenEls.art.src = big; zenEls.label.src = big; zenEls.bg.style.backgroundImage = `url("${big}")`; } };
        if (id && coverCache.has(id)) swap(hiRes(coverCache.get(id))); else if (id) resolveCover(id, swap);
      };
    }
    zenEls.title.textContent = np.title || 'Nothing playing';
    zenEls.artist.textContent = np.artist;
    zenEls.pos.textContent = np.pos; zenEls.dur.textContent = np.dur;
    const d = toSec(np.dur);
    zenEls.fill.style.width = d ? (100 * toSec(np.pos)) / d + '%' : '0';
    zenEls.pp.innerHTML = np.playing ? ICONS.pause : ICONS.play;
    zen.classList.toggle('playing', np.playing);
    const now = new Date();
    zenEls.clock.style.display = S.zen.clock && S.zen.style !== 'minimal' ? '' : 'none';
    zenEls.clock.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    zenEls.big.firstChild.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    zenEls.big.lastChild.textContent = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  }
  function openZen(fromIdle = false) {
    if (!zenHost) buildZen();
    state.zenOpen = true;
    state.zenFromIdle = fromIdle;
    zen.dataset.style = S.zen.style;
    drawZenStyles();
    zen.classList.add('open');
    updateZen(readNowPlaying());
    startZenFx();
  }
  function closeZen() {
    state.zenOpen = false;
    state.zenFromIdle = false;
    stopZenFx();
    if (zen) zen.classList.remove('open');
  }


  /* ================================================================
   * Visualizers — canvases that move with the music.
   *   Audio comes from Mxdify's helper (Windows, Linux), which listens to what the speakers play and
   *   sends 64 frequency bands, a waveform, loudness and beats 60 times a second over 127.0.0.1.
   *   Without it, a gentle stand-in keeps them moving while Spotify plays.
   *   The built-ins are written with the same API as your own, so any of them can be remixed.
   * ================================================================ */
  const VIZ_KEY = 'prism:viz:v1';
  let myViz = (() => { try { const a = JSON.parse(localStorage.getItem(VIZ_KEY) || '[]'); return Array.isArray(a) ? a.filter((x) => x && x.id && typeof x.code === 'string') : []; } catch { return []; } })();
  const saveMyViz = () => { try { localStorage.setItem(VIZ_KEY, JSON.stringify(myViz)); } catch { toast('Couldn’t save — storage is full'); } };

  /* ---------- audio from the helper ---------- */
  const AU = { state: 'off', users: 0, ctl: null, timer: 0, stopT: 0, error: '', bands: new Float32Array(64), wave: new Float32Array(128), level: 0, beatQ: false, kickQ: 0, bpm: 0, lastFrame: 0, frames: 0 };
  const hexInto = (s, out, signed) => { for (let i = 0; i < out.length; i++) { const v = parseInt(s.substr(i * 2, 2), 16) || 0; out[i] = signed ? (v - 128) / 127 : v / 255; } };
  function audioUse(on) {
    AU.users = Math.max(0, AU.users + (on ? 1 : -1));
    clearTimeout(AU.stopT);
    if (AU.users && !AU.ctl && !AU.timer) audioConnect();
    if (!AU.users) AU.stopT = setTimeout(() => { if (AU.users) return; if (AU.ctl) AU.ctl.abort(); AU.ctl = null; clearTimeout(AU.timer); AU.timer = 0; AU.state = 'off'; }, 1500);
  }
  async function audioConnect() {
    AU.timer = 0;
    if (!AU.users) return;
    const ctl = new AbortController();
    AU.ctl = ctl;
    if (AU.state === 'off') AU.state = 'connecting';
    let failure = 'nohelper';
    try {
      const r = await fetch(PRESENCE + '/audio', { signal: ctl.signal, cache: 'no-store' });
      if (!r.ok || !r.body) { failure = 'error'; throw new Error('The helper answered ' + r.status); }
      const rd = r.body.getReader(), dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await rd.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, nl); buf = buf.slice(nl + 1); if (line) audioLine(line); }
        if (buf.length > 65536) buf = '';
      }
      failure = 'error'; throw new Error('The helper stopped');
    } catch (e) {
      if (AU.ctl !== ctl) return; // stopped on purpose
      AU.ctl = null;
      if (AU.state !== 'unsupported') { AU.state = failure; AU.error = failure === 'error' ? String(e.message || e) : ''; }
      if (AU.users) AU.timer = setTimeout(audioConnect, AU.state === 'nohelper' ? 6000 : 2500);
    }
  }
  function audioLine(line) {
    let m;
    try { m = JSON.parse(line); } catch { return; }
    if (typeof m.b === 'string') {
      hexInto(m.b, AU.bands);
      if (typeof m.w === 'string') hexInto(m.w, AU.wave, true);
      AU.level = +m.l || 0; AU.bpm = m.bpm | 0;
      if (m.k) { AU.beatQ = true; AU.kickQ = Math.max(AU.kickQ, Math.min(1, +m.p || 0.6)); }
      AU.lastFrame = performance.now(); AU.frames++; AU.state = 'live'; AU.error = '';
      return;
    }
    if (m.hello && m.supported === false) AU.state = 'unsupported';
    if (m.state === 'unsupported') AU.state = 'unsupported';
    else if (m.state === 'error') { AU.state = 'error'; AU.error = m.error || ''; }
  }
  function audioStatus() {
    const live = AU.state === 'live' && performance.now() - AU.lastFrame < 1200;
    if (live) return { live: true, short: 'Hearing your music', long: 'Mxdify is listening to what your speakers play. Nothing is recorded or sent anywhere.' };
    if (IS_WEB) return { live: false, short: 'Stand-in motion', long: 'In the web player, visualizers hear the music only when Mxdify’s helper runs on this computer (install the desktop version). Until then they move with a stand-in.' };
    if (AU.state === 'unsupported') return { live: false, short: 'Stand-in motion', long: IS_MAC ? 'On a Mac, Mxdify can’t hear other apps without screen-recording permission, so visualizers move with a stand-in that follows play and pause.' : 'This computer can’t share its sound with Mxdify, so visualizers move with a stand-in.' };
    if (AU.state === 'error') return { live: false, short: 'Can’t hear the music', long: 'Mxdify’s helper couldn’t listen to your speakers' + (AU.error ? ': ' + AU.error : '.') + ' It keeps trying; meanwhile visualizers use a stand-in.' };
    if (AU.state === 'nohelper') return { live: false, short: 'Stand-in motion', long: 'Mxdify’s helper isn’t running, so visualizers can’t hear the music yet. Run the Mxdify install command again, or restart your computer.' };
    return { live: false, short: 'Connecting…', long: 'Connecting to Mxdify’s helper.' };
  }

  /* ---------- one audio snapshot per animation frame, shared by every visualizer ---------- */
  const VA = { bands: new Float32Array(64), wave: new Float32Array(128), level: 0, bass: 0, mid: 0, treble: 0, beat: false, pulse: 0, kick: 0, bpm: 0, live: false, playing: false, _now: 0, _syn: 0, _next: 0 };
  const avgOf = (a, i0, i1) => { let s = 0; for (let i = i0; i < i1; i++) s += a[i]; return s / (i1 - i0); };
  function audioTick(now) {
    if (now === VA._now) return VA;
    const dt = Math.min(0.1, (now - (VA._now || now)) / 1000);
    VA._now = now;
    const playing = !!state.track.playing;
    const live = AU.state === 'live' && now - AU.lastFrame < 1200;
    const sens = clamp((S.viz.sens || 100) / 100, 0.3, 3);
    VA.live = live; VA.playing = playing; VA.beat = false;
    const ease = (rate) => 1 - Math.exp(-rate * dt); // the same smoothing at any frame rate
    if (live) {
      // The helper hears every app, so only follow it while Spotify itself is playing.
      for (let i = 0; i < 64; i++) {
        const tgt = playing ? Math.min(1, AU.bands[i] * sens) : 0;
        VA.bands[i] += (tgt - VA.bands[i]) * ease(playing ? 70 : 8);
      }
      for (let i = 0; i < 128; i++) VA.wave[i] = playing ? Math.max(-1, Math.min(1, AU.wave[i] * Math.min(1.6, sens))) : VA.wave[i] * (1 - ease(10));
      VA.level += ((playing ? Math.min(1, AU.level * sens) : 0) - VA.level) * ease(40);
      let hit = 0;
      if (AU.beatQ) { AU.beatQ = false; if (playing) { VA.beat = true; hit = AU.kickQ || 0.6; } AU.kickQ = 0; }
      VA._hit = hit;
      VA.bpm = playing ? AU.bpm : 0;
    } else {
      // Stand-in: a believable, bass-heavy spectrum with a steady pulse while Spotify plays.
      if (playing) VA._syn += dt;
      const t = VA._syn, bpm = 112, period = 60 / bpm;
      if (playing && t >= VA._next) { VA.beat = VA._next > 0; VA._hit = 0.55; VA._next = (Math.floor(t / period) + 1) * period; }
      const kick = playing ? Math.exp(-((t % period) / period) * 6) : 0;
      for (let i = 0; i < 64; i++) {
        const k = i / 63;
        const shape = Math.pow(1 - k, 0.9) * 0.62 + 0.1;
        const wob = 0.5 + 0.28 * Math.sin(t * 1.7 + i * 0.61) + 0.22 * Math.sin(t * 3.1 - i * 0.27) * Math.sin(t * 0.43 + i);
        const tgt = playing ? Math.min(1, (shape * wob + (i < 14 ? kick * (1 - i / 14) * 0.55 : 0)) * sens) : 0;
        VA.bands[i] += (tgt - VA.bands[i]) * ease(playing ? 26 : 7);
      }
      for (let i = 0; i < 128; i++) {
        const x = i / 127;
        const tgt = playing ? (Math.sin(x * 14 + t * 9) * 0.45 + Math.sin(x * 37 - t * 13) * 0.2 + Math.sin(x * 5 + t * 2) * kick * 0.4) * Math.min(1.4, sens) : 0;
        VA.wave[i] += (tgt - VA.wave[i]) * ease(40);
      }
      VA.level += ((playing ? (0.45 + kick * 0.35) * Math.min(1.5, sens) : 0) - VA.level) * ease(13);
      VA.bpm = 0;
    }
    VA.pulse = VA.beat ? 1 : Math.max(0, VA.pulse - dt * 3.2);
    VA.kick = VA.beat ? Math.max(VA.kick, VA._hit || 0.6) : VA.kick * Math.exp(-dt * 9); // jumps on the beat (by how hard it hit), gone in ~0.15 s
    VA.bass = avgOf(VA.bands, 0, 21); VA.mid = avgOf(VA.bands, 21, 50); VA.treble = avgOf(VA.bands, 50, 64);
    return VA;
  }

  /* ---------- built-in visualizers (same format as your own) ---------- */
  const VIZ_BUILTIN = [
    ['sphere', 'Pulse sphere', '3D · a ball of light that swells with the bass and bursts on the kick', function () {
      // Pulse sphere: thousands of points on a sphere, pushed out by the music. The bass swells it,
      // each kick bursts it outward, and rings of light orbit around it. Drag-free 3D, all on the GPU.
      const N = 6000, dir = new Float32Array(N * 3), seed = new Float32Array(N);
      const ga = Math.PI * (3 - Math.sqrt(5)); // golden angle: points spread evenly
      for (let i = 0; i < N; i++) {
        const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = ga * i;
        dir[i * 3] = Math.cos(th) * r; dir[i * 3 + 1] = y; dir[i * 3 + 2] = Math.sin(th) * r;
        seed[i] = Math.random();
      }
      const RN = 1500, ring = new Float32Array(RN * 3), rseed = new Float32Array(RN);
      for (let i = 0; i < RN; i++) { ring[i * 3] = i % 3; ring[i * 3 + 1] = Math.random(); ring[i * 3 + 2] = Math.random(); rseed[i] = Math.random(); }
      const VS = `
attribute vec3 aDir; attribute float aSeed;
uniform mat4 uMvp; uniform float uBands[48];
uniform float uBass, uKick, uTime, uDpr, uSize, uShell;
varying float vE, vM, vFade, vA;
void main() {
  float m = abs(aDir.y);
  vec3 cellP = floor(aDir * 2.2 + 2.2);                         // the ball is split into patches;
  float pick = fract(sin(dot(cellP, vec3(12.9898, 78.233, 37.719))) * 43758.5453); // each patch listens to its own pitch
  float e = pow(uBands[int(pick * 47.0)], 1.3);
  float wob = sin(aSeed * 40.0 + uTime * 3.0) * 0.5 + 0.5;
  float r = 1.0 + uBass * 0.2 + uKick * 0.42 + e * 0.55 * (0.55 + 0.45 * wob);
  vA = 1.0;
  if (uShell > 0.5) {                                            // the kick's shockwave: a shell that flies outward and fades
    r = 1.3 + (1.0 - uKick) * 1.6 + aSeed * 0.15; vA = uKick * 1.2; e = 0.5;
  }
  vec4 p = uMvp * vec4(aDir * r, 1.0);
  gl_Position = p;
  gl_PointSize = uSize * uDpr * (1.0 + e * 2.2 + uKick) * (3.4 / p.w) * (uShell > 0.5 ? 0.85 : 1.0);
  vE = e; vM = m; vFade = clamp(1.6 - p.w * 0.28, 0.25, 1.0);   // the far side is dimmer: depth
}`;
      const FS = `precision mediump float;
uniform vec3 uA, uB; uniform float uKick;
varying float vE, vM, vFade, vA;
void main() {
  float d = length(gl_PointCoord - 0.5), k = smoothstep(0.5, 0.0, d);
  vec3 c = mix(uA, uB, vM) * (0.32 + vE * 1.4 + uKick * 0.8) + vec3(1.0) * (vE * vE * 0.4 + uKick * 0.15);
  float a = k * vFade * 0.9 * vA;
  gl_FragColor = vec4(c * a, a);
}`;
      const RVS = `
attribute vec3 aRing; attribute float aSeed;
uniform mat4 uMvp; uniform float uTime, uDpr, uMid, uTreble, uKick;
varying float vFade, vK;
void main() {
  float k = aRing.x;                                        // which ring: 0, 1, 2
  float ang = aRing.y * 6.2831853 + uTime * (0.25 + k * 0.12) * (mod(k, 2.0) < 0.5 ? 1.0 : -1.0);
  float rad = 1.75 + k * 0.32 + (aRing.z - 0.5) * 0.12 + (k < 0.5 ? uMid : uTreble) * 0.35 + uKick * 0.25;
  vec3 p = vec3(cos(ang) * rad, (aRing.z - 0.5) * 0.05, sin(ang) * rad);
  float tx = 0.5 + k * 0.6, ty = k * 1.1;                   // each ring tilted its own way
  p = vec3(p.x, p.y * cos(tx) - p.z * sin(tx), p.y * sin(tx) + p.z * cos(tx));
  p = vec3(p.x * cos(ty) + p.z * sin(ty), p.y, -p.x * sin(ty) + p.z * cos(ty));
  vec4 q = uMvp * vec4(p, 1.0);
  gl_Position = q;
  gl_PointSize = uDpr * (1.8 + aSeed * 2.6 + uKick * 2.5) * (3.4 / q.w);
  vFade = clamp(1.7 - q.w * 0.3, 0.2, 1.0); vK = k;
}`;
      const RFS = `precision mediump float;
uniform vec3 uA, uB; varying float vFade, vK;
void main() { float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * vFade; gl_FragColor = vec4(mix(uB, uA, vK * 0.5) * a * 1.4, a); }`;
      let prog, ball, rprog, rings, spin = 0;
      return {
        gl: true, bloom: 0.9, punch: 0.35,
        draw(v) {
          const { audio: a, colors: c, m4 } = v;
          if (!prog) {
            prog = v.program(VS, FS); ball = v.mesh({ aDir: [3, dir], aSeed: [1, seed] }, { mode: 'points' });
            rprog = v.program(RVS, RFS); rings = v.mesh({ aRing: [3, ring], aSeed: [1, rseed] }, { mode: 'points' });
          }
          spin += v.dt * (0.15 + a.level * 0.5);
          const dist = 4.4 - a.kick * 0.45;                       // the camera lunges in on the kick
          const eye = [Math.sin(spin * 0.6) * dist, 1.1 + Math.sin(v.t * 0.2) * 0.6, Math.cos(spin * 0.6) * dist];
          const mvp = m4.mul(m4.perspective(52, v.aspect, 0.1, 50), m4.mul(m4.lookAt(eye, [0, 0, 0]), m4.rotateY(spin)));
          v.clear(c.bg);
          v.blend('add'); v.depth(false);
          const A = v.rgb(c.accent), B = v.rgb(c.accent2);
          rings.draw(rprog, { uMvp: mvp, uTime: v.t, uDpr: v.dpr, uMid: a.mid, uTreble: a.treble, uKick: a.kick, uA: A, uB: B });
          const u = { uMvp: mvp, uBands: a.bands, uBass: a.bass, uKick: a.kick, uTime: v.t, uDpr: v.dpr, uSize: v.where === 'card' ? 1.6 : 3.3, uA: A, uB: B, uShell: 0 };
          ball.draw(prog, u);
          if (a.kick > 0.05) { u.uShell = 1; ball.draw(prog, u); }
        },
        overlay(v) {
          // a soft core of light behind the points, brighter on the kick
          const { ctx, w, h, audio: a, colors: c } = v;
          const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) * (0.32 + a.kick * 0.08));
          g.addColorStop(0, v.rgba(c.accent, 0.1 + a.kick * 0.25)); g.addColorStop(1, v.rgba(c.accent, 0));
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over';
        },
      };
    }],
    ['tunnel', 'Hyper tunnel', '3D · fly down a tunnel of light; every kick throws you forward', function () {
      // Hyper tunnel: you fly down a curving tunnel of light. Each ring carries the sound from the moment it
      // was made, so you see the music coming at you; a kick fires a bright ring and throws you forward.
      const RINGS = 80, SEG = 96, N = RINGS * SEG;
      const ringOf = new Float32Array(N), angOf = new Float32Array(N), amp = new Float32Array(N);
      const lines = [];
      for (let r = 0; r < RINGS; r++) for (let s = 0; s < SEG; s++) {
        ringOf[r * SEG + s] = r; angOf[r * SEG + s] = s / SEG;
        lines.push(r * SEG + s, r * SEG + ((s + 1) % SEG));
      }
      const VS = `
attribute float aRing, aAng, aAmp;
uniform mat4 uProj; uniform float uTravel, uRings, uTime, uDpr, uKick;
varying float vFade, vAmp, vAng;
void main() {
  float d = mod(uTravel - aRing, uRings) / uRings;          // 0 = far end, 1 = right at you
  float z = -1.5 - (1.0 - d) * 95.0;
  float a = aAng * 6.2831853;
  float r = 3.0 * (1.0 + aAmp * 0.6);
  vec2 bend = vec2(sin(-z * 0.04 + uTime * 0.5) * 7.0, cos(-z * 0.03 + uTime * 0.37) * 4.5) * (1.0 - d) * (1.0 - d);
  vec4 p = uProj * vec4(cos(a) * r + bend.x, sin(a) * r + bend.y, z, 1.0);
  gl_Position = p;
  gl_PointSize = uDpr * (1.3 + aAmp * 4.0) * clamp(12.0 / p.w, 0.35, 3.5);
  vFade = smoothstep(0.0, 0.45, d) * (1.0 - smoothstep(0.92, 1.0, d));
  vAmp = aAmp; vAng = aAng;
}`;
      const FS = `precision mediump float;
uniform vec3 uA, uB; uniform float uPoint, uKick;
varying float vFade, vAmp, vAng;
void main() {
  float k = uPoint > 0.5 ? smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) : 0.32;
  vec3 c = mix(uA, uB, abs(vAng * 2.0 - 1.0)) * (0.3 + vAmp * 1.8) + vec3(1.0) * vAmp * vAmp * 0.6;
  float a = vFade * k;
  gl_FragColor = vec4(c * a, a);
}`;
      const snap = (a, boost) => { // the sound right now, wrapped round a ring: bass at the bottom, highs at the top
        const raw = new Float32Array(SEG), out = new Float32Array(SEG);
        for (let s = 0; s < SEG; s++) {
          const q = (s / SEG + 0.25) % 1, e = Math.abs(q * 2 - 1);
          raw[s] = Math.pow(a.bands[Math.floor((1 - e) * 56)], 1.4);
        }
        for (let s = 0; s < SEG; s++) { // smoothed round the ring, so it bulges instead of spiking
          let t = 0;
          for (let k = -4; k <= 4; k++) t += raw[(s + k + SEG) % SEG] * (5 - Math.abs(k));
          out[s] = Math.min(1.2, t / 25 + boost);
        }
        return out;
      };
      let prog, mesh, travel = 0, roll = 0;
      return {
        gl: true, bloom: 0.95, punch: 0.2,
        draw(v) {
          const { audio: a, colors: c, m4 } = v;
          if (!prog) { prog = v.program(VS, FS); mesh = v.mesh({ aRing: [1, ringOf], aAng: [1, angOf], aAmp: [1, amp] }, { mode: 'lines', index: lines, dynamic: true }); }
          const before = Math.floor(travel);
          travel += v.dt * (9 + a.level * 12 + a.kick * 55);   // rings per second; the kick surges
          let changed = false;
          for (let n = Math.min(RINGS, Math.floor(travel) - before); n > 0; n--) {
            const r = ((Math.floor(travel) - n + 1) % RINGS + RINGS) % RINGS;  // this ring just went past you: send it to the far end with the sound now
            amp.set(snap(a, n === 1 ? a.kick * 0.5 : 0), r * SEG);
            changed = true;
          }
          if (changed) mesh.set('aAmp', amp);
          roll += v.dt * (0.08 + a.level * 0.25);
          const proj = m4.mul(m4.perspective(72 + a.kick * 10, v.aspect, 0.1, 200), m4.rotateZ(Math.sin(roll) * 0.6));
          v.clear(c.bg);
          v.blend('add'); v.depth(false);
          const u = { uProj: proj, uTravel: travel, uRings: RINGS, uTime: v.t, uDpr: v.dpr, uKick: a.kick, uA: v.rgb(c.accent), uB: v.rgb(c.accent2) };
          u.uPoint = 0; mesh.draw(prog, u);
          u.uPoint = 1; mesh.draw(prog, u, 'points');
        },
      };
    }],
    ['terrain', 'Neon terrain', '3D · fly over mountains made of your music, under a pulsing sun', function () {
      // Neon terrain: you fly low over a grid landscape. New mountains rise on the horizon from the music,
      // the road stays flat down the middle, and the sun pulses with the bass.
      const COLS = 65, ROWS = 64, SP = 1.25, HALF = 15;
      const xz = new Float32Array(COLS * ROWS * 2), hgt = new Float32Array(COLS * ROWS);
      for (let r = 0; r < ROWS; r++) for (let cI = 0; cI < COLS; cI++) { const i = r * COLS + cI; xz[i * 2] = (cI / (COLS - 1) * 2 - 1) * HALF; xz[i * 2 + 1] = r; }
      const tris = [], grid = [];
      for (let r = 0; r < ROWS - 1; r++) for (let cI = 0; cI < COLS - 1; cI++) {
        const i = r * COLS + cI;
        tris.push(i, i + 1, i + COLS, i + 1, i + COLS + 1, i + COLS);
        grid.push(i, i + 1, i, i + COLS);
      }
      const VS = `
attribute vec2 aXZ; attribute float aH;
uniform mat4 uMvp; uniform float uFrac, uSp, uRows;
varying float vH, vFog, vX;
void main() {
  float z = -(aXZ.y + uFrac) * uSp + 4.0;
  gl_Position = uMvp * vec4(aXZ.x, aH, z, 1.0);
  vH = aH; vX = aXZ.x; vFog = clamp((aXZ.y + uFrac) / uRows, 0.0, 1.0);
}`;
      const FS = `precision mediump float;
uniform vec3 uA, uB, uBg; uniform float uLine, uKick;
varying float vH, vFog, vX;
void main() {
  float near = 1.0 - smoothstep(0.35, 1.0, vFog);
  if (uLine > 0.5) {
    vec3 c = mix(uA, uB, clamp(vH / 5.0, 0.0, 1.0)) * (0.8 + uKick * 1.2);
    float a = near * (0.55 + 0.45 * clamp(vH / 2.0, 0.0, 1.0));
    gl_FragColor = vec4(c * a, a);
  } else {
    gl_FragColor = vec4(uBg * 0.6, 1.0);                     // dark ground that hides the lines behind hills
  }
}`;
      const SKY_VS = `attribute vec2 aP; varying vec2 vP; void main() { vP = aP; gl_Position = vec4(aP, 0.999, 1.0); }`;
      const SKY_FS = `precision mediump float;
uniform vec3 uA, uB, uBg; uniform float uBass, uKick, uAspect, uHorizon;
varying vec2 vP;
void main() {
  vec2 p = vec2(vP.x * uAspect, vP.y);
  float glow = exp(-abs(vP.y - uHorizon) * 5.0);
  vec3 c = uBg * 0.5 + mix(uB, uA, 0.4) * glow * 0.35;
  vec2 sc = vec2(0.0, uHorizon + 0.28);
  float r = 0.36 + uBass * 0.05 + uKick * 0.03, d = length(p - sc);
  float y = (p.y - sc.y) / r;                                // -1 at the bottom of the sun, 1 at the top
  float stripes = y > 0.0 ? 1.0 : step(0.35 + y * 0.3, fract(y * 7.0 + 0.5));
  float sun = smoothstep(r, r - 0.006, d) * stripes;
  vec3 sunC = mix(uA, uB, clamp(0.5 - y * 0.5, 0.0, 1.0)) * (1.05 + uKick * 0.6);
  c = mix(c, sunC, sun) + mix(uA, uB, 0.5) * exp(-max(d - r, 0.0) * 9.0) * 0.25 * (1.0 - sun);
  gl_FragColor = vec4(c, 1.0);
}`;
      const hist = Array.from({ length: ROWS }, () => new Float32Array(COLS));
      const rowFrom = (a) => {
        const out = new Float32Array(COLS);
        for (let cI = 0; cI < COLS; cI++) {
          const d = Math.abs(cI / (COLS - 1) * 2 - 1);             // 0 = the road down the middle
          const road = Math.min(1, Math.max(0, (d - 0.1) / 0.3));
          const e = Math.pow(a.bands[Math.min(63, Math.floor(d * 54))], 1.3);
          out[cI] = road * (e * 6.5 + Math.random() * 0.5 * d + a.kick * 0.7 * d);
        }
        return out;
      };
      let prog, land, sky, skyMesh, scroll = 0;
      return {
        gl: true, bloom: 0.8, punch: 0.3,
        draw(v) {
          const { audio: a, colors: c, m4 } = v;
          if (!prog) {
            prog = v.program(VS, FS);
            land = v.mesh({ aXZ: [2, xz], aH: [1, hgt] }, { mode: 'lines', index: grid, dynamic: true });
            land.fill = v.mesh({ aXZ: [2, xz], aH: [1, hgt] }, { mode: 'triangles', index: tris, dynamic: true });
            sky = v.program(SKY_VS, SKY_FS); skyMesh = v.mesh({ aP: [2, [-1, -1, 1, -1, -1, 1, 1, 1]] }, { mode: 'strip' });
          }
          const before = Math.floor(scroll);
          scroll += v.dt * (7 + a.level * 9 + a.kick * 30);     // rows per second
          const steps = Math.min(ROWS, Math.floor(scroll) - before);
          if (steps > 0) {
            for (let s = 0; s < steps; s++) { hist.shift(); hist.push(rowFrom(a)); }   // nearest row leaves, a new one rises on the horizon
            for (let r = 0; r < ROWS; r++) hgt.set(hist[r], r * COLS);
            land.set('aH', hgt); land.fill.set('aH', hgt);
          }
          const frac = -(scroll - Math.floor(scroll));
          const sway = Math.sin(v.t * 0.25) * 2.2;
          const eye = [sway, 2.6 + a.kick * 0.35, 4], at = [sway * 0.4, 1.6, -30];
          const mvp = m4.mul(m4.perspective(62, v.aspect, 0.1, 160), m4.lookAt(eye, at));
          // where the horizon sits on screen, so the sun sits on it
          const far = m4.mul(mvp, m4.translate(0, 0, -150)), horizon = far[13] / far[15];
          const A = v.rgb(c.accent), B = v.rgb(c.accent2), BG = v.rgb(c.bg);
          v.clear(c.bg);
          v.depth(false); v.blend('off');
          skyMesh.draw(sky, { uA: A, uB: B, uBg: BG, uBass: a.bass, uKick: a.kick, uAspect: v.aspect, uHorizon: isFinite(horizon) ? horizon : 0 });
          v.depth(true, true);
          const u = { uMvp: mvp, uFrac: frac, uSp: SP, uRows: ROWS, uA: A, uB: B, uBg: BG, uKick: a.kick, uLine: 0 };
          v.gl.enable(v.gl.POLYGON_OFFSET_FILL); v.gl.polygonOffset(1, 1);
          land.fill.draw(prog, u);
          v.gl.disable(v.gl.POLYGON_OFFSET_FILL);
          v.blend('add'); v.depth(true, false);
          u.uLine = 1; land.draw(prog, u);
        },
      };
    }],
    ['city', 'Spectrum city', '3D · a city of light where every tower is a note; the camera circles it', function () {
      // Spectrum city: a grid of glowing towers. Each column is a pitch, each row a moment that has passed,
      // so the music rolls away from you as a skyline. The camera circles slowly and bounces on the kick.
      const COLS = 32, ROWS = 22, N = COLS * ROWS;
      const corner = [], normal = [], cell = [];
      const faces = [ // each face: normal, then 4 corners of a unit cube
        [[0, 1, 0], [0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], [[0, 0, 1], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
        [[0, 0, -1], [0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], [[1, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]],
        [[-1, 0, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
      ];
      for (let r = 0; r < ROWS; r++) for (let cI = 0; cI < COLS; cI++) for (const [n, ...q] of faces) for (const k of [0, 1, 2, 0, 2, 3]) { corner.push(...q[k]); normal.push(...n); cell.push(cI, r); }
      const V = corner.length / 3, PER = V / N, hv = new Float32Array(V);
      const VS = `
attribute vec3 aCorner, aNormal; attribute vec2 aCell; attribute float aH;
uniform mat4 uMvp; uniform float uCols, uRows;
varying vec3 vN; varying float vY, vH, vCol, vFog, vTop;
void main() {
  float h = 0.08 + aH * 7.0;
  vec3 p = vec3((aCell.x - uCols * 0.5 + aCorner.x * 0.78) , aCorner.y * h, -(aCell.y + aCorner.z * 0.78) * 1.05);
  gl_Position = uMvp * vec4(p, 1.0);
  vN = aNormal; vY = aCorner.y; vH = aH; vCol = aCell.x / uCols; vFog = aCell.y / uRows; vTop = aNormal.y;
}`;
      const FS = `precision mediump float;
uniform vec3 uA, uB, uBg; uniform float uKick;
varying vec3 vN; varying float vY, vH, vCol, vFog, vTop;
void main() {
  vec3 base = mix(uA, uB, vCol);
  float light = 0.35 + 0.65 * max(dot(vN, normalize(vec3(0.4, 0.8, 0.6))), 0.0);
  vec3 side = base * light * (0.18 + vY * (0.5 + vH * 1.2));   // towers glow brighter toward the top
  vec3 top = base * (0.9 + vH * 1.4 + uKick * 0.7) + vec3(1.0) * vH * vH * 0.6;
  vec3 c = vTop > 0.5 ? top : side;
  c = mix(c, uBg, smoothstep(0.2, 1.0, vFog) * 0.85);          // fog: the past fades away
  gl_FragColor = vec4(c, 1.0);
}`;
      const hist = Array.from({ length: ROWS }, () => new Float32Array(COLS));
      let prog, mesh, acc = 0, orbit = 0;
      return {
        gl: true, bloom: 0.75, punch: 0.3,
        draw(v) {
          const { audio: a, colors: c, m4 } = v;
          if (!prog) { prog = v.program(VS, FS); mesh = v.mesh({ aCorner: [3, corner], aNormal: [3, normal], aCell: [2, cell], aH: [1, hv] }, { mode: 'triangles', dynamic: true }); }
          acc += v.dt;
          if (acc > 0.09) { acc = 0; hist.pop(); hist.unshift(new Float32Array(COLS)); }  // a row of the past moves back
          for (let cI = 0; cI < COLS; cI++) hist[0][cI] = Math.pow(a.bands[Math.floor((cI / COLS) * 60)], 1.35); // the front row is live
          for (let r = 0; r < ROWS; r++) for (let cI = 0; cI < COLS; cI++) hv.fill(hist[r][cI], (r * COLS + cI) * PER, (r * COLS + cI + 1) * PER);
          mesh.set('aH', hv);
          orbit += v.dt * (0.1 + a.level * 0.2);
          const R = 26, ctr = [0, 0, -ROWS * 0.45];
          const eye = [Math.sin(orbit) * R * 0.75, 11 + Math.sin(v.t * 0.3) * 2 - a.kick * 1.2, ctr[2] + Math.cos(orbit) * R];
          const mvp = m4.mul(m4.perspective(50, v.aspect, 0.5, 200), m4.lookAt(eye, [0, 2, ctr[2]]));
          v.clear(c.bg);
          v.blend('off'); v.depth(true, true);
          mesh.draw(prog, { uMvp: mvp, uCols: COLS, uRows: ROWS, uA: v.rgb(c.accent), uB: v.rgb(c.accent2), uBg: v.rgb(c.bg), uKick: a.kick });
        },
      };
    }],
    ['halo', 'Halo', 'Your album art, ringed by light; every kick sends out a shockwave', function () {
      // Halo: the album art in the middle, ringed by light. Every kick sends out a shockwave.
      const waves = [];
      return {
        bloom: 0.9, punch: 0.6,
        draw(v) {
          const { ctx, w, h, audio: a, colors: c } = v;
          const cx = w / 2, cy = h / 2, base = Math.min(w, h) * 0.19, R = base * (1 + a.kick * 0.08);
          const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.75);
          bg.addColorStop(0, v.mix(c.bg, c.accent, 0.1 + a.bass * 0.18));
          bg.addColorStop(1, c.bg);
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
          if (a.beat) waves.push({ r: R * 1.1, life: 1, k: a.kick });
          for (const s of waves) {
            s.r += v.dt * base * (2.2 + s.k * 2);
            s.life -= v.dt * 1.3;
            ctx.strokeStyle = v.rgba(c.accent, Math.max(0, s.life) * 0.75);
            ctx.lineWidth = 2 + s.k * 4 * s.life;
            ctx.beginPath();
            ctx.arc(cx, cy, s.r, 0, Math.PI * 2);
            ctx.stroke();
          }
          while (waves.length && waves[0].life <= 0) waves.shift();
          // 144 bars around the ring, mirrored so the bass sits at the top and bottom
          const n = 144;
          ctx.lineCap = 'round';
          ctx.lineWidth = Math.max(2, R * 0.026);
          for (let i = 0; i < n; i++) {
            const k = i < n / 2 ? i : n - 1 - i;
            const b = Math.pow(a.bands[Math.floor((k / (n / 2)) * 58)], 1.35);
            const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
            const r0 = R * 1.12, r1 = r0 + R * (0.035 + b * 1.15 + a.kick * 0.1);
            ctx.strokeStyle = v.mix(c.accent, c.accent2, k / (n / 2));
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
            ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
            ctx.stroke();
          }
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, R, 0, Math.PI * 2);
          ctx.clip();
          if (v.cover) ctx.drawImage(v.cover, cx - R, cy - R, R * 2, R * 2);
          else {
            const g = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
            g.addColorStop(0, c.accent);
            g.addColorStop(1, c.accent2);
            ctx.fillStyle = g;
            ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
          }
          ctx.fillStyle = v.rgba('#ffffff', a.kick * 0.22); // the cover flashes on the kick
          ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
          ctx.restore();
          ctx.strokeStyle = v.rgba('#ffffff', 0.25 + a.kick * 0.7);
          ctx.lineWidth = 2 + a.kick * 2;
          ctx.beginPath();
          ctx.arc(cx, cy, R, 0, Math.PI * 2);
          ctx.stroke();
        },
      };
    }],
    ['bars', 'Neon bars', 'Glowing bars over a mirror floor; the floor flashes on every kick', function () {
      // Neon bars: glowing bars standing on a mirror floor, with peak caps that fall slowly.
      const peaks = new Float32Array(96);
      return {
        bloom: 0.85, punch: 0.3,
        draw(v) {
          const { ctx, w, h, audio: a, colors: c } = v;
          const mini = v.where === 'mini';
          ctx.fillStyle = mini ? 'rgba(0,0,0,0)' : c.bg;
          if (mini) ctx.clearRect(0, 0, w, h); else ctx.fillRect(0, 0, w, h);
          const n = mini ? 7 : Math.max(20, Math.min(96, Math.round(w / 20)));
          const gap = Math.max(1.5, (w / n) * 0.28), bw = (w - gap * (n + 1)) / n;
          const floor = h * (mini ? 0.96 : 0.66), maxH = h * (mini ? 0.9 : 0.52);
          for (let i = 0; i < n; i++) {
            const t = i / (n - 1);
            const b = Math.pow(a.bands[Math.floor((mini ? 0.08 + t * 0.6 : t) * 60)], mini ? 1 : 1.3);
            const bh = Math.max(bw * 0.5, (b + a.kick * 0.06 * (1 - t)) * maxH);
            const x = gap + i * (bw + gap);
            const col = v.mix(c.accent, c.accent2, t);
            const g = ctx.createLinearGradient(0, floor - bh, 0, floor);
            g.addColorStop(0, v.mix(col, '#ffffff', 0.55));
            g.addColorStop(0.25, col);
            g.addColorStop(1, v.mix(col, c.bg, 0.35));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.roundRect(x, floor - bh, bw, bh, Math.min(bw / 2, 6));
            ctx.fill();
            if (mini) continue;
            const rg = ctx.createLinearGradient(0, floor, 0, floor + bh * 0.6); // the reflection
            rg.addColorStop(0, v.rgba(col, 0.35));
            rg.addColorStop(1, v.rgba(col, 0));
            ctx.fillStyle = rg;
            ctx.fillRect(x, floor + 3, bw, bh * 0.6);
            peaks[i] = Math.max(peaks[i] - v.dt * 0.28, b);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x, floor - peaks[i] * maxH - 9, bw, 2.5);
          }
          if (!mini) {
            ctx.fillStyle = v.rgba(c.accent, 0.35 + a.kick * 0.65); // the floor line flashes on the kick
            ctx.fillRect(0, floor, w, 1.5 + a.kick * 3);
          }
        },
      };
    }],
    ['pulsar', 'Pulsar', 'Ridgelines of the last second of sound, like the famous album cover', function () {
      // Pulsar: ridgelines of recent sound stacked like a mountain range. The front line glows on the kick.
      const rows = 40, hist = [];
      let acc = 0;
      return {
        bloom: 0.55, punch: 0.25,
        draw(v) {
          const { ctx, w, h, audio: a, colors: c } = v;
          acc += v.dt;
          if (acc > 1 / 30 || !hist.length) { acc = 0; hist.unshift(Float32Array.from(a.bands)); if (hist.length > rows) hist.pop(); }
          ctx.fillStyle = c.bg;
          ctx.fillRect(0, 0, w, h);
          const left = w * 0.2, right = w * 0.8, top = h * 0.18, step = (h * 0.68) / rows, pts = 110;
          for (let j = 0; j < rows; j++) {
            const f = hist[rows - 1 - j] || hist[hist.length - 1];
            const y0 = top + j * step, front = j >= rows - 1;
            const ridge = new Path2D();
            for (let p = 0; p < pts; p++) {
              const t = p / (pts - 1), d = Math.abs(t - 0.5) * 2;
              const env = Math.exp(-Math.pow(d / 0.55, 2));
              const b = Math.pow(f[Math.min(63, Math.floor(d * 44))], 1.2);
              const wig = Math.sin(p * 1.7 + j * 2.3) * 0.05 + Math.sin(p * 0.9 - j) * 0.03;
              const x = left + t * (right - left), y = y0 - (b * 0.95 + wig * env) * env * step * 8;
              if (p) ridge.lineTo(x, y); else ridge.moveTo(x, y);
            }
            const under = new Path2D(ridge);
            under.lineTo(right, h);
            under.lineTo(left, h);
            under.closePath();
            ctx.fillStyle = c.bg;
            ctx.fill(under);
            const near = j / rows;
            ctx.strokeStyle = front ? v.mix(c.accent, '#ffffff', a.kick * 0.6) : v.mix(c.bg, v.mix(c.text, c.accent, near * 0.6), 0.25 + near * 0.6);
            ctx.lineWidth = front ? 2.2 + a.kick * 2 : 1.3;
            ctx.stroke(ridge);
          }
        },
      };
    }],
    ['scope', 'Ring scope', 'The sound wave wrapped into a glowing ring that jumps on the kick', function () {
      // Ring scope: the sound wave itself, wrapped into a ring of light.
      let rot = 0;
      return {
        bloom: 1, punch: 0.5,
        draw(v) {
          const { ctx, w, h, audio: a, colors: c } = v;
          ctx.fillStyle = v.rgba(c.bg, 0.5); // a little of the last frame stays: light trails
          ctx.fillRect(0, 0, w, h);
          const cx = w / 2, cy = h / 2, R = Math.min(w, h) * (0.24 + a.kick * 0.035 + a.bass * 0.03), amp = Math.min(w, h) * (0.06 + a.level * 0.12);
          rot += v.dt * 0.25;
          const n = a.wave.length, wv = a.wave;
          const path = new Path2D();
          for (let i = 0; i <= n; i++) {
            const k = i % n, ang = rot + (i / n) * Math.PI * 2;
            const sm = (wv[(k + n - 2) % n] + 2 * wv[(k + n - 1) % n] + 3 * wv[k] + 2 * wv[(k + 1) % n] + wv[(k + 2) % n]) / 9; // smoothed
            const r = R + sm * amp * 1.6;
            const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
            if (i) path.lineTo(x, y); else path.moveTo(x, y);
          }
          ctx.lineJoin = 'round';
          ctx.strokeStyle = v.rgba(c.accent2, 0.5); ctx.lineWidth = 7; ctx.stroke(path);
          ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.stroke(path);
          ctx.strokeStyle = v.rgba('#ffffff', 0.85); ctx.lineWidth = 1.2; ctx.stroke(path);
          const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.8);
          core.addColorStop(0, v.rgba(c.accent, 0.18 + a.kick * 0.5));
          core.addColorStop(1, v.rgba(c.accent, 0));
          ctx.fillStyle = core;
          ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
        },
      };
    }],
    ['starburst', 'Starburst', 'Sparks blast out from the centre on every kick', function () {
      // Starburst: sparks blast out from the centre on every kick, leaving streaks of light.
      const sparks = [];
      return {
        bloom: 0.7, punch: 0.7,
        draw(v) {
          const { ctx, w, h, audio: a, colors: c } = v;
          ctx.fillStyle = v.rgba(c.bg, 0.45);
          ctx.fillRect(0, 0, w, h);
          const cx = w / 2, cy = h / 2, s = Math.min(w, h);
          const spawn = (count, speed) => {
            for (let i = 0; i < count; i++) {
              const ang = Math.random() * Math.PI * 2, sp = (0.2 + Math.random() * 0.8) * speed * s;
              sparks.push({ x: cx, y: cy, px: cx, py: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 1, col: Math.random() < 0.5 ? c.accent : c.accent2 });
            }
          };
          if (a.beat) spawn(Math.round(60 + a.kick * 160), 0.8 + a.kick * 1.1);
          if (Math.random() < a.treble * 1.5) spawn(1, 0.25);
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          for (let i = sparks.length - 1; i >= 0; i--) {
            const p = sparks[i];
            p.px = p.x; p.py = p.y;
            p.x += p.vx * v.dt; p.y += p.vy * v.dt;
            p.vx *= 1 - 2.2 * v.dt; p.vy *= 1 - 2.2 * v.dt;
            p.life -= v.dt * 1.5;
            if (p.life <= 0) { sparks.splice(i, 1); continue; }
            ctx.strokeStyle = v.rgba(p.col, p.life);
            ctx.lineWidth = 1 + p.life * 2.2;
            ctx.beginPath();
            ctx.moveTo(p.px - p.vx * v.dt * 1.5, p.py - p.vy * v.dt * 1.5);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }
          if (sparks.length > 2500) sparks.splice(0, sparks.length - 2500);
          const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, s * (0.03 + a.kick * 0.1 + a.bass * 0.02));
          core.addColorStop(0, v.rgba('#ffffff', 0.5 + a.kick * 0.45));
          core.addColorStop(0.35, v.rgba(c.accent, 0.6));
          core.addColorStop(1, v.rgba(c.accent, 0));
          ctx.fillStyle = core;
          ctx.fillRect(0, 0, w, h);
          ctx.globalCompositeOperation = 'source-over';
        },
      };
    }],
    ['aurora', 'Aurora waves', 'Silky ribbons of light that swell with the bass, mids and highs', function () {
      // Aurora waves: silky ribbons of light; the bass lifts the lowest, the highs the top one.
      let t = 0;
      return {
        bloom: 0.45, punch: 0.2,
        draw(v) {
          const { ctx, w, h, audio: a, colors: c } = v;
          t += v.dt * (0.3 + a.level * 0.8);
          const bg = ctx.createLinearGradient(0, 0, 0, h);
          bg.addColorStop(0, v.mix(c.bg, '#000000', 0.3));
          bg.addColorStop(1, v.mix(c.bg, c.accent, 0.08));
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
          ctx.globalCompositeOperation = 'lighter';
          const layers = [[a.bass + a.kick * 0.3, c.accent, 1.1], [a.mid, c.accent2, 1.7], [a.treble * 1.4, v.mix(c.accent, '#ffffff', 0.45), 2.6]];
          layers.forEach(([e, col, f], li) => {
            for (let k = 0; k < 3; k++) { // three thin layers per ribbon read as silk
              const g = ctx.createLinearGradient(0, h * 0.15, 0, h);
              g.addColorStop(0, v.rgba(col, 0));
              g.addColorStop(0.55, v.rgba(col, (0.035 + Math.min(1, e) * 0.12) * (1 - k * 0.25)));
              g.addColorStop(1, v.rgba(col, 0));
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.moveTo(0, h);
              for (let x = 0; x <= w + 1; x += w / 100) {
                const q = x / w;
                const y = h * (0.58 - li * 0.08 - k * 0.012) - Math.sin(q * Math.PI * f * 2 + t * (1 + li * 0.35) + k * 0.4) * h * (0.05 + Math.min(1, e) * 0.22) - Math.sin(q * 9 - t * 1.6) * h * 0.02;
                ctx.lineTo(x, y);
              }
              ctx.lineTo(w, h);
              ctx.closePath();
              ctx.fill();
            }
          });
          ctx.globalCompositeOperation = 'source-over';
        },
      };
    }],
    ['retro', 'Retro EQ', 'Lit blocks and peak lights, like an old hi-fi', function () {
      // Retro EQ: stacks of lit blocks with peak lights, like an old hi-fi.
      const cols = 32, rows = 20, peak = new Float32Array(cols), hold = new Float32Array(cols);
      return {
        bloom: 0.6, punch: 0.15,
        draw(v) {
          const { ctx, w, h, audio: a, colors: c } = v;
          ctx.fillStyle = c.bg;
          ctx.fillRect(0, 0, w, h);
          const pad = Math.min(w, h) * 0.1, cw = (w - pad * 2) / cols, rh = (h - pad * 2) / rows;
          for (let i = 0; i < cols; i++) {
            const lit = Math.round(Math.pow(a.bands[Math.floor((i / cols) * 60)], 1.2) * rows);
            if (lit >= peak[i]) { peak[i] = lit; hold[i] = 0.5; }
            else { hold[i] -= v.dt; if (hold[i] < 0) peak[i] = Math.max(0, peak[i] - v.dt * 14); }
            for (let r = 0; r < rows; r++) {
              const on = r < lit || r === Math.round(peak[i]) - 1;
              const k = r / (rows - 1);
              ctx.fillStyle = on ? (k > 0.82 ? '#ff4d5e' : k > 0.6 ? v.mix(c.accent2, '#ffd166', 0.5) : c.accent) : v.rgba(c.text, 0.05);
              ctx.fillRect(pad + i * cw + cw * 0.12, h - pad - (r + 1) * rh + rh * 0.15, cw * 0.76, rh * 0.7);
            }
          }
        },
      };
    }],
    ['orbit', 'Orbit', 'Rings of light that breathe with each part of the sound; kicks ripple outward', function () {
      // Orbit: rings of light; inner rings follow the bass, outer rings the highs. Kicks ripple outward.
      let rot = 0;
      const ripples = [];
      return {
        bloom: 0.9, punch: 0.45,
        draw(v) {
          const { ctx, w, h, audio: a, colors: c } = v;
          ctx.fillStyle = v.rgba(c.bg, 0.4);
          ctx.fillRect(0, 0, w, h);
          rot += v.dt * (0.15 + a.level * 0.7);
          const cx = w / 2, cy = h / 2, s = Math.min(w, h) * 0.46, rings = 9;
          if (a.beat) ripples.push({ r: s * 0.1, life: 1 });
          for (const q of ripples) {
            q.r += v.dt * s * 1.6; q.life -= v.dt * 1.4;
            ctx.strokeStyle = v.rgba(c.accent2, Math.max(0, q.life) * 0.6);
            ctx.lineWidth = 1 + q.life * 5;
            ctx.beginPath(); ctx.arc(cx, cy, q.r, 0, Math.PI * 2); ctx.stroke();
          }
          while (ripples.length && ripples[0].life <= 0) ripples.shift();
          ctx.globalCompositeOperation = 'lighter';
          for (let r = 0; r < rings; r++) {
            const lo = Math.floor((r / rings) * 56), b = Math.pow(a.bands[lo], 1.1);
            const rad = s * (0.12 + r * 0.1) * (1 + b * 0.12 + a.kick * 0.06 * (rings - r) / rings);
            const n = 18 + r * 8, col = v.mix(c.accent, c.accent2, r / (rings - 1)), dir = r % 2 ? 1 : -1;
            for (let i = 0; i < n; i++) {
              const ang = (i / n) * Math.PI * 2 + rot * dir * (1 + r * 0.12);
              const e = Math.pow(a.bands[Math.min(63, lo + Math.round(Math.abs(Math.sin(ang * 1.5 + r)) * 6))], 1.3); // each dot hears a slightly different band
              ctx.fillStyle = v.rgba(col, 0.25 + e * 0.75);
              ctx.beginPath();
              ctx.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 1 + e * 6 + a.kick * 1.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.globalCompositeOperation = 'source-over';
        },
      };
    }],
  ];
  const VIZ_BLANK = `// My visualizer
// draw(v) runs about 60 times a second. v.ctx is a 2D canvas; v.audio has the music.
// Anything you declare up here (outside draw) stays between frames.

return {
  draw(v) {
    const { ctx, w, h, audio, colors } = v;
    ctx.clearRect(0, 0, w, h);

    // A circle that grows with the bass and flashes on the beat
    const r = Math.min(w, h) * (0.12 + audio.bass * 0.25);
    ctx.fillStyle = audio.pulse > 0.5 ? colors.accent2 : colors.accent;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    ctx.fill();
  },
};
`;
  const VIZ_BLANK_3D = `// My 3D visualizer
// gl: true gives you WebGL: v.gl, plus helpers v.program, v.mesh, v.m4, v.clear, v.blend, v.rgb.
// Shaders are GLSL. Output premultiplied color: vec4(color * alpha, alpha).

// A cloud of 3000 points in a cube (made once, kept between frames)
const pos = [];
for (let i = 0; i < 3000; i++) pos.push(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
let prog, cloud;

return {
  gl: true, bloom: 0.8, punch: 0.4,
  draw(v) {
    const { audio, colors, m4 } = v;
    if (!prog) {
      prog = v.program(
        'attribute vec3 aPos; uniform mat4 uMvp; uniform float uSize;' +
        'void main() { gl_Position = uMvp * vec4(aPos, 1.0); gl_PointSize = uSize / gl_Position.w; }',
        'precision mediump float; uniform vec3 uColor;' +
        'void main() { float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(uColor * a, a); }');
      cloud = v.mesh({ aPos: [3, pos] }, { mode: 'points' });
    }
    // The camera circles; the cloud swells with the bass and jumps on the kick
    const eye = [Math.sin(v.t * 0.3) * 4, 1.5, Math.cos(v.t * 0.3) * 4];
    const mvp = m4.mul(m4.perspective(60, v.aspect), m4.mul(m4.lookAt(eye, [0, 0, 0]), m4.scale(1 + audio.bass * 0.4 + audio.kick * 0.25)));
    v.clear(colors.bg);
    v.blend('add'); v.depth(false);
    cloud.draw(prog, { uMvp: mvp, uSize: (14 + audio.kick * 20) * v.dpr, uColor: v.rgb(colors.accent) });
  },
};
`;
  /** The code of a built-in, as you would write it yourself. */
  function builtinSource(fn) {
    const s = fn.toString();
    const body = s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^\n+|\s+$/g, '');
    const lines = body.split('\n');
    const ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
    return lines.map((l) => l.slice(ind)).join('\n') + '\n';
  }
  function vizList() {
    const out = VIZ_BUILTIN.map(([id, name, desc, make]) => ({ id, name, desc: desc.replace(/^3D · /, ''), is3d: desc.startsWith('3D'), kind: 'builtin', make }));
    for (const x of myViz) out.push({ id: x.id, name: x.name, desc: 'Yours', kind: 'mine', code: x.code, rec: x });
    for (const [full, r] of Object.entries(S.community || {})) if (r.type === 'visualizer' && r.code && vizOk.has(full)) out.push({ id: 'c:' + full, name: r.name, desc: 'by ' + r.author, kind: 'community', code: r.code, rec: r });
    return out;
  }
  const vizById = (id) => vizList().find((d) => d.id === id) || null;

  /* ---------- turning code into a visualizer ---------- */
  const vizCompiled = new Map(); // code → { fn, err, waiting: [] }
  function vizFactory(def, cb) {
    if (def.make) return cb(def.make, '');
    const code = String(def.code || '');
    let e = vizCompiled.get(code);
    if (e && !e.waiting) return cb(e.fn, e.err);
    if (e) { e.waiting.push(cb); return; }
    e = { fn: null, err: '', waiting: [cb] };
    vizCompiled.set(code, e);
    const done = (fn, err) => { e.fn = fn; e.err = err; const w = e.waiting; e.waiting = null; w.forEach((f) => f(fn, err)); };
    try { done(new Function('"use strict";\n' + code), ''); }
    catch (err) {
      if (err instanceof SyntaxError) return done(null, 'Syntax error: ' + err.message);
      // This Spotify build blocks eval: load it as a script instead.
      const key = 'v' + Math.random().toString(36).slice(2);
      (window.__mxdifyViz ??= {})[key] = null;
      const url = URL.createObjectURL(new Blob([`window.__mxdifyViz[${JSON.stringify(key)}] = function () { "use strict";\n${code}\n};`], { type: 'text/javascript' }));
      const sc = h('script', { src: url });
      sc.onload = () => { URL.revokeObjectURL(url); sc.remove(); const fn = window.__mxdifyViz[key]; delete window.__mxdifyViz[key]; done(fn || null, fn ? '' : 'This code couldn’t start.'); };
      sc.onerror = () => { URL.revokeObjectURL(url); sc.remove(); done(null, 'This Spotify version doesn’t allow running code from the editor.'); };
      document.head.append(sc);
    }
  }

  /* ---------- 3D: one shared WebGL canvas for every 3D visualizer ----------
     A visualizer that returns { gl: true, draw(v) { … } } draws with WebGL. All of them share one hidden
     canvas: each draws into its corner of it and is copied onto its own canvas straight away. So a gallery
     full of 3D previews still uses a single graphics context, which is let go 10 s after the last one stops. */
  const G = { cv: null, gl: null, gen: 0, w: 0, h: 0, used: 0, passW: 0, passH: 0, over: 0 };
  function glShared(W, H) {
    if (!G.gl) {
      const cv = document.createElement('canvas');
      const o = { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, preserveDrawingBuffer: false, powerPreference: 'low-power' };
      let gl = null;
      try { gl = cv.getContext('webgl2', o) || cv.getContext('webgl', o); } catch {}
      if (!gl) return null;
      gl.getExtension('OES_element_index_uint');
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (G.cv === cv) glDrop(false); });
      G.cv = cv; G.gl = gl; G.gen++; G.w = G.h = 0;
    }
    if (W > G.w || H > G.h) { G.w = Math.max(W, G.w); G.h = Math.max(H, G.h); G.cv.width = G.w; G.cv.height = G.h; }
    G.passW = Math.max(G.passW, W); G.passH = Math.max(G.passH, H);
    G.used = performance.now();
    return G.gl;
  }
  /** After each pass of the loop: shrink the shared canvas again once nothing needs it that big (e.g. full screen closed). */
  function glAfterPass() {
    if (!G.gl || !G.passW) return;
    G.over = G.passW * G.passH < G.w * G.h * 0.5 ? G.over + 1 : 0;
    if (G.over > 90) { G.w = G.passW; G.h = G.passH; G.cv.width = G.w; G.cv.height = G.h; G.over = 0; }
    G.passW = G.passH = 0;
  }
  function glDrop(lose) {
    const g = G.gl, cv = G.cv;
    G.gl = null; G.cv = null; G.w = G.h = 0;
    if (lose && g) try { const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch {}
    if (cv) cv.width = cv.height = 1;
    for (const inst of vizInst) if (inst.glr) { inst.glr = null; if (inst.obj && inst.obj.gl) vizSet(inst, inst.def); }
  }
  function glIdleCheck() {
    if (G.gl && performance.now() - G.used > 9500) glDrop(true); // nothing drew in 3D for 10 s (closed, or only hidden)
  }
  /** Free what one visualizer made in the shared context (its shaders, buffers and textures). */
  function glFree(inst) {
    const r = inst.glr;
    inst.glr = null;
    if (!r || r.gen !== G.gen || !G.gl) return;
    const g = G.gl;
    try {
      r.progs.forEach((p) => g.deleteProgram(p.p));
      r.bufs.forEach((b) => g.deleteBuffer(b));
      r.texs.forEach((t) => g.deleteTexture(t));
    } catch {}
  }
  function glSetU(g, u, val, unit) {
    switch (u.type) {
      case g.FLOAT: if (typeof val === 'number') g.uniform1f(u.loc, val); else g.uniform1fv(u.loc, val.length > u.size ? val.slice(0, u.size) : val); break;
      case g.FLOAT_VEC2: g.uniform2fv(u.loc, val); break;
      case g.FLOAT_VEC3: g.uniform3fv(u.loc, val); break;
      case g.FLOAT_VEC4: g.uniform4fv(u.loc, val); break;
      case g.FLOAT_MAT3: g.uniformMatrix3fv(u.loc, false, val); break;
      case g.FLOAT_MAT4: g.uniformMatrix4fv(u.loc, false, val); break;
      case g.SAMPLER_2D: g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, val || null); g.uniform1i(u.loc, unit); return unit + 1;
      default: if (typeof val === 'number' || typeof val === 'boolean') g.uniform1i(u.loc, +val | 0); else g.uniform1iv(u.loc, val);
    }
    return unit;
  }
  /** 4×4 matrices (column-major, like WebGL wants). */
  const M4 = {
    identity: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
    perspective(fovDeg, aspect, near = 0.1, far = 200) {
      const f = 1 / Math.tan((fovDeg * Math.PI) / 360), nf = 1 / (near - far);
      return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
    },
    lookAt(eye, target = [0, 0, 0], up = [0, 1, 0]) {
      let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
      let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
      let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
      l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
        -(xx * eye[0] + xy * eye[1] + xz * eye[2]), -(yx * eye[0] + yy * eye[1] + yz * eye[2]), -(zx * eye[0] + zy * eye[1] + zz * eye[2]), 1]);
    },
    mul(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      return o;
    },
    translate: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
    scale: (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]),
    rotateX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
    rotateY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
    rotateZ(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  };
  /** The 3D helpers a { gl: true } visualizer gets on v. */
  function glApi(inst) {
    const R = () => inst.glr, gl = () => G.gl;
    const rgb = (hex) => hexToRgb(String(hex || '#000000')).map((x) => x / 255);
    const api = {
      m4: M4,
      rgb,
      clear(hex, alpha = 1) { const g = gl(), c = rgb(hex); g.clearColor(c[0] * alpha, c[1] * alpha, c[2] * alpha, alpha); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); },
      blend(mode) {
        const g = gl();
        if (!mode || mode === 'off') return g.disable(g.BLEND);
        g.enable(g.BLEND);
        if (mode === 'add') g.blendFunc(g.ONE, g.ONE); else g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      },
      depth(test = true, write = true) { const g = gl(); if (test) g.enable(g.DEPTH_TEST); else g.disable(g.DEPTH_TEST); g.depthMask(!!write); },
      program(vs, fs) {
        // Vertex shaders are highp by default; a mediump fragment shader then can't share uniforms with it.
        // Use highp in the fragment shader too where the graphics card has it (every desktop does).
        fs = String(fs).replace(/precision\s+mediump\s+float\s*;/, '\n#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n');
        const key = vs + '\u0000' + fs, r = R();
        if (r.progs.has(key)) return r.progs.get(key);
        const g = gl();
        const sh = (type, src) => {
          const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s);
          if (!g.getShaderParameter(s, g.COMPILE_STATUS)) { const m = String(g.getShaderInfoLog(s) || '').trim().split('\n')[0]; g.deleteShader(s); throw new Error((type === g.VERTEX_SHADER ? 'Vertex' : 'Fragment') + ' shader: ' + m); }
          return s;
        };
        const p = g.createProgram(), vsh = sh(g.VERTEX_SHADER, vs), fsh = sh(g.FRAGMENT_SHADER, fs);
        g.attachShader(p, vsh); g.attachShader(p, fsh); g.linkProgram(p); g.deleteShader(vsh); g.deleteShader(fsh);
        if (!g.getProgramParameter(p, g.LINK_STATUS)) { const m = g.getProgramInfoLog(p); g.deleteProgram(p); throw new Error('Shader link: ' + m); }
        const uni = {}, att = {};
        for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const u = g.getActiveUniform(p, i); uni[u.name.replace(/\[0\]$/, '')] = { loc: g.getUniformLocation(p, u.name), type: u.type, size: u.size }; }
        for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_ATTRIBUTES); i < n; i++) { const x = g.getActiveAttrib(p, i); att[x.name] = g.getAttribLocation(p, x.name); }
        const prog = { p, uni, att, use(values) { g.useProgram(p); let unit = 0; if (values) for (const k in values) if (uni[k]) unit = glSetU(g, uni[k], values[k], unit); return prog; } };
        r.progs.set(key, prog);
        return prog;
      },
      mesh(attrs, opts = {}) {
        const g = gl(), r = R();
        const MODES = { points: g.POINTS, lines: g.LINES, lineStrip: g.LINE_STRIP, triangles: g.TRIANGLES, strip: g.TRIANGLE_STRIP };
        const bufs = {};
        let count = 0, ib = null, icount = 0, itype = 0;
        const f32 = (d) => (d instanceof Float32Array ? d : new Float32Array(d));
        for (const k in attrs) {
          const [size, data] = attrs[k], arr = f32(data), b = { buf: g.createBuffer(), size, n: arr.length / size };
          r.bufs.add(b.buf);
          g.bindBuffer(g.ARRAY_BUFFER, b.buf); g.bufferData(g.ARRAY_BUFFER, arr, opts.dynamic ? g.DYNAMIC_DRAW : g.STATIC_DRAW);
          bufs[k] = b; count = count || b.n;
        }
        if (opts.index) {
          const d = opts.index, arr = d instanceof Uint16Array || d instanceof Uint32Array ? d : count > 65535 ? new Uint32Array(d) : new Uint16Array(d);
          ib = g.createBuffer(); r.bufs.add(ib);
          g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, arr, g.STATIC_DRAW);
          icount = arr.length; itype = arr instanceof Uint32Array ? g.UNSIGNED_INT : g.UNSIGNED_SHORT;
        }
        const m = {
          get count() { return count; },
          /** Replace one attribute's numbers (same length is fastest). */
          set(name, data) {
            const b = bufs[name]; if (!b) return m;
            const arr = f32(data);
            g.bindBuffer(g.ARRAY_BUFFER, b.buf);
            if (arr.length === b.n * b.size) g.bufferSubData(g.ARRAY_BUFFER, 0, arr);
            else { g.bufferData(g.ARRAY_BUFFER, arr, g.DYNAMIC_DRAW); b.n = arr.length / b.size; if (name === Object.keys(bufs)[0]) count = b.n; }
            return m;
          },
          /** Draw with a program and its uniforms. A mode other than the mesh's own draws the plain vertices (no index). */
          draw(prog, values, mode) {
            prog.use(values);
            const on = [];
            for (const k in bufs) {
              const loc = prog.att[k];
              if (loc == null || loc < 0) continue;
              g.bindBuffer(g.ARRAY_BUFFER, bufs[k].buf); g.enableVertexAttribArray(loc);
              g.vertexAttribPointer(loc, bufs[k].size, g.FLOAT, false, 0, 0); on.push(loc);
            }
            const own = !mode || mode === (opts.mode || 'triangles');
            const md = MODES[mode || opts.mode || 'triangles'];
            if (ib && own) { g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.drawElements(md, icount, itype, 0); }
            else g.drawArrays(md, 0, count);
            for (const l of on) g.disableVertexAttribArray(l);
            return m;
          },
        };
        return m;
      },
      /** A texture from an image or canvas (e.g. v.cover). Kept until the picture changes. */
      texture(src) {
        if (!src) return null;
        const r = R(), g = gl();
        let t = r.texs.get(src);
        if (t) return t;
        t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
        g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        try { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); } catch { g.deleteTexture(t); return null; }
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
        if (r.texs.size >= 4) { const [k, old] = r.texs.entries().next().value; g.deleteTexture(old); r.texs.delete(k); }
        r.texs.set(src, t);
        return t;
      },
    };
    return api;
  }
  /** Draw one frame of one visualizer onto its canvas: 2D straight on, 3D via the shared WebGL canvas. */
  function vizFrame(inst, v, a, W, H, dpr) {
    const o = inst.obj, ctx = inst.ctx;
    const fancy = inst.where === 'full' || inst.where === 'background';
    const z = fancy ? 1 + Math.max(0, Math.min(1, +o.punch || 0)) * a.kick * 0.05 : 1; // beat punch: a small zoom on the kick
    if (o.gl) {
      const gl = glShared(W, H);
      if (!gl) throw new Error('3D needs WebGL, which is turned off here.');
      if (!inst.glr || inst.glr.gen !== G.gen) inst.glr = { gen: G.gen, progs: new Map(), bufs: new Set(), texs: new Map() };
      if (!inst.glApi) inst.glApi = glApi(inst);
      Object.assign(v, inst.glApi);
      v.gl = gl; v.aspect = W / H;
      gl.viewport(0, 0, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      o.draw(v);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(G.cv, 0, G.h - H, W, H, (W - W * z) / 2, (H - H * z) / 2, W * z, H * z); // same task as the drawing, so it's still there
      ctx.globalCompositeOperation = 'source-over';
      if (typeof o.overlay === 'function') { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); o.overlay(v); }
    } else {
      ctx.setTransform(dpr * z, 0, 0, dpr * z, (W - W * z) / 2, (H - H * z) / 2);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0; ctx.filter = 'none';
      o.draw(v);
    }
    if (fancy && o.bloom > 0) vizBloom(inst, a, W, H); else if (inst.bloomCv) inst.bloomCv.style.display = 'none';
  }

  /* ---------- running visualizers: one loop for all of them ---------- */
  const vizInst = new Set();
  let vizRaf = 0;
  const vizCover = { url: '', img: null };
  function vizCoverTick() {
    const url = hiRes(state.track.cover);
    if (url === vizCover.url) return;
    vizCover.url = url; vizCover.img = null;
    if (url) loadImg(url).then((im) => { if (vizCover.url === url) vizCover.img = im; });
  }
  const vizRgba = (hex, a) => { const [r, g, b] = hexToRgb(String(hex || '#000000')); return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, +a || 0))})`; };
  function vizColors() {
    const p = lastPalette || resolvePalette();
    return { accent: p.accent, accent2: p.accent2 || p.accent, bg: p.bg, text: p.text, sub: p.subtext };
  }
  /** Gallery previews only draw while they're on screen. */
  let vizIO = null;
  function vizSeen() {
    return vizIO || (vizIO = new IntersectionObserver((es) => {
      for (const e of es) for (const inst of vizInst) if (inst.canvas === e.target) inst.away = !e.isIntersecting;
    }));
  }
  /** Mount a visualizer on a canvas. where: 'full' | 'background' | 'card' | 'mini' | 'studio'. */
  function vizMount(canvas, def, where, opts = {}) {
    if (where === 'card') vizSeen().observe(canvas);
    const inst = { canvas, ctx: canvas.getContext('2d'), where, def: null, obj: null, err: '', t: 0, last: 0, born: performance.now(), seen: false, fps: opts.fps || 60, onError: opts.onError || null, onLog: opts.onLog || null, v: null, gen: 0 };
    vizInst.add(inst);
    audioUse(true);
    vizSet(inst, def);
    if (!vizRaf) vizRaf = requestAnimationFrame(vizLoop);
    return inst;
  }
  function vizSet(inst, def) {
    glFree(inst);
    inst.def = def; inst.obj = null; inst.err = ''; inst.t = 0;
    if (inst.bloomCv) inst.bloomCv.style.display = 'none';
    const gen = ++inst.gen;
    if (!def) { inst.err = 'This visualizer is gone.'; return; }
    vizFactory(def, (fn, err) => {
      if (gen !== inst.gen) return;
      if (!fn) return vizFail(inst, err || 'This code couldn’t start.');
      try {
        const obj = fn();
        if (!obj || typeof obj.draw !== 'function') return vizFail(inst, 'The code should end with: return { draw(v) { … } };');
        inst.obj = obj;
        inst.ctx.setTransform(1, 0, 0, 1, 0, 0); inst.ctx.clearRect(0, 0, inst.canvas.width, inst.canvas.height);
      } catch (e) { vizFail(inst, e); }
    });
  }
  function vizFail(inst, e) {
    inst.obj = null;
    if (inst.bloomCv) inst.bloomCv.style.display = 'none';
    inst.err = typeof e === 'string' ? e : (e && e.message) || String(e);
    if (inst.onError) inst.onError(inst.err);
    const { ctx, canvas } = inst;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  function vizUnmount(inst) {
    if (!inst || !vizInst.has(inst)) return;
    vizInst.delete(inst);
    audioUse(false);
    if (inst.obj && typeof inst.obj.stop === 'function') try { inst.obj.stop(); } catch {}
    if (inst.glr) setTimeout(glIdleCheck, 10000); // let the shared 3D canvas go once nothing uses it
    vizRelease(inst);
  }
  function vizLoop(now) {
    vizRaf = vizInst.size ? requestAnimationFrame(vizLoop) : 0;
    if (document.hidden) return;
    const a = audioTick(now);
    vizCoverTick();
    const colors = vizColors();
    for (const inst of vizInst) {
      const cv = inst.canvas;
      if (!cv.isConnected) { if (inst.seen || now - inst.born > 3000) vizUnmount(inst); continue; } // mounted just before it was added to the page
      inst.seen = true;
      if (!inst.obj) continue;
      if (inst.last && now - inst.last < 1000 / inst.fps - 2) continue;
      if (inst.where === 'card' || inst.where === 'mini') {
        if (inst.away) continue; // scrolled out of view
        if (cv.checkVisibility && !cv.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) { inst.last = now; continue; } // e.g. the panel is closed
      }
      const dt = Math.min(0.1, inst.last ? (now - inst.last) / 1000 : 1 / 60);
      inst.last = now;
      const w = cv.clientWidth, hh = cv.clientHeight;
      if (!w || !hh) continue;
      const dpr = Math.min(window.devicePixelRatio || 1, inst.obj.gl
        ? (inst.where === 'full' ? 1.5 : inst.where === 'background' ? 1 : 1.25) // 3D: smooth already, and it keeps the shared canvas small
        : (inst.where === 'full' ? 2 : inst.where === 'background' ? 1.25 : 1.5));
      const W = Math.round(w * dpr), H = Math.round(hh * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      inst.t += dt;
      const v = inst.v || (inst.v = { rgba: vizRgba, mix: (x, y, k) => mix(x, y, Math.max(0, Math.min(1, +k || 0))), log: (...args) => inst.onLog && inst.onLog(args.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ')) });
      Object.assign(v, { ctx: inst.ctx, canvas: cv, w, h: hh, dpr, t: inst.t, dt, audio: a, colors, cover: vizCover.img, track: { title: state.track.title, artist: state.track.artist }, playing: a.playing, where: inst.where });
      try { vizFrame(inst, v, a, W, H, dpr); }
      catch (e) { vizFail(inst, e); }
    }
    glAfterPass();
    if (G.gl && now - G.used > 10000) glDrop(true);
  }
  /** Soft glow: a quarter-size blurred copy of the bright parts, on a small canvas stretched over the real
      one and blended with 'plus-lighter'. Kept separate so the glow never piles up in trails, and at 1/16
      of the pixels it costs next to no memory. */
  function vizBloom(inst, a, W, H) {
    const cv = inst.canvas, bloom = Math.max(0, Math.min(1.5, +inst.obj.bloom || 0));
    let b = inst.bloomCv;
    if (!b || !b.isConnected || b.previousElementSibling !== cv) {
      if (b) b.remove();
      b = inst.bloomCv = document.createElement('canvas');
      b.setAttribute('aria-hidden', 'true');
      inst.bctx = b.getContext('2d');
      cv.after(b);
    }
    const fixed = cv.style.position === 'fixed' || getComputedStyle(cv).position === 'fixed';
    Object.assign(b.style, fixed
      ? { position: 'fixed', inset: '0', width: '100vw', height: '100vh', zIndex: cv.style.zIndex || getComputedStyle(cv).zIndex }
      : { position: 'absolute', left: cv.offsetLeft + 'px', top: cv.offsetTop + 'px', width: cv.offsetWidth + 'px', height: cv.offsetHeight + 'px', zIndex: '' });
    b.style.pointerEvents = 'none'; b.style.mixBlendMode = 'plus-lighter'; b.style.filter = cv.style.filter || '';
    b.style.display = 'block'; b.style.borderRadius = getComputedStyle(cv).borderRadius;
    const bw = Math.max(2, Math.round(W / 4)), bh = Math.max(2, Math.round(H / 4));
    if (b.width !== bw || b.height !== bh) { b.width = bw; b.height = bh; }
    const bx = inst.bctx;
    bx.globalCompositeOperation = 'copy';
    bx.globalAlpha = Math.min(1, bloom * (0.7 + a.kick * 0.5));
    bx.filter = 'blur(5px) contrast(1.7) brightness(.95)'; // keeps only the bright parts, softly
    bx.drawImage(cv, 0, 0, bw, bh);
    bx.filter = 'none'; bx.globalAlpha = 1;
  }
  /** Let go of a visualizer's pixels as soon as it stops (the browser would otherwise keep them until it gets round to it). */
  function vizRelease(inst) {
    glFree(inst);
    if (vizIO && inst.where === 'card') vizIO.unobserve(inst.canvas);
    if (inst.bloomCv) { inst.bloomCv.width = inst.bloomCv.height = 0; inst.bloomCv.remove(); inst.bloomCv = inst.bctx = null; }
    if (inst.canvas) { try { inst.ctx.setTransform(1, 0, 0, 1, 0, 0); } catch {} inst.canvas.width = inst.canvas.height = 0; }
    inst.v = null; inst.obj = null;
  }

  /* ---------- full-screen view ---------- */
  const VZ_CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.vz { position: fixed; inset: 0; z-index: 2147483340; background: var(--p-bg, #08080b); color: #fff; font-family: var(--p-font); opacity: 0; pointer-events: none; transition: opacity .35s; }
.vz.open { opacity: 1; pointer-events: auto; -webkit-app-region: no-drag; }
.vz.oswin .top { padding-top: 46px; }
.vz.idle { cursor: none; }
canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.ui { transition: opacity .35s; }
.vz.idle .ui { opacity: 0; }
.top { position: absolute; top: 0; left: 0; right: 0; display: flex; align-items: center; gap: 10px; padding: 18px 22px; background: linear-gradient(rgba(0,0,0,.45), transparent); }
.top .ttl { font-weight: 800; font-size: 15px; letter-spacing: -.01em; }
.picker { display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; flex: 1; min-width: 0; padding: 2px; }
.picker::-webkit-scrollbar { display: none; }
button { font: 650 13px var(--p-font); border: 0; cursor: pointer; color: #fff; background: rgba(255,255,255,.1); height: 34px; padding: 0 14px; border-radius: 99px; white-space: nowrap; display: inline-flex; align-items: center; gap: 7px; }
button:hover { background: rgba(255,255,255,.2); }
button.on { background: #fff; color: #000; }
button svg { width: 17px; height: 17px; }
.close { width: 34px; padding: 0; justify-content: center; }
button .d3 { font: 800 9.5px var(--p-font); letter-spacing: .04em; padding: 2px 5px; border-radius: 5px; background: rgba(255,255,255,.16); }
button.on .d3 { background: rgba(0,0,0,.12); }
.meta { position: absolute; left: 24px; bottom: 22px; display: flex; gap: 14px; align-items: center; max-width: 46vw; }
.meta img { width: 58px; height: 58px; border-radius: 10px; object-fit: cover; box-shadow: 0 10px 30px rgba(0,0,0,.5); }
.meta b { display: block; font-size: 17px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.meta span { display: block; font-size: 13px; opacity: .7; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ctrl { position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%); display: flex; gap: 10px; align-items: center; }
.ctrl .pp { width: 50px; height: 50px; padding: 0; justify-content: center; background: #fff; color: #000; }
.ctrl .sk { width: 40px; height: 40px; padding: 0; justify-content: center; }
.st { position: absolute; right: 24px; bottom: 30px; font-size: 12.5px; display: flex; align-items: center; gap: 8px; background: rgba(0,0,0,.35); padding: 7px 12px; border-radius: 99px; max-width: 34vw; }
.st i { width: 8px; height: 8px; border-radius: 50%; background: #9aa0a6; flex: none; }
.st.live i { background: #3ddc84; box-shadow: 0 0 10px #3ddc84; }
.err { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; padding: 40px; pointer-events: none; }
.err div { max-width: 560px; background: rgba(0,0,0,.6); padding: 18px 22px; border-radius: 14px; font-size: 14px; line-height: 1.5; pointer-events: auto; }
.err b { display: block; font-size: 17px; margin-bottom: 6px; }
`;
  const vz = { host: null, el: {}, open: false, inst: null, idleT: 0, id: '' };
  function buildViz() {
    vz.host = h('div', { id: 'prism-viz' });
    const sr = vz.host.attachShadow({ mode: 'open' });
    sr.append(h('style', null, VZ_CSS));
    const E = vz.el;
    E.canvas = h('canvas');
    E.picker = h('div', { class: 'picker', role: 'toolbar', 'aria-label': 'Visualizers' });
    E.art = h('img', { alt: '' }); E.title = h('b'); E.artist = h('span');
    E.pp = h('button', { class: 'pp', 'aria-label': 'Play/Pause', onClick: () => control('play') });
    E.st = h('div', { class: 'st', title: '' }, h('i'), h('span'));
    E.err = h('div', { class: 'err', style: { display: 'none' } });
    E.root = h('div', { class: 'vz' + (IS_WIN_APP ? ' oswin' : ''), role: 'dialog', 'aria-label': 'Visualizer' },
      E.canvas, E.err,
      h('div', { class: 'ui' },
        h('div', { class: 'top' },
          h('span', { class: 'ttl' }, 'Visualizer'), E.picker,
          h('button', { title: 'Make your own version of this one', onClick: () => { const d = vizById(vz.id); closeViz(); vizRemix(d); } }, icon('create'), 'Remix'),
          h('button', { title: 'Use it behind Spotify', onClick: () => { setPath('background.type', 'visualizer'); setPath('background.vizId', vz.id); toast('Showing it behind Spotify'); } }, icon('background'), 'Wallpaper'),
          h('button', { class: 'close', title: 'Close (Esc)', 'aria-label': 'Close', html: ICONS.close, onClick: () => closeViz() })),
        h('div', { class: 'meta' }, E.art, h('div', { style: { minWidth: '0' } }, E.title, E.artist)),
        h('div', { class: 'ctrl' },
          h('button', { class: 'sk', 'aria-label': 'Previous', html: ICONS.prev, onClick: () => control('prev') }), E.pp,
          h('button', { class: 'sk', 'aria-label': 'Next', html: ICONS.next, onClick: () => control('next') })),
        E.st));
    const wake = () => { E.root.classList.remove('idle'); clearTimeout(vz.idleT); vz.idleT = setTimeout(() => E.root.classList.add('idle'), 2600); };
    E.root.addEventListener('mousemove', wake);
    E.root.addEventListener('click', wake);
    E.root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { vizStep(e.key === 'ArrowRight' ? 1 : -1); e.preventDefault(); e.stopPropagation(); }
    });
    sr.append(E.root);
    document.body.appendChild(vz.host);
    if (lastPalette) paintUiVars(lastPalette);
  }
  function vizPaintPicker() {
    const E = vz.el;
    E.picker.replaceChildren(...vizList().map((d) => h('button', { class: d.id === vz.id ? 'on' : '', title: d.desc, onClick: () => showVizIn(d.id) }, d.name, d.is3d && h('small', { class: 'd3' }, '3D'))));
    const on = E.picker.querySelector('.on');
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function showVizIn(id) {
    const d = vizById(id) || vizById('halo');
    vz.id = d.id; S.viz.id = d.id; save();
    vz.el.err.style.display = 'none';
    if (vz.inst) vizSet(vz.inst, d);
    vizPaintPicker();
  }
  function vizStep(dir) {
    const L = vizList(), i = L.findIndex((d) => d.id === vz.id);
    showVizIn(L[(i + dir + L.length) % L.length].id);
  }
  function openViz(id) {
    if (!vz.host) buildViz();
    vz.open = true;
    scene.covered = true;
    setTimeout(() => { if (vz.open && scene.r) { sceneStop(); scene.parked = true; } }, 450); // after the fade-in
    vz.id = (vizById(id || S.viz.id) || vizById('halo')).id;
    vz.el.root.classList.add('open');
    vz.el.root.classList.remove('idle');
    vz.el.err.style.display = 'none';
    if (!vz.inst) vz.inst = vizMount(vz.el.canvas, vizById(vz.id), 'full', { onError: (msg) => { vz.el.err.replaceChildren(h('div', null, h('b', null, 'This visualizer stopped'), msg, h('div', { style: { marginTop: '12px' } }, h('button', { onClick: () => { const d = vizById(vz.id); closeViz(); vizEdit(d); } }, 'Open it in the editor')))); vz.el.err.style.display = ''; } });
    else showVizIn(vz.id);
    vizPaintPicker();
    updateVizMeta(readNowPlaying());
    vz.el.root.tabIndex = -1; vz.el.root.focus();
    clearTimeout(vz.idleT); vz.idleT = setTimeout(() => vz.el.root.classList.add('idle'), 3200);
  }
  function closeViz() {
    vz.open = false;
    scene.covered = false;
    if (scene.parked) { scene.parked = false; applyBackdrop(); }
    if (vz.el.root) vz.el.root.classList.remove('open');
    if (vz.inst) { vizUnmount(vz.inst); vz.inst = null; }
  }
  function updateVizMeta(np) {
    if (!vz.open) return;
    const E = vz.el, art = hiRes(np.cover);
    if (art && E.art.src !== art) E.art.src = art;
    E.art.style.display = art ? '' : 'none';
    E.title.textContent = np.title || 'Nothing playing';
    E.artist.textContent = np.artist || '';
    E.pp.innerHTML = np.playing ? ICONS.pause : ICONS.play;
    const st = audioStatus();
    E.st.classList.toggle('live', st.live);
    E.st.lastChild.textContent = st.short;
    E.st.title = st.long;
  }

  /* ---------- behind Spotify (Background → Visualizer) ---------- */
  const vzBg = { inst: null };
  function vizBgStart() {
    const B = S.background;
    let cv = document.getElementById('prism-vizbg');
    if (!cv) {
      cv = h('canvas', { id: 'prism-vizbg', 'aria-hidden': 'true' });
      Object.assign(cv.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', zIndex: '-1', pointerEvents: 'none', display: 'block' });
      document.body.prepend(cv);
    }
    cv.style.filter = `brightness(${(100 - B.dim) / 100}) saturate(${B.saturate / 100})${B.blur > 0 ? ` blur(${Math.min(B.blur, 40)}px)` : ''}`;
    const d = vizById(B.vizId) || vizById('aurora');
    if (!vzBg.inst || !vzBg.inst.canvas.isConnected) vzBg.inst = vizMount(cv, d, 'background', { fps: 60 });
    else if (!vzBg.inst.def || vzBg.inst.def.id !== d.id || vzBg.inst.def.code !== d.code) vizSet(vzBg.inst, d);
  }
  function vizBgStop() {
    if (vzBg.inst) { vizUnmount(vzBg.inst); vzBg.inst = null; }
    const cv = document.getElementById('prism-vizbg');
    if (cv) cv.remove();
  }

  /* ---------- the player-bar button, with tiny live bars ---------- */
  let vizBtn = null, vizBtnInst = null;
  function ensureVizButton() {
    if (!S.viz.button) { if (vizBtn) { vizBtn.remove(); if (vizBtnInst) { vizUnmount(vizBtnInst); vizBtnInst = null; } } return; }
    if (vizBtn && vizBtn.isConnected) { vizMiniSync(); return; }
    const anchor = (lyrBtn && lyrBtn.isConnected && lyrBtn) || $first('[data-testid="lyrics-button"]', '.Root__now-playing-bar button[aria-label="Lyrics"]', '[data-testid="control-button-queue"]');
    if (!anchor || !anchor.parentElement) return;
    if (!vizBtn) {
      vizBtn = document.createElement('button');
      vizBtn.id = 'prism-vizbtn'; vizBtn.type = 'button';
      vizBtn.title = `Visualizer (${MOD}V)`; vizBtn.setAttribute('aria-label', 'Visualizer');
      vizBtn.innerHTML = ICONS.viz + '<canvas></canvas>';
      vizBtn.addEventListener('click', (e) => { e.stopPropagation(); vz.open ? closeViz() : openViz(); });
    }
    anchor.parentElement.insertBefore(vizBtn, anchor);
    vizMiniSync();
  }
  function vizMiniSync() {
    const on = S.viz.mini && !!state.track.playing;
    vizBtn.classList.toggle('mini', on);
    if (on && !vizBtnInst) vizBtnInst = vizMount(vizBtn.querySelector('canvas'), vizById('bars'), 'mini', { fps: 30 });
    if (!on && vizBtnInst) { vizUnmount(vizBtnInst); vizBtnInst = null; }
  }

  /* ---------- Visualizer page + your own visualizers ---------- */
  let vizEditing = null;
  function newMyViz(name, code) {
    const x = { id: 'mv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: String(name || 'My visualizer').slice(0, 60), code: code || VIZ_BLANK, at: Date.now() };
    myViz.unshift(x); saveMyViz();
    return x;
  }
  function vizRemix(d) {
    if (!d) return;
    const x = newMyViz(d.kind === 'mine' ? d.name + ' copy' : d.name + ' remix', d.make ? builtinSource(d.make) : d.code);
    vizEdit({ kind: 'mine', rec: x });
    toast('Your own copy — change anything you like');
  }
  function vizEdit(d) {
    if (!d) return;
    if (d.kind !== 'mine') return vizRemix(d);
    vizEditing = d.rec;
    togglePanel(true); activeTab = 'visualizer'; renderNav(); renderTab(true);
  }
  function useVizWallpaper(d) {
    setPath('background.type', 'visualizer'); setPath('background.vizId', d.id);
    toast(d.name + ' is behind Spotify now');
  }
  function vizCard(d) {
    const cv = h('canvas', { class: 'vzc' });
    vizMount(cv, d, 'card', { fps: 30 });
    const full = () => { togglePanel(false); openViz(d.id); };
    const bgOn = S.background.type === 'visualizer' && S.background.vizId === d.id;
    return h('div', { class: 'vzcard' + (S.viz.id === d.id ? ' on' : '') },
      h('button', { class: 'vzshot', title: 'Open full screen', 'aria-label': 'Open ' + d.name + ' full screen', onClick: full }, cv),
      h('div', { class: 'vzbody' },
        h('div', { class: 'vzname' }, h('span', null, d.name), d.is3d && h('span', { class: 'chip-type t-3d' }, '3D'), d.kind === 'community' && h('span', { class: 'chip-type t-visualizer' }, 'community'), d.kind === 'mine' && h('span', { class: 'chip-type' }, 'yours')),
        h('div', { class: 'vzdesc' }, d.desc),
        h('div', { class: 'vzbtns' },
          h('button', { class: 'btn primary sm', onClick: full }, 'Full screen'),
          h('button', { class: 'btn sm' + (bgOn ? ' on' : ''), title: 'Show it behind Spotify', onClick: () => { useVizWallpaper(d); renderTab(); } }, bgOn ? 'Wallpaper ✓' : 'Wallpaper'),
          h('button', { class: 'btn sm', onClick: () => (d.kind === 'mine' ? vizEdit(d) : vizRemix(d)) }, d.kind === 'mine' ? 'Edit' : 'Remix'),
          d.kind === 'community' && h('button', { class: 'btn sm', onClick: () => { const full2 = d.id.slice(2); removeItem(full2); } }, 'Remove'))));
  }
  function vizStatusCard() {
    const st = audioStatus();
    const box = h('div', { class: 'vzstat' + (st.live ? ' live' : '') }, h('i'), h('div', null, h('b', null, st.short), h('p', null, st.long)));
    // keep it current while the page is open
    const t = setInterval(() => {
      if (!box.isConnected) return clearInterval(t);
      const s2 = audioStatus();
      box.classList.toggle('live', s2.live); box.querySelector('b').textContent = s2.short; box.querySelector('p').textContent = s2.long;
    }, 700);
    return card(box);
  }
  function tabVisualizer() {
    if (vizEditing && !myViz.includes(vizEditing)) vizEditing = null;
    return vizEditing ? vizEditor(vizEditing) : vizGallery();
  }
  function vizGallery() {
    const L = vizList();
    const mine = L.filter((d) => d.kind === 'mine'), comm = L.filter((d) => d.kind === 'community');
    const bgOn = S.background.type === 'visualizer';
    return [
      pageHead('Visualizer', 'Visuals that move with your music. Open one full screen, put one behind Spotify, or make your own.',
        h('button', { class: 'btn primary', onClick: () => vizEdit({ kind: 'mine', rec: newMyViz() }) }, icon('create', 'ic sm'), 'Make your own')),
      vizStatusCard(),
      h('h3', null, 'Built in'),
      h('div', { class: 'vzgrid' }, L.filter((d) => d.kind === 'builtin').map(vizCard)),
      h('h3', null, 'Yours'),
      mine.length ? h('div', { class: 'vzgrid' }, mine.map(vizCard))
        : card(row('Make one in a few lines', 'Start from a blank canvas or remix any built-in visualizer. You see it move while you type.', h('button', { class: 'btn', onClick: () => vizEdit({ kind: 'mine', rec: newMyViz() }) }, 'Start'))),
      h('h3', null, 'From the community'),
      comm.length ? h('div', { class: 'vzgrid' }, comm.map(vizCard)) : null,
      card(row(comm.length ? 'Find more' : 'Visualizers other people made', 'Browse and install them from Community. Share yours from the editor.', h('button', { class: 'btn', onClick: () => { gal.type = 'visualizer'; activeTab = 'community'; renderNav(); renderTab(true); } }, 'Browse'))),
      h('h3', null, 'Settings'),
      card(
        row('Sensitivity', 'Turn it up for quiet music, down if everything hits the top.', range('viz.sens', 50, 200, 5, '%')),
        row('Button in the player bar', `Opens the visualizer. Shortcut: ${MOD}V.`, sw(() => S.viz.button, (v) => { setPath('viz.button', v); ensureVizButton(); })),
        row('Tiny live bars in that button', 'The button dances while music plays.', sw(() => S.viz.mini, (v) => { setPath('viz.mini', v); ensureVizButton(); })),
        row('Behind Spotify', bgOn ? 'Showing ' + ((vizById(S.background.vizId) || {}).name || 'a visualizer') + ' as the wallpaper.' : 'Pick “Wallpaper” on any visualizer.',
          bgOn ? h('button', { class: 'btn', onClick: () => { setPath('background.type', 'none'); renderTab(); } }, 'Turn off') : null)),
    ];
  }

  /* ---------- the editor ---------- */
  function vizApiRef() {
    const L = [
      ['return { draw(v) { … } }', 'Your code ends by returning an object with draw(). Variables above it keep their values between frames.'],
      ['v.ctx, v.w, v.h', 'A 2D canvas context, sized in CSS pixels (already scaled for sharp screens).'],
      ['v.audio.bands', '64 numbers from 0 to 1, from deep bass (0) to the highest treble (63).'],
      ['v.audio.wave', '128 numbers from −1 to 1: the sound wave right now.'],
      ['v.audio.bass / .mid / .treble / .level', 'Averages from 0 to 1.'],
      ['v.audio.beat / .kick / .pulse / .bpm', 'beat is true on the frame of a beat; kick jumps to how hard it hit (0–1) and is gone in ~0.15 s, great for punchy moves; pulse fades over ~0.3 s; bpm once the tempo is steady.'],
      ['return { bloom, punch, draw }', 'Optional: bloom (0–1) adds a soft glow to bright parts; punch (0–1) zooms the picture a little on every kick.'],
      ['return { gl: true, draw, overlay }', '3D: draw(v) gets WebGL as v.gl and v.aspect. overlay(v), if you add it, draws on top with v.ctx. Start from “Blank 3D” or remix a 3D one.'],
      ['v.program(vs, fs) → p', 'Compiles GLSL shaders (kept for you). p.use({ uName: value }) sets uniforms by name: numbers, arrays, [r,g,b], matrices, textures.'],
      ['v.mesh({ aName: [size, numbers] }, { mode, index }) → m', 'Vertex data. mode: points, lines, lineStrip, triangles, strip. m.draw(p, uniforms) draws it; m.set(aName, numbers) changes it.'],
      ['v.m4', 'Matrices: perspective(fov, aspect), lookAt(eye, target), mul(a, b), translate, scale, rotateX/Y/Z.'],
      ['v.clear(hex) / v.blend("add" | "normal" | "off") / v.depth(test, write)', 'Clears, picks how colors mix (shaders output premultiplied color: vec4(rgb * a, a)), and depth testing.'],
      ['v.rgb(hex) / v.texture(image)', 'A color as [r, g, b] for shaders, and a texture from an image such as v.cover.'],
      ['v.audio.live', 'true when Mxdify hears the real music; false when it uses the stand-in.'],
      ['v.colors', '{ accent, accent2, bg, text, sub } from your theme, as hex colors.'],
      ['v.rgba(hex, alpha) / v.mix(hexA, hexB, k)', 'Color helpers.'],
      ['v.t, v.dt', 'Seconds since start, and since the last frame.'],
      ['v.cover, v.track, v.playing', 'The album art (an image, or null), { title, artist }, and whether Spotify is playing.'],
      ['v.where', '"full", "background", "card" or "mini", so you can simplify small versions.'],
      ['v.log(...)', 'Writes to the output under the preview.'],
    ];
    return h('div', { class: 'apilist' }, L.map(([c, d]) => h('div', null, h('code', null, c), h('span', null, d))));
  }
  function vizEditor(x) {
    const nameIn = h('input', { type: 'text', value: x.name, maxlength: 60, style: { flex: '1', minWidth: '0', fontWeight: '700' } });
    const ta = h('textarea', { class: 'code vz-code', spellcheck: 'false', value: x.code });
    const cv = h('canvas');
    const out = h('div', { class: 'ext-out vzout' });
    const dirty = h('span', { class: 'pill', style: { display: 'none' } }, 'Unsaved');
    const lines = [];
    const log = (kind, msg) => {
      lines.push({ kind, msg: String(msg).slice(0, 400), at: Date.now() });
      if (lines.length > 40) lines.shift();
      out.replaceChildren(...lines.map((l) => h('div', { class: 'ln ' + l.kind }, h('time', null, new Date(l.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })), l.msg)));
      out.scrollTop = out.scrollHeight;
    };
    let lastLog = 0;
    const inst = vizMount(cv, { id: x.id, kind: 'mine', code: ta.value }, 'full', {
      onError: (m) => log('error', m),
      onLog: (m) => { const n = Date.now(); if (n - lastLog > 250) { lastLog = n; log('log', m); } },
    });
    const run = () => { if (vizCompiled.size > 60) vizCompiled.clear(); out.replaceChildren(); lines.length = 0; vizSet(inst, { id: x.id, kind: 'mine', code: ta.value }); };
    const doSave = () => { x.code = ta.value; x.name = nameIn.value.trim() || 'My visualizer'; x.at = Date.now(); saveMyViz(); dirty.style.display = 'none'; run(); if (vzBg.inst && S.background.vizId === x.id) vizBgStart(); toast('Saved'); };
    let deb = 0;
    ta.addEventListener('input', () => { dirty.style.display = ''; clearTimeout(deb); deb = setTimeout(run, 450); });
    nameIn.addEventListener('input', () => { dirty.style.display = ''; });
    ta.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Tab') { e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); doSave(); }
    });
    const back = () => { if (dirty.style.display !== 'none' && !confirm('Leave without saving your changes?')) return; vizEditing = null; renderTab(true); };
    const templates = [['Blank', VIZ_BLANK], ['Blank 3D', VIZ_BLANK_3D], ...VIZ_BUILTIN.map(([, name, , make]) => [name, builtinSource(make)])];
    const tpl = select([['', 'Start from…'], ...templates.map(([n], i) => [String(i), n])], () => '', (v) => {
      if (v === '') return;
      if (ta.value.trim() && ta.value !== x.code && !confirm('Replace your code with this template?')) { tpl.value = ''; return; }
      ta.value = templates[+v][1]; tpl.value = ''; dirty.style.display = ''; run();
    });
    return [
      h('div', { class: 'phead' },
        h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', flex: '1', minWidth: '0' } },
          h('button', { class: 'iconbtn', title: 'Back to visualizers', onClick: back, html: ICONS.prev }), nameIn, dirty),
        h('div', { class: 'btns', style: { margin: '0' } },
          h('button', { class: 'btn primary', title: 'Save (Ctrl+S)', onClick: doSave }, 'Save'))),
      h('div', { class: 'vzedit' },
        h('div', { class: 'vzleft' }, tpl, ta),
        h('div', { class: 'vzright' },
          h('div', { class: 'vzprevwrap' }, cv),
          h('div', { class: 'btns' },
            h('button', { class: 'btn', onClick: () => { doSave(); togglePanel(false); openViz(x.id); } }, 'Full screen'),
            h('button', { class: 'btn', onClick: () => { doSave(); useVizWallpaper({ id: x.id, name: x.name }); } }, 'Use as wallpaper'),
            h('button', { class: 'btn', onClick: () => { doSave(); studio.kind = 'visualizer'; studio.name = studio.name || x.name; studio.vizCode = x.code; activeTab = 'create'; renderNav(); renderTab(true); } }, 'Share…'),
            h('div', { style: { flex: '1' } }),
            h('button', { class: 'btn danger', onClick: () => {
              if (!confirm('Delete “' + x.name + '”?')) return;
              myViz = myViz.filter((y) => y !== x); saveMyViz(); vizEditing = null;
              if (S.background.type === 'visualizer' && S.background.vizId === x.id) setPath('background.type', 'none');
              renderTab(true);
            } }, 'Delete')),
          h('div', { class: 'sub' }, 'Output'),
          out,
          h('p', { class: 'lead', style: { fontSize: '12px' } }, 'The preview updates as you type. It moves with the real music when Mxdify can hear it, and with a stand-in otherwise.'))),
      h('details', { class: 'apiref', open: true }, h('summary', null, 'What your code gets'), vizApiRef()),
    ];
  }

  /** A still picture of a visualizer (for community previews), drawn with the stand-in sound. */
  function vizSnapshot(code, W = 1200, H = 750) {
    return new Promise((res) => {
      vizFactory({ code }, (fn) => {
        if (!fn) return res(null);
        try {
          const obj = fn();
          const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
          const ctx = cv.getContext('2d');
          const a = { bands: new Float32Array(64), wave: new Float32Array(128), level: 0.6, bass: 0, mid: 0, treble: 0, beat: false, pulse: 0, bpm: 120, live: true, playing: true };
          const colors = vizColors();
          a.kick = 0;
          const v = { ctx, canvas: cv, w: W, h: H, dpr: 1, t: 0, dt: 1 / 60, audio: a, colors, rgba: vizRgba, mix: (x, y, k) => mix(x, y, k), log: () => {}, cover: vizCover.img, track: { title: '', artist: '' }, playing: true, where: 'snapshot' };
          const inst = { canvas: cv, ctx, where: 'snapshot', obj };
          for (let f = 0; f < 150; f++) {
            const t = f / 60;
            for (let i = 0; i < 64; i++) a.bands[i] = Math.min(1, (Math.pow(1 - i / 63, 0.9) * 0.62 + 0.12) * (0.55 + 0.3 * Math.sin(t * 2 + i * 0.6) + 0.15 * Math.sin(t * 5 - i)));
            for (let i = 0; i < 128; i++) a.wave[i] = Math.sin(i / 127 * 14 + t * 9) * 0.5 + Math.sin(i / 127 * 37 - t * 13) * 0.2;
            a.beat = f % 30 === 0; a.pulse = a.beat ? 1 : Math.max(0, a.pulse - 0.05); a.kick = a.beat ? 0.8 : a.kick * 0.85;
            a.bass = avgOf(a.bands, 0, 21); a.mid = avgOf(a.bands, 21, 50); a.treble = avgOf(a.bands, 50, 64);
            v.t = t;
            vizFrame(inst, v, a, W, H, 1);
          }
          glFree(inst);
          const outCv = document.createElement('canvas'); outCv.width = W; outCv.height = H;
          const o = outCv.getContext('2d');
          o.fillStyle = colors.bg; o.fillRect(0, 0, W, H); o.drawImage(cv, 0, 0);
          outCv.toBlob((b) => res(b), 'image/png');
        } catch { res(null); }
      });
    });
  }

  /* ================================================================
   * 3D Lyrics — synced lyrics on a rotating 3D drum
   * ================================================================ */
  const LYR_CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.ly { position: fixed; inset: 0; z-index: 2147483350; color: #fff; font-family: var(--p-font); overflow: hidden; background: #050507;
  opacity: 0; pointer-events: none; transition: opacity .45s; }
.ly.open { opacity: 1; pointer-events: auto; -webkit-app-region: no-drag; }
.ly.oswin .top { padding-top: 46px; }
.bg { position: absolute; inset: -12%; background-size: cover; background-position: center; filter: blur(70px) brightness(.42) saturate(1.6); transform: scale(1.15); transition: background-image 1s; }
.fx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; mix-blend-mode: screen; opacity: .85; }
.shade { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 50%, transparent 30%, rgba(0,0,0,.55) 100%); pointer-events: none; }
.stage { position: absolute; inset: 0; perspective: 1400px; perspective-origin: 50% 45%; }
.drum { position: absolute; left: 50%; top: 50%; width: 0; height: 0; transition: transform .2s linear; }
.line { position: absolute; left: 0; top: 0; width: min(1100px, 86vw); text-align: center; font-weight: 800; letter-spacing: -.02em; line-height: 1.12;
  transform-origin: 50% 50%; white-space: normal; text-wrap: balance; cursor: default; color: rgba(255,255,255,.55); backface-visibility: hidden; }
.line.on { filter: drop-shadow(0 0 20px color-mix(in srgb, var(--p-accent) 70%, transparent)); }
.line.on .t { color: transparent; background: linear-gradient(90deg, #fff 0, #fff calc(var(--k, 0) * 100%), rgba(255,255,255,.45) calc(var(--k, 0) * 100% + 6%));
  -webkit-background-clip: text; background-clip: text; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.line.gap { color: rgba(255,255,255,.35); }
.top { position: absolute; top: 0; left: 0; right: 0; display: flex; align-items: center; gap: 14px; padding: 22px 26px; z-index: 2; }
.top img { width: 52px; height: 52px; border-radius: 10px; object-fit: cover; box-shadow: 0 8px 24px rgba(0,0,0,.5); }
.top .meta { display: flex; flex-direction: column; min-width: 0; flex: 1; }
.top .meta b { font-size: 17px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.top .meta span { font-size: 13px; opacity: .65; }
.tools { display: flex; gap: 6px; align-items: center; }
.tools button, .ctrl button { border: 0; background: rgba(255,255,255,.1); color: #fff; height: 34px; min-width: 34px; padding: 0 11px; border-radius: 99px; display: inline-grid; place-items: center; cursor: pointer; font: 650 12.5px var(--p-font); backdrop-filter: blur(10px); }
.tools button:hover, .ctrl button:hover { background: rgba(255,255,255,.2); }
.tools svg, .ctrl svg { width: 18px; height: 18px; }
.tools .lbl { opacity: .6; font-size: 12px; padding: 0 4px; font-variant-numeric: tabular-nums; }
.ctrl { position: absolute; bottom: 26px; left: 50%; transform: translateX(-50%); display: flex; gap: 10px; align-items: center; z-index: 2; opacity: .0; transition: opacity .3s; }
.ly:hover .ctrl, .ly.idle-no .ctrl { opacity: 1; }
.ctrl .pp { width: 52px; height: 52px; background: #fff; color: #000; }
.ctrl .pp:hover { background: #fff; transform: scale(1.05); }
.msg { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; z-index: 1; padding: 40px; }
.msg h2 { font-size: clamp(26px, 3.4vw, 44px); margin: 0 0 10px; letter-spacing: -.02em; }
.msg p { opacity: .7; margin: 0 auto 22px; max-width: 560px; font-size: 15px; line-height: 1.5; }
.msg .row { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
.msg button { border: 0; border-radius: 99px; padding: 11px 20px; font: 700 14px var(--p-font); cursor: pointer; background: rgba(255,255,255,.12); color: #fff; }
.msg button.primary { background: var(--p-accent); color: var(--p-on-accent); }
.dots { display: inline-flex; gap: 8px; } .dots i { width: 10px; height: 10px; border-radius: 50%; background: #fff; opacity: .4; animation: bounce 1.2s infinite; }
.dots i:nth-child(2) { animation-delay: .15s; } .dots i:nth-child(3) { animation-delay: .3s; }
@keyframes bounce { 50% { transform: translateY(-8px); opacity: 1; } }
.credit { position: absolute; right: 24px; bottom: 18px; font-size: 11px; opacity: .35; z-index: 2; }
`;
  const lyr = { host: null, el: {}, open: false, raf: 0, key: '', data: null, status: 'idle', base: 0, baseAt: 0, playing: false, lastText: '', scroll: 0, tiltX: 0, tiltY: 0, world: null, nodes: [] };
  const LYR_CACHE = 'prism:lyrics:v1';
  const lyrCache = {
    get(k) { try { return JSON.parse(localStorage.getItem(LYR_CACHE) || '{}')[k] || null; } catch { return null; } },
    set(k, v) {
      try {
        const c = JSON.parse(localStorage.getItem(LYR_CACHE) || '{}');
        c[k] = v;
        const keys = Object.keys(c);
        while (keys.length > 40) delete c[keys.shift()];
        localStorage.setItem(LYR_CACHE, JSON.stringify(c));
      } catch {}
    },
  };
  function parseLRC(text) {
    const out = [];
    for (const raw of String(text || '').split(/\r?\n/)) {
      const tags = [...raw.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];
      if (!tags.length) continue;
      const line = raw.replace(/\[[^\]]*\]/g, '').trim();
      for (const t of tags) out.push({ t: +t[1] * 60 + parseFloat(t[2].replace(':', '.')), text: line });
    }
    return out.sort((a, b) => a.t - b.t);
  }
  /** fetch with a fallback through the browser extension's background worker (when a page blocks it) */
  async function net(url, as = 'json') {
    try {
      const r = await fetch(url, as === 'json' ? { headers: { Accept: 'application/json' } } : undefined);
      if (r.status === 404) return null;
      if (r.status === 403 && /api\.github\.com/.test(url)) throw Object.assign(new Error('GitHub rate limit reached — try again in a few minutes'), { rate: true });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return as === 'json' ? await r.json() : await r.text();
    } catch (e) {
      if (!e.rate && typeof window.__MXDIFY_FETCH__ === 'function') return window.__MXDIFY_FETCH__(url, as);
      throw e;
    }
  }
  const getJSON = (url) => net(url, 'json');
  function scrapeSpotifyLyrics() {
    const els = document.querySelectorAll('[data-testid="fullscreen-lyric"], [data-testid="lyrics-line"], .lyrics-lyricsContent-lyric');
    if (els.length < 3) return null;
    return { kind: 'plain', source: 'Spotify', lines: [...els].map((e) => ({ t: null, text: e.textContent.trim() })) };
  }
  async function findLyrics(tr) {
    const key = (tr.title + '|' + tr.artist).toLowerCase();
    const cached = lyrCache.get(key);
    if (cached) return cached;
    let res = null;
    if (S.lyrics.source === 'lrclib') {
      const artist = splitArtists(tr.artist)[0] || tr.artist;
      const dur = toSec(tr.dur);
      const q = new URLSearchParams({ track_name: tr.title, artist_name: artist });
      if (dur) q.set('duration', String(dur));
      let j = await getJSON('https://lrclib.net/api/get?' + q).catch(() => null);
      if (!j || (!j.syncedLyrics && !j.plainLyrics && !j.instrumental)) {
        const list = await getJSON('https://lrclib.net/api/search?' + new URLSearchParams({ track_name: tr.title, artist_name: artist })).catch(() => null);
        if (Array.isArray(list) && list.length)
          j = list.filter((x) => x.syncedLyrics || x.plainLyrics)
            .sort((a, b) => Math.abs((a.duration || 0) - dur) - Math.abs((b.duration || 0) - dur) || (b.syncedLyrics ? 1 : 0) - (a.syncedLyrics ? 1 : 0))[0] || null;
      }
      const lenOk = !dur || !j || !j.duration || Math.abs(j.duration - dur) <= 4;
      if (j && j.instrumental) res = { kind: 'instrumental' };
      else if (j && j.syncedLyrics && !lenOk && j.plainLyrics) res = { kind: 'plain', source: 'LRCLIB (different version — not synced)', lines: j.plainLyrics.split(/\r?\n/).map((t) => ({ t: null, text: t.trim() })) };
      else if (j && j.syncedLyrics) res = { kind: 'synced', source: 'LRCLIB', lines: parseLRC(j.syncedLyrics) };
      else if (j && j.plainLyrics) res = { kind: 'plain', source: 'LRCLIB', lines: j.plainLyrics.split(/\r?\n/).map((t) => ({ t: null, text: t.trim() })) };
    }
    if (!res) res = scrapeSpotifyLyrics();
    if (res) lyrCache.set(key, res);
    return res || { kind: 'none' };
  }
  /* Playback clock. Several sources, checked against each other every frame:
     · the "1:23" text in the player bar — always there, ticks exactly on whole seconds (~16 ms accuracy
       once a tick is caught). This is the ground truth the others must agree with.
     · the exact position Spotify hands the OS media controls (navigator.mediaSession.setPositionState)
     · a playing <audio>/<video> element (web player)
     · Spotify's seek slider, only if it moves in fine steps
     A fine source is used only while it agrees with the text and keeps moving; a stale or wrong one
     can no longer drag the lyrics off. "Playing" is also inferred from the text ticking, because the
     reported play state can be stale. */
  const msPos = { at: 0, pos: 0, dur: 0, rate: 1 };
  try {
    const m = navigator.mediaSession;
    if (m && typeof m.setPositionState === 'function' && !m.setPositionState.__mx) {
      const orig = m.setPositionState.bind(m);
      const hook = function (st) {
        try { if (st && isFinite(st.position)) { msPos.pos = st.position * 1000; msPos.dur = (st.duration || 0) * 1000; msPos.rate = st.playbackRate ?? 1; msPos.at = performance.now(); } } catch {}
        return orig(st);
      };
      hook.__mx = true;
      m.setPositionState = hook;
    }
  } catch {}
  const clk = { text: '', textAt: 0, moved: false, fineRaw: null, fineAt: 0, src: 'none', playing: false };
  function positionText() {
    return txt($first('[data-testid="now-playing-bar"] [data-testid="playback-position"]', '.Root__now-playing-bar [data-testid="playback-position"]', 'footer [data-testid="playback-position"]', '[data-testid="playback-position"]'));
  }
  function finePosition(playing, now) {
    for (const m of document.querySelectorAll('audio, video')) {
      if (!m.paused && m.duration > 20 && m.currentTime > 0 && isFinite(m.duration)) return { ms: m.currentTime * 1000, raw: m.currentTime, src: 'media element' };
    }
    if (msPos.at && msPos.dur > 0) return { ms: msPos.pos + (playing ? (now - msPos.at) * (msPos.rate || 1) : 0), raw: msPos.at + ':' + playing, src: 'media session', live: true };
    const inp = $first('[data-testid="playback-progressbar"] input[type="range"]', '[data-testid="progress-bar"] input[type="range"]');
    const step = inp ? parseFloat(inp.step) || 1 : 0;
    if (inp && +inp.max > 7200 && step <= 250) return { ms: +inp.value, raw: inp.value, src: 'seek slider' };
    return null;
  }
  function readPosition() {
    const now = performance.now();
    const t = positionText();
    if (t !== clk.text) { clk.moved = clk.text !== '' && t !== ''; clk.text = t; clk.textAt = now; }
    const textMs = toSec(t) * 1000;
    // play state: trust the text ticking over the reported state
    let playing = state.track.playing;
    if (t) {
      const since = now - clk.textAt;
      if (clk.moved && since < 1300) playing = true;
      else if (since > 2300) playing = false;
    }
    clk.playing = playing;
    const f = finePosition(playing, now);
    if (f) {
      if (f.raw !== clk.fineRaw) { clk.fineRaw = f.raw; clk.fineAt = now; }
      const fresh = f.live || !playing || now - clk.fineAt < 400;
      const agrees = !t || (f.ms >= textMs - 700 && f.ms <= textMs + 1700);
      if (fresh && agrees) { clk.src = f.src; return { ms: f.ms, fine: true, text: t, src: f.src, playing }; }
    }
    clk.src = t ? 'clock text' : 'none';
    return { ms: textMs, fine: false, text: t, src: clk.src, playing };
  }
  function lyrClock() {
    const now = performance.now();
    const r = readPosition();
    const playing = r.playing;
    const predicted = lyr.base + (lyr.playing ? now - lyr.baseAt : 0);
    if (r.fine) {
      if (Math.abs(r.ms - predicted) > 250) { lyr.base = r.ms; lyr.baseAt = now; }
      else if (playing !== lyr.playing) { lyr.base = predicted; lyr.baseAt = now; }
    } else if (r.text !== lyr.lastText) {
      // a fresh tick: we are exactly on a whole second (a first reading is only trusted if far off)
      if (lyr.lastText !== '' || Math.abs(r.ms - predicted) > 1500) { lyr.base = r.ms; lyr.baseAt = now; }
      else { lyr.base = predicted; lyr.baseAt = now; }
    } else if (playing && predicted - r.ms > 1100) {
      lyr.base = r.ms + 999; lyr.baseAt = now; // never run ahead of the displayed second
    } else if (playing !== lyr.playing) { lyr.base = predicted; lyr.baseAt = now; }
    if (!playing && !r.fine) { lyr.base = Math.min(predicted, r.ms + 999); lyr.baseAt = now; }
    lyr.playing = playing;
    lyr.lastText = r.text;
    return (lyr.base + (playing ? now - lyr.baseAt : 0)) / 1000 + S.lyrics.offset;
  }

  function buildLyrics() {
    lyr.host = h('div', { id: 'prism-lyrics' });
    const sr = lyr.host.attachShadow({ mode: 'open' });
    sr.append(h('style', null, LYR_CSS));
    const E = lyr.el;
    E.bg = h('div', { class: 'bg' });
    E.fx = h('canvas', { class: 'fx' });
    E.drum = h('div', { class: 'drum' });
    E.stage = h('div', { class: 'stage' }, E.drum);
    E.msg = h('div', { class: 'msg' });
    E.art = h('img', { alt: '' });
    E.title = h('b'); E.artist = h('span');
    E.off = h('span', { class: 'lbl' });
    E.pp = h('button', { class: 'pp', 'aria-label': 'Play/Pause', onClick: () => control('play') });
    E.credit = h('div', { class: 'credit' });
    const tb = (label, title, fn) => h('button', { title, onClick: (e) => { e.stopPropagation(); fn(); } }, label);
    E.root = h('div', { class: 'ly' + (IS_WIN_APP ? ' oswin' : '') },
      E.bg, E.fx, h('div', { class: 'shade' }), E.stage, E.msg,
      h('div', { class: 'top' }, E.art, h('div', { class: 'meta' }, E.title, E.artist),
        h('div', { class: 'tools' },
          tb('−', 'Lyrics earlier ([)', () => nudge(-0.25)), E.off, tb('+', 'Lyrics later (])', () => nudge(0.25)),
          tb('A−', 'Smaller text (-)', () => resize(-4)), tb('A+', 'Bigger text (+)', () => resize(4)),
          (E.mode = tb('', 'Switch 3D / flat (D)', () => toggleLyrStyle())),
          h('button', { title: 'Close (Esc)', html: ICONS.close, onClick: () => closeLyrics() }))),
      h('div', { class: 'ctrl' },
        h('button', { 'aria-label': 'Previous', html: ICONS.prev, onClick: () => control('prev') }), E.pp,
        h('button', { 'aria-label': 'Next', html: ICONS.next, onClick: () => control('next') })),
      E.credit);
    E.root.addEventListener('mousemove', (e) => { lyr.mx = e.clientX / innerWidth; lyr.my = e.clientY / innerHeight; });
    sr.append(E.root);
    document.body.appendChild(lyr.host);
    if (lastPalette) paintUiVars(lastPalette);
  }
  function toggleLyrStyle(set) {
    S.lyrics.style = set || (S.lyrics.style === '3d' ? 'flat' : '3d'); save();
    if (lyr.el.mode) lyr.el.mode.textContent = S.lyrics.style === '3d' ? 'Flat view' : '3D view';
  }
  function nudge(d) { S.lyrics.offset = Math.round((S.lyrics.offset + d) * 100) / 100; save(); lyr.el.off.textContent = (S.lyrics.offset > 0 ? '+' : '') + S.lyrics.offset.toFixed(2) + 's'; }
  function resize(d) { S.lyrics.size = clamp(S.lyrics.size + d, 24, 96); save(); layoutLines(); }

  function showMsg(title, text, buttons = []) {
    lyr.el.msg.replaceChildren(h('div', null, h('h2', null, title), text && h('p', null, text), buttons.length && h('div', { class: 'row' }, buttons)));
    lyr.el.msg.style.display = '';
    lyr.el.drum.replaceChildren(); lyr.nodes = [];
  }
  function layoutLines() {
    const lines = (lyr.data && lyr.data.lines) || [];
    lyr.nodes = lines.map((l) => h('div', { class: 'line' + (l.text ? '' : ' gap') }, h('span', { class: 't' }, l.text || '♪')));
    lyr.nodes.forEach((n) => (n.style.fontSize = S.lyrics.size + 'px'));
    lyr.el.drum.replaceChildren(...lyr.nodes);
    lyr.el.msg.style.display = 'none';
  }
  async function loadLyricsFor(tr) {
    const key = trackKeyOf(tr);
    lyr.key = key;
    lyr.lastText = '';
    lyr.data = null;
    if (!tr.title) return showMsg('Nothing playing', 'Start a song and its lyrics will appear here.');
    if (S.lyrics.source === 'ask') {
      return showMsg('Turn on 3D Lyrics?', 'Mxdify finds synced lyrics on LRCLIB, a free public lyrics library. To look a song up it sends lrclib.net the song title, artist and length — nothing else. You can also use only the lyrics Spotify shows in its own Lyrics view.', [
        h('button', { class: 'primary', onClick: () => { S.lyrics.source = 'lrclib'; save(); loadLyricsFor(state.track); } }, 'Use LRCLIB'),
        h('button', { onClick: () => { S.lyrics.source = 'spotify'; save(); loadLyricsFor(state.track); } }, 'Spotify only'),
      ]);
    }
    const slow = setTimeout(() => { if (lyr.key === key && !lyr.data) { showMsg('', null, []); lyr.el.msg.replaceChildren(h('div', { class: 'dots' }, h('i'), h('i'), h('i'))); } }, 350);
    let res;
    try { res = await findLyrics(tr); } catch { res = { kind: 'error' }; }
    clearTimeout(slow);
    if (lyr.key !== key) return;
    lyr.data = res;
    lyr.scroll = 0;
    lyr.el.credit.textContent = res.source ? 'Lyrics: ' + res.source : '';
    const genius = h('button', { onClick: () => openUrl('https://genius.com/search?q=' + songQuery()) }, 'Search on Genius');
    if (res.kind === 'instrumental') return showMsg('Instrumental', 'Just vibes on this one.');
    if (res.kind === 'error') return showMsg('Couldn’t reach the lyrics library', 'Check your connection, or open Spotify’s Lyrics view once and try again.', [genius]);
    if (res.kind === 'none' || !res.lines || !res.lines.length)
      return showMsg('No lyrics found', S.lyrics.source === 'spotify' ? 'Open Spotify’s own Lyrics view once, then come back — or switch the source to LRCLIB in Mxdify → Extras.' : 'This song isn’t in the lyrics library yet.', [genius]);
    layoutLines();
  }

  function lyrFrame(now) {
    lyr.raf = requestAnimationFrame(lyrFrame);
    const dt = Math.min(0.05, (now - (lyr.last || now)) / 1000);
    lyr.last = now;
    if (lyr.world) { pointerTick(dt); fxStep(lyr.world, dt * (S.effect.speed / 50), fxColors()); }
    lyr.tiltX += ((lyr.mx ?? 0.5) - 0.5 - lyr.tiltX) * Math.min(1, dt * 3);
    lyr.tiltY += ((lyr.my ?? 0.5) - 0.5 - lyr.tiltY) * Math.min(1, dt * 3);
    const d = lyr.data, nodes = lyr.nodes;
    if (!d || !nodes.length) return;
    const t = lyrClock();
    let cur = 0, k = 0;
    if (d.kind === 'synced') {
      while (cur + 1 < d.lines.length && d.lines[cur + 1].t <= t) cur++;
      if (d.lines[0].t > t) { cur = -1; }
      const t0 = cur >= 0 ? d.lines[cur].t : 0, t1 = d.lines[cur + 1] ? d.lines[cur + 1].t : t0 + 5;
      k = clamp((t - t0) / Math.max(0.3, t1 - t0));
    } else {
      const dur = toSec(state.track.dur) || 1;
      const f = clamp(t / dur) * (nodes.length - 1);
      cur = Math.floor(f); k = f - cur;
    }
    // spring the drum toward the current line
    const target = Math.max(0, cur);
    lyr.scroll += (target - lyr.scroll) * Math.min(1, dt * 7);
    const is3d = S.lyrics.style === '3d';
    const gap = S.lyrics.size * 1.7;
    // 3D comes from tilting the whole stage (one stable layer); lines themselves only move in 2D,
    // so text never re-rasterizes or shimmers while it scrolls.
    lyr.el.drum.style.transform = is3d
      ? `rotateX(${(14 - lyr.tiltY * 8).toFixed(2)}deg) rotateY(${(lyr.tiltX * 12).toFixed(2)}deg)`
      : 'none';
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i], dd = i - lyr.scroll, ad = Math.abs(dd);
      const show = ad <= 6.5;
      if (show !== (n.style.visibility !== 'hidden')) n.style.visibility = show ? '' : 'hidden';
      if (!show) continue;
      const y = Math.round(dd * gap * 2) / 2;
      const sc = (1 - Math.min(ad, 4) * (is3d ? 0.075 : 0.05)).toFixed(3);
      n.style.transform = `translate(-50%, -50%) translate3d(0, ${y}px, 0) scale(${sc})`;
      n.style.opacity = Math.max(0, 1 - ad * 0.19).toFixed(3);
      const on = i === cur;
      if (on !== n.classList.contains('on')) n.classList.toggle('on', on);
      if (on) n.style.setProperty('--k', d.kind === 'synced' ? k.toFixed(3) : '1');
    }
  }
  function updateLyricsMeta(np) {
    if (!lyr.open) return;
    const art = hiRes(np.cover);
    if (art && lyr.el.art.src !== art) { lyr.el.art.src = art; lyr.el.bg.style.backgroundImage = `url("${art}")`; }
    lyr.el.title.textContent = np.title || 'Nothing playing';
    lyr.el.artist.textContent = np.artist;
    lyr.el.pp.innerHTML = np.playing ? ICONS.pause : ICONS.play;
    const k = trackKeyOf(np);
    if (k !== lyr.key) {
      if (lyr.pendingKey === k) { lyr.pendingKey = null; loadLyricsFor(np); }
      else lyr.pendingKey = k;
    } else lyr.pendingKey = null;
  }
  const trackKeyOf = (tr) => String(tr.title || '').toLowerCase().replace(/\s+/g, ' ').trim();
  function openLyrics() {
    if (!lyr.host) buildLyrics();
    if (state.zenOpen) closeZen();
    togglePanel(false);
    lyr.open = true;
    lyr.el.root.classList.add('open');
    lyr.el.off.textContent = (S.lyrics.offset > 0 ? '+' : '') + S.lyrics.offset.toFixed(2) + 's';
    toggleLyrStyle(S.lyrics.style);
    const np = readNowPlaying();
    lyr.key = '';
    updateLyricsMeta(np);
    // effect behind the lyrics
    const type = fxOn() ? curFx() : 'bokeh';
    const W = makeWorld(); const dpr = Math.min(devicePixelRatio || 1, 1.5);
    W.w = innerWidth; W.h = innerHeight;
    lyr.el.fx.width = Math.round(W.w * dpr); lyr.el.fx.height = Math.round(W.h * dpr);
    W.ctx = lyr.el.fx.getContext('2d'); W.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxReset(W, type, 45); lyr.world = W;
    lyr.last = 0;
    if (!lyr.raf) lyr.raf = requestAnimationFrame(lyrFrame);
  }
  function closeLyrics() {
    lyr.open = false;
    if (lyr.raf) cancelAnimationFrame(lyr.raf);
    lyr.raf = 0; lyr.world = null;
    if (lyr.el.root) lyr.el.root.classList.remove('open');
  }
  /* A "3D" lyrics button next to Spotify's own lyrics button in the player bar */
  let lyrBtn = null;
  function ensureLyricsButton() {
    if (!S.lyrics.button) { lyrBtn && lyrBtn.remove(); return; }
    if (lyrBtn && lyrBtn.isConnected) return;
    const anchor = $first('[data-testid="lyrics-button"]', '.Root__now-playing-bar button[aria-label="Lyrics"]', '[data-testid="control-button-queue"]');
    if (!anchor || !anchor.parentElement) return;
    if (!lyrBtn) {
      lyrBtn = document.createElement('button');
      lyrBtn.id = 'prism-lyricsbtn'; lyrBtn.type = 'button';
      lyrBtn.title = `3D Lyrics (${MOD}L)`; lyrBtn.setAttribute('aria-label', '3D Lyrics');
      lyrBtn.innerHTML = '<span>3D</span>' + ICONS.note;
      lyrBtn.addEventListener('click', (e) => { e.stopPropagation(); lyr.open ? closeLyrics() : openLyrics(); });
    }
    anchor.parentElement.insertBefore(lyrBtn, anchor);
  }

  /* ================================================================
   * Main loop
   * ================================================================ */
  async function updateDynamic(force) {
    const needs = S.dynamic === 'album-accent' || S.dynamic === 'album-full' || S.dynamic === 'album-smart' || S.background.type === 'album';
    if (!needs && !force) return;
    const url = state.track.cover;
    if (url && (S.dynamic === 'album-accent' || S.dynamic === 'album-full' || S.dynamic === 'album-smart')) {
      state.dynUrl = url;
      try { state.dyn = { ...(await extractColors(url)) }; state.dyn.mood = moodEffect(state.dyn); }
      catch (e) { /* cross-origin or decode failure: keep the theme colors */ }
    }
    apply();
    if (activeTab === 'colors') rerender();
  }

  let tick = 0, lastScheduled = null;
  function loop() {
    tick++;
    const np = readNowPlaying();
    const key = np.title + '|' + np.artist;
    const coverChanged = np.cover && np.cover !== state.track.cover;
    const trackChanged = key !== state.track.key;
    const wasKey = state.track.key;
    const prevTrack = state.track;
    state.track = { ...np, key };
    if (trackChanged && np.title) {
      const listened = state.listenSec;
      state.listenSec = 0;
      if (wasKey) onTrackChange(prevTrack, state.track, listened);
    }
    if (trackChanged && np.title) { setTimeout(() => { try { evalRules(); } catch (e) { console.warn('[Mxdify rules]', e); } }, 300); emit('track', { title: np.title, artist: np.artist, cover: np.cover }); setTimeout(() => { try { sceneCover(); } catch {} }, 400); }
    if (!!prevTrack.playing !== !!np.playing && (np.title || prevTrack.title)) emit('playstate', !!np.playing);
    if (np.playing) state.listenSec++;
    if (state.pomo) { pomoTick(np); if (tick % 15 === 0) updateFab(); }
    document.documentElement.setAttribute('data-prism-playing', String(np.playing));
    const wantsAlbum = S.dynamic === 'album-accent' || S.dynamic === 'album-full' || S.dynamic === 'album-smart';
    if (coverChanged || (wantsAlbum && np.cover && state.dynUrl !== np.cover)) updateDynamic();

    // sleep timer
    if (state.sleep) {
      const fire = state.sleep.endAt ? Date.now() >= state.sleep.endAt : trackChanged && wasKey && state.sleep.track === wasKey;
      if (fire) {
        if (np.playing) control('play');
        state.sleep = null;
        toast('Sleep timer finished — music paused');
        rerender();
      }
      if (tick % 15 === 0 || fire) updateFab();
    }
    // schedule
    if (tick % 20 === 0) {
      const sid = scheduledThemeId();
      if (sid !== lastScheduled) { lastScheduled = sid; apply(); }
    }
    // rainbow
    // screensaver
    if (S.zen.idleMinutes > 0 && np.playing && !state.zenOpen && !state.picking && Date.now() - state.lastActivity > S.zen.idleMinutes * 60000) openZen(true);
    updateZen(np);
    updateLyricsMeta(np);
    updateVizMeta(np);
    if (tick % 2 === 1) { ensureLyricsButton(); ensureVizButton(); }
    // re-assert our styles if Spotify re-mounted the head
    if (tick % 5 === 0) ensureStyles();
    if (tick % 2 === 0) { try { scanLayout(); } catch {} }
    if (fx.raf) syncMirrors();
    try { sweepGreens(); } catch {}
    updateFab();
  }

  let rainbowTimer = null;
  on('apply', (p) => {
    paintUiVars(p);
    if (S.dynamic === 'rainbow' && !rainbowTimer) {
      document.documentElement.style.setProperty('transition', 'none');
      rainbowTimer = setInterval(() => { state.hue = (state.hue + 1.2) % 360; applyAccentOnly(); }, 120);
    } else if (S.dynamic !== 'rainbow' && rainbowTimer) {
      clearInterval(rainbowTimer); rainbowTimer = null; clearInlineAccent();
    }
  });

  function cycleTheme() {
    const favs = S.favorites.map(themeById).filter(Boolean);
    const list = favs.length > 1 ? favs : allThemes();
    const i = list.findIndex((t) => t.id === S.themeId);
    const t = list[(i + 1) % list.length];
    selectTheme(t.id); rerender();
    toast('Theme: ' + t.name);
  }

  function onKey(e) {
    state.lastActivity = Date.now();
    if (state.zenOpen && state.zenFromIdle && !(e.ctrlKey || e.metaKey)) { closeZen(); return; }
    if (lyr.open && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const k = { Escape: () => closeLyrics(), BracketLeft: () => nudge(-0.25), BracketRight: () => nudge(0.25), Minus: () => resize(-4), Equal: () => resize(4),
        KeyD: () => toggleLyrStyle(), Space: () => control('play') }[e.code];
      if (k) { k(); e.preventDefault(); e.stopPropagation(); return; }
    }
    if (state.zenOpen && /^Digit[1-4]$/.test(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey) { setZenStyle(ZEN_STYLES[+e.code.slice(5) - 1][0]); e.preventDefault(); e.stopPropagation(); return; }
    if (e.key === 'Escape') {
      if (vz.open) { closeViz(); e.preventDefault(); return; }
      if (state.zenOpen) { closeZen(); e.preventDefault(); return; }
      if (panel && panel.classList.contains('open')) { togglePanel(false); e.preventDefault(); return; }
    }
    const mod = IS_MAC ? e.metaKey && e.altKey : e.ctrlKey && e.altKey;
    if (!mod) return;
    const act = { KeyV: () => (vz.open ? closeViz() : openViz()), KeyK: openPalette, KeyP: () => togglePanel(), KeyZ: () => (state.zenOpen ? closeZen() : openZen()), KeyT: cycleTheme, KeyH: startPicker, KeyL: () => (lyr.open ? closeLyrics() : openLyrics()), KeyF: () => startPicker('fix') }[e.code]
      || (S.ext.keys && QUICK[e.code] && QUICK[e.code][1]);
    if (act) { e.preventDefault(); e.stopPropagation(); act(); }
  }

  /* ================================================================
   * Public API (for your own extensions / devtools)
   * ================================================================ */
  window.Mxdify = window.Tintify = window.Prism = {
    version: VERSION,
    get settings() { return S; },
    set(path, value) { setPath(path, value); rerender(); },
    apply,
    open: () => togglePanel(true),
    toggle: () => togglePanel(),
    close: () => togglePanel(false),
    zen: openZen,
    on,
    themes: () => allThemes().map((t) => ({ id: t.id, name: t.name, colors: { ...t.colors }, builtin: !!t.builtin })),
    useTheme(id) { if (!themeById(id)) throw new Error('No theme ' + id); selectTheme(id); rerender(); },
    addTheme(name, colors) {
      for (const [k] of COLOR_KEYS) if (!validHex(colors?.[k])) throw new Error('Theme needs a hex color for ' + k);
      const c = Object.fromEntries(COLOR_KEYS.map(([k]) => [k, normHex(colors[k])]));
      return newTheme(c, name).id;
    },
    addSnippet(id, name, desc, css) { if (!SNIPPETS.some((s) => s.id === id)) SNIPPETS.push({ id, name, desc, css }); apply(); rerender(); },
    importThemeCode,
    profile: { refresh: () => profileRefresh(), lookup: (id) => lookupShared(id) },
    toast,
    nowPlaying: readNowPlaying,
    player: {
      next: () => control('next'), previous: () => control('prev'), toggle: () => control('play'),
      playing: () => !!readNowPlaying().playing, position: () => toSec(readNowPlaying().pos), duration: () => toSec(readNowPlaying().dur),
    },
    extensionContext,
    __debugSharp: (c, id, t, a) => sharpCover(c, id, 'mid', songKey(t, a)),
    diagnostics: () => diagnose(),
    palette: { open: () => openPalette(), close: () => closePalette() },
    insights: (range = 'month') => { const x = insights(range); return { ...x, allDays: Object.fromEntries(x.allDays) }; },
    rules: { evaluate: () => evalRules(), get active() { return rulesState.active; } },
    get themes() { return allThemes().map((t) => ({ id: t.id, name: t.name, colors: { ...t.colors }, look: t.look ? clone(t.look) : null })); },
    scenes: { list: () => Object.fromEntries(Object.entries(SCENES).map(([k, v]) => [k, v.name])), preview: (id, colors, w, h, t) => scenePreview(id, colors, w, h, t), status: () => ({ running: !!scene.raf, failed: scene.failed, error: scene.err }) },
    discord: { refresh: () => discordTick(true) },
    updates: { check: () => checkLiveUpdate(true), status: () => ({ ...upd, running: RUNNING, version: VERSION, appVersion: SHELL }), restart: () => restartForUpdate() },
    effects: () => Object.keys(EFFECTS),
    setEffect(type, opts = {}) { if (type !== 'none' && !EFFECTS[type]) throw new Error('No effect ' + type); S.effect = { ...S.effect, ...opts, type }; S.lookFrom = null; S.lookSaved = null; save(); apply(); rerender(); },
    history: () => loadHistory().slice(),
    diagnose,
    visualizer: {
      open: (id) => openViz(id), close: () => closeViz(), list: () => vizList().map(({ id, name, kind, is3d }) => ({ id, name, kind, is3d: !!is3d })),
      snapshot: (code, w = 600, h = 375) => vizSnapshot(code, w, h),
      templates: () => Object.fromEntries([['Blank', VIZ_BLANK], ['Blank 3D', VIZ_BLANK_3D], ...VIZ_BUILTIN.map(([, name, , make]) => [name, builtinSource(make)])]),
      gl: () => ({ alive: !!G.gl, contexts: G.gen, width: G.w, height: G.h }),
      add: (name, code) => newMyViz(name, code).id,
      audio: () => ({ ...audioStatus(), state: AU.state, frames: AU.frames, bands: Array.from(VA.bands), level: VA.level, bass: VA.bass, beat: VA.pulse > 0.9, kick: VA.kick, bpm: VA.bpm }),
    },
    lyrics: { open: () => openLyrics(), close: () => closeLyrics(), parse: parseLRC, position: () => lyrClock(), source: () => ({ clock: clk.src, playing: clk.playing }) },
  };

  /* ================================================================
   * Boot
   * ================================================================ */
  /* ================================================================
   * Live updates — new versions arrive inside Spotify, no re-download.
   * The publisher pushes a new mxdify.js + a signed manifest to the repo's "live" branch.
   * Every few hours Mxdify reads the manifest, checks its ECDSA signature against the key built
   * into this copy and the file's SHA-256, then stores it. It starts the next time Spotify opens
   * (or right away with "Restart now"). See liveBoot at the bottom of this file.
   * ================================================================ */
  const LIVE = { repo: 'rbananz/Mxdify', key: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEyq1zWxy9GiPXf3tA7oS+DfDo12VIkI46DNZs9mUDA1lT8TryuJ7T0fkC/BwaO69hDUxlTVfWwyl4NI51UUaI9g==' };
  const SHELL = window.__MXDIFY_SHELL__ || VERSION;
  const RUNNING = window.__MXDIFY_RUNNING__ || 'built-in';
  const liveConfigured = () => !/^__|YOUR-GITHUB/.test(LIVE.repo) && !/^__/.test(LIVE.key);
  const liveBase = () => {
    try { const o = localStorage.getItem('mxdify:live:base'); if (o && /^https:\/\//.test(o)) return o.replace(/\/?$/, '/'); } catch {}
    return `https://raw.githubusercontent.com/${LIVE.repo}/live/`;
  };
  const upd = { state: liveConfigured() ? 'idle' : 'off', msg: '', v: '', notes: '', checkedAt: 0 };
  const unB64 = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0));
  const hexOf = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  let liveKeyP = null;
  const liveKey = () => (liveKeyP ??= crypto.subtle.importKey('spki', unB64(LIVE.key), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']));
  async function verifyLiveManifest(m) {
    const msg = new TextEncoder().encode(['mxdify-live', m.v, m.sha256, m.minShell || ''].join('\n'));
    try { return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await liveKey(), unB64(m.sig), msg); } catch { return false; }
  }
  const readLive = () => { try { return JSON.parse(localStorage.getItem(LIVE_KEY) || 'null'); } catch { return null; } };
  function updChanged() {
    if (panel && panel.classList.contains('open') && (activeTab === 'home' || activeTab === 'backup')) renderTab();
  }
  async function checkLiveUpdate(manual) {
    if (IS_WEB) { upd.state = 'web'; return upd; }
    if (!liveConfigured()) { upd.state = 'off'; return upd; }
    if (!manual && S.updates.auto === false) return upd;
    if (upd.state === 'checking' || upd.state === 'downloading') return upd;
    upd.state = 'checking'; upd.msg = ''; updChanged();
    try {
      const base = liveBase();
      const m = await net(base + 'manifest.json?t=' + Math.floor(Date.now() / 60000), 'json');
      if (!m || !m.v || !m.sha256 || !m.sig) throw new Error('No live update has been published yet');
      if (!(await verifyLiveManifest(m))) throw new Error('The update’s signature didn’t match, so it was ignored');
      upd.checkedAt = Date.now(); upd.v = m.v; upd.notes = String(m.notes || '').slice(0, 400);
      const have = readLive();
      if (m.v === VERSION) { upd.state = 'current'; return upd; }
      if (!newerThan(m.v, SHELL)) {
        // the publisher rolled back to (or below) the version built into the app
        if (have) localStorage.removeItem(LIVE_KEY);
        upd.state = RUNNING === 'live' ? 'ready' : 'current';
        return upd;
      }
      if (m.minShell && newerThan(m.minShell, SHELL)) { upd.state = 'needs-app'; return upd; }
      if (have && have.v === m.v && have.sha === m.sha256) { upd.state = 'ready'; return upd; }
      upd.state = 'downloading'; updChanged();
      const code = await net(base + (m.file || 'mxdify.js') + '?v=' + encodeURIComponent(m.v), 'text');
      const sha = hexOf(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code || '')));
      if (sha !== m.sha256) throw new Error('The download was damaged — trying again later');
      if (!String(code).includes(`const BUILT_VERSION = '${m.v}'`)) throw new Error('The update file is for a different version');
      try { localStorage.setItem(LIVE_KEY, JSON.stringify({ v: m.v, code, sha, minShell: m.minShell || '', notes: upd.notes, at: Date.now() })); }
      catch { throw new Error('Not enough storage space for the update'); }
      upd.state = 'ready';
      if (!manual) toast(`Mxdify ${m.v} is ready — it starts next time Spotify opens`);
      return upd;
    } catch (e) {
      upd.state = 'error'; upd.msg = (e && e.message) || String(e);
      return upd;
    } finally { updChanged(); }
  }
  const restartForUpdate = () => { try { localStorage.removeItem(BOOT_KEY); } catch {} location.reload(); };
  function updStatusText() {
    const failed = (() => { try { return localStorage.getItem('mxdify:live:failed'); } catch { return null; } })();
    switch (upd.state) {
      case 'web': return ['', 'The web extension updates itself through your browser’s extension store.'];
      case 'off': return ['', 'Live updates aren’t set up in this build (no update source was built in).'];
      case 'checking': return ['', 'Checking for updates…'];
      case 'downloading': return ['', `Downloading Mxdify ${upd.v}…`];
      case 'ready': return ['ok', upd.v && upd.v !== VERSION && newerThan(upd.v, SHELL) ? `Mxdify ${upd.v} is ready. It starts next time Spotify opens — or restart now.` : `Restart to switch to Mxdify ${upd.v || SHELL}.`];
      case 'needs-app': return ['warn', `Mxdify ${upd.v} needs a newer installer. Download it once from the releases page — after that updates arrive here again.`];
      case 'current': return ['ok', `You’re up to date (${VERSION}).` + (failed ? ` Update ${failed} didn’t start and was rolled back.` : '')];
      case 'error': return ['warn', 'Couldn’t check for updates: ' + upd.msg];
      default: return ['', S.updates.auto === false ? 'Automatic updates are off.' : 'Mxdify checks for updates automatically.'];
    }
  }
  function updatesCard(compact) {
    const [tone, text] = updStatusText();
    if (compact && upd.state !== 'ready' && upd.state !== 'needs-app') return null;
    return h('div', { class: 'card upd' + (tone ? ' ' + tone : ''), style: { padding: '12px 14px', margin: compact ? '0 0 14px' : '6px 0 0', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' } },
      h('div', { style: { flex: '1', minWidth: '220px' } },
        h('b', null, upd.state === 'ready' ? 'Update ready' : 'Updates'),
        h('div', { class: 'd', style: { fontSize: '12.5px', opacity: '.8', marginTop: '2px' } }, text),
        upd.notes && (upd.state === 'ready' || upd.state === 'needs-app') ? h('div', { style: { fontSize: '12px', opacity: '.7', marginTop: '4px', whiteSpace: 'pre-wrap' } }, upd.notes) : null),
      upd.state === 'ready' ? h('button', { class: 'btn primary', onClick: restartForUpdate }, 'Restart now') : null,
      upd.state === 'needs-app' ? h('button', { class: 'btn primary', onClick: () => openUrl(`https://github.com/${LIVE.repo}/releases/latest`) }, 'Get it') : null,
      !compact && liveConfigured() && !IS_WEB ? h('button', { class: 'btn', onClick: () => checkLiveUpdate(true) }, 'Check now') : null);
  }
  function startLiveUpdates() {
    if (IS_WEB || !liveConfigured()) return;
    setTimeout(() => checkLiveUpdate(false), 15000);
    setInterval(() => checkLiveUpdate(false), 3 * 3600 * 1000);
  }

  function boot() {
    checkCommunityViz().catch(() => {});
    setTimeout(() => { for (const [full, r] of Object.entries(S.community || {})) if (r.type === 'extension') loadCommunityScript(full, r); }, 1500);
    if (S.reapplyLook) { delete S.reapplyLook; const t = themeById(S.lookFrom); if (t && t.look) { const saved = S.lookSaved; S.lookFrom = null; selectTheme(t.id); S.lookSaved = saved; save(); } }
    apply();
    buildUI();
    paintUiVars(lastPalette);
    document.addEventListener('keydown', onKey, true);
    // Keys typed inside Mxdify stop at our host, so Spotify shortcuts (space = play) don't fire.
    for (const ev of ['keydown', 'keyup', 'keypress']) uiHost.addEventListener(ev, (e) => e.stopPropagation());
    ['mousemove', 'mousedown', 'wheel', 'touchstart'].forEach((ev) =>
      document.addEventListener(ev, () => {
        state.lastActivity = Date.now();
        if (state.zenOpen && state.zenFromIdle && ev !== 'mousemove') closeZen();
      }, { passive: true, capture: true }));
    let moves = 0;
    document.addEventListener('mousemove', () => { if (state.zenOpen && state.zenFromIdle && ++moves > 8) { moves = 0; closeZen(); } }, { passive: true });
    window.addEventListener('pagehide', () => recordPlay(state.track, state.listenSec));
    window.addEventListener('focus', () => document.documentElement.setAttribute('data-prism-focus', 'true'));
    window.addEventListener('blur', () => document.documentElement.setAttribute('data-prism-focus', 'false'));
    matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', () => S.schedule.mode === 'system' && apply());
    window.addEventListener('storage', (e) => { if (e.key === STORE_KEY) { S = load(); apply(); updateFab(); rerender(); } });
    setInterval(loop, 1000);
    setInterval(() => { try { profileTick(); } catch {} }, 900);
    setInterval(() => { discordTick().catch(() => {}); }, 2000);
    setInterval(() => { try { evalRules(); } catch {} }, 30000);
    setTimeout(() => { try { evalRules(); } catch {} }, 2500);
    setTimeout(startMyExts, 1500);
    startLiveUpdates();
    // made it through start-up: a downloaded update that got this far is good
    if (RUNNING === 'live') setTimeout(() => { try { localStorage.removeItem(BOOT_KEY); localStorage.removeItem('mxdify:live:failed'); } catch {} }, 8000);
    loop();
    console.log(`%c Mxdify ${VERSION} %c loaded — ${MOD}P to customize`, 'background:#7aa2ff;color:#000;border-radius:4px;font-weight:700', 'color:inherit');
  }
  // Apply colors as early as possible to avoid a flash of the default theme.
  try { apply(); } catch {}
  if (document.body) boot();
  else document.addEventListener('DOMContentLoaded', boot, { once: true });
}

/* ------------------------------------------------------------------
 * Live updates (desktop app).
 * The copy of Mxdify built into the app is the "shell". When the updater (inside main) has downloaded a
 * newer, signature-checked Mxdify, the shell runs that instead. If the downloaded copy fails to start
 * twice in a row, it is thrown away and the built-in copy runs again — a bad update can't lock anyone out.
 * The web extension never runs downloaded code (browser-store rules); the store updates it instead.
 * ------------------------------------------------------------------ */
const LIVE_KEY = 'mxdify:live:v1', BOOT_KEY = 'mxdify:live:boot';
const betaOrder = (v) => String(v || '0').replace(/^2\./, '0.1.'); // 2.x came before beta numbering (0.x)
const newerThan = (a, b) => {
  const pa = betaOrder(a).split('.').map(Number), pb = betaOrder(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d > 0; }
  return false;
};
function runBuiltIn() { window.__MXDIFY_LIVE_CHILD__ = null; window.__MXDIFY_RUNNING__ = 'built-in'; main(); }
(function liveBoot() {
  if (window.__MXDIFY_LIVE_CHILD__ === BUILT_VERSION) { window.__MXDIFY_RUNNING__ = 'live'; return main(); } // we are the downloaded copy
  if (window.__PRISM_LOADED__ || window.__MXDIFY_RUNNING__) return;
  window.__MXDIFY_SHELL__ = BUILT_VERSION;
  let live = null;
  try { live = JSON.parse(localStorage.getItem(LIVE_KEY) || 'null'); } catch {}
  const web = /(^|\.)open\.spotify\.com$/.test(location.hostname);
  if (web || !live || !live.code || !newerThan(live.v, BUILT_VERSION) || (live.minShell && newerThan(live.minShell, BUILT_VERSION))) {
    if (live && !web && !newerThan(live.v, BUILT_VERSION)) try { localStorage.removeItem(LIVE_KEY); } catch {} // the app itself is newer now
    return runBuiltIn();
  }
  let tries = 0;
  try { tries = +(localStorage.getItem(BOOT_KEY) || 0); } catch {}
  if (tries >= 2) {
    try { localStorage.removeItem(LIVE_KEY); localStorage.removeItem(BOOT_KEY); localStorage.setItem('mxdify:live:failed', live.v); } catch {}
    console.warn('[Mxdify] live update ' + live.v + ' did not start twice — back to the built-in ' + BUILT_VERSION);
    return runBuiltIn();
  }
  try { localStorage.setItem(BOOT_KEY, String(tries + 1)); } catch {}
  window.__MXDIFY_LIVE_CHILD__ = live.v;
  let fn = null;
  try { fn = new Function(live.code); } catch (e) { fn = null; }
  if (fn) {
    try { fn(); } catch (e) { console.warn('[Mxdify] live update failed:', e); }
    if (window.__MXDIFY_RUNNING__ !== 'live') {
      try { localStorage.removeItem(LIVE_KEY); localStorage.removeItem(BOOT_KEY); localStorage.setItem('mxdify:live:failed', live.v); } catch {}
      window.__PRISM_LOADED__ = false; runBuiltIn();
    }
    return;
  }
  // This Spotify build blocks eval: load the downloaded copy as a script instead.
  const url = URL.createObjectURL(new Blob([live.code], { type: 'text/javascript' }));
  const sc = document.createElement('script');
  sc.src = url;
  sc.onload = () => URL.revokeObjectURL(url);
  sc.onerror = () => runBuiltIn();
  (document.head || document.documentElement).appendChild(sc);
  setTimeout(() => { if (window.__MXDIFY_RUNNING__ !== 'live' && !window.__PRISM_LOADED__) runBuiltIn(); }, 3000);
})();
})();
