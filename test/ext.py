import asyncio, json, sys, tempfile, pathlib
from playwright.async_api import async_playwright
WINDOW_MODE = "try{const k='prism:settings:v1';const s=JSON.parse(localStorage.getItem(k)||'{}');s.fab=Object.assign({},s.fab,{mode:'window'});localStorage.setItem(k,JSON.stringify(s));}catch(e){}"
ROOT = pathlib.Path('/home/claude/prism')
html = (ROOT/'test/mock-plain.html').read_text().replace('src="img/', 'src="https://i.scdn.co/image/')
async def main():
    async with async_playwright() as p:
        ctx = await p.chromium.launch_persistent_context(tempfile.mkdtemp(), executable_path='/usr/bin/google-chrome', headless=False,
            args=['--headless=new', '--no-sandbox', f'--disable-extensions-except={ROOT/"extension"}', f'--load-extension={ROOT/"extension"}'], viewport={'width':1440,'height':900})
        async def img(route):
            name = route.request.url.rsplit('/',1)[-1]
            f = ROOT/'test/img'/name
            # no CORS header on purpose → forces the background-worker fallback
            await route.fulfill(path=str(f), content_type='image/jpeg') if f.exists() else await route.abort()
        await ctx.route('https://open.spotify.com/**', lambda r: r.fulfill(body=html, content_type='text/html'))
        await ctx.route('https://i.scdn.co/**', img)
        await asyncio.sleep(1.5)
        workers = [w.url for w in ctx.service_workers]
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(WINDOW_MODE)  # window layout; run16/run18 cover page mode
        await pg.goto('https://open.spotify.com/album/x'); await pg.wait_for_timeout(2000)
        r = {'workers': workers}
        r['injected'] = await pg.evaluate("!!document.getElementById('prism-theme') && !!document.getElementById('prism-ui')")
        r['bg'] = await pg.evaluate("getComputedStyle(document.querySelector('.Root__main-view')).backgroundColor")
        await pg.keyboard.press('Control+Alt+KeyP'); await pg.wait_for_timeout(500)
        r['panelOpen'] = await pg.evaluate("document.getElementById('prism-ui').shadowRoot.querySelector('.panel').classList.contains('open')")
        await pg.keyboard.press('Escape')
        # switch dynamic colors on through the UI
        host = pg.locator('#prism-ui')
        await pg.keyboard.press('Control+Alt+KeyP'); await pg.wait_for_timeout(300)
        await host.locator('nav button', has_text='Colors').click()
        await host.locator('.seg button', has_text='Full palette').click()
        await pg.wait_for_timeout(3000)
        r['dynAccent'] = await pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--prism-accent')")
        r['errors'] = errs
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
        await pg.screenshot(path=str(ROOT/'test/shots/ext-web.png'))
        print(json.dumps(r, indent=1))
        await ctx.close()
asyncio.run(main())
