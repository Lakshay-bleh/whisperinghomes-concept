/* small sounds made on the spot; nothing plays before the first tap */
let c,out,muted=false,noise
export function wake(){try{if(!c){c=new AudioContext;out=c.createGain();out.gain.value=muted?0:.5;out.connect(c.destination);noise=c.createBuffer(1,c.sampleRate*.4,c.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(c.state=='suspended')c.resume()}catch(e){}}
export function mute(m){muted=m;if(c)out.gain.setTargetAtTime(m?0:.5,c.currentTime,.02)}
export const rest=h=>{if(c)h?c.suspend():c.resume()}
function hit(f,q,v,len,at=0){if(!c||muted)return;const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime+at;s.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(b).connect(g).connect(out);s.start(t,Math.random()*.1,len+.02)}
function tone(f,v,len,at=0){if(!c||muted)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+at;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0006,t+len);o.connect(g).connect(out);o.start(t);o.stop(t+len+.05)}
export const cord=on=>{hit(2600,3,.9,.03);hit(on?1500:1100,5,1.1,.05,.07);tone(on?320:250,.14,.09,.07)}
export const rocker=()=>{hit(1900,4,.9,.035);tone(190,.12,.06,.004)}
export const notch=h=>hit(700+h*9,9,.32,.03)
export const settle=()=>{hit(520,4,.5,.08);tone(150,.1,.12)}
