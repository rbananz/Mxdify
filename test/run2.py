import asyncio, json, subprocess, time, sys, random
from playwright.async_api import async_playwright
WINDOW_MODE = "try{const k='prism:settings:v1';const s=JSON.parse(localStorage.getItem(k)||'{}');s.fab=Object.assign({},s.fab,{mode:'window'});localStorage.setItem(k,JSON.stringify(s));}catch(e){}"
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8766'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
B = 'http://localhost:8766/test/'
now = int(time.time()*1000)
songs = [('Glass Garden','Solenne','sunset'),('Tidal','Wavelength','ocean'),('Neon Bloom','Lumen','lime'),('Velvet','Mara June','rose'),('Golden Hour','Amber Fields','gold'),('Paper Moons','Solenne, Kiro','sunset')]
random.seed(1)
hist = []
for i in range(140):
    t,a,c = random.choice(songs[:3]*3 + songs)
    hist.append({'t':t,'a':a,'c':f'img/ab67616d00004851{c}.jpg','s':random.randint(60,260),'at': now - random.randint(0, 9*86400000)})
hist.sort(key=lambda r: r['at'])
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width': 1440, 'height': 900})
        errs = []
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        await pg.add_init_script("if(!localStorage.getItem('prism:history:v1')) localStorage.setItem('prism:history:v1', %s)" % json.dumps(json.dumps(hist)))
        await pg.add_init_script(WINDOW_MODE)  # window layout; run16 covers page mode
        await pg.goto(B + 'mock.html'); await pg.wait_for_timeout(1200)
        r = {}
        host = pg.locator('#prism-ui')
        # animated theme
        await pg.evaluate("Prism.useTheme('starlight')"); await pg.wait_for_timeout(1500)
        r['starlight'] = await pg.evaluate("({fx: !!document.getElementById('prism-fx'), z: document.getElementById('prism-fx')?.style.zIndex, lookFrom: Prism.settings.lookFrom, effect: Prism.settings.effect.type, bodyBg: getComputedStyle(document.body).backgroundColor})")
        await pg.screenshot(path='shots/20-starlight.png')
        await pg.evaluate("Prism.useTheme('blossom')"); await pg.wait_for_timeout(1800)
        await pg.screenshot(path='shots/21-blossom.png')
        await pg.evaluate("Prism.useTheme('winter')"); await pg.wait_for_timeout(1800)
        await pg.screenshot(path='shots/22-winter.png')
        await pg.evaluate("Prism.useTheme('hacker')"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='shots/23-terminal.png')
        await pg.evaluate("Prism.useTheme('campfire')"); await pg.wait_for_timeout(1800)
        await pg.screenshot(path='shots/24-campfire.png')
        # back to plain theme: look reverts
        await pg.evaluate("Prism.useTheme('nord')"); await pg.wait_for_timeout(600)
        r['revert'] = await pg.evaluate("({fx: !!document.getElementById('prism-fx')?.isConnected, effect: Prism.settings.effect.type, font: Prism.settings.layout.font, lookFrom: Prism.settings.lookFrom})")
        # themes tab w/ favorites
        await pg.evaluate("Prism.useTheme('nebula')"); await pg.wait_for_timeout(300)
        await pg.keyboard.press('Control+Alt+KeyP'); await pg.wait_for_timeout(500)
        await host.locator('nav button', has_text='Themes').click(); await pg.wait_for_timeout(500)
        favs = host.locator('.theme .fav')
        await favs.nth(0).click(); await pg.wait_for_timeout(150)
        await host.locator('.theme', has_text='Starlight').locator('.fav').first.click(); await pg.wait_for_timeout(150)
        await host.locator('.theme', has_text='Nebula').locator('.fav').first.click(); await pg.wait_for_timeout(300)
        r['favorites'] = await pg.evaluate("Prism.settings.favorites")
        await host.locator('main').evaluate("m => m.scrollTop = 0")
        await pg.screenshot(path='shots/25-themes-tab.png')
        await host.locator('main').evaluate("m => m.scrollTop = 330"); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/25b-themes-animated.png')
        await host.locator('nav button', has_text='Effects').click(); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/26-effects-tab.png')
        await host.locator('.fxtile', has_text='Fireflies').click(); await pg.wait_for_timeout(300)
        r['manualEffect'] = await pg.evaluate("({type: Prism.settings.effect.type, lookFrom: Prism.settings.lookFrom})")
        await host.locator('nav').get_by_role('button', name='Extensions', exact=True).click(); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/27-extensions.png')
        # enable blocklist + toasts via UI
        await host.locator('.ext', has_text='Skip blocklist').locator('.switch').first.click(); await pg.wait_for_timeout(200)
        await host.locator('.ext', has_text='Now-playing pop-ups').locator('.switch').first.click(); await pg.wait_for_timeout(200)
        await host.locator('.ext', has_text='Skip blocklist').locator('input[type=text]').fill('Neon')
        await host.locator('.ext', has_text='Skip blocklist').locator('button', has_text='Add').click()
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        r['blocklist'] = await pg.evaluate("Prism.settings.blocklist")
        await pg.click('#next'); await pg.wait_for_timeout(1500)   # -> Tidal (toast)
        await pg.screenshot(path='shots/28-nptoast.png')
        r['afterNext1'] = await pg.evaluate("Prism.nowPlaying().title")
        await pg.click('#next'); await pg.wait_for_timeout(2500)   # -> Neon Bloom -> auto skip -> Velvet
        r['afterBlocked'] = await pg.evaluate("Prism.nowPlaying().title")
        # quick key copy shortcut & focus timer start
        await pg.evaluate("Prism.set('ext.pomodoro', true)")
        await pg.keyboard.press('Control+Alt+KeyP'); await pg.wait_for_timeout(300)
        await host.locator('.ext', has_text='Focus timer').locator('button', has_text='Start focus').click(); await pg.wait_for_timeout(300)
        r['fabBadge'] = await pg.evaluate("document.getElementById('prism-ui').shadowRoot.querySelector('.fab .badge')?.textContent")
        await host.locator('.ext', has_text='Listening stats').scroll_into_view_if_needed()
        await host.locator('main').evaluate("m => m.scrollTop = 0"); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/29-stats.png')
        # share code with look roundtrip
        r['shareRoundtrip'] = await pg.evaluate("""(() => { Prism.useTheme('blossom'); const inp = [...document.getElementById('prism-ui').shadowRoot.querySelectorAll('input')]; return true })()""")
        await host.locator('nav button', has_text='Backup').click(); await pg.wait_for_timeout(200)
        code = await host.locator('main input[readonly]').input_value()
        r['codeHasLook'] = await pg.evaluate("c => { const j = JSON.parse(decodeURIComponent(escape(atob(c.slice(7))))); return !!j.l && j.l.effect.type }", code)
        await pg.evaluate("Prism.useTheme('paper')")
        r['imported'] = await pg.evaluate("c => { const t = Prism.importThemeCode(c); return [t.name, Prism.settings.effect.type, Prism.settings.lookFrom === t.id] }", code)
        r['errors'] = errs
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
