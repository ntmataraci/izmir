// Sokak dokusu: hizala.js'in hesapladığı kaldırım şeritleri, sokak ağaçları ve Kemal Paşa
// Caddesi'nin karşıdan karşıya gerilmiş bayrakları ile çift kollu fenerleri.
import * as T from './vendor/three.module.min.js';

const rnd01=n=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x)};

// Kaldırım yüzeyi asfalttan ~6 cm yüksek; yola bakan yüzünde bordür taşı var.
export function layPavements(list,{slab,stone,colorOf}){
  const tones=[0xc6bfb4,0xbdb9b2,0xc9b8a8].map(colorOf),kerb=colorOf(0xb9b6ad),face=colorOf(0x8f8d86);
  for(const q of list){
    if(!q.car){slab.ribbon(q.pts,q.w,.062,colorOf(0xb4b0a8),2,2,q.off);continue}
    const tone=tones[Math.floor(rnd01(q.pts[0][0]+q.pts[0][1])*3)];
    slab.ribbon(q.pts,q.w,.112,tone,2,2,q.off);
    stone.ribbon(q.pts,.2,.122,kerb,2,2,q.edge+q.sg*.1);
    for(let i=0;i<q.pts.length-1;i++){
      const [ax,az]=q.pts[i],[bx,bz]=q.pts[i+1],L=Math.hypot(bx-ax,bz-az)||1,ox=-(bz-az)/L*q.edge,oz=(bx-ax)/L*q.edge;
      // wall(): dış normal (-dz,dx); yüz yola dönük olmalı
      if(q.sg<0)stone.wall(ax+ox,az+oz,bx+ox,bz+oz,.05,.122,0,1,0,1,face);
      else stone.wall(bx+ox,bz+oz,ax+ox,az+oz,.05,.122,0,1,0,1,face);
    }
  }
}

// Kaldırım boyunca, iki yanda şaşırtmalı, budanmış küçük sokak ağaçları (turunç/akasya boyunda).
export function plantStreets(list,{put,box,trunkMat,branches,lowPower,free}){
  const placed=new Map(),cell=9;let count=0;
  const crowded=(x,z)=>{
    const i=Math.floor(x/cell),j=Math.floor(z/cell);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const [u,v] of placed.get((i+a)+','+(j+b))||[])if(Math.hypot(u-x,v-z)<7.5)return true;
    return false;
  };
  const step=lowPower?28:13;
  for(const q of list){
    if(!q.car||q.w<1.15)continue;
    const inset=Math.min(.72,q.w*.42);
    let left=q.sg>0?6:6+step/2;
    for(let i=0;i<q.pts.length-1;i++){
      const [ax,az]=q.pts[i],[bx,bz]=q.pts[i+1],L=Math.hypot(bx-ax,bz-az)||1,ux=(bx-ax)/L,uz=(bz-az)/L;
      left-=L;if(left>0)continue;
      const off=q.edge+q.sg*inset,x=ax-uz*off,z=az+ux*off,r=rnd01(x*3.1+z);
      left=step*(.8+r*.5);
      if(r<.1||crowded(x,z)||!free(x,z))continue;
      const key=Math.floor(x/cell)+','+Math.floor(z/cell);
      placed.has(key)?placed.get(key).push([x,z]):placed.set(key,[[x,z]]);
      // Dar kaldırımda taç küçülür ki cepheye girmesin.
      const size=(q.w<1.9?.78:1)*(.88+r*.28),h=4.5*size+.5,yaw=r*6.28,ry=Math.atan2(-uz,ux);
      box(0x4c4035,x,.1,z,.74,.05,.74,ry);
      put('trunk',0xffffff,x,h*.36,z,.105,h*.72,.105,0,yaw,0,trunkMat);
      const clump=(dx,y,dz,s,a)=>{for(let k=0;k<3;k++)put('branch',0xffffff,x+dx,y,z+dz,s,s*.92,1,.5*k-.35,a+k*1.05,0,branches)};
      clump(0,h*.86,0,2.5*size,yaw);
      clump(Math.cos(yaw)*.36,h*1.02,Math.sin(yaw)*.36,2.1*size,yaw+1.7);
      if(!lowPower)clump(-Math.cos(yaw)*.42,h*.74,-Math.sin(yaw)*.42,2*size,yaw+2.9);
      count++;
    }
  }
  return count;
}

// Fotoğraftaki siyah, çift kollu klasik fener
export function lantern({cyl,put,box,lampHeadMat,lampSources},x,z,yaw){
  const iron=0x1f2225,dx=Math.cos(yaw),dz=-Math.sin(yaw);
  cyl(iron,x,2.3,z,.062,4.5);cyl(iron,x,.42,z,.125,.8);
  for(const h of [.05,.84,3.35])cyl(iron,x,h,z,.165,.075);
  box(iron,x,3.98,z,1.24,.055,.055,yaw);box(iron,x,3.78,z,.72,.045,.045,yaw);
  for(const s of [-1,1]){
    const a=x+dx*.62*s,b=z+dz*.62*s;
    put('cone',iron,a,4.02,b,.16,.13,.16,Math.PI);
    cyl(0xfff4ce,a,4.27,b,.145,.4,lampHeadMat);
    put('cone',iron,a,4.57,b,.24,.22,.24);
    cyl(iron,a,4.71,b,.025,.1);
  }
  put('cone',iron,x,4.68,z,.07,.36,.07);
  lampSources.push({pos:new T.Vector3(x,4.27,z)});
}

// Caddeyi aşan ip bayraklar: ay yıldız, beyaz ve kırmızı-yeşil flama
export function bunting(scene,lines){
  const c=document.createElement('canvas');c.width=384;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#d3232b';g.fillRect(0,0,128,128);
  g.fillStyle='#fff';g.beginPath();g.arc(56,60,27,0,7);g.fill();g.fillStyle='#d3232b';g.beginPath();g.arc(63,60,21.5,0,7);g.fill();
  g.fillStyle='#fff';g.beginPath();for(let i=0;i<10;i++){const r=i%2?5:12.5,a=i*Math.PI/5+Math.PI;g.lineTo(88+Math.cos(a)*r,60+Math.sin(a)*r)}g.fill();
  g.fillStyle='#f4f2ec';g.fillRect(128,0,128,128);g.fillStyle='#d3232b';g.fillRect(128,108,128,20);
  g.fillStyle='#c9252c';g.fillRect(256,0,64,128);g.fillStyle='#187a43';g.fillRect(320,0,64,128);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const p=[],n=[],uv=[],ix=[],rope=[];
  lines.forEach(({a,b,y},l)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,count=Math.floor((L-.6)/.62);
    const at=t=>[a[0]+dx*t,y-.55*4*t*(1-t),a[1]+dz*t];
    for(let i=0;i<14;i++)rope.push(...at(i/14),...at((i+1)/14));
    for(let i=0;i<count;i++){
      const t=(i+.5)/count,[x,h,z]=at(t),k=(i+l)%4===3?2:(i+l)%2,base=p.length/3;
      const sway=(rnd01(i*3.7+l*19)-.5)*.2,w=.21,H=.52;
      for(const [s,v] of [[-1,0],[1,0],[1,1],[-1,1]]){
        p.push(x+ux*w*s-uz*sway*v,h-H*v,z+uz*w*s+ux*sway*v);n.push(-uz,0,ux);uv.push((k+.02+(s>0?.96:0))/3,1-v);
      }
      ix.push(base,base+2,base+1,base,base+3,base+2);
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.9}));mesh.castShadow=true;mesh.name='Cadde bayrakları';
  const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(rope,3));
  scene.add(mesh,new T.LineSegments(r,new T.LineBasicMaterial({color:0x2b2d2e})));
}
