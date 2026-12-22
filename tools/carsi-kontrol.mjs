import assert from 'node:assert/strict';
import rawMap from '../data/karsiyaka_osm.js';
import {refineCamiArea} from '../cami-plan.js';
import {ulviMap,ulviFrontage,schoolGate,schoolCamera,schoolLocal,schoolName,streetName} from '../ulvi-plan.js';
import {alaybeyMap,addAlaybey} from '../alaybey.js';
const data=alaybeyMap(ulviMap(refineCamiArea(rawMap)));
import {frontage, planShops, inBazaar, storeStyle} from '../carsi.js';

// node tools/carsi-kontrol.mjs
const shops=planShops(data.signs,data);
const stores=[];
for(const building of data.buildings){
  if(!building.shop||building.l<=1)continue;
  const p=building.p;
  for(let i=0;i<p.length;i+=2){
    const x=p[i],z=p[i+1],u=p[(i+2)%p.length],v=p[(i+3)%p.length];
    const length=Math.hypot(u-x,v-z);
    if(length<2.4||!inBazaar((x+u)/2,(z+v)/2))continue;
    const row=shops.layout(x,z,u,v);
    assert.ok(Math.abs(row.reduce((s,t)=>s+t.width,0)-length)<.001);
    for(const unit of row){
      assert.ok(unit.width>0&&unit.tile>=0&&unit.tile<25);
      stores.push(unit);
    }
  }
}
assert.equal(shops.matched.size,frontage.length+ulviFrontage(data).length);
assert.deepEqual(planShops([]).layout(0,0,8,0).map(t=>t.tile),[12]);
for(const [name,tile] of [['Koton',13],['Greyder',20],['Watsons',10],['Ziraat Bankası',1],
  ['Burger King',2],['Atasun Optik',3],['Vodafone',15],['Blackspade',13],['Bargello',21]]){
  const item=stores.find(t=>t.name===name);
  assert.equal(item?.tile,tile,name);
}
// Murat Tırpan köşede yan yola bakar. Cadde tarafını tabela normalinden
// değil Kemal Paşa aksının en yakın parçasına göre kontrol et.
const axis=data.roads.find(r=>r.n==='Kemal Paşa Caddesi'&&r.p.length>10).p;
function side({x,z}){
  let distance=Infinity,sign=0;
  for(let i=0;i<axis.length-2;i+=2){
    const u=x-axis[i],v=z-axis[i+1],dx=axis[i+2]-axis[i],dz=axis[i+3]-axis[i+1];
    const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz)));
    const d=Math.hypot(u-dx*t,v-dz*t);
    if(d<distance){distance=d;sign=Math.sign(dx*v-dz*u)}
  }
  return sign;
}
for(const [a,b] of [['Koton','Greyder'],['Ziraat Bankası','Burger King'],['Watsons','Murat Tırpan']]){
  assert.ok(stores.some(t=>t.name===a&&side(t)===-1&&stores.some(k=>k.name===b&&side(k)===1&&
    Math.hypot(t.x-k.x,t.z-k.z)<22)),a+' / '+b);
}
assert.equal(storeStyle('İş Kültür Yayınları')[0],8);
console.log(shops.matched.size+' cephe eşleşti. Tabela, vitrin ve cephe genişliği kontrolleri geçti.');

import {STOPS,TOUR,BAZAAR_TOUR,CROSSING_TOUR,FOOD_TOUR,CAMI_TOUR,SCHOOL_TOUR,ALAYBEY_TOUR} from '../route.js';
import {panPoint,cameras} from '../carsi-rota.js';
import {bookFront} from '../kitabevi.js';
import {toLatLon} from '../googlemap.js';
import {existsSync} from 'node:fs';
assert.equal(STOPS[16].id,'pan');
assert.equal(STOPS[17].id,'meydan');
assert.equal(CROSSING_TOUR[0].stop,15);
for(const view of Object.values(cameras)){
  const {lat,lon}=toLatLon(...view.p);
  assert.equal([lat,lon].join(','),view.pano);
}
for(const {p,stop} of [...TOUR,...BAZAAR_TOUR,...FOOD_TOUR,...CAMI_TOUR,...SCHOOL_TOUR,...ALAYBEY_TOUR]){
  if([0,2,3,12,15,16,17,18,19,20].includes(stop))assert.deepEqual(p,STOPS[stop].position.filter((_,i)=>i!==1));
}
for(let i=1;i<=STOPS.length;i++)assert(existsSync(new URL('../models/macera/'+i+'.jpg',import.meta.url)));
const pan=data.buildings.find(b=>b.s===801&&b.p.includes(-156.1));
assert(bookFront(pan,...pan.p.slice(2,6)));
assert(!shops.all().some(t=>t.t==='Pan'));
assert(BAZAAR_TOUR.some(n=>n.p.every((x,i)=>x===panPoint(-2.4,0)[i])));
assert.deepEqual(BAZAAR_TOUR.at(-1).p,panPoint(0,-4));
console.log('Kamera koordinatları, tur durakları, Pan girişi ve fotoğraf dosyaları kontrol edildi.');

import {lookFor} from '../kiyafet.js';
import {isFoodFront} from '../sokak1690.js';
assert.equal(STOPS[18].id,'1690');
assert.equal(FOOD_TOUR[0].stop,18);
assert(existsSync(new URL('../models/dukkan1690.jpg',import.meta.url)));
let foodWalls=0;
for(const {p} of data.buildings){
  for(let k=0;k<p.length;k+=2)if(isFoodFront(p[k],p[k+1],p[(k+2)%p.length],p[(k+3)%p.length]))foodWalls++;
}
assert.equal(foodWalls,4);
for(let i=0;i<6;i++){
  const outfits=Array.from({length:17},(_,j)=>lookFor(i+6*j));
  assert.equal(new Set(outfits.map(a=>a.shirt)).size,17);
  assert.equal(new Set(outfits.map(a=>a.pattern)).size,7);
  assert(new Set(outfits.map(a=>a.pants)).size>=6);
}
console.log('1690 Sokak cepheleri ve altı yaya modelinin kıyafet çeşitleri kontrol edildi.');

assert.equal(STOPS[19].id,'carsi-camii');
assert.equal(CAMI_TOUR.at(-1).stop,19);
assert.deepEqual(CAMI_TOUR.map(p=>p.p),[cameras.efes.p,cameras.kuyumcular.p,cameras.cami.p]);
assert.equal(data.buildings.filter(b=>b.carsiCami).length,1);
assert.equal(data.roads.filter(r=>r.n==='1722. Sokak').length,1);
for(const name of ['Mira Diamond','mardeluz','Siena Gold','AKAY','ECZANE','Liz Kuyumculuk','Efes']){
  assert(stores.some(t=>t.name===name),name);
}
console.log('1722 Sokak, cami, kuyumcular ve üç kamera konumu doğrulandı.');

assert.equal(STOPS[12].id,'ankara');
assert.deepEqual(SCHOOL_TOUR[0].p,schoolCamera);
assert.equal(data.buildings.filter(b=>b.n===schoolName&&b.l===2).length,1);
assert.equal(data.roads.find(r=>r.n===streetName).k,'living_street');
assert(Math.abs(schoolLocal(...schoolGate)[1]+5.4)<1e-6);
assert(SCHOOL_TOUR.slice(1).every(n=>schoolLocal(...n.p)[1]<0));
for(const t of ['Kazan Köfte','Mesut İletişim','Peynir Diyarı','MİGROS'])assert(stores.some(s=>s.name===t),t);
console.log('Ankara İlkokulu durağı, kapı konumu, avlu rotası ve Ulvi Başman cepheleri doğrulandı.');

assert.equal(STOPS[20].id,'alaybey');
assert.equal(data.areas.length,rawMap.areas.length-2);
assert.equal(data.buildings.filter(b=>b.alaybey).length,3);
const noop=()=>{};
for(const lowPower of [false,true]){
  const model=addAlaybey({box:noop,cyl:noop,put:noop,textSign:noop,tree:noop,storefront:noop,lowPower});
  assert(model.cars.length&&model.diners.length);
  assert(model.blocked(90,-583));
  for(let i=1;i<ALAYBEY_TOUR.length;i++){
    const [x,z]=ALAYBEY_TOUR[i-1].p,[a,b]=ALAYBEY_TOUR[i].p;
    const steps=Math.ceil(Math.hypot(a-x,b-z)*10);
    for(let j=0;j<=steps;j++)assert(!model.blocked(x+(a-x)*j/steps,z+(b-z)*j/steps),'Alaybey rota kesimi '+i);
  }
}
console.log('Alaybey İZBAN, Migros arkası ve meydan geçişi doğrulandı.');
