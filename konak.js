import * as T from './vendor/three.module.min.js';
import {KONAK as K} from './data/konak_osm.js';
import {AX,AZ} from './alsancak.js';
import {konakGround} from './asansor.js';

// Konak: Konak İskelesi'nin arkası. Konak Meydanı, Saat Kulesi, Konak (Yalı) Camii, Hükümet Konağı
// ve Kemeraltı'nın girişi. Binalar ve sokaklar OSM'den (tools/konak_hazirla.py); zemin
// kıyıda düz, içeri doğru Karataş sınırındaki gerçek yamaçla yükselir (asansor.js konakGround).

const W=([u,v])=>[AX+u,AZ+v];
const smooth=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)};
const hash=n=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x)};
function pip(x,z,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const xi=p[i][0],zi=p[i][1],xj=p[j][0],zj=p[j][1];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
function area(p){let a=0;for(let i=0;i<p.length;i++){const [x1,z1]=p[i],[x2,z2]=p[(i+1)%p.length];a+=x1*z2-x2*z1}return a/2}
function segDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz;let t=L?((px-ax)*dx+(pz-az)*dz)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-ax-t*dx,pz-az-t*dz)}

let region=K.region.map(W);
if(area(region)>0)region=region.reverse();
let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
for(const [x,z] of region){minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z)}
const inRegion=(x,z)=>x>minX&&x<maxX&&z>minZ&&z<maxZ&&pip(x,z,region);

// Zemin ızgarası (8 m); yükseklik sorgusu ağla aynı üçgenleri kullanır.
const GS=8,gx0=Math.floor(minX/GS)*GS-GS,gz0=Math.floor(minZ/GS)*GS-GS;
const gnx=Math.ceil((maxX-gx0)/GS)+2,gnz=Math.ceil((maxZ-gz0)/GS)+2;
const gh=new Float32Array(gnx*gnz);
for(let j=0;j<gnz;j++)for(let i=0;i<gnx;i++)gh[j*gnx+i]=konakGround(gx0+i*GS,gz0+j*GS);
export function konakHeight(x,z){
  const fx=(x-gx0)/GS,fz=(z-gz0)/GS,i=Math.floor(fx),j=Math.floor(fz);
  if(i<0||j<0||i>=gnx-1||j>=gnz-1)return konakGround(x,z);
  const u=fx-i,v=fz-j,a=gh[j*gnx+i],b=gh[j*gnx+i+1],c=gh[(j+1)*gnx+i+1],d=gh[(j+1)*gnx+i];
  return u>=v?a+(b-a)*u+(c-b)*v:a+(d-a)*v+(c-d)*u;
}

export function buildKonak({scene,Builder,colorOf,put,box,tree,palm,textSign,mats,lowPower=false}){
  const {facade,plain,roof,tile,ground:paving,asphalt,stone,grass:grassMat}=mats;
  const white=colorOf(0xffffff);

  // ------------------------------------------------ zemin
  {
    const pos=[],col=[],uv=[],idx=[],map=new Int32Array(gnx*gnz).fill(-1);
    const base=colorOf(0xc9c2b6),hill=colorOf(0xb7ab95),tmp=new T.Color();
    const vert=(i,j)=>{
      const k=j*gnx+i;if(map[k]>=0)return map[k];
      const x=gx0+i*GS,z=gz0+j*GS,h=gh[k];
      tmp.copy(base).lerp(hill,smooth(2,30,h)*.7);
      pos.push(x,h,z);col.push(tmp.r,tmp.g,tmp.b);uv.push(x/3,z/3);
      return map[k]=pos.length/3-1;
    };
    for(let j=0;j<gnz-1;j++)for(let i=0;i<gnx-1;i++){
      const x=gx0+(i+.5)*GS,z=gz0+(j+.5)*GS;
      if(!inRegion(x,z))continue;
      const a=vert(i,j),b=vert(i+1,j),c=vert(i+1,j+1),d=vert(i,j+1);
      idx.push(a,c,b,a,d,c);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    const m=new T.Mesh(geo,stone);m.receiveShadow=true;scene.add(m);
    // Arka ve yan kenarlar: zemin yükseldiğinde boşluk görünmesin (etek duvarı).
    const skirt=new Builder(),sc=colorOf(0xa89c86);
    for(let i=0;i<region.length;i++){
      const [ax,az]=region[i],[bx,bz]=region[(i+1)%region.length],len=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(len/10));
      for(let k=0;k<n;k++){
        const x0=ax+(bx-ax)*k/n,z0=az+(bz-az)*k/n,x1=ax+(bx-ax)*(k+1)/n,z1=az+(bz-az)*(k+1)/n;
        const top=Math.min(konakHeight(x0,z0),konakHeight(x1,z1));
        if(top>.4)skirt.wall(x0,z0,x1,z1,-3,top,0,len/n/4,0,1,sc);
      }
    }
    skirt.mesh(stone,{cast:false});
  }

  // ------------------------------------------------ meydanlar ve çimler
  const sq=new Builder(),gr=new Builder();
  const flatOn=(b,p,lift,col,s)=>{const w=p.map(W),cx=w.reduce((a,q)=>a+q[0],0)/w.length,cz=w.reduce((a,q)=>a+q[1],0)/w.length;b.flat(area(w)>0?w:w.slice().reverse(),konakHeight(cx,cz)+lift,col,s)};
  for(const p of K.squares)flatOn(sq,p,.03,colorOf(0xe6dccb),2.5);
  for(const p of K.grass)flatOn(gr,p,.05,white,4);
  sq.mesh(paving,{cast:false});gr.mesh(grassMat,{cast:false});

  // ------------------------------------------------ sokaklar
  const WIDTH={primary:13,primary_link:7,secondary:10,tertiary:8,residential:5.5,unclassified:5.5,living_street:4.5,pedestrian:4.5,service:3.5,footway:2.2,steps:2.6,path:1.8,cycleway:2};
  const order={footway:0,path:0,cycleway:0,steps:1,service:2,pedestrian:3,living_street:3,residential:4,unclassified:4,tertiary:5,secondary:6,primary_link:7,primary:8};
  const rb={asphalt:new Builder(),paving:new Builder(),stone:new Builder()};
  function drape(bld,pts,w,lift,vLen){
    const dense=[];
    for(let i=0;i<pts.length-1;i++){
      const [ax,az]=pts[i],[bx,bz]=pts[i+1],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/4));
      for(let k=0;k<n;k++)dense.push([ax+(bx-ax)*k/n,az+(bz-az)*k/n]);
    }
    dense.push(pts.at(-1));
    const base=bld.p.length/3;let acc=0;
    for(let i=0;i<dense.length;i++){
      const [x,z]=dense[i];if(i)acc+=Math.hypot(x-dense[i-1][0],z-dense[i-1][1]);
      const p=dense[Math.max(0,i-1)],q=dense[Math.min(dense.length-1,i+1)];
      let tx=q[0]-p[0],tz=q[1]-p[1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
      const nx=-tz*w/2,nz=tx*w/2,hc=konakHeight(x,z);
      bld.vert(x+nx,Math.max(konakHeight(x+nx,z+nz),hc-.3)+lift,z+nz,0,1,0,0,acc/vLen,white);
      bld.vert(x-nx,Math.max(konakHeight(x-nx,z-nz),hc-.3)+lift,z-nz,0,1,0,1,acc/vLen,white);
    }
    for(let i=0;i<dense.length-1;i++){
      const a=base+i*2,b=a+1,c=a+3,d=a+2,P=bld.p;
      const ny=(P[3*b+2]-P[3*a+2])*(P[3*c]-P[3*a])-(P[3*b]-P[3*a])*(P[3*c+2]-P[3*a+2]);
      if(ny>0)bld.i.push(a,b,c,a,c,d);else bld.i.push(a,c,b,a,d,c);
    }
  }
  for(const r of [...K.roads].sort((a,b)=>(order[a.k]??0)-(order[b.k]??0))){
    const kind=r.k==='steps'?'stone':['footway','path','pedestrian','cycleway'].includes(r.k)?'paving':'asphalt';
    drape(rb[kind],r.p.map(W),WIDTH[r.k]||4,.08+(order[r.k]??0)*.012,kind==='asphalt'?8:4);
  }
  rb.asphalt.mesh(asphalt,{cast:false});rb.paving.mesh(paving,{cast:false});rb.stone.mesh(stone,{cast:false});

  // ------------------------------------------------ binalar
  const facB=facade.map(()=>new Builder()),plainB=new Builder(),roofB=new Builder(),tileB=new Builder();
  const PAL=[0xf1ece1,0xe9dfcc,0xf3e6c8,0xdcd2c0,0xeadbc0,0xd9cbb4,0xf0e8dc,0xe4d2b0,0xcfd6d6,0xe8d6c8];
  const HAN=[0xd9b98f,0xcfa77a,0xe0c9a0,0xc99a6e];   // Kemeraltı hanları: taş ve sıva
  const blocks=[],cell=new Map(),CELL=24,key=(i,j)=>i*100003+j;
  const clock=K.clock?W(K.clock):null;
  for(const [bi,b] of K.buildings.entries()){
    let poly=b.p.map(W);
    const cx=poly.reduce((s,p)=>s+p[0],0)/poly.length,cz=poly.reduce((s,p)=>s+p[1],0)/poly.length;
    if(clock&&Math.hypot(cx-clock[0],cz-clock[1])<9)continue;
    if(area(poly)>0)poly=poly.slice().reverse();
    const A=Math.abs(area(poly)),r1=hash(bi*1.7+3),r2=hash(bi*3.1+9),r3=hash(bi*.37+17);
    const gs=poly.map(([x,z])=>konakHeight(x,z)),gmin=Math.min(...gs),gmax=Math.max(...gs);
    const name=b.n||'',mosque=b.t==='mosque',yali=name==='Konak Camii',han=/Han|Çarşı|Pasaj/.test(name);
    let levels=b.l??(A<60?2:A<150?2+Math.floor(r1*3):A<450?3+Math.floor(r1*3):4+Math.floor(r1*4));
    if(mosque)levels=yali?1:2;
    if(b.t==='civic')levels=3;
    if(han&&!b.l)levels=2;
    const story=yali?4.2:3.1,top=gmax+levels*story,base=gmin-1;
    const floors=Math.max(1,Math.round((top-base)/3.05));
    const style=b.t==='civic'?1:han?3:r3<.45?0:r3<.8?2:r3<.93?1:3;
    const hex=yali?0x5f8fb4:mosque?0xece6da:b.t==='civic'?0xe8cdb0:b.t==='parking'?0xbdbab3:han?HAN[Math.floor(r2*HAN.length)]:PAL[Math.floor(r2*PAL.length)];
    const col=colorOf(hex);
    const rowOff=Math.floor(r1*4),colOff=Math.floor(r2*4);
    const pitched=!mosque&&b.t!=='parking'&&(han||b.t==='civic'||(levels<=3&&A<300&&r2<.5));
    for(let i=0;i<poly.length;i++){
      const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%poly.length];
      const len=Math.hypot(bx-ax,bz-az),nb=len>=2.4?Math.max(1,Math.round(len/3.4)):0;
      if(mosque||b.t==='parking')plainB.wall(ax,az,bx,bz,base,top,0,1,0,1,col);
      else facB[style].wall(ax,az,bx,bz,base,top,nb?colOff/4:.01,nb?(colOff+nb)/4:.05,rowOff/4,(rowOff+floors)/4,col);
      if(!pitched&&!mosque&&!lowPower){
        plainB.wall(ax,az,bx,bz,top,top+.8,0,1,0,1,col);
        plainB.wall(bx,bz,ax,az,top,top+.8,0,1,0,1,colorOf(0xb9b3a8));
      }
      if(yali)plainB.wall(ax,az,bx,bz,top-.5,top,0,1,0,1,colorOf(0xf1ede2));
    }
    if(pitched){
      const apex=top+Math.min(.3*Math.sqrt(A),4),rc=colorOf([0xffffff,0xf0e0d6,0xe6cfc2][Math.floor(r3*3)]);
      for(let i=0;i<poly.length;i++){const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%poly.length];tileB.tri3([ax,top,az],[bx,top,bz],[cx,apex,cz],rc,4)}
    }else{
      roofB.flat(poly,top+(mosque?0:.02),colorOf(0xd6d2ca));
      if(!mosque&&!lowPower&&b.t!=='parking'&&r1<.5&&A>60)put('cyl',0xe8e6df,cx+(r2-.5)*3,top+.65,cz+(r3-.5)*3,.55,1.3,.55);
    }
    if(mosque){
      const r=Math.min(Math.sqrt(A)*(yali?.45:.33),yali?5.2:7.5);
      put('sphere',yali?0x7e95a0:0x8c9aa0,cx,top,cz,r,r*.82,r);
      put('cyl',0xd9b45a,cx,top+r*.82+.5,cz,.07,1,.07);
      const [mx,mz]=poly[0],mh=yali?16:22;
      put('cyl',yali?0x5f8fb4:0xf2efe6,mx,(base+top+mh)/2,mz,yali?.8:1.05,top+mh-base,yali?.8:1.05);
      put('cone',0x8c9aa0,mx,top+mh+2,mz,yali?.9:1.15,4,yali?.9:1.15);
      put('cyl',0xe9e4d7,mx,top+mh*.7,mz,yali?1.2:1.55,.5,yali?1.2:1.55);
    }
    const id=blocks.push(poly)-1;
    let bx0=Infinity,bz0=Infinity,bx1=-Infinity,bz1=-Infinity;
    for(const [x,z] of poly){bx0=Math.min(bx0,x);bz0=Math.min(bz0,z);bx1=Math.max(bx1,x);bz1=Math.max(bz1,z)}
    for(let i=Math.floor(bx0/CELL);i<=Math.floor(bx1/CELL);i++)for(let j=Math.floor(bz0/CELL);j<=Math.floor(bz1/CELL);j++){
      const k=key(i,j);if(!cell.has(k))cell.set(k,[]);cell.get(k).push(id);
    }
  }
  facB.forEach((bl,i)=>bl.mesh(facade[i]));plainB.mesh(plain);roofB.mesh(roof,{cast:false});tileB.mesh(tile);
  function insideBuilding(x,z,pad=.35){
    const ids=cell.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));
    if(!ids)return false;
    for(const id of ids){
      const p=blocks[id];
      if(pip(x,z,p))return true;
      for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];if(segDist(x,z,p[i][0],p[i][1],q[0],q[1])<pad)return true}
    }
    return false;
  }

  // ------------------------------------------------ Saat Kulesi (1901): sekizgen, dört katlı, çevresinde dört çeşme
  if(clock){
    const [x,z]=clock,y=konakHeight(x,z),cream=0xefe4cf,band=0xd6c6a8,dark=0x4b5a60;
    put('cyl',0xdcd2c0,x,y+.25,z,6.6,.5,6.6);
    put('cyl',band,x,y+.62,z,4.2,.25,4.2);
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2+Math.PI/4,fx=x+Math.sin(a)*4.9,fz=z+Math.cos(a)*4.9;
      put('cyl',0xe9e0cf,fx,y+.8,fz,1.05,.6,1.05);put('cyl',0x6d98a6,fx,y+1.12,fz,.85,.06,.85);
      put('cyl',cream,fx,y+1.7,fz,.28,1.4,.28);put('sphere',band,fx,y+2.55,fz,.42,.42,.42);
    }
    const stage=(r0,y0,y1,arches)=>{
      put('cyl',cream,x,(y0+y1)/2,z,r0,y1-y0,r0);
      put('cyl',band,x,y1+.2,z,r0+.35,.4,r0+.35);
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4,ax=x+Math.sin(a)*(r0-.02),az=z+Math.cos(a)*(r0-.02);
        if(arches)box(dark,ax,(y0+y1)/2+.2,az,r0*.42,(y1-y0)*.55,.12,a);
        put('cyl',band,x+Math.sin(a+Math.PI/8)*r0,(y0+y1)/2,z+Math.cos(a+Math.PI/8)*r0,.16,y1-y0,.16);
      }
    };
    stage(2.7,y+.75,y+7.4,true);stage(2.35,y+7.8,y+13.2,true);stage(2.05,y+13.6,y+18.2,true);stage(1.8,y+18.6,y+22.2,false);
    // Saat kadranları
    const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d');
    g.fillStyle='#f7f2e4';g.beginPath();g.arc(64,64,60,0,Math.PI*2);g.fill();g.lineWidth=6;g.strokeStyle='#3c4a50';g.stroke();
    for(let k=0;k<12;k++){const a=k*Math.PI/6;g.lineWidth=k%3?3:6;g.beginPath();g.moveTo(64+Math.sin(a)*46,64-Math.cos(a)*46);g.lineTo(64+Math.sin(a)*55,64-Math.cos(a)*55);g.stroke()}
    g.lineWidth=6;g.beginPath();g.moveTo(64,64);g.lineTo(64+26,64-14);g.stroke();g.lineWidth=4;g.beginPath();g.moveTo(64,64);g.lineTo(64-6,64-44);g.stroke();
    const face=new T.CanvasTexture(cv);face.colorSpace=T.SRGBColorSpace;
    const fm=new T.MeshStandardMaterial({map:face,alphaTest:.5,roughness:.5}),fg=new T.PlaneGeometry(1.9,1.9);
    for(let k=0;k<4;k++){const a=k*Math.PI/2,m=new T.Mesh(fg,fm);m.position.set(x+Math.sin(a)*1.83,y+20.4,z+Math.cos(a)*1.83);m.rotation.y=a;scene.add(m)}
    put('cyl',band,x,y+22.6,z,2.1,.3,2.1);
    put('cyl',cream,x,y+23.5,z,1.15,1.6,1.15);
    for(let k=0;k<8;k++){const a=k*Math.PI/4;box(dark,x+Math.sin(a)*1.13,y+23.5,z+Math.cos(a)*1.13,.42,1,.08,a)}
    put('sphere',0x9aa6a8,x,y+24.3,z,1.25,1.1,1.25);
    put('cyl',0xd9b45a,x,y+25.9,z,.08,1.4,.08);put('sphere',0xd9b45a,x,y+26.6,z,.22,.22,.22);
    textSign('İzmir Saat Kulesi · 1901',x,y+1.15,z+6.75,3.2,.32,0,'#efe6d2','#5a2f22');
  }

  // ------------------------------------------------ ağaçlar: OSM ağaçları + meydan kenarında palmiyeler
  for(const t of K.trees){const [x,z]=W(t);if(!insideBuilding(x,z,1.5))tree(x,z,5+hash(x)*3,konakHeight(x,z))}
  if(clock&&palm){
    for(let k=0;k<10;k++){const a=k*Math.PI/5+.3,x=clock[0]+Math.sin(a)*18,z=clock[1]+Math.cos(a)*18;
      if(inRegion(x,z)&&!insideBuilding(x,z,2))palm(x,z,7+hash(k)*2,konakHeight(x,z))}
  }

  // ------------------------------------------------ yürüyüşçüler: meydan ve yaya sokakları
  const walkPaths=[];
  for(const r of K.roads){
    if(!['pedestrian','living_street','residential'].includes(r.k)||r.p.length<2)continue;
    const pts=r.p.map(W);let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
    if(len>40)walkPaths.push(pts);
  }
  walkPaths.sort((a,b)=>Math.hypot(a[0][0]-(clock?.[0]??0),a[0][1]-(clock?.[1]??0))-Math.hypot(b[0][0]-(clock?.[0]??0),b[0][1]-(clock?.[1]??0)));
  walkPaths.length=Math.min(walkPaths.length,lowPower?6:18);

  // ------------------------------------------------ sorgular
  return {
    walkPaths,
    isLand:(x,z)=>inRegion(x,z),
    height:(x,z)=>inRegion(x,z)?konakHeight(x,z)+.02:null,
    canWalk(x,z){
      if(!inRegion(x,z))return null;
      if(clock&&Math.hypot(x-clock[0],z-clock[1])<3.4)return false;
      return !insideBuilding(x,z);
    },
    count:blocks.length
  };
}
