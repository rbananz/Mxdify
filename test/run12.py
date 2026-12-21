import asyncio, json, subprocess, time, sys, os
from playwright.async_api import async_playwright
WINDOW_MODE = "try{const k='prism:settings:v1';const s=JSON.parse(localStorage.getItem(k)||'{}');s.fab=Object.assign({},s.fab,{mode:'window'});localStorage.setItem(k,JSON.stringify(s));}catch(e){}"
# fake Discord + the real helper (built from patcher/), allowed to talk to the test page's origin
subprocess.run('pkill -f "mxd presence"; pkill -f fakediscord.py', shell=True)
open('/tmp/fakediscord.log', 'w').close()
fake = subprocess.Popen([sys.executable, '/tmp/fakediscord.py'])
time.sleep(0.4)
env = dict(os.environ, XDG_RUNTIME_DIR='/tmp/fakexdg', MXDIFY_PRESENCE_ORIGINS='http://localhost:8777')
helper = subprocess.Popen(['/tmp/mxd', 'presence'], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
IMG = open('/home/claude/prism/test/img/ab67616d0000b273sunset.jpg', 'rb').read()

def activities():
    out = []
    for line in open('/tmp/fakediscord.log'):
        d = json.loads(line)
        if d['op'] == 1 and d['body'].get('cmd') == 'SET_ACTIVITY': out.append(d['body']['args'].get('activity'))
    return out

SR = "document.getElementById('prism-ui').shadowRoot"
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await br.new_context(viewport={'width': 1440, 'height': 900})
        pg = await ctx.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.route('https://i.scdn.co/**', lambda r: r.fulfill(body=IMG, headers={'Content-Type': 'image/jpeg', 'Access-Control-Allow-Origin': '*'}))
        await pg.add_init_script("localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'nebula', lookFrom:'nebula', effect:{type:'nebula',layer:'auto'}}))")
        await pg.add_init_script(WINDOW_MODE)  # window layout; run16 covers page mode
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1500)
        await pg.evaluate("document.getElementById('npimg').src = 'https://i.scdn.co/image/ab67616d00004851aaaaaaaaaaaaaaaaaaaaaaaa'")
        await pg.evaluate("document.getElementById('nptitle').innerHTML = '<a data-testid=\"context-item-link\" href=\"/album/4aawyAB9vmqN3uQ7FjRGTy?highlight=spotify:track:6rqhFgbbKwnb9MLmUQDhG6\">Glass Garden</a>'")
        r = {}
        host = pg.locator('#prism-ui')
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(500)
        await host.locator('nav button', has_text='Discord status').click(); await pg.wait_for_timeout(1200)
        r['statusOff'] = await pg.evaluate(SR + ".querySelector('.dstat b').textContent")
        await pg.screenshot(path='shots/120-discord-setup.png')
        # turn on
        await pg.evaluate("Mxdify.set('discord.clientId', '123456789012345678'); Mxdify.set('discord.appName', 'Mxdify'); Mxdify.set('discord.on', true); Mxdify.discord.refresh()")
        await pg.wait_for_timeout(4200)
        r['statusOn'] = await pg.evaluate(SR + ".querySelector('.dstat b').textContent")
        acts = activities(); r['firstActivity'] = acts[-1] if acts else None
        await pg.screenshot(path='shots/121-discord-on.png')
        # pause -> "Paused", no timer
        await pg.evaluate("Mxdify.close()")
        await pg.click('#pp'); await pg.wait_for_timeout(3500)
        a = activities()[-1]; r['paused'] = {'state': a and a.get('state'), 'timer': bool(a and a.get('timestamps'))}
        # hide while paused -> cleared
        await pg.evaluate("Mxdify.set('discord.paused', 'hide')"); await pg.wait_for_timeout(3000)
        r['pausedHidden'] = activities()[-1]
        await pg.click('#pp'); await pg.evaluate("Mxdify.set('discord.paused', 'show')")
        # next song -> new activity
        await pg.click('#next'); await pg.wait_for_timeout(3500)
        r['nextSong'] = (activities()[-1] or {}).get('details')
        # custom lines
        await pg.evaluate("Mxdify.set('discord.line1', '{artist} — {title}'); Mxdify.set('discord.line2', 'vibing in {theme}'); Mxdify.discord.refresh()")
        await pg.wait_for_timeout(2500)
        a = activities()[-1] or {}; r['custom'] = [a.get('details'), a.get('state')]
        # off -> cleared
        await pg.evaluate("Mxdify.set('discord.on', false)"); await pg.wait_for_timeout(3000)
        r['offCleared'] = activities()[-1] is None
        r['activityCount'] = len(activities())

        # ---------- My extensions ----------
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(400)
        await host.locator('nav button', has_text='My extensions').click(); await pg.wait_for_timeout(600)
        await pg.screenshot(path='shots/122-myext-list.png')
        await host.locator('.qa', has_text='Song button').click(); await pg.wait_for_timeout(500)
        await host.locator('button', has_text='Save and run').click(); await pg.wait_for_timeout(800)
        r['songButton'] = await pg.evaluate("document.querySelector('#mx-extbtns button')?.textContent")
        r['songButtonNextToLauncher'] = await pg.evaluate("document.getElementById('mx-extbtns')?.nextElementSibling?.id")
        await pg.screenshot(path='shots/123-myext-editor.png')
        await pg.click('#mx-extbtns button', force=True) if False else None
        # Hello template + a song change
        await host.locator('button', has_text='All extensions').click(); await pg.wait_for_timeout(300)
        await host.locator('.qa', has_text='Hello').click(); await pg.wait_for_timeout(300)
        await host.locator('button', has_text='Save and run').click(); await pg.wait_for_timeout(300)
        await pg.evaluate("Mxdify.close()")
        await pg.click('#next'); await pg.wait_for_timeout(1600)
        r['songButtonAfterChange'] = await pg.evaluate("document.querySelector('#mx-extbtns button')?.textContent")
        r['toast'] = await pg.evaluate(SR + ".querySelector('.toast')?.textContent")
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(500)
        r['helloLog'] = await pg.evaluate(SR + ".querySelector('.ext-out')?.innerText")
        # runtime error + syntax error are caught and shown
        await host.locator('button', has_text='All extensions').click(); await pg.wait_for_timeout(300)
        await host.locator('button', has_text='New extension').click(); await pg.wait_for_timeout(300)
        await host.locator('textarea.ext-code').fill("ext.log('starting');\nnotARealFunction();")
        await host.locator('button', has_text='Save and run').click(); await pg.wait_for_timeout(400)
        r['runtimeError'] = await pg.evaluate(SR + ".querySelector('.ext-out')?.innerText")
        await host.locator('textarea.ext-code').fill("const = ;")
        await host.locator('textarea.ext-code').press('Control+s'); await pg.wait_for_timeout(400)
        r['syntaxError'] = await pg.evaluate(SR + ".querySelector('.ext-out .ln.error:last-child')?.textContent")
        await pg.screenshot(path='shots/124-myext-error.png')
        await host.locator('button', has_text='All extensions').click(); await pg.wait_for_timeout(400)
        r['listStatuses'] = await pg.evaluate("[..." + SR + ".querySelectorAll('.extrow .t')].map(e => e.textContent)")
        await pg.screenshot(path='shots/125-myext-list-filled.png')
        # turning one off cleans up its button
        await host.locator('.extrow', has_text='Song button').locator('.switch').click(); await pg.wait_for_timeout(300)
        r['buttonGoneWhenOff'] = await pg.evaluate("!document.querySelector('#mx-extbtns button')")
        await host.locator('.extrow', has_text='Song button').locator('.switch').click(); await pg.wait_for_timeout(300)
        # survives a reload
        await pg.reload(); await pg.wait_for_timeout(2600)
        r['afterReload'] = await pg.evaluate("document.querySelector('#mx-extbtns button')?.textContent")
        # helper offline message
        helper.terminate(); helper.wait()
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(400)
        await host.locator('nav button', has_text='Discord status').click(); await pg.wait_for_timeout(3600)
        r['statusHelperDown'] = await pg.evaluate(SR + ".querySelector('.dstat b').textContent")
        r['errors'] = errs
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally:
    srv.terminate(); fake.terminate()
    try: helper.terminate()
    except Exception: pass
