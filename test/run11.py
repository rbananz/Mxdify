import asyncio, json, subprocess, time, sys, urllib.parse
from playwright.async_api import async_playwright
WINDOW_MODE = "try{const k='prism:settings:v1';const s=JSON.parse(localStorage.getItem(k)||'{}');s.fab=Object.assign({},s.fab,{mode:'window'});localStorage.setItem(k,JSON.stringify(s));}catch(e){}"
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
IMG = 'http://localhost:8777/test/img/'
def repo(full, owner, uid):
    return {"full_name": full, "name": full.split('/')[1], "owner": {"login": owner, "avatar_url": ""}, "stargazers_count": 1,
            "pushed_at": "2026-11-20T10:00:00Z", "default_branch": "main", "html_url": "https://github.com/" + full, "description": "Mxdify profile spotify:user:" + uid}
def pman(uid, **kw):
    m = {"type": "profile", "spotifyUser": uid, "version": 1, "banner": {"type": "aurora", "colors": ["#00e5ff", "#7cff6b", "#061018"], "motion": True, "darken": 30},
         "effect": {"type": "snow", "density": 70}, "ring": "glow", "name": "glow"}
    m.update(kw); return m
SEARCH = {
    'sam.k': [repo('samk/my-profile', 'samk', 'sam.k')],
    'zoe': [repo('zoe/profile', 'zoe', 'zoe'), repo('faker/zoe-style', 'faker', 'zoe')],
    'mal': [repo('mal/p', 'mal', 'mal')],
}
RAW = {
    'samk/my-profile': pman('sam.k'),
    'zoe/profile': pman('zoe'), 'faker/zoe-style': pman('zoe'),
    'mal/p': pman('mal', banner={"type": "gradient", "colors": ["red;background:url(https://evil.example/x.png)", "#000000", "#ffffff"]}),
}
PROFILE_JS = """([id, name, own]) => {
  const sn = document.querySelector('.main-view-container .scroll-node');
  sn.innerHTML = `
  <div class="prof-head" style="position:relative;height:340px;display:flex;align-items:flex-end;gap:24px;padding:0 32px 26px;box-sizing:border-box">
    <div style="position:absolute;inset:0;background-color:rgb(83,83,96);background-image:linear-gradient(transparent 0, rgba(0,0,0,.5) 100%)"></div>
    <div style="position:relative;width:200px;height:200px;flex:none;border-radius:50%;overflow:hidden;box-shadow:0 4px 60px rgba(0,0,0,.5)"><img src="/test/img/ab67616d00001e02sunset.jpg" style="width:100%;height:100%;object-fit:cover;display:block"></div>
    <div style="position:relative;color:#fff;min-width:0"><span style="font-size:14px;font-weight:600">Profile</span><h1 style="font-size:88px;margin:8px 0 10px;font-weight:900;letter-spacing:-.04em;line-height:1">${name}</h1>
      <div style="font-size:14px"><a href="/user/${id}/playlists" style="color:#fff">12 Public Playlists</a> • <a href="/user/${id}/followers" style="color:#fff">48 Followers</a> • <a href="/user/${id}/following" style="color:#fff">30 Following</a></div></div>
  </div>
  <section style="padding:24px 32px"><h2 style="color:#fff;margin:0 0 6px">Top artists this month</h2><p style="color:#aaa;margin:0">${own ? 'Only visible to you' : ''}</p></section>`;
  history.pushState({}, '', '/user/' + id);
}"""
STATE = """() => { const hd = document.querySelector('.prof-head'); const sr = document.getElementById('prism-ui').shadowRoot;
  return { decorated: !!hd && hd.classList.contains('mx-prof'), ring: hd && hd.querySelector('.mx-pring')?.className, fx: !!(hd && hd.querySelector('.mx-pfx')),
    tag: hd && hd.querySelector('.mx-ptag')?.textContent, name: hd && hd.querySelector('h1').className, c1: hd && hd.style.getPropertyValue('--mx-c1'),
    bg: hd ? getComputedStyle(hd).backgroundImage.slice(0, 60) : null, hiddenBg: !!(hd && hd.querySelector('.mx-pb-bg')) } }"""

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width': 1440, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        calls = []
        async def gh(route):
            u = urllib.parse.unquote(route.request.url); calls.append(u)
            if 'search/repositories' in u and 'mxdify-profile' in u:
                for uid, items in SEARCH.items():
                    if f'"{uid}"' in u: return await route.fulfill(json={"items": items}, headers={'Access-Control-Allow-Origin': '*'})
                return await route.fulfill(json={"items": []}, headers={'Access-Control-Allow-Origin': '*'})
            await route.fulfill(status=404)
        async def raw(route):
            u = route.request.url
            for full, m in RAW.items():
                if f'/{full}/' in u and u.endswith('mxdify-profile.json'): return await route.fulfill(body=json.dumps(m), headers={'Access-Control-Allow-Origin': '*'})
            await route.fulfill(status=404)
        await pg.route('https://api.github.com/**', gh); await pg.route('https://raw.githubusercontent.com/**', raw)
        hist = [{"t": f"Song {i}", "a": "Artist", "c": IMG + f, "s": 200, "at": 1763900000000 + i} for i, f in enumerate(
            ['ab67616d00004851rose.jpg', 'ab67616d00004851ocean.jpg', 'ab67616d00004851lime.jpg', 'ab67616d00004851sunset.jpg'])]
        await pg.add_init_script("localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'nebula', lookFrom:'nebula', effect:{type:'nebula',layer:'auto'}, profile:{showOthers:true}}));localStorage.setItem('prism:privacy031','1');"
                                 f"localStorage.setItem('prism:history:v1', {json.dumps(json.dumps(hist))})")
        await pg.add_init_script(WINDOW_MODE)  # window layout; run16 covers page mode
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1500)
        r = {}
        await pg.evaluate("document.querySelector('[data-testid=user-widget-link]').setAttribute('aria-label','Brandon')")
        # 1) own profile, defaults
        await pg.evaluate(PROFILE_JS, ['brandonk', 'Brandon', True]); await pg.wait_for_timeout(1800)
        r['own'] = await pg.evaluate(STATE); r['myId'] = await pg.evaluate("Mxdify.settings.profile.myId")
        await pg.screenshot(path='shots/110-profile-own.png')
        # 2) editor
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(600)
        host = pg.locator('#prism-ui')
        await host.locator('nav button', has_text='Profile').click(); await pg.wait_for_timeout(1200)
        r['preview'] = await pg.evaluate("(() => { const pv = document.getElementById('prism-ui').shadowRoot.querySelector('.pprev'); return { deco: pv.classList.contains('mx-prof'), fx: !!pv.querySelector('.mx-pfx'), ring: !!pv.querySelector('.mx-pring'), tag: pv.querySelector('.mx-ptag')?.textContent } })()")
        await pg.screenshot(path='shots/111-profile-editor.png')
        await host.locator('.seg button', has_text='Aurora').click(); await pg.wait_for_timeout(900)
        await host.locator('.seg button', has_text='Pulse').click(); await pg.wait_for_timeout(300)
        await host.locator('.seg button', has_text='Glow').last.click(); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/112-profile-editor-aurora.png')
        r['afterEdit'] = await pg.evaluate(STATE)
        await host.locator('.seg button', has_text='My covers').click(); await pg.wait_for_timeout(600)
        await pg.evaluate("Mxdify.set('profile.tagline', 'late-night playlists and lo-fi forever'); Mxdify.set('profile.effect', 'sparkles'); Mxdify.set('profile.ring', 'spin'); Mxdify.set('profile.name', 'gradient')")
        await pg.wait_for_timeout(300)
        await pg.evaluate("Mxdify.close()"); await pg.wait_for_timeout(1500)
        r['covers'] = await pg.evaluate(STATE)
        r['coverLayers'] = await pg.evaluate("getComputedStyle(document.querySelector('.prof-head')).backgroundImage.split('url(').length - 1")
        await pg.screenshot(path='shots/113-profile-covers.png')
        # 3) someone else's shared look
        await pg.evaluate(PROFILE_JS, ['sam.k', 'Sam', False]); await pg.wait_for_timeout(2500)
        r['other'] = await pg.evaluate(STATE)
        await pg.screenshot(path='shots/114-profile-other.png')
        # 4) two people claim the same id, and a malicious manifest: both ignored
        await pg.evaluate(PROFILE_JS, ['zoe', 'Zoe', False]); await pg.wait_for_timeout(2200)
        r['conflict'] = await pg.evaluate(STATE)
        await pg.evaluate(PROFILE_JS, ['mal', 'Mal', False]); await pg.wait_for_timeout(2200)
        r['malicious'] = await pg.evaluate(STATE)
        await pg.evaluate(PROFILE_JS, ['nobody', 'Nobody', False]); await pg.wait_for_timeout(2200)
        r['noShare'] = await pg.evaluate(STATE)
        # 5) hide a shared look
        await pg.evaluate(PROFILE_JS, ['sam.k', 'Sam', False]); await pg.wait_for_timeout(1500)
        r['cached'] = await pg.evaluate(STATE)
        await pg.locator('.mx-pchip button').click(); await pg.wait_for_timeout(1200)
        r['afterHide'] = await pg.evaluate(STATE); r['hidden'] = await pg.evaluate("Mxdify.settings.profile.hidden")
        # 6) not a profile page
        await pg.evaluate("history.pushState({}, '', '/album/xyz')"); await pg.wait_for_timeout(1200)
        r['albumRoute'] = await pg.evaluate(STATE)
        # 7) switched off
        await pg.evaluate("Mxdify.set('profile.on', false)")
        await pg.evaluate(PROFILE_JS, ['brandonk', 'Brandon', True]); await pg.wait_for_timeout(1500)
        r['off'] = await pg.evaluate(STATE)
        r['searches'] = sum(1 for c in calls if 'search/repositories' in c)
        r['errors'] = errs
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
