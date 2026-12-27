/* simple lamps drawn to the listed width and height: dome, globe, cone, drum in woven, glass or metal.
   Each one also gives a "gobo": how much light leaves it in every direction, worked out from the same outline. */
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {PI,sin,cos,min,max,abs,atan2,hypot}=Math,TAU=PI*2,mix=(a,b,t)=>a+(b-a)*t,step=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
/* cap: height of the neck, bulb: height above the rim, open: what leaves through walls */
const LOOK={
 '00':{cap:.02,bulb:.42,rings:15,ribs:44,a:.0021,colour:'#a9713c'},'10':{cap:.015,bulb:.52,rings:19,ribs:36,a:.0024,colour:'#8f5526'},
 '20':{cap:.05,bulb:.34,rings:30,ribs:52,a:.0029,colour:'#8a4b22'},'30':{cap:.05,bulb:.5,rings:4,ribs:30,a:.0026,colour:'#15130f'},
 '01':{cap:.05,bulb:.62,glass:'#ffa63d',see:.62},'11':{cap:.075,bulb:.52,glass:'#fff3dd',see:.9,band:1},'21':{cap:.055,bulb:.5,opal:1,see:.55},'31':{cap:.065,bulb:.66,glass:'#fff3dd',see:.92},
 '02':{cap:.045,bulb:.74,paint:'#f0b21c'},'12':{cap:.03,bulb:.5,blades:14,colour:'#dcb355'},'22':{cap:.05,bulb:.72,paint:'#1f5a3c'},'32':{cap:.09,bulb:.52,paint:'#17181a'}}
export function outline(l){const k=LOOK[`${l.shape}${l.made}`],R=l.w/200,H=l.h/100,hs=H-k.cap,p=[],n=40
  for(let i=0;i<=n;i++){const t=i/n;let r,y=t*hs
    if(l.shape==0){const a=t*1.48;r=R*cos(a)**.8;y=hs*sin(a)/sin(1.48)}
    else if(l.shape==1){const a=mix(l.made==1?.02:.42,PI-.13,t);r=R*sin(a);y=(hs/2)*(cos(l.made==1?.02:.42)-cos(a))*2/(cos(l.made==1?.02:.42)-cos(PI-.13))}
    else if(l.shape==2)r=l.made==0?R*mix(cos((t*1.0-.12)*1.32)**1.0,1-t*.8,.35):R*mix(1,.14,t**.94)
    else r=l.made==0?R*mix(.8,1,step(0,.16,t))*mix(1,.42,step(.72,1,t)):l.made==2?R*(t<.72?mix(1,.93,t/.72):mix(.93,.3,step(.72,1,t))):R
    p.push([r,y])}
  return{p,k,R,H,hs,yb:hs*k.bulb}}
/* light in each direction: 1024 round, 512 from straight down to straight up */
export function gobo(l){const{p,k,yb}=outline(l),W=1024,HH=512,d=new Uint8Array(W*HH*4),s=[0];for(let i=1;i<p.length;i++)s.push(s[i-1]+hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
  const el=p.map(q=>atan2(q[1]-yb,q[0])),tot=s.at(-1),g=new T.Color(k.glass||'#fff3dd');let sum=0,w=0
  const row=new Float32Array(W)
  for(let j=0;j<HH;j++){const e=((j+.5)/HH-.5)*PI;let c=[1,1,1],q=null
    if(e>el[0]){let i=1;while(i<el.length&&el[i]<e)i++;q=i<el.length?mix(s[i-1],s[i],(e-el[i-1])/(el[i]-el[i-1]||1))/tot:2}
    row.fill(1)
    if(q!==null){if(q>=1.5)row.fill(0)
      else if(k.paint)row.fill(0)
      else if(k.glass){c=[g.r,g.g,g.b];for(let i=0;i<W;i++)row[i]=k.see*(k.band&&abs(q-.5)<.045?0:1)*(.93+.07*sin(i/W*TAU*3+q*5))}
      else if(k.opal){for(let i=0;i<W;i++)row[i]=k.see*(.8+.2*cos(i/W*TAU*28))}
      else if(k.blades)for(let i=0;i<W;i++){const f=abs((i/W*k.blades)%1-.5);row[i]=step(.13,.17,f)}
      else{const f=abs((q*k.rings)%1-.5),thin=k.rings<9,a=thin?step(.035,.05,f):step(.17,.24,f);for(let i=0;i<W;i++){const v=abs((i/W*k.ribs)%1-.5);row[i]=a*step(thin?.09:.12,thin?.13:.18,v)}}}
    for(let i=0;i<W;i++){const o=(j*W+i)*4,v=row[i]*255;d[o]=v*c[0];d[o+1]=v*c[1];d[o+2]=v*c[2];d[o+3]=255;sum+=row[i]*cos(e);w+=cos(e)}}
  const t=new T.DataTexture(d,W,HH);t.wrapS=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true
  return{map:t,out:sum/w}}
function tube(path,closed,a,seg=5){const n=path.length,v=[],nn=[],ix=[],P=path.map(p=>new T.Vector3(...p)),d=new T.Vector3,u=new T.Vector3,b=new T.Vector3,o=new T.Vector3
  for(let i=0;i<n;i++){d.subVectors(P[closed?(i+1)%n:min(n-1,i+1)],P[closed?(i+n-1)%n:max(0,i-1)]).normalize();u.set(P[i].x,0,P[i].z).normalize();b.crossVectors(d,u).normalize();u.crossVectors(b,d)
    for(let j=0;j<seg;j++){const q=j/seg*TAU;o.set(0,0,0).addScaledVector(u,cos(q)).addScaledVector(b,sin(q));nn.push(o.x,o.y,o.z);v.push(P[i].x+o.x*a,P[i].y+o.y*a,P[i].z+o.z*a)}}
  for(let i=0;i<(closed?n:n-1);i++)for(let j=0;j<seg;j++){const A=i*seg+j,B=i*seg+(j+1)%seg,C=((i+1)%n)*seg+j,D=((i+1)%n)*seg+(j+1)%seg;ix.push(A,C,B,B,C,D)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setIndex(ix);return g}
const lathe=(p,seg=72)=>new T.LatheGeometry(p.map(q=>new T.Vector2(max(q[0],.0005),q[1])),seg)
/* m: {paint(colour,rough,metal,inside), glass(colour)} from the scene, so every part shares the lighting code */
export function build(l,m){const{p,k,R,H,hs,yb}=outline(l),g=new T.Group,add=(geo,mat)=>{const x=new T.Mesh(geo,mat);g.add(x);return x},brass=m.paint(l.made==0?'#2a241c':'#d8b45e',.32,l.made==0?.2:.9)
  const at=q=>{const f=q*(p.length-1),i=min(p.length-2,f|0);return[mix(p[i][0],p[i+1][0],f-i),mix(p[i][1],p[i+1][1],f-i)]}
  if(l.made==0){const G=[],thin=k.rings<9
    for(let i=0;i<=k.rings;i++){const[r,y]=at(i/k.rings),c=[];for(let j=0;j<72;j++)c.push([cos(j/72*TAU)*r,y,sin(j/72*TAU)*r]);G.push(tube(c,true,k.a*(i==0||i==k.rings||thin?2:1.35),6))}
    for(let i=0;i<k.ribs;i++){const c=[];for(let j=0;j<=22;j++){const[r,y]=at(j/22),w=thin?0:((i+j)%2?1:-1)*k.a*.7;c.push([cos(i/k.ribs*TAU)*(r+w),y,sin(i/k.ribs*TAU)*(r+w)])}G.push(tube(c,false,k.a*(thin?1.15:.9),5))}
    add(mergeGeometries(G),m.paint(k.colour,.75,0))}
  else if(k.paint){const t=.0016,out=p.map(q=>[...q]);add(lathe(out),m.paint(k.paint,l.shape==0?.38:.5,0));const inn=p.map(q=>[max(.001,q[0]-t*1.6),q[1]]),q=add(lathe(inn),m.paint('#fff4de',.6,0,true));add(tube(Array.from({length:72},(_,j)=>[cos(j/72*TAU)*(p[0][0]-t*.8),p[0][1],sin(j/72*TAU)*(p[0][0]-t*.8)]),true,.0016,6),m.paint(k.paint,.4,0))}
  else if(k.blades){const G=[];for(let i=0;i<k.blades;i++){const a=i/k.blades*TAU,v=[],ix=[],w=.0052;p.forEach(([r,y],j)=>{for(const s of[-1,1])v.push(cos(a)*r-sin(a)*s*w*min(1,r/R+.25),y,sin(a)*r+cos(a)*s*w*min(1,r/R+.25));if(j){const b=j*2;ix.push(b-2,b-1,b,b,b-1,b+1)}});const x=new T.BufferGeometry;x.setAttribute('position',new T.Float32BufferAttribute(v,3));x.setIndex(ix);x.computeVertexNormals();G.push(x)}
    for(const f of[0,1]){const[r,y]=at(f);G.push(Object.assign(new T.CylinderGeometry(max(r,.02),max(r,.02),.008,48,1,true)).translate(0,y,0).toNonIndexed())}
    add(mergeGeometries(G.map(x=>{x=x.index?x.toNonIndexed():x;x.deleteAttribute('uv');return x})),m.paint(k.colour,.28,.75,false,true))}
  else if(k.opal){const x=lathe(p,280),a=x.attributes.position;for(let i=0;i<a.count;i++){const X=a.getX(i),Z=a.getZ(i),r=hypot(X,Z),f=1+.035*cos(atan2(Z,X)*28);a.setX(i,X*f);a.setZ(i,Z*f)}x.computeVertexNormals();add(x,m.opal())}
  else{const b=lathe(p),f=add(b,m.glass(k.glass,T.BackSide,l.shape==0));f.renderOrder=3;add(b,m.glass(k.glass,T.FrontSide,l.shape==0)).renderOrder=6
    if(l.shape!=1){add(tube(Array.from({length:72},(_,j)=>[cos(j/72*TAU)*p[0][0],p[0][1],sin(j/72*TAU)*p[0][0]]),true,.0018,6),m.glass(k.glass,T.FrontSide,l.shape==0)).renderOrder=6}
    if(k.band){const[r]=at(.5);add(new T.CylinderGeometry(r*1.006,r*1.006,.018,72,1,true).translate(0,at(.5)[1],0),m.paint('#d8b45e',.3,.9,false,true))}}
  /* neck, socket and bulb */
  const rt=max(p.at(-1)[0],.014),neck=l.made==2&&l.shape==0?m.paint('#a8743f',.6,0):brass;add(lathe([[rt+.003,hs-.004],[max(.02,rt*.75),hs+(H-hs)*.45],[.011,H-.004],[.004,H]],32),neck)
  add(new T.CylinderGeometry(.015,.017,max(.02,hs-yb-.035),20).translate(0,(hs+yb+.035)/2,0),brass)
  const br=min(.028,R*.36),bulb=add(new T.SphereGeometry(br,24,18).scale(1,1.12,1).translate(0,yb,0),m.bulb);bulb.renderOrder=4
  return{group:g,yb,R,H,br,solid:!!k.paint}}
