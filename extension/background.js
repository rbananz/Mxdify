const ALLOWED = /^https:\/\/([a-z0-9-]+\.)*(scdn\.co|spotifycdn\.com)\//i;

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== 'mxdify:fetch-image') return;
  if (!ALLOWED.test(String(msg.url))) { sendResponse({ ok: false, error: 'host not allowed' }); return; }
  (async () => {
    try {
      const res = await fetch(msg.url);
      const type = res.headers.get('content-type') || 'image/jpeg';
      const bytes = new Uint8Array(await res.arrayBuffer());
      let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      sendResponse({ ok: true, dataUrl: `data:${type};base64,${btoa(bin)}` });
    } catch (e) {
      sendResponse({ ok: false, error: String(e) });
    }
  })();
  return true; // async response
});

const FETCH_OK = /^https:\/\/(lrclib\.net\/api\/|api\.github\.com\/|raw\.githubusercontent\.com\/|cdn\.jsdelivr\.net\/gh\/|open\.spotify\.com\/oembed\?)/;
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== 'mxdify:fetch') return;
  if (!FETCH_OK.test(String(msg.url))) { sendResponse({ ok: false, error: 'host not allowed' }); return; }
  fetch(msg.url)
    .then(async (r) => sendResponse({ ok: true, body: r.status === 404 ? null : msg.as === 'text' ? await r.text() : await r.json() }))
    .catch((e) => sendResponse({ ok: false, error: String(e) }));
  return true;
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== 'mxdify:local') return;
  if (msg.path !== '/status' && msg.path !== '/presence') { sendResponse({ ok: false, error: 'not allowed' }); return; }
  const opts = msg.body === undefined ? undefined : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(msg.body) };
  fetch('http://127.0.0.1:47851' + msg.path, opts)
    .then(async (r) => (r.ok ? sendResponse({ ok: true, body: await r.json() }) : sendResponse({ ok: false, error: (await r.text()).trim() })))
    .catch(() => sendResponse({ ok: false, error: 'helper-offline' }));
  return true;
});

chrome.action.onClicked.addListener(async (tab) => {
  if (tab.url && tab.url.startsWith('https://open.spotify.com')) {
    chrome.tabs.sendMessage(tab.id, { type: 'mxdify:toggle' }).catch(() => {});
  } else {
    chrome.tabs.create({ url: 'https://open.spotify.com/' });
  }
});
