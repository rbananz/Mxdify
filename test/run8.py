import asyncio, json, subprocess, time, sys
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8773'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width':1440,'height':900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script("localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'autumn'}))")
        await pg.goto('http://localhost:8773/test/mock.html'); await pg.wait_for_timeout(500)
        # Spotify-green leftovers like the user's screenshot: glowing ring + green icon
        await pg.evaluate("""(()=>{ const lib=document.querySelector('.lib-item');
          lib.insertAdjacentHTML('beforeend','<div id="ring" style="margin-left:auto;width:44px;height:44px;border-radius:50%;box-shadow:0 0 18px rgba(30,215,96,.55)"></div><svg id="eq" width="16" height="16" style="fill:#1ed760"><rect width="4" height="16"/><rect x="6" width="4" height="10"/></svg>'); })()""")
        await pg.evaluate("Prism.useTheme('autumn')"); await pg.wait_for_timeout(9000)
        r={}
        r['ringRecolored']=await pg.evaluate("[document.getElementById('ring').hasAttribute('data-prism-recolor'), getComputedStyle(document.getElementById('ring')).boxShadow]")
        r['eqRecolored']=await pg.evaluate("document.getElementById('eq').hasAttribute('data-prism-recolor')")
        r['artworkUntouched']=await pg.evaluate("document.querySelectorAll('img[data-prism-recolor]').length===0 && !document.querySelector('.lib-item[data-prism-recolor]')")
        await pg.screenshot(path='shots/90-recolor.png', clip={'x':0,'y':60,'width':320,'height':140})
        # Fix tool on the ring -> Spotify's own design
        await pg.keyboard.press('Control+Alt+KeyF'); await pg.wait_for_timeout(200)
        b=await pg.locator('#ring').bounding_box()
        await pg.mouse.move(b['x']+22,b['y']+22); await pg.wait_for_timeout(150); await pg.mouse.click(b['x']+22,b['y']+22); await pg.wait_for_timeout(800)
        r['fixRing']=await pg.evaluate("document.getElementById('prism-ui').shadowRoot.querySelector('.fixbox .ct').textContent")
        await pg.screenshot(path='shots/91-fix-dialog.png')
        await pg.locator('#prism-ui .fixbox button', has_text='Leave it').click(timeout=5000)
        # Fix tool on something Prism changes (soft depth shadow on the main panel)
        await pg.keyboard.press('Control+Alt+KeyF'); await pg.wait_for_timeout(200)
        await pg.mouse.move(1100,600); await pg.wait_for_timeout(100)
        for _ in range(12): await pg.keyboard.press('ArrowUp')
        tgt=await pg.evaluate("document.getElementById('prism-ui').shadowRoot.querySelector('.pick-tip code').textContent")
        await pg.mouse.click(1100,600, button='left')  # note: clicking re-targets to element under cursor
        await pg.wait_for_timeout(1200)
        r['fixPanelTitle']=await pg.evaluate("document.getElementById('prism-ui').shadowRoot.querySelector('.fixbox .ct')?.textContent")
        r['fixPanelCulprits']=await pg.evaluate("[...document.getElementById('prism-ui').shadowRoot.querySelectorAll('.fixbox .chip code')].map(c=>c.textContent)")
        await pg.screenshot(path='shots/92-fix-prism.png')
        # Match my music must not replace the theme's effect
        await pg.keyboard.press('Escape')
        await pg.evaluate("document.getElementById('prism-ui').shadowRoot.querySelector('.modal')?.remove(); Prism.useTheme('starlight'); Prism.set('dynamic','album-smart')"); await pg.wait_for_timeout(3500)
        r['smartKeepsTheme']=await pg.evaluate("Prism.diagnose().split('\\n').find(l=>l.startsWith('Effect')).slice(0,40)")
        await pg.evaluate("Prism.set('smartFx', true)"); await pg.wait_for_timeout(1500)
        r['smartWhenAsked']=await pg.evaluate("Prism.diagnose().split('\\n').find(l=>l.startsWith('Effect')).slice(0,40)")
        r['errors']=errs
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
