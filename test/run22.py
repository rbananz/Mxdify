"""Visualizer looks: each built-in full screen with the helper's test groove, shot on a kick and between kicks.
Also checks that kicks arrive from the helper (kick strength 'p') and that VA.kick jumps and decays fast."""
import asyncio, json, os, subprocess, time, sys
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
env = dict(os.environ, MXDIFY_AUDIO_TEST='1', MXDIFY_PRESENCE_ORIGINS='http://localhost:8777', XDG_RUNTIME_DIR='/tmp/fakexdg')
subprocess.run(['pkill', '-f', 'mxd presence']); time.sleep(0.3)
helper = subprocess.Popen(['/tmp/mxd', 'presence'], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
IDS = sys.argv[1:] or ['halo', 'bars', 'pulsar', 'scope', 'starburst', 'aurora', 'retro', 'orbit']
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width': 1280, 'height': 760}, device_scale_factor=1)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script("localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'northern', lookFrom:'northern'}))")
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1500)
        await pg.evaluate("Mxdify.visualizer.open('halo')"); await pg.wait_for_timeout(2500)
        # sample kick over 3 s
        trace = await pg.evaluate("""new Promise(res => { const out = []; const t0 = performance.now();
          const f = () => { const a = Mxdify.visualizer.audio(); out.push([Math.round(performance.now() - t0), +(a.kick || 0).toFixed(2), a.beat && !(out.length && out[out.length-1][2]) ? 1 : 0]);
            if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(out); }; f(); })""")
        beats = [t for t, k, b in trace if b]; peaks = [k for t, k, b in trace if b]
        r = {'live': await pg.evaluate("Mxdify.visualizer.audio().live"), 'beatsIn3s': len(beats), 'kickOnBeat': peaks[:6],
             'kick150msLater': [next((k for t, k, b in trace if t >= bt + 150), None) for bt in beats[:4]]}
        for vid in IDS:
            await pg.evaluate(f"Mxdify.visualizer.open('{vid}')"); await pg.wait_for_timeout(1800)
            await pg.wait_for_function("Mxdify.visualizer.audio().kick > 0.5", timeout=4000)
            await pg.wait_for_timeout(30)
            await pg.screenshot(path=f'shots/220-{vid}-kick.png')
            await pg.wait_for_function("Mxdify.visualizer.audio().kick < 0.08", timeout=4000)
            await pg.screenshot(path=f'shots/220-{vid}-calm.png')
        r['errors'] = errs
        print(json.dumps(r, indent=1))
        await br.close()
asyncio.run(main()); helper.kill(); srv.kill()
