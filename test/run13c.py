import asyncio, json, subprocess, time, sys, base64
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await br.new_page(viewport={'width': 800, 'height': 600})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text[:600]) if 'scene' in m.text.lower() else None)
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1200)
        ids = sys.argv[1:]
        for tid in ids:
            res = await pg.evaluate("""(tid) => { const t = Mxdify.themes.find(x => x.id === tid); const sc = t.look.background.scene; return [sc, Mxdify.scenes.preview(sc, t.colors, 960, 600, 22)]; }""", tid)
            if res[1]: open(f'test/shots/sc2-{tid}.jpg', 'wb').write(base64.b64decode(res[1].split(',')[1]))
            else: errs.append('empty ' + tid)
        print(json.dumps(errs)[:3000])
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
