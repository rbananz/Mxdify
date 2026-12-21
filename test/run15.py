import asyncio, json, subprocess, time, sys
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
H = 'ab67616d0000%s0123456789abcdef01234567'
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width': 1440, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('https://i.scdn.co/**', lambda r: r.fulfill(path='/home/claude/prism/test/img/ab67616d0000b273sunset.jpg', headers={'Access-Control-Allow-Origin': '*'}))
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1200)
        r = {}
        # 1) media session only offers a tiny data: thumbnail; the player bar image has a srcset with the big one
        await pg.evaluate("""(H) => { navigator.mediaSession.metadata = new MediaMetadata({ title: 'Monster', artist: 'Skillet', artwork: [{ src: 'data:image/png;base64,iVBORw0KGgo=', sizes: '64x64' }] });
          const im = document.getElementById('npimg'); im.src = 'https://i.scdn.co/image/' + H.replace('%s', '4851');
          im.setAttribute('srcset', 'https://i.scdn.co/image/' + H.replace('%s', '4851') + ' 64w, https://i.scdn.co/image/' + H.replace('%s', 'b273') + ' 640w'); }""", H)
        await pg.wait_for_timeout(1600)
        r['case1'] = await pg.evaluate("Mxdify.nowPlaying().cover")
        # 2) media session offers several sizes in a non-standard order
        await pg.evaluate("""(H) => { navigator.mediaSession.metadata = new MediaMetadata({ title: 'Ick', artist: 'Lay Bankz', artwork: [{ src: 'https://i.scdn.co/image/' + H.replace('%s', '4851'), sizes: '' }] });
          const im = document.getElementById('npimg'); im.removeAttribute('srcset'); }""", H)
        await pg.wait_for_timeout(1600)
        r['case2'] = await pg.evaluate("Mxdify.nowPlaying().cover")
        r['zenUrl'] = await pg.evaluate("Mxdify.nowPlaying().cover.replace(/ab67616d0000(4851|1e02)/, 'ab67616d0000b273')")
        # 3) nothing upgradable anywhere (odd desktop format), but the song link is known: look it up
        await pg.route('https://open.spotify.com/oembed**', lambda rt: rt.fulfill(json={'thumbnail_url': 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02' + '0123456789abcdef01234567', 'thumbnail_width': 300}, headers={'Access-Control-Allow-Origin': '*'}))
        await pg.route('https://image-cdn-fa.spotifycdn.com/**', lambda rt: rt.fulfill(path='/home/claude/prism/test/img/ab67616d0000b273sunset.jpg', headers={'Access-Control-Allow-Origin': '*'}))
        await pg.evaluate("""() => { navigator.mediaSession.metadata = new MediaMetadata({ title: 'Awake', artist: 'Skillet', artwork: [{ src: 'https://xpui.app.spotify.com/images/thumb-64/7f3a', sizes: '64x64' }] });
          const im = document.getElementById('npimg'); im.removeAttribute('srcset'); im.src = '/test/img/ab67616d00004851sunset.jpg';
          document.getElementById('nptitle').innerHTML = '<a data-testid=\"context-item-link\" href=\"/album/4aawyAB9vmqN3uQ7FjRGTy?highlight=spotify:track:6rqhFgbbKwnb9MLmUQDhG6\">Awake</a>'; }""")
        await pg.wait_for_timeout(3500)
        r['case3'] = await pg.evaluate("Mxdify.nowPlaying().cover")
        await pg.keyboard.press('Control+Alt+KeyZ'); await pg.wait_for_timeout(1200)
        r['zenArt'] = await pg.evaluate("(() => { const im = [...document.querySelectorAll('*')].map(e => e.shadowRoot).filter(Boolean).map(sr => sr.querySelector('img.art')).find(Boolean); return im ? [im.src, im.naturalWidth] : null })()")
        await pg.keyboard.press('Escape')
        r['errors'] = errs
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
