import asyncio, json, subprocess, time, sys
from playwright.async_api import async_playwright
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8771'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width':1440,'height':900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8771/test/mock.html'); await pg.wait_for_timeout(1200)
        r={}
        # A) newer Spotify: no title/artist test ids, widget has links + aria-label
        await pg.evaluate("""(()=>{const t=document.getElementById('nptitle'), a=document.getElementById('npartist');
          t.removeAttribute('data-testid'); a.removeAttribute('data-testid');
          t.innerHTML='<a href="/track/1">Linda Lou</a>'; a.innerHTML='<a href="/artist/9">Ethan Miller</a>';
          document.querySelector('[data-testid=now-playing-widget]').setAttribute('aria-label','Now playing: Linda Lou by Ethan Miller');})()""")
        r['widgetLinks']=await pg.evaluate("(({title,artist})=>title+' / '+artist)(Prism.nowPlaying())")
        # B) only aria-label
        await pg.evaluate("document.getElementById('nptitle').innerHTML='x'; document.getElementById('npartist').innerHTML='';document.getElementById('nptitle').textContent=''")
        r['ariaOnly']=await pg.evaluate("(({title,artist})=>title+' / '+artist)(Prism.nowPlaying())")
        # C) media session wins
        await pg.evaluate("navigator.mediaSession.metadata=new MediaMetadata({title:'Session Song', artist:'Session Artist', artwork:[{src:'img/ab67616d00004851ocean.jpg',sizes:'64x64'},{src:'img/ab67616d0000b273ocean.jpg',sizes:'640x640'}]}); navigator.mediaSession.playbackState='paused'")
        r['mediaSession']=await pg.evaluate("JSON.stringify(Prism.nowPlaying())")
        await pg.keyboard.press('Control+Alt+KeyZ'); await pg.wait_for_timeout(1300)
        r['zenTitle']=await pg.evaluate("document.getElementById('prism-zen').shadowRoot.querySelector('.title').textContent")
        await pg.keyboard.press('Escape')
        await pg.evaluate("navigator.mediaSession.playbackState='playing'; Prism.useTheme('midnight'); Prism.setEffect('stars', {density: 65})"); await pg.wait_for_timeout(2500)
        r['fx']=await pg.evaluate("({blend:getComputedStyle(document.getElementById('prism-fx')).mixBlendMode, z:document.getElementById('prism-fx').style.zIndex, mirrors:document.querySelectorAll('.prism-mirror').length, cleared:document.querySelectorAll('[data-prism-clear]').length, base:getComputedStyle(document.querySelector('.Root__main-view')).getPropertyValue('--background-base').trim()})")
        await pg.screenshot(path='shots/70-starlight-blend.png')
        await pg.evaluate("Prism.setEffect('coderain', {density: 40})"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='shots/71-terminal-blend.png')
        await pg.evaluate("Prism.setEffect('nebula', {density: 55})"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='shots/72-nebula-blend.png')
        r['errors']=errs
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
