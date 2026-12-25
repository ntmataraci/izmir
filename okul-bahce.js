import {leafBall} from './sahil-bahce.js';
import * as T from './vendor/three.module.min.js';
import {ulvi,schoolLocal,schoolYaw} from './ulvi-plan.js';
import {contactShadows} from './yayalar.js';

export function buildSchoolYard({scene,put,branches,lowPower}){
  const group=new T.Group(),[x,z]=ulvi(0,0),dummy=new T.Object3D();
  group.name='Ankara İlkokulu · Ulvi Başman';group.position.set(x,0,z);group.rotation.y=schoolYaw;scene.add(group);
  const stone=0xa59e90,sand=0xe7d6ba,dark=0x28292a,terracotta=0xb05c45,gold=0xc8954c,white=0xe9e7dc;
  const batches={},obstacles=[],diners=[];
  const shapes={box:new T.BoxGeometry(),rod:new T.CylinderGeometry(1,1,1,12),ball:new T.SphereGeometry(1,10,7),
    ring:new T.TorusGeometry(1,.11,6,16),leaf:leafBall(),spike:new T.ConeGeometry(1,1,6)};
  function add(type,tint,u,y,v,w,h,d,a=0,rx=0,rz=0){
    dummy.position.set(u,y,v);dummy.scale.set(w,h,d);dummy.rotation.set(rx,a,rz,'YXZ');dummy.updateMatrix();
    (batches[type]??=[]).push([dummy.matrix.clone(),tint]);
  }
  const b=(...args)=>add('box',...args);
  const block=(u,v,w,d)=>obstacles.push([u,v,w/2+.22,d/2+.22]);
  let seed=1337;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const shadows=contactShadows(scene,60);shadows.count=0;
  function shade(u,v,w,d){
    const [x,z]=ulvi(u,v);
    shadows.setMatrixAt(shadows.count++,new T.Matrix4().makeRotationY(schoolYaw).scale(new T.Vector3(w,1,d)).setPosition(x,.095,z));
  }
  function paint(w,h,draw){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    draw(canvas.getContext('2d'),w,h);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return map;
  }
  // Avlu betonunda derzler, aşınmış oyun çizgileri ve seksek alanı.
  const yard=paint(1024,1536,(g,w,h)=>{
    g.fillStyle='#aaa99f';g.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=128)for(let x=0;x<w;x+=128){
      const v=156+Math.round(rand()*17);
      g.fillStyle='rgb('+v+','+(v+1)+','+(v-2)+')';g.fillRect(x,y,127,127);
    }
    g.strokeStyle='#f3f0da';g.lineWidth=4;g.strokeRect(207,235,610,1020);
    g.beginPath();g.moveTo(207,745);g.lineTo(817,745);g.stroke();
    g.beginPath();g.arc(512,745,94,0,Math.PI*2);g.stroke();
    for(const y of [235,1035])g.strokeRect(399,y,226,220);
    for(let i=0;i<10;i++){
      const x=i%3===0?94:i%3===1?71:117,y=510-Math.floor((i+1)*2/3)*48;
      g.fillStyle=['#b66855','#669b92','#c29e58'][i%3];g.fillRect(x,y,46,48);
      g.strokeRect(x,y,46,48);g.fillStyle='white';g.font='25px Arial';g.fillText(i+1,x+11,y+32);
    }
    for(let i=0;i<55000;i++){g.fillStyle=rand()<.5?'#ffffff16':'#00000015';g.fillRect(rand()*w,rand()*h,3,3)}
  });
  const court=new T.Mesh(new T.PlaneGeometry(30,42),new T.MeshStandardMaterial({map:yard,roughness:.96}));
  court.rotation.x=-Math.PI/2;court.position.set(6,.081,-26.15);court.receiveShadow=true;group.add(court);
  b(0x918d87,.8,.064,-5.16,3.97,.042,.68);
  // Sık yapraklı çit ve taş duvar.
  const hedge=paint(512,256,(g,w,h)=>{
    g.fillStyle='#24391e';g.fillRect(0,0,w,h);
    for(let j=0;j<12500;j++){
      g.fillStyle='hsl('+(77+rand()*31)+',36%,'+(14+rand()*29)+'%)';
      g.beginPath();g.ellipse(rand()*w,rand()*h,2+rand()*3,1.9,rand()*6,0,7);g.fill();
    }
  });
  const leafMat=new T.MeshStandardMaterial({map:hedge,roughness:.88});
  function greenery(u,y,v,w,h){
    const m=new T.Mesh(new T.BoxGeometry(w,h,.085),leafMat);
    m.position.set(u,y,v);m.castShadow=m.receiveShadow=true;group.add(m);
  }
  const gate=.8,front=-5.4;
  for(const side of [-1,1]){
    const u=gate+side*2.34;
    block(u,front,.78,.82);
    b(stone,u,.36,front,.92,.72,.94);
    b(sand,u,1.98,front,.77,2.69,.8);
    b(terracotta,u,2,front+.412,.48,2.29,.046);
    for(const y of [.72,3.25])b(sand,u,y,front,.889,.129,.91);
    b(0x64625e,u,3.452,front,.816,.248,.855);
    b(0x575758,u,3.644,front,.981,.143,1);
    for(const k of [-1,1]){
      b(gold,u+k*.25,2,front+.454,.027,2.339,.023);
      b(gold,u,2+k*1.16,front+.452,.525,.043,.031);
      for(let j=0;j<4;j++){
        const y=2+k*(.46+j*.159);
        add('ball',gold,u,y,front+.465,.034,.087,.041);
        for(const d of [-1,1])add('ball',gold,u+.075*d,y,front+.467,.039,.093,.036,0,0,d*k*.93);
      }
    }
    // Açık bırakılan iki demir kanat. Ortadan avluya yürünebilir.
    const a=gate+side*1.55;
    b(dark,a,.254,front,1.11,.411,.08);
    greenery(a,1.016,front,1.12,1.137);
    for(let i=-4;i<=4;i++)b(dark,a+i*.136,1.405,front,.026,2.67,.028);
    for(const y of [1.57,2.52,2.751])b(dark,a,y,front,1.131,.044,.068);
    for(const j of [-1,0,1])add('ring',dark,a+.303*j,2.638,front,.105,.105,.104);
    block(a,front,1.12,.14);
    shade(u,front+.37,2.5,1.42);
  }
  const no=paint(192,192,(g,w,h)=>{
    g.fillStyle='#182d47';g.beginPath();g.arc(96,96,92,0,7);g.fill();
    g.lineWidth=6;g.strokeStyle='#e1cdac';g.stroke();
    g.fillStyle='#fff';g.textAlign='center';g.font='bold 86px Arial';g.fillText('33',96,125);
  });
  const plate=new T.Mesh(new T.PlaneGeometry(.215,.215),new T.MeshBasicMaterial({map:no,transparent:true}));
  plate.position.set(gate+2.34,1.82,front+.49);group.add(plate);
  const board=paint(1536,340,(g,w,h)=>{
    g.fillStyle='#659fc7';g.fillRect(0,0,w,h);g.fillStyle='#f5f1e9';
    g.beginPath();g.roundRect(23,22,w-46,h-44,136);g.fill();
    g.strokeStyle='#a94842';g.lineWidth=7;
    for(const r of [104,84]){g.beginPath();g.arc(183,170,r,0,7);g.stroke()}
    g.font='bold 89px Georgia';g.fillStyle='#a94842';g.fillText('A',150,203);
    g.fillStyle='#222631';g.font='bold 46px Arial';g.fillText('İZMİR - KARŞIYAKA',354,113);
    g.font='bold 114px Arial';g.fillText('ANKARA İLKOKULU',351,248,1116);
  });
  b(dark,gate,3.157,front,4.01,.81,.126);
  const panel=new T.Mesh(new T.PlaneGeometry(3.951,.769),new T.MeshStandardMaterial({map:board,emissiveMap:board,emissive:0xffffff,emissiveIntensity:.23}));
  panel.position.set(gate,3.157,front+.069);group.add(panel);
  for(const [a,bx] of [[-6.8,-1.91],[3.52,21.62]]){
    const n=Math.ceil((bx-a)/4.65),width=(bx-a)/n;
    block((a+bx)/2,front,bx-a,.37);
    for(let i=0;i<n;i++){
      const u=a+(i+.5)*width;
      b(stone,u,.389,front,width,.708,.303);b(0x898880,u,.756,front,width,.087,.417);
      greenery(u,1.361,front,width,1.177);
      for(let k=0;k<=28;k++){
        const t=k/28-.5,h=2.47+1.51*t*t;
        b(dark,u+t*width,(h+.74)/2,front-.046,.027,h-.74,.031);
        add('spike',dark,u+t*width,h+.073,front-.046,.045,.161,.045);
        b(dark,u+t*width,h-.082,front-.046,width/28+.027,.038,.038,0,0,3*t/width);
        if(k%2===0)add('ring',dark,u+t*width,h-.291,front-.046,.102,.125,.095);
      }
      b(dark,u,2.013,front,width,.048,.049);
      if(i>0){
        b(stone,u-width/2,1.482,front,.43,2.958,.46);
        b(0x797670,u-width/2,2.97,front,.511,.138,.56);
      }
      shade(u,front+.25,width*1.85,1.53);
    }
  }
  b(stone,20.63,.452,-16.88,.287,.788,22.97);
  b(dark,20.63,1.42,-16.88,.08,1.28,22.97);
  block(20.63,-16.88,.32,23);
  b(stone,17.63,.49,-28.26,6.3,.88,.26);block(17.63,-28.26,6.3,.28);
  // Çamlar, çiçekli ağaçlar ve bahçe kenarı.
  for(const [u,v,h] of [[-4.25,-6.98,10.7],[5.9,-7.72,10.22],[16.14,-7.18,5.67],[18.1,-12.35,8.3],
    [17.54,-24.5,7.88],[-6.42,-28.24,6.24],[13.63,-36,6.9],[-6.9,-37.55,5.8],[24.7,-37.8,8.7]]){
    block(u,v,.52,.52);shade(u,v,5.4,4);
    add('rod',0x73513a,u,h*.397,v,.196,h*.796,.196);
    const pine=h>9;
    for(let i=0;i<6;i++){
      const a=i*2.4,r=1.29*rand(),x=u+Math.cos(a)*r,z=v+Math.sin(a)*r,y=h*(pine ? .8 : .66)+1.6*rand();
      add('leaf',pine?0x3c582d:0x607f42,x,y,z,1.05,.9,1.04);
      const [X,Z]=ulvi(x,z);
      for(let k=0;k<(lowPower?1:3);k++)put('branch',0xffffff,X,y,Z,4.52,pine?3.73:4.18,1,.4*k-.33,a+k,0,branches);
      if(h===5.67)for(let j=0;j<36;j++)add('leaf',0xd56279,x+1.85*rand()-.93,y+2.4*rand()-1,z+1.368,.086,.081,.078);
    }
  }
  // Okulun doğu kenarı ve ağaçların altındaki dinlenme alanı.
  for(const [u,v] of [[17.6,-16.9],[17.6,-21.4],[17.6,-27.2],[-6.17,-18.22]]){
    for(let i=0;i<5;i++)b(0x975b37,u+i*.112-.224,.504,v,.094,.065,2.22);
    for(const k of [-1,1])b(dark,u,.293,v+k*.835,.41,.41,.096);
    shade(u,v,2.3,3.7);block(u,v,.56,2.28);
  }
  for(let i=0;i<26;i++){
    const u=19.45+.18*Math.cos(i),v=-8-i*.742;
    add('leaf',i%3===0?0x547342:0x405c32,u,.527,v,.678,.66+.22*rand(),.687);
    block(u,v,.92,.73);
  }
  b(stone,18.78,.268,-17.47,.109,.39,19.6);
  b(0x674d36,19.627,.142,-17.47,1.58,.142,19.6);
  // Çiçekli ağacın yanında park etmiş scooter.
  const sx=13.96,sz=-4.47;
  for(const k of [-1,1]){
    const x=sx+k*.604;
    add('ring',dark,x,.358,sz,.237,.237,.68);
    add('rod',0x85898e,x,.358,sz,.164,.134,.164,0,Math.PI/2);
    add('rod',0x28292a,x,.358,sz,.076,.167,.076,0,Math.PI/2);
    add('rod',0xbdbab5,sx-.66,1.26,sz+.266*k,.011,.26,.011,0,0,.25);
    add('ball',dark,sx-.685,1.394,sz+.266*k,.084,.061,.057);
  }
  b(0x28292a,sx,.386,sz,1.115,.113,.401);
  add('ball',0x243031,sx+.321,.599,sz,.534,.27,.259);
  add('ball',0x222224,sx+.338,.834,sz,.462,.12,.219);
  add('ball',0x966b43,sx+.267,.886,sz,.405,.087,.21);
  add('ball',0x323739,sx-.541,.769,sz,.144,.464,.235,0,0,.19);
  b(dark,sx-.596,1.148,sz,.081,.066,.699);
  add('ball',white,sx-.692,1.043,sz,.071,.075,.14);
  b(0xb72424,sx+.833,.723,sz,.043,.104,.205);
  shade(sx,sz,3.64,1.55);block(sx,sz,1.81,.612);
  // Sokakta el arabası ve sarı duba.
  b(0x2c574c,4.91,.374,-4.51,1.68,.09,.783);
  b(0xb37b45,4.91,.734,-4.51,1.592,.68,.727);
  for(const y of [.49,1.04])b(0x803b2b,4.91,y,-4.131,1.63,.056,.044);
  for(let i=0;i<6;i++)b(0x803b2b,4.125+i*.31,.756,-4.113,.04,.631,.053);
  for(const k of [-1,1]){
    add('ring',dark,4.44,.33,-4.51+k*.381,.258,.258,.35);
    b(0x2c574c,5.89,.52,-4.51+k*.276,.88,.051,.061,0,0,.31);
  }
  block(4.94,-4.51,1.77,.82);shade(4.95,-4.51,3.26,1.79);
  add('rod',0xebba34,4.29,.49,-3.649,.05,.785,.05);
  for(let i=0;i<4;i++)add('rod',dark,4.29,.52+i*.092,-3.649,.053,.029,.053);
  block(4.29,-3.65,.136,.14);
  // Çay masaları ve dükkân önlerindeki askılar.
  for(let j=0;j<4;j++){
    const u=-14+j*2.03,v=-3.084;
    b(0x734331,u,.761,v,.709,.085,.627);
    for(const a of [-1,1]){
      const t=u+a*.595;
      b(0x975b3c,t,.532,v,.397,.064,.39);
      for(const s of [-1,1])for(const dv of [-.159,.159]){
        b(dark,t+s*.157,.3,v+dv,.034,.447,.034);
        b(0x623932,u+s*.275,.405,v+dv,.05,.69,.05);
      }
      add('rod',white,u+.189*a,.827,v,.093,.023,.093);
      add('rod',0x833525,u+.189*a,.902,v,.042,.133,.042);
      if(j%2||a===1){
        const [x,z]=ulvi(t,v);
        diners.push({x,z,y:.08,yaw:schoolYaw-a*Math.PI/2,model:diners.length%6});
      }
    }
    block(u,v,1.61,.738);shade(u,v,3.45,1.5);
  }
  const palette=[0x295670,0xc15464,0x884734,0x46255e,0xf09837,0x50506d,0x4b928a];
  for(const [u,v] of [[-18,-3.27],[-16.84,-3.27],[-7.7,1.48],[-6.42,1.48],[-5.13,1.48]]){
    const dir=Math.sign(v);
    b(dark,u,1.028,v,1.129,1.891,.177);b(dark,u,.153,v,1.178,.142,.61);
    for(let i=0;i<6;i++)for(let j=0;j<7;j++){
      const x=u+(i-2.5)*.177,y=.415+j*.227;
      b(palette[Math.floor(rand()*7)],x,y,v-dir*.115,.148,.216,.05);
      b(white,x,y+.071,v-dir*.143,.108,.028,.009);
    }
    block(u,v,1.12,.64);shade(u,v,1.68,1.35);
  }
  b(0xb61f33,-18.92,3.59,-10.16,5.76,.072,11.63);
  for(let i=0;i<9;i++){
    const u=21.07+1.014*i,v=-6.48+.294*Math.sin(i);
    for(const k of [0,1]){
      const y=.533+k*.865;
      b(palette[(i+3*k)%7],u,y,v-k*.411,.625,.831,.451);
      for(const dx of [-.149,.149])b(dark,u+dx,y+.472,v-.411*k,.021,.145,.036);
      b(dark,u,y+.544,v-.411*k,.322,.034,.049);
      for(const dx of [-.139,0,.139])b(0x242324,u+dx,y,v-.411*k+.232,.012,.633,.024);
    }
    block(u,v,.719,.963);shade(u,v,1.8,1.4);
  }
  for(const [type,list] of Object.entries(batches)){
    const m=new T.InstancedMesh(shapes[type],new T.MeshStandardMaterial({roughness:.78}),list.length);
    list.forEach(([matrix,tint],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(tint))});
    m.castShadow=m.receiveShadow=true;group.add(m);
  }
  function blocked(x,z){
    if(Math.abs(x+266)>74||Math.abs(z+34)>79)return false;
    const [u,v]=schoolLocal(x,z);
    return obstacles.some(([a,b,w,d])=>Math.abs(u-a)<w&&Math.abs(v-b)<d);
  }
  return {blocked,diners};
}
