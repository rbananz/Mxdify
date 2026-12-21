import asyncio, json, subprocess, time, sys
from playwright.async_api import async_playwright
WINDOW_MODE = "try{const k='prism:settings:v1';const s=JSON.parse(localStorage.getItem(k)||'{}');s.fab=Object.assign({},s.fab,{mode:'window'});localStorage.setItem(k,JSON.stringify(s));}catch(e){}"
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
IMG = open('/home/claude/prism/test/img/ab67616d0000b273sunset.jpg', 'rb').read()
THEMES = ['neondrive', 'rainglass', 'northern', 'moonlit', 'liquid', 'livingcover', 'andromeda', 'lavalamp']
only = sys.argv[1:] or THEMES

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await br.new_page(viewport={'width': 1440, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        logs = []; pg.on('console', lambda m: logs.append(m.text) if 'scene' in m.text.lower() else None)
        await pg.add_init_script("localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'midnight'}))")
        await pg.add_init_script(WINDOW_MODE)  # window layout; run16 covers page mode
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1500)
        r = {}
        for t in only:
            await pg.evaluate(f"Mxdify.useTheme('{t}')"); await pg.wait_for_timeout(2600)
            r[t] = await pg.evaluate("(() => { const c = document.getElementById('prism-scene'); return c ? c.width + 'x' + c.height : 'no canvas' })()")
            await pg.screenshot(path=f'shots/13-{t}.png')
        if not sys.argv[1:]:
            await pg.click('#prism-topbtn'); await pg.wait_for_timeout(500)
            await pg.locator('#prism-ui nav button', has_text='Themes').click(); await pg.wait_for_timeout(1500)
            await pg.screenshot(path='shots/130-themes-tab.png')
            await pg.locator('#prism-ui nav button', has_text='Background').click(); await pg.wait_for_timeout(1500)
            await pg.screenshot(path='shots/131-bg-tab.png')
        r['errors'] = errs; r['logs'] = logs[:5]
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
