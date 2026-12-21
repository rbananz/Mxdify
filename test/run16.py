import asyncio, json, subprocess, time, sys
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
SR = "document.getElementById('prism-ui').shadowRoot"
RECTS = """() => { const p = %s.querySelector('.panel'); const a = p.getBoundingClientRect(), b = document.querySelector('.Root__main-view').getBoundingClientRect();
  return { mode: p.className, panel: [a.left, a.top, a.width, a.height].map(Math.round), main: [b.left, b.top, b.width, b.height].map(Math.round), scrim: %s.querySelector('.scrim').classList.contains('open') } }""" % (SR, SR)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await br.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script("localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'northern', lookFrom:'northern'}))")
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1800)
        r = {}
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(700)
        r['open'] = await pg.evaluate(RECTS)
        r['btnOn'] = await pg.evaluate("document.getElementById('prism-topbtn').classList.contains('prism-on')")
        await pg.screenshot(path='shots/160-page-home.png')
        host = pg.locator('#prism-ui')
        await host.locator('.pt-tabs button', has_text='Look').click(); await pg.wait_for_timeout(900)
        r['sub'] = await pg.evaluate(SR + ".querySelector('.pt-sub')?.innerText.replace(/\\n+/g, ' | ')")
        await pg.screenshot(path='shots/161-page-themes.png')
        await host.locator('.pt-sub button', has_text='Profile').click(); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/162-page-profile.png')
        await host.locator('.pt-tabs button', has_text='Insights').click(); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/163-page-insights.png')
        # follows the main view when the window changes size
        await pg.set_viewport_size({'width': 1200, 'height': 800}); await pg.wait_for_timeout(900)
        r['resized'] = await pg.evaluate(RECTS)
        await pg.set_viewport_size({'width': 1440, 'height': 900}); await pg.wait_for_timeout(600)
        # clicking something in the library navigates away: the page closes
        await pg.evaluate("""() => { const a = document.createElement('a'); a.href = '#playlist'; a.id = 'libitem'; a.textContent = 'Liked Songs'; a.addEventListener('click', (e) => e.preventDefault()); document.querySelector('.Root__nav-bar').append(a); }""")
        await pg.click('#libitem'); await pg.wait_for_timeout(500)
        r['closedOnNavigate'] = await pg.evaluate("!%s.querySelector('.panel').classList.contains('open')" % SR)
        # the player bar does not close it
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(500)
        await pg.click('#pp'); await pg.wait_for_timeout(300)
        r['stillOpenAfterPlayer'] = await pg.evaluate("%s.querySelector('.panel').classList.contains('open')" % SR)
        # window mode
        await host.locator('.pt-actions button[title="Open as a window instead"]').click(); await pg.wait_for_timeout(900)
        r['window'] = await pg.evaluate(RECTS)
        r['savedMode'] = await pg.evaluate("Mxdify.settings.fab.mode")
        await pg.screenshot(path='shots/164-window.png')
        await host.locator('.winbtns button[title="Open as a page inside Spotify"]').click(); await pg.wait_for_timeout(900)
        r['backToPage'] = await pg.evaluate(RECTS)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        r['escCloses'] = await pg.evaluate("!%s.querySelector('.panel').classList.contains('open')" % SR)
        r['errors'] = errs
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
