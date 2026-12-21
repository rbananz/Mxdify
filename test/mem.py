"""Memory check: how much the renderer (JS heap + canvases) and the whole browser use, in each situation.
Prints a table; with --json writes the numbers to /tmp/mem.json."""
import asyncio, json, os, subprocess, time, sys
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
env = dict(os.environ, MXDIFY_AUDIO_TEST='1', MXDIFY_PRESENCE_ORIGINS='http://localhost:8777', XDG_RUNTIME_DIR='/tmp/fakexdg')
subprocess.run(['pkill', '-f', 'mxd presence']); time.sleep(0.3)
helper = subprocess.Popen(['/tmp/mxd', 'presence'], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
SR = "document.getElementById('prism-ui').shadowRoot"
CANVAS = """(() => { let px2d = 0, pxgl = 0, n = 0, strs = 0;
  const walk = (root) => { for (const c of root.querySelectorAll('canvas')) { n++; const gl = c.__gl; (c.getAttribute('id') === 'prism-scene' ? (pxgl += c.width * c.height) : (px2d += c.width * c.height)); }
    for (const e of root.querySelectorAll('*')) if (e.shadowRoot) walk(e.shadowRoot); };
  walk(document);
  return { canvases: n, canvasMB: +((px2d * 4 + pxgl * 4 * 3) / 1048576).toFixed(1), nodes: document.getElementsByTagName('*').length }; })()"""
def rss_tree(pid):
    # all processes under the browser: sum of proportional set size (PSS) so shared pages count once
    kids = subprocess.run(['pgrep', '-P', str(pid)], capture_output=True, text=True).stdout.split()
    tot = 0
    for k in [str(pid)] + kids:
        tot += rss_tree(int(k)) if k != str(pid) else 0
        try:
            with open(f'/proc/{k}/smaps_rollup') as f:
                for line in f:
                    if line.startswith('Pss:'): tot += int(line.split()[1]) if k == str(pid) else 0
        except Exception: pass
    return tot
def pss_all(root):
    pids = [root]; i = 0
    while i < len(pids):
        pids += [int(x) for x in subprocess.run(['pgrep', '-P', str(pids[i])], capture_output=True, text=True).stdout.split()]; i += 1
    tot = 0
    for p in pids:
        try:
            for line in open(f'/proc/{p}/smaps_rollup'):
                if line.startswith('Pss:'): tot += int(line.split()[1])
        except Exception: pass
    return tot / 1024
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'])
        bpid = int(subprocess.run(['pgrep', '-o', '-f', 'swiftshader'], capture_output=True, text=True).stdout.split()[0])
        pg = await br.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
        cdp = await pg.context.new_cdp_session(pg); await cdp.send('Performance.enable')
        rows = []
        async def snap(name, settle=2500):
            await pg.wait_for_timeout(settle)
            await pg.evaluate("window.gc && gc()"); await pg.wait_for_timeout(300)
            m = {x['name']: x['value'] for x in (await cdp.send('Performance.getMetrics'))['metrics']}
            c = await pg.evaluate(CANVAS)
            rows.append({'step': name, 'heapMB': round(m['JSHeapUsedSize'] / 1048576, 1), **c, 'browserMB': round(pss_all(bpid))})
        await pg.goto('http://localhost:8777/test/mock.html?nomx=1'); await snap('Spotify alone (mock)')
        await pg.add_init_script("localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'northern', lookFrom:'northern'}))")
        await pg.goto('http://localhost:8777/test/mock.html'); await snap('Mxdify idle, theme with scene', 3500)
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(800)
        host = pg.locator('#prism-ui')
        for tab in ['Look', 'Extras', 'Profile', 'Insights']:
            b = host.locator('.pt-tabs button', has_text=tab)
            if await b.count(): await b.first.click(); await pg.wait_for_timeout(900)
        await host.locator('.pt-tabs button', has_text='Look').click(); await pg.wait_for_timeout(500)
        for sub in await host.locator('.pt-sub button').all():
            await sub.click(); await pg.wait_for_timeout(700)
            for _ in range(6): await pg.mouse.wheel(0, 900); await pg.wait_for_timeout(150)
        await snap('after browsing every tab')
        await pg.evaluate("Mxdify.visualizer.open('sphere')"); await snap('visualizer full screen')
        await pg.evaluate("Mxdify.visualizer.close && Mxdify.visualizer.close()"); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(300)
        await snap('everything closed again', 13000)
        await br.close()
        hdr = ['step', 'heapMB', 'canvasMB', 'canvases', 'nodes', 'browserMB']
        print(' | '.join(hdr))
        for r in rows: print(' | '.join(str(r[k]) for k in hdr))
        if '--json' in sys.argv: json.dump(rows, open('/tmp/mem.json', 'w'))
asyncio.run(main()); helper.kill(); srv.kill()
