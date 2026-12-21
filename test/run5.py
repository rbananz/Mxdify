import asyncio, json, subprocess, time, sys, random
from playwright.async_api import async_playwright
WINDOW_MODE = "try{const k='prism:settings:v1';const s=JSON.parse(localStorage.getItem(k)||'{}');s.fab=Object.assign({},s.fab,{mode:'window'});localStorage.setItem(k,JSON.stringify(s));}catch(e){}"
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8770'], cwd='/home/claude/prism', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
B='http://localhost:8770/test/'
now=int(time.time()*1000); random.seed(2)
songs=[('Glass Garden','Solenne','sunset'),('Tidal','Wavelength','ocean'),('Neon Bloom','Lumen','lime'),('Velvet','Mara June','rose'),('Golden Hour','Amber Fields','gold')]
hist=sorted([{'t':t,'a':a,'c':f'img/ab67616d00004851{c}.jpg','s':random.randint(90,260),'at':now-random.randint(0,6*86400000)} for t,a,c in (random.choice(songs) for _ in range(90))], key=lambda r:r['at'])
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page(viewport={'width':1440,'height':900})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script("if(!sessionStorage.y){sessionStorage.y=1; localStorage.setItem('prism:history:v1', %s); localStorage.setItem('prism:settings:v1', JSON.stringify({v:2, onboarded:true, themeId:'starlight', lookFrom:'starlight', lookSaved:{effect:{type:'none'},background:{type:'none'},layout:{radius:10,font:'default',floatingBar:false}}, effect:{type:'stars', layer:'back'}, background:{type:'none', panelAlpha:38}}))}" % json.dumps(json.dumps(hist)))
        await pg.add_init_script(WINDOW_MODE)  # window layout; run16 covers page mode
        await pg.goto(B+'mock.html'); await pg.wait_for_timeout(2500)
        r={}
        r['migrated']=await pg.evaluate("({v:Prism.settings.v, layer:Prism.settings.effect.layer, smooth:Prism.settings.snippets['smooth-ui'], saved: Prism.settings.lookSaved && Prism.settings.lookSaved.effect.type})")
        r['mirrors']=await pg.evaluate("[...document.querySelectorAll('.prism-mirror')].map(c=>c.parentElement.className.split(' ')[0]+':'+c.width+'x'+c.height)")
        r['tokensSolid']=await pg.evaluate("getComputedStyle(document.querySelector('.Root__main-view')).getPropertyValue('--background-base').trim()")
        shots=[('starlight','50'),('nebula','51'),('aurora','52'),('hacker','53'),('fireflies','54'),('meteors','55'),('autumn','56')]
        for tid,n in shots:
            await pg.evaluate(f"Prism.useTheme('{tid}')"); await pg.wait_for_timeout(2600)
            await pg.screenshot(path=f'shots/{n}-{tid}.png')
        # smart mood
        await pg.evaluate("Prism.useTheme('midnight'); Prism.set('dynamic','album-smart')"); await pg.wait_for_timeout(3000)
        r['smartSunset']=await pg.evaluate("Prism.diagnose().split('\\n').find(l=>l.startsWith('Effect'))")
        await pg.screenshot(path='shots/57-smart-sunset.png')
        await pg.click('#next'); await pg.wait_for_timeout(3500)
        r['smartOcean']=await pg.evaluate("Prism.diagnose().split('\\n').find(l=>l.startsWith('Effect'))")
        await pg.click('#next'); await pg.wait_for_timeout(3500)
        r['smartLime']=await pg.evaluate("Prism.diagnose().split('\\n').find(l=>l.startsWith('Effect'))")
        await pg.screenshot(path='shots/58-smart-lime.png')
        await pg.evaluate("Prism.set('dynamic','off'); Prism.useTheme('nebula')"); await pg.wait_for_timeout(800)
        # zen styles
        await pg.keyboard.press('Control+Alt+KeyZ'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/60-zen-cover.png')
        for i,name in [(2,'vinyl'),(3,'ambient'),(4,'clock')]:
            await pg.keyboard.press(f'Digit{i}'); await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f'shots/6{i}-zen-{name}.png')
        r['zenStyle']=await pg.evaluate("Prism.settings.zen.style")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
        # hover preview + share card
        await pg.click('#prism-topbtn'); await pg.wait_for_timeout(500)
        host=pg.locator('#prism-ui')
        await host.locator('nav button', has_text='Themes').click(); await pg.wait_for_timeout(500)
        await host.locator('.theme', has_text='Aurora').first.hover(); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='shots/64-hover-preview.png')
        await host.locator('nav').get_by_role('button', name='Extensions', exact=True).click(); await pg.wait_for_timeout(300)
        await host.locator('button', has_text='Create share card').click(); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='shots/65-share-card.png')
        r['errors']=errs
        print(json.dumps(r, indent=1))
        await br.close()
try: asyncio.run(main())
finally: srv.terminate()
