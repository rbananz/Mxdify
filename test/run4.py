import asyncio, json, subprocess, time, sys
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8769'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
B='http://localhost:8769/test/'
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width':1440,'height':900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(B+'mock.html'); await pg.wait_for_timeout(1800)
        r={}
        r['coach']=await pg.evaluate("!!document.getElementById('prism-ui').shadowRoot.querySelector('.coach')")
        await pg.screenshot(path='shots/40-coach.png')
        await pg.locator('#prism-ui .coach button', has_text='Got it').click(); await pg.wait_for_timeout(300)
        r['onboarded']=await pg.evaluate("[Prism.settings.onboarded, !!document.getElementById('prism-ui').shadowRoot.querySelector('.coach')]")
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(600)
        await pg.screenshot(path='shots/41-themes.png')
        host=pg.locator('#prism-ui')
        await host.locator('nav button', has_text='Effects').click(); await pg.wait_for_timeout(1500)
        r['previewCanvases']=await pg.evaluate("document.getElementById('prism-ui').shadowRoot.querySelectorAll('canvas.fxprev').length")
        r['previewDrawn']=await pg.evaluate("""(()=>{const c=document.getElementById('prism-ui').shadowRoot.querySelector('canvas.fxprev[data-fx=snow]'); const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for(let i=3;i<d.length;i+=4) if(d[i]>0) n++; return n})()""")
        await pg.screenshot(path='shots/42-effects.png')
        await host.locator('nav button', has_text='Extensions').click(); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/43-extensions.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        # coverage fallback: opaque panels hide the "behind" layer
        await pg.evaluate("Prism.useTheme('starlight')"); await pg.wait_for_timeout(500)
        await pg.evaluate("Prism.settings.lookFrom=null; Prism.set('background.panelAlpha', 100)"); await pg.wait_for_timeout(6000)
        r['fallback']=await pg.evaluate("({layerSetting: Prism.settings.effect.layer, z: document.getElementById('prism-fx').style.zIndex, diag: Prism.diagnose().split('\\n').find(l=>l.startsWith('Effect'))})")
        await pg.screenshot(path='shots/44-starlight-front-fallback.png')
        await pg.evaluate("Prism.set('background.panelAlpha', 38); Prism.useTheme('blossom')"); await pg.wait_for_timeout(2000)
        await pg.screenshot(path='shots/45-blossom.png')
        # floating fallback when no top bar anchor
        await pg.evaluate("document.querySelector('[data-testid=user-widget-link]').remove(); document.querySelectorAll('[aria-label]').forEach(e=>{ if(/New|Friend/.test(e.getAttribute('aria-label'))) e.remove() }); document.getElementById('prism-topbtn').remove()")
        await pg.wait_for_timeout(9000)
        r['floatingFallback']=await pg.evaluate("getComputedStyle(document.getElementById('prism-ui').shadowRoot.querySelector('.fab')).display")
        await pg.screenshot(path='shots/46-floating.png')
        r['errors']=errs
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
