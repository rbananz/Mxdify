// Runs before prism.js in the same content-script world.
// 1) Lets Mxdify read album-art pixels even if the image CDN blocks CORS (fetched by the background worker).
// 2) Toolbar button toggles the Mxdify panel.
window.__PRISM_FETCH_IMAGE__ = (url) =>
  new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: 'mxdify:fetch-image', url }, (res) => {
      if (chrome.runtime.lastError || !res || !res.ok) reject(new Error((res && res.error) || 'image fetch failed'));
      else resolve(res.dataUrl);
    });
  });
chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === 'mxdify:toggle' && window.Mxdify) window.Mxdify.toggle();
});

// Lyrics (lrclib.net) and the community gallery (GitHub, jsDelivr) go through the background worker
// whenever the page itself can't reach them.
window.__MXDIFY_FETCH__ = (url, as = 'json') =>
  new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: 'mxdify:fetch', url, as }, (res) => {
      if (chrome.runtime.lastError || !res || !res.ok) reject(new Error((res && res.error) || 'fetch failed'));
      else resolve(res.body);
    });
  });

// Discord status: talk to the Mxdify helper on this computer through the background worker.
window.__MXDIFY_LOCAL__ = (path, body) =>
  new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: 'mxdify:local', path, body }, (res) => {
      if (chrome.runtime.lastError || !res) reject(new Error('helper-offline'));
      else if (!res.ok) reject(new Error(res.error || 'helper-offline'));
      else resolve(res.body);
    });
  });
