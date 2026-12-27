"""opens every shop link this page uses, slowly, and checks the details against each page: python tools/shopcheck.py FIRST LAST"""
import sys,re,json,subprocess
from playwright.sync_api import sync_playwright
D=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import{LAMPS}from'./src/data.js';console.log(JSON.stringify(LAMPS))"]));bad=0
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True);g=b.new_context(viewport={'width':1366,'height':768}).new_page()
    for l in D[int(sys.argv[1]):int(sys.argv[2])]:
        r=g.goto(l['href'],wait_until='domcontentloaded',timeout=25000);g.wait_for_timeout(2500)
        T=g.evaluate("(()=>{const m=document.querySelector('main').cloneNode(true);m.querySelectorAll('script,style').forEach(e=>e.remove());const w=document.createTreeWalker(m,4);let o=[],n;while(n=w.nextNode()){const s=n.textContent.trim().replace(/\\s+/g,' ');s&&o.push(s)}return o})()")
        f=lambda k:T[T.index(k)+1] if k in T else '';cta=g.evaluate("(()=>{const e=document.querySelector('button[name=add]');return e?e.innerText.trim()+(e.disabled?' (disabled)':''):'none'})()")
        name=next((t for t in T if t.lower().startswith(l['name'].lower())),'')
        miss=[k for k,ok in dict(name=name,size=f"{l['w']} X {l['w']} X {l['h']} CM" in f('Dimensions'),material=f('Material')==l['of'],colour=f('Color')==l['colour'],bulb=(f('Light Bulb Included'),f('Holder Type'),f('Led Wattage'))==('No','E27','Up to 40W'),wire=f('Wire Length')=='1 Meter').items() if not ok]
        ok=r.status==200 and g.url==l['href'] and not miss;bad+=not ok;print('ok ' if ok else 'BAD',r.status,name,'|',f('Dimensions')[:60],'|',cta,miss or '',flush=True)
    b.close()
print('differences',bad)
