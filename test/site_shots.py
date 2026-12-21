"""Captures every picture the website uses, at 2x (2880x1800), from the mock Spotify page."""
import asyncio, json, subprocess, time, sys, os, re, random
from playwright.async_api import async_playwright
OUT = '/home/claude/work/shots'
ROOT = '/home/claude/prism'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
IMG = 'http://localhost:8777/test/img/'
SCENE_THEMES = ['northern', 'neondrive', 'rainglass', 'moonlit', 'liquid', 'livingcover', 'andromeda', 'lavalamp', 'starlight', 'nebula', 'aurora',
                'meteors', 'winter', 'blossom', 'autumn', 'rainynight', 'fireflies', 'campfire', 'deepsea', 'hacker', 'stardust']
only = sys.argv[1:]
want = lambda k: not only or k in only

def history():
    random.seed(7)
    now = int(time.time() * 1000)
    songs = [('Glass Garden', 'Solenne', 'sunset'), ('Tidal', 'Wavelength', 'ocean'), ('Neon Bloom', 'Lumen', 'lime'), ('Velvet', 'Mara June', 'rose'),
             ('Paper Moons', 'Solenne', 'sunset'), ('Low Tide', 'Wavelength', 'ocean'), ('Afterimage', 'Kite Theory', 'rose'), ('Satellite Heart', 'Lumen', 'lime'),
             ('Northbound', 'Ash & Ivory', 'ocean'), ('Gold Rush', 'Mara June', 'sunset')]
    out = []
    for d in range(60):
        for k in range(random.randint(8, 34)):
            t, a, c = random.choice(songs[:5]) if random.random() < .6 else random.choice(songs)
            hour = random.choice([8, 9, 13, 17, 18, 20, 21, 22, 22, 23, 23, 0, 1])
            at = now - d * 86400000 - random.randint(0, 3600000)
            at = at - (at % 86400000) + hour * 3600000 + k * 60000
            if at < now: out.append({"t": t, "a": a, "c": IMG + 'ab67616d00004851' + c + '.jpg', "s": random.randint(120, 240), "at": at})
    out.sort(key=lambda e: e['at'])
    return out

def settings(**kw):
    s = {"v": 4, "onboarded": True}
    s.update(kw)
    return "localStorage.setItem('prism:settings:v1', %s);" % json.dumps(json.dumps(s))

async def shot(pg, name):
    path = f'{OUT}/{name}.png'
    await pg.screenshot(path=path)
    print('saved', name, flush=True)

async def page(br, init='', theme='northern', extra_init=''):
    pg = await br.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
    pg.on('pageerror', lambda e: print('PAGEERROR', e, flush=True))
    await pg.add_init_script(settings(themeId=theme, lookFrom=theme) + init + extra_init)
    await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1500)
    await pg.evaluate(f"Mxdify.useTheme('{theme}')"); await pg.wait_for_timeout(1200)
    return pg

async def open_tab(pg, top, sub=None):
    host = pg.locator('#prism-ui')
    if not await pg.evaluate("document.getElementById('prism-ui').shadowRoot.querySelector('.panel').classList.contains('open')"):
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(700)
    await host.locator('.pt-tabs button', has_text=top).first.click(); await pg.wait_for_timeout(500)
    if sub: await host.locator('.pt-sub button', has_text=sub).first.click(); await pg.wait_for_timeout(500)
    await pg.wait_for_timeout(1400)

HIST = "localStorage.setItem('prism:history:v1', %s);" % json.dumps(json.dumps(history()))

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        if want('scenes'):
            pg = await page(br, theme='northern')
            for t in SCENE_THEMES:
                await pg.evaluate(f"Mxdify.useTheme('{t}')"); await pg.wait_for_timeout(2800)
                await shot(pg, 'scene-' + t)
            await pg.close()
        if want('page'):
            pg = await page(br, HIST, 'northern')
            await open_tab(pg, 'Home'); await shot(pg, 'page-home')
            await pg.evaluate("Mxdify.useTheme('neondrive')"); await pg.wait_for_timeout(1500)
            await open_tab(pg, 'Look', 'Themes'); await shot(pg, 'page-themes')
            await pg.close()
        if want('insights'):
            pg = await page(br, HIST, 'andromeda')
            await open_tab(pg, 'Insights'); await shot(pg, 'insights')
            await pg.close()
        if want('palette'):
            pg = await page(br, HIST, 'winter')
            await pg.evaluate("Mxdify.palette.open()"); await pg.wait_for_timeout(600)
            await pg.keyboard.type('aurora', delay=60); await pg.wait_for_timeout(1200)
            await shot(pg, 'palette')
            await pg.close()
        if want('automations'):
            rules = [{"id": "r1", "on": True, "when": "time", "from": "22:00", "to": "07:00", "value": "", "then": "theme", "theme": "starlight"},
                     {"id": "r2", "on": True, "when": "artist", "from": "", "to": "", "value": "Michael Bublé", "then": "theme", "theme": "winter"},
                     {"id": "r3", "on": True, "when": "time", "from": "06:00", "to": "09:00", "value": "", "then": "theme", "theme": "blossom"}]
            pg = await page(br, "", 'meteors', settings(themeId='meteors', lookFrom='meteors', rules=rules))
            await open_tab(pg, 'Tweak', 'Automations'); await shot(pg, 'automations')
            await pg.close()
        if want('myext'):
            pg = await page(br, '', 'hacker')
            await open_tab(pg, 'Community', 'My extensions')
            host = pg.locator('#prism-ui')
            await host.locator('.qa', has_text='Song button').click(); await pg.wait_for_timeout(500)
            await host.locator('button', has_text='Save and run').click(); await pg.wait_for_timeout(2600)
            await pg.evaluate("document.getElementById('prism-ui').shadowRoot.querySelector('main').scrollTop = 0"); await pg.wait_for_timeout(400)
            await shot(pg, 'myext')
            await pg.close()
        if want('community'):
            src = open(ROOT + '/test/run10.py').read()
            ns = {}
            exec(src[src.index('repos=['):src.index('async def main')], ns)
            repos, man = ns['repos'][:3], ns['man']
            pg = await br.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
            async def gh(route):
                u = route.request.url
                if 'search/repositories' in u: return await route.fulfill(json={"items": repos}, headers={'Access-Control-Allow-Origin': '*'})
                await route.fulfill(status=404)
            async def raw(route):
                u = route.request.url
                for full, m in man.items():
                    if f'/{full}/' in u and u.endswith('mxdify.json'): return await route.fulfill(body=json.dumps(m), headers={'Access-Control-Allow-Origin': '*'})
                await route.fulfill(status=404)
            await pg.route('https://api.github.com/**', gh); await pg.route('https://raw.githubusercontent.com/**', raw)
            await pg.add_init_script(settings(themeId='nebula', lookFrom='nebula'))
            await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1500)
            await pg.evaluate("Mxdify.useTheme('nebula')"); await pg.wait_for_timeout(1000)
            await open_tab(pg, 'Community', 'Browse'); await pg.wait_for_timeout(1500)
            await shot(pg, 'community')
            await pg.close()
        if want('discord'):
            subprocess.run('pkill -f "mxd presence"; pkill -f fakediscord.py', shell=True)
            open('/tmp/fakediscord.log', 'w').close()
            fake = subprocess.Popen([sys.executable, '/tmp/fakediscord.py']); time.sleep(.4)
            helper = subprocess.Popen(['/tmp/mxd', 'presence'], env=dict(os.environ, XDG_RUNTIME_DIR='/tmp/fakexdg', MXDIFY_PRESENCE_ORIGINS='http://localhost:8777'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            time.sleep(.8)
            pg = await page(br, '', 'rainglass', settings(themeId='rainglass', lookFrom='rainglass', discord={"on": True, "clientId": "123456789012345678", "appName": "Mxdify", "line1": "{title}", "line2": "by {artist}", "imageText": "{theme} theme", "cover": True, "button": True, "paused": "show", "statusShows": "song"}))
            await open_tab(pg, 'More', 'Discord status'); await pg.wait_for_timeout(3500)
            await shot(pg, 'discord')
            await pg.close(); helper.terminate(); fake.terminate()
        if want('lyrics'):
            src = open(ROOT + '/test/run7.py').read()
            ns = {'json': json}
            exec(src[src.index('LRC ='):src.index('async def main')], ns)
            pg = await br.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
            await pg.route('https://lrclib.net/**', lambda r: r.fulfill(body=ns['FIX'], content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}))
            await pg.add_init_script(settings(themeId='moonlit', lookFrom='moonlit', lyrics={"source": "lrclib", "size": 46, "offset": 0, "style": "3d", "button": True}))
            await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1500)
            await pg.evaluate("Mxdify.useTheme('moonlit')"); await pg.wait_for_timeout(800)
            await pg.evaluate("""(()=>{const bar=document.querySelector('[data-testid=progress-bar]'); const inp=document.createElement('input'); inp.type='range'; inp.min=0; inp.max=242000; inp.value=0; inp.style.display='none'; bar.append(inp);
              let ms=10500; setInterval(()=>{ ms+=250; inp.value=ms; const s=Math.floor(ms/1000); document.querySelector('[data-testid=playback-position]').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); },250); })()""")
            await pg.keyboard.press('Control+Alt+KeyL'); await pg.wait_for_timeout(2600)
            await shot(pg, 'lyrics')
            await pg.close()
        if want('profile'):
            src = open(ROOT + '/test/run14.py').read()
            PJ = re.search(r'PROFILE_JS = """(.*?)"""', src, re.S).group(1)
            prof = {"on": True, "myId": "brandonk", "banner": {"type": "scene", "scene": "sakura", "colors": ["#ff3db8", "#7a5cff", "#0b0a1a"], "angle": 135, "motion": True, "darken": 30, "image": "", "ix": 50, "iy": 35, "zoom": 100, "look": "natural", "height": "tall"},
                    "effect": "none", "density": 60, "ring": "spin", "name": "shimmer", "tagline": "late-night playlists and lo-fi forever", "nowPlaying": True, "showOthers": True, "hidden": [],
                    "deco": "hearts", "nameFont": "default", "badges": True, "stats": True, "onRepeat": True, "song": {"t": "Glass Garden", "a": "Solenne", "c": IMG + "ab67616d00004851sunset.jpg", "url": "https://open.spotify.com/track/6rqhFgbbKwnb9MLmUQDhG6"},
                    "shape": "squircle", "parallax": True, "intro": False, "week": True, "about": {"text": "Night shifts, headphones on. Mostly indie, lo-fi and old jazz.", "links": [{"k": "instagram", "u": "https://instagram.com/example"}, {"k": "website", "u": "https://example.com"}]}}
            pg = await page(br, HIST, 'blossom', settings(themeId='blossom', lookFrom='blossom', profile=prof))
            await pg.evaluate("document.querySelector('[data-testid=user-widget-link]').setAttribute('aria-label','Brandon')")
            await pg.evaluate(PJ, ['brandonk', 'Brandon', True]); await pg.wait_for_timeout(3200)
            await shot(pg, 'profile')
            await pg.close()
        if want('zen'):
            pg = await page(br, '', 'livingcover')
            await pg.evaluate("Mxdify.zen()"); await pg.wait_for_timeout(2600)
            await shot(pg, 'zen')
            await pg.close()
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
