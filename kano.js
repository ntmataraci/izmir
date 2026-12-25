import * as T from './vendor/three.module.min.js';

// Yerel -Z baş tarafı. Deniz yüzeyi dünya koordinatlarında -0.55 m.
export function createCanoe(world, [px,,pz]){
  const shore=world.shore(px,pz);
  const start=Math.atan2(shore.x-px,shore.z-pz);
  let heading,x,z,best=-Infinity;
  for(let i=0;i<32;i++){
    const a=start+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/16;
    const dx=-Math.sin(a),dz=-Math.cos(a);
    if(![1,3,5,10,18,30,45,55].every(d=>world.isWater(shore.x+d*dx,shore.z+d*dz)))continue;
    const clearance=world.shore(shore.x+45*dx,shore.z+45*dz).d;
    if(clearance<=best)continue;
    best=clearance;heading=a;x=shore.x+3.5*dx;z=shore.z+3.5*dz;
    if(best>44.7)break;
  }
  if(heading===undefined)return null;
  const model=new T.Group(),body=new T.Group(),paddle=new T.Group();
  model.position.set(x,0,z);body.rotation.y=heading;model.add(body);world.scene.add(model);
  const dark=0x162e3a,gold=0xffbc11,orange=0xff5916;
  function part(parent,geo,color,x,y,z){
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide}));
    m.position.set(x,y,z);parent.add(m);return m;
  }
  const box=(color,x,y,z,w,h,l)=>part(body,new T.BoxGeometry(w,h,l),color,x,y,z);
  const oval=(parent,color,x,y,z,w,h,l)=>part(parent,new T.SphereGeometry(1,20,12),color,x,y,z).scale.set(w,h,l);
  const sections=[[-2.1,.012,.15],[-1.75,.21,.07],[-1.25,.36,.02],[-.65,.44,0],[.4,.45,0],[1.35,.35,.035],[1.95,.08,.12]];
  const strips=[[-1,-.2,gold],[-.7,-.65,orange],[-.61,-.72,orange],[.61,-.72,orange],[.7,-.65,gold],[1,-.2,gold],[.98,-.155,gold],[.78,-.155,dark],[.7,-.31,0x82979b],[-.7,-.31,dark],[-.78,-.155,gold],[-.98,-.155,gold],[-1,-.2]];
  for(let j=1;j<strips.length;j++){
    const pts=[];
    const point=(i,k)=>{
      const [z,w,r]=sections[i],[a,h]=strips[k];
      return [a*w,h+r,z];
    };
    for(let i=1;i<sections.length;i++){
      const a=point(i-1,j-1),b=point(i,j-1),c=point(i,j),d=point(i-1,j);
      pts.push(...a,...b,...c,...a,...c,...d);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.computeVertexNormals();
    part(body,geo,strips[j-1][2],0,0,0);
  }
  box(dark,0,-.18,.32,.55,.18,.54);
  box(dark,0,.015,.57,.54,.39,.09).rotation.x=.15;
  oval(body,dark,0,-.15,-1.34,.24,.055,.32);
  oval(body,0x41545b,0,-.12,-1.34,.19,.047,.26);
  box(0xe44b22,0,-.19,-.78,.42,.2,.33);
  box(0xffeee1,0,-.075,-.78,.44,.055,.35);
  box(dark,0,-.04,-.62,.08,.065,.025);
  // Kırmızı sepette bu turun ilk üç avı görünür.
  const basketZ=-1.31;
  part(body,new T.CylinderGeometry(.21,.16,.19,24,1,true),dark,0,-.044,basketZ);
  part(body,new T.TorusGeometry(.21,.022,8,32),0xe63221,0,.054,basketZ).rotation.x=Math.PI/2;
  const catchModels=[];
  for(let i=-1;i<=1;i++){
    const fish=new T.Group();
    fish.position.set(.088*i,.008,basketZ);
    fish.rotation.y=-.16*i;
    oval(fish,0xbcd6dc,0,0,0,.043,.032,.116);
    oval(fish,0x36849a,-.018,.013,0,.024,.022,.094);
    oval(fish,dark,.014,.023,-.078,.008,.008,.008);
    part(fish,new T.ConeGeometry(.042,.073,4),0xef8761,0,0,.128).rotation.x=-Math.PI/2;
    body.add(fish);fish.visible=false;catchModels.push(fish);
  }
  const showCatch=count=>catchModels.forEach((fish,i)=>{fish.visible=i<count});
  body.add(paddle);
  part(paddle,new T.CylinderGeometry(.022,.022,2.1,12),dark,0,0,0).rotation.z=Math.PI/2;
  for(const s of [-1,1]){
    oval(paddle,orange,s*1.14,0,0,.32,.097,.035);
    oval(paddle,0xff9b31,s*1.08,0,0,.23,.022,.043);
    oval(paddle,dark,s*.82,0,0,.022,.054,.054);
    box(dark,s*.37,-.148,-.32,.037,.035,.48);
  }
  function stroke(phase,power){
    paddle.position.set(0,-.095+power*.22,-.41-power*.36);
    paddle.rotation.set(.25,Math.sin(phase)*power*.48,Math.cos(phase)*power*.58,'YXZ');
  }
  stroke(0,0);
  return {id:'sahil-kano',canoe:true,name:'İmbat',x,z,px,pz,hd:heading+Math.PI/2,len:4.2,model,showCatch,lines:new T.Group(),stroke};
}


