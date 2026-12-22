// Sokak cephelerini hizalar. OSM/uydu kaynaklı bina tabanları sokağa göre birkaç metre girintili
// çıkıntılıdır; gerçekte cepheler tek çizgide, bitişik durur (Kemal Paşa Caddesi Street View).
// Bu adım bina, dükkân ve çarpışma üretiminden önce haritayı düzeltir:
//  1) her sokağın her yanı için tek bir cephe çizgisi bulunur, sokağa bakan duvarlar ona oturtulur
//  2) komşu cephelerin arasındaki dar boşluklar ön yüzde kapatılır (arka yüzler yerinde kalır)
//  3) duvardaki tabelalar duvarla birlikte taşınır
//  4) cephe ile yol arasındaki şerit kaldırım olarak döner (raw.kaldirim)
// Elle modellenen yapıların köşeleri (cami dükkânları, kitabevi, 1690 yemek sırası, simgeler) kilitlidir.
import {camiStores} from './cami-plan.js';
import {onUlvi} from './ulvi-plan.js';
import {inBazaar} from './carsi.js';
import {elleSuslenen} from './simgeler.js';
import {anitIzi} from './anitlar.js';
import {cafeFootprint} from './bati-iskele.js';
import {isFoodFront} from './sokak1690.js';
import {neighborhoodStreet} from './bahcelievler.js';
import {bookFront} from './kitabevi.js';

const CAR=new Set(['primary','secondary','tertiary','unclassified','residential','primary_link']);
const FRONT=new Set([...CAR,'living_street','pedestrian']);
const G=24;
const kemal=r=>!!r.n?.startsWith('Kemal Paşa')&&r.k==='pedestrian';
// Kendi modülünde elle döşenen bölgeler: Bahçelievler ve Alaybey meydanı
const handmade=(x,z)=>(x>90&&x<375&&z>-1325&&z<-872)||(x>-45&&x<150&&z>-665&&z<-500);
// meydan.js'in elle giydirdiği İş Bankası ve İpek cephelerinin köşeleri
const MEYDAN=[[-78.2,-49.6],[-46.8,-29.2],[-33,-50.4],[-68.8,-30.3],[-75.4,-37.3]];
const near=(a,b)=>Math.abs(a-b)<.03;

function simplify(p,tol){
  if(p.length<3)return p;
  const [ax,az]=p[0],[bx,bz]=p.at(-1),L=Math.hypot(bx-ax,bz-az)||1;
  let far=0,k=0;
  for(let i=1;i<p.length-1;i++){
    const d=Math.abs((p[i][0]-ax)*(bz-az)-(p[i][1]-az)*(bx-ax))/L;
    if(d>far){far=d;k=i}
  }
  return far<=tol?[p[0],p.at(-1)]:[...simplify(p.slice(0,k+1),tol).slice(0,-1),...simplify(p.slice(k),tol)];
}
// Noktanın çizgiye göre konumu: s boyuna, d işaretli dik uzaklık (+: gidiş yönünün (-dz,dx) yanı)
function project(path,x,z){
  let best=null,acc=0;
  for(let i=0;i<path.length-1;i++){
    const [ax,az]=path[i],[bx,bz]=path[i+1],L=Math.hypot(bx-ax,bz-az)||1e-6,ux=(bx-ax)/L,uz=(bz-az)/L;
    const raw=(x-ax)*ux+(z-az)*uz,t=Math.max(i?0:-6,Math.min(L+(i===path.length-2?6:0),raw));
    const dist=Math.hypot(x-ax-ux*t,z-az-uz*t);
    if(!best||dist<best.dist-1e-6)best={dist,s:acc+t,d:-(x-ax)*uz+(z-az)*ux,ux,uz,end:raw<-.5&&!i||raw>L+.5&&i===path.length-2};
    acc+=L;
  }
  return best;
}
const median=list=>{ // [değer, ağırlık]
  list.sort((a,b)=>a[0]-b[0]);
  const half=list.reduce((n,l)=>n+l[1],0)/2;let sum=0;
  for(const [v,w] of list){sum+=w;if(sum>=half)return v}
  return 0;
};
class Grid{
  constructor(){this.m=new Map()}
  add(item,x0,z0,x1,z1){
    for(let i=Math.floor(Math.min(x0,x1)/G);i<=Math.floor(Math.max(x0,x1)/G);i++)
      for(let j=Math.floor(Math.min(z0,z1)/G);j<=Math.floor(Math.max(z0,z1)/G);j++){
        const k=i+','+j;this.m.has(k)?this.m.get(k).push(item):this.m.set(k,[item]);
      }
  }
  at(x,z){return this.m.get(Math.floor(x/G)+','+Math.floor(z/G))||[]}
}
const area=p=>p.reduce((a,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return a+x*v-u*z},0)/2;
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const hits=(a,b,c,d)=>cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0;
function simple(p){
  const n=p.length;
  for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){
    if(!i&&j===n-1)continue;
    if(hits(p[i],p[i+1],p[j],p[(j+1)%n]))return false;
  }
  return true;
}

export function hizala(raw){
  // ---- yollar
  const roads=raw.roads.map((r,i)=>{
    const pts=[];for(let j=0;j<r.p.length;j+=2)pts.push([r.p[j],r.p[j+1]]);
    return {r,i,pts,axis:simplify(pts,kemal(r)?2.6:.9),half:r.w/2,kemal:kemal(r),own:neighborhoodStreet(r,pts)};
  });
  const segs=new Grid();
  for(const o of roads)for(let i=0;i<o.pts.length-1;i++){
    const [ax,az]=o.pts[i],[bx,bz]=o.pts[i+1];
    segs.add({o,ax,az,bx,bz},Math.min(ax,bx)-16,Math.min(az,bz)-16,Math.max(ax,bx)+16,Math.max(az,bz)+16);
  }
  const segDist=(t,x,z)=>{
    const dx=t.bx-t.ax,dz=t.bz-t.az,q=Math.max(0,Math.min(1,((x-t.ax)*dx+(z-t.az)*dz)/(dx*dx+dz*dz||1)));
    return Math.hypot(x-t.ax-dx*q,z-t.az-dz*q);
  };
  // Başka bir yolun üstünde mi? (köşe ve ara sokak ağızları açık kalır)
  const onRoad=(x,z,extra,except)=>segs.at(x,z).some(t=>t.o!==except&&!(except&&t.o.r.n&&t.o.r.n===except.r.n)&&segDist(t,x,z)<t.o.half+extra);

  // ---- binalar
  const anchors=[];
  for(const [x,z] of camiStores)anchors.push([x,z]);
  const B=raw.buildings.map(b=>{
    const p=[];for(let i=0;i<b.p.length;i+=2)p.push([b.p[i],b.p[i+1]]);
    if(area(p)>0)p.reverse(); // dış normal (-dz,dx)
    const [cx,cz]=[p.reduce((n,q)=>n+q[0],0)/p.length,p.reduce((n,q)=>n+q[1],0)/p.length];
    // İçine girilen Evim Pastanesi zaten çizgide (30 cm); derinliği sınırda olduğu için yerinde kalır.
    const still=p.some(([ax,az],i)=>{const q=p[(i+1)%p.length],x=(ax+q[0])/2,z=(az+q[1])/2;
      return Math.hypot(x+139.1,z+101.1)<.24||MEYDAN.some(([a,c])=>Math.hypot(ax-a,az-c)<.15)});
    const fixed=still||p.length<3||!!b.t||!!b.model||b.alaybey||b.carsiCami||(b.mh||0)>2||anitIzi(b)||cafeFootprint(b)||elleSuslenen(b)||handmade(cx,cz)||p.some(([x,z])=>onUlvi(x,z));
    const lock=p.map(()=>fixed);
    if(!fixed)for(let i=0;i<p.length;i++){
      const j=(i+1)%p.length,[ax,az]=p[i],[bx,bz]=p[j];
      if(isFoodFront(ax,az,bx,bz)||bookFront(b,ax,az,bx,bz)||anchors.some(([x,z])=>near((ax+bx)/2,x)&&near((az+bz)/2,z)&&Math.hypot(x+143,z+76)<22&&!(near(ax,-125.3)||near(bx,-125.3)||near(ax,-147.1)||near(bx,-147.1))))lock[i]=lock[j]=true;
    }
    return {b,p,fixed,lock,pull:p.map(()=>[]),area:Math.abs(area(p))};
  });
  const walls=new Grid();
  B.forEach((o,k)=>{for(let i=0;i<o.p.length;i++){const a=o.p[i],c=o.p[(i+1)%o.p.length];walls.add([a,c,k,i],...a,...c)}});
  const hidden=(k,x,z,tx,tz)=>{
    for(let t=.15;t<1;t+=.2)for(const [a,c,q] of walls.at(x+(tx-x)*t,z+(tz-z)*t))if(q!==k&&hits(a,c,[x,z],[tx,tz]))return true;
    return false;
  };

  // ---- hangi duvar hangi sokağa bakıyor
  const sides=new Map();
  B.forEach((o,k)=>{
    if(o.p.length<3||o.b.t==='pier'||o.b.t==='roof')return;
    const groups=new Map();
    for(let i=0;i<o.p.length;i++){
      const [ax,az]=o.p[i],[bx,bz]=o.p[(i+1)%o.p.length],L=Math.hypot(bx-ax,bz-az);
      if(L<1.6)continue;
      const mx=(ax+bx)/2,mz=(az+bz)/2,nx=-(bz-az)/L,nz=(bx-ax)/L;
      let best=null;
      for(const w of new Set(segs.at(mx,mz).map(t=>t.o))){
        if(!FRONT.has(w.r.k))continue;
        const q=project(w.axis,mx,mz),sg=Math.sign(q.d)||1,D=Math.abs(q.d);
        const facing=(nx*q.uz-nz*q.ux)*sg; // duvarın normali yola bakıyor mu
        if(q.end||facing<.8||D-w.half>(w.kemal?14:w.r.bulvar?11:7.5)||D<1)continue;
        if(!best||D-w.half<best.D-best.w.half)best={w,q,sg,D};
      }
      if(!best||hidden(k,mx+nx*.05,mz+nz*.05,mx-best.q.uz*-best.sg*best.D*.9,mz+best.q.ux*-best.sg*best.D*.9))continue;
      const key=best.w.i+(best.sg>0?'+':'-');
      if(!groups.has(key))groups.set(key,{w:best.w,sg:best.sg,edges:[]});
      groups.get(key).edges.push({i,D:best.D,L});
    }
    for(const [key,g] of groups){
      const dmin=Math.min(...g.edges.map(e=>e.D));
      const main=g.edges.filter(e=>e.D<dmin+3.4||e.L>5&&e.D<dmin+5);
      const V=new Set();for(const e of main){V.add(e.i);V.add((e.i+1)%o.p.length)}
      const proj=[...V].map(i=>({i,...project(g.w.axis,...o.p[i])}));
      const s0=Math.min(...proj.map(q=>q.s)),s1=Math.max(...proj.map(q=>q.s));
      if(!sides.has(key))sides.set(key,{w:g.w,sg:g.sg,fronts:[]});
      sides.get(key).fronts.push({o,k,proj,s0,s1,D:median(main.map(e=>[e.D,e.L]))});
    }
  });

  // ---- cephe çizgisi: sokak yanının ağırlıklı ortancası; kavşaklar arası blok belirgin farklıysa bloğunki
  // Dar sokaklarda önce taşıt yolu biraz daraltılır ki iki yanda da kaldırıma yer kalsın.
  for(const w of roads){
    if(w.own||w.r.k!=='residential'||w.r.w<7)continue;
    const D=['+','-'].map(k=>sides.get(w.i+k)).filter(Boolean).map(t=>median(t.fronts.map(f=>[f.D,f.s1-f.s0])));
    if(D.length&&Math.min(...D)<w.half+1.7){w.half=3;w.r={...w.r,w:6}}
  }
  let moved=0,closed=0;
  for(const side of sides.values()){
    const {w,sg,fronts}=side;fronts.sort((a,b)=>a.s0+a.s1-b.s0-b.s1);
    const all=median(fronts.map(f=>[f.D,f.s1-f.s0])),car=CAR.has(w.r.k);
    const blocks=[];let cur=null;
    for(const f of fronts){
      const gap=cur?f.s0-cur.end:0;
      if(!cur||gap>(w.kemal?1e9:14)){cur={list:[],end:f.s1};blocks.push(cur)}
      cur.list.push(f);cur.end=Math.max(cur.end,f.s1);
    }
    side.lines=blocks.map(bl=>{
      const own=median(bl.list.map(f=>[f.D,f.s1-f.s0]));
      let D=Math.abs(own-all)<2?all:own;
      const want=w.half+(car?1.7:.15);
      if(D<want)D=Math.min(want,D+(car?2.6:1));
      for(const f of bl.list)f.line=D;
      return {s0:bl.list[0].s0,s1:bl.end,D};
    });
    if(w.own)continue;
    const reach=w.kemal?13:5.5,back=w.kemal?5:4;
    for(const f of fronts){
      if(f.o.fixed)continue;
      const shift=f.line-f.D;
      if(shift<-reach||shift>back){f.skip=true;continue}
      // Çizginin önüne taşan ara köşeler de geri çekilir.
      const ids=new Set(f.proj.map(q=>q.i));
      f.o.p.forEach(([x,z],i)=>{
        if(ids.has(i))return;
        const q=project(w.axis,x,z);
        if(!q.end&&q.d*sg>0&&q.d*sg<f.line&&q.s>f.s0-1&&q.s<f.s1+1)f.proj.push({i,...q});
      });
      for(const q of f.proj)if(!f.o.lock[q.i]){
        f.o.pull[q.i].push({x:-q.uz,z:q.ux,e:sg*f.line-q.d,road:w});
      }
      moved++;
    }
    // Ön yüzdeki boşlukları kapat
    const act=fronts.filter(f=>!f.skip);
    for(let i=0;i<act.length-1;i++){
      const a=act[i],c=act[i+1];if(a.o===c.o)continue;
      const gap=c.s0-a.s1,shop=a.o.b.shop&&c.o.b.shop;
      if(gap>(w.kemal?10:shop?4.5:2.8)||gap<-3)continue;
      const qa=a.proj.reduce((m,q)=>q.s>m.s?q:m),qc=c.proj.reduce((m,q)=>q.s<m.s?q:m);
      const mid={x:(a.o.p[qa.i][0]+c.o.p[qc.i][0])/2,z:(a.o.p[qa.i][1]+c.o.p[qc.i][1])/2};
      if(gap>1&&onRoad(mid.x,mid.z,.4,w))continue;
      const la=a.o.fixed||a.o.lock[qa.i],lc=c.o.fixed||c.o.lock[qc.i];if(la&&lc)continue;
      const at=la?a.s1:lc?c.s0:(a.s1+c.s0)/2;
      if(!la)a.o.pull[qa.i].push({x:qa.ux,z:qa.uz,e:at-.015-qa.s,along:true});
      if(!lc)c.o.pull[qc.i].push({x:qc.ux,z:qc.uz,e:at+.015-qc.s,along:true});
      closed++;
    }
  }

  // ---- köşeleri taşı: her köşe bağlı olduğu sokak çizgilerinin kesişimine gider
  const signWalls=new Grid();
  const buildings=B.map((o,k)=>{
    if(o.fixed||!o.pull.some(l=>l.length))return o.b;
    const next=o.p.map(([x,z],i)=>{
      const list=o.pull[i];if(!list.length)return [x,z];
      const across=list.filter(c=>!c.along),A=across[0]||list[0];
      let B2=across.find(c=>Math.abs(c.x*A.z-c.z*A.x)>.45);
      if(!B2&&across.length<2)B2=list.find(c=>c.along&&c!==A);
      let dx=A.x*A.e,dz=A.z*A.e;
      if(B2){const det=A.x*B2.z-A.z*B2.x;if(Math.abs(det)>.3){dx=(A.e*B2.z-B2.e*A.z)/det;dz=(A.x*B2.e-B2.x*A.e)/det}}
      const len=Math.hypot(dx,dz);
      if(len>15)return [x,z];
      const X=x+dx,Z=z+dz;
      const own=A.road||null;
      if(onRoad(X,Z,-.1,own)&&!onRoad(x,z,-.1,own))return [x+A.x*A.e,z+A.z*A.e];
      return [X,Z];
    });
    const S=Math.abs(area(next));
    if(area(next)>0||S<o.area*.55||S>o.area*2.6||!simple(next))return o.b;
    for(let i=0;i<next.length;i++){
      const j=(i+1)%next.length;
      if(next[i][0]===o.p[i][0]&&next[i][1]===o.p[i][1]&&next[j][0]===o.p[j][0]&&next[j][1]===o.p[j][1])continue;
      signWalls.add([o.p[i],o.p[j],next[i],next[j],k],...o.p[i],...o.p[j]);
    }
    return {...o.b,p:next.flat()};
  });
  // ---- tabelalar duvarlarıyla gider
  const oldMid=new Map(),keyOf=(x,z)=>x.toFixed(2)+','+z.toFixed(2);
  for(const list of signWalls.m.values())for(const [a,b,c,d] of list)oldMid.set(keyOf((c[0]+d[0])/2,(c[1]+d[1])/2),[(a[0]+b[0])/2,(a[1]+b[1])/2]);
  const signs=raw.signs.map(t=>{
    for(const [a,b,c,d,k] of signWalls.at(t.x,t.z)){
      const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;
      const u=(t.x-a[0])*dx+(t.z-a[1])*dz,v=(t.z-a[1])*dx-(t.x-a[0])*dz;
      if(u<-.17||u>L+.17||v<-.15||v>.45||Math.cos(Math.atan2(-dz,dx)-t.a)<.98)continue;
      const M=Math.hypot(d[0]-c[0],d[1]-c[1])||1,ex=(d[0]-c[0])/M,ez=(d[1]-c[1])/M,f=u/L*M;
      return {...t,x:c[0]+ex*f-ez*v,z:c[1]+ez*f+ex*v,a:Math.atan2(-ez,ex),bina:k};
    }
    return t;
  });

  // Kapanan aralığa bakan yan duvarda kalan tabela, binanın sokak cephesine geçer.
  const inside=(x,z,p)=>{let v=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])v=!v;return v};
  const solid=(get,x,z)=>{const seen=new Set();for(const [,,k] of walls.at(x,z))if(!seen.has(k)){seen.add(k);if(inside(x,z,get(k)))return true}return false};
  const nowP=new Map(),now=k=>{if(!nowP.has(k)){const q=buildings[k].p,l=[];for(let i=0;i<q.length;i+=2)l.push([q[i],q[i+1]]);nowP.set(k,l)}return nowP.get(k)};
  const streetWall=new Map();
  for(const s of sides.values())for(const f of s.fronts)if(!f.skip&&!f.o.fixed){
    const ids=new Set(f.proj.map(q=>q.i)),p=now(f.k);
    p.forEach((a,i)=>{
      const j=(i+1)%p.length,b=p[j],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if(ids.has(i)&&ids.has(j)&&L>2.6&&!(streetWall.get(f.k)?.L>=L))streetWall.set(f.k,{a,b,L});
    });
  }
  let turned=0;
  signs.forEach((t,n)=>{
    const k=t.bina;if(k===undefined)return;delete t.bina;
    const o=raw.signs[n],w=streetWall.get(k);if(inBazaar(o.x,o.z))return; // çarşıda carsi.js dağıtır
    const blocked=(g,q,far=1.6)=>[.7,far].some(d=>solid(g,q.x+Math.sin(q.a)*d,q.z+Math.cos(q.a)*d));
    if(!w||!blocked(now,t)||blocked(i=>B[i].p,o,.7))return;
    const ex=(w.b[0]-w.a[0])/w.L,ez=(w.b[1]-w.a[1])/w.L;
    let best=null;
    for(const f of [.5,.25,.75,.15,.85]){
      const x=w.a[0]+ex*w.L*f-ez*.12,z=w.a[1]+ez*w.L*f+ex*.12;
      const free=Math.min(6,...signs.map(q=>q===t?9:Math.hypot(q.x-x,q.z-z)));
      if(!best||free>best.free+.5)best={x,z,free};
    }
    t.x=best.x;t.z=best.z;t.a=Math.atan2(-ez,ex);t.w=Math.min(t.w,w.L*.8);turned++;
  });

  // ---- kaldırım şeritleri
  const kaldirim=[];
  const railGrid=new Grid();
  for(const l of raw.rails||[])for(let i=0;i<l.length-3;i+=2)railGrid.add({ax:l[i],az:l[i+1],bx:l[i+2],bz:l[i+3]},Math.min(l[i],l[i+2])-9,Math.min(l[i+1],l[i+3])-9,Math.max(l[i],l[i+2])+9,Math.max(l[i+1],l[i+3])+9);
  const railDist=(x,z)=>railGrid.at(x,z).reduce((n,t)=>Math.min(n,segDist(t,x,z)),99);
  // Bölünmüş bulvarın orta refüjü kaldırım sayılmaz.
  const median2=(w,x,z)=>(w.r.k==='primary'||w.r.k==='secondary')&&segs.at(x,z).some(t=>t.o!==w&&t.o.r.k===w.r.k&&segDist(t,x,z)<t.o.half);
  for(const w of roads){
    if(w.own||!FRONT.has(w.r.k)||w.kemal)continue;
    const car=CAR.has(w.r.k);
    for(const sg of [-1,1]){
      if(w.r.bulvar&&sg<0)continue; // sol yan refüj (bulvar.js)
      const lines=sides.get(w.i+(sg>0?'+':'-'))?.lines||[];
      if(!car&&!lines.length)continue;
      let run=null,acc=0;
      const flush=()=>{if(run&&run.pts.length>1)kaldirim.push(run);run=null};
      for(let i=0;i<w.pts.length-1;i++){
        const [ax,az]=w.pts[i],[bx,bz]=w.pts[i+1],L=Math.hypot(bx-ax,bz-az);if(L<.01)continue;
        const ux=(bx-ax)/L,uz=(bz-az)/L,n=Math.max(1,Math.round(L/2.2));
        for(let j=i?1:0;j<=n;j++){
          const x=ax+(bx-ax)*j/n,z=az+(bz-az)*j/n,s=acc+L*j/n;
          const line=lines.find(l=>s>l.s0-7&&s<l.s1+7);
          let width=line?line.D-w.half:w.r.bulvar?3:car?1.7:0;
          width=Math.min(w.r.bulvar?6:car?3.4:2.6,width+.12);
          // Tramvay yatağının önünde daralır ya da biter
          const room=railDist(x-uz*sg*w.half,z+ux*sg*w.half)-1.75;
          if(room<width)width=Math.floor(room*2)/2;
          const ex=x-uz*sg*(w.half+.5),ez=z+ux*sg*(w.half+.5);
          if(width<(car?.6:.25)||handmade(x,z)||onUlvi(x,z)||segs.at(ex,ez).some(t=>t.o!==w&&segDist(t,ex,ez)<t.o.half+.15)||median2(w,x-uz*sg*(w.half+2.6),z+ux*sg*(w.half+2.6))){flush();continue}
          let back=null;if(run&&Math.abs(run.w-width)>.05){back=run.pts.at(-1);flush()}
          if(!run)run={pts:back?[back]:[],w:width,off:sg*(w.half+width/2),edge:sg*w.half,sg,car,k:w.r.k};
          run.pts.push([x,z]);
        }
        acc+=L;
      }
      flush();
    }
  }
  return {...raw,buildings,signs,roads:roads.map(w=>w.r),kaldirim,eskiOrta:(x,z)=>oldMid.get(keyOf(x,z)),hizaBilgi:{moved,closed,turned}};
}
