"""screenshots of the page at each size: python tools/shots.py URL OUTDIR 1366,1920,390 lamp-id:table:gap ..."""
import sys
from playwright.sync_api import sync_playwright
url,out,sizes=sys.argv[1:4];S={'1366':(1366,768),'1920':(1920,1080),'390':(390,844),'1024':(1024,768)};E=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist'])
    for s in sizes.split(','):
        w,h=S[s];m=w<500;g=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if m else 1,has_touch=m,is_mobile=m).new_page();g.on('console',lambda x:x.type in('error','info','warning') and E.append(x.text[:900]));g.on('pageerror',lambda e:E.append(str(e)[:500]))
        for k in sys.argv[4:]:
            q=k.split(':');i,t,gap=q+['','0','82'][len(q):]
            g.goto('about:blank');g.goto(url+'?dev&3d'+('' if i=='dark' else '#'+i));g.wait_for_function('!!window.__n',timeout=30000);g.wait_for_timeout(1300)
            if t!='0':g.evaluate(f"document.querySelector('#table [data-i=\"{t}\"]').click()")
            if gap!='82' and i!='dark':g.evaluate(f'__n.hang({gap})')
            g.wait_for_timeout(2200);g.screenshot(path=f'{out}/{s}-{i[:14]}-{t}-{gap}.png')
        print(s,g.evaluate('JSON.stringify(__n.live.info)'));g.context.close()
    print(list(dict.fromkeys(E))[:4]);b.close()
