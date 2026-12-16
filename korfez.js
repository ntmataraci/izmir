import * as T from './vendor/three.module.min.js';
import {AX,AZ} from './alsancak.js';

export const FARE=100;
export const docks=[[62,92],[AX,AZ-58]];
export const LANES=[-1,0,1];
const spacing=27;
export function crossing(back,manual,random=Math.random,leg=null){
  const [x,z]=leg?leg[0]:docks[+back],[tx,tz]=leg?leg[1]:docks[+!back],dx=tx-x,dz=tz-z,L=Math.hypot(dx,dz);
  const fx=dx/L,fz=dz/L;
  const point=(p,offset=0)=>[x+p*dx-fz*offset,z+p*dz+fx*offset];
  const gates=[];
  if(manual){
    let safe=0;
    for(let i=0;i<8;i++){
      const next=LANES.filter(n=>n!==safe);
      safe=next[Math.floor(random()*2)];
      const lanes=LANES.filter(n=>n!==safe);
      gates.push({p:.116+i*.109,lanes:i===0?[0]:lanes,status:null});
    }
  }
  return {fx,fz,point,gates,L};
}
// Karşıyaka–Alsancak hattının uzunluğu süre ölçeği olarak kullanılır.
const BASE=Math.hypot(docks[1][0]-docks[0][0],docks[1][1]-docks[0][1]);

export function createSailing(world,camera,lowMotion){
  const group=new T.Group(),wake=new T.Group(),rockGeo=new T.DodecahedronGeometry(1,0);
  const rockMats=[0x544c47,0x74685c,0x93867a].map(color=>new T.MeshStandardMaterial({color,roughness:1}));
  const foam=new T.MeshBasicMaterial({color:0xe7fffd,transparent:true,opacity:.68,depthWrite:false});
  const splash=new T.RingGeometry(.76,1,21).rotateX(-Math.PI/2);
  const hazards=[];
  for(let i=0;i<15;i++){
    const reef=new T.Group();
    const rim=new T.Mesh(splash,foam);rim.scale.set(10,1,8);rim.position.y=-.36;reef.add(rim);
    for(let j=0;j<5;j++){
      const stone=new T.Mesh(rockGeo,rockMats[j%3]);
      stone.position.set(j===0?0:Math.cos(j*1.65)*5,.14,j===0?0:Math.sin(j*1.65)*4);
      stone.rotation.set(.3*j,3.1*j,.45*j);
      stone.scale.set(j?4.4:6.8,j?3.8:6.85,j?3.84:6.3);
      reef.add(stone);
    }
    group.add(reef);hazards.push(reef);
  }
  const dots=document.createElement('canvas');dots.width=dots.height=64;
  const ctx=dots.getContext('2d');
  const fade=ctx.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'rgba(245,255,255,.71)');fade.addColorStop(.48,'rgba(236,255,255,.29)');fade.addColorStop(1,'rgba(240,255,255,0)');
  ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
  const spray=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:new T.CanvasTexture(dots)});
  const flakes=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),spray,320);
  const m=new T.Matrix4(),size=new T.Vector3();
  flakes.frustumCulled=false;wake.add(flakes);
  group.visible=wake.visible=false;world.scene.add(group,wake);
  const boat=world.ferry;
  // Yolcu modunda vapuru takip eden 3D martılar ve atılan gevrek parçaları
  const gullGroup=new T.Group(),gullMat=new T.MeshStandardMaterial({color:0xfafaf6,roughness:.7}),wingMat=new T.MeshStandardMaterial({color:0xd8dde0,roughness:.8}),beakMat=new T.MeshStandardMaterial({color:0xe8a825});
  const gulls=[];
  for(let i=0;i<5;i++){
    const g=new T.Group();
    const body=new T.Mesh(new T.BoxGeometry(.28,.18,.68),gullMat);
    const beak=new T.Mesh(new T.ConeGeometry(.05,.18,6),beakMat);beak.rotation.x=Math.PI/2;beak.position.set(0,.02,.4);
    const lw=new T.Mesh(new T.BoxGeometry(.65,.04,.24),wingMat);lw.position.set(-.34,.04,0);
    const rw=new T.Mesh(new T.BoxGeometry(.65,.04,.24),wingMat);rw.position.set(.34,.04,0);
    g.add(body,beak,lw,rw);
    g.userData={lw,rw,phase:i*1.3,side:(i%2?1:-1)*(6+i*2.8),back:8+i*4.2,alt:7.5+(i%3)*2.2,dive:0};
    gullGroup.add(g);gulls.push(g);
  }
  const crumbGeo=new T.SphereGeometry(.22,8,6),crumbMat=new T.MeshStandardMaterial({color:0xd48b3c,roughness:.8});
  const crumbs=[];
  gullGroup.visible=false;world.scene.add(gullGroup);
  let route,elapsed,duration,offset,lane,hitTime,hits,passed;
  // leg: [[kalkış x,z],[varış x,z]]; verilmezse Karşıyaka–Alsancak hattı.
  function begin(back,manual,leg=null){
    route=crossing(back,manual,Math.random,leg);elapsed=offset=lane=hits=passed=0;hitTime=-3;
    duration=(manual?39:22)*Math.max(.8,Math.min(1.35,route.L/BASE));
    let index=0;
    if(manual)for(const gate of route.gates)for(const lane of gate.lanes){
      const [x,z]=route.point(gate.p,lane*spacing);
      hazards[index++].position.set(x,0,z);
    }
    group.visible=manual;wake.visible=true;world.moored.visible=!!leg;
    gullGroup.visible=!manual;
    for(const c of crumbs)world.scene.remove(c.m);
    crumbs.length=0;
  }
  function throwCrumb(){
    if(!gullGroup.visible||!route)return false;
    const p=elapsed/duration,[x,z]=route.point(p,offset),{fx,fz}=route;
    const m=new T.Mesh(crumbGeo,crumbMat);
    m.position.set(x-fx*4+(Math.random()-.5)*4,5.2,z-fz*4+(Math.random()-.5)*4);
    world.scene.add(m);
    crumbs.push({m,vx:-fx*3+(Math.random()-.5)*5,vy:8.5+Math.random()*2,vz:-fz*3+(Math.random()-.5)*5,age:0});
    return true;
  }
  function steer(delta){lane=T.MathUtils.clamp(lane+delta,-1,1)}
  function stop(){
    group.visible=wake.visible=gullGroup.visible=false;world.moored.visible=true;
    for(const c of crumbs)world.scene.remove(c.m);
    crumbs.length=0;
    boat.position.set(docks[0][0],0,docks[0][1]);boat.rotation.set(0,-.65,0);
  }
  function move(dt){
    const {fx,fz,point,gates}=route,manual=gates.length>0;
    elapsed=Math.min(duration,elapsed+dt*(elapsed-hitTime<.54?.52:1));
    const p=elapsed/duration;
    const target=p>.939?0:lane*spacing;
    offset=T.MathUtils.damp(offset,target,3.55,dt);
    const [x,z]=point(p,offset);
    const gate=gates[passed];
    if(gate&&p>=gate.p-.005){
      const hit=gate.lanes.some(n=>Math.abs(n*spacing-offset)<12.8);
      if(hit){hits++;hitTime=elapsed}
      gate.status=hit?'hit':'clear';passed++;
    }
    const impact=Math.max(0,1-(elapsed-hitTime)/.62);
    const angle=Math.atan2(-fz,fx);
    boat.position.set(x,-.32+(lowMotion?0:.13*Math.sin(elapsed*2.7)),z);
    boat.rotation.set(lowMotion?0:.024*Math.cos(elapsed*2.4)+.085*impact,
      angle-(target-offset)*.004,lowMotion?0:.014*Math.sin(elapsed*3.3)+impact*.061,'YXZ');
    wake.position.set(x,-.41,z);wake.rotation.y=angle;
    for(let i=0;i<flakes.count;i++){
      const q=(i*.618+elapsed*(.49+.08*Math.cos(i*26.41)))%1;
      const side=(i%2?1:-1)*(3.4+q*(8+6*Math.sin(i*85.24))+Math.sin(i*7.1)*q*3.6);
      size.set(2.17+.87*Math.sin(i*7),1,.96*(1-q)+.22);
      m.makeRotationY((i%2?1:-1)*.19).scale(size).setPosition(5-q*66,.023*Math.sin(i*18),side);
      flakes.setMatrixAt(i,m);
    }
    flakes.instanceMatrix.needsUpdate=true;
    const wide=camera.aspect<.82?1.42:1;
    if(manual){
      const lead=offset*.42,dist=57*wide;
      camera.position.set(x-fx*dist+fz*lead,30*wide+impact*1.7,z-fz*dist-fx*lead);
      camera.lookAt(x+fx*43+fz*lead,-13*wide,z+fz*43-fx*lead);
    }else{
      // Yolcunun kamerası kıçtan bordaya döner ve iskele yaklaşımında tekrar yükselir.
      const turn=lowMotion?0:1.12*Math.sin(Math.PI*p);
      const back=wide*46*Math.cos(turn),side=wide*43*Math.sin(turn);
      camera.position.set(x-fx*back-fz*side,lowMotion?15:17-10*Math.sin(Math.PI*p),z-fz*back+fx*side);
      camera.lookAt(x+fx*10,3.1,z+fz*10);
    }
    camera.updateMatrixWorld();world.focus(x,z,85);
    let gullCaught=0;
    if(gullGroup.visible){
      for(const g of gulls){
        const u=g.userData,flap=Math.sin(elapsed*7+u.phase)*.45;
        u.lw.rotation.z=flap;u.rw.rotation.z=-flap;
        if(u.dive>0)u.dive=Math.max(0,u.dive-dt);
        const sway=Math.sin(elapsed*1.4+u.phase)*2.2;
        const gx=x-fx*u.back-fz*(u.side+sway),gz=z-fz*u.back+fx*(u.side+sway);
        const gy=u.alt+Math.sin(elapsed*2+u.phase)*.8-u.dive*2.5;
        g.position.set(gx,gy,gz);
        g.rotation.y=Math.atan2(fx,fz);
      }
      for(let i=crumbs.length-1;i>=0;i--){
        const c=crumbs[i];c.age+=dt;c.vy-=9.2*dt;
        c.m.position.x+=c.vx*dt;c.m.position.y+=c.vy*dt;c.m.position.z+=c.vz*dt;
        let hit=false;
        for(const g of gulls){
          if(g.position.distanceTo(c.m.position)<4.2){g.userData.dive=.6;hit=true;gullCaught++;break}
        }
        if(hit||c.m.position.y<=0||c.age>4){world.scene.remove(c.m);crumbs.splice(i,1)}
      }
    }
    return {p,passed,hits,lane,impact,next:gates[passed],gullCaught};
  }
  return {begin,move,steer,stop,throwCrumb};
}

// Tren gövdesi kamerayla ilerler. Önce tünel kemerleri, sonra körfez görünür.
export function createMetro(world,camera,lowMotion){
  const train=new T.Group(),tunnel=new T.Group(),frame=new T.BoxGeometry();
  const mats=new Map();
  function bar(root,color,x,y,z,w,h,d){
    if(!mats.has(color))mats.set(color,new T.MeshBasicMaterial({color}));
    const mesh=new T.Mesh(frame,mats.get(color));
    mesh.scale.set(w,h,d);mesh.position.set(x,y,z);root.add(mesh);return mesh;
  }
  const wall=0xdcded7,rubber=0x20303b,trim=0xa7b5b2,seat=0x157899;
  bar(train,0x5d696c,0,-.05,0,20,.1,3.6);bar(train,wall,0,2.75,0,20,.11,3.6);
  for(const s of [-1,1]){
    const z=1.64*s;
    bar(train,wall,0,.43,z,20,.86,.13);bar(train,wall,0,2.42,z,20,.58,.13);
    bar(train,0xdc493f,0,2.25,z*.95,20,.054,.06);
    bar(train,0xfcffe8,0,2.68,s*.83,20,.026,.34);
    bar(train,trim,0,2.32,s*.71,20,.046,.046);
    for(let j=-3;j<=3;j++){
      const x=j*3;
      bar(train,wall,x,1.52,z,.39,1.62,.23);
      for(const dir of [-1,1]){
        bar(train,rubber,x+dir*.21,1.49,z,.071,1.32,.28);
        bar(train,rubber,x+1.5,1.49+dir*.619,z,2.59,.092,.27);
      }
      bar(train,trim,x,1.3,s*.73,.051,2.65,.051);
      for(let k=0;k<5;k++){
        bar(train,seat,x+.31+.59*k,.49,1.23*s,.56,.13,.59);
        bar(train,0x1b5775,x+.31+.59*k,.7,1.49*s,.56,.53,.11);
      }
      for(const d of [-1,1]){
        bar(train,0xe6ac39,x+.63+d*.1,2.07,s*.71,.032,.22,.042);
        bar(train,0xe6ac39,x+.63,2.07+d*.1,s*.71,.21,.035,.042);
      }
      bar(train,trim,x+.63,2.23,s*.71,.04,.21,.04);
    }
  }
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=96;
  const g=canvas.getContext('2d');
  g.fillStyle='#0c2032';g.fillRect(0,0,1024,96);g.fillStyle='#ffc262';
  g.textAlign='center';g.font='bold 58px monospace';g.fillText('ALAYBEY   →   ALSANCAK',512,68);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const board=new T.Mesh(new T.PlaneGeometry(2.6,.287),new T.MeshBasicMaterial({map}));
  board.position.set(1.5,2.46,-1.51);train.add(board);
  bar(tunnel,0x18242d,0,1,-5,233,9,.2);
  for(let j=0;j<40;j++){
    const x=-115+j*5.83;
    bar(tunnel,0x35424c,x,1,-4.7,.44,7,.5);
    if(j%2===0)bar(tunnel,0xe8c791,x+1.5,1.98,-4.58,1.93,.12,.13);
  }
  for(let j=0;j<4;j++)bar(tunnel,0x4d555a,0,.64+j*.089,-4.32,233,.04,.04);
  train.visible=tunnel.visible=false;world.scene.add(train,tunnel);
  let time=0;
  function begin(){
    time=0;tunnel.visible=train.visible=true;tunnel.position.set(AX-231,3,AZ-105);
  }
  function move(dt){
    time=Math.min(12,time+dt);
    const x=AX-211+time*17,z=AZ-105;
    train.position.set(x,3,z);
    if(time<10){
      camera.position.set(x+.57,4.45+(lowMotion?0:.016*Math.sin(time*11)),z+1.26);
      camera.lookAt(x+1.54,4.47,z-1.45);
    }else{
      train.visible=tunnel.visible=false;
      camera.position.set(AX+15-time,6,AZ-108+(time-10)*21);
      camera.lookAt(AX,3,AZ-24);
    }
    camera.updateMatrixWorld();world.focus(x,z,110);
    return {p:time/12};
  }
  return {begin,move,stop(){train.visible=tunnel.visible=false}};
}
