import asyncio, json, subprocess, time, sys
from playwright.async_api import async_playwright
WINDOW_MODE = "try{const k='prism:settings:v1';const s=JSON.parse(localStorage.getItem(k)||'{}');s.fab=Object.assign({},s.fab,{mode:'window'});localStorage.setItem(k,JSON.stringify(s));}catch(e){}"
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
repos=[
 {"full_name":"alice/mxdify-neon-tokyo","name":"mxdify-neon-tokyo","owner":{"login":"alice","avatar_url":"http://localhost:8777/test/img/ab67616d00004851rose.jpg?x=1"},"stargazers_count":128,"pushed_at":"2026-11-20T10:00:00Z","default_branch":"main","html_url":"https://github.com/alice/mxdify-neon-tokyo","description":"Neon city nights"},
 {"full_name":"bob/rounded-art","name":"rounded-art","owner":{"login":"bob","avatar_url":"http://localhost:8777/test/img/ab67616d00004851ocean.jpg?x=1"},"stargazers_count":64,"pushed_at":"2026-11-22T10:00:00Z","default_branch":"main","html_url":"https://github.com/bob/rounded-art","description":"Round covers"},
 {"full_name":"cara/now-playing-clock","name":"now-playing-clock","owner":{"login":"cara","avatar_url":"http://localhost:8777/test/img/ab67616d00004851lime.jpg?x=1"},"stargazers_count":12,"pushed_at":"2026-11-21T10:00:00Z","default_branch":"main","html_url":"https://github.com/cara/now-playing-clock","description":"A clock"},
 {"full_name":"evil/broken","name":"broken","owner":{"login":"evil","avatar_url":""},"stargazers_count":3,"pushed_at":"2026-11-21T10:00:00Z","default_branch":"main","html_url":"https://github.com/evil/broken","description":"bad manifest"},
]
man={
 "alice/mxdify-neon-tokyo":{"name":"Neon Tokyo","type":"theme","description":"Hot pink and cyan city lights with a starfield.","author":"alice","version":"1.0.0","theme":{"colors":{"frame":"#07040f","bg":"#0f0a1e","surface":"#1e1538","elevated":"#231a42","text":"#fbefff","subtext":"#b9a6d9","accent":"#ff3db8","onAccent":"#14001f"},"look":{"effect":{"type":"stars","density":60}}}},
 "bob/rounded-art":{"name":"Rounded album art","type":"snippet","description":"Makes every cover art fully round.","author":"bob","css":"snippet.css"},
 "cara/now-playing-clock":{"name":"Now-playing clock","type":"extension","description":"Shows a clock next to the song title.","author":"cara","script":"extension.js"},
 "evil/broken":{"name":"x","type":"theme","theme":{"colors":{"bg":"red"}}},
}
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width':1440,'height':900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        calls=[]
        async def gh(route):
            u=route.request.url; calls.append(u)
            if 'search/repositories' in u: return await route.fulfill(json={"items":repos}, headers={'Access-Control-Allow-Origin':'*'})
            if '/commits/' in u: return await route.fulfill(json={"sha":"abc123def4567890abc123def4567890abc12345"}, headers={'Access-Control-Allow-Origin':'*'})
            await route.fulfill(status=404)
        async def raw(route):
            u=route.request.url
            for full,m in man.items():
                if f'/{full}/' in u and u.endswith('mxdify.json'): return await route.fulfill(body=json.dumps(m), headers={'Access-Control-Allow-Origin':'*'})
            await route.fulfill(status=404)
        async def cdn(route):
            u=route.request.url; calls.append(u)
            if u.endswith('snippet.css'): return await route.fulfill(body='img[data-testid="cover-art-image"]{border-radius:50%!important}', headers={'Access-Control-Allow-Origin':'*','Content-Type':'text/css'})
            if u.endswith('extension.js'): return await route.fulfill(body='window.__cara_loaded = true;', headers={'Content-Type':'application/javascript','Access-Control-Allow-Origin':'*'})
            await route.fulfill(status=404)
        await pg.route('https://api.github.com/**', gh); await pg.route('https://raw.githubusercontent.com/**', raw); await pg.route('https://cdn.jsdelivr.net/**', cdn)
        await pg.add_init_script("localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'nebula', lookFrom:'nebula', effect:{type:'nebula',layer:'auto'}}))")
        await pg.add_init_script(WINDOW_MODE)  # window layout; run16 covers page mode
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1500)
        r={}
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(700)
        await pg.screenshot(path='shots/100-home.png')
        host=pg.locator('#prism-ui')
        await host.locator('nav button', has_text='Themes').click(); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/101-themes.png')
        await host.locator('nav button', has_text='Effects').click(); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='shots/102-effects.png')
        await host.locator('nav button', has_text='Browse').click(); await pg.wait_for_timeout(2000)
        r['cards']=await pg.evaluate("document.getElementById('prism-ui').shadowRoot.querySelectorAll('.gcard').length")
        await pg.screenshot(path='shots/103-community.png')
        # install theme + snippet
        await host.locator('.gcard', has_text='Neon Tokyo').locator('button', has_text='Install').click(); await pg.wait_for_timeout(800)
        await host.locator('.gcard', has_text='Rounded album art').locator('button', has_text='Install').click(); await pg.wait_for_timeout(1200)
        r['themeInstalled']=await pg.evaluate("[Mxdify.settings.customThemes.map(t=>t.name), Mxdify.settings.themeId.startsWith('custom-'), Mxdify.settings.effect.type]")
        r['snippetApplied']=await pg.evaluate("getComputedStyle(document.querySelector('img[data-testid=cover-art-image]')).borderRadius")
        # extension: shows warning, then installs pinned to commit
        await host.locator('.gcard', has_text='Now-playing clock').locator('button', has_text='Install').click(); await pg.wait_for_timeout(600)
        r['extWarning']=await pg.evaluate("document.getElementById('prism-ui').shadowRoot.querySelector('.modal .ct')?.textContent")
        await pg.screenshot(path='shots/104-ext-warning.png')
        await host.locator('.modal button', has_text='Install').click(); await pg.wait_for_timeout(1500)
        r['extPinned']=await pg.evaluate("Mxdify.settings.community['cara/now-playing-clock'].script")
        r['extRan']=await pg.evaluate("!!window.__cara_loaded")
        await pg.screenshot(path='shots/105-community-installed.png')
        # create page + package export
        await host.locator('nav button', has_text='Create').click(); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/106-create.png')
        async with pg.expect_download() as dl:
            await host.locator('button', has_text='Download package').click()
        d = await dl.value; path = await d.path()
        import zipfile; z=zipfile.ZipFile(path); r['zip']=z.namelist(); r['zipManifest']=json.loads(z.read('mxdify.json'))['type']; r['zipOk']=z.testzip() is None
        open('shots/preview-from-zip.png','wb').write(z.read('preview.png'))
        r['brokenSkipped']=await pg.evaluate("![...document.getElementById('prism-ui').shadowRoot.querySelectorAll('.gname')].some(n=>n.textContent==='x')")
        r['errors']=errs
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
