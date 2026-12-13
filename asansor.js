import * as T from './vendor/three.module.min.js';
import {KARATAS as K} from './data/asansor_osm.js';
import {AX,AZ} from './alsancak.js';

// Karataş ve Tarihi Asansör (1907). Yürüyerek ulaşılmaz: taksi veya keşif listesiyle gelinir.
// Veri Kordon ile aynı yerel çerçevededir (dünya = AX+u, AZ+v); arazi SRTM'den, binalar ve
// sokaklar OSM'den gelir. Asansörün çevresinde arazi gerçek yar gibi keskinleştirilir:
// alt sokak (Dario Moreno Sokağı) ile üst teras arasında 50 metre.

export const LOW=9, HIGH=59;
const W=([u,v])=>[AX+u,AZ+v];
const smooth=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)};
function pip(x,z,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const xi=p[i][0],zi=p[i][1],xj=p[j][0],zj=p[j][1];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
function area(p){let a=0;for(let i=0;i<p.length;i++){const [x1,z1]=p[i],[x2,z2]=p[(i+1)%p.length];a+=x1*z2-x2*z1}return a/2}
function segDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz;let t=L?((px-ax)*dx+(pz-az)*dz)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-ax-t*dx,pz-az-t*dz)}
function polyDist(x,z,pts){let d=Infinity;for(let i=0;i<pts.length-1;i++)d=Math.min(d,segDist(x,z,...pts[i],...pts[i+1]));return d}
const hash=n=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x)};

// ---------------------------------------------------------------- asansör kulesinin çerçevesi
const terrainPoly=K.terrain.map(W), coastPts=K.coast.map(W);
const liftPoly=K.lift.map(W);
const L=(()=>{
  const cx=liftPoly.reduce((s,p)=>s+p[0],0)/liftPoly.length,cz=liftPoly.reduce((s,p)=>s+p[1],0)/liftPoly.length;
  // Denize bakan yön: en yakın kıyı noktası; kulenin kenarlarından ona en yakın eksen seçilir.
  let best=null,bd=Infinity;
  for(const p of coastPts){const d=Math.hypot(p[0]-cx,p[1]-cz);if(d<bd){bd=d;best=p}}
  let sx=best[0]-cx,sz=best[1]-cz;const sl=Math.hypot(sx,sz);sx/=sl;sz/=sl;
  const [a,b]=liftPoly;let ex=b[0]-a[0],ez=b[1]-a[1];const el=Math.hypot(ex,ez);ex/=el;ez/=el;
  const axes=[[ex,ez],[-ez,ex],[-ex,-ez],[ez,-ex]];
  const [nx,nz]=axes.reduce((m,q)=>q[0]*sx+q[1]*sz>m[0]*sx+m[1]*sz?q:m);
  const tx=-nz,tz=nx;
  let hn=0,ht=0;for(const [x,z] of liftPoly){hn=Math.max(hn,Math.abs((x-cx)*nx+(z-cz)*nz));ht=Math.max(ht,Math.abs((x-cx)*tx+(z-cz)*tz))}
  return {cx,cz,nx,nz,tx,tz,hn,ht};
})();
// Yerel kule koordinatları: s denize doğru (ön yüz s=0), a yar boyunca.
const local=(x,z)=>{const dx=x-L.cx,dz=z-L.cz;return [dx*L.nx+dz*L.nz-L.hn,dx*L.tx+dz*L.tz]};
const toWorld=(s,a)=>[L.cx+L.nx*(s+L.hn)+L.tx*a,L.cz+L.nz*(s+L.hn)+L.tz*a];
const BACK=-2*L.hn, EDGE=BACK-6, TERR=EDGE-18, TERR_A=16, BRIDGE_A=1.7;
const faceYaw=(dx,dz)=>Math.atan2(-dx,-dz); // ileri yönü (dx,dz) yapan yaw
export const LIFT={
  door:toWorld(2.2,0), cabin:toWorld(-L.hn,0), topDoor:toWorld(EDGE-1.6,0), view:toWorld(EDGE-1.5,7.25),
  seaYaw:faceYaw(L.nx,L.nz), landYaw:faceYaw(-L.nx,-L.nz), low:LOW, high:HIGH
};
const morenoRoad=K.roads.find(r=>/Moreno/.test(r.n||''));
const moreno=morenoRoad?morenoRoad.p.map(W):[LIFT.door,toWorld(40,0)];
if(Math.hypot(moreno[0][0]-L.cx,moreno[0][1]-L.cz)>Math.hypot(moreno.at(-1)[0]-L.cx,moreno.at(-1)[1]-L.cz))moreno.reverse();
{const [x0,z0]=moreno[0],[x1,z1]=moreno[Math.min(2,moreno.length-1)];LIFT.streetYaw=faceYaw(x1-x0,z1-z0)}
LIFT.street=moreno[Math.min(moreno.length-1,Math.floor(moreno.length/2))];

// ---------------------------------------------------------------- arazi yüksekliği
const G=K.grid;
function dem(x,z){
  const fi=Math.min(G.nu-1.001,Math.max(0,(x-AX-G.u0)/G.step)),fj=Math.min(G.nv-1.001,Math.max(0,(z-AZ-G.v0)/G.step));
  const i=Math.floor(fi),j=Math.floor(fj),ti=fi-i,tj=fj-j,h=(a,b)=>G.h[b*G.nu+a]/10;
  return h(i,j)*(1-ti)*(1-tj)+h(i+1,j)*ti*(1-tj)+h(i,j+1)*(1-ti)*tj+h(i+1,j+1)*ti*tj;
}
const SEAM_X=AX-2785;
// Konak (konak.js): kıyıda düz, içeri doğru Karataş sınırındaki gerçek yamaçla yükselir;
// doğuda (Kemeraltı, Pasaport) yükselme azalır ve u = -2134'te Kordon zeminine iner.
const SEAM_V0=AZ+260;
export function konakGround(x,z){
  const col=SEAM_X-5,rise=Math.max(0,dem(col,z)-dem(col,SEAM_V0))*smooth(SEAM_V0,SEAM_V0+160,z),u=x-AX;
  return .075+rise*(.3+.7*(1-smooth(-2785,-2560,u)))*(1-smooth(-2300,-2134,u));
}
function ground(x,z){
  let h=dem(x,z);
  const [s,a]=local(x,z);
  const w=(1-smooth(60,170,Math.abs(a)))*(1-smooth(120,260,Math.abs(s)));
  if(w>0){
    const k=smooth(EDGE,BACK,s),up=Math.max(h,HIGH),lo=Math.min(h,LOW);
    h+=(up+(lo-up)*k-h)*w;
  }
  if(s<=EDGE+.5){const tw=(1-smooth(TERR_A,TERR_A+5,Math.abs(a)))*smooth(TERR-5,TERR,s);h+=(HIGH-h)*tw}
  // Kıyı: kara rıhtımın üstünde; Kordon/Konak ile birleştiği yerde onların zeminine iner.
  const seam=smooth(SEAM_X,SEAM_X-90,x),edge=konakGround(SEAM_X,z);
  return edge+(Math.max(h,.95)-edge)*seam;
}
// Arazi ağı iki çözünürlükte: geniş alan 16 m, kulenin çevresi 4 m. Yükseklik sorgusu ağla birebir aynı üçgenleri kullanır.
function makeGrid(x0,z0,nx,nz,step){
  const h=new Float32Array(nx*nz),inside=new Uint8Array(nx*nz);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=x0+i*step,z=z0+j*step,k=j*nx+i;
    inside[k]=pip(x,z,terrainPoly)?1:0;
    // Doğu sınırının ötesindeki köşeler Konak zeminini alır: son hücre Konak'a doğru çökmesin.
    h[k]=inside[k]?ground(x,z):x>SEAM_X-1&&z>AZ+200?konakGround(x,z):-1.6;
  }
  return {x0,z0,nx,nz,step,h,inside};
}
function sampleGrid(g,x,z){
  const fx=(x-g.x0)/g.step,fz=(z-g.z0)/g.step;
  const i=Math.floor(fx),j=Math.floor(fz);
  if(i<0||j<0||i>=g.nx-1||j>=g.nz-1)return null;
  const u=fx-i,v=fz-j,H=g.h,n=g.nx,a=H[j*n+i],b=H[j*n+i+1],c=H[(j+1)*n+i+1],d=H[(j+1)*n+i];
  return u>=v?a+(b-a)*u+(c-b)*v:a+(d-a)*v+(c-d)*u;
}
let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
for(const [x,z] of terrainPoly){minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z)}
const CS=16,FS=4,FINE=144;
const coarse=makeGrid(Math.floor(minX/CS)*CS-CS,Math.floor(minZ/CS)*CS-CS,Math.ceil((maxX-minX)/CS)+3,Math.ceil((maxZ-minZ)/CS)+3,CS);
const fx0=Math.round((L.cx-FINE)/FS)*FS,fz0=Math.round((L.cz-FINE)/FS)*FS;
const fine=makeGrid(fx0,fz0,FINE*2/FS+1,FINE*2/FS+1,FS);
const inFine=(x,z)=>x>fine.x0+FS&&z>fine.z0+FS&&x<fine.x0+(fine.nx-2)*FS&&z<fine.z0+(fine.nz-2)*FS;
export function groundAt(x,z){return (inFine(x,z)?sampleGrid(fine,x,z):null)??sampleGrid(coarse,x,z)??-1.6}
export function inKaratas(x,z){return x>minX&&x<maxX&&z>minZ&&z<maxZ&&pip(x,z,terrainPoly)}

// ---------------------------------------------------------------- kurulum
export function buildAsansor({scene,Builder,colorOf,put,box,cyl,palm,tree,textSign,mats,lampHeadMat,lowPower=false}){
  const {facade,plain,roof,tile,ground:paving,cobble,asphalt,stone}=mats;
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const tex=(c,rep=true)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t};
  let rs=907;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296};

  // ------------------------------------------------ arazi ağı
  const noise=canvas(256,256),ng=noise.getContext('2d');
  ng.fillStyle='#c9c2b4';ng.fillRect(0,0,256,256);
  for(let k=0;k<2600;k++){const l=62+rnd()*26;ng.fillStyle=`hsla(${30+rnd()*30},${8+rnd()*14}%,${l}%,.55)`;ng.fillRect(rnd()*256,rnd()*256,1+rnd()*5,1+rnd()*4)}
  const terrainMat=new T.MeshStandardMaterial({map:tex(noise),vertexColors:true,roughness:.97});
  const cUrban=colorOf(0xc2b8a6),cRock=colorOf(0x8c7a66),cGreen=colorOf(0x7a8a55),cDry=colorOf(0xa79c78),tmp=new T.Color();
  function terrainMesh(g,skip,lift=0){
    const pos=[],col=[],uv=[],idx=[],map=new Int32Array(g.nx*g.nz).fill(-1);
    const vert=(i,j)=>{
      const k=j*g.nx+i;if(map[k]>=0)return map[k];
      const x=g.x0+i*g.step,z=g.z0+j*g.step,h=g.h[k];
      const hx=g.h[j*g.nx+Math.min(g.nx-1,i+1)]-g.h[j*g.nx+Math.max(0,i-1)],hz=g.h[Math.min(g.nz-1,j+1)*g.nx+i]-g.h[Math.max(0,j-1)*g.nx+i];
      const slope=Math.hypot(hx,hz)/(2*g.step);
      const n=hash(Math.floor(x/23)*7.1+Math.floor(z/19)*3.3);
      tmp.copy(cUrban).lerp(n<.35?cGreen:cDry,n<.35?.55:.25).lerp(cRock,smooth(.45,1.1,slope));
      if(h<.5)tmp.lerp(colorOf(0xb7ad97),.6);
      pos.push(x,h+lift,z);col.push(tmp.r,tmp.g,tmp.b);uv.push(x/9,z/9);
      return map[k]=pos.length/3-1;
    };
    for(let j=0;j<g.nz-1;j++)for(let i=0;i<g.nx-1;i++){
      const k=j*g.nx+i;
      if(!(g.inside[k]|g.inside[k+1]|g.inside[k+g.nx]|g.inside[k+g.nx+1]))continue;
      const x=g.x0+(i+.5)*g.step,z=g.z0+(j+.5)*g.step;
      if(skip&&skip(x,z))continue;
      const a=vert(i,j),b=vert(i+1,j),c=vert(i+1,j+1),d=vert(i,j+1);
      idx.push(a,c,b,a,d,c);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,terrainMat);mesh.receiveShadow=true;scene.add(mesh);
    return mesh;
  }
  const hole=(x,z)=>x>fine.x0+CS&&z>fine.z0+CS&&x<fine.x0+(fine.nx-1)*FS-CS&&z<fine.z0+(fine.nz-1)*FS-CS;
  terrainMesh(coarse,hole);
  terrainMesh(fine,null,.03);

  // ------------------------------------------------ kıyı rıhtımı
  const quay=new Builder(),qc=colorOf(0xd8d0bf);
  for(let i=0;i<coastPts.length-1;i++){
    const [ax,az]=coastPts[i],[bx,bz]=coastPts[i+1];
    if(ax>SEAM_X+5||bx>SEAM_X+5)continue;
    // Kara solda (OSM kıyı yönü); wall() normali (-dz,dx) yolun sağına, yani denize bakar.
    quay.wall(ax,az,bx,bz,-1.6,1.05,0,Math.hypot(bx-ax,bz-az)/4,0,.6,qc);
  }
  quay.mesh(stone,{cast:false});

  // ------------------------------------------------ korunan alanlar (kule, teras, köprü)
  const reserved=(x,z)=>{const [s,a]=local(x,z);return (s>TERR-6&&s<4&&Math.abs(a)<TERR_A+3)};
  // ------------------------------------------------ binalar
  const facB=facade.map(()=>new Builder()),plainB=new Builder(),roofB=new Builder(),tileB=new Builder();
  const PAL=[0xf1ece1,0xe9dfcc,0xf3e6c8,0xdcd2c0,0xeadbc0,0xd9cbb4,0xf0e8dc,0xe4d2b0,0xcfd6d6,0xe8d6c8];
  const WARM=[0xd9a05a,0xc96f4a,0xe3c27a,0xb85c3c,0xe8d3a3];
  const blocks=[],cell=new Map(),CELL=24;
  const key=(i,j)=>i*100003+j;
  let count=0;
  for(const [bi,b] of K.buildings.entries()){
    let poly=b.p.map(W);
    if(poly.some(([x,z])=>reserved(x,z)))continue;
    const cx=poly.reduce((s,p)=>s+p[0],0)/poly.length,cz=poly.reduce((s,p)=>s+p[1],0)/poly.length;
    const far=Math.hypot(cx-L.cx,cz-L.cz);
    if(lowPower&&far>900&&hash(bi)<.35)continue;
    if(area(poly)>0)poly=poly.slice().reverse();
    const A=Math.abs(area(poly)),r1=hash(bi*1.7),r2=hash(bi*3.1+5),r3=hash(bi*.37+11);
    const gs=poly.map(([x,z])=>groundAt(x,z)),gmin=Math.min(...gs),gmax=Math.max(...gs);
    if(gmax<.2)continue;
    const nearStreet=polyDist(cx,cz,moreno)<16;
    const mosque=b.t==='mosque';
    let levels=b.l??(A<55?2:A<120?2+Math.floor(r1*3):A<380?4+Math.floor(r1*3):5+Math.floor(r1*4));
    if(nearStreet&&!b.l)levels=Math.min(levels,2+Math.floor(r1*2));
    if(mosque)levels=2;
    const top=gmax+levels*3.05,base=gmin-1.2;
    const floors=Math.max(1,Math.round((top-base)/3.05));
    const style=nearStreet?(r3<.5?1:3):r3<.45?0:r3<.8?2:r3<.93?1:3;
    const col=colorOf(nearStreet?WARM[Math.floor(r2*WARM.length)]:PAL[Math.floor(r2*PAL.length)]);
    const rowOff=Math.floor(r1*4),colOff=Math.floor(r2*4);
    const pitched=!mosque&&(nearStreet||(levels<=3&&A<260&&r2<.55));
    for(let i=0;i<poly.length;i++){
      const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%poly.length];
      const len=Math.hypot(bx-ax,bz-az),nb=len>=2.4?Math.max(1,Math.round(len/3.4)):0;
      if(mosque)plainB.wall(ax,az,bx,bz,base,top,0,1,0,1,colorOf(0xece6da));
      else facB[style].wall(ax,az,bx,bz,base,top,nb?colOff/4:.01,nb?(colOff+nb)/4:.05,rowOff/4,(rowOff+floors)/4,col);
      if(!pitched&&!mosque&&(!lowPower||far<500)){
        plainB.wall(ax,az,bx,bz,top,top+.8,0,1,0,1,col);
        if(far<700)plainB.wall(bx,bz,ax,az,top,top+.8,0,1,0,1,colorOf(0xb9b3a8));
      }
    }
    if(pitched){
      const apex=top+Math.min(.32*Math.sqrt(A),3.4),rc=colorOf([0xffffff,0xf0e0d6,0xe6cfc2][Math.floor(r3*3)]);
      for(let i=0;i<poly.length;i++){const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%poly.length];tileB.tri3([ax,top,az],[bx,top,bz],[cx,apex,cz],rc,4)}
    }else{
      roofB.flat(poly,top+(mosque?0:.02),colorOf(0xd6d2ca));
      if(!mosque&&!lowPower&&r1<.55&&A>60){
        // Çatıda su deposu ve güneş paneli
        put('cyl',0xe8e6df,cx+(r2-.5)*3,top+.65,cz+(r3-.5)*3,.55,1.3,.55);
        if(r2<.5)box(0x24324a,cx-(r3-.5)*4,top+.35,cz+(r1-.5)*4,2.1,.08,1.1,r1*3,-.35);
      }
    }
    if(mosque){
      const r=Math.min(Math.sqrt(A)*.33,7.5);
      put('sphere',0x8c9aa0,cx,top,cz,r,r*.82,r);
      const [mx,mz]=poly[0];
      put('cyl',0xf2efe6,mx,(base+top+22)/2,mz,1.05,top+22-base,1.05);
      put('cone',0x8c9aa0,mx,top+24,mz,1.15,4,1.15);
      put('cyl',0xe9e4d7,mx,top+15,mz,1.55,.6,1.55);
    }
    const ix=Math.floor(cx/CELL),iz=Math.floor(cz/CELL);
    const id=blocks.push(poly)-1;
    let bx0=Infinity,bz0=Infinity,bx1=-Infinity,bz1=-Infinity;
    for(const [x,z] of poly){bx0=Math.min(bx0,x);bz0=Math.min(bz0,z);bx1=Math.max(bx1,x);bz1=Math.max(bz1,z)}
    for(let i=Math.floor(bx0/CELL);i<=Math.floor(bx1/CELL);i++)for(let j=Math.floor(bz0/CELL);j<=Math.floor(bz1/CELL);j++){
      const k=key(i,j);if(!cell.has(k))cell.set(k,[]);cell.get(k).push(id);
    }
    count++;
  }
  facB.forEach((bl,i)=>bl.mesh(facade[i]));plainB.mesh(plain);roofB.mesh(roof,{cast:false});tileB.mesh(tile);
  function insideBuilding(x,z,pad=.35){
    const ids=cell.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));
    if(!ids)return false;
    for(const id of ids){
      const p=blocks[id];
      if(pip(x,z,p))return true;
      if(pad)for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];if(segDist(x,z,p[i][0],p[i][1],q[0],q[1])<pad)return true}
    }
    return false;
  }

  // ------------------------------------------------ sokaklar (araziye serili şeritler)
  const WIDTH={primary:13,primary_link:7,secondary:10,secondary_link:6,tertiary:8,residential:5.5,living_street:4.5,pedestrian:4.5,service:3.5,footway:2.2,steps:2.6,path:1.8,cycleway:2};
  const roadB={asphalt:new Builder(),cobble:new Builder(),paving:new Builder(),stone:new Builder()};
  function drape(bld,pts,w,lift,col,vLen){
    // Noktaları sık örnekle; her nokta kendi zemin yüksekliğini alır.
    const dense=[];
    for(let i=0;i<pts.length-1;i++){
      const [ax,az]=pts[i],[bx,bz]=pts[i+1],len=Math.hypot(bx-ax,bz-az),fineSeg=inFine(ax,az)||inFine(bx,bz);
      const n=Math.max(1,Math.ceil(len/(fineSeg?1.6:5)));
      for(let k=0;k<n;k++)dense.push([ax+(bx-ax)*k/n,az+(bz-az)*k/n]);
    }
    dense.push(pts.at(-1));
    if(dense.length<2)return;
    const base=bld.p.length/3;let acc=0;
    for(let i=0;i<dense.length;i++){
      const [x,z]=dense[i];
      if(i)acc+=Math.hypot(x-dense[i-1][0],z-dense[i-1][1]);
      const p=dense[Math.max(0,i-1)],q=dense[Math.min(dense.length-1,i+1)];
      let tx=q[0]-p[0],tz=q[1]-p[1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
      const nx=-tz*w/2,nz=tx*w/2;
      const ha=groundAt(x+nx,z+nz),hb=groundAt(x-nx,z-nz),hc=groundAt(x,z);
      bld.vert(x+nx,Math.max(ha,hc-.4)+lift,z+nz,0,1,0,0,acc/vLen,col);
      bld.vert(x-nx,Math.max(hb,hc-.4)+lift,z-nz,0,1,0,1,acc/vLen,col);
    }
    for(let i=0;i<dense.length-1;i++){
      const a=base+i*2,b=a+1,c=a+3,d=a+2,P=bld.p;
      const ny=(P[3*b+2]-P[3*a+2])*(P[3*c]-P[3*a])-(P[3*b]-P[3*a])*(P[3*c+2]-P[3*a+2]);
      if(ny>0)bld.i.push(a,b,c,a,c,d);else bld.i.push(a,c,b,a,d,c);
    }
  }
  const order={footway:0,path:0,steps:1,service:2,pedestrian:3,living_street:3,residential:4,tertiary:5,secondary:6,secondary_link:6,primary_link:7,primary:8};
  const roads=[...K.roads].sort((a,b)=>(order[a.k]??0)-(order[b.k]??0));
  const white=colorOf(0xffffff);
  for(const r of roads){
    const pts=r.p.map(W),k=r.k,mor=/Moreno/.test(r.n||'');
    const kind=mor?'cobble':k==='steps'?'stone':k==='footway'||k==='path'||k==='pedestrian'?'paving':'asphalt';
    const lift=.1+(order[k]??0)*.012;
    drape(roadB[kind],pts,mor?5.2:WIDTH[k]||4,lift,white,kind==='asphalt'?8:4);
  }
  roadB.asphalt.mesh(asphalt,{cast:false});roadB.cobble.mesh(cobble,{cast:false});roadB.paving.mesh(paving,{cast:false});roadB.stone.mesh(stone,{cast:false});

  // ------------------------------------------------ dokular: tuğla, korkuluk, panolar
  const brickC=canvas(256,256),bg=brickC.getContext('2d');
  bg.fillStyle='#c9b8a2';bg.fillRect(0,0,256,256);
  for(let y=0;y<256;y+=16)for(let x=-32+((y/16)%2)*16;x<256;x+=32){
    const l=34+rnd()*12;bg.fillStyle=`hsl(${10+rnd()*8},${46+rnd()*14}%,${l}%)`;bg.fillRect(x+1.5,y+1.5,29,13);
  }
  const brickMap=tex(brickC);brickMap.repeat.set(1,1);
  const brick=new T.MeshStandardMaterial({map:brickMap,roughness:.9});
  const brickBuilder=new Builder();
  const lace=canvas(256,128),lg=lace.getContext('2d');
  lg.strokeStyle='#fbfaf5';lg.fillStyle='#fbfaf5';lg.lineWidth=7;
  lg.fillRect(0,0,256,14);lg.fillRect(0,112,256,16);
  for(let x=0;x<256;x+=32){lg.beginPath();lg.ellipse(x+16,64,11,30,0,0,Math.PI*2);lg.stroke();lg.beginPath();lg.arc(x+16,64,5,0,Math.PI*2);lg.fill();lg.fillRect(x-2,14,5,98)}
  const laceMat=new T.MeshStandardMaterial({map:tex(lace),alphaTest:.5,transparent:false,side:T.DoubleSide,roughness:.6});
  const laceMap=laceMat.map;laceMap.colorSpace=T.SRGBColorSpace;
  // Gerçeğe yakın tuğla kule için Builder duvarları (doku ölçeği 2 m).
  function brickBox(s0,s1,a0,a1,y0,y1){
    const c=[toWorld(s1,a0),toWorld(s1,a1),toWorld(s0,a1),toWorld(s0,a0)];
    let poly=c;if(area(poly)>0)poly=poly.slice().reverse();
    for(let i=0;i<4;i++){const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%4];const len=Math.hypot(bx-ax,bz-az);brickBuilder.wall(ax,az,bx,bz,y0,y1,0,len/2,y0/2,y1/2,white)}
    brickBuilder.flat(poly,y1,white,2);
  }
  const yawN=Math.atan2(L.nx,L.nz); // +z'ye bakan düzlemi denize çevirir
  const at=(s,a,y,sx,sy,sz,color,type='box',mat)=>{const [x,z]=toWorld(s,a);put(type,color,x,y,z,sx,sy,sz,0,yawN,0,mat)};
  function plane(map,s,a,y,w,h,ry=yawN,opts={}){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.7,...opts}));
    const [x,z]=toWorld(s,a);m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);return m;
  }

  // ------------------------------------------------ kule
  const hn=L.hn,ht=L.ht;
  brickBox(BACK,0,-ht,ht,LOW-1.5,HIGH);
  // Taş kuşaklar, köşe pilastrları, dar kemerli pencereler
  for(let y=LOW+4.2;y<HIGH-2;y+=7.6)at(BACK/2,0,y,ht*2+.36,.32,hn*2+.36,0xeee6d6);
  for(const sa of [-1,1])for(const ss of [0,BACK]){
    const [x,z]=toWorld(ss+(ss?.18:-.18),sa*(ht-.05));
    put('box',0xa4553f,x,(LOW+HIGH)/2,z,.7,HIGH-LOW+1,.7,0,yawN,0);
  }
  for(let y=LOW+7;y<HIGH-5;y+=7.6)for(const a of [-1.6,0,1.6]){
    at(.06,a,y,.62,2.6,.12,0x2b2622);at(.07,a,y+1.36,.62,.18,.14,0xeee6d6);
  }
  // Giriş: tuğla kemerli kapı, ahşap kanatlar, fenerler, 42 numara
  at(.35,0,LOW+2.2,4.4,4.8,.7,0xb35a43);
  at(.72,0,LOW+1.55,2.5,3.1,.08,0x5a3a22);
  at(.74,0,LOW+1.55,.06,3.1,.1,0x2d1d12);
  at(.73,0,LOW+3.32,2.7,.3,.1,0xeee6d6);
  for(const sa of [-1,1]){
    at(.95,sa*2.05,LOW+2.7,.1,.7,.1,0x1d1d1d);
    at(1.05,sa*2.05,LOW+3.05,.42,.42,.42,0xfff4dc,'sphere',lampHeadMat);
  }
  // Teras kat: kulenin üstündeki tuğla köşk ve beyaz kubbe
  brickBox(BACK+.2,-.2,-ht+.2,ht-.2,HIGH,HIGH+4.2);
  at(BACK/2,0,HIGH+4.25,ht*2+.5,.35,hn*2+.5,0xeee6d6);
  at(BACK/2,0,HIGH+4.4,Math.min(ht,hn)*.98,2.6,Math.min(ht,hn)*.98,0xf2efe8,'sphere');
  at(BACK/2,0,HIGH+8,.06,3.5,.06,0x444444,'cyl');
  // Köşkün kapısı karaya (köprüye) bakar: yeşil tente ve ASANSÖR yazısı
  at(BACK-.25,0,HIGH+1.35,2.2,2.7,.1,0x5a3a22);
  at(BACK-.95,0,HIGH+2.95,4.6,.12,1.5,0x2e6a4a);
  const back=Math.atan2(-L.nx,-L.nz);
  {const [x,z]=toWorld(BACK-1.72,0);textSign('ASANSÖR',x,HIGH+3.1,z,3,.42,back,'#2e6a4a','#f6efd9')}
  {const [x,z]=toWorld(.8,0);textSign('ASANSÖR · 1907',x,LOW+4.2,z,2.8,.42,yawN,'#efe6d2','#7a2f22')}
  brickBuilder.mesh(brick);

  // ------------------------------------------------ köprü ve yar üstü teras
  const deck=new Builder(),dc=colorOf(0xece5d8);
  const rect=(s0,s1,a0,a1,y)=>{let p=[toWorld(s0,a0),toWorld(s1,a0),toWorld(s1,a1),toWorld(s0,a1)];deck.flat(p,y,dc,2.5)};
  rect(EDGE-.4,BACK+.1,-BRIDGE_A,BRIDGE_A,HIGH+.08);
  rect(TERR,EDGE,-TERR_A,TERR_A,HIGH+.07);
  rect(BACK,0,-ht,ht,HIGH+.06);
  deck.mesh(paving,{cast:false});
  at((EDGE+BACK)/2,0,HIGH-.45,BRIDGE_A*2,.9,BACK-EDGE+.6,0xb35a43);
  // Korkuluk: tuğla babalar, beyaz dantel paneller, babaların üstünde beyaz fenerler
  const rail=(s0,a0,s1,a1)=>{
    const [x0,z0]=toWorld(s0,a0),[x1,z1]=toWorld(s1,a1),len=Math.hypot(x1-x0,z1-z0);
    const n=Math.max(1,Math.round(len/3.2));
    for(let i=0;i<=n;i++){
      const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;
      put('box',0xa9533d,x,HIGH+.68,z,.52,1.3,.52,0,yawN,0);
      put('box',0xf4f1ea,x,HIGH+1.38,z,.64,.12,.64,0,yawN,0);
      if(i%2===0){put('sphere',0xfdfbf6,x,HIGH+1.78,z,.26,.36,.26,0,0,0,lampHeadMat);put('cyl',0xf4f1ea,x,HIGH+1.5,z,.09,.25,.09)}
    }
    const m=new T.Mesh(new T.PlaneGeometry(len,1.05),laceMat.clone());
    m.material.map=laceMap.clone();m.material.map.repeat.set(len/2,1);m.material.map.needsUpdate=true;
    m.position.set((x0+x1)/2,HIGH+.6,(z0+z1)/2);m.rotation.y=Math.atan2(z1-z0,x1-x0)*-1;scene.add(m);
  };
  rail(EDGE,-TERR_A,EDGE,-BRIDGE_A-.3);rail(EDGE,BRIDGE_A+.3,EDGE,TERR_A);
  rail(EDGE,-TERR_A,TERR,-TERR_A);rail(EDGE,TERR_A,TERR,TERR_A);
  for(const sa of [-1,1])rail(EDGE,sa*BRIDGE_A,BACK,sa*BRIDGE_A);
  rail(0,-ht,0,ht);
  // Masalar, sandalyeler, saksı palmiyeler, beyaz fenerli direkler
  const diners=[],guests=[];
  const tableAt=(s,a,y,ry,seats=4)=>{
    const [x,z]=toWorld(s,a);
    put('box',0xa77b52,x,y+.74,z,1.2,.06,.8,0,ry,0);put('cyl',0x3a3a3a,x,y+.37,z,.06,.74,.06);
    for(let k=0;k<seats;k++){
      const ang=ry+k*Math.PI/2+(seats===2?Math.PI/2:0),cx=x+Math.sin(ang)*.78,cz=z+Math.cos(ang)*.78;
      put('box',0xc9bca5,cx,y+.45,cz,.46,.06,.46,0,ang,0);put('box',0xc9bca5,cx+Math.sin(ang)*.2,y+.72,cz+Math.cos(ang)*.2,.46,.5,.05,0,ang,0);
      if(rnd()<.45)diners.push({x:cx,y,z:cz,yaw:ang+Math.PI,model:Math.floor(rnd()*6)});
    }
    guests.push([x,z,1.15]);
  };
  for(let s=EDGE-3.2;s>TERR+2.5;s-=3.6)for(let a=-TERR_A+3;a<=TERR_A-3;a+=4.2){
    if(Math.abs(a)<3.2&&s>EDGE-5)continue;
    if(a<-4&&s<TERR+7)continue;
    tableAt(s,a,HIGH+.07,yawN);
  }
  for(const a of [-TERR_A+1,TERR_A-1]){const [x,z]=toWorld(EDGE-1.2,a);put('cyl',0xb46a4a,x,HIGH+.45,z,.55,.8,.55);palm(x,z,3.2,HIGH+.8)}
  for(const a of [-9,-4.5,4.5,9]){const [x,z]=toWorld(TERR+.8,a);put('cyl',0xf4f1ea,x,HIGH+1.9,z,.08,3.8,.08);put('sphere',0xfdfbf6,x,HIGH+3.95,z,.34,.4,.34,0,0,0,lampHeadMat)}
  // Restoran: arka kenarda ahşap çerçeveli cam pavyon ve yeşil tenteler
  const glass=new T.MeshStandardMaterial({color:0x40525a,roughness:.15,metalness:.4,transparent:true,opacity:.55});
  const rest0=TERR+5.5;
  at(TERR+2.6,-TERR_A/2-1,HIGH+1.6,TERR_A-2,3.2,5.6,0x6b4a33);
  {const m=plane(null,rest0+.06,-TERR_A/2-1,HIGH+1.6,TERR_A-2.4,2.9,yawN);m.material=glass}
  for(let a=-TERR_A+1;a<=-2;a+=2.2)at(rest0+.1,a,HIGH+1.6,.12,3.1,.14,0x5a3a22);
  at(rest0+.9,-TERR_A/2-1,HIGH+3.35,TERR_A-1.6,.12,1.9,0x2e6a4a);
  {const [x,z]=toWorld(rest0+.2,-TERR_A/2-1);textSign('ASANSÖR · TERAS',x,HIGH+3.75,z,4.2,.5,yawN,'#2e6a4a','#f6efd9')}
  // Plaket: kulenin ve banisinin hikâyesi
  {const [x,z]=toWorld(EDGE-.42,BRIDGE_A+2.3);textSign('Tarihi Asansör · 1907 · Nesim Levi Bayraklıoğlu',x,HIGH+1.02,z,2.4,.24,back,'#efe6d2','#5a2f22')}

  // ------------------------------------------------ Dario Moreno Sokağı
  const streetGuests=[];
  {
    let acc=0,next=3;
    for(let i=0;i<moreno.length-1;i++){
      const [ax,az]=moreno[i],[bx,bz]=moreno[i+1],len=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/len,tz=(bz-az)/len,nx=-tz,nz=tx;
      while(next<acc+len){
        const t=next-acc,x=ax+tx*t,z=az+tz*t,side=Math.floor(next/7)%2?1:-1;
        if(Math.hypot(x-L.cx,z-L.cz)>9){
          const px=x+nx*side*1.75,pz=z+nz*side*1.75,y=groundAt(px,pz);
          const ry=Math.atan2(tx,tz);
          put('box',0x7b5a3e,px,y+.74,pz,.7,.05,.7,0,ry,0);put('cyl',0x2a2a2a,px,y+.37,pz,.05,.74,.05);
          for(const k of [-1,1]){
            const cx=px+tx*k*.62,cz=pz+tz*k*.62;
            put('box',0x2f3436,cx,y+.45,cz,.42,.05,.42,0,ry,0);put('box',0x2f3436,cx+tx*k*.2,y+.7,cz+tz*k*.2,.42,.48,.04,0,ry,0);
            if(rnd()<.5)diners.push({x:cx,y,z:cz,yaw:Math.atan2(-tx*k,-tz*k),model:Math.floor(rnd()*6)});
          }
          streetGuests.push([px,pz,1.05]);
          // Manolya ağaçları ve dükkân tabelaları
          if(Math.floor(next/7)%3===0){const qx=x-nx*side*2.35,qz=z-nz*side*2.35;tree(qx,qz,6.5+rnd()*2,groundAt(qx,qz))}
        }
        next+=3.5;
      }
      acc+=len;
    }
  }
  // Duvar resimleri ve panolar: duvar düzlemine yapıştırılır
  function wallFor(x,z){
    let best=null,bd=9;
    for(const p of blocks)for(let i=0;i<p.length;i++){
      const q=p[(i+1)%p.length],d=segDist(x,z,p[i][0],p[i][1],q[0],q[1]);
      if(d<bd&&Math.hypot(q[0]-p[i][0],q[1]-p[i][1])>4){bd=d;best=[p[i],q]}
    }
    return best;
  }
  function mural(draw,x,z,w,h,y0=1.3){
    const wall=wallFor(x,z);if(!wall)return;
    const [[ax,az],[bx,bz]]=wall,len=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/len,tz=(bz-az)/len;
    let nx=-tz,nz=tx;const t=Math.max(w/2,Math.min(len-w/2,(x-ax)*tx+(z-az)*tz));
    const px=ax+tx*t,pz=az+tz*t;
    if((x-px)*nx+(z-pz)*nz<0){nx=-nx;nz=-nz}
    const c=canvas(512,Math.round(512*h/w)),g=c.getContext('2d');draw(g,c.width,c.height);
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex(c,false),roughness:.85}));
    m.position.set(px+nx*.12,groundAt(px+nx*1.5,pz+nz*1.5)+y0+h/2,pz+nz*.12);m.rotation.y=Math.atan2(nx,nz);scene.add(m);
  }
  const art=K.art.filter(a=>/Moreno/.test(a.n)).map(a=>({...a,w:W(a.p)}));
  for(const a of art){
    const graffiti=/graffiti/.test(a.n);
    mural((g,w,h)=>{
      if(graffiti){
        const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#1d6f8f');gr.addColorStop(.5,'#e9c46a');gr.addColorStop(1,'#d1495b');
        g.fillStyle=gr;g.fillRect(0,0,w,h);
        for(let k=0;k<26;k++){g.fillStyle=`hsla(${rnd()*360},70%,${45+rnd()*25}%,.55)`;g.beginPath();g.arc(rnd()*w,rnd()*h,10+rnd()*60,0,Math.PI*2);g.fill()}
        g.fillStyle='#14213d';g.beginPath();g.ellipse(w*.3,h*.42,w*.11,h*.2,0,0,Math.PI*2);g.fill();
        g.fillRect(w*.17,h*.2,w*.26,h*.05);g.fillRect(w*.21,h*.08,w*.18,h*.14);
        g.fillStyle='#fdf0d5';g.font=`bold ${h*.2}px Georgia`;g.textAlign='left';g.fillText('DARIO',w*.46,h*.45);g.fillText('MORENO',w*.46,h*.7);
        g.font=`italic ${h*.09}px Georgia`;g.fillText('Canım İzmir',w*.47,h*.86);
      }else{
        g.fillStyle='#22313a';g.fillRect(0,0,w,h);g.strokeStyle='#d9b26b';g.lineWidth=10;g.strokeRect(14,14,w-28,h-28);
        g.fillStyle='#f3e9d2';g.textAlign='center';g.font=`italic ${h*.17}px Georgia`;g.fillText('Dario Moreno',w/2,h*.38);
        g.font=`${h*.1}px Georgia`;g.fillText('1921 – 1968',w/2,h*.58);
        g.font=`${h*.075}px Georgia`;g.fillText('Çocukluğu bu sokaklarda geçti.',w/2,h*.78);
      }
    },a.w[0],a.w[1],graffiti?6:2.4,graffiti?3.6:1.5,graffiti?1:1.4);
  }
  // Asansör girişinin iki yanında “Canım İzmir” panoları
  const panel=canvas(256,384),pg=panel.getContext('2d');
  {const g=pg;g.fillStyle='#1c2440';g.fillRect(0,0,256,384);const gr=g.createRadialGradient(128,150,10,128,150,190);gr.addColorStop(0,'#4f5fa0');gr.addColorStop(1,'#1c2440');g.fillStyle=gr;g.fillRect(10,10,236,364);
   g.fillStyle='#f4ecd8';g.textAlign='center';g.font='italic 34px Georgia';g.fillText('Canım İzmir',128,58);
   g.font='16px Georgia';g.fillText('Dario Moreno',128,92);g.fillText('1921 – 1968',128,114);
   g.fillStyle='rgba(244,236,216,.6)';for(let k=0;k<9;k++)g.fillRect(40,150+k*22,176-((k*37)%60),4);
   g.fillStyle='#d9b26b';g.font='13px Georgia';g.fillText('Karataş · Asansör',128,360)}
  const panelMap=tex(panel,false);
  for(const sa of [-1,1]){
    const [x,z]=toWorld(3.6,sa*3.4),y=LOW;
    put('box',0x1b1b1b,x,y+.6,z,.1,1.2,.1);
    const m=new T.Mesh(new T.PlaneGeometry(1.1,1.65),new T.MeshStandardMaterial({map:panelMap,roughness:.6}));
    m.position.set(x,y+1.95,z);m.rotation.y=yawN+sa*.35;scene.add(m);
    put('box',0x262626,x-Math.sin(yawN)*.03,y+1.95,z-Math.cos(yawN)*.03,1.22,1.78,.06,0,yawN+sa*.35,0);
  }
  {const [x,z]=moreno[Math.min(2,moreno.length-1)];const y=groundAt(x,z);put('cyl',0x2a2a2a,x,y+1.5,z,.05,3,.05);textSign('Dario Moreno Sk.',x,y+3,z,1.9,.34,LIFT.streetYaw+Math.PI/2,'#1f4e8c','#ffffff')}
  // Ağaçlar: dik yamaçlarda ve avlularda (OSM'de neredeyse yok), sahilde palmiyeler
  for(let k=0;k<(lowPower?260:620);k++){
    const r=40+Math.sqrt(rnd())*620,ang=rnd()*Math.PI*2,x=L.cx+Math.cos(ang)*r,z=L.cz+Math.sin(ang)*r;
    if(!inKaratas(x,z)||insideBuilding(x,z,1.6)||reserved(x,z))continue;
    let road=false;for(const rr of K.roads){if(rr.k==='footway')continue;const pts=rr.p;const [u,v]=[x-AX,z-AZ];for(let i=0;i<pts.length-1&&!road;i++)if(segDist(u,v,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1])<(WIDTH[rr.k]||4)/2+1.2)road=true;if(road)break}
    if(road)continue;
    const y=groundAt(x,z);if(y<1)continue;
    tree(x,z,5+rnd()*4,y);
  }
  {
    let acc=0;
    for(let i=0;i<coastPts.length-1;i++){
      const [ax,az]=coastPts[i],[bx,bz]=coastPts[i+1],len=Math.hypot(bx-ax,bz-az);
      if(ax>SEAM_X-20)continue;
      for(let t=(30-acc%30);t<len;t+=30){
        const x=ax+(bx-ax)*t/len,z=az+(bz-az)*t/len,nx=(az-bz)/len*-1,nz=(bx-ax)/len*-1;
        const px=x+nx*5,pz=z+nz*5;if(!inKaratas(px,pz)||insideBuilding(px,pz,1))continue;
        palm(px,pz,8+rnd()*3,groundAt(px,pz));
      }
      acc+=len;
    }
  }

  // ------------------------------------------------ yürüyüşçüler
  const walkPaths=[];
  walkPaths.push(moreno.map(p=>p.slice()));
  walkPaths.push([toWorld(TERR+1.6,-TERR_A+2),toWorld(TERR+1.6,TERR_A-2)]);
  const scored=K.roads.filter(r=>['primary','pedestrian','residential','tertiary','living_street'].includes(r.k)&&r.p.length>1)
    .map(r=>({r,pts:r.p.map(W)})).map(o=>({...o,d:polyDist(L.cx,L.cz,o.pts)})).filter(o=>o.d<420).sort((a,b)=>a.d-b.d).slice(0,lowPower?6:16);
  for(const {r,pts} of scored){
    const off=(WIDTH[r.k]||5)/2-.7;
    if(r.k==='primary'){
      const side=pts.map((p,i)=>{const q=pts[Math.min(pts.length-1,i+1)],o=pts[Math.max(0,i-1)];let tx=q[0]-o[0],tz=q[1]-o[1];const l=Math.hypot(tx,tz)||1;return [p[0]-tz/l*(off+1.6),p[1]+tx/l*(off+1.6)]});
      walkPaths.push(side);
    }else walkPaths.push(pts);
  }

  // ------------------------------------------------ sorgular
  let viewerHigh=false;
  const inRect=(x,z,s0,s1,a0,a1)=>{const [s,a]=local(x,z);return s>=s0&&s<=s1&&a>=a0&&a<=a1};
  const inTower=(x,z,pad=0)=>inRect(x,z,BACK-pad,pad,-ht-pad,ht+pad);
  const inBridge=(x,z)=>inRect(x,z,EDGE-.6,BACK+.2,-BRIDGE_A+.3,BRIDGE_A-.3);
  const inTerrace=(x,z)=>inRect(x,z,TERR,EDGE,-TERR_A,TERR_A);
  const furniture=[...guests,...streetGuests];
  function canWalk(x,z){
    if(!inKaratas(x,z))return null;
    if(viewerHigh&&(inTower(x,z,-.45)||inBridge(x,z)))return true;
    if(inTower(x,z,.5))return false;
    if(inTerrace(x,z)){
      const [s,a]=local(x,z);
      if(s>EDGE-.75&&Math.abs(a)>BRIDGE_A-.3)return false;
      if(Math.abs(a)>TERR_A-.6||s<TERR+.5)return false;
      if(s<TERR+6.2&&a<-1.4)return false; // restoran
      return !furniture.some(([fx,fz,r])=>Math.hypot(x-fx,z-fz)<r*.55);
    }
    const h0=groundAt(x,z);
    if(h0<.6)return false;
    if(Math.abs(groundAt(x+2,z)-groundAt(x-2,z))>2.6||Math.abs(groundAt(x,z+2)-groundAt(x,z-2))>2.6)return false;
    if(insideBuilding(x,z))return false;
    return true;
  }
  function height(x,z){
    if(!inKaratas(x,z))return null;
    if(viewerHigh&&(inTower(x,z,-.2)||inBridge(x,z)))return HIGH+.08;
    if(inTerrace(x,z))return HIGH+.07;
    return groundAt(x,z);
  }
  function musicLevel(x,y,z){
    if(y>LOW+16||!inKaratas(x,z))return 0;
    const d=Math.min(polyDist(x,z,moreno),Math.hypot(x-LIFT.door[0],z-LIFT.door[1]));
    return 1-smooth(7,48,d);
  }
  // Yükseldikçe pus incelir: terastan körfez ve karşı kıyı seçilir.
  function haze(camera){
    if(!camera||!inKaratas(camera.position.x,camera.position.z))return 1;
    return 1-.62*smooth(LOW+6,HIGH,camera.position.y);
  }
  function setViewer(y){viewerHigh=y>(LOW+HIGH)/2}
  console.info('Karataş:',count,'bina,',K.roads.length,'sokak');
  return {canWalk,height,isLand:inKaratas,walkPaths,diners,musicLevel,haze,setViewer,lift:LIFT};
}
