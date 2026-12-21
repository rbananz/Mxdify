// A minimal Mxdify extension.
(function start() {
  if (!window.Mxdify) return setTimeout(start, 300);
  Mxdify.toast('Hello from my extension!');
  Mxdify.on('apply', (palette) => console.log('[hello] theme accent is', palette.accent));
})();
