"""Startup animation: shows while Spotify loads, draws the logo, leaves once the main area exists,
never takes clicks, and stays off when turned off in Extras. Also saves frames for a quick look."""
import asyncio, json, subprocess, sys, time
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
SP = "document.getElementById('mxdify-splash')"
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width': 1280, 'height': 800}, device_scale_factor=2)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script("window.__mxdifySplashHold = !sessionStorage.getItem('seeded');")
        await pg.add_init_script("if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'northern'})); }")
        await pg.goto('http://localhost:8777/test/mock.html', wait_until='commit')
        await pg.wait_for_function(SP + " !== null", timeout=5000)
        r = {'shown': True}
        # freeze the animation and step through it for pictures
        await pg.evaluate("document.getElementById('mxdify-splash').shadowRoot.getAnimations().forEach(a => a.pause())")
        for i, ms in enumerate([0, 250, 500, 750, 1000, 1300]):
            await pg.evaluate(f"document.getElementById('mxdify-splash').shadowRoot.getAnimations().forEach(a => {{ a.currentTime = {ms}; }})")
            await pg.screenshot(path=f'shots/200-splash-{i}.png')
        r['pointerEvents'] = await pg.evaluate(SP + ".style.pointerEvents")
        await pg.evaluate("document.getElementById('mxdify-splash').shadowRoot.getAnimations().forEach(a => a.play()); window.__mxdifySplashHold = false")
        t0 = time.time()
        await pg.wait_for_function(SP + " === null", timeout=6000)
        r['goneAfter'] = round(time.time() - t0, 2)
        # turned off
        await pg.evaluate("Mxdify.set('startup.splash', false)"); await pg.wait_for_timeout(300)
        await pg.reload(wait_until='commit'); await pg.wait_for_timeout(700)
        r['offRespected'] = await pg.evaluate(SP + " === null")
        r['brandTile'] = await pg.evaluate("(() => { const s = document.getElementById('prism-ui'); return !!s && !!s.shadowRoot.querySelector('.mark.full svg path.m') })()")
        r['errors'] = errs
        print(json.dumps(r, indent=1))
        ok = r['pointerEvents'] == 'none' and r['goneAfter'] < 4 and r['offRespected'] and r['brandTile'] and not errs
        print('PASS' if ok else 'FAIL')
        await br.close()
    srv.terminate(); sys.exit(0 if ok else 1)
asyncio.run(main())
