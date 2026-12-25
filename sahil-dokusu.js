// Karşıyaka sahilinin görünümü. Referans: İzmir Büyükşehir Belediyesi'nin 1. Etap/Alaybey kıyı düzenlemesi
// fotoğrafları (izmir.bel.tr, haber 43832, 12.07.2020): açık mavi bisiklet yolu ve yanında çalı şeridi, gri taş
// gezinti, kırmızımsı hissedilebilir şerit, çıplak beton kıyı duvarı, ılgınlar, beton-ahşap banklar, gölgelikler.
// Ölçüler fotoğraftan göz kararı çıkarıldı, saha ölçümü değildir.
import * as T from './vendor/three.module.min.js';
const h01=n=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x)};

export function graniteTexture(){
  const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
  g.fillStyle='#77756f';g.fillRect(0,0,S,S);
  // 2,4 m karo: 60×40 cm taşlar, şaşırtmalı derz
  for(let j=0;j<6;j++)for(let i=-1;i<4;i++){
    const l=59+h01(i*7+j*31+3)*8,x=(i+(j%2)*.5)*128,y=j*S/6;
    g.fillStyle=`hsl(${36+h01(i+j*5)*18},${2+h01(i*3+j)*3}%,${l-3}%)`;g.fillRect(x+1,y+1,126,S/6-2);
  }
  const d=g.getImageData(0,0,S,S);for(let i=0;i<d.data.length;i+=4){const n=(h01(i*.37)-.5)*17;d.data[i]+=n;d.data[i+1]+=n;d.data[i+2]+=n}g.putImageData(d,0,0);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}

// Çim tek renk halı gibi durmasın: metrelerce süren kuru ve gür bölgeler (doku tekrarından bağımsız).
export function naturalGrass(material){
  const old=material.onBeforeCompile;
  material.onBeforeCompile=(s,r)=>{old?.call(material,s,r);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 cg=vMapUv*4.;
    float cn=sin(cg.x*.31+sin(cg.y*.23)*1.7)*sin(cg.y*.27+sin(cg.x*.19)*1.9)*.5+sin(cg.x*.93+cg.y*.41+sin(cg.y*.77)*1.3)*.28+sin(cg.y*1.71-cg.x*1.13)*.14;
    diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.70,.84,.70),diffuseColor.rgb*vec3(.88,.95,.84),smoothstep(-.45,.35,cn));
    // Seyrek, küçük kuru lekeler
    float kuru=sin(cg.x*1.31+sin(cg.y*.87)*2.1)*sin(cg.y*1.19+sin(cg.x*1.07)*1.7);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.42,1.14,1.16),smoothstep(.62,.95,kuru)*smoothstep(.0,.5,cn)*.75);`)};
  material.customProgramCacheKey=()=>'dogal-cim';
  return material;
}

// Uzak siluetler pusun içinde tamamen erimesin. Görüş mesafesi sisi (parcalar.js) yakın sahne içindir;
// karşı kıyı ayrı bir pus payı kullanır: açık havada yarısı, yağmur ve karda neredeyse tamamı.
export const siluetSis={value:.5};
export function silhouette(material){
  material.userData.siluet=true;
  material.onBeforeCompile=s=>{s.uniforms.siluetSis=siluetSis;s.fragmentShader='uniform float siluetSis;\n'+s.fragmentShader.replace('#include <fog_fragment>',`
    float uzakSis=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,min(uzakSis,siluetSis));`)};
  material.customProgramCacheKey=()=>'uzak-siluet';
  return material;
}

export function dressSeafront(k){
  const {coast,land,pip,Builder,colorOf,plainMat,put,box,cyl,palm,branches,trunkMat,lampHeadMat,lampSources,bench,roadPaths,samplePath,
    insideBuilding,nearCarRoad,nearRail,blockedSpot,segDist,keepClear,trees,pierPoly,streetFixtures,areas,lowPower}=k;
  const cyc=roadPaths.filter(p=>p.k==='cycleway'),walk=roadPaths.filter(p=>/footway|path|pedestrian|service|steps/.test(p.k));
  const acik=(x,z)=>k.kiyiYerleri?.acik(x,z,2.5);
  const near=(list,x,z,d)=>list.some(p=>{for(let i=1;i<p.pts.length;i++){const a=p.pts[i-1],b=p.pts[i];if(segDist(x,z,a[0],a[1],b[0],b[1])<p.w/2+d)return true}return false});
  const inPier=(x,z)=>pierPoly&&pip(x,z,pierPoly);
  const stone=new T.MeshStandardMaterial({map:graniteTexture(),vertexColors:true,roughness:.9});
  const slab=new Builder(),paint=new Builder();

  // ---- gri taş gezinti ve hissedilebilir şerit: her kıyı parçası kendi doğrultusunda döşenir
  const W=6.6,tone=colorOf(0xd9dde2),red=colorOf(0x8e5f59);
  const quad=(b,p,y,col,uv)=>{
    const v=p.map((q,i)=>b.vert(q[0],y,q[1],0,1,0,uv[i][0],uv[i][1],col)),[A,B,C]=p;
    const up=(B[1]-A[1])*(C[0]-A[0])-(B[0]-A[0])*(C[1]-A[1])>0;
    for(let i=1;i<p.length-1;i++)up?b.i.push(v[0],v[i],v[i+1]):b.i.push(v[0],v[i+1],v[i]);
  };
  const okSlab=(x,z)=>pip(x,z,land)&&!inPier(x,z)&&!nearRail(x,z,1.9)&&!near(cyc,x,z,.35)&&!nearCarRoad(x,z,.3)&&Math.hypot(x,z)<1300;
  for(let i=0;i<coast.length-1;i++){
    const [ax,az]=coast[i],[bx,bz]=coast[i+1],L=Math.hypot(bx-ax,bz-az);if(L<.3)continue;
    const ux=(bx-ax)/L,uz=(bz-az)/L,lx=uz,lz=-ux,n=Math.max(1,Math.round(L/1.8)),y=.05+(i%4)*.0016;
    const at=(s,o)=>[ax+ux*s+lx*o,az+uz*s+lz*o];
    for(let j=0;j<n;j++){
      const s=L*j/n,e=L*(j+1)/n;
      let w=0;for(const o of [2.2,4.4,W])if(okSlab(...at((s+e)/2,o-.05)))w=o;else break;
      if(w)quad(slab,[at(s,.2),at(e,.2),at(e,w),at(s,w)],y,tone,[[s/2.4,.08],[e/2.4,.08],[e/2.4,w/2.4],[s/2.4,w/2.4]]);
      if(w>=4.4&&k.coastDist(...at((s+e)/2,3.7))>3.6)quad(paint,[at(s,3.5),at(e,3.5),at(e,3.9),at(s,3.9)],y+.008,red,[[0,0],[1,0],[1,1],[0,1]]);
    }
    // karaya doğru açılan köşede kalan üçgen
    const c=coast[i+2];if(c){const M=Math.hypot(c[0]-bx,c[1]-bz)||1,px=(c[1]-bz)/M,pz=-(c[0]-bx)/M;
      if(ux*(c[1]-bz)-uz*(c[0]-bx)>0&&okSlab(bx+(lx+px)*2,bz+(lz+pz)*2)){
        const p=[[bx,bz],[bx+lx*W,bz+lz*W],[bx+px*W,bz+pz*W]];quad(slab,p,.0485,tone,p.map(q=>[q[0]/2.4,q[1]/2.4]));
        quad(paint,[[bx+lx*3.5,bz+lz*3.5],[bx+px*3.5,bz+pz*3.5],[bx+px*3.9,bz+pz*3.9],[bx+lx*3.9,bz+lz*3.9]],.0595,red,[[0,0],[1,0],[1,1],[0,1]])}}
  }
  slab.mesh(stone,{cast:false});

  // ---- kıyıya yakın çimlerin taş bordürü
  const kerb=colorOf(0xaaa69c);
  for(const p of areas){
    if(!p.some(([x,z])=>Math.hypot(x,z)<1300&&k.coastDist(x,z)<110))continue;
    for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(Math.hypot(b[0]-a[0],b[1]-a[1])>.4)paint.ribbon([a,b],.18,.066,kerb,2)}
  }
  paint.mesh(plainMat,{cast:false});

  // ---- bisiklet yolu boyunca deniz tarafında çalı şeridi (yaya geçişlerinde açık)
  let shrubs=0;const t={};
  for(const p of cyc){
    if(p.len<150)continue;
    for(let s=4;s<p.len-4;s+=lowPower?2.2:1.15){
      if(s%23>18.5)continue;
      samplePath(p,s,t);
      let sx=-t.dz,sz=t.dx;if(k.coastDist(t.x+sx*4,t.z+sz*4)>k.coastDist(t.x-sx*4,t.z-sz*4)){sx=-sx;sz=-sz}
      const x=t.x+sx*2.05,z=t.z+sz*2.05;
      if(!pip(x,z,land)||k.coastDist(x,z)<7.4||insideBuilding(x,z,.8)||nearCarRoad(x,z,.7)||nearRail(x,z,1.7)||near(walk,x,z,.5)||blockedSpot(x,z)||keepClear.some(([a,b])=>Math.hypot(a-x,b-z)<4))continue;
      const r=h01(s*3.1+x),yaw=Math.atan2(-t.dz,t.dx);
      box(0x5b4d3c,x,.055,z,lowPower?2.2:1.16,.06,.95,yaw);
      for(let j=0;j<2;j++)put('branch',0xffffff,x+(r-.5)*.3,.36+r*.12,z+(r-.5)*.3,1.35+r*.35,.95+r*.4,1,j*.5-.25,yaw+r*2+j*1.4,0,branches);
      shrubs++;
    }
  }

  // ---- gezinti ile çimin arasında alçak çalı kümeleri; geçiş için düzenli boşluk bırakılır
  let bushes=0,run=0;
  for(let i=0;i<coast.length-1;i++){
    const [ax,az]=coast[i],[bx,bz]=coast[i+1],L=Math.hypot(bx-ax,bz-az);if(L<.3)continue;
    const ux=(bx-ax)/L,uz=(bz-az)/L,lx=uz,lz=-ux,step=lowPower?2:1.05;
    for(let q=.5;q<L;q+=step){
      run+=step;const v=run%31;if(v>13&&v<17||v>25)continue;
      const x=ax+ux*q+lx*7.25,z=az+uz*q+lz*7.25;
      if(Math.hypot(x,z)>1300||!areas.some(p=>pip(x+lx*.5,z+lz*.5,p))||k.coastDist(x,z)<6.9||inPier(x,z)||insideBuilding(x,z,.8)||nearCarRoad(x,z,.7)||nearRail(x,z,1.7)||near(walk,x,z,.4)||near(cyc,x,z,.6)||blockedSpot(x,z)||keepClear.some(([a,b])=>Math.hypot(a-x,b-z)<4))continue;
      const n=h01(run*2.7),yaw=Math.atan2(-uz,ux);
      box(0x54483a,x,.05,z,step+.05,.06,.8,yaw);
      for(let j=0;j<2;j++)put('branch',0xffffff,x+(n-.5)*.25,.3+n*.13,z+(n-.5)*.25,1.2+n*.45,.8+n*.45,1,j*.5-.25,yaw+n*3+j*1.4,0,branches);
      bushes++;
    }
  }

  // ---- ağaç, direk, bank: aralıklar kıyı boyunca birikimli, segment başında sıfırlanmaz
  const planted=[];for(let i=0;i<trees.length;i+=2)planted.push([trees[i],trees[i+1]]);
  const clear=(x,z,gap)=>pip(x,z,land)&&!inPier(x,z)&&!insideBuilding(x,z,1)&&!nearCarRoad(x,z,1.5)&&!nearRail(x,z,2.4)&&!blockedSpot(x,z)&&!near(cyc,x,z,.75)&&
    !planted.some(([a,b])=>Math.hypot(a-x,b-z)<gap)&&!streetFixtures.some(([a,b,r])=>Math.hypot(a-x,b-z)<r+1);
  const ilgin=branches.clone();ilgin.color.multiply(new T.Color(1.12,1.1,.92));
  function tamarisk(x,z,r){
    const h=3.6+r*1.5,a=r*6.28;
    for(let j=0;j<3;j++){
      const b=a+j*2.1,tilt=.16+.07*j,len=h*.62;
      put('trunk',0xffffff,x+Math.cos(b)*Math.sin(tilt)*len*.5,Math.cos(tilt)*len*.5,z-Math.sin(b)*Math.sin(tilt)*len*.5,.055,len,.055,0,b,-tilt,trunkMat);
      const q=.5+j*.16;for(let m=0;m<2;m++)put('branch',0xffffff,x+Math.cos(b)*q,h*(.7+j*.13),z-Math.sin(b)*q,1.75+r*.5,2.3+r*.5,1,m*.4-.2,b+m*1.5,0,ilgin);
    }
  }
  const arm=0x33383b;
  function pole(x,z,lx,lz){
    const yaw=Math.atan2(-lz,lx);
    cyl(arm,x,3.6,z,.058,7.2);box(arm,x,.07,z,.24,.03,.24,yaw);
    box(arm,x+lx*.65,7.08,z+lz*.65,1.35,.045,.045,yaw);box(0x2a2e30,x+lx*1.15,7.03,z+lz*1.15,.62,.07,.2,yaw);
    box(0xfff3d6,x+lx*1.15,6.985,z+lz*1.15,.5,.025,.15,yaw,0,lampHeadMat);
    lampSources.push({pos:new T.Vector3(x+lx*1.15,6.95,z+lz*1.15)});
  }
  function pergola(x,z,yaw){
    const c=Math.cos(yaw),s=Math.sin(yaw),at=(u,v)=>[x+c*u+s*v,z-s*u+c*v],b=(col,u,y,v,w,h,d)=>{const [X,Z]=at(u,v);box(col,X,y,Z,w,h,d,yaw)};
    b(0xa9a49a,0,.06,0,9.4,.05,4.2);
    for(const u of [-4.2,0,4.2])for(const v of [-1.7,1.7]){b(arm,u,1.45,v,.12,2.9,.12);streetFixtures.push([...at(u,v),.25])}
    for(const v of [-1.7,1.7])b(arm,0,2.93,v,9,.16,.12);
    for(let u=-4.4;u<=4.41;u+=.4)b(0x7d6045,u,3.06,0,.09,.11,4.1);
    for(const u of [-2.1,2.1]){const [X,Z]=at(u,-.7);bench(X,Z,yaw,0,true)}
  }
  let toPlant=6,toLamp=12,toBench=9,toShade=70,acc=0,count={palm:0,ilgin:0,direk:0,bank:0,golgelik:0};
  for(let i=0;i<coast.length-1;i++){
    const [ax,az]=coast[i],[bx,bz]=coast[i+1],L=Math.hypot(bx-ax,bz-az);if(L<.3)continue;
    const ux=(bx-ax)/L,uz=(bz-az)/L,lx=uz,lz=-ux;
    for(let s=0;s<L;s+=1){
      acc++;toPlant--;toLamp--;toBench--;toShade--;
      const X=ax+ux*s,Z=az+uz*s;if(Math.hypot(X,Z)>1300)continue;
      const r=h01(acc*1.37),p=o=>[X+lx*o,Z+lz*o];
      if(toShade<=0){const [x,z]=p(13.5);
        if([[0,0],[4.5,0],[-4.5,0],[0,2.4],[0,-2.4]].every(([u,v])=>clear(x+ux*u+lx*v,z+uz*u+lz*v,2.2))&&!near(walk,x,z,1.5)){
          pergola(x,z,Math.atan2(-uz,ux)+Math.PI);planted.push([x,z],[x+ux*4,z+uz*4],[x-ux*4,z-uz*4]);count.golgelik++;toShade=190}else toShade=5}
      if(toLamp<=0){const [x,z]=p(5.9);if(clear(x,z,2)){pole(x,z,-lx,-lz);planted.push([x,z]);count.direk++;toLamp=27}else toLamp=2}
      if(toBench<=0){const [x,z]=p(5.3);if(clear(x,z,1.8)){bench(x,z,Math.atan2(-lx,-lz),0,true);planted.push([x,z]);count.bank++;toBench=26+r*14}else toBench=2}
      if(toPlant<=0){
        const [x,z]=p(8.6+r*3.4);
        if(!clear(x,z,3.8)){toPlant=2;continue}
        if(h01(acc*.73)<.42){tamarisk(x,z,r);count.ilgin++;toPlant=5+r*7}
        else{palm(x,z,7.4+r*3.8);count.palm++;toPlant=11+r*9}
        planted.push([x,z]);
      }
    }
  }
  // ---- Yalı Bulvarı'nın deniz tarafında palmiye sırası (yol ile tramvay arasındaki yeşil şerit)
  let sira=0;
  for(const p of roadPaths){
    if(!/^Yalı/.test(p.n||'')||p.len<14)continue;
    for(let s=5;s<p.len-4;s+=lowPower?16:9){
      samplePath(p,s,t);let sx=-t.dz,sz=t.dx;if(k.coastDist(t.x+sx*5,t.z+sz*5)>k.coastDist(t.x-sx*5,t.z-sz*5)){sx=-sx;sz=-sz}
      for(const o of [1.7,2.6,3.8,5.2]){
        const x=t.x+sx*(p.w/2+o),z=t.z+sz*(p.w/2+o);
        if(Math.hypot(x,z)>1250||!pip(x,z,land)||nearCarRoad(x,z,1.1)||nearRail(x,z,1.9)||insideBuilding(x,z,1.2)||blockedSpot(x,z)||near(cyc,x,z,.7)||near(walk,x,z,.6)||keepClear.some(([a,b])=>Math.hypot(a-x,b-z)<5)||
          planted.some(([a,b])=>Math.hypot(a-x,b-z)<5.5)||streetFixtures.some(([a,b,r])=>Math.hypot(a-x,b-z)<r+1.2))continue;
        palm(x,z,8+h01(s*1.9+x)*3.2,0,true);planted.push([x,z]);sira++;break;
      }
    }
  }
  return {cali:shrubs+bushes,palmiyeSirasi:sira,...count};
}
