import {contactShadows} from "./yayalar.js";
import {panPoint,panYaw,panTables} from "./carsi-rota.js";
import * as T from './vendor/three.module.min.js';

// Cephe boyunca u, sokağa doğru v. Sabit parçalar dünyanın ortak çizim grubuna girer.
export function createSquare({scene,box,textSign,bench,benches,flag,pierEntrance,streetFixtures,lampHeadMat}){
  const shadows=contactShadows(scene,48);
  shadows.count=0;
  function shade([x,z],y,width,depth,angle){
    const m=new T.Matrix4().makeRotationY(angle);
    m.scale(new T.Vector3(width,1,depth)).setPosition(x,y,z);
    shadows.setMatrixAt(shadows.count++,m);
  }
  for(const [u,v] of panTables)shade(panPoint(u,v),.076,3.15,1.42,panYaw);
  const black=0x242729,white=0xe8e5dc,timber=0x97613b,green=0x194838,red=0x9b2926;
  function reflectiveGlass(id){
    const reflection=new T.TextureLoader().load('./models/macera/'+id+'.jpg');
    reflection.colorSpace=T.SRGBColorSpace;
    reflection.wrapS=T.MirroredRepeatWrapping;
    const glass=new T.MeshStandardMaterial({color:0x40627c,roughness:.21,metalness:.13});
    // Yansıma, sabit bir fotoğraf gibi camla birlikte kaymasın. Sadece üst katları örnekle.
    glass.onBeforeCompile=shader=>{
      shader.uniforms.sokak={value:reflection};
      shader.fragmentShader='uniform sampler2D sokak;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 eye=normalize(vViewPosition);
        vec3 r=inverseTransformDirection(reflect(-eye,normalize(vNormal)),viewMatrix);
        vec2 st=vec2(.4+atan(r.x,r.z)*.54,clamp(.76+r.y*.55,.58,.986));
        vec3 mirrored=texture2D(sokak,st).rgb;
        diffuseColor.rgb=mix(diffuseColor.rgb,mirrored*vec3(.44,.61,.79),.65);
      `);
    };
    return glass;
  }
  const glass=reflectiveGlass(3),pierGlass=reflectiveGlass(18);
  function wall([[x,z],[a,b]]){
    const angle=Math.atan2(z-b,a-x),c=Math.cos(angle),s=Math.sin(angle),len=Math.hypot(a-x,b-z);
    const point=(u,v)=>[(x+a)/2+c*u+s*v,(z+b)/2-s*u+c*v];
    function part(col,u,y,v,w,h,d,mat){
      const [X,Z]=point(u,v);box(col,X,y,Z,w,h,d,angle,0,mat);
    }
    function sign(t,u,y,v,w,h,bg,fg){
      const [X,Z]=point(u,v);return textSign(t,X,y,Z,w,h,angle,bg,fg);
    }
    function banner(u,y,v,w,h,turn=0){
      const [X,Z]=point(u,v);
      const geo=new T.PlaneGeometry(w,h,14,3),p=geo.attributes.position;
      for(let i=0;i<p.count;i++)p.setZ(i,.047*w*Math.sin(p.getX(i)*11/w+u+p.getY(i)));
      geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,flag);
      mesh.rotation.set(0,angle+turn,0);mesh.position.set(X,y,Z);scene.add(mesh);
    }
    function obstacle(u,v,r){streetFixtures.push([...point(u,v),r])}
    return {point,angle,len,part,sign,banner,obstacle};
  }

  const side=wall([[-78.2,-49.6],[-46.8,-29.2]]);
  const front=wall([[-46.8,-29.2],[-33,-50.4]]);
  for(const face of [side,front]){
    const {part,len}=face;
    part(white,0,12.4,.135,len,16.4,.3);
    const width=face===side?24.6:17.2,mid=(len-width)/2*(face===side?1:-1);
    part(0x192938,mid,12.22,.32,width,15.88,.27);
    for(let j=0;j<5;j++){
      const count=face===side?14:10;
      for(let k=0;k<count;k++){
        const u=mid+((k+.5)/count-.5)*width;
        part(black,u,6.03+j*3,.46,width/count-.064,2.94,.08,glass);
      }
      part(0x603f36,mid,4.52+j*3,.493,width,.05,.075);
    }
    for(const k of [-1,1])part(white,mid+k*(width/2-.42),12.42,.52,.84,16.4,.92);
    if(face===front){
      part(0x17437a,mid,19.83,.63,width,1.62,.64);
      face.sign('TÜRKİYE İŞ BANKASI',mid,19.83,.961,width-.18,1.61,'#17437a','#ffffff');
    }
  }
  // Kireç taşı kaplama ek yerleri ve yan cephede koyu renk ofis camları.
  for(let k=0;k<5;k++){
    const y=6.12+3*k;
    for(let j=0;j<6;j++){
      side.part(0xc7c5bf,-17.64+j*2.03,y,.32,2.01,2.98,.14);
      if(j===1||j===2)side.part(black,-17.64+j*2.03,y,.415,1.99,2.19,.1,glass);
    }
  }
  // İpek'in tentesi altındaki dondurma tezgâhı.
  const ice=wall([[-68.8,-30.3],[-75.4,-37.3]]);
  const uIce=-ice.len/4-.36;
  ice.part(0x86847e,uIce,.49,.69,3.23,.86,1.04);
  ice.part(white,uIce,.6,1.228,3.18,.54,.064);
  ice.sign('DONDURMA',uIce,.61,1.265,2.27,.42,'#f6efde','#932d23');
  ice.sign('DONDURMA   •   KÜLAH   •   KUP',uIce,2.47,.41,3.73,.43,'#f6efde','#932d23');
  const displayGlass=new T.MeshStandardMaterial({color:0xaddded,roughness:.1,transparent:true,opacity:.21,depthWrite:false});
  ice.part(white,uIce,1.28,1.18,3.16,.69,.043,displayGlass);
  for(const k of [-1,0,1]){
    ice.part(black,uIce+k*1.57,1.28,1.18,.042,.74,.06);
    ice.obstacle(uIce+k*1.09,.77,.64);
  }
  ice.part(white,uIce,1.65,.79,3.23,.056,.88);
  for(let j=0;j<7;j++){
    const x=uIce+(j-3)*.435;
    ice.part(0xb4b7b4,x,.967,.78,.422,.149,.68);
    ice.part([0xf9ddbd,0x9cad5c,0x643326,0xfcce6c,0xef8597,0xae5740,0xf3e7b9][j],x,1.069,.78,.383,.13,.63);
  }
  // Bankanın önündeki ahşap gölgelik, oturma sırası ve sarmaşıklar.
  const {part,point,banner,obstacle,angle}=side;
  for(const u of [2,5,8,11]){
    for(const v of [1.25,3.06])part(timber,u,1.53,v,.15,2.94,.15);
    part(white,u,.376,2.18,.91,.62,1.98);
    part(0x503b27,u,.7,2.18,.82,.045,1.87);
    for(let j=0;j<17;j++){
      const t=j*.92;
      part(j%2?0x386038:0x63834a,u+.19*Math.sin(t),.81+j*.12,3+.18*Math.cos(t),.23,.21,.24);
    }
    shade(point(u,2.23),.076,2.8,3.1,angle);
    obstacle(u,2,.75);obstacle(u,3,.4);
  }
  for(const v of [1.25,3.06])part(timber,6.5,3.03,v,9.94,.16,.18);
  for(let j=0;j<24;j++)part(timber,1.68+j*.42,3.19,2.16,.115,.17,2.43);
  for(const u of [3.5,6.5,9.5]){
    shade(point(u,2.54),.076,3.45,1.8,angle);
    const [x,z]=point(u,2.54);bench(x,z,angle,.062);benches.at(-1).occupied=true;
    for(const a of [-.58,.58])obstacle(u+a,2.55,.57);
  }
  // Bayraklı satış askısı.
  for(const u of [12.14,13.9]){
    part(black,u,1,3.02,.047,1.87,.047);part(black,u,.13,3.02,.08,.06,.89);
    obstacle(u,3,.35);
  }
  part(black,13,1.9,3.02,1.86,.046,.046);
  for(let j=0;j<15;j++)part([white,red,black][j%3],12.2+.11*j,1.36,3.02,.075,.93,.6);
  banner(13,1.38,3.4,1.32,.87);obstacle(13,3,.65);
  // Karşılıklı iki cephe arasına hafifçe sarkan bayrak sıraları.
  const cables=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:black}),44);
  cables.count=0;scene.add(cables);
  for(const [x,z,yaw,width] of [[-61,-31,.82,14],[-82,-47,.86,13],[-112,-73,.92,14],[-198,-137,.93,14]]){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const row=wall([[x-width*c/2,z+width*s/2],[x+width*c/2,z-width*s/2]]);
    for(let i=-5;i<=5;i++){
      const u=i*width/11,y=5.25+i*i*.036;
      const [ax,az]=row.point(u,0),slope=Math.atan(.072*i*11/width);
      const line=new T.Object3D();
      line.rotation.set(0,yaw,slope);line.position.set(ax,y,az);
      line.updateMatrix();cables.setMatrixAt(cables.count++,line.matrix.scale(new T.Vector3(width/11/Math.cos(slope)+.02,.021,.021)));
      if(i%2===0)row.banner(u,y-.34,0,.98,.69);
      else row.part(white,u,y-.25,0,.75,.48,.02);
    }
  }
  if(!pierEntrance)return;
  const pier=wall(pierEntrance),b=pier.part,L=pier.len;
  // Camlı bekleme salonu. Ön yüzü rıhtımın içinde tut, meydanı açık bırak.
  b(white,0,5.54,.05,L,1.49,.91);
  b(0x203632,0,7.84,-.33,L,2.94,.7);
  b(white,0,9.76,.03,L,1.14,1.04);
  for(let j=0;j<24;j++){
    const u=((j+.5)/24-.5)*L;
    b(j%3===0?0x437971:0x376b66,u,7.74,.13,L/24-.044,2.85,.23);
    b(0x27463e,u,9.04,.26,L/24-.054,.21,.04);
    b(white,u,9.51,.57,.018,1.58,.022);
    b(white,u,6.32,.29,L/24-.038,.28,.13);
    if(j%2===0)b(white,u,8.69,.26,.24,.046,.02,lampHeadMat);
  }
  for(let j=-3;j<=3;j++){
    const u=j*5.24;
    b(white,u,2.67,-.44,.64,4.42,.85);
    b(0xbfbdb7,u,.71,-.44,.74,.46,.93);
    shade(pier.point(u,-.68),.512,3.7,2.7,pier.angle);
    pier.obstacle(u,-.44,.56);
  }
  pier.sign('KARŞIYAKA',0,5.55,.519,11,1.47,'#eae6de','#161d26');
  for(const u of [-5.95,5.95])pier.sign('KSK',u,5.55,.52,1,1,'#eae6de','#ba2522');
  pier.sign('Garanti BBVA',0,9.76,.575,8.8,1.12,'#eae6de','#184571');
  pier.banner(0,3.41,.56,2.65,2.89);
  // Gevrek tezgâhı: iki raf, cam, tekerler ve tentenin altında simitler.
  const U=4.3,V=-.62;
  shade(pier.point(U,V),.515,4.22,2,pier.angle);
  // Giriş kapılarını iki açık geçişin yanına topla.
  for(const u of [-11.3,-7.8,-3.9,3.9,7.8,11.3]){
    b(0x364345,u,2.31,-5.8,2.8,3.63,.25);
    b(0x21353a,u,2.12,-5.63,2.6,3.04,.1,pierGlass);
    b(black,u,2.21,-5.53,.046,3.24,.12);
    b(timber,u,1.57,-5.51,2.68,.07,.09);
    for(const du of [-.96,0,.96])pier.obstacle(u+du,-5.8,.58);
    shade(pier.point(u,-5.72),.513,5.28,1.87,pier.angle);
  }
  b(0x3c4447,0,4.48,-5.82,25.8,.95,.62);
  pier.sign('VAPUR  GİRİŞİ',0,4.41,-5.48,5.91,.83,'#263d46','#ffcf79');
  const cart=(col,u,y,v,w,h,d,mat)=>b(col,U+u,y+.5,V+v,w,h,d,mat);
  const pane=new T.MeshStandardMaterial({color:0x9ecedc,transparent:true,opacity:.17,depthWrite:false});
  cart(green,0,.7,0,2.14,.7,.88);cart(white,0,.69,.45,2.08,.54,.04);
  cart(red,0,2.22,.22,2.58,.114,1.76);cart(white,0,2.29,.22,2.5,.04,1.69);
  cart(white,0,1.59,.45,2,1.03,.026,pane);
  for(const i of [-1,1]){
    for(const j of [-1,1])cart(green,i*1.02,1.58,j*.417,.064,1.15,.06);
    const [x,z]=pier.point(U+i*.84,V+.48);
    const wheel=new T.Mesh(new T.TorusGeometry(.31,.039,7,24),new T.MeshStandardMaterial({color:black}));
    wheel.position.set(x,.85,z);wheel.rotation.y=pier.angle;scene.add(wheel);
    cart(red,.84*i,.35,.49,.59,.031,.035);cart(red,.84*i,.35,.49,.03,.59,.035);
    pier.obstacle(U+i*.57,V,.68);
  }
  pier.sign('KARŞIYAKA  •  GEVREK',U,1.18,V+.48,1.55,.46,'#e9deba','#9b3826');
  const bread=new T.InstancedMesh(new T.TorusGeometry(.116,.039,8,22),new T.MeshStandardMaterial({roughness:.85}),24);
  for(let k=0;k<2;k++){
    cart(timber,0,1.05+k*.51,0,2.02,.05,.87);
    for(let j=0;j<12;j++){
      const [x,z]=pier.point(U+(j%6-2.5)*.315,V+(j<6?-.2:.2));
      const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(Math.PI*.5+.18*Math.sin(j),pier.angle,0,'YXZ'));
      bread.setMatrixAt(k*12+j,m.setPosition(x,1.655+k*.51,z));
      bread.setColorAt(k*12+j,new T.Color(j%2?0xd88b39:0xb96121));
    }
  }
  scene.add(bread);
  b(0x8f4930,14,1.94,-1.45,2.58,2.88,2);
  b(0x314458,14,2.22,-.433,2.42,1.17,.04);
  pier.sign('POLİS',14,3.04,-.396,2.39,.58,'#f9f6ef','#152c6b');
  for(const u of [13.37,14.63])pier.obstacle(u,-1.45,1.18);
}
