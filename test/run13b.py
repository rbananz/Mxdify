import asyncio, json, subprocess, time, sys, base64
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
PAL = {'synthwave': ['#ff4fd8','#170828'], 'rain': ['#8ab4ff','#0c1016'], 'aurora': ['#4dffc3','#06131a'], 'ocean': ['#9db8ff','#081020'], 'liquid': ['#b48cff','#0e0a1c'], 'cover': ['#f2f2f5','#0d0d10'], 'galaxy': ['#8fa8ff','#090a17'], 'lava': ['#ff5a4e','#170a0d']}
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await br.new_page(viewport={'width': 800, 'height': 600})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if 'scene' in m.text.lower() else None)
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1200)
        ids = sys.argv[1:] or list(PAL)
        for sid in ids:
            a, b = PAL[sid]
            for t in (6, 20):
                url = await pg.evaluate(f"Mxdify.scenes.preview('{sid}', {{accent:'{a}', bg:'{b}'}}, 960, 600, {t})")
                if url: open(f'test/shots/sc-{sid}-{t}.jpg', 'wb').write(base64.b64decode(url.split(',')[1]))
                else: errs.append('empty ' + sid)
        print(json.dumps(errs))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
