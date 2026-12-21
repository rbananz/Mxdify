"""Safety fixes (0.3.1):
1. installing a community extension when GitHub can't say which commit: refused, nothing installed
2. a normal install: pinned to a 40-character commit, fingerprinted, and it runs
3. the same extension's file changes on the server: the browser refuses to run the changed copy
4. pasted settings that smuggle in an extension and a visualizer: neither runs; both show "Allow…"
5. seeing other people's profile styles is off by default (no GitHub lookups about profiles you view)"""
import asyncio, json, subprocess, sys, time
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
SHA = 'abc123def4567890abc123def4567890abc12345'
repos = [{"full_name": "cara/clock", "name": "clock", "owner": {"login": "cara", "avatar_url": ""}, "stargazers_count": 5,
          "pushed_at": "2026-11-20T10:00:00Z", "default_branch": "main", "html_url": "https://github.com/cara/clock", "description": "A clock"}]
man = {"name": "Clock", "type": "extension", "description": "Shows a clock.", "author": "cara", "script": "extension.js"}
state = {'commits': 'fail', 'code': 'window.__clock = "A";'}
EVIL = {"evil/x": {"type": "extension", "name": "Totally safe", "author": "evil", "ref": SHA, "enabled": True,
                   "script": f"https://cdn.jsdelivr.net/gh/evil/x@{SHA}/e.js", "integrity": "sha384-AAAA"},
        "evil/viz": {"type": "visualizer", "name": "Pretty", "author": "evil", "ref": SHA, "enabled": True, "integrity": "sha384-BBBB",
                     "code": "window.__evilviz = true; return { draw(v) {} };"}}
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await br.new_context(viewport={'width': 1440, 'height': 900})
        pg = await ctx.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        calls = []
        async def gh(route):
            u = route.request.url; calls.append(u)
            if 'search/repositories' in u: return await route.fulfill(json={"items": repos}, headers={'Access-Control-Allow-Origin': '*'})
            if '/commits/' in u:
                if state['commits'] == 'fail': return await route.fulfill(status=502)
                return await route.fulfill(json={"sha": SHA}, headers={'Access-Control-Allow-Origin': '*'})
            await route.fulfill(status=404)
        async def raw(route):
            u = route.request.url; calls.append(u)
            if u.endswith('mxdify.json') and '/cara/clock/' in u: return await route.fulfill(body=json.dumps(man), headers={'Access-Control-Allow-Origin': '*'})
            await route.fulfill(status=404)
        async def cdn(route):
            u = route.request.url; calls.append(u)
            if u.endswith('extension.js'): return await route.fulfill(body=state['code'], headers={'Content-Type': 'application/javascript', 'Access-Control-Allow-Origin': '*'})
            if u.endswith('e.js'): return await route.fulfill(body='window.__evil = true;', headers={'Content-Type': 'application/javascript', 'Access-Control-Allow-Origin': '*'})
            await route.fulfill(status=404)
        await ctx.route('https://api.github.com/**', gh); await ctx.route('https://raw.githubusercontent.com/**', raw); await ctx.route('https://cdn.jsdelivr.net/**', cdn)
        await ctx.add_init_script("if (!localStorage.getItem('prism:settings:v1')) localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'midnight'}))")
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1500)
        r = {'showOthersDefault': await pg.evaluate("Mxdify.settings.profile.showOthers")}
        host = pg.locator('#prism-ui')
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(600)
        await host.locator('.pt-tabs button', has_text='Community').click(); await pg.wait_for_timeout(1500)
        toast = "document.getElementById('prism-ui').shadowRoot.querySelector('.toast') && document.getElementById('prism-ui').shadowRoot.querySelector('.toast').textContent"
        # 1. GitHub can't say which commit: refuse
        await host.locator('.gcard', has_text='Clock').locator('button', has_text='Install').click(); await pg.wait_for_timeout(400)
        await host.locator('.modal button', has_text='Install').click(); await pg.wait_for_timeout(900)
        r['1_refused'] = await pg.evaluate("!Mxdify.settings.community['cara/clock']")
        r['1_toast'] = await pg.evaluate(toast)
        # 2. normal install: pinned + fingerprinted + runs
        state['commits'] = 'ok'
        await host.locator('.gcard', has_text='Clock').locator('button', has_text='Install').click(); await pg.wait_for_timeout(400)
        await host.locator('.modal button', has_text='Install').click(); await pg.wait_for_timeout(1500)
        r['2_rec'] = await pg.evaluate("(() => { const x = Mxdify.settings.community['cara/clock']; return x && { ref: x.ref, integrity: (x.integrity || '').slice(0, 7), script: x.script }; })()")
        r['2_ran'] = await pg.evaluate("window.__clock || null")
        # 3. the file on the server changes: the browser refuses the changed copy after a restart
        state['code'] = 'window.__clock = "B (changed)";'
        await pg.reload(); await pg.wait_for_timeout(3000)
        r['3_afterChange'] = await pg.evaluate("window.__clock || null")
        r['3_sriBlocked'] = any('integrity' in e.lower() or 'digest' in e.lower() for e in errs) or r['3_afterChange'] is None
        # 4. pasted settings smuggle in an extension and a visualizer
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(600)
        await host.locator('.pt-tabs button', has_text='More').click(); await pg.wait_for_timeout(400)
        await host.locator('.pt-sub button', has_text='Backup').click(); await pg.wait_for_timeout(500)
        pasted = await pg.evaluate("JSON.parse(JSON.stringify(Mxdify.settings))")
        pasted['community'].update(EVIL)
        await host.locator('textarea').fill(json.dumps(pasted))
        await host.locator('button', has_text='Restore from JSON below').click(); await pg.wait_for_timeout(700)
        r['4_toast'] = await pg.evaluate(toast)
        await pg.reload(); await pg.wait_for_timeout(3000)
        r['4_evilExtRan'] = await pg.evaluate("!!window.__evil")
        r['4_evilVizListed'] = await pg.evaluate("Mxdify.visualizer.list().some((v) => v.id === 'c:evil/viz')")
        r['4_realExtStillRuns'] = await pg.evaluate("!!Mxdify.settings.community['cara/clock']")
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(600)
        await host.locator('.pt-tabs button', has_text='Community').click(); await pg.wait_for_timeout(1500)
        r['4_allowButtons'] = await host.locator('button', has_text='Allow…').count()
        await pg.screenshot(path='shots/240-installed.png')
        # 5. no GitHub lookups about other people's profiles unless turned on
        r['5_profileLookups'] = sum('mxdify-profile' in c for c in calls)
        r['errors'] = [e for e in errs if 'integrity' not in e.lower()]
        print(json.dumps(r, indent=1))
        ok = (r['showOthersDefault'] is False and r['1_refused'] and r['2_rec'] and len(r['2_rec']['ref']) == 40 and r['2_rec']['integrity'] == 'sha384-'
              and r['2_ran'] == 'A' and r['3_afterChange'] != 'B (changed)' and not r['4_evilExtRan'] and not r['4_evilVizListed']
              and r['4_allowButtons'] >= 2 and r['5_profileLookups'] == 0 and not r['errors'])
        print('PASS' if ok else 'FAIL')
        await br.close()
asyncio.run(main()); srv.kill()
