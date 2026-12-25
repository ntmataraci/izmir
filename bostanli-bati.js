// Bostanlı'nın batı yarısı: Mavişehir ucundan Bostanlı Deresi'ne sahil parkı, mahalle parkları, sahalar;
// ayrıca bütün Bostanlı'nın durakları ve sokak donatısı. Modeller bostanli-modeller.js'te.
import {MODELLER,IZ} from './bostanli-modeller.js';

export const SINIR_X=-2130; // buluşma çizgisi: doğusu bostanli-dogu.js

// Yerel eksende yazılmış modeli dünyaya yerleştirir (hepsi toplu çizilen put örneklerine döner).
export function modelci({put}){
  return (ad,x,z,ry=0,arg,y=.04)=>{
    const c=Math.cos(ry),s=Math.sin(ry),X=(a,b)=>x+c*a+s*b,Z=(a,b)=>z-s*a+c*b;
    MODELLER[ad]({
      box:(r,dx,dy,dz,w,h,d,ey=0,ex=0,ez=0)=>put('box',r,X(dx,dz),y+dy,Z(dx,dz),w,h,d,ex,ry+ey,ez),
      cyl:(r,dx,dy,dz,q,h,ex=0,ez=0)=>put('cyl',r,X(dx,dz),y+dy,Z(dx,dz),q,h,q,ex,ry,ez),
      cone:(r,dx,dy,dz,q,h)=>put('cone',r,X(dx,dz),y+dy,Z(dx,dz),q,h,q,0,ry,0),
      ball:(r,dx,dy,dz,a,b,d)=>put('sphere',r,X(dx,dz),y+dy,Z(dx,dz),a,b,d,0,ry,0),
    },arg);
  };
}

export function buildBati(ctx){
  const {B,put,box,cyl,tree,bench,hash,Builder,tiles,colorOf,mats,textSign,pip,area,segDist,lowPower,nearRoad,nearFoot,nearRail,onLand,insideBuilding,coastD}=ctx;
  const solids=[],kur=modelci(ctx);
  const bos=(x,z,r)=>ctx.free(x,z,r)&&!solids.some(([a,b,q])=>(x-a)**2+(z-b)**2<(q+r)**2);
  // Model koy: yer uygunsa engelini de yaz. kat: çevrede bırakılacak pay
  const koy=(ad,x,z,ry,arg,pay=.4)=>{const r=IZ[ad]||1.5;if(!bos(x,z,r+pay))return false;kur(ad,x,z,ry,arg);solids.push([x,z,r*.8]);return true};
  const renk=[0xf4efe2,0xc8322a,0x2c6fb0,0x2f8a5a,0xe0a526];

  // ------------------------------------------------ sahil şeridi: batıdan doğuya, denize bakan duraklar
  {
    const C=B.coast.filter(([x])=>x>-3460&&x<SINIR_X-190),sira=['bufe','sporAleti','cicekAdasi','oyunParki','pergola','satrancMasasi','cicekAdasi','kaykayRampasi','sporAleti','bisikletPark','pergola','tirmanmaKubbesi','cicekAdasi','ilanKulesi'];
    let n=0,left=20;
    for(let i=1;i<C.length;i++){
      const [ax,az]=C[i-1],[bx,bz]=C[i],L=Math.hypot(bx-ax,bz-az);if(L<.5||L>400)continue;
      const ux=(bx-ax)/L,uz=(bz-az)/L,nx=uz,nz=-ux,deniz=Math.atan2(-nx,-nz);
      for(;left<L;left+=lowPower?48:27){
        const px=ax+ux*left,pz=az+uz*left,ne=sira[n%sira.length];let oldu=false;
        for(const d of [16,21,27,12,34,42]){
          const x=px+nx*d,z=pz+nz*d;
          if(ne==='sporAleti'){
            if(!bos(x,z,4.4))continue;
            put('disk',0xb0563f,x,.05,z,4.6,.04,4.6);
            for(let j=0;j<3;j++){const a=deniz+j*2.094;koy('sporAleti'+(j+1),x+Math.sin(a)*2.7,z+Math.cos(a)*2.7,a,undefined,0)}
            oldu=true;
          }else if(ne==='bufe'){
            if(!(oldu=koy('bufe',x,z,deniz)))continue;
            for(let j=0;j<4;j++){const a=(j-1.5)*3.1,q=5.4+j%2*2.6;koy('kafeMasasi',x-nx*q+ux*a,z-nz*q+uz*a,j,renk[(n+j)%renk.length],-.2)}
          }else oldu=koy(ne,x,z,ne==='pergola'?deniz:deniz+(hash(n)-.5)*.5,n);
          if(oldu)break;
        }
        n++;
      }
      left-=L;
    }
  }

  // ------------------------------------------------ sahil çayırı: bisiklet yolu ile kıyı arasındaki geniş çimende
  // ağaç kümeleri, gölgesinde banklar, arada pergola ve çiçek adası
  {
    const yesil=B.areas.filter(a=>a.k==='green'&&Math.abs(area(a.p))>2500).map(a=>{const X=a.p.map(q=>q[0]),Z=a.p.map(q=>q[1]);return [a.p,Math.min(...X),Math.max(...X),Math.min(...Z),Math.max(...Z)]});
    const adim=lowPower?34:19;let n=0;
    for(let gx=ctx.sinir.x+20;gx<SINIR_X-20;gx+=adim)for(let gz=ctx.sinir.z+20;gz<340;gz+=adim){
      const h=hash(gx*.37+gz*.91),x=gx+(hash(gz+gx*1.7)-.5)*adim*.8,z=gz+(h-.5)*adim*.8;
      if(!yesil.some(([p,a,b,c,d])=>x>a&&x<b&&z>c&&z<d&&pip(x,z,p)))continue;
      const d=coastD(x,z);if(d<30||d>190)continue;
      n++;
      if(n%23===7){koy('pergola',x,z,h*6.28);continue}
      if(n%11===4){koy('cicekAdasi',x,z,h*6.28,n);continue}
      if(h>.72||!bos(x,z,2))continue; // aralıklı kalsın, çayır kapanmasın
      tree(x,z,5+hash(x)*3);solids.push([x,z,.45]);
      const a=h*41,bx=x+Math.sin(a)*2.6,bz=z+Math.cos(a)*2.6;
      if(n%4===0&&bos(bx,bz,1.2)){bench(bx,bz,a,0,false);solids.push([bx,bz,.9])}
    }
  }

  // ------------------------------------------------ mahalle parkları: her biri büyüklüğüne göre donanır
  for(const [ai,a] of B.areas.entries()){
    if(a.k!=='green')continue;
    const p=a.p,A=Math.abs(area(p)),cx=p.reduce((s,q)=>s+q[0],0)/p.length,cz=p.reduce((s,q)=>s+q[1],0)/p.length;
    if(cx>SINIR_X||cx<ctx.sinir.x||cz<ctx.sinir.z||A<350||coastD(cx,cz)<60)continue;
    let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const [x,z] of p){x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z)}
    const liste=['oyunParki','pergola','cicekAdasi','sporAleti1','sporAleti2','cicekAdasi','cesme','bilgiPanosu','satrancMasasi','cicekAdasi',...(A>9000?['kaykayRampasi','tirmanmaKubbesi','pergola','cicekAdasi','bufe']:[])].slice(0,Math.max(4,Math.min(lowPower?6:15,Math.floor(A/260))));
    for(const [j,ad] of liste.entries())for(let t=0;t<26;t++){
      const x=x0+hash(ai*5.1+j*17.3+t*2.7)*(x1-x0),z=z0+hash(ai*2.3+j*9.1+t*4.9)*(z1-z0),r=(IZ[ad]||1.5)+.6;
      if([0,1,2,3,4,5].some(q=>!pip(x+Math.cos(q*1.047)*r,z+Math.sin(q*1.047)*r,p)))continue;
      if(koy(ad,x,z,Math.round(hash(ai+j)*4)*Math.PI/2,ai+j))break;
    }
    for(let j=0,t=0;j<Math.min(lowPower?3:9,A/350)&&t<60;t++){
      const x=x0+hash(ai*7.7+t*3.1)*(x1-x0),z=z0+hash(ai*1.9+t*6.3)*(z1-z0);
      if(!pip(x,z,p)||!bos(x,z,1.3))continue;bench(x,z,hash(t+ai)*6.28,0,false);solids.push([x,z,.9]);j++;
    }
  }

  // ------------------------------------------------ sahalar: çizgi, kale, pota, tel örgü (bütün Bostanlı)
  {
    const cizgi=tiles(Builder),zemin=tiles(Builder),ak=colorOf(0xf3f3ee);
    for(const [i,a] of B.areas.entries()){
      const A=Math.abs(area(a.p));if(a.k!=='pitch'||A<220||A>9500)continue;
      let en=0,ux=1,uz=0;a.p.forEach((q,j)=>{const w=a.p[(j+1)%a.p.length],L=Math.hypot(w[0]-q[0],w[1]-q[1]);if(L>en){en=L;ux=(w[0]-q[0])/L;uz=(w[1]-q[1])/L}});
      let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const [x,z] of a.p){const u=x*ux+z*uz,v=-x*uz+z*ux;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
      if((u1-u0)*(v1-v0)>A*1.45||v1-v0<10)continue; // dikdörtgen değilse saha donatılmaz
      const W=(u,v)=>[u*ux-v*uz,u*uz+v*ux],um=(u0+u1)/2,vm=(v0+v1)/2,hu=(u1-u0)/2-1.2,hv=(v1-v0)/2-1.2,ry=Math.atan2(-uz,ux),basket=A<750;
      if(basket)zemin.flat([W(u0,v0),W(u1,v0),W(u1,v1),W(u0,v1)],.046,colorOf(i%2?0x3f6d8f:0xa4553d),4);
      const cz=(...p)=>cizgi.ribbon(p.map(([u,v])=>W(um+u,vm+v)),.1,.052,ak,4);
      cz([-hu,-hv],[hu,-hv]);cz([-hu,hv],[hu,hv]);cz([-hu,-hv],[-hu,hv]);cz([hu,-hv],[hu,hv]);cz([0,-hv],[0,hv]);
      const R=Math.min(hv*.4,basket?1.8:5),halka=[];for(let q=0;q<=20;q++)halka.push([Math.cos(q*.31416)*R,Math.sin(q*.31416)*R]);cz(...halka);
      for(const s of [-1,1]){
        const g=Math.min(hv*.55,basket?2.4:7);cz([s*hu,-g],[s*(hu-g*.9),-g],[s*(hu-g*.9),g],[s*hu,g]);
        if(basket){const [x,z]=W(um+s*(hu+.2),vm),[px,pz]=W(um+s*(hu-.8),vm),[hx,hz]=W(um+s*(hu-1.15),vm);cyl(0x4b555a,x,1.7,z,.08,3.4);box(0x4b555a,(x+px)/2,3.35,(z+pz)/2,1.1,.08,.08,ry);box(0xf2f2ee,px,3.35,pz,.05,1.05,1.8,ry);put('cyl',0xe8571f,hx,3.05,hz,.23,.03,.23);solids.push([x,z,.4])}
        else{const w=Math.min(3.66,hv*.5);for(const v of [-w,w]){const [x,z]=W(um+s*hu,vm+v);cyl(0xf4f4f0,x,1.1,z,.06,2.2);solids.push([x,z,.25])}const [x,z]=W(um+s*hu,vm),[bx,bz]=W(um+s*(hu+1),vm);box(0xf4f4f0,x,2.2,z,.12,.12,w*2+.12,ry);box(0xdfe5e6,bx,.9,bz,.03,1.8,w*2,ry,0,mats.glass)}
      }
      // Tel örgü: iki kapı aralığı açık kalır
      if(A>400&&!lowPower)for(const [p,q] of [[[u0,v0],[u1,v0]],[[u0,v1],[u1,v1]],[[u0,v0],[u0,v1]],[[u1,v0],[u1,v1]]]){
        const [ax,az]=W(...p),[bx,bz]=W(...q),L=Math.hypot(bx-ax,bz-az),n=Math.max(2,Math.round(L/3.2)),r2=Math.atan2(-(bz-az),bx-ax);
        for(let j=0;j<n;j++){
          const t=(j+.5)/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t;if(Math.abs(t-.5)<1.1/n*1.01||nearRoad(x,z,.2)||nearFoot(x,z,.2)||insideBuilding(x,z,.2))continue;
          cyl(0x3f6a55,ax+(bx-ax)*j/n,1.6,az+(bz-az)*j/n,.04,3.2);for(const h of [.15,1.6,3.15])box(0x3f6a55,x,h,z,L/n,.04,.04,r2);
          box(0x3f6a55,x,1.65,z,L/n,3,.012,r2,0,tel(ctx));for(const d of [-.33,0,.33])solids.push([x+(bx-ax)/n*d,z+(bz-az)/n*d,.5]);
        }
      }
    }
    zemin.mesh(mats.plain,{cast:false});cizgi.mesh(mats.plain,{cast:false});
  }

  // ------------------------------------------------ duraklar ve sokak donatısı (bütün Bostanlı)
  // En yakın yolun kenarına, yola bakacak biçimde
  const kenar=(x,z,secim)=>{let b=null;for(const r of B.roads)if(secim(r))for(let i=1;i<r.p.length;i++){const q=r.p[i-1],w=r.p[i];if(Math.abs(q[0]-x)>150||Math.abs(q[1]-z)>150)continue;const d=segDist(x,z,q[0],q[1],w[0],w[1]);if(!b||d[0]<b.d)b={d:d[0],x:d[1],z:d[2],r}}if(!b||b.d>18||b.d<.05)return null;return {...b,nx:(x-b.x)/b.d,nz:(z-b.z)/b.d}};
  const tasit=r=>/^(trunk|primary|secondary|tertiary|residential|unclassified)$/.test(r.k);
  let durak=0;
  for(const [x,z,ad] of B.points.stops){
    const e=kenar(x,z,tasit);if(!e)continue;
    for(const d of [2.1,2.8,3.6]){
      const px=e.x+e.nx*(e.r.w/2+d),pz=e.z+e.nz*(e.r.w/2+d);
      if(insideBuilding(px,pz,1.2)||nearRoad(px,pz,.75)||nearRail(px,pz,2.4)||!onLand(px,pz))continue;
      const ry=Math.atan2(-e.nx,-e.nz);kur('otobusDuragi',px,pz,ry,undefined,.1);solids.push([px+e.nx*.4,pz+e.nz*.4,.9]);durak++;
      if(ad)textSign(ad,px-e.nx*.72,2.62,pz-e.nz*.72,2.6,.3,ry,'#1f6f8a','#ffffff');
      break;
    }
  }
  const tramAd=new Set();
  for(const [x,z,ad] of B.points.tramStops){
    let b=null;for(const r of B.rails)for(let i=1;i<r.p.length;i++){const q=r.p[i-1],w=r.p[i];if(Math.abs(q[0]-x)>300)continue;const d=segDist(x,z,q[0],q[1],w[0],w[1]);if(!b||d[0]<b[0])b=[...d,Math.atan2(-(w[1]-q[1]),w[0]-q[0]),r]}
    if(!b||b[0]>12)continue;
    for(const s of [1,-1]){
      const ry=b[3]+(s>0?0:Math.PI),nx=Math.sin(ry),nz=Math.cos(ry),px=b[1]-nx*3.15,pz=b[2]-nz*3.15;
      if([-5,0,5].some(d=>{const u=px+Math.cos(ry)*d,v=pz-Math.sin(ry)*d;return nearRail(u,v,2.3)||nearRoad(u,v,.7)||insideBuilding(u,v,1)||!onLand(u,v)}))continue;
      kur('tramDuragi',px,pz,ry,undefined,.06);for(const d of [-4,0,4])solids.push([px+Math.cos(ry)*d-nx*.7,pz-Math.sin(ry)*d-nz*.7,.5]);
      textSign((ad||'Tramvay').toLocaleUpperCase('tr-TR'),px+nx*1.02,2.98,pz+nz*1.02,3.6,.4,ry,'#1b8f8c','#ffffff');tramAd.add(ad);break;
    }
  }
  for(const [x,z] of B.points.bikes)for(let t=0;t<10;t++)if(koy('bisikletPark',x+(hash(t)-.5)*t*3,z+(hash(t+9)-.5)*t*3,hash(x)*6.28))break;
  // Çöp konteyneri, telekom dolabı, park etmiş motor: kaldırımın yola yakın kenarında
  let n=0;
  for(const q of B.kaldirim){
    if(!q.car||q.w<1.6)continue;
    let left=16+hash(n++)*40;
    for(let i=1;i<q.pts.length;i++){
      const [ax,az]=q.pts[i-1],[bx,bz]=q.pts[i],L=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/L,uz=(bz-az)/L;
      for(;left<L;left+=lowPower?190:82){
        const h=hash(ax*.3+az+left),ad=h<.34?'copKonteyneri':h<.52?'telefonDolabi':h<.94?'parkEtmisMotor':'ilanKulesi',o=q.edge+q.sg*Math.min(.75,q.w*.42),x=ax+ux*left-uz*o,z=az+uz*left+ux*o;
        if(nearRoad(x,z,.12)||nearRail(x,z,2.4)||insideBuilding(x,z,.7)||!onLand(x,z)||solids.some(([a,b,r])=>(a-x)**2+(b-z)**2<(r+1.2)**2))continue;
        const ry=Math.atan2(uz*q.sg,-ux*q.sg);kur(ad,x,z,ad==='parkEtmisMotor'?ry+.35:ry,[0xc8322a,0x20262a,0xf1f1ec,0x2c6fb0][Math.floor(h*97)%4],.11);solids.push([x,z,.55]);
      }
      left-=L;
    }
  }
  // ------------------------------------------------ apartman bahçeleri: binaların arasındaki boşluklara çim, ağaç ve çalı
  let bahce=0;
  {
    const cim=tiles(Builder),ton=[0xffffff,0xe9efdc,0xf4f0d8].map(colorOf),adim=lowPower?22:12.5,cal=[0x557a3c,0x6b8b45,0x47693a];
    const parkta=B.areas.map(a=>{let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const [x,z] of a.p){x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z)}return [x0,z0,x1,z1,a.p]});
    const G=60,ag=new Map();for(const q of parkta)for(let i=Math.floor(q[0]/G);i<=Math.floor(q[2]/G);i++)for(let j=Math.floor(q[1]/G);j<=Math.floor(q[3]/G);j++){const k=i+','+j;ag.has(k)?ag.get(k).push(q):ag.set(k,[q])}
    for(let gx=ctx.sinir.x+6;gx<B.x0-6;gx+=adim)for(let gz=ctx.sinir.z+6;gz<470;gz+=adim){
      const h=hash(gx*.31+gz*.77),x=gx+(h-.5)*7,z=gz+(hash(gx-gz*.41)-.5)*7;
      if(!onLand(x,z)||nearRoad(x,z,5.2)||nearFoot(x,z,3.4)||nearRail(x,z,6)||ctx.inCreek(x,z,4)||coastD(x,z)<26)continue;
      if((ag.get(Math.floor(x/G)+','+Math.floor(z/G))||[]).some(q=>x>q[0]-4&&x<q[2]+4&&z>q[1]-4&&z<q[3]+4&&pip(x,z,q[4])))continue;
      const r=[4.6,3.4,2.4].find(r=>!insideBuilding(x,z,r+.3)&&!solids.some(([a,b,q])=>Math.abs(a-x)<8&&(a-x)**2+(b-z)**2<(q+r)**2));
      if(!r)continue;
      cim.disc(x,z,r,.034,ton[bahce%3],4,9);bahce++;
      if(h<.62){tree(x,z,r>4?5.4+h*2.4:4.2+h);solids.push([x,z,.45])}
      for(let j=0,n=1+Math.floor(h*4);j<n;j++){const a=h*40+j*2.3,d=r*.72;put('ico',cal[j%3],x+Math.cos(a)*d,.36,z+Math.sin(a)*d,.62+h*.3,.5,.6,0,a,0)}
    }
    cim.mesh(mats.grass,{cast:false});
  }
  return {solids,durak,tram:tramAd.size,bahce};
}

// Yarı saydam tel örgü dokusu (tek malzeme)
let telMat=null;
function tel({T}){
  if(telMat)return telMat;
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.strokeStyle='#4d7a63';g.lineWidth=2.4;
  for(let i=-64;i<=64;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+64,64);g.moveTo(i+64,0);g.lineTo(i,64);g.stroke()}
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(9,9);map.colorSpace=T.SRGBColorSpace;
  return telMat=new T.MeshStandardMaterial({map,transparent:true,alphaTest:.3,side:T.DoubleSide,roughness:.9});
}
