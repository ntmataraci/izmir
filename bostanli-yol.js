// Bostanlı'nın yolları: asfalt, bordür, kaldırım, refüj, şerit boyası, yaya geçidi, köprüler,
// Bostanlı Deresi, tramvay ve İZBAN rayları. Yol verisi tools/bostanli_duzenle.mjs'te hizalanır;
// çizim Karşıyaka ile aynı kodu (sokak-dokusu.js, bulvar.js) kullanır ki iki yaka tek şehir gibi dursun.
import {layPavements,plantStreets} from './sokak-dokusu.js';
import {paintBoulevard,layMedians,furnishMedians} from './bulvar.js';

const CAR=new Set(['trunk','primary','secondary','tertiary','unclassified','residential','service','primary_link','secondary_link','tertiary_link']);
const hash=n=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x)};
const segD=(x,z,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-ax-dx*t,z-az-dz*t)};

// Builder gibi davranır ama parçaları 300 m'lik karelere dağıtır: uzaktaki kareler çizilmez (parcalar.js).
export function tiles(Builder,size=300){
  const m=new Map();
  const at=(x,z)=>{const k=Math.floor(x/size)+','+Math.floor(z/size);if(!m.has(k))m.set(k,new Builder());return m.get(k)};
  const long=(pts,fn)=>{ // çok uzun şerit kare kare bölünür; ek yerinde ortak nokta kalır
    let run=[pts[0]],len=0;
    for(let i=1;i<pts.length;i++){run.push(pts[i]);len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(len>260&&i<pts.length-1){fn(run);run=[pts[i]];len=0}}
    if(run.length>1)fn(run);
  };
  return {at,
    wall(ax,az,...r){at(ax,az).wall(ax,az,...r)},
    flat(p,...r){at(...p[0]).flat(p,...r)},
    tri3(a,...r){at(a[0],a[2]).tri3(a,...r)},
    disc(x,z,...r){at(x,z).disc(x,z,...r)},
    ribbon(pts,...r){if(pts.length>1)long(pts,q=>at(...q[q.length>>1]).ribbon(q,...r))},
    mesh(mat,opt){return [...m.values()].map(b=>b.mesh(mat,opt))}};
}

// Parça sorgusu için kova: her segment 30 m'lik karelere yazılır.
function segGrid(G=30){
  const m=new Map();
  return {
    add(a,b,pad,v){for(let i=Math.floor((Math.min(a[0],b[0])-pad)/G);i<=Math.floor((Math.max(a[0],b[0])+pad)/G);i++)for(let j=Math.floor((Math.min(a[1],b[1])-pad)/G);j<=Math.floor((Math.max(a[1],b[1])+pad)/G);j++){const k=i+','+j;m.has(k)?m.get(k).push(v):m.set(k,[v])}},
    at:(x,z)=>m.get(Math.floor(x/G)+','+Math.floor(z/G))||[]};
}

// Aynı sokağın arka arkaya gelen OSM parçalarını tek uzun yola ekler (araç ve yayalar blok başında kaybolmasın).
function chain(roads){
  const groups=new Map(),out=[];
  for(const r of roads){const k=r.k+'|'+(r.n||'')+'|'+(r.o||0);groups.has(k)?groups.get(k).push(r):groups.set(k,[r])}
  const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<2.2;
  for(const list of groups.values()){
    const left=list.map(r=>({...r,p:r.p.slice()}));
    while(left.length){
      const c=left.pop();
      for(let i=0;i<left.length;i++){
        const q=left[i].p,a=c.p[0],b=c.p.at(-1);
        if(near(b,q[0]))c.p=c.p.concat(q.slice(1));else if(near(q.at(-1),a))c.p=q.concat(c.p.slice(1));
        else if(!c.o&&near(b,q.at(-1)))c.p=c.p.concat(q.slice(0,-1).reverse());
        else if(!c.o&&near(a,q[0]))c.p=q.slice().reverse().concat(c.p.slice(1));else continue;
        c.w=Math.min(c.w,left[i].w);left.splice(i,1);i=-1;
      }
      out.push(c);
    }
  }
  return out;
}

export function yolSorgu(B,onLand){
  const car=segGrid(),foot=segGrid(),rail=segGrid(),creek=segGrid();
  for(const r of B.roads)for(let i=1;i<r.p.length;i++)(CAR.has(r.k)||r.k==='living_street'?car:foot).add(r.p[i-1],r.p[i],r.w/2+4,[...r.p[i-1],...r.p[i],r.w/2,r]);
  for(const r of B.rails)for(let i=1;i<r.p.length;i++)rail.add(r.p[i-1],r.p[i],5,[...r.p[i-1],...r.p[i]]);
  for(const w of B.water)for(let i=1;i<w.p.length;i++)creek.add(w.p[i-1],w.p[i],w.w/2+2,[...w.p[i-1],...w.p[i],w.w/2]);
  const hit=(g,x,z,pay)=>g.at(x,z).some(s=>segD(x,z,s[0],s[1],s[2],s[3])<(s[4]||0)+pay);
  const api={
    nearRoad:(x,z,pay=0,except)=>car.at(x,z).some(s=>!(except&&(s[5]===except||s[5].n&&s[5].n===except.n))&&segD(x,z,s[0],s[1],s[2],s[3])<s[4]+pay),
    nearFoot:(x,z,pay=0)=>hit(foot,x,z,pay),
    nearRail:(x,z,pay=0)=>hit(rail,x,z,pay),
    inCreek:(x,z,pay=0)=>hit(creek,x,z,pay),
    onAny:(x,z,pay=.4)=>hit(car,x,z,pay)||hit(foot,x,z,pay),
  };
  // Dere yatağı ve deniz yürünmez; üstlerinden geçen her yol köprüdür.
  api.blocked=(x,z)=>(api.inCreek(x,z,.35)||!onLand(x,z))&&!api.onAny(x,z,.3);
  return api;
}

export function buildRoads(k){
  const {B,Builder,colorOf,mats,put,box,cyl,tree,palm,lamp,soru,onLand,insideBuilding,lowPower,scene,T}=k;
  const mk=()=>tiles(Builder),white=colorOf(0xffffff);
  const asph=mk(),lined=mk(),curb=mk(),ped=mk(),cob=mk(),foot=mk(),cyc=mk(),walks=mk(),paint=mk(),lawn=mk(),slab=mk();
  const curbC=colorOf(0xd2cec4),footC=colorOf(0xf6f1e6),deck=colorOf(0xb9b5aa);
  // Kambur yaya köprüsü bostanli.js'te; altındaki düz OSM çizgisi ayrıca çizilmez.
  const kambur=B.marks.bridge?.reduce((s,q,_,l)=>[s[0]+q[0]/l.length,s[1]+q[1]/l.length],[0,0]);
  for(const r of B.roads){
    if(kambur&&r.b&&r.p.length<4&&Math.hypot((r.p[0][0]+r.p.at(-1)[0])/2-kambur[0],(r.p[0][1]+r.p.at(-1)[1])/2-kambur[1])<14)continue;
    const p=r.p,w=r.w,ends=[p[0],p.at(-1)];
    if(CAR.has(r.k)){
      curb.ribbon(p,w+.7,.052,curbC,4,4);
      if(!r.bulvar&&!r.o&&/^(trunk|primary|secondary)$/.test(r.k))lined.ribbon(p,w,.064,white,8);else asph.ribbon(p,w,.064,white,4,4);
      for(const [x,z] of ends){curb.disc(x,z,(w+.7)/2,.051,curbC);asph.disc(x,z,w/2,.063,white)}
    }else if(r.k==='pedestrian'){ped.ribbon(p,w,.068,white,4,4);for(const [x,z] of ends)ped.disc(x,z,w/2,.067,white)}
    else if(r.k==='living_street'){cob.ribbon(p,w,.06,white,2,2);for(const [x,z] of ends)cob.disc(x,z,w/2,.059,white,2)}
    else if(r.k==='cycleway')cyc.ribbon(p,w,.05,white,4,w);
    else foot.ribbon(p,w,.048,footC,4,4);
    // ---- köprü: yolun deniz ya da dere üstünde kalan kısmına tabliye, yan yüz ve korkuluk
    let run=[];
    const flush=()=>{
      if(run.length>1){
        const hw=w/2+.9;slab.ribbon(run,hw*2,.044,deck,4,4);
        for(let i=1;i<run.length;i++){
          const [ax,az]=run[i-1],[bx,bz]=run[i],L=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/L,uz=(bz-az)/L,ry=Math.atan2(-uz,ux);
          for(const s of [-1,1]){
            const nx=-uz*s*hw,nz=ux*s*hw,mx=(ax+bx)/2+nx,mz=(az+bz)/2+nz;
            if(soru.onAny(mx,mz,-.15))continue; // yan yana iki yolun arasına korkuluk gelmez
            box(0xb9b5aa,mx,-.4,mz,L+.05,.95,.22,ry);box(0x54646b,mx,1.02,mz,L+.02,.07,.07,ry);box(0x54646b,mx,.58,mz,L+.02,.045,.045,ry);
            box(0x54646b,mx,.55,mz,.07,1,.07,ry);
          }
        }
      }
      run=[];
    };
    for(let i=1;i<p.length;i++){
      const [ax,az]=p[i-1],[bx,bz]=p[i],L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(L/2.4));
      for(let j=i>1?1:0;j<=n;j++){const x=ax+(bx-ax)*j/n,z=az+(bz-az)*j/n;if(!onLand(x,z)||soru.inCreek(x,z,.6))run.push([x,z]);else flush()}
    }
    flush();
  }
  // ---- kaldırım, bordür, refüj, boya
  layPavements(B.kaldirim,{slab:walks,stone:curb,colorOf});
  const boulevards=B.roads.filter(r=>r.bulvar||r.o&&r.w>7);
  for(const r of boulevards)paintBoulevard(paint,r.p,r.w,colorOf(0xe9e7df),(x,z,extra)=>!soru.nearRoad(x,z,extra-.3,r));
  // layMedians köşeleri doğrudan yazar: her refüj kendi karesinin kurucusunu kullanır.
  for(const m of B.refuj){const q=m.pts[m.pts.length>>1];layMedians([m],{stone:curb.at(q.x,q.z),grass:lawn.at(q.x,q.z),colorOf})}
  const zebra=(x,z)=>{ // en yakın taşıt yoluna dik çizgiler
    let b=null;for(const r of B.roads)if(CAR.has(r.k)&&r.k!=='service')for(let i=1;i<r.p.length;i++){const a=r.p[i-1],c=r.p[i];if(Math.abs(a[0]-x)>250||Math.abs(a[1]-z)>250)continue;const d=segD(x,z,...a,...c);if(!b||d<b.d){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;b={d,r,ux:(c[0]-a[0])/L,uz:(c[1]-a[1])/L}}}
    if(!b||b.d>4)return;
    for(let q=-b.r.w/2+.6;q<=b.r.w/2-.5;q+=1.05){const px=x-b.uz*q,pz=z+b.ux*q;paint.ribbon([[px-b.ux*1.7,pz-b.uz*1.7],[px+b.ux*1.7,pz+b.uz*1.7]],.48,.073,colorOf(0xf2efe6),4,0)}
  };
  for(const [x,z] of [...B.points.crossings,...B.points.signals])zebra(x,z);
  curb.mesh(mats.plain,{cast:false});asph.mesh(mats.asphalt,{cast:false});lined.mesh(mats.lined,{cast:false});
  ped.mesh(mats.stone,{cast:false});cob.mesh(mats.cobble,{cast:false});foot.mesh(mats.ground,{cast:false});cyc.mesh(mats.bike,{cast:false});
  walks.mesh(mats.walk,{cast:false});paint.mesh(mats.plain,{cast:false});lawn.mesh(mats.grass,{cast:false});slab.mesh(mats.plain,{cast:false});

  // ---- Bostanlı Deresi: beton kanal, iki yanında alçak duvar ve korkuluk
  {
    const water=mk(),bank=mk();
    for(const w of B.water){
      water.ribbon(w.p,w.w,.0425,colorOf(0x4a6f6d),6);bank.ribbon(w.p,w.w+1.6,.041,colorOf(0xa9a598),6);
      for(const s of [-1,1])for(let i=1;i<w.p.length;i++){
        const [ax,az]=w.p[i-1],[bx,bz]=w.p[i],L=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/L,uz=(bz-az)/L,ry=Math.atan2(-uz,ux),n=Math.max(1,Math.round(L/3));
        for(let j=0;j<n;j++){
          const t=(j+.5)/n*L,x=ax+ux*t-uz*s*(w.w/2+.45),z=az+uz*t+ux*s*(w.w/2+.45);
          if(soru.onAny(x,z,1.2)||insideBuilding(x,z,.5))continue;
          box(0xc3beb1,x,.26,z,L/n+.04,.52,.26,ry);box(0x5b6b70,x,.98,z,L/n+.04,.05,.05,ry);box(0x5b6b70,x,.75,z,.05,.5,.05,ry);
        }
      }
    }
    water.mesh(mats.water,{cast:false});bank.mesh(mats.plain,{cast:false});
  }

  // ---- raylar: tramvay çim yatakta, İZBAN balastta; katener telleri
  {
    const lawnBed=mk(),ballast=mk(),rails=mk(),wires=new Map();
    for(const r of B.rails){
      const izban=r.k==='rail';
      (izban?ballast:lawnBed).ribbon(r.p,izban?3.6:3.1,izban?.0745:.075,izban?colorOf(0xa39c92):white,2,2);
      for(const o of [-.72,.72])rails.ribbon(r.p,.09,.13,white,4,0,o);
      let left=14;
      for(let i=1;i<r.p.length;i++){
        const [ax,az]=r.p[i-1],[bx,bz]=r.p[i],L=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/L,uz=(bz-az)/L,ry=Math.atan2(-uz,ux);
        for(let t=0;t<L;t+=60){const e=Math.min(L,t+60),x=ax+ux*t,z=az+uz*t,key=Math.floor(x/300)+','+Math.floor(z/300);if(!wires.has(key))wires.set(key,[]);wires.get(key).push(x,5.45,z,ax+ux*e,5.45,az+uz*e)}
        if(lowPower)continue;
        for(;left<L;left+=izban?46:38){
          const x=ax+ux*left,z=az+uz*left;
          for(const s of [1,-1]){
            const px=x-uz*2.1*s,pz=z+ux*2.1*s;
            if(!onLand(px,pz)||soru.nearRail(px,pz,1.75)||soru.nearRoad(px,pz,.2)||insideBuilding(px,pz,.6))continue;
            cyl(0x3b4846,px,2.95,pz,.11,5.9);box(0x3b4846,x-uz*1.05*s,5.65,z+ux*1.05*s,.08,.08,2.25,ry);box(0x566462,x,5.48,z,.12,.12,.25,ry);break;
          }
        }
        left-=L;
      }
    }
    lawnBed.mesh(mats.grass,{cast:false});ballast.mesh(mats.ground,{cast:false});rails.mesh(mats.rail,{cast:false});
    const wm=new T.LineBasicMaterial({color:0x3b4448,transparent:true,opacity:.65});
    for(const a of wires.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));scene.add(new T.LineSegments(g,wm))}
    const plat=mk();
    for(const p of B.platforms){const q=p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1]?p.slice(0,-1):p;if(q.length<3||q.some(([x])=>x>B.x0))continue;plat.flat(k.area(q)>0?q:q.slice().reverse(),.14,colorOf(0xd9d5ca),4)}
    plat.mesh(mats.ground,{cast:false});
  }

  // ---- aydınlatma ve ağaçlar
  let lamps=0;const lit=[];
  const direk=(x,z,h)=>{if(!onLand(x,z)||insideBuilding(x,z,.4)||soru.nearRoad(x,z,.2)||soru.nearRail(x,z,1.6)||lit.some(([a,b])=>(a-x)**2+(b-z)**2<196))return;lamp(x,z,h);lit.push([x,z]);lamps++};
  for(const [x,z] of B.points.lamps)direk(x,z,7.5);
  furnishMedians(B.refuj,{tree,palm:(x,z,h)=>palm(x,z,h,0,true),cyl,box,lampHeadMat:mats.lampHead,lampSources:k.lampSources,free:(x,z)=>!soru.nearRail(x,z,1.8)&&!soru.nearRoad(x,z,.25)&&!soru.inCreek(x,z,.5)});
  const uzun=chain(B.roads.filter(r=>CAR.has(r.k)||r.k==='living_street'||r.k==='pedestrian'));
  for(const r of uzun){
    if(!/^(trunk|primary|secondary|tertiary|residential|pedestrian)$/.test(r.k))continue;
    const ara=r.k==='residential'?(lowPower?1e9:46):34;let left=12,n=0;
    for(let i=1;i<r.p.length;i++){
      const [ax,az]=r.p[i-1],[bx,bz]=r.p[i],L=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/L,uz=(bz-az)/L;
      for(;left<L;left+=ara){const s=r.o||n++%2?1:-1,o=(r.w/2+(r.k==='pedestrian'?-1.2:.95))*s;direk(ax+ux*left-uz*o,az+uz*left+ux*o,r.k==='residential'?5.6:8)}
      left-=L;
    }
  }
  // Ağaç dikimi parça başına en çok bir ağaç koyduğu için sadeleşmiş şeritler 2.4 m'ye sıklaştırılır.
  const sik=q=>{const pts=[q.pts[0]];for(let i=1;i<q.pts.length;i++){const [ax,az]=q.pts[i-1],[bx,bz]=q.pts[i],n=Math.max(1,Math.round(Math.hypot(bx-ax,bz-az)/2.4));for(let j=1;j<=n;j++)pts.push([ax+(bx-ax)*j/n,az+(bz-az)*j/n])}return {...q,pts}};
  const trees=plantStreets(B.kaldirim.map(sik),{put,box,trunkMat:mats.trunk,branches:mats.branches,lowPower,
    free:(x,z)=>onLand(x,z)&&!insideBuilding(x,z,.3)&&!soru.nearRoad(x,z,.25)&&!soru.nearRail(x,z,2.6)&&!soru.inCreek(x,z,.6)&&!lit.some(([a,b])=>(a-x)**2+(b-z)**2<2.6)});

  // ---- oyun alanının bittiği yerde yol kapaması: görünmez duvar yerine sebebi belli olsun
  const son=[];
  for(const r of B.roads)if(CAR.has(r.k)||r.k==='living_street')for(let i=1;i<r.p.length;i++){
    const a=r.p[i-1],b=r.p[i];
    for(const [ax,v] of [[0,k.sinir.x],[1,k.sinir.z]]){
      if((a[ax]-v)*(b[ax]-v)>=0)continue;
      const t=(v-a[ax])/(b[ax]-a[ax]),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,ry=Math.atan2(ux,uz);
      if(x<k.sinir.x-1||z<k.sinir.z-1)continue;
      const n=Math.max(2,Math.ceil(r.w/2));
      for(let j=0;j<n;j++){const o=(j+.5)/n*r.w-r.w/2,px=x-uz*o,pz=z+ux*o;
        box(0xe9e6de,px,.45,pz,.42,.8,r.w/n-.06,Math.atan2(-uz,ux));box(j%2?0xc8322a:0xf4f2ec,px,.72,pz,.46,.24,r.w/n-.06,Math.atan2(-uz,ux))}
      son.push([x,z,r.w,Math.atan2(-uz,ux)]);
    }
  }
  for(const [x,z,w,ry] of son.filter(q=>q[2]>7)){k.textSign('YOL KAPALI',x,1.55,z,2.6,.5,ry+Math.PI/2,'#f2b21b','#1d1d1d');for(const s of [-1,1])cyl(0x777d80,x+Math.sin(ry)*s*1.1,.8,z+Math.cos(ry)*s*1.1,.04,1.6)}
  return {uzun,trees,lamps,son:son.length};
}

// Trafik yolları, kaldırım yürüyüş çizgileri ve park etmiş araçlar
export function sehirAkisi({B,uzun,soru,insideBuilding,onLand,lowPower}){
  const roads=uzun.filter(r=>/^(trunk|primary|secondary|tertiary|residential|unclassified)$/.test(r.k)),park=[];
  const palette=[0xf4f4f2,0x91979d,0x2b333c,0xc5cccf,0xf6f5ee,0x163654,0x8e2f2b,0x5b6b5e];
  const cap=lowPower?160:620;
  for(const [i,r] of roads.filter(r=>r.k==='residential').entries()){
    let left=9+hash(i)*8;
    for(let j=1;j<r.p.length;j++){
      const [ax,az]=r.p[j-1],[bx,bz]=r.p[j],L=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/L,uz=(bz-az)/L;
      for(;left<L;left+=5.6){
        const x=ax+ux*left,z=az+uz*left,q=hash(x*.7+z*1.3);if(q>.34||left<4||L-left<4)continue;
        const s=i%2?1:-1,o=(r.w/2-.95)*s,px=x-uz*o,pz=z+ux*o;
        if([-6,0,6].some(d=>soru.nearRoad(px+ux*d,pz+uz*d,.4,r)))continue; // kavşak ağzına park edilmez
        if(insideBuilding(px,pz,1)||!onLand(px,pz)||soru.nearRail(px,pz,2.4)||soru.inCreek(px,pz,1))continue;
        park.push({x:px,z:pz,yaw:Math.atan2(-uz,ux)+(q<.17?Math.PI:0),color:palette[Math.floor(q*997)%palette.length]});
      }
      left-=L;
    }
  }
  // Çok fazlaysa eşit seyrelt
  const step=Math.max(1,park.length/cap),cars=[];for(let i=0;i<park.length;i+=step)cars.push(park[Math.floor(i)]);
  return {roads,cars};
}
