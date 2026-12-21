"""Spotify's newer layout (late 2026): no Root__ classes; the main area is #main-view and the left sidebar is #Desktop_LeftSidebar_Id.
Mxdify must still open as a page there, fill the main area, and style the panels."""
import asyncio, json, subprocess, time, sys
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8777'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
SR = "document.getElementById('prism-ui').shadowRoot"
# Rewrite the stand-in Spotify window to the new layout before Mxdify runs.
NEW_LAYOUT = """document.addEventListener('DOMContentLoaded', () => {
  // Real Spotify styles its layout with hashed class names; copy the stand-in's Root__ rules onto neutral names first.
  const extra = [];
  for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch { continue; }
    for (const r of rules) if (r.cssText.includes('Root__')) extra.push(r.cssText.replace(/\\.Root__([A-Za-z-]+)/g, '.mk-$1')); }
  const st = document.createElement('style'); st.textContent = extra.join('\\n'); document.head.append(st);
  const swap = (cls, id) => { for (const el of document.querySelectorAll('.' + cls)) { el.classList.remove(cls); el.classList.add('mk-' + cls.slice(6)); if (id) el.id = id; } };
  swap('Root__main-view', 'main-view'); swap('Root__nav-bar', 'Desktop_LeftSidebar_Id'); swap('Root__globalNav', 'global-nav-bar');
  swap('Root__right-sidebar'); swap('Root__top-container'); swap('Root__now-playing-bar');
  window.__newLayout = !document.querySelector('[class*="Root__"]');
}, { once: true, capture: true });"""
STATE = """() => { const p = %s.querySelector('.panel'); const a = p.getBoundingClientRect(), b = document.getElementById('main-view').getBoundingClientRect();
  return { newLayout: window.__newLayout, pagemode: p.classList.contains('pagemode'), open: p.classList.contains('open'),
    panel: [a.left, a.top, a.width, a.height].map(Math.round), main: [b.left, b.top, b.width, b.height].map(Math.round),
    scrim: %s.querySelector('.scrim').classList.contains('open'),
    mainRadius: getComputedStyle(document.querySelector('#main-view > *')).borderTopLeftRadius,
    sidebarRadius: getComputedStyle(document.querySelector('#Desktop_LeftSidebar_Id')).borderTopLeftRadius } }""" % (SR, SR)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await br.new_page(viewport={'width': 1440, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        # An existing 2.7 user: saved settings have no fab.mode at all.
        await pg.add_init_script("localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, themeId:'northern', lookFrom:'northern', fab:{show:true, position:'auto'}, layout:{radius:18, gap:10}}))")
        await pg.add_init_script(NEW_LAYOUT)
        await pg.goto('http://localhost:8777/test/mock.html'); await pg.wait_for_timeout(1800)
        r = {}
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(800)
        r['open'] = await pg.evaluate(STATE)
        await pg.screenshot(path='shots/180-newlayout-page.png')
        await pg.set_viewport_size({'width': 1200, 'height': 760}); await pg.wait_for_timeout(1200)
        r['resized'] = await pg.evaluate(STATE)
        r['diag'] = [l for l in (await pg.evaluate("Mxdify.diagnostics()")).split('\n') if '#main-view' in l or '#Desktop_Left' in l]
        r['errors'] = errs
        o = r['open']
        ok = o['newLayout'] and o['pagemode'] and o['open'] and not o['scrim'] and o['panel'] == o['main'] and r['resized']['panel'] == r['resized']['main'] and not errs
        r['PASS'] = bool(ok)
        print(json.dumps(r, indent=1))
        await br.close()
    srv.terminate()
    sys.exit(0 if ok else 1)
asyncio.run(main())
