// tools/bostanli_ara.json → data/bostanli_osm.js
// Karşıyaka'da çalışma anında yapılan sokak düzeltmeleri (bulvar.js: gidiş-geliş ayrımı ve refüj;
// hizala.js: cephe çizgisi ve kaldırım) Bostanlı için önceden yapılır; oyun açılışı yavaşlamaz.
import {readFileSync,writeFileSync} from 'node:fs';
import {bulvarla} from '../bulvar.js';
import {hizala} from '../hizala.js';
const D=JSON.parse(readFileSync(new URL('./bostanli_ara.json',import.meta.url),'utf8'));
const hash=n=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x)};
const flat=p=>p.flat(),pair=f=>{const o=[];for(let i=0;i<f.length;i+=2)o.push([+f[i].toFixed(2),+f[i+1].toFixed(2)]);return o};
const area=p=>p.reduce((a,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return a+x*v-u*z},0)/2;
const segD=(x,z,[ax,az],[bx,bz])=>{const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-ax-dx*t,z-az-dz*t)};
const raw={
  roads:D.roads.map(r=>({...r,p:flat(r.p)})),signs:[],rails:D.rails.map(r=>flat(r.p)),
  buildings:D.buildings.map((b,i)=>({...b,p:flat(b.p),s:i+7001,l:b.l??1})),
};
const t0=Date.now(),out=hizala(bulvarla(raw));
// ---- hangi kenar sokağa bakıyor, hangi binanın altı dükkân
const G=30,grid=new Map(),wall=new Map(),put=(m,i0,j0,i1,j1,v)=>{for(let i=Math.floor(i0/G);i<=Math.floor(i1/G);i++)for(let j=Math.floor(j0/G);j<=Math.floor(j1/G);j++){const k=i+','+j;m.has(k)?m.get(k).push(v):m.set(k,[v])}};
const at=(m,x,z)=>m.get(Math.floor(x/G)+','+Math.floor(z/G))||[];
const roads=out.roads.map(r=>({...r,p:pair(r.p)}));
for(const r of roads)if(!['footway','path','steps','cycleway'].includes(r.k))for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i];put(grid,Math.min(a[0],b[0])-14,Math.min(a[1],b[1])-14,Math.max(a[0],b[0])+14,Math.max(a[1],b[1])+14,{a,b,r})}
const B=out.buildings.map((b,i)=>{let p=pair(b.p);if(area(p)>0)p.reverse();return {...b,p,l:D.buildings[i].l}});
const inP=(x,z,p)=>{let v=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])v=!v;return v};
B.forEach((b,k)=>{const X=b.p.map(q=>q[0]),Z=b.p.map(q=>q[1]);put(wall,Math.min(...X),Math.min(...Z),Math.max(...X),Math.max(...Z),k)});
const solid=(x,z,k)=>at(wall,x,z).some(q=>q!==k&&inP(x,z,B[q].p));
const MAIN=new Set(['primary','secondary','tertiary','pedestrian']);
B.forEach((b,k)=>{
  const f=[];let main=0;
  b.p.forEach((a,i)=>{const c=b.p[(i+1)%b.p.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<2.4)return;
    const nx=-(c[1]-a[1])/L,nz=(c[0]-a[0])/L,mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;
    if([1.2,2.6].some(d=>solid(mx+nx*d,mz+nz*d,k)))return;
    let best=null;for(const s of at(grid,mx,mz)){const d=segD(mx,mz,s.a,s.b)-s.r.w/2,q=segD(mx+nx*3,mz+nz*3,s.a,s.b)-s.r.w/2;if(q<d-1.5&&d<13&&(!best||d<best.d))best={d,r:s.r}}
    if(best){f.push(i);if(MAIN.has(best.r.k)&&L>4)main++}
  });
  if(f.length)b.f=f;
  b.l=b.l??undefined;b.main=main;
});
// ---- gerçek dükkânlar: en yakın sokak cephesine
const placed=[];
for(const s of D.pois){
  let best=null;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const k of new Set(at(wall,s.x+i*G,s.z+j*G))){const b=B[k];if(!b.f||b.t)continue;
    for(const e of b.f){const a=b.p[e],c=b.p[(e+1)%b.p.length],d=segD(s.x,s.z,a,c);if(Math.hypot(c[0]-a[0],c[1]-a[1])>3.4&&(!best||d<best.d))best={d,k,e}}}
  if(best&&best.d<26)placed.push({...best,s});
}
for(const q of placed){const b=B[q.k];b.shop=1;(b.g??=[]).push([q.e,q.s.t,q.s.c])}
let shops=0;
for(const b of B){
  if(b.t||!b.f){delete b.main;continue}
  if(!b.shop&&b.main&&hash(b.s*1.3)<.72)b.shop=1;
  if(b.shop)shops++;delete b.main;
}
// Aynı doğru üstündeki ara noktaları at (dosya küçülsün; ağaç dikerken yeniden sıklaştırılır).
const sade=p=>{const o=[p[0]];for(let i=1;i<p.length-1;i++)if(segD(...p[i],o.at(-1),p[i+1])>.04)o.push(p[i]);o.push(p.at(-1));return o};
const data={x0:D.x0,north:D.north,coast:D.coast,buildings:B.map(({p,l,t,n,s,shop,f,g})=>JSON.parse(JSON.stringify({p,l,t,n,s,shop,f,g}))),
  roads,areas:D.areas,water:D.water,trees:D.trees,marks:D.marks,rails:D.rails,platforms:D.platforms,points:D.points,
  kaldirim:out.kaldirim.map(q=>({...q,pts:sade(q.pts).map(([x,z])=>[+x.toFixed(2),+z.toFixed(2)]),w:+q.w.toFixed(2),off:+q.off.toFixed(2)})),
  refuj:out.refuj.map(r=>({...r,pts:r.pts.map(q=>Object.fromEntries(Object.entries(q).map(([k,v])=>[k,+v.toFixed(3)])))}))};
writeFileSync(new URL('../data/bostanli_osm.js',import.meta.url),'// tools/bostanli_hazirla.py + bostanli_duzenle.mjs çıktısı. Veri © OpenStreetMap katkıcıları (ODbL).\nexport const BOSTANLI='+JSON.stringify(data)+';\n');
console.log((Date.now()-t0)+' ms',out.hizaBilgi,'dükkânlı bina',shops,'tabela',placed.length,'/',D.pois.length,'kaldırım',data.kaldirim.length,'refüj',data.refuj.length,'bulvar',roads.filter(r=>r.bulvar).length);
