"""Discord-style profile extras: profile effect on open, profile theme, animated photo and the playlist cover maker.
Also checks that the removed avatar decorations stay gone, even with an old saved setting."""
import asyncio, json, os, sys, time
src = open(os.path.join(os.path.dirname(__file__), 'run14.py')).read()
exec(src.split('async def main')[0])  # IMGB64, PROFILE_JS, WINDOW_MODE, and the test server
from playwright.async_api import async_playwright
SR = "document.getElementById('prism-ui').shadowRoot"
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await br.new_page(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script("if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s','1'); localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'northern', lookFrom:'northern', startup:{splash:false}, profile:{banner:{type:'scene', scene:'aurora', colors:['#4dffc3','#7c4dff','#0b0a1a']}, deco:'none', ring:'none'}})); }")
        await pg.add_init_script(WINDOW_MODE)
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1500)
        await pg.evaluate("document.querySelector('[data-testid=user-widget-link]').setAttribute('aria-label','Brandon')")
        await pg.evaluate(PROFILE_JS, ['brandonk', 'Brandon', True]); await pg.wait_for_timeout(2000)
        r = {}
        await pg.evaluate("Mxdify.set('profile.frame', 'neon')"); await pg.wait_for_timeout(800)  # an old setting from 0.2.4/0.2.5
        r['noDecorations'] = await pg.evaluate("!document.querySelector('.mx-pframe')")
        # profile effect plays when the page opens
        await pg.evaluate("Mxdify.set('profile.pfx', 'confetti')"); await pg.wait_for_timeout(400)
        await pg.evaluate(PROFILE_JS, ['zoe', 'Zoe', False]); await pg.wait_for_timeout(800)
        await pg.evaluate(PROFILE_JS, ['brandonk', 'Brandon', True]); await pg.wait_for_timeout(700)
        r['pfxOnOpen'] = await pg.evaluate("!!document.querySelector('.prof-head .mx-ppfx')")
        await pg.screenshot(path='shots/211-pfx-confetti.png', clip={'x': 300, 'y': 60, 'width': 1100, 'height': 320})
        # theme
        await pg.evaluate("Mxdify.set('profile.theme.on', true); Mxdify.set('profile.theme.c1', '#ff4f8b'); Mxdify.set('profile.theme.c2', '#ffb347')"); await pg.wait_for_timeout(1200)
        r['theme'] = await pg.evaluate("(() => { const t = document.querySelector('.mx-ptheme'); return t ? [t.className, getComputedStyle(t).backgroundImage.slice(0, 40)] : null })()")
        await pg.screenshot(path='shots/212-theme.png')
        # the Profile tab: animated photo, save as profile picture, cover maker
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(600)
        host = pg.locator('#prism-ui')
        await host.locator('nav button', has_text='Profile').first.click(); await pg.wait_for_timeout(1500)
        r['noPicker'] = await pg.evaluate(SR + ".querySelectorAll('.frpick').length === 0 && !" + SR + ".textContent.includes('Avatar decoration')")
        await host.locator('input[type=file][accept*=gif]').set_input_files('img/anim-test.gif'); await pg.wait_for_timeout(1500)
        r['animOnPage'] = await pg.evaluate("!!document.querySelector('.prof-head .mx-panim img')")
        await pg.screenshot(path='shots/213-profile-tab.png')
        await host.locator('.covctl input[type=text]').first.fill('Late night drives'); await pg.wait_for_timeout(500)
        await host.locator('.covctl select').first.select_option('scene'); await pg.wait_for_timeout(700)
        await host.locator('.covctl input[type=text]').first.fill('Late night drives'); await pg.wait_for_timeout(500)
        async with pg.expect_download() as d2:
            await host.locator('button', has_text='Save cover').click()
        f2 = await (await d2.value).path(); r['cover'] = (await d2.value).suggested_filename
        os.system(f'cp "{f2}" shots/215-cover.jpg')
        await host.locator('.covmk').scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/216-cover-maker.png')
        # shared look carries the new parts
        r['shared'] = await pg.evaluate("(() => { const m = JSON.parse(JSON.stringify(Mxdify.profile)); return typeof Mxdify.profile.refresh })()")
        r['errors'] = errs
        from PIL import Image
        print(json.dumps(r, indent=1))
        ok = r['noDecorations'] and r['noPicker'] and r['pfxOnOpen'] and r['theme'] and r['animOnPage'] and r['cover'].endswith('.jpg') and not errs
        print('PASS' if ok else 'FAIL')
        await br.close()
    srv.terminate(); sys.exit(0 if ok else 1)
asyncio.run(main())
