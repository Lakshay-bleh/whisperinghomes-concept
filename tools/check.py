"""load size, frame times and the plain version: python tools/check.py URL OUTDIR"""
import sys
from playwright.sync_api import sync_playwright
url,out=sys.argv[1:3]
FPS="""()=>new Promise(d=>{const f=[];document.querySelector('#table [data-i="2"]').click();setTimeout(()=>{let l=performance.now(),t0=l;requestAnimationFrame(function k(n){f.push(n-l);l=n;__n.hang(90+45*Math.sin((n-t0)/300));__n.live.sway(.02*Math.sin(n/400));if(n-t0<4000)requestAnimationFrame(k);else{f.shift();f.sort((a,b)=>a-b);d({fps:Math.round(f.length/4),median:+f[f.length>>1].toFixed(1),p95:+f[f.length*.95|0].toFixed(1),worst:+f.at(-1).toFixed(1),dpr:__n.live.info.dpr,calls:__n.live.info.calls})}})},900)})"""
with sync_playwright() as p:
    for name,args in(('gpu',['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist']),('nowebgl',['--disable-gpu','--disable-3d-apis'])):
        b=p.chromium.launch(channel='chrome',headless=True,args=args);E=[]
        def page(**k):
            g=b.new_context(**k).new_page();g.on('console',lambda x:x.type=='error' and E.append(x.text[:200]));g.on('pageerror',lambda e:E.append(str(e)[:300]));return g
        ph=dict(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True)
        if name=='gpu':
            for n,kw,thr in(('1366',dict(viewport={'width':1366,'height':768}),1),('1920',dict(viewport={'width':1920,'height':1080}),1),('phone, cpu/4',ph,4)):
                g=page(**kw);s=[];cd=g.context.new_cdp_session(g);cd.send('Network.enable');cd.on('Network.loadingFinished',lambda e:s.append(e['encodedDataLength']))
                if thr>1:cd.send('Emulation.setCPUThrottlingRate',{'rate':thr})
                g.goto(url+'?dev#globo-rattan-hanging-lamp');g.wait_for_function('!!window.__n');t=g.evaluate('performance.now()|0');g.wait_for_timeout(2000);a=round(sum(s)/1024);r=g.evaluate(FPS);g.evaluate("scrollTo(0,99999)");g.wait_for_timeout(1500);print(n,'KB',a,'whole page KB',round(sum(s)/1024),'files',len(s),'ready ms',t,r,flush=True);g.context.close()
            g=page(viewport={'width':1366,'height':768},reduced_motion='reduce');g.goto(url);g.wait_for_timeout(700);print('reduced motion:','3D' if g.evaluate("document.documentElement.classList.contains('live')") else 'plain')
        for kw,n in((dict(viewport={'width':1366,'height':768}),'1366'),(ph,'390')):
            g=page(**kw);g.goto(url+'?still');g.wait_for_timeout(700);g.locator('#shape [data-i="1"]').click();g.locator('#made [data-i="0"]').click();g.wait_for_timeout(700);g.screenshot(path=f'{out}/{name}-{n}.png');print(name,'plain',n,g.locator('#shop').get_attribute('href'))
        print(name,'errors',list(dict.fromkeys(E))[:3],flush=True);b.close()
