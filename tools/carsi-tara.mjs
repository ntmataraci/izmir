// node tools/carsi-tara.mjs — çevrimdışı. Google bağlantıları elle kontrol içindir.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import rawMap from '../data/karsiyaka_osm.js';
import {refineCamiArea} from '../cami-plan.js';
import {ulviMap} from '../ulvi-plan.js';
const osm=ulviMap(refineCamiArea(rawMap));
import {planShops,inBazaar} from '../carsi.js';
import {fromLatLon,toLatLon} from '../googlemap.js';
import {foodFronts} from '../sokak1690.js';
import {bookFront} from '../kitabevi.js';
import {cameras} from '../carsi-rota.js';

const stores=planShops(osm.signs,osm),edges=[];
// Özel tezgâhların konumlarını 3B sahneyle aynı kaynaktan al.
for(const [x,z,a,b,,name] of foodFronts){
  const row=[{x:(x+a)/2,z:(z+b)/2,width:Math.hypot(a-x,b-z),name}];
  edges.push({x,z,dx:a-x,dz:b-z,row});
}
for(const building of osm.buildings){
  const {p,shop,l}=building;
  for(let i=0;i<p.length;i+=2){
    const x=p[i],z=p[i+1],a=p[(i+2)%p.length],b=p[(i+3)%p.length];
    if(!inBazaar((x+a)/2,(z+b)/2))continue;
    const row=bookFront(building,x,z,a,b)?[{x:-154.72,z:-158.63,width:9.2,name:"Pan Kitabevi"}]:shop&&l>1&&Math.hypot(a-x,b-z)>=2.4?stores.layout(x,z,a,b):[];
    edges.push({x,z,dx:a-x,dz:b-z,row});
  }
}
// Kaldırımın ötesinde ışının ilk kestiği cephe. Kavşaklarda uzaktaki binaları atla.
function front(x,z,u,v){
  let distance=17,name='';
  for(const edge of edges){
    const {dx,dz,row}=edge, det=u*dz-v*dx;
    if(Math.abs(det)<1e-7)continue;
    const rx=edge.x-x,rz=edge.z-z;
    const d=(rx*dz-rz*dx)/det,t=(rx*v-rz*u)/det;
    if(t<0||t>1||d<0||d>=distance)continue;
    distance=d;
    name=row.find(s=>Math.hypot(x+d*u-s.x,z+d*v-s.z)<=s.width/2+.001)?.name||'';
  }
  return [distance<17?distance.toFixed(2):'',name];
}
const p=osm.roads.find(r=>r.n==='Kemal Paşa Caddesi'&&r.p.length>10).p;
const line=[];
for(let i=0;i<p.length;i+=2)line.push(p.slice(i,i+2));
const header='kaynak;metre;enlem;boylam;x_dogu;z_guney;sol_m;sol_isletme;sag_m;sag_isletme;Street_View';
const output=[header];
function record(id,x,z,dx,dz,m='',heading){
  const {lat,lon}=toLatLon(x,z);
  const [a,b]=fromLatLon(lat,lon);
  assert(Math.hypot(a-x,b-z)<1e-5);
  const angle=heading??Math.round((360+Math.atan2(dx,-dz)*180/Math.PI)%360);
  const pos=[lat.toFixed(7),lon.toFixed(7)];
  const url='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+pos.join(',')+'&heading='+angle;
  output.push([id,m,...pos,x.toFixed(2),z.toFixed(2),...front(x,z,dz,-dx),...front(x,z,-dz,dx),url].join(';'));
}
let length=0,step=0;
for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[a,b]=line[i],len=Math.hypot(a-x,b-z);
  const dx=(a-x)/len,dz=(b-z)/len;
  while(step<length+len){
    record('OSM',x+dx*(step-length),z+dz*(step-length),dx,dz,step);
    step+=4;
  }
  length+=len;
}
const n=output.length-1;
for(const [key,{p,heading}] of Object.entries(cameras)){
  const rad=heading*Math.PI/180;
  record(key,...p,Math.sin(rad),-Math.cos(rad),'',heading);
}
fs.writeFileSync(new URL('../data/carsi-tarama.csv',import.meta.url),'\ufeff'+output.join('\n')+'\n');
console.log(Math.round(length)+' m, '+n+' yol kesiti, '+(output.length-n-1)+' referans kamerası.');
