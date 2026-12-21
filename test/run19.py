"""Visualizers end to end: the helper's test signal → live audio in the page; every built-in draws without
errors; full screen, wallpaper, player-bar button; your own visualizer in the editor (error, fix, save);
a community visualizer installs after consent; and the stand-in keeps moving when the helper stops."""
import asyncio, json, os, subprocess, time, sys
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
env = dict(os.environ, MXDIFY_AUDIO_TEST='1', MXDIFY_PRESENCE_ORIGINS='http://localhost:8777', XDG_RUNTIME_DIR='/tmp/fakexdg')
subprocess.run(['pkill', '-f', 'mxd presence'])
time.sleep(0.3)
helper = subprocess.Popen(['/tmp/mxd', 'presence'], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
SR = "document.getElementById('prism-ui').shadowRoot"
VZ = "document.getElementById('prism-viz').shadowRoot"
VIS_CODE = """// Ripples: a ring on every beat
const rings = [];
return {
  draw(v) {
    const { ctx, w, h, audio: a, colors: c } = v;
    ctx.fillStyle = v.rgba(c.bg, 0.25); ctx.fillRect(0, 0, w, h);
    if (a.beat) rings.push({ r: 10, life: 1 });
    for (const g of rings) { g.r += v.dt * Math.min(w, h) * 0.5; g.life -= v.dt * 0.6;
      ctx.strokeStyle = v.rgba(c.accent, Math.max(0, g.life)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(w / 2, h / 2, g.r, 0, Math.PI * 2); ctx.stroke(); }
    while (rings.length && rings[0].life <= 0) rings.shift();
  },
};
"""
repos = [{"full_name": "dana/ripples", "name": "ripples", "owner": {"login": "dana", "avatar_url": ""}, "stargazers_count": 40, "pushed_at": "2026-12-01T10:00:00Z", "default_branch": "main", "html_url": "https://github.com/dana/ripples", "description": "Rings on every beat"}]
man = {"dana/ripples": {"name": "Ripples", "type": "visualizer", "description": "A ring on every beat.", "author": "dana", "script": "visualizer.js"}}

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        async def gh(route):
            u = route.request.url
            if 'search/repositories' in u: return await route.fulfill(json={"items": repos}, headers={'Access-Control-Allow-Origin': '*'})
            if '/commits/' in u: return await route.fulfill(json={"sha": "abc123def4567890abc123def4567890abc12345"}, headers={'Access-Control-Allow-Origin': '*'})
            await route.fulfill(status=404)
        async def raw(route):
            u = route.request.url
            if u.endswith('mxdify.json'): return await route.fulfill(body=json.dumps(man['dana/ripples']), headers={'Access-Control-Allow-Origin': '*'})
            await route.fulfill(status=404)
        async def cdn(route):
            if route.request.url.endswith('visualizer.js'): return await route.fulfill(body=VIS_CODE, headers={'Access-Control-Allow-Origin': '*', 'Content-Type': 'text/plain'})
            await route.fulfill(status=404)
        await pg.route('https://api.github.com/**', gh); await pg.route('https://raw.githubusercontent.com/**', raw); await pg.route('https://cdn.jsdelivr.net/**', cdn)
        await pg.add_init_script("localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'northern', lookFrom:'northern'}))")
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1800)
        r = {}
        host = pg.locator('#prism-ui')
        # the Visualizer page (in page mode)
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(600)
        await host.locator('.pt-tabs button', has_text='Look').click(); await pg.wait_for_timeout(300)
        await host.locator('.pt-sub button', has_text='Visualizer').click(); await pg.wait_for_timeout(2500)
        r['audio'] = await pg.evaluate("(() => { const a = Mxdify.visualizer.audio(); return { live: a.live, state: a.state, frames: a.frames, short: a.short, level: +a.level.toFixed(2), bandsMax: Math.max(...a.bands).toFixed(2) } })()")
        r['cards'] = await pg.evaluate(SR + ".querySelectorAll('.vzcard').length")
        await pg.screenshot(path='shots/190-viz-page.png')
        # every built-in full screen, no errors
        r['builtins'] = {}
        for vid in ['halo', 'bars', 'pulsar', 'scope', 'starburst', 'aurora', 'retro', 'orbit']:
            await pg.evaluate(f"Mxdify.visualizer.open('{vid}')"); await pg.wait_for_timeout(1400)
            st = await pg.evaluate(VZ + ".querySelector('.err').style.display")
            r['builtins'][vid] = 'ok' if st == 'none' else await pg.evaluate(VZ + ".querySelector('.err').innerText")
            await pg.mouse.move(700, 400); await pg.wait_for_timeout(200)
            await pg.screenshot(path=f'shots/191-viz-{vid}.png')
        r['fullStatus'] = await pg.evaluate(VZ + ".querySelector('.st').innerText")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
        r['closedByEsc'] = await pg.evaluate("!" + VZ + ".querySelector('.vz').classList.contains('open')")
        await pg.keyboard.press('Control+Alt+KeyV'); await pg.wait_for_timeout(500)
        r['openedByShortcut'] = await pg.evaluate(VZ + ".querySelector('.vz').classList.contains('open')")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        # player-bar button with live mini bars
        r['button'] = await pg.evaluate("(() => { const b = document.getElementById('prism-vizbtn'); return b ? { mini: b.classList.contains('mini'), nextToLyrics: !!b.nextElementSibling && (b.nextElementSibling.id === 'prism-lyricsbtn' || b.nextElementSibling.dataset.testid === 'lyrics-button') } : null })()")
        # your own: remix a built-in, break it, fix it, save
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(500)
        if not await pg.evaluate(SR + ".querySelector('.panel').classList.contains('open')"):
            await pg.click('#prism-topbtn'); await pg.wait_for_timeout(500)
        await host.locator('.vzcard', has_text='Neon bars').locator('button', has_text='Remix').click(); await pg.wait_for_timeout(1200)
        r['remixLoaded'] = await pg.evaluate(SR + ".querySelector('.vz-code').value.includes('peak caps')")
        await pg.evaluate(SR + ".querySelector('.vz-code').value = 'return { draw(v) { v.ctx.fillRect(0, 0, nope, 1); } };'; " + SR + ".querySelector('.vz-code').dispatchEvent(new Event('input'))")
        await pg.wait_for_timeout(1200)
        r['errorShown'] = await pg.evaluate(SR + ".querySelector('.vzout').innerText")
        await pg.evaluate("(code) => { const ta = " + SR + ".querySelector('.vz-code'); ta.value = code; ta.dispatchEvent(new Event('input')); }", VIS_CODE)
        await pg.wait_for_timeout(1500)
        await host.locator('.vz-code').press('Control+s'); await pg.wait_for_timeout(800)
        r['outputAfterFix'] = await pg.evaluate(SR + ".querySelector('.vzout').innerText")
        await pg.screenshot(path='shots/192-viz-editor.png')
        r['saved'] = await pg.evaluate("JSON.parse(localStorage.getItem('prism:viz:v1')).map(x => x.name)")
        r['savedCode'] = await pg.evaluate("JSON.parse(localStorage.getItem('prism:viz:v1'))[0].code.startsWith('// Ripples')")
        # wallpaper
        await host.locator('button', has_text='Use as wallpaper').click(); await pg.wait_for_timeout(1500)
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(500)
        if await pg.evaluate(SR + ".querySelector('.panel').classList.contains('open')"):
            await pg.click('#prism-topbtn'); await pg.wait_for_timeout(400)
        await pg.evaluate("Mxdify.set('background.vizId', 'aurora')"); await pg.wait_for_timeout(1500)
        r['wallpaper'] = await pg.evaluate("(() => { const c = document.getElementById('prism-vizbg'); return c ? [c.width, c.height] : null })()")
        await pg.screenshot(path='shots/193-viz-wallpaper.png')
        # community visualizer
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(500)
        await host.locator('.pt-tabs button', has_text='Community').click(); await pg.wait_for_timeout(300)
        await host.locator('.pt-sub button', has_text='Browse').click(); await pg.wait_for_timeout(1500)
        await host.locator('.seg button', has_text='Visualizers').click(); await pg.wait_for_timeout(1200)
        await host.locator('.gcard', has_text='Ripples').locator('button', has_text='Install').click(); await pg.wait_for_timeout(600)
        r['consentAsked'] = await pg.evaluate(SR + ".querySelector('.modal')?.innerText.slice(0, 60)")
        await host.locator('.modal button', has_text='Install').click(); await pg.wait_for_timeout(1500)
        r['installed'] = await pg.evaluate("Mxdify.visualizer.list().filter(d => d.kind === 'community').map(d => d.name)")
        await pg.evaluate("Mxdify.visualizer.open('c:dana/ripples')"); await pg.wait_for_timeout(2200)
        r['communityRuns'] = await pg.evaluate(VZ + ".querySelector('.err').style.display === 'none'")
        await pg.keyboard.press('Escape')
        # helper stops: the stand-in keeps things moving while Spotify plays
        helper.terminate(); helper.wait()
        await pg.evaluate("Mxdify.visualizer.open('bars')"); await pg.wait_for_timeout(3500)
        r['standIn'] = await pg.evaluate("(() => { const a = Mxdify.visualizer.audio(); return { live: a.live, state: a.state, short: a.short, moving: Math.max(...a.bands) > 0.1 } })()")
        await pg.screenshot(path='shots/194-viz-standin.png')
        await pg.evaluate(VZ + ".querySelector('.ctrl .pp').click()"); await pg.wait_for_timeout(2500)  # pause from inside the visualizer
        r['pausedQuiet'] = await pg.evaluate("Math.max(...Mxdify.visualizer.audio().bands) < 0.05")
        r['pauseDebug'] = await pg.evaluate("[Mxdify.nowPlaying().playing, document.getElementById('pp').getAttribute('aria-label'), Math.max(...Mxdify.visualizer.audio().bands).toFixed(3), document.getElementById('prism-viz').shadowRoot.querySelector('.vz').classList.contains('open')]")
        r['errors'] = errs
        print(json.dumps(r, indent=1))
        a, b = r['audio'], r['standIn']
        ok = (a['live'] and a['frames'] > 60 and r['cards'] >= 8 and all(v == 'ok' for v in r['builtins'].values()) and r['closedByEsc'] and r['openedByShortcut']
              and r['button'] and r['button']['mini'] and r['remixLoaded'] and 'nope' in r['errorShown'] and r['saved'] == ['Neon bars remix'])
        ok = ok and r['wallpaper'] and r['consentAsked'] and r['installed'] == ['Ripples'] and r['communityRuns'] and not b['live'] and b['moving'] and r['pausedQuiet'] and not errs
        print('PASS' if ok else 'FAIL')
        await br.close()
    srv.terminate()
    sys.exit(0 if ok else 1)
asyncio.run(main())
