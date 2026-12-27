"""saves the pictures the plain version and the list use, all drawn by this page's own 3D scene: python tools/pics.py DEV_URL PNG_FOLDER"""
import sys,base64
from playwright.sync_api import sync_playwright
JS="""async i=>{const m=await __scene(),{LAMPS}=await import('/data.js'),c=document.createElement('canvas');c.style.cssText='position:fixed;left:0;top:0;width:900px;height:900px;z-index:99';document.body.append(c);const L=await m.start(c,{keep:true,still:true});L.lamp(i,true);L.table(0,true);L.wire((275-75-80-LAMPS[i].h)/100,true);L.light(true,true);L.inset([-110,-66,1120,1120],false);L.cordless();L.snap();const u=c.toDataURL('image/png');c.remove();return[LAMPS[i].id,u]}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=vulkan','--enable-gpu','--ignore-gpu-blocklist'])
    for i in range(12):
        g=b.new_context(viewport={'width':1000,'height':900}).new_page();g.goto(sys.argv[1]+'?still');g.wait_for_timeout(300);k,u=g.evaluate(JS,i);g.context.close()
        open(f'{sys.argv[2]}/{k}.png','wb').write(base64.b64decode(u.split(',')[1]))
    b.close()
