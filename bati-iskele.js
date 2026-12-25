import {leafBall} from './sahil-bahce.js';
import * as T from './vendor/three.module.min.js';

// Yerel +z Yalı Bulvarı'na, -z tezgâha bakar. Orijin OSM ön cephesinin ortası.
const originX = -4.6, originZ = -49.25;
const angle = Math.atan2(3.7, 6.2);
const cos = Math.cos(angle), sin = Math.sin(angle);
const floor = .1;
const tables = [[-2,1.85],[2,1.85],[-2,-1.55],[2,-1.55],[-2,-4],[2,-4]];
const parked = [[-17,8.45,0x4f595f],[-8,7.75,0xf8f7ee],[7,6.37,0xffffff],[14,5.8,0xadb5bb]];

export function cafePoint(x,z) {
  return [originX + cos*x + sin*z, originZ - sin*x + cos*z];
}

export function cafeFootprint(building) {
  return building.p[0] === -7.7 && building.p[1] === -47.4 && building.p[2] === -1.5;
}

function local(x,z) {
  const dx=x-originX, dz=z-originZ;
  return [dx*cos-dz*sin, dx*sin+dz*cos];
}

export function cafeHeight(x,z) {
  const [u,w]=local(x,z);
  return Math.abs(u)<3.62 && w>=-7.75 && w<3.85 ? floor : 0;
}

export function cafeBlocked(x,z) {
  if (Math.abs(x-originX)>23 || Math.abs(z-originZ)>23) return false;
  const [u,w]=local(x,z), side=Math.abs(u);
  if (w>4) return parked.some(([px,pz])=>Math.abs(u-px)<2.52 && Math.abs(w-pz+.09*(u-px))<1.21);
  if (side>3.94 || w < -8.07 || w>3.98) return false;
  if (w<.33 && (side>3.17 || w< -7.24)) return true;
  if (Math.abs(w)<.36 && side>.85) return true;
  if (w< -5.32 && side<3.25) return true;
  if (w>3.14 && side>3.05) return true;
  return tables.some(([tx,tz])=>Math.abs(u-tx)<1.29 && Math.abs(w-tz)<.77);
}

function deckTexture() {
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=1536;
  const g=canvas.getContext('2d');
  let seed=38;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  g.fillStyle='#553c2a';
  g.fillRect(0,0,1024,1536);
  for(let i=0;i<32;i++){
    const x=i*32;
    for(let start=-random()*385;start<1536;start+=385){
      g.fillStyle=['#ac7953','#a8754e','#986744','#a16b47'][Math.floor(random()*4)];
      g.fillRect(x,start,31,383.5);
      for(let j=0;j<110;j++) {
        const px=x+2+random()*27, py=start+random()*305;
        g.fillStyle=j%2?'rgba(70,36,15,.14)':'rgba(255,204,148,.16)';
        g.fillRect(px,py,random()*1.6,15+random()*58);
      }
      for(const nail of [5,26]){
        g.fillStyle='#694a37';
        g.fillRect(x+nail,start+5,1.6,1.6);
      }
    }
  }
  // Sabit mobilyaların altında, gölgeler kapalıyken de temas hissi sağla.
  for(const [x,z] of tables) {
    g.save();
    g.translate(512+x*1024/7.23,(z+7.75)*1536/11.6);
    g.scale(1.58,1);
    const shade=g.createRadialGradient(0,0,0,0,0,115);
    shade.addColorStop(0,'rgba(28,13,6,.6)');
    shade.addColorStop(.5,'rgba(28,13,6,.32)');
    shade.addColorStop(1,'rgba(28,13,6,0)');
    g.fillStyle=shade;
    g.fillRect(-115,-115,230,230);
    g.restore();
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

// Yalı Bulvarı'nın iki taşıt yolu arasında kalan yeşil şerit.
function boulevard(part,box,cyl) {
  const strip=[[-33,20.45],[-11,20.05],[15,20.2],[36,22.65]];
  for(let i=1;i<strip.length;i++){
    const [ax,az]=strip[i-1], [bx,bz]=strip[i];
    const len=Math.hypot(bx-ax,bz-az), yaw=Math.atan2(az-bz,bx-ax);
    box(0xc0bbb0,(ax+bx)/2,.144,(az+bz)/2,len+.08,.17,2,yaw);
    box(0x565033,(ax+bx)/2,.24,(az+bz)/2,len,.065,1.72,yaw);
    for(let j=.36;j<len;j+=.5) {
      const x=ax+(bx-ax)*j/len, z=az+(bz-az)*j/len;
      for(const edge of [-1,1]){
        const color=[0x476031,0x657941,0x3b5834,0x6f803a][Math.floor(j*2+(edge+1))%4];
        part('tac',color,x+.19*edge,.36,z+edge*.35,.47,.25+.14*Math.cos(x*4),.46,j);
      }
    }
  }
  for(const [x,z,h] of [[-6,3.3,6.4],[-19,3.9,7.6],[10,2.3,7.2],[-28,5.95,6]]){
    cyl(0x62503b,x,h*.33,z,.18,h*.66);
    cyl(0x504133,x,.076,z,.75,.065);
    for(let j=0;j<29;j++){
      const a=j*2.4, r=Math.sqrt(j/29)*2;
      part('tac',[0x35512c,0x436839,0x517442,0x364e2d][j%4],x+r*Math.cos(a),
        h-r*.73+.37*Math.cos(3*a),z+r*Math.sin(a),1.05,1.08,.94,a);
    }
  }
  const steel=0x535954;
  cyl(steel,-30,3.42,7.1,.095,6.84);
  box(steel,-30,6.36,12.56,.145,.16,11.07);
  for(const z of [11.8,16.9]){
    box(0x212822,-30,5.81,z,.28,1.22,.49);
    for(const [j,c] of [0x702e2a,0x73602c,0x12f2a1].entries()){
      part('cylinder',c,-29.84,6.2-j*.38,z,.145,.058,.145,Math.PI/2,Math.PI/2);
      box(0x1e2823,-29.75,6.37-j*.38,z,.32,.034,.35);
    }
  }
  for(let j=0;j<25;j++)box(0xd8d5cd,-36,.073,9.3+j*.97,3.35,.01,.48,.08);
}

export function createCafe(scene, textSign) {
  const group = new T.Group();
  group.name='Batı İskele';
  group.position.set(originX,0,originZ);
  group.rotation.y=angle;
  scene.add(group);
  const iron=0x232629, green=0x16483e, brass=0xb88a48, wood=0x935735;
  const plaster=0xe8dfcd, trim=0xf7efdf, amber=0xefb344, walnut=0x4e3021;
  const shapes={
    box:new T.BoxGeometry(), cylinder:new T.CylinderGeometry(1,1,1,20),
    shade:new T.CylinderGeometry(.42,1,1,20), oval:new T.SphereGeometry(1,10,8), tac:leafBall()
  };
  const batches=new Map();
  const transform=new T.Object3D();
  function part(type,color,x,y,z,sx,sy,sz,yaw=0,tilt=0) {
    if(!batches.has(type)) batches.set(type,[]);
    transform.position.set(x,y,z);
    transform.scale.set(sx,sy,sz);
    transform.rotation.set(tilt,yaw,0,'YXZ');
    transform.updateMatrix();
    batches.get(type).push({matrix:transform.matrix.clone(),color});
  }
  const box=(...args)=>part('box',...args);
  const cyl=(color,x,y,z,r,h)=>part('cylinder',color,x,y,z,r,h,r);
  function sign(text,x,y,z,width,height,bg,fg,rotation=0) {
    const [px,pz]=cafePoint(x,z);
    textSign(text,px,y,pz,width,height,angle+rotation,bg,fg);
  }
  function panel(map,x,y,z,width,height,rotation=0) {
    map.colorSpace=T.SRGBColorSpace;
    const surface=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffe1b0,emissiveIntensity:.38});
    const plane=new T.Mesh(new T.PlaneGeometry(width,height),surface);
    plane.position.set(x,y,z);
    plane.rotation.y=rotation;
    group.add(plane);
  }

  // Açık kapı ve iki yanındaki sabit doğramalar.
  box(walnut,0,.036,-1.95,7.23,.1,11.6);
  const deck=new T.Mesh(new T.PlaneGeometry(7.23,11.6),new T.MeshStandardMaterial({map:deckTexture(),roughness:.79}));
  deck.rotation.x=-Math.PI/2;
  deck.position.set(0,floor,-1.95);
  deck.receiveShadow=true;
  group.add(deck);
  box(green,0,1.85,-7.64,7.2,3.6,.2);
  box(0x694835,0,3.51,-3.85,7.2,.18,7.7);
  for(let i=0;i<8;i++)box(walnut,0,3.37,-.25-i,7.16,.18,.1);
  for(const side of [-1,1]) {
    box(plaster,side*3.54,1.85,-3.82,.18,3.6,7.7);
    box(green,side*3.43,.66,-3.82,.07,1.15,7.6);
    box(wood,side*3.39,1.25,-3.82,.09,.07,7.6);
    box(green,side*2.37,.32,0,2.42,.46,.13);
    for(const x of [1.15,2.36,3.54])box(iron,side*x,1.72,0,.085,3.42,.14);
    box(iron,side*2.35,2.7,0,2.39,.09,.14);
    box(iron,side*2.35,.57,0,2.4,.065,.14);
    box(iron,side*3.46,1.54,3.52,.095,3,.095);
    box(iron,side*3.46,3.15,1.75,.09,.12,3.65,0,.1);
    // Açık kanatlar.
    for(const z of [0,-.97])box(green,side*1.15,1.45,z,.09,2.7,.08);
    for(const y of [.16,.6,2.74])box(green,side*1.15,y,-.49,.09,.1,1.04);
    box(brass,side*1.08,1.22,-.9,.035,.4,.035);
  }
  const glass=new T.MeshStandardMaterial({color:0x92aeb1,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide});
  for(const side of [-1,1]) {
    const pane=new T.Mesh(new T.PlaneGeometry(2.3,2.65),glass);
    pane.position.set(2.35*side,1.92,0);
    group.add(pane);
  }
  box(iron,0,2.73,0,2.35,.12,.12);
  box(amber,0,3.22,1.78,7.44,.095,3.83,0,.105);
  box(iron,0,3.045,3.66,7.51,.09,.15);
  box(iron,0,2.66,3.66,7.51,.065,.15);
  box(amber,0,2.85,3.66,7.46,.35,.12);
  sign('BATI İSKELE',0,2.85,3.728,2.87,.349,'#efb344','#211f1b');
  for(const side of [-1,1]){
    box(amber,side*3.69,3.02,1.84,.07,.33,3.69,0,.105);
    sign('BATI İSKELE',side*3.738,2.99,1.96,1.65,.31,'#efb344','#211f1b',side*Math.PI/2);
  }
  // Üst katın söveleri, panjurları ve saçakları.
  box(plaster,0,5.57,-3.86,7.22,4.1,7.72);
  for(const y of [3.64,7.4,7.65])box(trim,0,y,-3.8,7.46,.17,7.99);
  for(const x of [-2.33,0,2.33]) {
    box(trim,x,5.58,.04,1.57,2.45,.16);
    box(0x2f4849,x,5.58,.14,1.31,2.19,.04);
    box(trim,x,4.37,.18,1.77,.15,.35);
    box(trim,x,5.58,.18,.07,2.25,.045);
    box(trim,x,5.98,.18,1.33,.075,.04);
    for(const side of [-1,1]){
      box(green,x+side*.85,5.59,.19,.36,2.24,.08);
      for(let j=0;j<19;j++)box(0x31635a,x+side*.85,4.58+j*.11,.24,.32,.051,.035,0,.3);
    }
  }
  for(let i=0;i<25;i++)box(trim,-3.48+i*.29,7.22,.12,.14,.23,.16);

  // Ahşap tezgâh, pirinç musluklar ve arka raflar.
  const barMap=new T.TextureLoader().load('./models/bati-iskele-bar.jpg');
  panel(barMap,0,1.82,-7.51,6.58,2.34);
  box(green,0,.59,-5.99,5.85,1,.72);
  for(let i=0;i<39;i++)box(0x24564a,-2.85+i*.15,.58,-5.615,.052,.93,.036);
  box(wood,0,1.13,-5.99,6.08,.12,.91);
  box(brass,0,.23,-5.51,5.76,.046,.04);
  for(const x of [-1.7,1.7]) {
    cyl(brass,x,1.44,-5.97,.046,.52);
    box(brass,x,1.67,-5.97,.44,.07,.07);
    for(const offset of [-.15,0,.15]){
      cyl(iron,x+offset,1.79,-5.97,.032,.18);
      cyl(brass,x+offset,1.6,-5.91,.018,.12);
    }
  }
  sign('BATI İSKELE',0,3.14,-7.49,2.47,.36,'#173932','#f8da95');
  for(const side of [-1,1]){
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=512;
    const g=canvas.getContext('2d');
    g.fillStyle='#203b34';g.fillRect(0,0,512,512);
    g.lineWidth=5;g.strokeStyle='#bc9960';g.strokeRect(12,12,488,488);
    g.fillStyle='#efd6a6';g.textAlign='center';g.font='italic 60px Georgia';
    g.fillText('Batı İskele',256,102);
    g.font='32px Georgia';g.fillStyle='#faf4e1';
    const menu=side===1?['Fıçı bira','Şişe bira','Limonata','Soda']:['Yer fıstığı','Patates kızartması','Karışık çerez','Zeytin'];
    menu.forEach((line,i)=>g.fillText(line,256,198+i*74));
    panel(new T.CanvasTexture(canvas),side*3.43,2.25,-2.68,1.54,1.54,-side*Math.PI/2);
  }

  const guests=[],seats=[];
  const bulbMaterial=new T.MeshBasicMaterial({color:0xffda91});
  for(const [i,[x,z]] of tables.entries()){
    const top=floor+.75;
    cyl(iron,x,floor+.04,z,.27,.06);
    cyl(iron,x,floor+.39,z,.055,.73);
    box(walnut,x,top-.055,z,.82,.09,.92);
    for(let j=0;j<6;j++)box(j%2?0xb87c4b:0xa66939,x,top-.01,z-.38+j*.152,.83,.02,.148);
    const ceiling=z>0?3.08:3.36;
    cyl(iron,x,(ceiling+2.29)/2,z,.011,ceiling-2.29);
    part('shade',green,x,2.26,z,.21,.2,.21);
    const bulb=new T.Mesh(new T.SphereGeometry(.081,10,8),bulbMaterial);
    bulb.position.set(x,2.158,z);
    group.add(bulb);
    for(const side of [-1,1]){
      const seatX=x+side*.65;
      box(wood,seatX,floor+.414,z,.45,.056,.47);
      for(const edge of [-1,1]){
        box(iron,seatX-side*.18,floor+.21,z+edge*.19,.03,.42,.03);
        box(iron,seatX+side*.19,floor+.46,z+edge*.19,.032,.92,.032);
      }
      for(const h of [.68,.83])box(walnut,seatX+side*.2,floor+h,z,.05,.105,.45);
      const bowlX=x+side*.221, bowlZ=z+side*.126;
      cyl(0xeee1c4,bowlX,top+.023,bowlZ,.102,.046);
      cyl(0x926039,bowlX,top+.048,bowlZ,.09,.007);
      for(let j=0;j<24;j++){
        const radius=.078*Math.sqrt(j/24);
        part('oval',j%3?0xd89c53:0xf0c27b,bowlX+radius*Math.cos(j*2.4),top+.063-radius*.12,
          bowlZ+radius*Math.sin(j*2.4),.011,.009,.018,j*.9);
      }
      const [px,pz]=cafePoint(seatX,z);
      if(i===5 || (i===4 && side===1)){
        // Boş sandalye: oyuncu buraya oturabilir. Bardak masanın kendi tarafına konur.
        const [cx,cz]=cafePoint(x,z),[ix,iz]=cafePoint(x+side*.24,z-side*.2);
        seats.push({x:px,z:pz,y:floor,face:[cx-px,cz-pz],table:[ix,top+.005,iz],name:'Batı İskele'});
        continue;
      }
      guests.push({x:px,y:floor,z:pz,yaw:angle-side*Math.PI/2,model:[4,0,3,2,1,5,6,4,2][guests.length]});
    }
  }
  boulevard(part,box,cyl);
  const light=new T.PointLight(0xffbf80,12,8,1.7);
  light.position.set(0,2.9,-3.7);
  group.add(light);
  for(const [type,items] of batches){
    const batch=new T.InstancedMesh(shapes[type],new T.MeshStandardMaterial({roughness:.76}),items.length);
    items.forEach(({matrix,color},i)=>{
      batch.setMatrixAt(i,matrix);
      batch.setColorAt(i,new T.Color(color));
    });
    batch.castShadow=batch.receiveShadow=true;
    group.add(batch);
  }
  const parkedCars=parked.map(([u,w,color])=>{
    const [x,z]=cafePoint(u,w);
    return {x,z,color,yaw:angle+.09+Math.PI};
  });
  // Barmen tezgâhın arkasında; oyuncu tezgâhın önünden sipariş verir.
  const bar={npc:cafePoint(0,-6.55),yaw:angle,spot:cafePoint(0,-4.95),y:floor};
  return {guests,parkedCars,seats,bar};
}
