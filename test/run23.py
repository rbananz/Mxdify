"""3D visualizers: each one full screen (shot on a kick), in the gallery, as wallpaper; one shared WebGL context;
that context is let go after closing; the Blank 3D template runs; shader errors show as a message, not a crash."""
import asyncio, json, os, subprocess, time, sys
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
env = dict(os.environ, MXDIFY_AUDIO_TEST='1', MXDIFY_PRESENCE_ORIGINS='http://localhost:8777', XDG_RUNTIME_DIR='/tmp/fakexdg')
subprocess.run(['pkill', '-f', 'mxd presence']); time.sleep(0.3)
helper = subprocess.Popen(['/tmp/mxd', 'presence'], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
IDS = ['sphere', 'tunnel', 'terrain', 'city']
COUNT_GL = """(() => { window.__glMade = window.__glMade || 0; return window.__glMade; })()"""
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await br.new_page(viewport={'width': 1280, 'height': 760}, device_scale_factor=1)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and 'favicon' not in (m.location or {}).get('url', '') and 'ERR_CONNECTION' not in m.text and errs.append(m.text))
        await pg.add_init_script("""localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'northern', lookFrom:'northern', viz: {id: 'halo'}}));
          const _gc = HTMLCanvasElement.prototype.getContext; window.__glMade = 0;
          HTMLCanvasElement.prototype.getContext = function (t, o) { if (/webgl/.test(t) && !this.__counted && !this.id) { this.__counted = 1; window.__glMade++; } return _gc.call(this, t, o); };""")
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1500)
        r = {'defaultSwitchedTo3d': await pg.evaluate("JSON.parse(localStorage.getItem('prism:settings:v1') || '{}').viz?.id || Mxdify.get && Mxdify.get('viz.id')")}
        for vid in IDS:
            await pg.evaluate(f"Mxdify.visualizer.open('{vid}')"); await pg.wait_for_timeout(2500)
            await pg.wait_for_function("Mxdify.visualizer.audio().kick > 0.6", timeout=5000); await pg.wait_for_timeout(25)
            await pg.screenshot(path=f'shots/230-{vid}-kick.png')
            await pg.wait_for_function("Mxdify.visualizer.audio().kick < 0.08", timeout=5000)
            await pg.screenshot(path=f'shots/230-{vid}-calm.png')
            # is something actually drawn (not a blank background)?
            r['lit_' + vid] = await pg.evaluate("""(() => { const c = document.getElementById('prism-ui').shadowRoot ? null : null;
              const sr = [...document.querySelectorAll('*')].map(e => e.shadowRoot).filter(Boolean).find(s => s.querySelector('.vz'));
              const cv = sr.querySelector('.vz canvas'); const t = document.createElement('canvas'); t.width = 160; t.height = 95;
              const x = t.getContext('2d'); x.drawImage(cv, 0, 0, 160, 95); const d = x.getImageData(0, 0, 160, 95).data;
              let lit = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i+1] + d[i+2] > 160) lit++; return lit; })()""")
        r['err_full'] = await pg.evaluate("[...document.querySelectorAll('*')].map(e => e.shadowRoot).filter(Boolean).find(s => s.querySelector('.vz')).querySelector('.err').style.display")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
        # gallery: all cards at once, still one WebGL context for visualizers
        host = pg.locator('#prism-ui')
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(600)
        await host.locator('.pt-tabs button', has_text='Look').click(); await pg.wait_for_timeout(300)
        await host.locator('.pt-sub button', has_text='Visualizer').click(); await pg.wait_for_timeout(3000)
        r['glWhileGallery'] = await pg.evaluate("Mxdify.visualizer.gl()")
        await pg.screenshot(path='shots/231-gallery.png')
        r['glContextsMade'] = await pg.evaluate(COUNT_GL)
        r['chips3d'] = await pg.evaluate("[...document.querySelectorAll('*')].map(e => e.shadowRoot).filter(Boolean).reduce((n, s) => n + s.querySelectorAll('.t-3d').length, 0)")
        # wallpaper
        await pg.evaluate("Mxdify.set('background.vizId', 'tunnel'); Mxdify.set('background.type', 'visualizer')"); await pg.wait_for_timeout(300)
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='shots/232-wallpaper.png')
        await pg.evaluate("Mxdify.set('background.type', 'scene')"); await pg.wait_for_timeout(11500)
        r['glAfterClosing'] = await pg.evaluate("Mxdify.visualizer.gl()")
        # blank 3D template and a broken shader, through the snapshot path and a card
        r['blank3d'] = await pg.evaluate("""(async () => { const b = await Mxdify.visualizer.snapshot(Mxdify.visualizer.templates()['Blank 3D']); return b ? b.size : 0; })()""")
        r['badShader'] = await pg.evaluate("""(async () => { const b = await Mxdify.visualizer.snapshot('return { gl: true, draw(v) { v.program("void main(){ oops }", "void main(){}"); } };'); return b === null; })()""")
        r['errors'] = errs
        print(json.dumps(r, indent=1))
        await br.close()
asyncio.run(main()); helper.kill(); srv.kill()
