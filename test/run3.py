import asyncio, json, subprocess, time, sys
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8767'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
B='http://localhost:8767/test/'
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width':1440,'height':900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        # simulate an existing 1.1 user with the old floating button + keep headers
        await pg.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('prism:settings:v1', JSON.stringify({v:1, fab:{show:true, position:'bottom-right'}, headers:'keep'}))}")
        await pg.goto(B+'mock.html'); await pg.wait_for_timeout(2500)
        r={}
        r['migrated']=await pg.evaluate("[Prism.settings.v, Prism.settings.fab.position, Prism.settings.headers]")
        r['topbtn']=await pg.evaluate("(()=>{const b=document.getElementById('prism-topbtn'); return b && b.nextElementSibling && b.nextElementSibling.getAttribute('data-testid')})()")
        r['fabVisible']=await pg.evaluate("getComputedStyle(document.getElementById('prism-ui').shadowRoot.querySelector('.fab')).display")
        r['headerTinted']=await pg.evaluate("[document.querySelector('.home-header').hasAttribute('data-prism-header'), getComputedStyle(document.querySelector('.home-header')).backgroundColor]")
        await pg.screenshot(path='shots/30-midnight-fixed.png')
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(500)
        r['panelOpensFromTopbar']=await pg.evaluate("document.getElementById('prism-ui').shadowRoot.querySelector('.panel').classList.contains('open')")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
        await pg.evaluate("Prism.useTheme('starlight')"); await pg.wait_for_timeout(3000)
        r['cleared']=await pg.evaluate("[...document.querySelectorAll('[data-prism-clear]')].map(e=>e.className||e.tagName)")
        r['mainViewBg']=await pg.evaluate("getComputedStyle(document.querySelector('.Root__main-view')).backgroundColor")
        await pg.screenshot(path='shots/31-starlight-fixed.png')
        await pg.evaluate("Prism.useTheme('fireflies')"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='shots/32-fireflies-fixed.png')
        await pg.evaluate("Prism.useTheme('deepsea')"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='shots/33-deepsea-fixed.png')
        r['diag']=(await pg.evaluate("Prism.diagnose()")).split('\n')[-14:]
        await pg.evaluate("Prism.useTheme('nord')"); await pg.wait_for_timeout(1500)
        r['clearedAfterPlain']=await pg.evaluate("document.querySelectorAll('[data-prism-clear]').length")
        r['errors']=errs
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
