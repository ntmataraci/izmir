import * as T from './vendor/three.module.min.js';
import {LIFT,LOW,HIGH} from './asansor.js';
import {gameAudio} from './ses.js';

// Tarihi Asansör yolculuğu: alt kapıda veya teras köşkünde B. Kabin 50 metreyi ~11 saniyede çıkar;
// kule duvarları içeriden görünmediği için yükseldikçe körfez açılır.
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const lerp=(a,b,t)=>a+(b-a)*t;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const turn=(a,b,t)=>a+wrap(b-a)*t;

export function createLiftRide({scene,getPlayer,getView,setPose,isActive,toast,eye=1.65}){
  const hint=document.createElement('button');
  hint.id='lift-hint';hint.type='button';hint.hidden=true;document.body.append(hint);
  // Kabin: ahşap taban ve tavan, pirinç dikmeler; ön yüz açık.
  const cabin=new T.Group(),wood=new T.MeshStandardMaterial({color:0x5a3a22,roughness:.7}),brass=new T.MeshStandardMaterial({color:0xc9a45c,roughness:.35,metalness:.6});
  const part=(m,x,y,z,w,h,d)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);cabin.add(b)};
  part(wood,0,-.05,0,2.3,.1,2.3);part(wood,0,2.55,0,2.3,.1,2.3);
  for(const x of [-1.1,1.1])for(const z of [-1.1,1.1])part(brass,x,1.25,z,.07,2.5,.07);
  part(brass,0,1,-1.1,2.2,.05,.05);part(brass,-1.1,1,0,.05,.05,2.2);part(brass,1.1,1,0,.05,.05,2.2);
  cabin.visible=false;scene.add(cabin);
  const yawN=Math.atan2(-Math.sin(LIFT.seaYaw),-Math.cos(LIFT.seaYaw));
  let ride=null,hum=null;

  function sound(on){
    const ac=gameAudio();if(!ac)return;
    if(on&&!hum){
      const g=ac.createGain();g.gain.value=0;g.connect(ac.destination);
      const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=48;
      const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=180;
      o.connect(f).connect(g);o.start();g.gain.setTargetAtTime(.05,ac.currentTime,.4);
      hum={g,o};
    }else if(!on&&hum){
      hum.g.gain.setTargetAtTime(0,ac.currentTime,.15);const o=hum.o;setTimeout(()=>o.stop(),600);hum=null;
      // Varış zili
      for(const [f,d] of [[1318,0],[988,.16]]){
        const o2=ac.createOscillator(),g2=ac.createGain();o2.type='sine';o2.frequency.value=f;
        g2.gain.setValueAtTime(0,ac.currentTime+d);g2.gain.linearRampToValueAtTime(.12,ac.currentTime+d+.01);
        g2.gain.exponentialRampToValueAtTime(.0005,ac.currentTime+d+1.1);o2.connect(g2).connect(ac.destination);o2.start(ac.currentTime+d);o2.stop(ac.currentTime+d+1.2);
      }
    }
  }
  function near(){
    const p=getPlayer();
    if(p.y<LOW+eye+6&&Math.hypot(p.x-LIFT.door[0],p.z-LIFT.door[1])<3.4)return 'up';
    if(p.y>HIGH+eye-4&&Math.hypot(p.x-LIFT.topDoor[0],p.z-LIFT.topDoor[1])<3.6)return 'down';
    return null;
  }
  function start(dir){
    const p=getPlayer(),v=getView();
    ride={dir,t:0,x:p.x,z:p.z,yaw:v.yaw,pitch:v.pitch};
    hint.hidden=true;cabin.visible=true;sound(true);
  }
  function cancel(){if(ride){ride=null;cabin.visible=false;sound(false)}}
  function pose(x,y,z,yaw,pitch){
    setPose(x,y+eye,z,yaw,pitch);
    cabin.position.set(LIFT.cabin[0],y,LIFT.cabin[1]);cabin.rotation.y=yawN;
  }
  function update(dt){
    if(!ride){
      const n=isActive()&&near();
      hint.hidden=!n;
      if(n)hint.textContent=n==='up'?'B · Asansörle terasa çık':'B · Asansörle Dario Moreno Sokağı’na in';
      return;
    }
    const r=ride;r.t+=dt;
    const [cx,cz]=LIFT.cabin,up=r.dir==='up';
    const enter=up?1:1.4,climb=11,exit=up?2.6:1.3;
    if(r.t<enter){
      const k=ease(r.t/enter);
      if(up)pose(lerp(r.x,cx,k),LOW,lerp(r.z,cz,k),turn(r.yaw,LIFT.seaYaw,k),lerp(r.pitch,-.02,k));
      else{
        const [tx,tz]=LIFT.topDoor,half=k<.5;
        const x=half?lerp(r.x,tx,k*2):lerp(tx,cx,k*2-1),z=half?lerp(r.z,tz,k*2):lerp(tz,cz,k*2-1);
        pose(x,HIGH,z,turn(r.yaw,LIFT.seaYaw,k),lerp(r.pitch,-.12,k));
      }
      cabin.position.y=up?LOW:HIGH;
    }else if(r.t<enter+climb){
      const k=ease((r.t-enter)/climb),y=up?lerp(LOW,HIGH,k):lerp(HIGH,LOW,k);
      // Çıkarken bakış hafifçe aşağı iner: Karataş çatıları ve kıyı yolu görünür.
      pose(cx,y,cz,LIFT.seaYaw,up?-.02-.16*Math.sin(Math.PI*k):-.12+.1*k);
    }else if(r.t<enter+climb+exit){
      const k=ease((r.t-enter-climb)/exit);
      if(up){
        const [tx,tz]=LIFT.topDoor,[vx,vz]=LIFT.view,half=k<.45;
        const x=half?lerp(cx,tx,k/.45):lerp(tx,vx,(k-.45)/.55),z=half?lerp(cz,tz,k/.45):lerp(tz,vz,(k-.45)/.55);
        pose(x,HIGH,z,half?turn(LIFT.seaYaw,LIFT.landYaw,k/.45):turn(LIFT.landYaw,LIFT.seaYaw,(k-.45)/.55),-.04);
      }else{
        const [dx,dz]=LIFT.door;
        pose(lerp(cx,dx,k),LOW,lerp(cz,dz,k),turn(LIFT.seaYaw,LIFT.streetYaw,k),lerp(-.02,.01,k));
      }
    }else{
      cancel();
      toast(up?'Asansör terası · 50 metre yukarıdasın. Körfez, Konak ve karşıda Karşıyaka.':'Dario Moreno Sokağı. Asansöre dönmek için kapıda B.');
    }
  }
  const go=()=>{const n=!ride&&isActive()&&near();if(n)start(n)};
  hint.addEventListener('click',go);
  window.addEventListener('keydown',e=>{
    if(e.code!=='KeyB'||e.repeat||e.ctrlKey||e.metaKey)return;
    if(ride){e.preventDefault();e.stopImmediatePropagation();return}
    if(isActive()&&near()){e.preventDefault();e.stopImmediatePropagation();go()}
  },true);
  return {update,cancel,get busy(){return !!ride}};
}
