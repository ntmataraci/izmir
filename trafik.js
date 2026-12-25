import * as T from './vendor/three.module.min.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import {along,across,stopLine} from './gecit.js';
import {loadMotor,motorPaint,MOTOR_RENK} from './motor.js';

// Tek araç geometrisi. Boya ve sabit renkli parçalar iki ayrı çizim çağrısı kullanır.
function carParts(close=false) {
  const panels=[], trim=[],glass=[];
  function add(geometry,color,x=0,y=0,z=0) {
    geometry.translate(x,y,z);
    if(color===null) { panels.push(geometry); return; }
    const tint=new T.Color(color), count=geometry.attributes.position.count;
    const colors=new Float32Array(count*3);
    for(let i=0;i<count;i++)tint.toArray(colors,i*3);
    geometry.setAttribute('color',new T.BufferAttribute(colors,3));
    trim.push(geometry);
  }
  function box(color,x,y,z,w,h,d) {
    add(new T.BoxGeometry(w,h,d),color,x,y,z);
  }
  function shell(color,base,top) {
    const geometry=new T.BoxGeometry(), p=geometry.attributes.position;
    for(let i=0;i<p.count;i++){
      const [back,front,y,width]=p.getY(i)>0?top:base;
      p.setXYZ(i,p.getX(i)>0?front:back,y,p.getZ(i)*width);
    }
    geometry.computeVertexNormals();
    add(geometry,color);
  }
  const tire=0x191b1e, window=0x273742, chrome=0xb1b6b7;
  if(close){
    // Yatay kesitleri birleştir. Farklı omuz genişlikleri, kaput ve tavanın
    // eğriliğini parça başına yeni çizim çağrısı açmadan oluşturur.
    function loft(rings,closed=true){
      const vertices=[],idx=[],uv=[];
      const n=16;
      rings.forEach(([rear,front,y,r,radius],row)=>{
        for(let corner=0;corner<4;corner++){
          const cx=corner<2?front-radius:rear+radius;
          const cz=(corner===0||corner===3?1:-1)*(r-radius);
          for(let i=0;i<4;i++){
            const a=(1-corner-i/3)*Math.PI/2;
            const k=corner*4+i,b=row*n+k,next=row*n+(k+1)%n;
            vertices.push(cx+Math.cos(a)*radius,y,cz+Math.sin(a)*radius);
            uv.push(k/n,row/(rings.length-1));
            if(row)idx.push(b-n,next-n,b,next-n,next,b);
          }
        }
      });
      const end=(rings.length-1)*n;
      if(closed)for(let i=1;i<n-1;i++)idx.push(0,i+1,i,end,end+i,end+i+1);
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(idx);geo.computeVertexNormals();
      return geo;
    }
    panels.push(loft([
      [-2.08,2.05,.225,.78,.26],[-2.17,2.17,.32,.875,.27],
      [-2.2,2.2,.47,.903,.24],[-2.2,2.2,.68,.915,.25],
      [-2.16,2.14,.79,.905,.26],[-2.09,2.02,.86,.888,.26],
      [-1.97,1.49,.96,.865,.20],[-1.82,1.32,.987,.846,.18]
    ]));
    glass.push(loft([
      [-1.84,1.34,.981,.853,.18],[-1.72,1.12,1.15,.815,.18],
      [-1.44,.69,1.43,.711,.18],[-1.37,.58,1.486,.674,.17]
    ],false));
    panels.push(loft([[-1.47,.64,1.46,.71,.18],[-1.39,.58,1.515,.68,.2],[-1.13,.39,1.55,.56,.27]]));
    const oval=(color,x,y,z,w,h,d)=>add(new T.SphereGeometry(.5,12,8).scale(w,h,d),color,x,y,z);
    box(tire,2.193,.565,0,.028,.248,1.26);
    box(tire,2.176,.374,0,.035,.08,1.37);
    for(let i=0;i<4;i++)box(0x797f83,2.211,.496+i*.05,0,.012,.012,1.23);
    oval(chrome,2.222,.647,0,.039,.118,.118);
    for(const s of [-1,1]){
      add(new T.BoxGeometry(.096,.50,.046).rotateX(-s*.29),0x292c2c,-.26,1.227,s*.782);
      for(const [x,angle,length] of [[.795,.96,.85],[-1.46,-.74,.65]]){
        add(new T.BoxGeometry(.075,length,.057).rotateX(-s*.28).rotateZ(angle),null,x,1.224,s*.78);
      }
      box(chrome,-.25,.979,s*.858,2.77,.019,.02);
      box(0x3b4042,0,.285,s*.85,2.22,.07,.054);
      box(0x484d4c,-.236,.65,s*.91,.012,.4,.012);
      for(const x of [-1.216,-.044]){
        oval(0x3f4240,x,.803,s*.9,.217,.052,.035);
        box(chrome,x,.818,s*.922,.172,.026,.033);
      }
      box(tire,.91,1.048,s*.879,.128,.061,.16);
      oval(null,.912,1.102,s*1.005,.24,.153,.252);
      oval(0x71818a,.842,1.10,s*1.005,.126,.116,.213);
      // Far yuvaları, reflektörler, plaka ve mavi bant.
      for(const end of [-1,1]){
        const x=end*2.153,z=s*.641;
        oval(end>0?0x89949a:0x9c0c0d,x,.742,z,.142,.198,.498);
        box(end>0?0xf3f2df:0xf4533b,end*2.215,.746,z,.015,.043,.347);
        oval(end>0?0xe2ebf4:0xdc2a16,end*2.213,.731,z*.83,.041,.11,.11);
      }
      box(tire,s*2.208,.514,0,.04,.152,.552);
      box(0xf4f4ef,s*2.233,.514,0,.018,.122,.516);
      box(0x224e97,s*2.245,.514,s*.231,.012,.119,.044);
      for(let i=0;i<7;i++)box(0x3e4142,s*2.245,.512,.173-i*.057,.011,.068,.028);
      for(const x of [-1.403,1.401]){
        const wheel=(radius,depth,offset,color)=>add(new T.CylinderGeometry(radius,radius,depth,24).rotateX(Math.PI/2),color,x,.333,s*offset);
        wheel(.366,.026,.915,0x101316);
        wheel(.332,.185,.866,tire);
        wheel(.231,.015,.961,chrome);
        wheel(.208,.015,.971,0x44494b);
        for(let i=0;i<5;i++){
          const a=i*Math.PI/5;
          add(new T.BoxGeometry(.04,.42,.022).rotateZ(a),chrome,x,.333,s*.987);
        }
        wheel(.074,.032,.997,0x858889);
      }
    }
    return [mergeGeometries(panels),mergeGeometries(trim),glass[0]];
  }
  shell(null,[-2.16,2.16,.28,1.69],[-2.2,2.2,.77,1.84]);
  shell(null,[-2.2,2.2,.77,1.84],[-2.08,2.05,.97,1.71]);
  shell(window,[-1.76,1.5,.97,1.7],[-1.01,.69,1.51,1.42]);
  shell(null,[-1.05,.74,1.5,1.47],[-.92,.62,1.56,1.38]);
  box(tire,2.19,.59,0,.045,.27,1.06);
  for(const side of [-1,1]){
    box(0xd8e2dc,2.184,.748,side*.66,.05,.146,.43);
    box(0xb3231e,-2.19,.768,side*.64,.065,.16,.49);
    box(0xecece6,side*2.21,.57,0,.035,.12,.52);
    box(0x373938,side*2.17,.365,0,.045,.09,1.62);
    box(null,.85,1.065,side*.924,.24,.13,.2);
    box(chrome,-.1,.97,side*.85,2.96,.027,.028);
    for(const x of [-.95,-.15,.62]){
      const pillar=new T.BoxGeometry(.082,.554,.035).rotateX(-side*.25);
      add(pillar,tire,x,1.228,side*.783);
    }
    for(const x of [-1.43,1.42]){
      for(const [radius,d,offset,color] of [[.333,.19,.84,tire],[.211,.025,.938,chrome],[.14,.025,.954,0x53585d]]){
        add(new T.CylinderGeometry(radius,radius,d,16).rotateX(Math.PI/2),color,x,.333,side*offset);
      }
    }
  }
  return [mergeGeometries(panels),mergeGeometries(trim)];
}

// Haritada bir cadde onlarca parçadır; araç parça sonunda silinip başa dönüyordu. Tek yönlü parçalar
// uç uca eklenir: ucun önünde, aynı yöne giden en yakın parça aranır (kavşak boşluğu 24 m'ye kadar).
function zincirle(list){
  const kalan=list.slice(),out=[];
  const yon=(p,son)=>{const q=p.pts,[a,b]=son?[q.at(-2),q.at(-1)]:[q[0],q[1]],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/L,(b[1]-a[1])/L]};
  const uygun=(a,b)=>{ // b, a'nın devamı mı? küçük puan iyi
    const [x,z]=a.pts.at(-1),[u,v]=b.pts[0],d=Math.hypot(u-x,v-z),y=yon(a,true),w=yon(b,false),aci=y[0]*w[0]+y[1]*w[1];
    if(d<4.5)return aci>.45?d+(1-aci)*6:null;
    return d<24&&aci>.8&&((u-x)*y[0]+(v-z)*y[1])/d>.9?d+(1-aci)*20:null;
  };
  while(kalan.length){
    let c=kalan.shift();const parca=[c];
    for(let ileri=true;;){
      let en=null;for(const p of kalan){const q=ileri?uygun(parca.at(-1),p):uygun(p,parca[0]);if(q!==null&&(!en||q<en.q))en={q,p}}
      if(!en){if(!ileri)break;ileri=false;continue}
      kalan.splice(kalan.indexOf(en.p),1);ileri?parca.push(en.p):parca.unshift(en.p);
    }
    if(parca.length>1){
      const pts=[];for(const p of parca)for(const q of p.pts)if(!pts.length||Math.hypot(q[0]-pts.at(-1)[0],q[1]-pts.at(-1)[1])>.3)pts.push(q);
      const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
      const uzun=parca.reduce((a,b)=>b.len>a.len?b:a);
      c={...uzun,pts,cum,len:cum.at(-1),n:parca.some(p=>p.n==='Yalı Bulvarı')?'Yalı Bulvarı':uzun.n};
    }
    out.push(c);
  }
  return out;
}

export function createTraffic(scene,paths,parked,lowPower,rnd,samplePath,signal,bati=[]) {
  const ana=paths.filter(p=>['primary','secondary','tertiary'].includes(p.k)),tekYon=p=>p.bulvar||p.tek;
  const zincir=zincirle([...ana.filter(tekYon),...bati.filter(p=>p.tek&&/trunk|primary|secondary/.test(p.k)).map(p=>({...p,bulvar:true}))]);
  const roads=[...ana.filter(p=>!tekYon(p)),...zincir.filter(p=>p.pts.some(([x])=>x>-1061))].filter(p=>p.len>60);
  const cars=[], palette=[0xf4f4f2,0x91979d,0x2b333c,0xc5cccf,0xf6f5ee,0x163654,0xe7a51b];
  // İskele önündeki iki yolun OSM çizim yönü trafik yönüyle aynı.
  const waterfront=roads.filter(p=>p.n==='Yalı Bulvarı' && p.pts.some(([x,z])=>Math.hypot(x,z)<60));
  const others=roads.filter(p=>!waterfront.includes(p));
  for(let i=0;others.length && i<(lowPower?24:60);i++) {
    const p=others[Math.floor(rnd()*others.length)];
    cars.push({p,s:rnd()*p.len,// Bulvarda her yol tek yönlü ve iki şeritlidir
      dir:p.bulvar?(rnd(),1):rnd()<.5?1:-1,speed:6+rnd()*6,offset:p.bulvar?(i%2?2.05:-1.95):p.w*.23,color:palette[Math.floor(rnd()*palette.length)]});
  }
  // Bostanlı: mahalle büyük olduğundan araçlar oyuncunun çevresindeki yollara dağıtılır (yol bitince ya da uzakta kalınca).
  const batiYol=[...bati.filter(p=>!(p.tek&&/trunk|primary|secondary/.test(p.k))),...zincir.filter(p=>!waterfront.includes(p)&&p.pts.some(([x])=>x<-1062))].filter(p=>p.len>70),batiNokta=[];
  for(const p of batiYol){const agir=/trunk|primary|secondary/.test(p.k)?3:p.k==='tertiary'?2:1;for(let s=10;s<p.len;s+=30){const o=samplePath(p,s,{});for(let j=0;j<agir;j++)batiNokta.push([p,s,o.x,o.z])}}
  const serit=(c,p,i)=>{c.p=p;c.dir=p.tek?1:i%2?1:-1;c.offset=c.motor?(p.tek?.05:p.w*.5-.85):p.tek&&p.w>7?(i%4<2?1.95:-1.95):p.w*.23;c.speed=/residential|unclassified/.test(p.k)?4.5+i%3:8+i%5};
  // Yakındaki yol noktaları (oyuncu 60 m'den çok yer değiştirince yenilenir). Işınlanınca her yere,
  // yürürken yalnız 150 m'den uzağa; kameranın önündeyse 250 m'den uzağa konur ki göz önünde belirmesin.
  let cevre=[],cx=1e9,cz=1e9,isinlandi=0;
  const bak=new T.Vector3();
  const yerlestir=(c,eye)=>{
    if((eye.x-cx)**2+(eye.z-cz)**2>3600){
      if((eye.x-cx)**2+(eye.z-cz)**2>22500)isinlandi=12;
      cx=eye.x;cz=eye.z;cevre=batiNokta.filter(n=>{const d=(n[2]-cx)**2+(n[3]-cz)**2;return d>900&&d<115600});
    }
    for(let t=0;t<10&&cevre.length;t++){
      const [p,s,x,z]=cevre[Math.floor(Math.random()*cevre.length)],dx=x-eye.x,dz=z-eye.z,d=Math.hypot(dx,dz);
      if(!isinlandi&&(d<150||d<250&&dx*bak.x+dz*bak.z>0))continue;
      serit(c,p,c.sira);c.s=s;c.uyku=false;c.kt=0;return;
    }
    c.uyku=true;
  };
  if(batiNokta.length)for(let i=0;i<(lowPower?18:72);i++){
    const c={s:0,sira:i,bati:true,uyku:true,x:0,z:9e4,yaw:0,color:palette[i%palette.length]};serit(c,batiYol[0],i);cars.push(c);
  }
  // Yol ağı: yol bitince araç kavşaktaki başka bir yola geçer; çıkmazda geri döner.
  const agKare=new Map(),AK=14;
  for(const p of new Set([...others,...batiYol,...waterfront]))for(let s=0;s<=p.len;s+=5){const o=samplePath(p,s,{}),k=Math.floor(o.x/AK)+','+Math.floor(o.z/AK);const v=[p,s,o.x,o.z,o.dx,o.dz];agKare.has(k)?agKare.get(k).push(v):agKare.set(k,[v])}
  function kavsak(c){
    const e=samplePath(c.p,c.dir>0?c.p.len:0,{}),hx=e.dx*c.dir,hz=e.dz*c.dir,aday=[],katilim=[];
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const [p,s,x,z,dx,dz] of agKare.get((Math.floor(e.x/AK)+i)+','+(Math.floor(e.z/AK)+j))||[]){
      if(p===c.p||Math.hypot(x-e.x,z-e.z)>13)continue;
      if(waterfront.includes(p)){if(dx*hx+dz*hz>-.35)katilim.push([p,s]);continue}
      for(const d of tekYon(p)?[1]:[1,-1])if((d>0?p.len-s:s)>18&&(dx*hx+dz*hz)*d>-.35)aday.push([p,s,d]);
    }
    if(!aday.length&&katilim.length&&(tekYon(c.p)||Math.random()<.5)){if(!katil(c,...katilim[katilim.length>>1])){c.s=c.dir>0?c.p.len-.5:.5;c.hold=.7}return}
    c.gecis=true;
    if(aday.length){
      const [p,s,d]=aday[Math.floor(Math.random()*aday.length)],i=c.sira??0;
      c.p=p;c.s=s;c.dir=d;c.offset=c.motor?(tekYon(p)?.05:Math.max(p.w*.23+1.35,p.w*.5-.75)):tekYon(p)&&p.w>7?(i%4<2?1.95:-1.95):p.w*.23;
    }else if(!tekYon(c.p))c.dir*=-1;
    else if(c.bati)c.uyku=true;                  // haritanın ucu: başka yerde yeniden doğar
    else c.s=c.dir>0?1.5:c.p.len-1.5,c.gecis=false;
  }
  // Yalı Bulvarı'na katılma: sıradaki araçlar arasında boşluk varsa araya girer, yoksa bekler (false).
  // Bulvarın araç sayısı artmasın diye uzaktaki bir araç onun yerine serbest kalır.
  let bakis=null;
  function katil(c,p,s){
    for(const q of queues){
      const M=q.members;if(M[0]?.p!==p||!!M[0].motor!==!!c.motor)continue;
      if(M.some(m=>{const d=Math.abs(m.s-s);return Math.min(d,p.len-d)<(c.motor?4:8.5)}))continue;
      const v=M.findIndex(m=>(m.x-bakis.x)**2+(m.z-bakis.z)**2>250000);if(v<0||M.length<3)continue;
      const u=M[v],{lane,sign,offset}=u;M.splice(v,1);
      Object.assign(u,{p:c.p,bati:c.bati,uyku:!!c.bati,sign:undefined,step:undefined,s:c.dir>0?2:c.p.len-2,dir:c.dir,offset:c.offset});
      Object.assign(c,{p,s,dir:1,lane,sign,offset,bati:false,uyku:false,step:0,velocity:3,gecis:true});
      const i=M.findIndex(m=>m.s>s);M.splice(i<0?M.length:i,0,c);return true;
    }
    return false;
  }
  const queues=[];
  for(const p of waterfront) {
    let crossS,sign;
    for(let j=1;j<p.pts.length;j++){
      const a=along(...p.pts[j-1]),b=along(...p.pts[j]);
      if(a*b<=0 && a!==b && Math.abs(across(...p.pts[j]))<35){
        crossS=T.MathUtils.lerp(p.cum[j-1],p.cum[j],a/(a-b));sign=Math.sign(b-a);break;
      }
    }
    for(const [lane,offset] of [2.1,-2.1].entries()){
      const members=[];
      const count=Math.min(lowPower?26:95,Math.ceil(p.len/(lowPower?52:30))); // hat Bostanlı'ya kadar sürer
      for(let i=0;i<count;i++){
        const car={p,s:(i+.15+lane*.5+.13*Math.sin(i*2))*p.len/count,dir:1,speed:7+lane*2,offset,lane,sign,color:palette[(i+lane*2)%palette.length]};
        cars.push(car);members.push(car);
      }
      if(crossS!==undefined)queues.push({members,limit:crossS-stopLine-2.61});
    }
  }
  // Motosikletler (motor.js): bulvarda iki şeridin arasından, öbür yollarda sağ kenardan gider.
  const motors=[];
  const addMotor=(p,s,dir,speed,offset)=>{const i=motors.length,m={p,s,dir,speed,offset,motor:true,hl:.95,hw:.38,rider:i%2,tint:i%MOTOR_RENK.length,x:0,z:0,yaw:0,lean:0};motors.push(m);return m;};
  for(const p of waterfront){
    const line=cars.find(c=>c.p===p),n=Math.min(lowPower?4:16,Math.max(1,Math.round(p.len/(lowPower?260:150)))),members=[];
    for(let i=0;i<n;i++)members.push(Object.assign(addMotor(p,(i+.6)*p.len/n,1,9.5+i%3,0),{sign:line?.sign}));
    const q=queues.find(q=>q.members[0]?.p===p);
    if(q)queues.push({members,limit:q.limit+1.6,gap:3.2});
  }
  {const list=others.filter(p=>p.len>120&&Math.hypot(...p.pts[0])<1900);
    for(let i=0;list.length&&i<(lowPower?8:22);i++){
      const p=list[(i*7+3)%list.length];
      addMotor(p,(i*.37%1)*p.len,p.bulvar||i%2?1:-1,8.5+i%4,p.bulvar?.05:Math.max(p.w*.23+1.35,p.w*.5-.75));
    }}
  if(batiNokta.length)for(let i=0;i<(lowPower?4:16);i++){const m=addMotor(batiYol[0],0,1,9,1);Object.assign(m,{bati:true,uyku:true,sira:i,z:9e4})}
  const [body,details]=carParts().map((geo,index)=>{
    const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({vertexColors:index===1,roughness:.4,metalness:.18}),cars.length+parked.length);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.frustumCulled=false;
    scene.add(mesh);
    return mesh;
  });
  // Yakın araçlar için üç toplu çizim. Cam ve kaporta yansımaları bakışla değişir.
  const street=new T.TextureLoader().load('./models/macera/9.jpg');
  street.wrapS=T.MirroredRepeatWrapping;
  street.colorSpace=T.SRGBColorSpace;
  const reflectStrength={value:1};
  const near=carParts(true).map((geo,index)=>{
    const mat=new T.MeshStandardMaterial({color:index===2?0x1c2c39:0xffffff,
      vertexColors:index===1,roughness:[.26,.54,.16][index],metalness:[.28,.09,.21][index]});
    if(index!==1){
      mat.customProgramCacheKey=()=> 'traffic-reflection-'+index;
      mat.onBeforeCompile=shader=>{
        shader.uniforms.streetView={value:street};
        shader.uniforms.reflectionLight=reflectStrength;
        shader.fragmentShader='uniform sampler2D streetView;uniform float reflectionLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          vec2 coords=vec2(atan(ray.z,ray.x)*.63662,.52+ray.y*.53);
          vec3 reflected=texture2D(streetView,coords,1.5).rgb;
          float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          outgoingLight+=reflected*reflectionLight*(${index===2?'.23+rim*.28':'.045+rim*.15'});
          #include <opaque_fragment>`);
      };
    }
    const mesh=new T.InstancedMesh(geo,mat,cars.length+parked.length);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.frustumCulled=false;
    scene.add(mesh);
    return mesh;
  });
  // Gece modunda hareketli araçların far ve stop ışıkları
  const headGeo=mergeGeometries([-1,1].map(s=>new T.BoxGeometry(.06,.14,.42).translate(2.19,.748,s*.66)));
  const tailGeo=mergeGeometries([-1,1].map(s=>new T.BoxGeometry(.06,.15,.46).translate(-2.2,.768,s*.64)));
  const headMat=new T.MeshBasicMaterial({color:0xfff2cc});
  const tailMat=new T.MeshBasicMaterial({color:0xff2e24});
  const headLights=new T.InstancedMesh(headGeo,headMat,Math.max(1,cars.length));
  const tailLights=new T.InstancedMesh(tailGeo,tailMat,Math.max(1,cars.length));
  headLights.frustumCulled=tailLights.frustumCulled=false;
  headLights.visible=tailLights.visible=false;
  if(cars.length){scene.add(headLights,tailLights);}
  cars.forEach((c,i)=>{c.sira??=i});motors.forEach((c,i)=>{c.sira??=i});
  const matrix=new T.Matrix4(), point={};
  const fleet=[...cars,...parked],all=[...cars,...motors,...parked];
  const colors=fleet.map(c=>new T.Color(c.color));
  const scales=fleet.map((c,i)=>new T.Vector3(1,.966+.108*((i*11)%7)/6,1));
  const far=[body,details],gaze=new T.Vector3();
  body.castShadow=details.castShadow=false;
  // Motorların çizimi: gövde ve iki ayrı sürücü, renk örnek başına.
  let motorBatch=null;
  if(motors.length)Promise.all([loadMotor(),new GLTFLoader().loadAsync('./models/motor-surucu.glb')]).then(([m,r])=>{
    const batch=(geo,mat,n)=>{const o=new T.InstancedMesh(geo,mat,n);o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;o.count=0;o.setColorAt(0,new T.Color(1,1,1));scene.add(o);return o;};
    const people=[];r.scene.traverse(o=>{if(o.isMesh)people.push(o);});people.sort((a,b)=>a.name<b.name?-1:1);
    const skin=motorPaint(people[0].material);
    motorBatch={bike:batch(m.uzak.geometry,motorPaint(m.uzak.material),motors.length),riders:people.map(o=>batch(o.geometry,skin,motors.length)),
      lamp:batch(mergeGeometries([new T.SphereGeometry(.075,10,8).translate(0,.97,-.43)]),headMat,motors.length),tail:batch(new T.BoxGeometry(.1,.07,.03).translate(0,.66,.9),tailMat,motors.length)};
    motorBatch.lamp.castShadow=motorBatch.tail.castShadow=false;
  }).catch(e=>console.warn('Trafik motorları yüklenemedi:',e?.message||e));
  const motorColors=MOTOR_RENK.map(c=>new T.Color(c)),helmets=[0x202326,0xf0eee8,0xb3261e,0x2a4d7a,0xe2b32c].map(c=>new T.Color(c));
  const euler=new T.Euler(0,0,0,'YXZ');
  function drawMotors(eye,air){
    if(!motorBatch)return;
    const B=motorBatch,n=[0,0];let k=0;
    motors.forEach((c,i)=>{
      const ex=c.x-eye.x,ez=c.z-eye.z,d2=ex*ex+ez*ez;
      if(air||d2>(lowPower?8100:32400)||(d2>100&&ex*gaze.x+ez*gaze.z<-6))return;
      matrix.makeRotationFromEuler(euler.set(0,c.yaw-Math.PI/2,c.lean)).setPosition(c.x,.065,c.z);
      B.bike.setMatrixAt(k,matrix);B.bike.setColorAt(k,motorColors[c.tint]);B.lamp.setMatrixAt(k,matrix);B.tail.setMatrixAt(k,matrix);k++;
      const R=B.riders[c.rider],j=n[c.rider]++;R.setMatrixAt(j,matrix);R.setColorAt(j,helmets[i%helmets.length]);
    });
    B.bike.count=B.lamp.count=B.tail.count=k;B.riders.forEach((r,i)=>{r.count=n[i];});
    B.lamp.visible=B.tail.visible=headLights.visible;
    for(const o of [B.bike,...B.riders,B.lamp,B.tail]){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;}
  }
  const update=(dt,camera)=>{
    for(const {members,limit,gap=5.85} of queues){
      // Her araç için önceki karede öndeki tamponun konumunu kullan.
      for(let i=0;i<members.length;i++){
        const car=members[i],ahead=members[(i+1)%members.length];
        let space=ahead===car?1e3:T.MathUtils.euclideanModulo(ahead.s-car.s,car.p.len)-gap;
        if(signal.stop&&car.s<=limit+.001)space=Math.min(space,limit-car.s);
        const desired=Math.sqrt(7*Math.max(0,space));
        car.velocity=Math.min(car.speed,(car.velocity??car.speed)+dt*2.65,desired);
        car.step=Math.max(0,Math.min(space,car.velocity*dt));
      }
    }
    const goz=bakis=camera.position,batida=goz.x<-880&&goz.z<720;
    camera.getWorldDirection(bak);if(isinlandi>0)isinlandi--;
    const advance=c=>{
      if(c.bati){
        if(!batida){c.uyku=true;c.z=9e4;cx=1e9;return}
        if(c.uyku||(c.x-goz.x)**2+(c.z-goz.z)**2>160000){yerlestir(c,goz);if(c.uyku){c.z=9e4;return}}
      }
      // Önünde oyuncu varsa ya da çarpıştıysa fren (carpisma.js hold verir).
      if(c.hold>0){c.hold-=dt;c.velocity=0;}
      c.s+=c.hold>0?0:(c.step??c.dir*c.speed*dt);
      if(c.step!==undefined)c.s=T.MathUtils.euclideanModulo(c.s,c.p.len);
      else if(c.dir>0?c.s>c.p.len-1:c.s<1)kavsak(c);
      const eskiX=c.x,eskiZ=c.z;
      samplePath(c.p,c.s,point);
      const dx=point.dx*c.dir, dz=point.dz*c.dir;
      let offset=c.offset;
      // Çarşı girişindeki yaya meydanını ve heykelleri açık tut.
      if(c.sign) {
        const distance=Math.hypot(point.x+35.4,point.z-.6);
        const bypass=c.sign*((c.motor?3.35:c.lane===0?5:1.7)-c.sign*across(point.x,point.z));
        offset=T.MathUtils.lerp(bypass,offset,T.MathUtils.smootherstep(distance,10,31));
      }
      c.x=point.x-dz*offset;
      c.z=point.z+dx*offset;
      // Yeni yola geçiş: konum farkı bir iki saniyede erir, araç kavşakta kayarak döner
      if(c.gecis&&!Number.isFinite(eskiX+eskiZ))c.gecis=false; // ilk karede dönen aracın eski yeri yok
      if(c.gecis){c.gecis=false;c.kx=eskiX-c.x;c.kz=eskiZ-c.z;c.kt=2.5}
      if(c.kt>0){c.kt-=dt;const f=Math.exp(-2.4*dt);c.kx*=f;c.kz*=f;c.x+=c.kx;c.z+=c.kz}
      const yaw=Math.atan2(-dz,dx);
      if(c.motor&&dt>0){const t=Math.atan2(Math.sin(yaw-c.yaw),Math.cos(yaw-c.yaw));c.yaw+=t*Math.min(1,dt*5);c.lean+=(T.MathUtils.clamp(t*.9,-.4,.4)-c.lean)*Math.min(1,dt*4);}
      else if(c.kt>0&&c.yaw!==undefined){const t=Math.atan2(Math.sin(yaw-c.yaw),Math.cos(yaw-c.yaw));c.yaw+=t*Math.min(1,dt*3.2)}
      else c.yaw=yaw;
    };
    cars.forEach(advance);motors.forEach(advance);
    let nearCount=0,farCount=0;
    const eye=camera.position,range=lowPower?24:46,air=eye.y>60;
    camera.getWorldDirection(gaze);
    for(let i=0;i<fleet.length;i++){
      const {x,z,yaw}=fleet[i];
      // Arkada kalan ve sisin yuttuğu araçlar çizilmez (gölgesi kadraja düşebilsin diye 9 m pay).
      if(!air){const ex=x-eye.x,ez=z-eye.z;if(ex*gaze.x+ez*gaze.z<-9||ex*ex+ez*ez>360000)continue;}
      const close=(eye.x-x)**2+(eye.z-z)**2+eye.y**2<range*range;
      const meshes=close?near:far,slot=close?nearCount++:farCount++;
      matrix.makeRotationY(yaw).scale(scales[i]).setPosition(x,.065,z);
      for(const mesh of meshes)mesh.setMatrixAt(slot,matrix);
      meshes[0].setColorAt(slot,colors[i]);
      if(headLights.visible&&i<cars.length){headLights.setMatrixAt(i,matrix);tailLights.setMatrixAt(i,matrix);}
    }
    for(const batch of [near,far]){
      for(const mesh of batch){
        mesh.count=batch===near?nearCount:farCount;
        mesh.instanceMatrix.needsUpdate=true;
      }
      if(batch[0].instanceColor)batch[0].instanceColor.needsUpdate=true;
    }
    if(headLights.visible){headLights.instanceMatrix.needsUpdate=tailLights.instanceMatrix.needsUpdate=true;}
    drawMotors(eye,air);
  };
  update.fleet=all;update.moving=cars.length+motors.length;update.motors=motors;update.roads=roads;update.batiYol=batiYol;
  update.setNight=night=>{
    reflectStrength.value=night ? .15 : 1;
    headLights.visible=tailLights.visible=!!night && cars.length>0;
    if(headLights.visible){headLights.instanceMatrix.needsUpdate=tailLights.instanceMatrix.needsUpdate=true;}
  };
  return update;
}
