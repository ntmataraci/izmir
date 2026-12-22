// Bölünmüş bulvarlar. OSM'de gidiş ve geliş iki ayrı tek yönlü çizgidir; aralarındaki uzaklık yer yer
// 5–8 m'ye iner. İkisi 12–15 m genişlikte çizilince üst üste biniyor, şerit çizgileri titriyordu.
// bulvarla(): çizgileri gerektiği kadar dışa açar, taşıt yolunu iki şeride indirir, refüjü hesaplar.
// Trafik sağdan aktığı için karşı yön her zaman gidiş yönünün solundadır (işaretli uzaklık eksi).
import * as T from './vendor/three.module.min.js';
import {neighborhoodStreet} from './bahcelievler.js';
import * as gecit from './gecit.js';

const WIDTH={primary:8.4,secondary:7.4},MIN_REFUJ=2,STEP=4;
const pairs=f=>{const o=[];for(let i=0;i<f.length;i+=2)o.push([f[i],f[i+1]]);return o};
const segD=(x,z,[ax,az],[bx,bz])=>{const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-ax-dx*t,z-az-dz*t)};
// Yaya geçitlerinde refüj kesilir (world.js'teki çizgili geçitler + ışıklı geçit)
export const zebras=[[-11,-12,.78,9.5],[14,-22,.72,10],[-55,22,-.68,9],[160,-145,.74,11],[-285,225,-.65,10]];

export function bulvarla(raw){
  const main=raw.roads.map((r,i)=>({r,i,p:pairs(r.p)})).filter(o=>WIDTH[o.r.k]&&!neighborhoodStreet(o.r,o.p));
  for(const o of main){
    // eşit aralıklı örnekler: konum, yön, karşı yöne işaretli uzaklık
    o.s=[];
    for(let i=1;i<o.p.length;i++){
      const [ax,az]=o.p[i-1],[bx,bz]=o.p[i],L=Math.hypot(bx-ax,bz-az);if(L<.05)continue;
      const n=Math.max(1,Math.round(L/STEP));
      for(let j=o.s.length?1:0;j<=n;j++)o.s.push({x:ax+(bx-ax)*j/n,z:az+(bz-az)*j/n,ux:(bx-ax)/L,uz:(bz-az)/L});
    }
  }
  for(const o of main)for(const q of o.s){
    q.d=0;
    for(const w of main)if(w!==o)for(let j=1;j<w.p.length;j++){
      const [ax,az]=w.p[j-1],[bx,bz]=w.p[j],L=Math.hypot(bx-ax,bz-az)||1,vx=(bx-ax)/L,vz=(bz-az)/L;
      if(q.ux*vx+q.uz*vz>-.85)continue;
      const t=(q.x-ax)*vx+(q.z-az)*vz;if(t<-3||t>L+3)continue;
      const px=ax+vx*t-q.x,pz=az+vz*t-q.z,left=px*q.uz-pz*q.ux;
      if(left>2.5&&left<26&&(!q.d||left<q.d)){q.d=left;q.mate=w}
    }
  }
  const out=[...raw.roads],refuj=[];
  for(const o of main){
    const paired=o.s.filter(q=>q.d).length;
    if(paired<o.s.length*.5)continue;
    const W=WIDTH[o.r.k],need=W+MIN_REFUJ;
    // eksik örnekleri komşudan tamamla, sonra yumuşat
    let last=o.s.find(q=>q.d).d;for(const q of o.s){q.has=!!q.d;q.dd=q.d||last;last=q.dd}
    const push=o.s.map(q=>Math.max(0,need-q.dd)/2);
    o.s.forEach((q,i)=>{let n=0,a=0;for(let k=-4;k<=4;k++){const v=push[Math.min(push.length-1,Math.max(0,i+k))];a+=v;n++}q.push=Math.max(push[i]*.85,a/n)});
    const pts=o.s.map(q=>[q.x-q.uz*q.push,q.z+q.ux*q.push]);
    o.pts=pts;o.W=W;
    out[o.i]={...o.r,p:pts.flatMap(([x,z])=>[+x.toFixed(2),+z.toFixed(2)]),w:W,bulvar:true};
  }
  const others=raw.roads.map((r,i)=>({r,i,p:pairs(r.p)})).filter(o=>!out[o.i].bulvar&&/primary|secondary|tertiary|residential|unclassified|living_street|service|busway/.test(o.r.k));
  const links=others.flatMap(o=>o.p.slice(1).map((b,j)=>[o.p[j],b,o.r.w/2]));
  for(const o of main){
    if(!o.pts)continue;
    let run=null;const flush=()=>{if(run&&run.pts.length>2)refuj.push(run);run=null};
    o.s.forEach((q,i)=>{
      const [x,z]=o.pts[i],mate=q.mate?.pts?q.mate:null;
      let D=0;
      if(q.has&&mate){ // kaydırılmış karşı yola gerçek uzaklık
        D=99;for(let j=1;j<mate.pts.length;j++)D=Math.min(D,segD(x,z,mate.pts[j-1],mate.pts[j]));
      }
      const wide=D-o.W/2-(mate?.W||0)/2,mx=x+q.uz*D/2,mz=z-q.ux*D/2;
      const cut=wide<1||D>26||links.some(([a,b,h])=>Math.abs(a[0]-mx)<200&&segD(mx,mz,a,b)<h+1.5)||
        zebras.some(([a,b])=>Math.hypot(a-mx,b-mz)<9)||Math.abs(gecit.along(mx,mz))<5.5&&Math.abs(gecit.across(mx,mz))<14;
      if(cut){flush();return}
      if(!run)run={pts:[],lead:o.i<mate.i,k:o.r.k};
      run.pts.push({x,z,ux:q.ux,uz:q.uz,from:o.W/2,to:o.W/2+wide/2});
    });
    flush();
  }
  return {...raw,roads:out,refuj};
}

// Asfaltın üstündeki boya: iki şerit arası kesik çizgi, kenarlarda sürekli çizgi
export function paintBoulevard(paint,pts,W,color,clear){
  const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const at=s=>{let i=1;while(i<len.length-1&&len[i]<s)i++;const t=(s-len[i-1])/((len[i]-len[i-1])||1);return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*t,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t]};
  const total=len.at(-1);
  for(let s=2;s+3<total;s+=8){const a=at(s),b=at(s+1.5),c=at(s+3);if(clear(...b,0))paint.ribbon([a,b,c],.14,.074,color,4)}
  for(const side of [-1,1]){
    let run=[];const off=side*(W/2-.28);
    const flush=()=>{if(run.length>1)paint.ribbon(run,.13,.074,color,4,0,off);run=[]};
    for(let i=0;i<pts.length;i++){
      const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
      if(clear(pts[i][0]-(b[1]-a[1])/L*off*1.25,pts[i][1]+(b[0]-a[0])/L*off*1.25,.6))run.push(pts[i]);else flush();
    }
    flush();
  }
}

// Refüj: her yön kendi yarısını örer (bordür + çim)
export function layMedians(list,{stone,grass,colorOf}){
  const kerb=colorOf(0xc4c1b8),green=colorOf(0xffffff);
  const quad=(b,A,B,C,D,y,col,uv)=>{ // A-B gidiş boyunca iç kenar, D-C orta
    const v=[A,B,C,D].map(([x,z])=>b.vert(x,y,z,0,1,0,x/uv,-z/uv,col));
    const up=(B[1]-A[1])*(C[0]-A[0])-(B[0]-A[0])*(C[1]-A[1])>0;
    if(up)b.i.push(v[0],v[1],v[2],v[0],v[2],v[3]);else b.i.push(v[0],v[2],v[1],v[0],v[3],v[2]);
  };
  const off=(q,o)=>[q.x+q.uz*o,q.z-q.ux*o];
  for(const run of list){
    const p=run.pts;
    for(let i=0;i<p.length-1;i++){
      const a=p[i],b=p[i+1];
      quad(stone,off(a,a.from),off(b,b.from),off(b,b.from+.22),off(a,a.from+.22),.15,kerb,2);
      quad(grass,off(a,a.from+.22),off(b,b.from+.22),off(b,b.to+.03),off(a,a.to+.03),.14,green,4);
      const A=off(a,a.from),B=off(b,b.from);
      stone.wall(...A,...B,.04,.15,0,1,0,1,kerb); // yüz yola dönük: normal (-dz,dx) = sağ
    }
    for(const [q,flip] of [[p[0],0],[p.at(-1),1]]){
      const A=off(q,q.from),B=off(q,q.to+.03);
      if(flip)stone.wall(...A,...B,.04,.15,0,1,0,1,kerb);else stone.wall(...B,...A,.04,.15,0,1,0,1,kerb);
    }
  }
}

// Refüj boyunca aralıklı ağaç/palmiye ve iki yola uzanan çift kollu aydınlatma direği
export function furnishMedians(list,{tree,palm,cyl,box,lampHeadMat,lampSources,free}){
  let poles=0;
  for(const run of list){
    if(!run.lead)continue;
    let s=5,n=0;
    for(let i=1;i<run.pts.length;i++){
      const a=run.pts[i-1],q=run.pts[i];s-=Math.hypot(q.x-a.x,q.z-a.z);
      if(s>0)continue;
      s=11;
      const x=q.x+q.uz*q.to,z=q.z-q.ux*q.to,yaw=Math.atan2(-q.uz,q.ux);
      if(!free(x,z))continue;
      if(n++%3===1){
        poles++;
        cyl(0x5a6463,x,4.6,z,.095,9.2);cyl(0x5a6463,x,.35,z,.17,.55);
        box(0x5a6463,x,9.15,z,.09,.09,4.2,yaw);
        for(const side of [-1,1]){
          const u=x-q.uz*side*2,v=z+q.ux*side*2;
          box(0x4d5655,u,9.13,v,.32,.13,.85,yaw);box(0xfff3d6,u,9.05,v,.25,.04,.7,yaw,0,lampHeadMat);
          lampSources.push({pos:new T.Vector3(u,9,v)});
        }
      }else if(run.k==='primary')palm(x,z,6.5+(n*7%5)*.45);
      else tree(x,z,4.6+(n*7%5)*.3);
    }
  }
  return poles;
}
