import asyncio, json, subprocess, time, sys
from playwright.async_api import async_playwright
WINDOW_MODE = "try{const k='prism:settings:v1';const s=JSON.parse(localStorage.getItem(k)||'{}');s.fab=Object.assign({},s.fab,{mode:'window'});localStorage.setItem(k,JSON.stringify(s));}catch(e){}"
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
B = 'http://localhost:8765/test/'
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width': 1440, 'height': 900})
        errs = []
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
        await pg.add_init_script(WINDOW_MODE)  # window layout; run16 covers page mode
        await pg.goto(B + 'mock-plain.html'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/0-before.png')
        await pg.add_init_script(WINDOW_MODE)  # window layout; run16 covers page mode
        await pg.goto(B + 'mock.html'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/1-midnight.png')
        res = {}
        res['bgBase'] = await pg.evaluate("getComputedStyle(document.querySelector('.Root__main-view')).backgroundColor")
        res['playBtn'] = await pg.evaluate("getComputedStyle(document.querySelector('.play')).backgroundColor")
        res['followBtn'] = await pg.evaluate("getComputedStyle(document.querySelector('.follow')).backgroundColor")
        res['upgradeHidden'] = await pg.evaluate("getComputedStyle(document.querySelector('[aria-label=\"Upgrade to Premium\"]')).display")
        await pg.keyboard.press('Control+Alt+KeyP'); await pg.wait_for_timeout(600)
        await pg.screenshot(path='shots/2-panel-themes.png')
        host = pg.locator('#prism-ui')
        await host.locator('nav button', has_text='Colors').click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/3-panel-colors.png')
        await host.locator('nav button', has_text='Background').click()
        await host.locator('.seg button', has_text='Album art').click(); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/4-panel-background.png')
        # typing in our textarea must not reach Spotify shortcuts
        await host.locator('nav button', has_text='Custom CSS').click()
        await host.locator('textarea').click()
        await pg.keyboard.type('/* hi there */')
        res['spaceLeak'] = await pg.evaluate('window.__spaceHits')
        await pg.wait_for_timeout(400)
        res['customCssApplied'] = await pg.evaluate("document.getElementById('prism-user').textContent")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
        await pg.evaluate("Prism.set('customCss','')")
        # dynamic full palette + floating bar
        await pg.evaluate("Prism.set('dynamic','album-full'); Prism.set('layout.floatingBar', true); Prism.set('snippets.vinyl', true); Prism.set('snippets.glow', true)")
        await pg.wait_for_timeout(2500)
        res['accentSunset'] = await pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--prism-accent')")
        await pg.screenshot(path='shots/5-dynamic-sunset.png')
        await pg.click('#next'); await pg.wait_for_timeout(3000)
        res['accentOcean'] = await pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--prism-accent')")
        await pg.screenshot(path='shots/6-dynamic-ocean.png')
        # picker
        await pg.keyboard.press('Control+Alt+KeyH'); await pg.wait_for_timeout(200)
        box = await pg.locator('[data-testid="control-button-queue"]').bounding_box()
        await pg.mouse.move(box['x']+5, box['y']+5); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/7-picker.png')
        await pg.mouse.click(box['x']+5, box['y']+5); await pg.wait_for_timeout(300)
        res['customHide'] = await pg.evaluate("Prism.settings.customHide")
        res['queueHidden'] = await pg.evaluate("getComputedStyle(document.querySelector('[data-testid=\"control-button-queue\"]')).display")
        # zen
        await pg.keyboard.press('Control+Alt+KeyZ'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/8-zen.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
        # theme code roundtrip
        res['import'] = await pg.evaluate("""(() => { const code = 'PRISM1:' + btoa(JSON.stringify({n:'Test Shared', c:{frame:'#000000',bg:'#111111',surface:'#222222',elevated:'#333333',text:'#ffffff',subtext:'#aaaaaa',accent:'#ff0066',onAccent:'#000000'}})); const t = Prism.importThemeCode(code); return t.name + ' ' + Prism.settings.themeId.startsWith('custom-'); })()""")
        # light theme, aurora background
        await pg.evaluate("Prism.set('dynamic','off'); Prism.useTheme('sakura'); Prism.set('background.type','none'); Prism.set('layout.floatingBar', false)")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/9-sakura.png')
        await pg.evaluate("Prism.useTheme('synthwave'); Prism.set('background.type','gradient'); Prism.set('background.dim', 35); Prism.set('layout.radius', 18); Prism.set('layout.font','system')")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/10-synthwave-aurora.png')
        # rainbow + sleep timer + schedule smoke
        await pg.evaluate("Prism.set('dynamic','rainbow')"); await pg.wait_for_timeout(1200)
        a1 = await pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--prism-accent')")
        await pg.wait_for_timeout(1200)
        a2 = await pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--prism-accent')")
        res['rainbowMoves'] = a1 != a2
        await pg.evaluate("Prism.set('dynamic','off'); Prism.set('schedule.mode','time')")
        await pg.keyboard.press('Control+Alt+KeyP'); await pg.wait_for_timeout(400)
        await host.locator('nav button', has_text='Extras').click(); await pg.wait_for_timeout(200)
        await host.locator('.seg button', has_text='15m').click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/11-extras.png')
        for t in ['Themes','Layout','Hide elements','Snippets','Backup']:
            await host.locator('nav button', has_text=t).click(); await pg.wait_for_timeout(150)
        await pg.screenshot(path='shots/12-backup.png')
        await host.locator('nav button', has_text='Hide elements').click(); await pg.wait_for_timeout(150)
        await pg.screenshot(path='shots/13-hide.png')
        # persistence
        await pg.reload(); await pg.wait_for_timeout(1200)
        res['persistedTheme'] = await pg.evaluate("Prism.settings.themeId")
        res['errors'] = errs
        print(json.dumps(res, indent=1))
        await br.close()
import os; os.makedirs('shots', exist_ok=True)
try: asyncio.run(main())
finally: srv.terminate()
