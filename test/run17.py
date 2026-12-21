import asyncio, json, subprocess, time, sys
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
HASH = '0123456789abcdef01234567'
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width': 1440, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        calls = []
        async def oembed(route):
            calls.append(route.request.url)
            await route.fulfill(json={"thumbnail_url": "https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02" + HASH, "thumbnail_width": 300}, headers={'Access-Control-Allow-Origin': '*'})
        await pg.route('https://open.spotify.com/oembed**', oembed)
        await pg.route('https://image-cdn-ak.spotifycdn.com/**', lambda r: r.fulfill(path='/home/claude/prism/test/img/ab67616d0000b273sunset.jpg', headers={'Access-Control-Allow-Origin': '*', 'Content-Type': 'image/jpeg'}))
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1200)
        # a Spotify where the labels were renamed and no picture can be enlarged
        await pg.evaluate("""() => {
          const w = document.querySelector('[data-testid="now-playing-widget"]'); w.removeAttribute('data-testid');
          const im = document.getElementById('npimg'); im.removeAttribute('data-testid'); im.src = '/test/img/ab67616d00004851sunset.jpg';
          const t = document.getElementById('nptitle'); t.innerHTML = '<a href="/album/4aawyAB9vmqN3uQ7FjRGTy?highlight=spotify:track:6rqhFgbbKwnb9MLmUQDhG6">Monster</a>';
          navigator.mediaSession.metadata = new MediaMetadata({ title: 'Monster', artist: 'Skillet', artwork: [{ src: 'data:image/png;base64,iVBORw0KGgo=', sizes: '64x64' }] });
        }""")
        await pg.wait_for_timeout(3000)
        r = {'cover': await pg.evaluate("Mxdify.nowPlaying().cover"), 'oembedCalls': len(calls), 'asked': calls[:1]}
        await pg.evaluate("Mxdify.__zenTest && 0"); await pg.keyboard.press('Control+Alt+KeyZ'); await pg.wait_for_timeout(2500)
        r['zen'] = await pg.evaluate("(() => { const z = document.getElementById('prism-zen').shadowRoot.querySelector('.art'); return z ? [z.src.slice(0, 90), z.naturalWidth] : null })()")
        await pg.keyboard.press('Escape')
        # an older history entry with no link still gets the sharp cover through the song-title memory
        r['shelfCover'] = await pg.evaluate("(() => { const el = document.createElement('div'); return Mxdify.__debugSharp ? Mxdify.__debugSharp('/img/x4851.jpg', '', 'Monster', 'Skillet') : 'n/a' })()")
        r['diag'] = await pg.evaluate("Mxdify.diagnostics ? Mxdify.diagnostics().split('\\n').filter(l => /Cover|bar img/.test(l)).join(' | ') : 'n/a'")
        r['errors'] = errs
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
