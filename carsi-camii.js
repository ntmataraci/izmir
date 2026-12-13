import * as T from './vendor/three.module.min.js';
import {point,camiYaw as yaw} from './cami-plan.js';
import {contactShadows} from './yayalar.js';

export function addCarsiCamii({scene,box,cyl,put,textSign,flag,lampHeadMat,streetFixtures,branches,tree}){
  const cream=0xe5d9bd,trim=0xbdb6a7,clay=0xad513b,deep=0x753a31,gold=0xbc9553,lead=0x818996;
  const iron=0x34302c,white=0xf0e9d6,green=0x185236;
  const group=new T.Group();
  group.name='M. Kemalpaşa Camii ve 1722 Sokak';
  group.position.set(-155,0,-52);group.rotation.y=yaw;scene.add(group);
  const mats=new Map();
  function mesh(geometry,tint,u,y,v){
    if(!mats.has(tint))mats.set(tint,new T.MeshStandardMaterial({color:tint,roughness:.63,side:T.DoubleSide}));
    const m=new T.Mesh(geometry,mats.get(tint));m.position.set(u,y,v);
    m.castShadow=m.receiveShadow=true;group.add(m);return m;
  }
  function b(t,u,y,v,w,h,d,rot=0,mat){
    const [x,z]=point(u,v);box(t,x,y,z,w,h,d,yaw+rot,0,mat);
  }
  function column(t,u,y,v,r,h){
    const [x,z]=point(u,v);cyl(t,x,y,z,r,h);
  }
  function shape(type,t,u,y,v,w,h,d){
    const [x,z]=point(u,v);put(type,t,x,y,z,w,h,d,0,yaw);
  }
  function sign(label,u,y,v,w,h,bg,fg,rot=0){
    const [x,z]=point(u,v);textSign(label,x,y,z,w,h,yaw+rot,bg,fg);
  }
  const block=(u,v,r)=>streetFixtures.push([...point(u,v),r]);
  const shades=contactShadows(scene,28);shades.count=0;
  function shade(u,v,w,d){
    const [x,z]=point(u,v);
    shades.setMatrixAt(shades.count++,new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(w,1,d)).setPosition(x,.087,z));
  }
  // Doğal taş kaplama, derzler ve girişin iki yanındaki merdivenler.
  b(trim,2,3.06,-6.5,22,6.12,15);
  for(let i=0;i<17;i++)for(let j=0;j<6;j++){
    b((i+2*j)%5?cream:0xdfd2ba,-9+(i+.5)*22/17,.51+j*1.01,1.028,22/17-.018,.998,.081);
  }
  b(lead,2,6.13,-6.5,22.22,.2,15.31);
  for(const u of [-7.4,11.3]){
    b(iron,u,2.32,1.11,2.32,3.9,.12);
    for(let i=0;i<8;i++)b(trim,u,.146+.13*i,3.66-.3*i,2.42,.166+i*.26,.31);
    for(const side of [-1,1])for(let i=0;i<8;i++){
      b(iron,u+side*1.15,.69+.26*i,3.66-.3*i,.041,.91,.046);
      b(iron,u+side*1.15,1.14+.26*i,3.66-.3*i,.064,.067,.34);
    }
    for(const du of [-.65,.65])for(const v of [1.9,3.13])block(u+du,v,.94);
  }
  // Sivri kemer ve bölmeli yeşil cam. Kemerin alt yüzü saçak arkasında kalır.
  function arch(width,top,material,v){
    const outline=new T.Shape();outline.moveTo(-width,0);
    outline.bezierCurveTo(-width,top*.55,-width*.46,top*.85,0,top);
    outline.bezierCurveTo(width*.46,top*.85,width,top*.55,width,0);
    outline.closePath();
    return mesh(new T.ExtrudeGeometry(outline,{depth:.13,bevelEnabled:false,curveSegments:22}),material,-.8,0,v);
  }
  arch(6,8.18,clay,1.16);
  const pane=arch(5.43,7.58,0x3f746c,1.31);
  const map=new T.TextureLoader().load('./models/macera/20.jpg');
  map.colorSpace=T.SRGBColorSpace;
  pane.material.onBeforeCompile=shader=>{
    shader.uniforms.square={value:map};
    shader.fragmentShader='uniform sampler2D square;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition),normalize(vNormal)),viewMatrix);
      vec2 st=vec2(.5+.44*dir.x,clamp(.55+.55*dir.y,.29,.95));
      diffuseColor.rgb+=texture2D(square,st).rgb*vec3(.16,.23,.17);
    `);
  };
  for(let j=-5;j<=5;j++){
    const h=7.55-Math.abs(j)*.62-j*j*.036;
    b(iron,-.8+j*.91,h*.5,1.465,.053,h,.08);
  }
  for(const [y,w] of [[1.1,10.6],[2.92,9.7],[3.83,8.94],[5.6,4.65],[6.18,3]])b(iron,-.8,y,1.48,w,.057,.069);
  b(0x1b2929,-1.72,1.54,1.55,2.97,3,.09);
  for(const u of [-2.44,-1]) {
    b(0x355b4f,u,1.52,1.62,1.39,2.79,.05);b(gold,u,1.43,1.69,.045,.79,.042);
  }
  for(const u of [6.05,8.44]){
    b(0x2a3435,u,1.55,1.12,1.38,2.17,.09);
    for(let j=-3;j<=3;j++)b(iron,u+.19*j,1.55,1.19,.027,2.18,.03);
  }
  b(deep,1.2,4.34,2.77,23,.25,3.53);
  b(clay,1.2,4.65,4.51,23.09,.84,.26);
  b(0x60514c,1.2,5.093,4.51,23.18,.067,.36);
  sign('M. KEMALPAŞA CAMİİ',-.9,4.667,4.648,9.68,.819,'#a95340','#ffe0c1');
  for(const u of [-9.6,-5.9,-2.1,1.7,5.48,9.25,12.43]){
    b(clay,u,2.26,4.15,.282,4.47,.32);
    b(deep,u,.32,4.15,.415,.6,.44);block(u,4.15,.395);
    for(const v of [2.35,3.72])b(white,u,4.191,v,.27,.049,.27,0,lampHeadMat);
  }
  for(const u of [5.76,7.18]){
    b(cream,u,5.744,1.33,1.08,.677,.52);
    b(0x777578,u,5.744,1.6,.448,.44,.032);
    for(let k=-2;k<=2;k++)b(trim,u,5.744+.076*k,1.627,.46,.016,.014);
  }
  // Kurşun örtünün kaburgaları ve tepe alemi.
  const dome=mesh(new T.SphereGeometry(6.46,64,24,0,Math.PI*2,0,Math.PI/2),lead,0,6.22,-5.9);
  dome.scale.y=.76;
  const rib=new T.TorusGeometry(6.465,.036,5,25,Math.PI/2);
  for(let k=0;k<32;k++){
    const m=mesh(rib,0x606774,0,6.22,-5.9);m.rotation.y=k*Math.PI/16;m.scale.y=.76;
  }
  function finial(u,y,v){
    column(gold,u,y+.36,v,.041,.79);
    shape('sphere',gold,u,y+.225,v,.158,.158,.158);
    mesh(new T.TorusGeometry(.132,.021,8,19,5.12),gold,u,y+.8,v).rotation.z=2.15;
  }
  finial(0,11.12,-5.9);
  for(const [u,v] of [[8,-11.9],[10,.05]]){
    column(cream,u,13.85,v,.874,15.4);
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5;
      b(j%2?gold:trim,u+Math.sin(a)*.857,13.88,v+Math.cos(a)*.857,.138,15.33,.071,a);
    }
    for(const [y,r,h,t] of [[21.56,1,.32,gold],[21.86,1.22,.3,cream],[22.1,1.41,.21,trim],[22.94,1.4,.085,gold],[24.13,.685,4.05,cream],[26.24,.8,.22,gold]]){
      column(t,u,y,v,r,h);
    }
    for(let k=0;k<24;k++)column(gold,u+1.34*Math.cos(k*Math.PI/12),22.55,v+1.34*Math.sin(k*Math.PI/12),.03,.83);
    shape('cone',lead,u,28.4,v,.91,4.25,.91);finial(u,30.52,v);
  }
  // Bayrak direği, avlu korkuluğu ve tuğla çiçeklik.
  column(white,3.41,5.07,6.21,.052,10.14);block(3.41,6.21,.26);
  const cloth=new T.PlaneGeometry(2.15,1.41,16,4),p=cloth.attributes.position;
  for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*5+p.getY(i))*.119);
  cloth.computeVertexNormals();
  const banner=new T.Mesh(cloth,flag);banner.position.set(4.49,9.06,6.21);group.add(banner);
  for(let j=0;j<=66;j++){
    const u=-10+j*.179;
    b(iron,u,.769,5.86,.026,1.45,.029);
    if(j%3===0)shape('cone',iron,u,1.56,5.86,.046,.16,.046);
  }
  for(const y of [.28,1.2])b(iron,-4.1,y,5.86,11.87,.045,.05);
  for(let j=0;j<21;j++){
    const u=-9.65+j*.56,v=7.44+.41*Math.cos((j-10)*.27);
    b(deep,u,.278,v-.689,.584,.507,1.44);
    for(let k=0;k<3;k++)b(k===1?0x9b4936:0x884232,u,.16+.139*k,v,.546,.126,.084);
    b(0x885345,u,.527,v,.551,.059,.224);
    block(u,v-.46,.85);
    for(let k=0;k<3;k++)shape('ico',[0x415b32,0x58713d,0x647849][(k+j)%3],u+.197*Math.sin(j+k),.71+.17*Math.cos(j+k),v-.51-k*.241,.45,.34+.19*Math.abs(Math.cos(j*3+k)),.5);
    if(j%3===0)shade(u,v-.6,4.15,2.51);
  }
  sign('← TUVALET',-7.3,2.25,6,1.57,.586,'#f4ede4','#b62423');
  // Bahçe ve girişteki ışıklı duyuru panosu.
  b(white,-1.44,3.31,2.68,3.44,.661,.091);
  b(iron,-1.44,3.31,2.745,3.35,.565,.046);
  for(const u of [-2.84,-.04])b(iron,u,3.936,2.68,.024,.629,.024);
  b(white,3.32,1.83,2.01,1.04,1.16,.056);
  sign('CAMİ DERNEĞİ',3.32,2.232,2.05,1.02,.239,'#a33b32','#ffffff');
  for(let i=0;i<6;i++)b(0x595a54,3.32,1.993-i*.106,2.042,.71+.155*Math.sin(i*4),.021,.022);
  tree(...point(-8.18,6.98),5.9);
  for(let j=0;j<29;j++){
    const [x,z]=point(-9.5+.401*j,7.33+.39*Math.cos(.39*j));
    for(let k=0;k<3;k++){
      put('branch',0xffffff,x,.993+.192*Math.sin(5*j),z,1.18,1.34,1,.44*k-.26,yaw+k*1.04,0,branches);
    }
  }
  // Kafenin yeşil şemsiyeleri ve masaları.
  const diners=[];
  for(const [i,v] of [13.7,17.42,21.17].entries()){
    const u=-3.9;
    column(white,u,1.49,v,.045,2.88);
    mesh(new T.CylinderGeometry(.134,2.14,.62,8),green,u,3.01,v);
    mesh(new T.CylinderGeometry(2.14,2.14,.147,8),green,u,2.643,v);
    column(white,u,.873,v,.57,.05);column(iron,u,.46,v,.076,.777);
    block(u,v,.789);shade(u,v,3.46,3.67);
    for(const side of [-1,1]){
      const z=v+.826*side;
      b(white,u,.531,z,.46,.064,.465);b(white,u,.76,z+side*.211,.478,.454,.062);
      for(const du of [-.19,.19])for(const dv of [-.18,.18])b(trim,u+du,.3,z+dv,.034,.46,.034);
      const [x,Z]=point(u,z);
      diners.push({x,z:Z,y:.076,yaw:yaw+(side===1?Math.PI:0),model:(2*i+(side===1?1:0))%6});
      column(cream,u,.927,v+.379*side,.116,.036);column(0x75442b,u,.966,v+.38*side,.074,.064);
      block(u,z,.541);
    }
  }
  for(const side of [-1,1]){
    const u=side<0?-5.6:4.2;
    for(let j=0;j<6;j++){
      const v=16.34+j*3.55;
      b(side<0?(j<2?green:cream):white,u-side*.74,3.025,v,1.55,.115,3.5);
      b(side<0?(j<2?green:cream):white,u-side*1.47,2.93,v,.106,.2,3.5);
      b(white,u-side*.56,2.93,v,.203,.054,1.42,0,lampHeadMat);
    }
  }
  for(const side of [-1,1])sign('E',3.72,2.39,19.75+side*.062,.728,.74,'#b12226','#ffffff',side===1?0:Math.PI);
  b(iron,3.72,2.39,19.75,.74,.75,.11);
  return diners;
}
