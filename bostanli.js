import {boatyard} from './kayik.js';
import * as T from './vendor/three.module.min.js';
import {BOSTANLI as B} from './data/bostanli_osm.js';

// Karşıyaka sahilinin batısı: Aksoy'dan Girne'ye (Uçan Yunuslar) ve Bostanlı İskelesi ile Barınağı'na.
// Kıyı, binalar, sokaklar ve parklar OSM'den (tools/bostanli_hazirla.py); Karşıyaka ile aynı çerçeve
// (dünya x doğu, z güney, orijin Karşıyaka İskelesi). İçerideki binalar yalnız görünüm içindir;
// yürüyüş kıyı şeridinde (sahil parkı, gezinti yolu, iskeleler) serbesttir.

export const X0=B.x0;
const smooth=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)};
const hash=n=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x)};
function pip(x,z,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const xi=p[i][0],zi=p[i][1],xj=p[j][0],zj=p[j][1];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
function area(p){let a=0;for(let i=0;i<p.length;i++){const [x1,z1]=p[i],[x2,z2]=p[(i+1)%p.length];a+=x1*z2-x2*z1}return a/2}
function segDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz;let t=L?((px-ax)*dx+(pz-az)*dz)/L:0;t=Math.max(0,Math.min(1,t));return [Math.hypot(px-ax-t*dx,pz-az-t*dz),ax+t*dx,az+t*dz]}

// Gerçek kıyı (batıdan doğuya, kara solda). X0'ın doğusu Karşıyaka'nın Aksoy kıyısına eklenir.
const COAST=B.coast;
let cut=COAST.findIndex(p=>p[0]>X0);
const [ca,cb]=[COAST[cut-1],COAST[cut]],zc=ca[1]+(X0-ca[0])/(cb[0]-ca[0])*(cb[1]-ca[1]);
export const AKSOY_COAST=[[X0,zc],...COAST.slice(cut)];       // world.js'teki el yapımı uzatmanın yerine
const WEST=[...COAST.slice(0,cut),[X0,zc]];                  // bu modülün kıyısı
const FAR=6000;
const ground=[...WEST,[X0,-FAR],[-FAR,-FAR]];
let gx0=Infinity,gz0=Infinity,gx1=-Infinity,gz1=-Infinity;
for(const [x,z] of WEST){gx0=Math.min(gx0,x);gz0=Math.min(gz0,z);gx1=Math.max(gx1,x);gz1=Math.max(gz1,z)}
export const onBostanliLand=(x,z)=>x<=X0&&(z<gz0||pip(x,z,ground));

// Kıyı parçaları için kova (yakınlık sorgusu): 40 m hücre.
const SEG=[],CELL=40,bucket=new Map(),bkey=(i,j)=>i*100003+j;
for(let i=0;i<WEST.length-1;i++){
  const [ax,az]=WEST[i],[bx,bz]=WEST[i+1];if(ax<-4200&&bx<-4200)continue;
  const id=SEG.push([ax,az,bx,bz])-1;
  for(let a=Math.floor(Math.min(ax,bx)/CELL)-1;a<=Math.floor(Math.max(ax,bx)/CELL)+1;a++)for(let b=Math.floor(Math.min(az,bz)/CELL)-1;b<=Math.floor(Math.max(az,bz)/CELL)+1;b++){
    const k=bkey(a,b);if(!bucket.has(k))bucket.set(k,[]);bucket.get(k).push(id);
  }
}
function nearCoast(x,z,reach=80){
  let best=[Infinity,0,0];const r=Math.ceil(reach/CELL),i0=Math.floor(x/CELL),j0=Math.floor(z/CELL),seen=new Set();
  for(let a=i0-r;a<=i0+r;a++)for(let b=j0-r;b<=j0+r;b++)for(const id of bucket.get(bkey(a,b))||[]){
    if(seen.has(id))continue;seen.add(id);
    const s=SEG[id],d=segDist(x,z,s[0],s[1],s[2],s[3]);if(d[0]<best[0])best=d;
  }
  return best;
}

export function buildBostanli({scene,Builder,colorOf,put,box,palm,tree,bench,lamp,textSign,mats,lowPower=false}){
  const {facade,plain,roof,tile,ground:groundMat,paving,asphalt,stone,grass,bike}=mats;
  const white=colorOf(0xffffff);
  const marks=B.marks;
  const yard=boatyard(scene,textSign);
  const moorings=[[-2050,-1988,235,336],[-1930,-1896,284,332],[-1886,-1820,180,292]];
  const atDock=(x,z,pad=0)=>moorings.some(([a,b,c,d])=>x>a-pad&&x<b+pad&&z>c-pad&&z<d+pad);

  // ------------------------------------------------ zemin, rıhtım ve kayalar
  {
    const g=new Builder();g.flat(ground,0,colorOf(0xf4f1ea),4);g.mesh(groundMat,{cast:false});
    const q=new Builder(),qc=colorOf(0x9b968a);
    for(let i=0;i<WEST.length-1;i++){const [ax,az]=WEST[i],[bx,bz]=WEST[i+1];q.wall(ax,az,bx,bz,-2.2,.08,0,Math.hypot(bx-ax,bz-az)/4,0,.5,qc)}
    q.ribbon(WEST.filter(p=>p[0]>-4400),1.35,.11,colorOf(0xd6cfc0),4,4,-.35);q.mesh(stone,{cast:false});
  }
  const harbourZones=[];
  if(marks.marina){let x=0,z=0;for(const p of marks.marina){x+=p[0];z+=p[1]}harbourZones.push([x/marks.marina.length,z/marks.marina.length,190])}
  if(marks.ferry){let x=0,z=0;for(const p of marks.ferry){x+=p[0];z+=p[1]}harbourZones.push([x/marks.ferry.length,z/marks.ferry.length,95])}
  const inHarbour=(x,z)=>harbourZones.some(([cx,cz,r])=>Math.hypot(x-cx,z-cz)<r);
  {
    const rockColors=[0x8b867b,0x78746a,0x999286,0x69665e];
    for(let i=0;i<WEST.length-1;i++){
      const [ax,az]=WEST[i],[bx,bz]=WEST[i+1],L=Math.hypot(bx-ax,bz-az);
      if(L<4||ax<-3600||inHarbour(ax,az))continue;
      const ux=(bx-ax)/L,uz=(bz-az)/L,nx=-uz,nz=ux;
      for(let s=1.5;s<L-1;s+=(lowPower?4.4:2.8)+hash(i*19+s)*1.4){
        const rx=ax+ux*s+nx*(1.05+hash(s*7+i)*.9),rz=az+uz*s+nz*(1.05+hash(s*7+i)*.9),r=.65+hash(i*31+s)*.75;
        if(atDock(rx,rz,4))continue;
        put('ico',rockColors[Math.floor(hash(s+i*11)*4)],rx,-.26,rz,r*1.3,r*.62,r*1.15,hash(s)*.6,hash(i+s)*3.1,0);
      }
    }
  }

  // ------------------------------------------------ parklar, meydanlar, dere
  const ab={green:new Builder(),pitch:new Builder(),square:new Builder()};
  for(const a of B.areas){
    const p=area(a.p)>0?a.p:a.p.slice().reverse();
    ab[a.k].flat(p,a.k==='green'?.035:a.k==='pitch'?.04:.03,a.k==='pitch'?colorOf(0x7fae68):a.k==='square'?colorOf(0xe2dccf):white,4);
  }
  ab.green.mesh(grass,{cast:false});ab.pitch.mesh(grass,{cast:false});ab.square.mesh(paving,{cast:false});
  {
    const wb=new Builder();
    for(const w of B.water){wb.ribbon(w.p,w.w,.02,colorOf(0x41707c),6);wb.ribbon(w.p,w.w+1.6,.015,colorOf(0x8d8a80),6)}
    wb.mesh(plain,{cast:false});
  }

  // ------------------------------------------------ sokaklar
  {
    const car=new Builder(),foot=new Builder(),cyc=new Builder();
    const order={footway:0,path:0,steps:0,cycleway:1,service:2,pedestrian:3,living_street:3,residential:4,unclassified:4,tertiary:5,tertiary_link:5,secondary:6,secondary_link:6,primary:7,primary_link:7,trunk:8,motorway:9};
    const W={motorway:16,trunk:14,primary:12,primary_link:7,secondary:10,secondary_link:6,tertiary:8,tertiary_link:6,residential:6,unclassified:6,living_street:4.5,pedestrian:5,service:3.5,footway:2.4,path:2,cycleway:2.2,steps:2.6};
    for(const r of [...B.roads].sort((a,b)=>(order[a.k]??0)-(order[b.k]??0))){
      const y=.045+(order[r.k]??0)*.003,w=W[r.k]||4;
      if(r.k==='cycleway')cyc.ribbon(r.p,w,y,white,4,2);
      else if(['footway','path','steps','pedestrian'].includes(r.k))foot.ribbon(r.p,w,y,colorOf(0xe3dccd),4,4);
      else car.ribbon(r.p,w,y,colorOf(0xd8d8d8),8);
    }
    car.mesh(asphalt,{cast:false});foot.mesh(paving,{cast:false});cyc.mesh(bike||paving,{cast:false});
  }

  // ------------------------------------------------ binalar (yalnız görünüm; içeri girilmez)
  const facB=facade.map(()=>new Builder()),plainB=new Builder(),roofB=new Builder(),tileB=new Builder(),glassB=new Builder();
  const PAL=[0xf1ece1,0xe9dfcc,0xf3e6c8,0xdcd2c0,0xeadbc0,0xd9cbb4,0xf0e8dc,0xe4d2b0,0xcfd6d6,0xe8d6c8];
  const blocks=[],bcell=new Map(),BC=24;
  for(const [bi,b] of B.buildings.entries()){
    let poly=b.p;
    const cx=poly.reduce((s,p)=>s+p[0],0)/poly.length,cz=poly.reduce((s,p)=>s+p[1],0)/poly.length;
    const coastD=nearCoast(cx,cz,120)[0];
    if(lowPower&&coastD>400&&hash(bi)<.4)continue;
    if(area(poly)>0)poly=poly.slice().reverse();
    const A=Math.abs(area(poly)),r1=hash(bi*1.7+3),r2=hash(bi*3.1+9),r3=hash(bi*.37+17);
    const mosque=b.t==='mosque',ferry=b.t==='ferry',kiosk=b.t==='kiosk';
    let levels=b.l??(A<50?1+Math.floor(r1*2):A<140?3+Math.floor(r1*3):A<500?5+Math.floor(r1*3):5+Math.floor(r1*5));
    if(mosque)levels=2;if(ferry)levels=2;if(kiosk)levels=1;
    const top=levels*3.05,floors=levels;
    const style=r3<.45?0:r3<.8?2:r3<.93?1:3,col=colorOf(ferry?0xf4f6f6:mosque?0xece6da:PAL[Math.floor(r2*PAL.length)]);
    const rowOff=Math.floor(r1*4),colOff=Math.floor(r2*4);
    const pitched=!mosque&&!ferry&&levels<=2&&A<220&&r2<.6;
    for(let i=0;i<poly.length;i++){
      const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%poly.length],len=Math.hypot(bx-ax,bz-az),nb=len>=2.4?Math.max(1,Math.round(len/3.4)):0;
      if(ferry){
        plainB.wall(ax,az,bx,bz,.08,.7,0,1,0,1,colorOf(0x7d8388));glassB.wall(ax,az,bx,bz,.7,top-.6,0,1,0,1,colorOf(0x4d5f66));plainB.wall(ax,az,bx,bz,top-.6,top,0,1,0,1,col);
        // Alüminyum kayıtlar: 2.6 m'de bir dikme, kat hizasında yatay kuşak
        const ry=Math.atan2(-(bz-az),bx-ax),n=Math.max(1,Math.round(len/2.6));
        for(let k=0;k<=n;k++){const t=k/n;put('box',0xe8eaea,ax+(bx-ax)*t,(top-.6+.7)/2,az+(bz-az)*t,.14,top-1.3,.14,0,ry,0)}
        put('box',0xe8eaea,(ax+bx)/2,3.05,(az+bz)/2,len,.22,.16,0,ry,0);
      }
      else if(mosque)plainB.wall(ax,az,bx,bz,0,top,0,1,0,1,col);
      else facB[style].wall(ax,az,bx,bz,-.5,top,nb?colOff/4:.01,nb?(colOff+nb)/4:.05,rowOff/4,(rowOff+floors)/4,col);
      if(!pitched&&!mosque&&!lowPower&&coastD<350)plainB.wall(ax,az,bx,bz,top,top+.8,0,1,0,1,col);
    }
    if(pitched){
      const apex=top+Math.min(.3*Math.sqrt(A),3.2),rc=colorOf([0xffffff,0xf0e0d6,0xe6cfc2][Math.floor(r3*3)]);
      for(let i=0;i<poly.length;i++){const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%poly.length];tileB.tri3([ax,top,az],[bx,top,bz],[cx,apex,cz],rc,4)}
    }else roofB.flat(poly,top+.02,colorOf(ferry?0xf2f2ee:0xd6d2ca));
    if(mosque){
      const r=Math.min(Math.sqrt(A)*.33,7.5);
      put('sphere',0x8c9aa0,cx,top,cz,r,r*.82,r);
      const [mx,mz]=poly[0];
      put('cyl',0xf2efe6,mx,(top+22)/2,mz,1.05,top+22,1.05);put('cone',0x8c9aa0,mx,top+24,mz,1.15,4,1.15);put('cyl',0xe9e4d7,mx,top+15,mz,1.55,.6,1.55);
    }
    if(ferry){
      // Beyaz saçak
      {const ex=poly.map(([x,z])=>{const dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz)||1;return [x+dx/d*2.2,z+dz/d*2.2]});
        roofB.flat(ex,top+.85,colorOf(0xf6f6f2));plainB.flat(ex.slice().reverse(),top+.3,colorOf(0xdedcd6));
        for(let k=0;k<ex.length;k++){const [ax,az]=ex[k],[bx,bz]=ex[(k+1)%ex.length];plainB.wall(ax,az,bx,bz,top+.3,top+.85,0,1,0,1,colorOf(0xf6f6f2))}}
      // Tabelalar çatı ortasında, uzun eksene dik iki yüze bakar
      let L0=0,lx=1,lz=0;for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L>L0){L0=L;lx=(b[0]-a[0])/L;lz=(b[1]-a[1])/L}}
      const snx=-lz,snz=lx,ry=Math.atan2(snx,snz);
      textSign('BOSTANLI',cx+snx*.06,top+1.5,cz+snz*.06,7,1.2,ry,'#1f4f7a','#ffffff');
      textSign('BOSTANLI',cx-snx*.06,top+1.5,cz-snz*.06,7,1.2,ry+Math.PI,'#1f4f7a','#ffffff');
      put('box',0xdddddd,cx,top+.7,cz,.15,1,.15);
    }
    const id=blocks.push(poly)-1;
    let bx0=Infinity,bz0=Infinity,bx1=-Infinity,bz1=-Infinity;
    for(const [x,z] of poly){bx0=Math.min(bx0,x);bz0=Math.min(bz0,z);bx1=Math.max(bx1,x);bz1=Math.max(bz1,z)}
    for(let i=Math.floor(bx0/BC);i<=Math.floor(bx1/BC);i++)for(let j=Math.floor(bz0/BC);j<=Math.floor(bz1/BC);j++){const k=bkey(i,j);if(!bcell.has(k))bcell.set(k,[]);bcell.get(k).push(id)}
  }
  facB.forEach((b,i)=>b.mesh(facade[i]));plainB.mesh(plain);roofB.mesh(roof,{cast:false});tileB.mesh(tile);
  glassB.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.12,metalness:.35,transparent:true,opacity:.78}),{cast:false});
  function insideBuilding(x,z,pad=.35){
    for(const id of bcell.get(bkey(Math.floor(x/BC),Math.floor(z/BC)))||[]){
      const p=blocks[id];if(pip(x,z,p))return true;
      for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];if(segDist(x,z,p[i][0],p[i][1],q[0],q[1])[0]<pad)return true}
    }
    return false;
  }

  // ------------------------------------------------ uzak doku: veri kutusunun dışı (Mavişehir, Çiğli, yamaçlar)
  {
    let s=17;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
    const step=lowPower?90:64;
    for(let gx=-5600;gx<=X0-40;gx+=step)for(let gz=-4200;gz<=300;gz+=step){
      const x=gx+(rnd()-.5)*20,z=gz+(rnd()-.5)*20;
      if(x>-3480&&z>B.north)continue;
      if(!onBostanliLand(x,z)||rnd()<.15||nearCoast(x,z,40)[0]<30)continue;
      const h=8+rnd()*22*(1-smooth(-5600,-3600,-x)*.4);
      box([0xe3ddd0,0xd9d2c3,0xe8e1d2,0xcfc8ba][Math.floor(rnd()*4)],x,h/2,z,22+rnd()*16,h,20+rnd()*14);
    }
  }

  // ------------------------------------------------ sahil: palmiyeler, ağaçlar, banklar, lambalar
  const solids=[];
  {
    for(const [x,z] of B.trees)if(!insideBuilding(x,z,1.2))tree(x,z,5+hash(x*3)*3);
    // Park ağaçları: yeşil alanlarda seyrek.
    let budget=lowPower?260:700;
    for(const [ai,a] of B.areas.entries()){
      if(a.k!=='green'||budget<=0)continue;
      const A=Math.abs(area(a.p)),n=Math.min(40,Math.floor(A/(lowPower?900:420)));
      let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;for(const [x,z] of a.p){x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z)}
      for(let k=0,tries=0;k<n&&tries<n*4&&budget>0;tries++){
        const x=x0+hash(ai*7.3+tries*1.1)*(x1-x0),z=z0+hash(ai*3.9+tries*2.7)*(z1-z0);
        if(!pip(x,z,a.p)||insideBuilding(x,z,2))continue;
        tree(x,z,4.5+hash(x+z)*3.5);k++;budget--;
      }
    }
    // Gezinti yolu: kıyıdan 7 m içeride palmiyeler, 3.5 m içeride banklar, 11 m'de lambalar.
    let acc=0;
    for(let i=0;i<WEST.length-1;i++){
      const [ax,az]=WEST[i],[bx,bz]=WEST[i+1],L=Math.hypot(bx-ax,bz-az);
      if(ax<-3400||L<.5){acc+=L;continue}
      const ux=(bx-ax)/L,uz=(bz-az)/L,nx=uz,nz=-ux;   // kara yönü (kıyının solu)
      for(let s=(18-acc%18)%18;s<L;s+=18){
        const px=ax+ux*s,pz=az+uz*s;
        if(inHarbour(px,pz))continue;
        const k=Math.floor((acc+s)/18);
        const at=(d)=>{const x=px+nx*d,z=pz+nz*d;return onBostanliLand(x,z)&&nearCoast(x,z,30)[0]>d-1.5&&!insideBuilding(x,z,2)?[x,z]:null};
        const p=at(7.5);if(p&&k%2===0){palm(p[0],p[1],8+hash(k)*3);solids.push([p[0],p[1],.6])}
        const b=at(3.6);if(b&&k%3===1){bench(b[0],b[1],Math.atan2(-nx,-nz),0,true)}
        const l=at(11);if(l&&k%3===2&&!lowPower){lamp(l[0],l[1],5.5);solids.push([l[0],l[1],.3])}
      }
      acc+=L;
    }
  }

  // ------------------------------------------------ Uçan Yunuslar Heykeli (Girne sahili)
  if(marks.dolphins){
    const [x,z]=marks.dolphins;
    put('cyl',0xd8d2c4,x,.28,z,4.6,.56,4.6);put('cyl',0x5d98ad,x,.57,z,4.15,.04,4.15);
    put('cone',0xe9edef,x,3.1,z,.75,5.2,.75);put('cyl',0xe9edef,x,.9,z,1.2,.7,1.2);
    const fish=0x7fa1b6,belly=0xdfe6e9;
    for(let k=0;k<4;k++){
      const ry=k*Math.PI/2+.4,rz=.55+.25*(k%2),r=2.1,y=2.2+k*1.05;
      const cx=x+Math.cos(ry+Math.PI/2)*r,cz=z-Math.sin(ry+Math.PI/2)*r;
      const f=[Math.cos(rz)*Math.cos(ry),Math.sin(rz),-Math.cos(rz)*Math.sin(ry)],u=[-Math.sin(rz)*Math.cos(ry),Math.cos(rz),Math.sin(rz)*Math.sin(ry)];
      put('sphere',fish,cx,y,cz,1.45,.42,.46,0,ry,rz);
      put('sphere',belly,cx-u[0]*.12,y-u[1]*.12,cz-u[2]*.12,1.3,.3,.4,0,ry,rz);
      put('sphere',fish,cx+f[0]*1.45,y+f[1]*1.45,cz+f[2]*1.45,.45,.14,.16,0,ry,rz);           // burun
      put('cone',fish,cx+u[0]*.42,y+u[1]*.42,cz+u[2]*.42,.12,.5,.3,0,ry,rz-.5);              // sırt yüzgeci
      put('box',fish,cx-f[0]*1.5,y-f[1]*1.5,cz-f[2]*1.5,.18,.06,.95,0,ry,rz);                // kuyruk
    }
    textSign('Uçan Yunuslar',x,.85,z+4.75,2.6,.34,0,'#efe6d2','#2f5568');
    solids.push([x,z,4.8]);
  }

  // Sivri baslı tekne gövdesi: govde kutusu + yatay koni pruva + guverte
  const hull=(c,x,y,z,len,beam,hd,deck=0xf2f0ea,h=.9)=>{const fx=Math.cos(hd),fz=-Math.sin(hd),body=len*.72,bow=len*.28;
    put('box',c,x-fx*bow/2,y,z-fz*bow/2,body,h,beam,0,hd,0);
    put('cone',c,x+fx*body/2,y,z+fz*body/2,h/2,bow,beam/2,0,hd,-Math.PI/2);
    put('box',deck,x-fx*bow/2,y+h/2+.03,z-fz*bow/2,body*.96,.06,beam*.9,0,hd,0)};

  // ------------------------------------------------ KSK Yelken Kulübü: çekek alanı, tekneler, iskele, yelkenliler
  if(marks.club){
    const p=marks.club;let cx=0,cz=0;for(const q of p){cx+=q[0];cz+=q[1]}cx/=p.length;cz/=p.length;
    const pad=new Builder();pad.flat(area(p)>0?p:p.slice().reverse(),.06,colorOf(0xcfcac0),4);pad.mesh(stone,{cast:false});
    const [,sx,sz]=nearCoast(cx,cz,200),seaX=sx-cx,seaZ=sz-cz,sl=Math.hypot(seaX,seaZ)||1,nx=seaX/sl,nz=seaZ/sl,tx=-nz,tz=nx;
    const heading=Math.atan2(-nz,nx);   // yerel x denize
    // Römorklarda Optimist ve Laser'ler
    let n=0;
    for(let a=-24;a<=24;a+=3.2)for(let b=-14;b<=10;b+=4.2){
      const x=cx+tx*a+nx*b,z=cz+tz*a+nz*b;
      if(!pip(x,z,p)||hash(a*3+b)<.25)continue;
      const hue=[0xf7f7f4,0xf7f7f4,0xe9402f,0x2f6fb4,0xf2c230][Math.floor(hash(a+b*7)*5)];
      put('box',0x555b5e,x,.35,z,2.2,.08,.9,0,heading,0);
      hull(hue,x,.52,z,2.6,1.1,heading,0xf4f4f0,.3);
      put('cyl',0xd9d9d6,x+nx*.4,2.6,z+nz*.4,.04,4.2,.04);
      n++;
    }
    // Bayraklar ve tabela
    for(let k=0;k<3;k++){const x=cx-nx*12+tx*(k-1)*5,z=cz-nz*12+tz*(k-1)*5;put('cyl',0xeeeeee,x,4,z,.06,8,.06);box(k===1?0xd8232a:0x1d7a3a,x+tx*.7,7.4,z+tz*.7,1.4,.9,.03,Math.atan2(-tz,tx))}
    {const x=cx-nx*14,z=cz-nz*14;textSign('KARŞIYAKA SPOR KULÜBÜ · YELKEN',x,2.4,z,6,.8,Math.atan2(-nx,-nz),'#1d7a3a','#ffffff');put('box',0xeeeeee,x,1.2,z,.12,2.4,.12)}
    // Yüzer iskele ve bağlı yelkenliler
    const pier0=[cx+nx*26,cz+nz*26];
    for(let k=0;k<8;k++){const x=pier0[0]+tx*(k*4-14),z=pier0[1]+tz*(k*4-14);put('box',0xc9b79a,x,-.32,z,4,.25,2.2,0,Math.atan2(-tz,tx),0)}
    for(let k=0;k<6;k++){
      const x=pier0[0]+tx*(k*5.5-13.75)+nx*5.5,z=pier0[1]+tz*(k*5.5-13.75)+nz*5.5;
      hull(0xf6f6f2,x,-.25,z,8.4,2.8,heading,0xd9c9a8);put('box',0xe8e8e2,x-nx*.4,.45,z-nz*.4,2.4,.6,1.4,0,heading,0);
      put('cyl',0xdddddd,x,5.2,z,.06,10.5,.06);
    }
  }

  // ------------------------------------------------ Bostanlı Barınağı: yüzer iskeleler ve tekneler
  if(marks.marina){
    const m=marks.marina;
    let best=0,ex=1,ez=0;for(let i=0;i<m.length;i++){const a=m[i],b=m[(i+1)%m.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L>best){best=L;ex=(b[0]-a[0])/L;ez=(b[1]-a[1])/L}}
    const nx=-ez,nz=ex;let cx=0,cz=0;for(const q of m){cx+=q[0];cz+=q[1]}cx/=m.length;cz/=m.length;
    const water=(x,z)=>pip(x,z,m)&&!onBostanliLand(x,z)&&nearCoast(x,z,20)[0]>5;
    const hulls=[0xf6f6f2,0xf6f6f2,0xf6f6f2,0x2c5e8f,0xc23b2c,0x2f7a5a,0xe9d8a6];
    let boats=0;const cap=lowPower?70:220;
    for(let row=-160;row<=160&&boats<cap;row+=24){
      // Her sırada bir yüzer iskele (sıra yönü: uzun kenar), iki yanında baş bağlı tekneler.
      let run=[];
      const flush=()=>{if(run.length>2){for(const [x,z] of run)put('box',0xbfae93,x,-.35,z,2.2,.22,1.8,0,Math.atan2(-ez,ex),0)}run=[]};
      for(let s=-200;s<=200;s+=2){
        const x=cx+ex*s+nx*row,z=cz+ez*s+nz*row;
        if(water(x,z))run.push([x,z]);else flush();
        if(water(x,z)&&Math.abs(s%4)<.01&&boats<cap){
          for(const side of [-1,1]){
            const len=4.5+hash(s+row*3+side)*5.5,off=len/2+1.3,bx=x+nx*side*off,bz=z+nz*side*off;if(!water(bx,bz)||hash(s*.7+row+side)<.12)continue;
            const c=hulls[Math.floor(hash(s*1.3+row+side*5)*hulls.length)],hd=Math.atan2(-nz,nx);
            hull(c,bx,-.3,bz,len,len*.33,hd+(side>0?0:Math.PI));
            put('box',0xf2f0ea,bx-nx*side*.4,.35,bz-nz*side*.4,len*.35,.6,len*.2,0,hd,0);
            if(hash(s+row+side*9)<.4)put('cyl',0xdddddd,bx,len*.75,bz,.05,len*1.5,.05);
            boats++;
          }
        }
      }
      flush();
    }
  }

  let ferryAt=null;
  // ------------------------------------------------ Vapur: Bostanlı İskelesi'ne yanaşmış şehir hattı vapuru
  if(marks.terminals?.length){
    const [x,z]=marks.terminals.reduce((a,b)=>b[1]>a[1]?b:a);
    // Kıyı teğeti: en yakın kıyı parçasının yönü
    let best=null;for(const s of SEG){const d=segDist(x,z,s[0],s[1],s[2],s[3])[0];if(!best||d<best[0])best=[d,s]}
    const s=best[1],L=Math.hypot(s[2]-s[0],s[3]-s[1]),ux=(s[2]-s[0])/L,uz=(s[3]-s[1])/L,nx=-uz,nz=ux;
    const fx=x+nx*9,fz=z+nz*9,hd=Math.atan2(-uz,ux);
    ferryAt=[fx,fz];
    // Çift başlı gövde: lacivert alt, beyaz borda, uçlarda sivri baş
    put('box',0x1f3f66,fx,-.45,fz,28,1.1,8,0,hd,0);put('box',0xf4f4f0,fx,.75,fz,28,1.3,8.1,0,hd,0);
    for(const sg of [1,-1]){const h2=hd+(sg>0?0:Math.PI),ex=fx+ux*sg*14,ez=fz+uz*sg*14;
      put('cone',0x1f3f66,ex+ux*sg*2.2,-.45,ez+uz*sg*2.2,.55,4.4,4,0,h2,-Math.PI/2);
      put('cone',0xf4f4f0,ex+ux*sg*2.2,.75,ez+uz*sg*2.2,.65,4.4,4.05,0,h2,-Math.PI/2)}
    put('box',0xc9c1ad,fx,1.42,fz,31,.06,7.6,0,hd,0);
    // Alt ve üst salon: pencere şeritleri
    put('box',0xf4f4f0,fx,2.6,fz,22,2.3,7.4,0,hd,0);put('box',0x24323a,fx,2.75,fz,21.6,.95,7.45,0,hd,0);
    put('box',0xf4f4f0,fx,4.75,fz,16,2,6.6,0,hd,0);put('box',0x24323a,fx,4.85,fz,15.6,.8,6.65,0,hd,0);
    put('box',0xf8f8f6,fx,5.82,fz,18,.12,7.2,0,hd,0);
    // İki uçta kaptan köşkü, ortada baca, direk
    for(const sg of [1,-1]){const x=fx+ux*sg*6.8,z=fz+uz*sg*6.8;put('box',0xf4f4f0,x,6.6,z,2.4,1.5,5.4,0,hd,0);put('box',0x1d2a31,x+ux*sg*1.21,6.75,z+uz*sg*1.21,.05,.7,5,0,hd,0)}
    put('cyl',0xf2f2ee,fx,7,fz,.75,2.4,.75);put('cyl',0xd8232a,fx,7.85,fz,.77,.5,.77);put('cyl',0x1d1d1d,fx,8.25,fz,.78,.3,.78);
    put('cyl',0xdddddd,fx+ux*3,8.5,fz+uz*3,.05,5,.05);
    // Can simitleri ve iskele köprüsü (kıyıya bağlantı)
    for(let k=-3;k<=3;k++)if(k)put('cyl',0xe8571f,fx+ux*k*3-nx*3.75,2.9,fz+uz*k*3-nz*3.75,.32,.08,.32,Math.PI/2,hd,0);
    put('box',0x9aa0a3,x+nx*2.5,.9,z+nz*2.5,1.6,.12,5,0,hd,-.12);
  }
  // ------------------------------------------------ İskele önü otobüs aktarma alanı: park etmiş otobüsler ve peronlar
  {
    const bus=(x,z,hd,stripe)=>{
      const fx=Math.cos(hd),fz=-Math.sin(hd),sx=-fz,sz=fx;
      put('box',0xf3f5f5,x,1.78,z,11.8,2.72,2.55,0,hd,0);
      put('box',stripe,x,.72,z,11.82,.62,2.57,0,hd,0);
      put('box',0x23313a,x-fx*.3,2.2,z-fz*.3,10.6,1.05,2.58,0,hd,0);           // yan camlar
      put('box',0x23313a,x+fx*5.9,2,z+fz*5.9,.06,1.7,2.3,0,hd,0);             // ön cam
      put('box',0x111417,x+fx*5.91,2.95,z+fz*5.91,.06,.32,1.9,0,hd,0);        // hat tabelası
      put('box',0xf0a42a,x+fx*5.93,2.95,z+fz*5.93,.04,.16,1.3,0,hd,0);
      put('box',0x23313a,x-fx*5.9,2.3,z-fz*5.9,.06,.9,2.1,0,hd,0);            // arka cam
      put('box',0xdfe3e3,x-fx*1.5,3.28,z-fz*1.5,3.2,.32,1.7,0,hd,0);          // klima
      for(const d of [3.2,-.6])put('box',0x2d3b44,x+fx*d+sx*1.285,1.55,z+fz*d+sz*1.285,1.2,2.2,.04,0,hd,0); // kapılar
      for(const a of [3.7,-2.6])for(const s of [1,-1])put('cyl',0x1b1b1b,x+fx*a+sx*s*1.1,.5,z+fz*a+sz*s*1.1,.5,.32,.5,0,hd+Math.PI/2,Math.PI/2);
      for(const d of [-4,0,4])solids.push([x+fx*d,z+fz*d,1.6]);
    };
    const lanes=B.roads.filter(r=>r.k==='service'&&r.p.every(([x,z])=>x>-2026&&x<-1945&&z>160&&z<275));
    const placed=[],stripes=[0x1f6fb2,0x1f6fb2,0x1d8f8a,0x1f6fb2,0xd8232a];
    let nb=0;const cap=lowPower?8:18;
    for(const r of lanes){
      const p=r.p;let acc=0;
      for(let i=0;i<p.length-1&&nb<cap;i++){
        const [ax,az]=p[i],[bx,bz]=p[i+1],L=Math.hypot(bx-ax,bz-az);if(L<12){acc+=L;continue}
        const ux=(bx-ax)/L,uz=(bz-az)/L;
        for(let s=7;s<=L-6&&nb<cap;s+=13.5){
          const x=ax+ux*s,z=az+uz*s;
          if(placed.some(([a,b])=>(a-x)**2+(b-z)**2<64)||hash(x*.37+z)<.15)continue;
          placed.push([x,z]);bus(x,z,Math.atan2(-uz,ux)+(hash(x+z*3)<.5?0:Math.PI),stripes[Math.floor(hash(x*1.3-z)*stripes.length)]);nb++;
        }
      }
    }
    // Aktarma alanının doğusundaki açık parke: yan yana park etmiş otobüs sırası
    {
      const ux=.497,uz=-.868,nx=-uz,nz=ux,hd=Math.atan2(-uz,ux);
      const roadNear=(x,z)=>B.roads.some(r=>r.k!=='footway'&&r.k!=='cycleway'&&r.p.some((q,i)=>i>0&&segDist(x,z,r.p[i-1][0],r.p[i-1][1],q[0],q[1])[0]<6.5));
      const footNear=(x,z)=>B.roads.some(r=>(r.k==='footway'||r.k==='cycleway')&&r.p.some((q,i)=>i>0&&segDist(x,z,r.p[i-1][0],r.p[i-1][1],q[0],q[1])[0]<3));
      let m=0;
      for(let a=-30;a<=30&&nb<cap+(lowPower?4:12);a+=15)for(let b=4;b<=60;b+=3.7){
        const x=-1914.5+ux*a+nx*(b-30),z=255+uz*a+nz*(b-30);
        if(!onBostanliLand(x,z)||nearCoast(x,z,30)[0]<8||placed.some(([p,q])=>(p-x)**2+(q-z)**2<12)||roadNear(x,z)||footNear(x,z)||footNear(x+ux*5.5,z+uz*5.5)||footNear(x-ux*5.5,z-uz*5.5))continue;
        if(hash(x*.91+z*.13)<.18)continue;
        placed.push([x,z]);bus(x,z,hd+(m%3===0?Math.PI:0),stripes[m%stripes.length]);nb++;m++;
      }
    }
    // Peron sundurmaları: en uzun iki şeridin yanında
    for(const r of lanes.slice().sort((a,b)=>b.p.length-a.p.length).slice(0,2)){
      const [ax,az]=r.p[0],[bx,bz]=r.p[r.p.length-1],L=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/L,uz=(bz-az)/L,ry=Math.atan2(-uz,ux);
      const mx=(ax+bx)/2-uz*3.4,mz=(az+bz)/2+ux*3.4;
      put('box',0xe9ecec,mx,3,mz,Math.min(24,L*.6),.16,2.6,0,ry,0);
      for(let k=-1;k<=1;k++){put('cyl',0x6b7378,mx+ux*k*Math.min(10,L*.25),1.5,mz+uz*k*Math.min(10,L*.25),.07,3,.07)}
      put('box',0x9fb6bd,mx-uz*1.2,1.5,mz+ux*1.2,Math.min(24,L*.6),2,.04,0,ry,0);
      bench(mx,mz,ry,0,false);
    }
  }

  // ------------------------------------------------ İskele meydanı: taksi sırası, büfeler, saksı ağaçları, banklar
  {
    const taxi=(x,z,hd)=>{const fx=Math.cos(hd),fz=-Math.sin(hd),sx=-fz,sz=fx;
      put('box',0xf2c318,x,.62,z,4.5,.7,1.8,0,hd,0);put('box',0xf2c318,x-fx*.2,1.2,z-fz*.2,2.4,.55,1.66,0,hd,0);
      put('box',0x26323a,x-fx*.2,1.2,z-fz*.2,2.3,.42,1.68,0,hd,0);put('box',0xffffff,x-fx*.2,1.58,z-fz*.2,.7,.2,.22,0,hd,0);
      for(const a of [1.4,-1.4])for(const s of [1,-1])put('cyl',0x161616,x+fx*a+sx*s*.82,.33,z+fz*a+sz*s*.82,.33,.22,.33,0,hd+Math.PI/2,Math.PI/2);
      solids.push([x,z,1.3]);solids.push([x+fx*1.6,z+fz*1.6,1]);solids.push([x-fx*1.6,z-fz*1.6,1])};
    const loop=B.roads.find(r=>r.k==='unclassified'&&r.p.some(([x,z])=>Math.abs(x+1950)<2&&Math.abs(z-288)<2));
    if(loop){let n=0;const p=loop.p;
      for(let i=0;i<p.length-1&&n<6;i++){const [ax,az]=p[i],[bx,bz]=p[i+1],L=Math.hypot(bx-ax,bz-az);if(L<5.5)continue;
        const ux=(bx-ax)/L,uz=(bz-az)/L;for(let s=2.8;s<=L-2.8&&n<6;s+=5.4){taxi(ax+ux*s,az+uz*s,Math.atan2(-uz,ux));n++}}}
    const kiosk=(x,z,ry,c)=>{put('box',0xeee8dc,x,1.3,z,3,2.6,2.2,0,ry,0);put('box',c,x,2.75,z,3.6,.3,2.8,0,ry,0);
      put('box',0x2a3a44,x+Math.sin(ry)*1.11,1.5,z+Math.cos(ry)*1.11,2.2,.9,.04,0,ry,0);solids.push([x,z,2])};
    kiosk(-1968,292,Math.atan2(.4,.9),0xc8322a);kiosk(-1926,287,Math.atan2(.38,.92),0x2c6fb0);
    for(const [x,z] of [[-1957,291],[-1946,293.5],[-1936,289.5],[-1984,288]]){
      put('box',0x9c9488,x,.35,z,1.6,.7,1.6);tree(x,z,4.2+hash(x)*1.5,.7);solids.push([x,z,1.1])}
    for(const [x,z,r] of [[-1951,292,2.75],[-1941,291,2.75],[-1962,295.5,2.75]])bench(x,z,r,0,false);
  }
  // ------------------------------------------------ Balıkçı kayıkları: iskelenin iki yanındaki rıhtıma kıç bağlı
  {
    const trims=[0x2c6fb0,0xc8322a,0x2f8a5a,0xe0a526,0x2c6fb0,0x6a3b8a];
    const water=(x,z)=>!onBostanliLand(x,z)&&nearCoast(x,z,30)[0]>1.2;
    let nk=0;const cap=lowPower?30:90;
    for(const s of SEG){
      const [ax,az,bx,bz]=s,L=Math.hypot(bx-ax,bz-az);if(L<4)continue;
      const ux=(bx-ax)/L,uz=(bz-az)/L;
      for(let d=2;d<L-1.5&&nk<cap;d+=2.9){
        const px=ax+ux*d,pz=az+uz*d;
        if(!atDock(px,pz))continue;
        let nx=uz,nz=-ux;if(onBostanliLand(px+nx*3,pz+nz*3)){nx=-nx;nz=-nz}
        const len=4.2+hash(px*.7+pz)*3.6,cx=px+nx*(len/2+1),cz=pz+nz*(len/2+1);
        if(!water(cx,cz)||!water(px+nx*(len+1.5),pz+nz*(len+1.5))||hash(px+pz*.3)<.12)continue;
        if(ferryAt&&Math.hypot(cx-ferryAt[0],cz-ferryAt[1])<26)continue;
        yard.launch(cx,cz,Math.atan2(-nz,nx),len,trims[Math.floor(hash(px-pz*.7)*trims.length)],px,pz);nk++;
        put('cyl',0x2a2a2a,px-nx*.5,.28,pz-nz*.5,.13,.4,.13);                         // baba
      }
    }
  }
  // ------------------------------------------------ Bostanlı Yaya Köprüsü (kambur)
  if(marks.bridge){
    const p=marks.bridge;let best=0,ex=1,ez=0;
    for(let i=0;i<p.length-1;i++){const L=Math.hypot(p[i+1][0]-p[i][0],p[i+1][1]-p[i][1]);if(L>best){best=L;ex=(p[i+1][0]-p[i][0])/L;ez=(p[i+1][1]-p[i][1])/L}}
    let cx=0,cz=0;for(const q of p){cx+=q[0];cz+=q[1]}cx/=p.length;cz/=p.length;
    const span=Math.max(18,best),N=12,hd=Math.atan2(-ez,ex),nx=-ez,nz=ex;
    for(let k=0;k<N;k++){
      const t0=k/N-.5,t1=(k+1)/N-.5,y0=2.4*(1-4*t0*t0),y1=2.4*(1-4*t1*t1),tm=(t0+t1)/2;
      const x=cx+ex*span*tm,z=cz+ez*span*tm,tilt=Math.atan2(y1-y0,span/N);
      put('box',0xe9e4da,x,(y0+y1)/2+.2,z,span/N+.05,.25,3.2,0,hd,tilt);
      for(const sd of [-1,1])put('box',0x3f5560,x+nx*sd*1.55,(y0+y1)/2+.75,z+nz*sd*1.55,span/N+.05,.08,.08,0,hd,tilt);
    }
  }

  // ------------------------------------------------ Atatürk Anıtı (Bostanlı Demokrasi Meydanı) ve tarihi çeşme
  if(marks.ataturk){
    const [x,z]=marks.ataturk;
    put('box',0xd9d2c4,x,.2,z,5,.4,5);put('box',0xc9c0ae,x,1.9,z,2.2,3,2.2);
    put('cyl',0x5b4a32,x,4.3,z,.38,1.9,.38);put('sphere',0x5b4a32,x,5.45,z,.26,.3,.26);
    for(const s of [-1,1])put('cyl',0x5b4a32,x+s*.18,3.05,z,.13,1.1,.13);
    textSign('ATATÜRK',x,1.9,z+1.12,1.8,.32,0,'#c9c0ae','#3b2f22');
    solids.push([x,z,3]);
  }
  if(marks.fountain){const [x,z]=marks.fountain;put('box',0xeae4d8,x,.9,z,1.6,1.8,.8);put('box',0xd6cfc0,x,1.9,z,1.9,.2,1);solids.push([x,z,1.1])}

  // ------------------------------------------------ yürüyüşçüler: kıyı boyunca gezinti yolu
  const walkPaths=[];
  {
    let run=[];
    const flush=()=>{if(run.length>8)walkPaths.push(run);run=[]};
    for(let i=0;i<WEST.length-1;i+=1){
      const [ax,az]=WEST[i],[bx,bz]=WEST[i+1],L=Math.hypot(bx-ax,bz-az);
      if(ax<-3000||L<2)continue;
      const ux=(bx-ax)/L,uz=(bz-az)/L,x=ax+uz*6,z=az-ux*6;
      if(onBostanliLand(x,z)&&nearCoast(x,z,20)[0]>4.5&&!insideBuilding(x,z,1.5)&&!inHarbour(x,z))run.push([x,z]);else flush();
    }
    flush();
  }

  // ------------------------------------------------ sorgular
  const REACH=75;
  return {
    walkPaths,
    boats:yard.finish(),
    marks,
    isLand:(x,z)=>onBostanliLand(x,z),
    height:(x,z)=>x<X0+6&&onBostanliLand(x,z)?.08:null,
    canWalk(x,z){
      // Aynı x aralığında karşı kıyıdaki Kordon ve Konak da var.
      // Bostanlı kıyısının güneyinde kararı ilgili bölgeye bırak.
      if(x>X0+6||z>gz1)return null;
      // X0'ın hemen doğusundaki geçiş şeridi: noktayı tam sınır çizgisine değil, biraz içine kıstır
      // (tam kenar üzerinde poligon testi 'dışarıda' der ve Karşıyaka-Bostanlı geçişi duvara döner).
      if(!onBostanliLand(Math.min(x,X0-.05),z))return false;
      if(nearCoast(x,z,REACH)[0]>REACH)return false;      // içeri: yalnız görünüm
      if(solids.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r))return false;
      return !insideBuilding(x,z);
    },
    shore(x,z){const [d,px,pz]=nearCoast(x,z,120);return {d,x:px,z:pz}}
  };
}
