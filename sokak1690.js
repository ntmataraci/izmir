import * as T from './vendor/three.module.min.js';
import {contactShadows} from './yayalar.js';

// Cephe uçları OSM'deki bina köşeleri. Aradaki iki kısa boşlukta
// fotoğrafta kesintisiz görünen tezgâh ve saçaklar devam eder.
export const foodFronts=[
  [-122.2,-86.3,-118.7,-90.9,0,'CAN KARDEŞLER',0x972b26],
  [-118.7,-90.9,-120.1,-96.9,0,'KURUYEMİŞ',0x972b26],
  [-120.1,-96.9,-115.3,-103.3,3,'KARŞIYAKA   TANDIR',0xe7e4d9],
  [-112.6,-92.5,-118.5,-81.9,1,'DENİZ DÖNER',0x482c25],
  [-111.3,-99.1,-112.6,-92.5,2,'SİNAN USTA   KOKOREÇ',0x222225],
  [-108.5,-106.1,-111.3,-99.1,2,'KOKOREÇ  •  MİDYE',0x242329]
];
export function isFoodFront(ax,az,bx,bz){
  return foodFronts.some(([x,z,u,v])=>ax===x&&az===z&&bx===u&&bz===v);
}

export function addFoodStreet({scene,box,cyl,textSign,streetFixtures,lampHeadMat,lowPower}){
  const diners=[],staff=[];
  const iron=0x262626,steel=0x949591,wood=0x744332,cream=0xf3dfbd,red=0xa52d23;
  const atlas=new T.TextureLoader().load('./models/dukkan1690.jpg');
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  const display=new T.MeshStandardMaterial({map:atlas,emissiveMap:atlas,emissive:0xffefd9,emissiveIntensity:.48,roughness:.43});
  function storefront([x,z],y,angle,w,h,cell){
    const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(cell%2)*.5+.006+.488*uv.getX(i),cell<2?.506+.488*uv.getY(i):.006+.488*uv.getY(i));
    const mesh=new T.Mesh(geo,display);
    mesh.position.set(x,y,z);mesh.rotation.y=angle;scene.add(mesh);
  }
  const shades=contactShadows(scene,50);shades.count=0;
  const nuts=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.94}),2400);
  nuts.count=0;
  let seed=1690;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(const [id,[ax,az,bx,bz,tile,name,color]] of foodFronts.entries()){
    const len=Math.hypot(bx-ax,bz-az),c=(bx-ax)/len,s=(az-bz)/len,angle=Math.atan2(s,c);
    const point=(u,v)=>[ax+c*u+s*v,az-s*u+c*v];
    function part(tint,u,y,v,w,h,d,mat){
      const [x,z]=point(u,v);box(tint,x,y,z,w,h,d,angle,0,mat);
    }
    function round(tint,u,y,v,r,h){
      const [x,z]=point(u,v);cyl(tint,x,y,z,r,h);
    }
    function sign(t,u,y,v,w,h,bg,fg,turn=0){
      const [x,z]=point(u,v);textSign(t,x,y,z,w,h,angle+turn,bg,fg);
    }
    function block(u,v,r){streetFixtures.push([...point(u,v),r])}
    function shade(u,v,w,d){
      const [x,z]=point(u,v);
      const m=new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(w,1,d));
      shades.setMatrixAt(shades.count++,m.setPosition(x,.081,z));
    }
    function pane(u,y,v,w,h,cell){
      const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,(cell%2)*.5+.006+.488*uv.getX(i),cell<2?.506+.488*uv.getY(i):.006+.488*uv.getY(i));
      const [x,z]=point(u,v),mesh=new T.Mesh(geo,display);
      mesh.position.set(x,y,z);mesh.rotation.y=angle;scene.add(mesh);
    }
    const W=len/2,n=Math.round(len/3.35);
    part(iron,W,2.07,0,len,4.27,.15);
    for(let i=0;i<n;i++){
      const u=(i+.5)*len/n;
      pane(u,1.55,.088,len/n-.025,2.91,tile===1&&i===1?2:tile===2&&i===1?3:tile);
      part(iron,i*len/n,1.55,.136,.065,2.92,.1);
      part(cream,u,2.866,.52,1.23,.045,.205,lampHeadMat);
      shade(u,.36,len/n*1.94,1.8);
    }
    for(let u=.1;u<len;u+=.58)block(u,.05,.37);
    part(color,W,3.62,.155,len,1.18,.38);
    part(iron,W,2.99,.56,len,.118,1.19);
    part(steel,W,4.18,.25,len,.058,.26);
    if(id===3){
      for(let j=0;j<8;j++)for(let k=0;k<25;k++){
        part((j*3+k)%5?0x915141:0x6d4038,.245+k*.48+(j%2)*.16,3.11+j*.14,.354,.464,.127,.042);
      }
    }
    sign(name,W,3.64,.39,Math.min(len-.2,id===3?5.5:7.4),.95,
      ['#92261f','#92261f','#e7e4d9','#2e2320','#1e1e1d','#1e1e1d'][id],
      tile===3?'#b21f1d':tile===2?'#ffd458':'#fff5df');
    if(tile===0){
      // Çizgili tente, ahşap köşe ve metal kasalardaki farklı ürünler.
      for(let j=0;j<48;j++)part(j%4<2?red:cream,(j+.5)*len/48,2.826,1.11,len/48,.224,.065);
      if(id===0){
        for(let j=0;j<10;j++)part(j%2?wood:0x43281d,.05+.067*j,1.51,.209,.058,2.89,.23);
        sign('1690. SOKAK',.37,1.97,.336,.69,.35,'#162643','#ffffff');
        part(iron,.34,2.37,.7,.079,.343,.96);
        for(const side of [-1,1])sign('1690. SK.',.34+side*.043,2.37,.7,.914,.313,'#162643','#ffffff',side*Math.PI/2);
      }
      for(let j=0;j<8;j++){
        const u=.89+j*(len-1.26)/7,v=(id===0?1-j/14:.54+j/17),width=(len-1.26)/7-.015;
        const nut=[0xa14827,0xd7a059,0x714626,0xc0863c,0xe9c185,0x8e5637,0xc79251,0x895136][(j+3*id)%8];
        part(steel,u,.522,v/2+.13,width,.914,v);
        part(nut,u,.999,v/2+.13,width-.03,.05,v-.028);
        for(let k=0;k<(lowPower?38:142);k++){
          const a=rand()-.5,b=rand()-.5,[x,z]=point(u+a*(width-.06),v/2+.13+b*(v-.06));
          const m=new T.Matrix4().makeRotationY(rand()*6).scale(new T.Vector3(.029,.026,.036));
          m.setPosition(x,1.031+.108*(1-2*Math.max(Math.abs(a),Math.abs(b)))+rand()*.026,z);
          nuts.setMatrixAt(nuts.count,m);nuts.setColorAt(nuts.count++,new T.Color(nut).multiplyScalar(.66+.65*rand()));
        }
        part(iron,u,.54,v+.14,.033,.8,.035);
        if(j%2===0){
          part(cream,u,1.035,v+.145,.245,.149,.03);
          part(red,u,1.07,v+.165,.175,.015,.018);
          part(wood,u,1.012,v+.165,.135,.009,.018);
        }
        for(const k of [-.18,.18])part(steel,u+k,.54,v+.165,.02,.849,.019);
        part(iron,u,.91,v+.165,width,.056,.052);
        block(u,v+.03,.34);
      }
      continue;
    }
    // Menü levhaları ve lokantaların servis bankoları.
    const dark=tile===3?0x22543a:iron;
    part(dark,W,.57,.26,len,.963,.46);
    part(steel,W,1.09,.33,len,.077,.59);
    for(let j=0;j<3;j++){
      sign((tile===3?['TANDIR','KELLE','SÖĞÜŞ']:tile===1?['DÖNER','KUMRU','KÖFTE']:['KOKOREÇ','MİDYE','SUCUK'])[j],
        .415,2.56-j*.433,.192,.74,.454,'#f7e4b7','#422d20');
    }
    if(id===4){
      part(iron,1,5.87,.79,.16,4.91,1.28);
      for(const k of [-1,1]){
        sign('ELİZİM',1+k*.101,7.32,.81,1.16,.57,'#24232b','#ffffff',k*Math.PI/2);
        for(const [j,t] of [...'PANSİYON'].entries())sign(t,1+k*.101,6.78-.411*j,.81,1.16,.43,'#24232b','#ffda57',k*Math.PI/2);
      }
      part(0x384549,1,1.01,.92,1.28,1.83,.76);
      for(const a of [-1,1])sign('MİDYE',1+.65*a,1.49,.92,.72,.27,'#f5d956','#242424',a*Math.PI/2);
      pane(1,1.39,1.318,1.21,.97,2);
      sign('MİDYECİ SİNAN',1,.841,1.324,1.25,.31,'#f5d956','#181919');
      for(const a of [-.36,0,.36])block(1+a,1.05,.52);
    }
    // Ustalar npc.js'te satıcı olarak eklenir.
    function table(u,v,chairs){
      part(wood,u,.84,v,.76,.067,.65);
      part(cream,u,.969,v-.229,.138,.179,.079);
      part(steel,u,.949,v-.228,.15,.113,.087);
      for(const k of [-1,1])round(steel,u+.139*k,.934,v-.24,.027,.112);
      for(const a of [-1,1]){
        for(const k of [-1,1])part(iron,u+a*.31,.44,v+k*.25,.038,.76,.038);
        const t=u+a*.598;
        part(id===2?red:iron,t,.52,v,.415,.061,.406);
        part(iron,t+a*.197,.742,v,.045,.471,.423);
        for(const b of [-1,1])for(const k of [-1,1])part(iron,t+b*.16,.29,v+k*.15,.027,.442,.027);
        round(cream,u+a*.207,.89,v,.129,.032);
        round(0xb06537,u+a*.207,.919,v,.078,.042);
        round(0x873121,u+a*.138,.96,v+.217,.036,.158);
        block(t,v,.42);
        if(chairs===2||a===1){
          const [x,z]=point(t,v);diners.push({x,z,y:.074,yaw:angle-a*Math.PI/2,model:(diners.length*5+1)%6});
        }
      }
      block(u,v,.54);shade(u,v,3.1,1.48);
    }
    if(id===3){table(1.55,1.34,2);table(3.65,1.31,1);table(6.58,1.16,1)}
    if(id===4){table(2.81,1.26,1);table(5.26,1.31,2)}
    if(id===2){table(3.41,1.58,2);table(6.03,1.19,1)}
    if(id===5){table(1.34,1.14,1);table(4.4,1.12,2)}
  }
  scene.add(nuts);
  return {diners,staff,storefront};
}
