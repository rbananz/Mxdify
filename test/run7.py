import asyncio, json, subprocess, time, sys
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8772'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
LRC = "\n".join(f"[{(i*3)//60:02d}:{(i*3)%60:02d}.00] {t}" for i,t in enumerate([
 "Lights are humming on the empty street", "Glass garden blooming underneath my feet", "Every color bending into one",
 "I keep on walking till the night is done", "", "Hold the moment, let it spin", "Silver echoes pulling me back in",
 "Turn it up and let the city glow", "Somewhere only the dreamers go", "Glass garden, glass garden", "Shine on, shine on", "Til the morning comes"]))
FIX = json.dumps({"id":1,"trackName":"Glass Garden","artistName":"Solenne","duration":242,"instrumental":False,"plainLyrics":"x","syncedLyrics":LRC})
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width':1440,'height':900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        hits=[]
        async def lr(route):
            hits.append(route.request.url); await route.fulfill(body=FIX, content_type='application/json', headers={'Access-Control-Allow-Origin':'*'})
        await pg.route('https://lrclib.net/**', lr)
        await pg.add_init_script("localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true}))")
        await pg.goto('http://localhost:8772/test/mock.html'); await pg.wait_for_timeout(1200)
        # make the mock clock tick, with a ms range input like Spotify's
        await pg.evaluate("""(()=>{const bar=document.querySelector('[data-testid=progress-bar]'); const inp=document.createElement('input'); inp.type='range'; inp.min=0; inp.max=242000; inp.value=0; inp.style.display='none'; bar.append(inp);
          let ms=0; setInterval(()=>{ ms+=250; inp.value=ms; const s=Math.floor(ms/1000); document.querySelector('[data-testid=playback-position]').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); },250); })()""")
        r={}
        r['lyricsBtn']=await pg.evaluate("!!document.getElementById('prism-lyricsbtn') && document.getElementById('prism-lyricsbtn').nextElementSibling.getAttribute('data-testid')")
        await pg.click('#prism-lyricsbtn'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/80-lyrics-consent.png')
        sr="document.getElementById('prism-lyrics').shadowRoot"
        await pg.locator('#prism-lyrics button', has_text='Use LRCLIB').click(); await pg.wait_for_timeout(1500)
        r['lrclibCalled']=hits[:1]
        r['lines']=await pg.evaluate(f"{sr}.querySelectorAll('.line').length")
        await pg.wait_for_timeout(6500)
        await pg.mouse.move(1000, 300); await pg.wait_for_timeout(800)
        r['activeAt']=await pg.evaluate(f"[Prism.lyrics.position().toFixed(1), {sr}.querySelector('.line.on')?.textContent]")
        await pg.screenshot(path='shots/81-lyrics-3d.png')
        await pg.keyboard.press('KeyD'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='shots/82-lyrics-flat.png')
        await pg.keyboard.press('KeyD'); await pg.keyboard.press('BracketRight'); await pg.wait_for_timeout(300)
        r['offset']=await pg.evaluate("Prism.settings.lyrics.offset")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
        r['closed']=await pg.evaluate(f"!{sr}.querySelector('.ly').classList.contains('open')")
        # cached: second open shouldn't re-hit network
        n=len(hits); await pg.keyboard.press('Control+Alt+KeyL'); await pg.wait_for_timeout(800); r['cached']=len(hits)==n
        await pg.keyboard.press('Escape')
        for eff,n_ in [('warp','83'),('galaxy','84'),('bokeh','85'),('snow','86')]:
            await pg.evaluate(f"Prism.setEffect('{eff}', {{density: 60}})"); await pg.mouse.move(700, 400); await pg.wait_for_timeout(600); await pg.mouse.move(760, 430); await pg.wait_for_timeout(1800)
            await pg.screenshot(path=f'shots/{n_}-{eff}.png')
        r['errors']=errs
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
