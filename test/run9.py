import asyncio, json, subprocess, time, sys, random
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8776'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
LRC = "\n".join(f"[00:{i*2:02d}.00] Line number {i}" for i in range(30))
FIX = json.dumps({"id":1,"duration":242,"instrumental":False,"plainLyrics":"x","syncedLyrics":LRC})
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width':1440,'height':900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        hits=[]
        async def lr(route): hits.append(1); await route.fulfill(body=FIX, content_type='application/json', headers={'Access-Control-Allow-Origin':'*'})
        await pg.route('https://lrclib.net/**', lr)
        await pg.add_init_script("localStorage.setItem('prism:settings:v1', JSON.stringify({v:4, onboarded:true, lyrics:{source:'lrclib', size:46, offset:0, style:'3d', button:true}}))")
        await pg.goto('http://localhost:8776/test/mock.html'); await pg.wait_for_timeout(800)
        # text-only clock like real Spotify (true position kept in window.__truth), artist string flickers
        await pg.evaluate("""(()=>{ const t0=performance.now()-3700; window.__truth=()=> (performance.now()-t0)/1000;
          const el=document.querySelector('[data-testid=playback-position]'); const a=document.getElementById('npartist'); let flip=false;
          (function tick(){ const s=Math.floor(__truth()); el.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); requestAnimationFrame(tick); })();
          setInterval(()=>{ flip=!flip; a.textContent = flip ? 'Solenne' : 'Solenne, Kiro'; }, 900); })()""")
        await pg.keyboard.press('Control+Alt+KeyL'); await pg.wait_for_timeout(3000)
        errsMs=[]
        for _ in range(20):
            await pg.wait_for_timeout(random.randint(150,700))
            d=await pg.evaluate("Prism.lyrics.position() - window.__truth()")
            errsMs.append(round(d*1000))
        layoutCount=await pg.evaluate("document.getElementById('prism-lyrics').shadowRoot.querySelectorAll('.line').length")
        r={'sync_error_ms': {'max_abs': max(abs(x) for x in errsMs), 'mean': round(sum(errsMs)/len(errsMs))}, 'fetches': len(hits), 'lines': layoutCount, 'errors': errs}
        # seek: jump the truth forward 30s
        await pg.evaluate("(()=>{const old=window.__truth; window.__truth=()=>old()+30;})()"); await pg.wait_for_timeout(1500)
        r['after_seek_error_ms']=round(1000*await pg.evaluate("Prism.lyrics.position() - window.__truth()"))
        # stale fine-step seek slider (value frozen) must not drag the lyrics off
        await pg.evaluate("""(()=>{ const bar=document.querySelector('[data-testid=progress-bar]'); const i=document.createElement('input'); i.type='range'; i.max='242000'; i.step='1'; i.value='5000'; bar.appendChild(i); })()""")
        await pg.wait_for_timeout(2500)
        e=[]
        for _ in range(8):
            await pg.wait_for_timeout(random.randint(150,500)); e.append(round(1000*await pg.evaluate("Prism.lyrics.position() - window.__truth()")))
        r['stale_slider_max_abs_ms']=max(abs(x) for x in e)
        # reported play state stuck on "paused" while the clock ticks
        await pg.evaluate("document.querySelector('[data-testid=progress-bar] input').remove(); Object.defineProperty(navigator.mediaSession,'playbackState',{get(){return 'paused'},configurable:true})")
        await pg.wait_for_timeout(2500)
        e=[]
        for _ in range(8):
            await pg.wait_for_timeout(random.randint(150,500)); e.append(round(1000*await pg.evaluate("Prism.lyrics.position() - window.__truth()")))
        r['stale_paused_state_max_abs_ms']=max(abs(x) for x in e)
        # exact position from the OS media controls
        await pg.evaluate("navigator.mediaSession.setPositionState({duration:242, position: window.__truth(), playbackRate:1})")
        await pg.wait_for_timeout(1200)
        e=[]
        for _ in range(8):
            await pg.wait_for_timeout(random.randint(150,500)); e.append(round(1000*await pg.evaluate("Prism.lyrics.position() - window.__truth()")))
        r['media_session_max_abs_ms']=max(abs(x) for x in e)
        r['source']=await pg.evaluate("Prism.lyrics.source()")
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
