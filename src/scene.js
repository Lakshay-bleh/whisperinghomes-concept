import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {build,gobo} from './lamps.js'
import {LAMPS,TABLES,ROOM,GUIDE} from './data.js'
const {PI,sin,cos,min,max,abs,exp,sqrt}=Math,clamp=(x,a,b)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t)
const CEIL=ROOM.ceiling/100,TOP=ROOM.table/100,BACK=-1.75,LEFT=-3.3,RIGHT=3.6,DEEP=.9,AP=GUIDE.apart/100
const MOON=new T.Vector3(-1,.005,.5).normalize(),WIN={y:[.95,2.2],z:[-.55,.75]}
const GL=`uniform sampler2D uGobo;uniform vec3 uBulb[3];uniform mat3 uInv[3];uniform float uLit;uniform float uOn[3];uniform vec3 uBounce;uniform vec3 uTab;uniform float uSoft;uniform vec3 uMoon;
vec3 wp(){return cameraPosition-vViewPosition*mat3(viewMatrix);}
vec3 wd(vec3 n){return normalize(n*mat3(viewMatrix));}
vec3 lampOut(int i,vec3 p){vec3 d=uInv[i]*(p-uBulb[i]);float l=length(d);d/=l;return textureLod(uGobo,vec2(atan(d.z,d.x)*.15915494,asin(clamp(d.y,-1.,1.))*.31830989+.5),uSoft).rgb*uOn[i];}
float window(vec3 p){float s=(${LEFT.toFixed(2)}-p.x)/uMoon.x;vec2 q=(p+uMoon*s).zy,c=vec2(${((WIN.z[0]+WIN.z[1])/2).toFixed(3)},${((WIN.y[0]+WIN.y[1])/2).toFixed(3)}),h=vec2(${((WIN.z[1]-WIN.z[0])/2).toFixed(3)},${((WIN.y[1]-WIN.y[0])/2).toFixed(3)}),d=abs(q-c);float e=.012+.006*s,m=smoothstep(e,-e,d.x-h.x)*smoothstep(e,-e,d.y-h.y);m*=smoothstep(.018-e,.018+e,d.x)*smoothstep(.018-e,.018+e,abs(d.y-h.y*.36));return m;}
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);p=mat2(.8,.6,-.6,.8)*p;for(int i=0;i<5;i++){v+=a*ns(p);p=m*p+vec2(7.3,2.9);a*=.5;}return v;}
vec3 bounce(vec3 p,vec3 n){vec3 s=vec3(clamp(p.x,-uTab.x*.7,uTab.x*.7),uTab.z,0.)-p;float d=length(s);float f=dot(n,s/max(d,.05))*.42+.58;
 vec3 a=vec3(1.)-.5*exp(-abs(vec3(min(p.x-(${LEFT.toFixed(2)}),${RIGHT.toFixed(2)}-p.x),min(p.y,${CEIL.toFixed(2)}-p.y),p.z-(${BACK.toFixed(2)})))/.22)*(1.-abs(n));
 float u=smoothstep(uTab.z-.02,uTab.z-.12,p.y)*smoothstep(uTab.x+.35,uTab.x-.25,abs(p.x))*smoothstep(uTab.y+.35,uTab.y-.25,abs(p.z));
 return uBounce*f/(1.+d*d*.42)*a.x*a.y*a.z*(1.-.72*u);}
`
export async function start(canvas,{dead,notch=()=>{},still=false,keep=false,settled=()=>{}}){
const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:keep});R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap
const S=new T.Scene,cam=new T.PerspectiveCamera(30,1,.5,30);S.background=new T.Color('#04090a')
const U={uGobo:{value:null},uBulb:{value:[0,1,2].map(()=>new T.Vector3(0,2,0))},uInv:{value:[0,1,2].map(()=>new T.Matrix3)},uLit:{value:0},uOn:{value:[1,0,0]},uBounce:{value:new T.Vector3},uTab:{value:new T.Vector3(.6,DEEP/2,TOP)},uSoft:{value:1.4},uMoon:{value:MOON}}
/* one lighting patch for everything: the lamp's gobo, the moon through the window, light thrown back by the table */
const LB=T.ShaderChunk.lights_fragment_begin
function patch(m,{colour='',lamp=false,inside=false,thin=false}={}){m.dithering=true;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);let b=LB
   .replace('getPointLightInfo( pointLight, geometryPosition, directLight );',lamp?'getPointLightInfo( pointLight, geometryPosition, directLight );directLight.color=vec3(0.);directLight.visible=false;':'getPointLightInfo( pointLight, geometryPosition, directLight );directLight.color*=lampOut(UNROLLED_LOOP_INDEX,WP);')
   .replace('getDirectionalLightInfo( directionalLight, directLight );',`getDirectionalLightInfo( directionalLight, directLight );directLight.color*=${lamp?'.5':'window(WP)'};`)
   .replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );','vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );irradiance+=bounce(WP,WN)'+(lamp?'*2.2;':';'))
  const near=`{vec3 L=uBulb[0]-WP;for(int i=1;i<3;i++){vec3 q=uBulb[i]-WP;if(uOn[i]>0.&&dot(q,q)<dot(L,L))L=q;}float d=length(L),f=dot(WN,L/d);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.42)*uLit*(${inside?'(.5+.5*max(f,0.))*1.9/(1.+d*d*60.)':thin?'(max(f,0.)*1.5+.10)/(1.+d*d*22.)':'(pow(max(f,0.),.7)*2.6+.05)/(1.+d*d*26.)'});}`
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+GL).replace('#include <color_fragment>','#include <color_fragment>\nvec3 WP=wp();\n'+colour).replace('#include <lights_fragment_begin>',`vec3 WN=wd(normal);${lamp?near:''}\n${b}`)};m.customProgramCacheKey=()=>colour+lamp+inside+thin;return m}
const std=(o,p)=>patch(new T.MeshStandardMaterial(o),p)
/* textures, drawn here */
const tex=(w,h,f,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
const grain=tex(1024,256,(g,w,h)=>{g.fillStyle='#c9a27a';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){const y=rnd()*h,a=rnd()*.16;g.strokeStyle=rnd()<.6?`rgba(70,34,14,${a})`:`rgba(255,220,170,${a*.7})`;g.lineWidth=.4+rnd()*1.8;g.beginPath();const x=rnd()*w,l=120+rnd()*700,q=(rnd()-.5)*7;g.moveTo(x,y);g.bezierCurveTo(x+l*.3,y+q,x+l*.6,y-q,x+l,y+q*.4);g.stroke()}});grain.colorSpace=T.SRGBColorSpace
const cane=tex(128,128,(g,w)=>{g.fillStyle='#000';g.fillRect(0,0,w,w);g.strokeStyle='#fff';const n=4,s=w/n;g.lineWidth=5;for(let i=0;i<=n;i++){for(const o of[-5,5]){g.beginPath();g.moveTo(i*s+o,0);g.lineTo(i*s+o,w);g.moveTo(0,i*s+o);g.lineTo(w,i*s+o);g.stroke()}}g.lineWidth=5;for(let i=-n;i<=n*2;i++){g.beginPath();g.moveTo(i*s+s/2,0);g.lineTo(i*s+s/2+w,w);g.moveTo(i*s+s/2,0);g.lineTo(i*s+s/2-w,w);g.stroke()}},7,5)
/* room: jade walls with a gloss dado, red oxide floor */
const wallC=`float h=WP.y,pl=fb(vec2(WP.x+WP.z,h)*3.);vec3 up=vec3(.17,.36,.31)*(.82+.4*pl),lo=vec3(.05,.16,.14);float dd=smoothstep(.947,.95,h);diffuseColor.rgb=mix(lo,up,dd);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.5,.3),smoothstep(.948,.951,h)*smoothstep(.972,.969,h));diffuseColor.rgb=mix(vec3(.16,.05,.03),diffuseColor.rgb,smoothstep(.118,.12,h));`
const floorC=`float pp=fb(WP.xz*2.2);diffuseColor.rgb=vec3(.26,.075,.042)*(.7+.65*pp);vec2 bq=vec2(min(WP.x-(${LEFT.toFixed(2)}),${RIGHT.toFixed(2)}-WP.x),WP.z-(${BACK.toFixed(2)}));float bd=min(bq.x,bq.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.028,.026),smoothstep(.249,.251,bd)*smoothstep(.311,.309,bd));vec2 fg=abs(fract(WP.xz/1.2+.5)-.5)*1.2;diffuseColor.rgb*=.6+.4*smoothstep(.001,.004,min(fg.x,fg.y));`
const plane=(w,h,m,p,r)=>{const x=new T.Mesh(new T.PlaneGeometry(w,h),m);x.position.set(...p);x.rotation.set(...r);x.receiveShadow=true;S.add(x);return x}
const wall=std({color:'#fff',roughness:.82},{colour:wallC}),W=RIGHT-LEFT,mx=(LEFT+RIGHT)/2,Z=6
plane(W,CEIL,wall,[mx,CEIL/2,BACK],[0,0,0]);plane(Z,CEIL,wall,[LEFT,CEIL/2,BACK+Z/2],[0,PI/2,0]);plane(Z,CEIL,wall,[RIGHT,CEIL/2,BACK+Z/2],[0,-PI/2,0])
plane(W,Z,std({color:'#fff',roughness:.3},{colour:floorC}),[mx,0,BACK+Z/2],[-PI/2,0,0]);plane(W,Z,std({color:'#cfd2c2',roughness:.95}),[mx,CEIL,BACK+Z/2],[PI/2,0,0])
const teak=std({map:grain,color:'#cfae8c',roughness:.42}),dark=std({map:grain,color:'#b27a4e',roughness:.5}),solid=(c,r=.5,m=0)=>std({color:c,roughness:r,metalness:m})
const put=(geo,mat,x=0,y=0,z=0,cast=true,par=S)=>{const q=new T.Mesh(geo,mat);q.position.set(x,y,z);q.castShadow=cast;q.receiveShadow=true;par.add(q);return q}
{/* the window: a night sky with bars in front */
 const w=WIN.z[1]-WIN.z[0],h=WIN.y[1]-WIN.y[0],cy=(WIN.y[0]+WIN.y[1])/2,cz=(WIN.z[0]+WIN.z[1])/2,sky=new T.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){vec3 c=mix(vec3(.05,.1,.15),vec3(.012,.03,.06),u.y);c+=vec3(.5,.62,.7)*smoothstep(.062,.055,length((u-vec2(.3,.74))*vec2(1.04,1.)));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})
 plane(w,h,sky,[LEFT+.004,cy,cz],[0,PI/2,0]);const f=solid('#d9d4c2',.6),b=(a,c,y,z)=>put(new T.BoxGeometry(.05,a,c),f,LEFT+.02,y,z,false)
 b(h+.12,.06,cy,WIN.z[0]-.03);b(h+.12,.06,cy,WIN.z[1]+.03);b(.06,w,WIN.y[1]+.03,cz);put(new T.BoxGeometry(.16,.05,w+.2),f,LEFT+.07,WIN.y[0]-.025,cz,false);b(h,.036,cy,cz);b(.036,w,cy+h*.18,cz);b(.036,w,cy-h*.18,cz)}
const board=new T.Group;{/* sideboard with cane doors, a plant and a jug */
 const x=-1.75,z=BACK+.24,g=board;g.position.set(x,0,z);S.add(g);put(new RoundedBoxGeometry(1.5,.56,.42,3,.012),dark,0,.47,0,true,g);for(const s of[-1,1])for(const t of[-1,1])put(new T.CylinderGeometry(.018,.012,.2,10),dark,s*.66,.1,t*.15,true,g)
 for(const s of[-1,0,1]){put(new T.PlaneGeometry(.42,.42),solid('#2a170c',.9),s*.48,.47,.2112,false,g);const c=put(new T.PlaneGeometry(.42,.42),std({color:'#cfa56a',alphaMap:cane,alphaTest:.4,roughness:.7}),s*.48,.47,.214,false,g)}
 const pot=[[.0,0],[.07,0],[.1,.05],[.105,.13],[.085,.19],[.09,.2],[.08,.2]].map(p=>new T.Vector2(...p));put(new T.LatheGeometry(pot,40),solid('#c9bfa6',.7),.42,.75,.02,true,g)
 const leaf=new T.PlaneGeometry(.12,.44,4,12),a=leaf.attributes.position;for(let i=0;i<a.count;i++){const t=a.getY(i)/.44+.5,w=sin(PI*t**.75)*1.05;a.setX(i,a.getX(i)*w);a.setZ(i,-t*t*.2+abs(a.getX(i))*.5);a.setY(i,t*.44)}leaf.computeVertexNormals()
 const lf=std({color:'#2f6b38',roughness:.45,side:T.DoubleSide}),im=new T.InstancedMesh(leaf,lf,15),o=new T.Object3D;for(let i=0;i<15;i++){o.position.set(.42,.92,.02);o.rotation.set(0,i*2.4,0);o.rotateX(.12+.62*(i/15));o.scale.setScalar(.8+rnd()*.5);o.updateMatrix();im.setMatrixAt(i,o.matrix)}im.castShadow=true;g.add(im)
 for(const[i,c]of['#7b2d20','#d8c79d','#28493f','#b5832f'].entries())put(new T.BoxGeometry(.03+.008*(i%2),.2+.02*((i*7)%3),.15),solid(c,.75),-.6+i*.04,.75+(.2+.02*((i*7)%3))/2,0,true,g)}
/* table */
const table=new T.Group;S.add(table);let top=null,legs=[];const legG=new T.CylinderGeometry(.034,.022,TOP-.035,18)
for(let i=0;i<4;i++)legs.push(put(legG,teak,0,(TOP-.035)/2,0,true,table))
const rail=[1,-1].map(s=>put(new T.BoxGeometry(1,.07,.02),teak,0,TOP-.075,s*(DEEP/2-.09),true,table));top=put(new RoundedBoxGeometry(1,.035,DEEP,4,.012),teak,0,TOP-.0175,0,true,table)
/* chairs: teak and cane */
const cy=(r1,r2,h,x,y,z,rx=0)=>{const g=new T.CylinderGeometry(r1,r2,h,12);g.rotateX(rx);return g.translate(x,y,z)},bx=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const cw=.2,wood=mergeGeometries([cy(.015,.011,.44,-cw,.22,-.19),cy(.015,.011,.44,cw,.22,-.19),cy(.013,.017,.46,-cw,.23,.2,-.05),cy(.013,.017,.46,cw,.23,.2,-.05),cy(.014,.015,.42,-cw,.64,.225,.1),cy(.014,.015,.42,cw,.64,.225,.1),bx(.44,.032,.035,0,.442,-.2),bx(.44,.032,.035,0,.442,.2),bx(.03,.032,.4,-.205,.442,0),bx(.03,.032,.4,.205,.442,0),bx(.42,.05,.022,0,.845,.247),bx(.4,.022,.018,0,.56,.217),bx(.4,.016,.016,0,.2,.2)])
const web=mergeGeometries([new T.PlaneGeometry(.4,.38).rotateX(-PI/2).translate(0,.455,0),new T.PlaneGeometry(.38,.27).rotateX(.1).translate(0,.7,.232)])
const caneM=std({color:'#d9b57a',alphaMap:cane,alphaTest:.42,roughness:.65,side:T.DoubleSide}),chairs=[[wood,dark],[web,caneM]].map(([g,m])=>{const i=new T.InstancedMesh(g,m,8);i.castShadow=i.receiveShadow=true;i.frustumCulled=false;S.add(i);return i})
/* things on the table: each place has a plate and a tumbler, then a bowl of limes and a jug */
const V=a=>a.map(p=>new T.Vector2(...p)),plate=new T.LatheGeometry(V([[0,.004],[.08,.004],[.092,.008],[.13,.018],[.133,.02],[.13,.0215],[.09,.012],[0,.008]]),56),cup=new T.LatheGeometry(V([[0,0],[.029,0],[.034,.1],[.036,.102],[.033,.1],[.027,.006],[0,.006]]),32)
const inst=(g,m,n)=>{const i=new T.InstancedMesh(g,m,n);i.castShadow=i.receiveShadow=true;i.frustumCulled=false;S.add(i);return i},plates=inst(plate,solid('#e9e2d0',.35),8),cups=inst(cup,solid('#b9874a',.3,.75),8)
const mid=new T.Group;S.add(mid);put(new T.LatheGeometry(V([[0,0],[.05,0],[.055,.012],[.12,.06],[.135,.085],[.13,.086],[.11,.062],[.04,.02],[0,.018]]),56),solid('#2b4a55',.35),0,0,0,true,mid);{const lg=new T.SphereGeometry(.03,20,16).scale(1.12,1,1),lm=solid('#8fa52c',.45);for(const[x,y,z]of[[0,.055,.035],[.045,.06,-.02],[-.05,.06,-.01],[0,.055,-.06],[.0,.1,-.01]])put(lg,lm,x,y,z,true,mid).rotation.set(x*30,z*40,y*9)}
const jug=put(new T.LatheGeometry(V([[0,0],[.045,0],[.07,.03],[.078,.075],[.06,.13],[.036,.165],[.034,.19],[.05,.215],[.047,.216],[.03,.19],[0,.19]]),48),solid('#a5743a',.28,.85))
/* light */
const lights=[0,1,2].map(()=>{const l=new T.PointLight('#ffd3a0',0,0,2);l.castShadow=true;l.shadow.mapSize.set(512,512);l.shadow.camera.near=.05;l.shadow.camera.far=7;l.shadow.bias=-.004;l.shadow.normalBias=.012;l.shadow.radius=3;l.shadow.autoUpdate=false;S.add(l);return l})
const moon=new T.DirectionalLight('#9fc4e6',2.6);moon.position.copy(MOON).multiplyScalar(6);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);Object.assign(moon.shadow.camera,{left:-3,right:3,top:2.6,bottom:-2.6,near:.5,far:13});moon.shadow.bias=-.002;moon.shadow.normalBias=.02;moon.shadow.radius=3;moon.shadow.autoUpdate=false;S.add(moon)
const hemi=new T.HemisphereLight('#7fa3c4','#22303a',.17);S.add(hemi)
/* lamps */
const bulbM=new T.ShaderMaterial({uniforms:{uLit:U.uLit},vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float uLit;varying vec3 n,v;void main(){float f=abs(dot(normalize(n),normalize(v)));vec3 c=mix(vec3(.10,.10,.09)+.12*pow(1.-f,3.),mix(vec3(2.6,1.25,.4),vec3(7.,5.2,3.),f),uLit);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})
const kit={bulb:bulbM,paint:(c,r,m,inside=false,two=false)=>std({color:c,roughness:r,metalness:m*.35,side:inside||two||!m?T.DoubleSide:T.FrontSide},{lamp:true,inside,thin:!inside}),
 opal:()=>{const m=std({color:'#fff3df',roughness:.35,side:T.DoubleSide},{lamp:true,inside:true});return m},
 glass:(c,side,strong)=>new T.ShaderMaterial({transparent:true,depthWrite:false,side,uniforms:{uLit:U.uLit,uBulb:U.uBulb,uOn:U.uOn,c:{value:new T.Color(c)},k:{value:strong?1:0}},vertexShader:'varying vec3 n,w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:'uniform float uLit,k,uOn[3];uniform vec3 c,uBulb[3];varying vec3 n,w;void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);float f=1.-abs(dot(N,V)),r=pow(f,2.6);vec3 L=uBulb[0]-w;for(int i=1;i<3;i++){vec3 q=uBulb[i]-w;if(uOn[i]>0.&&dot(q,q)<dot(L,L))L=q;}float d=length(L);vec3 H=reflect(-V,N);float s=pow(max(dot(H,normalize(vec3(-.8,.5,.55))),0.),60.)*.5+pow(max(dot(H,normalize(vec3(.7,.35,.8))),0.),140.)*.35;float g=1./(1.+d*d*(k>.5?55.:160.));vec3 col=c*(.05+.16*r)+c*vec3(1.,.72,.42)*uLit*(g*(k>.5?1.25:.35)+r*.75)+vec3(.65,.8,.95)*s*.55;float a=mix(.09,.34,k)+r*mix(.75,.5,k)+s*.5+uLit*g*.22*k;gl_FragColor=vec4(col,min(a,.94));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})}
const glowT=tex(128,128,(g,w)=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.12,'rgba(255,236,200,.62)');q.addColorStop(.35,'rgba(255,190,110,.16)');q.addColorStop(1,'rgba(255,150,60,0)');g.fillStyle=q;g.fillRect(0,0,w,w)});glowT.colorSpace=T.SRGBColorSpace
const wireG=new T.CylinderGeometry(.0028,.0028,1,8).translate(0,-.5,0),wireM=kit.paint('#1c1a17',.7,0),canG=new T.CylinderGeometry(.05,.05,.022,40).translate(0,-.011,0),canM=solid('#b98a3e',.35,.4)
/* the beam under a closed shade */
const beamG=new T.CylinderGeometry(1,1,1,64,1,true).translate(0,-.5,0),beamU={s:{value:1},r0:{value:.1}},beamM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uLit:U.uLit,...beamU},vertexShader:'uniform float s,r0;varying float h;varying vec3 n,v;void main(){h=-position.y;float d=h*1.15,r=r0+d*s;vec4 p=modelViewMatrix*vec4(position.x*r,-d,position.z*r,1.);n=normalMatrix*normalize(vec3(position.x,s,position.z));v=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float uLit;varying float h;varying vec3 n,v;void main(){float f=abs(dot(normalize(n),normalize(v)));float a=pow(f,1.6)*pow(1.-h,1.7)*.055*uLit;gl_FragColor=vec4(vec3(1.,.68,.36)*a,1.);\n#include <colorspace_fragment>\n}'})
const rigs=[0,1,2].map(()=>{const g=new T.Group,body=new T.Group,wire=new T.Mesh(wireG,wireM),glow=new T.Sprite(new T.SpriteMaterial({map:glowT,blending:T.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false}));glow.renderOrder=8;const beam=new T.Mesh(beamG,beamM);beam.renderOrder=7;beam.frustumCulled=false;g.add(beam);g.position.y=CEIL;g.add(wire,body,glow);S.add(g);const c=new T.Mesh(canG,canM);S.add(c);return{g,body,wire,glow,beam,c,ax:0,az:0,vx:0,vz:0,x:0}})
const cache={},lampOf=i=>cache[i]||(cache[i]={b:build(LAMPS[i],kit),...gobo(LAMPS[i])})
/* pull cord */
const cord=new T.Group;S.add(cord);const cw1=new T.Mesh(new T.CylinderGeometry(.0024,.0024,1,6).translate(0,-.5,0),std({color:'#e7dcc0',roughness:.9,emissive:'#5b6a66',emissiveIntensity:.35})),bead=new T.Mesh(new T.LatheGeometry(V([[.001,0],[.016,.004],[.021,.02],[.017,.042],[.006,.062],[.001,.064]]),28),std({color:'#e2b04a',roughness:.35,emissive:'#6b4a12',emissiveIntensity:.9}));cord.add(cw1,bead);cord.position.y=CEIL;const cc=new T.Mesh(new T.CylinderGeometry(.03,.034,.03,24).translate(0,-.015,0),canM);S.add(cc)
const CL=1.2,cs={pull:0,v:0,held:0,a:0,va:0}
/* one shadow shape for everything that never moves, to keep dragging light on phones */
function solidShadow(par){const G=[];par.updateMatrixWorld(true);const inv=new T.Matrix4().copy(par.matrixWorld).invert();par.traverse(q=>{if(q.isMesh&&!q.isInstancedMesh&&q.castShadow){q.castShadow=false;const g=(q.geometry.index?q.geometry.toNonIndexed():q.geometry.clone());for(const k in g.attributes)if(k!='position')g.deleteAttribute(k);G.push(g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,q.matrixWorld)))}});const m=new T.Mesh(mergeGeometries(G),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));m.castShadow=true;par.add(m)}
solidShadow(mid);solidShadow(board)
/* state */
let cur=-1,curL=null,tb=0,len=1.2,lenTo=1.2,on=0,lit=0,wire=.38,wireTo=.38,vw=0,swap=null,phone=false,yaw=0,busy=2,lost=false,shadowDirty=true,moonDirty=true,fade=still?1:0,rect=[0,0,1,1],lastN=-1
const n=()=>TABLES[tb].n,H=()=>curL?curL.b.H:.3
const casts=(g,v)=>g.traverse(q=>{if(q.isMesh)q.castShadow=v}),moonlit=()=>{for(const r of rigs){casts(r.wire,!on);casts(r.body,!on)}};casts(cord,true)
function mount(i){cur=i;curL=lampOf(i);beamU.r0.value=curL.b.R*.97;beamU.s.value=curL.b.R/curL.b.yb;U.uGobo.value=curL.map;U.uSoft.value=LAMPS[i].made==0?1.1:1.9;rigs.forEach((r,k)=>{r.body.clear();r.body.add(k?curL.b.group.clone():curL.b.group)});moonlit();shadowDirty=true}
const o=new T.Object3D
function lay(){top.scale.x=len;const hx=len/2;legs.forEach((l,i)=>l.position.set((i&1?1:-1)*(hx-.09),l.position.y,(i&2?1:-1)*(DEEP/2-.09)));rail.forEach(r=>r.scale.x=len-.2);U.uTab.value.x=hx
 const per=TABLES[tb].seats==4?2:3,P=[];for(const s of[1,-1])for(let i=0;i<per;i++)P.push([(i-(per-1)/2)*(len/per),s*(DEEP/2+.13+(((i*3+s)&3)*.02)),s>0?0:PI,0,s]);if(TABLES[tb].seats==8)P.push([hx+.16,0,PI/2,1,0],[-hx-.16,0,-PI/2,1,0])
 for(let i=0;i<8;i++){const p=P[i];o.scale.setScalar(p?1:.0001);o.position.set(p?p[0]:0,0,p?p[1]:0);o.rotation.set(0,p?p[2]+((i*37%7)-3)*.022:0,0);o.updateMatrix();chairs.forEach(c=>c.setMatrixAt(i,o.matrix))
  if(p){const px=p[3]?p[0]-Math.sign(p[0])*.36:p[0],pz=p[3]?0:p[4]*.27;o.position.set(px,TOP,pz);o.updateMatrix();plates.setMatrixAt(i,o.matrix);o.position.set(px+(p[3]?0:.15),TOP,pz-(p[3]?.17:p[4]*.12));o.updateMatrix();cups.setMatrixAt(i,o.matrix)}else{plates.setMatrixAt(i,o.matrix);cups.setMatrixAt(i,o.matrix)}}
 for(const i of[...chairs,plates,cups])i.instanceMatrix.needsUpdate=true;mid.position.set(per==2?0:-.0,TOP,0);jug.position.set(-hx*.52-.04,TOP,.02);shadowDirty=moonDirty=true}
function place(){const k=n();rigs.forEach((r,i)=>{r.x=(i-(k-1)/2)*AP;const v=i<k;r.g.visible=r.c.visible=v;U.uOn.value[i]=v?1:0;r.g.position.x=r.x;r.c.position.set(r.x,CEIL,0)});const f=phone?.76:k==3?1.16:.86,rt=[cos(yaw),-sin(yaw)],to=[sin(yaw),cos(yaw)],d=phone?.25:.3;cord.position.x=cc.position.x=rt[0]*f+to[0]*d;cord.position.z=cc.position.z=rt[1]*f+to[1]*d;cc.position.y=CEIL}
const m4=new T.Matrix4,q3=new T.Vector3
function sync(){const lift=swap?swap.lift:0,L=max(.08,wire-lift),h=H(),dim=swap?swap.dim:1;const I=(curL&&curL.b.solid?6.4:4.3)/n()**.42
 rigs.forEach((r,i)=>{r.g.rotation.set(r.ax,0,r.az);r.wire.scale.y=L;r.body.position.y=r.beam.position.y=-L-h;r.beam.visible=!!curL?.b.solid;r.g.updateMatrixWorld(true);if(!curL)return;q3.set(0,-L-h+curL.b.yb,0).applyMatrix4(r.g.matrixWorld);U.uBulb.value[i].copy(q3);m4.copy(r.g.matrixWorld).invert();U.uInv.value[i].setFromMatrix4(m4);lights[i].position.copy(q3);lights[i].intensity=i<n()?I*lit*dim:0;r.glow.position.y=-L-h+curL.b.yb;const g=LAMPS[cur].made==2&&LAMPS[cur].shape!=1?.16:.5;r.glow.scale.setScalar(g);r.glow.material.opacity=lit*dim*(g<.3?.5:.62)})
 U.uLit.value=lit*dim;const dn=curL?(curL.b.solid?.5:.3)+curL.out*1.65:1,b=lit*dim*dn*2.1*n()**.35;U.uBounce.value.set(1*b,.76*b,.5*b)
 cw1.scale.y=CL+cs.pull-.06;bead.position.y=-CL-cs.pull;cord.rotation.z=cs.a;hemi.intensity=mix(.75,.3,lit)*fade;moon.intensity=mix(4.2,1.2,lit)*fade
 if(moonDirty||shadowDirty||abs(cs.v)+abs(cs.va)>.004){moon.shadow.needsUpdate=true;moonDirty=false}if(shadowDirty&&(lit>.004||on))lights.forEach((l,i)=>l.shadow.needsUpdate=i<n());shadowDirty=false}
/* size and camera */
let dpr=1,VW=0,VH=0
function frame(){VW=canvas.clientWidth||1;VH=canvas.clientHeight||1;R.setPixelRatio(dpr);R.setSize(VW,VH,false);cam.aspect=VW/VH;const[x,y,w,h]=rect;yaw=phone?.86:.16
 const D=6.2,lo=phone?.3:.08,hi=CEIL+.05,see=max(hi-lo,2.02*h/max(w,1)),ppm=h/see;cam.fov=2*Math.atan(VH/ppm/2/D)*180/PI;const my=(lo+hi)/2,ey=phone?2.1:2.05;cam.position.set(sin(yaw)*D,ey,cos(yaw)*D);cam.up.set(0,1,0);cam.lookAt(0,my,0);cam.setViewOffset(VW,VH,VW/2-(x+w/2),VH/2-(y+h/2),VW,VH);cam.updateProjectionMatrix();cam.updateMatrixWorld();place();busy=max(busy,.3)}
function drp(){const m=min(devicePixelRatio||1,phone?2:1.75);return m}
function proj(x,y,z){q3.set(x,y,z).project(cam);return[(q3.x*.5+.5)*VW,(-q3.y*.5+.5)*VH]}
/* where the lamp is on the page, for the measuring lines */
function where(){const k=phone&&n()==3?1:n()-1,r=rigs[k],L=wire,h=H(),w=curL?curL.b.R:.15,c=cos(yaw),s=-sin(yaw),P=(a,y,f)=>f?proj(rigs[0].x-w*c,y,-w*s):proj(r.x+a*c,y,a*s);const yb=CEIL-L-h;return{l:P(-w,yb),r:P(w,yb),lt:P(-w,yb+h),rt:P(w,yb+h),bot:P(0,yb),last:proj(rigs[n()-1].x+w*c,yb,w*s),table:P(0,TOP),a:P(0,TOP+GUIDE.from/100),b:P(0,TOP+GUIDE.to/100),bead:proj(cord.position.x-sin(cs.a)*(CL+cs.pull),CEIL-CL-cs.pull+.03,cord.position.z),fl:P(0,yb,1),flt:P(0,yb+h,1),gap:Math.round((yb-TOP)*100),ppm:abs(P(0,1)[1]-P(0,2)[1])}}
/* the clock: always real time, however slow the machine */
function move(dt){let act=false;if(fade<1){fade=min(1,fade+dt/.9);act=true}
 const g=9.8;let t=dt;while(t>0){const d=min(t,1/120);t-=d
  const f=(wireTo-wire)*190-vw*22;vw+=f*d;wire+=vw*d;if(wire>1.0){wire=1;vw*=-.2}
  for(const r of rigs){const L=wire+.15;r.vx+=(-g/L*sin(r.ax)-1.0*r.vx)*d;r.vz+=(-g/L*sin(r.az)-1.0*r.vz)*d;r.ax+=r.vx*d;r.az+=r.vz*d}
  const cf=(cs.held-cs.pull)*420-cs.v*24;cs.v+=cf*d;cs.pull+=cs.v*d;cs.va+=(-g/1.3*sin(cs.a)-.35*cs.va)*d;cs.a+=cs.va*d}
 const to=on?1:0;if(lit!=to){lit+=(to-lit)*(1-exp(-dt/(on?.11:.05)));if(abs(to-lit)<.003)lit=to;act=true}
 if(swap){swap.t+=dt;const a=.17;if(swap.t<a){swap.lift=.16*ease(swap.t/a);swap.dim=1-ease(swap.t/a)}else{if(!swap.done){swap.done=true;mount(swap.to);rigs.forEach((r,i)=>r.vz+=.35*(i%2?-1:1))}const u=min(1,(swap.t-a)/.34);swap.lift=.16*(1-ease(u));swap.dim=ease(min(1,u*1.6));if(u>=1)swap=null}shadowDirty=act=true}
 if(len!=lenTo){len+=(lenTo-len)*(1-exp(-dt/.09));if(abs(len-lenTo)<.002)len=lenTo;lay();act=true}
 if(abs(vw)>.001||abs(wireTo-wire)>.0006){act=shadowDirty=true;const c=Math.round(wire*20);if(c!=lastN){if(lastN>=0&&!swap)notch(wire*100);lastN=c}}else wire=wireTo
 for(const r of rigs)if(r.g.visible&&(abs(r.vx)+abs(r.vz)>.004||abs(r.ax)+abs(r.az)>.0016))act=shadowDirty=true
 if(abs(cs.v)>.002||abs(cs.held-cs.pull)>.001||abs(cs.va)>.004||abs(cs.a)>.002)act=true
 return act}
const info={gpu:'',fps:0,frames:0,opening:true,dpr:1,calls:0};{const g=R.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');info.gpu=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):''}
let last=0,raf=0,slow=[],onmove=()=>{}
function tick(t){raf=requestAnimationFrame(tick);if(lost)return;const raw=last?(t-last)/1000:0;last=t;const dt=min(raw,1.5),act=move(dt);if(act)busy=max(busy,.12);if(busy>0){busy-=dt;sync();R.render(S,cam);info.frames++;info.calls=R.info.render.calls;onmove();if(raw<.5){slow.push(raw);if(slow.length>40){slow.sort((a,b)=>a-b);if(slow[20]>1/42&&dpr>.8){dpr=max(.8,dpr*.8);info.dpr=dpr;frame()}slow=[]}}}else slow=[];if(fade>=1)info.opening=false}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(raf);dead?.()})
dpr=info.dpr=drp();lay();place()
const api={info,where,
 lamp(i,quick){if(i==cur&&!swap)return;if(quick||cur<0){swap=null;mount(i);lay()}else swap={t:swap&&!swap.done?swap.t:0,to:i,lift:swap?swap.lift:0,dim:swap?swap.dim:1};busy=max(busy,.3)},
 table(k,quick){tb=k;lenTo=TABLES[k].long/100;if(quick)len=lenTo;place();lay();rigs.forEach((r,i)=>r.vz+=quick?0:.3*(i%2?-1:1));busy=1},
 light(v,quick){on=v?1:0;moonlit();if(quick)lit=on;shadowDirty=true;busy=max(busy,.4)},
 wire(m,quick){wireTo=clamp(m,.2,1);if(quick){wire=wireTo;vw=0}busy=max(busy,.2);shadowDirty=true;return wireTo},get wireTo(){return wireTo},
 pull(m){cs.held=clamp(m,0,.2);busy=max(busy,.3)},nudge(){cs.va+=.35;busy=max(busy,.3)},sway(x,z=0){rigs.forEach(r=>{r.vz=clamp(r.vz+x,-1.6,1.6);r.vx=clamp(r.vx+z,-1.2,1.2)});busy=max(busy,.3)},
 inset(r,ph){rect=r;if(ph!=phone){phone=ph;dpr=info.dpr=drp()}frame();onmove()},set onmove(f){onmove=f},
 cordless(){cord.visible=cc.visible=false},snap(){sync();for(let i=0;i<2;i++){shadowDirty=moonDirty=true;sync();R.render(S,cam)}},wake(){busy=max(busy,.5)}}
if(!still)mount(0);else mount(0)
R.compile(S,cam);if(!keep)raf=requestAnimationFrame(tick)
return api}
