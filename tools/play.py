"""uses the page like a shopper, on the real clock: python tools/play.py URL WxH   (SOFT=1 for a machine with no graphics card)"""
import sys,os,time,json,subprocess
from playwright.sync_api import sync_playwright
url,wh=sys.argv[1:3];SOFT=os.environ.get('SOFT');w,h=map(int,wh.split('x'));m=w<500;E=[];bad=[];n=0
D=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import{LAMPS}from'./src/data.js';console.log(JSON.stringify(LAMPS))"]))
args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'] if SOFT else ['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=args);c=b.new_context(viewport={'width':w,'height':h},has_touch=m,is_mobile=m,device_scale_factor=2 if m else 1);g=c.new_page();J=g.evaluate;cd=c.new_cdp_session(g)
    g.on('console',lambda x:x.type in('error','info') and E.append(x.text[:300]));g.on('pageerror',lambda e:E.append(str(e)[:300]))
    def say(t,ok):
        global n
        n+=1;ok or (bad.append(t),print('  FAILED',t,flush=True))
    def until(f,s):
        t=time.time()
        while time.time()-t<s:
            if J(f):return round(time.time()-t,2) or .01
            g.wait_for_timeout(30)
    tap=lambda q:g.locator(q).tap() if m else g.locator(q).click()
    def drag(q,dx,dy,steps=12):
        r=g.locator(q).bounding_box();x,y=r['x']+r['width']/2,r['y']+r['height']/2
        ev=(lambda t,x,y:cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})) if m else (lambda t,x,y:{'touchStart':lambda:(g.mouse.move(x,y),g.mouse.down()),'touchMove':lambda:g.mouse.move(x,y),'touchEnd':g.mouse.up}[t]())
        ev('touchStart',x,y)
        for k in range(1,steps+1):ev('touchMove',x+dx*k/steps,y+dy*k/steps);g.wait_for_timeout(16)
        ev('touchEnd',x+dx,y+dy)
    seen="(q=>[...document.querySelectorAll(q)].every(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1&&r.left>=-1&&r.right<=innerWidth+1&&r.width>=40&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}))"
    g.goto(url+'?dev&3d');g.wait_for_function('!!window.__n',timeout=45000);print(J('__n.live.info.gpu'))
    print('opening ends',until('!__n.live.info.opening',20),'s');say('starts dark',not J('__n.on'))
    say('controls in view',J(seen+"('.plate button,#cord,#shop,#snd')"))
    drag('#cord',4,45);say('dragging the cord lights it',until('__n.on',3));g.wait_for_timeout(500);drag('#cord',0,0,1);say('a tap turns it off',until('!__n.on',3));g.wait_for_timeout(300);t=time.time();J("document.querySelector('#cord').click()");say('a click turns it on',until('__n.on',3));print('first lamp named after',round(time.time()-t,2),'s')
    say('using the cord does not scroll the page',J('scrollY')==0)
    for l in D:
        tap(f'#shape [data-i="{l["shape"]}"]');tap(f'#made [data-i="{l["made"]}"]');say(l['id'],J('__n.id')==l['id'] and g.locator('#shop').get_attribute('href')=='https://www.whisperinghomes.com/products/'+l['id'] and g.locator('#name').inner_text()==l['name'] and f"{l['w']} × {l['w']} × {l['h']} cm" in J("document.querySelector('#facts').textContent"));say('link in view',J(seen+"('#shop')"))
    for t in(1,2,0):
        tap(f'#table [data-i="{t}"]');g.wait_for_timeout(900);say(f'labels inside the page, table {t}',J("[...document.querySelectorAll('.mm')].every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})"))
    say('using the controls does not scroll the page',J('scrollY')==0)
    g.wait_for_timeout(600);a=J('__n.gap');drag('#lamp',0,-60);g.wait_for_timeout(500);b1=J('__n.gap');say(f'dragging up raises it {a}>{b1}',b1>a+8);drag('#lamp',30,h*.42);g.wait_for_timeout(700);say('stops at the listed 1 m wire',J('__n.live.wireTo')==1 and J('__n.gap')==200-100-D[-1]['h'])
    g.locator('#lamp').focus();g.keyboard.press('ArrowUp');say('arrow keys move it',J('__n.gap')==65);say('height is read out',g.locator('#lamp').get_attribute('aria-valuetext')=='65 cm above the table')
    g.locator('#cord').focus();g.keyboard.press('Enter');say('enter pulls the cord',until('!__n.on',3));g.locator('#shape [data-i="0"]').focus();g.keyboard.press('Space');say('a choice also lights the room',until('__n.on',3))
    for _ in range(12):
        if J("document.activeElement.id")=='shop':break
        g.keyboard.press('Tab')
    say('tab reaches the shop link',J("document.activeElement.id")=='shop')
    tap('#snd');say('sound off',g.locator('#snd').inner_text()=='Sound off');say('no sideways scroll',J('document.documentElement.scrollWidth')<=w)
    g.goto('about:blank');g.goto(url+'?dev&3d#globo-rattan-hanging-lamp');g.wait_for_function('!!window.__n',timeout=45000);say('a shared link opens its lamp, lit',J("__n.id=='globo-rattan-hanging-lamp'&&__n.on"))
    b.close();print(wh,'soft' if SOFT else 'gpu',f'{n-len(bad)}/{n} passed',list(dict.fromkeys(E))[:3] or 'no errors')
