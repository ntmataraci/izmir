import * as T from './vendor/three.module.min.js';
import { simgeOnu } from './simgeler.js';

const streetNames=['1705. Sokak','1851/2. Sokak','1852. Sokak','1851. Sokak',
  'Şehit Mustafa Tunçbilek Sokak','1851/1. Sokak','1851/3. Sokak','1851/6. Sokak','1851/4 sokak'];

export function neighborhoodStreet(r,pts) {
  return streetNames.includes(r.n) || (r.k==='living_street' && pts.some(([x,z])=>x>100&&x<380&&z< -910));
}

function randomSequence(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

// Birbirine geçen beton parke, iki metrelik tekrarlı doku.
export function pavingTexture(){
  const c=document.createElement('canvas'),g=c.getContext('2d'),rnd=randomSequence(187);
  c.width=c.height=512;
  g.fillStyle='#726e67';g.fillRect(0,0,512,512);
  g.scale(51.2,32);
  for(let row=-1;row<=16;row++)for(let col=-1;col<=10;col++){
    const x=col+(row&1)*.5, y=row;
    const gray=147+Math.floor(rnd()*27);
    g.fillStyle='rgb('+(gray+5)+','+(gray+2)+','+(gray-5)+')';
    g.beginPath();
    for(const [u,v] of [[0,0],[.18,0],[.23,.13],[.77,.13],[.82,0],[1,0],[1,1.13],[.78,1.13],[.73,1],[.27,1],[.22,1.13],[0,1.13]])
      g.lineTo(x+u,y+v);
    g.closePath();g.fill();g.strokeStyle='#736f69';g.lineWidth=.027;g.stroke();
  }
  g.setTransform(1,0,0,1,0,0);
  for(let i=0;i<65000;i++){g.fillStyle=rnd()<.5?'#201e191b':'#fbf6e724';g.fillRect(rnd()*512,rnd()*512,1.5,1.5)}
  return c;
}

// Saydam kenarlı yaprak kümeleri, birbirine dik yüzeylerle hacim kazanır.
export function foliage(){
  const c=document.createElement('canvas'),g=c.getContext('2d'),rnd=randomSequence(213);
  c.width=c.height=512;
  for(let i=0;i<144;i++){
    const a=i*2.39996,r=Math.sqrt(rnd())*(175+31*Math.cos(a*7));
    const cx=256+Math.cos(a)*r,cy=256+Math.sin(a)*r;
    const light=18+rnd()*20+(262-cy)*.045;
    g.strokeStyle='#493d29';g.lineWidth=1.1;
    g.beginPath();g.moveTo(256,277);g.quadraticCurveTo((cx+256)/2,cy*.32+194,cx,cy);g.stroke();
    for(let j=0;j<62;j++){
      const b=rnd()*Math.PI*2, d=rnd()**.65*49;
      const x=cx+Math.cos(b)*d,y=cy+Math.sin(b)*d;
      const v=light+rnd()*15+(cy-y)*.24;
      g.fillStyle='hsl('+(73+rnd()*29)+',33%,'+v+'%)';
      g.beginPath();g.ellipse(x,y,4+rnd()*6,1.6+rnd()*3,b+.6*rnd(),0,Math.PI*2);g.fill();
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshStandardMaterial({map,alphaTest:.46,side:T.DoubleSide,roughness:1});
  leafMats.push(mat);
  mevsimYapragi(mat);
  return mat;
}
// Mevsim değerleri bütün ağaçlarda ortak: yaprak sıklığı, sararma, çiçek, dallardaki kar (mevsim.js yumuşakça değiştirir).
export const agacMevsimi={sik:{value:1},sari:{value:0},cicek:{value:0},kar:{value:0}};
function dalDokusu(){
  const c=document.createElement('canvas'),g=c.getContext('2d'),rnd=randomSequence(77);
  c.width=c.height=512;g.lineCap='round';
  const dal=(x,y,a,len,w)=>{
    if(w<1.6||len<9)return;
    const X=x+Math.cos(a)*len,Y=y+Math.sin(a)*len;
    g.strokeStyle='hsl('+(27+rnd()*9)+',19%,'+(25+rnd()*11)+'%)';g.lineWidth=w;
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a+.2)*len*.5,y+Math.sin(a+.2)*len*.5,X,Y);g.stroke();
    const n=2+(rnd()<.55?1:0);
    for(let i=0;i<n;i++)dal(X,Y,a+(i-(n-1)/2)*(.52+rnd()*.3)+(rnd()-.5)*.25,len*(.7+rnd()*.16),w*.7);
  };
  for(let i=0;i<7;i++)dal(256,300,-Math.PI/2+(i-3)*.62+(rnd()-.5)*.2,62+rnd()*18,9.5-Math.abs(i-3)*.9);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
let dallar=null;
// Yaprak dokusu küçük hücrelere bölünür: hücreler mevsime göre düşer (altından ince dallar görünür), sararır ya da çiçek açar.
// Yere yakın çit ve çalılar (y < 1,6 m) her mevsim yeşil kalır.
const YAPRAK_GLSL=`
  float yh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  vec4 mevsimYaprak(vec4 c,vec2 uv){
    vec2 h=floor(uv*46.);float a=yh(h+vAgac.x*97.),b=yh(h*1.7+vAgac.x*31.+9.);
    float yuksek=vAgac.z,sik=mix(1.,agacSik,yuksek);
    vec4 d=texture2D(dalDoku,uv);d.rgb=mix(d.rgb,vec3(.86,.9,.95),agacKar*.62*yuksek);
    // Bazı ağaçlar yaprağını erken döker.
    float kal=sik+(vAgac.y-.5)*.3*(1.-sik)*sik*4.;
    if(a>kal){if(yuksek<.5)c.a=0.;else c=d;return c;}
    float l=dot(c.rgb,vec3(.3,.59,.11));
    if(yuksek>.5&&agacSari>.001){
      float t=vAgac.y;
      vec3 r=t<.42?mix(vec3(1.,.66,.10),vec3(.95,.45,.07),b):t<.7?mix(vec3(.93,.36,.07),vec3(.68,.16,.05),b):t<.86?mix(vec3(.70,.42,.16),vec3(.95,.62,.14),b):mix(vec3(.42,.5,.14),vec3(.95,.7,.14),b);
      c.rgb=mix(c.rgb,r*clamp(l*6.2,.28,1.5),agacSari*smoothstep(0.,.25,agacSari*1.25-b*.25));
    }
    if(yuksek>.5&&agacCicek>.001&&vAgac.y<.62){
      // Küçük yuvarlak çiçekler
      vec2 cu=uv*34.,ch=floor(cu);float cb=yh(ch*1.3+vAgac.x*53.);
      vec2 cp=fract(cu)-.5-(vec2(yh(ch+3.7),yh(ch+8.1))-.5)*.34;
      float cr=.5-.16*yh(ch+5.5),ac=step(cb,agacCicek*(vAgac.y<.12?1.:.6))*(1.-smoothstep(cr-.12,cr,length(cp)));
      vec3 r=vAgac.y<.12?vec3(.80,.22,.50):vAgac.y<.38?vec3(1.,.74,.83):vec3(1.,.97,.93);
      c.rgb=mix(c.rgb,r*clamp(.62+l*2.4,.6,1.08),ac);
    }
    c.rgb=mix(c.rgb,vec3(.88,.92,.96),agacKar*.4*step(.55,b));
    return c;
  }
`;
export function mevsimYapragi(mat){
  dallar??=dalDokusu();
  mat.customProgramCacheKey=()=> 'mevsim-yaprak';
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{dalDoku:{value:dallar},agacSik:agacMevsimi.sik,agacSari:agacMevsimi.sari,agacCicek:agacMevsimi.cicek,agacKar:agacMevsimi.kar});
    s.vertexShader='varying vec3 vAgac;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vAgac=vec3(.3,.5,0.);
      #ifdef USE_INSTANCING
        vec3 yer=instanceMatrix[3].xyz;
        // x: yaprak kümesi, y: ağacın kendisi (yakın kümeler aynı tonu alır), z: ağaç mı çalı mı
        vAgac=vec3(fract(sin(dot(yer,vec3(12.99,78.23,37.7)))*4375.85),clamp(.5+.4*(sin(yer.x*.23+yer.z*.11)+sin(yer.z*.29-yer.x*.17)),0.,1.),step(1.6,yer.y));
      #endif`);
    s.fragmentShader='varying vec3 vAgac;uniform sampler2D dalDoku;uniform float agacSik,agacSari,agacCicek,agacKar;\n'+YAPRAK_GLSL+
      s.fragmentShader.replace('#include <map_fragment>','diffuseColor*=mevsimYaprak(texture2D(map,vMapUv),vMapUv);');
  };
}
// Mevsim seçimi ağaç yapraklarının rengini buradan değiştirir.
export const leafMats=[];

function contactShadow(){
  const c=document.createElement('canvas'),g=c.getContext('2d');
  c.width=c.height=128;
  const fade=g.createRadialGradient(64,64,0,64,64,62);
  fade.addColorStop(0,'rgba(19,16,14,.78)');
  fade.addColorStop(.48,'rgba(20,19,16,.56)');
  fade.addColorStop(1,'rgba(18,16,14,0)');
  g.fillStyle=fade;
  g.fillRect(0,0,128,128);
  return new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,side:T.DoubleSide});
}

export function addNeighborhood({scene,roadPaths,samplePath,insideBuilding,textSign,flag,lowPower,buildings}){
  const group=new T.Group();
  group.name='Bahçelievler';
  scene.add(group);
  const rnd=randomSequence(1705), cars=[], obstacles=[], walks=[];
  const batches={box:[],cyl:[],leaves:[],shade:[]}, obj=new T.Object3D();
  const iron=0x333c40,ivory=0xf4ede0,cream=0xe4d6b4,peach=0xd59671,stone=0xc8bdb0;
  function part(type,color,x,y,z,w,h,d,yaw=0,tilt=0){
    obj.position.set(x,y,z);obj.rotation.set(tilt,yaw,0,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix();
    batches[type].push([obj.matrix.clone(),color]);
  }
  const box=(...args)=>part('box',...args);
  const pole=(color,x,y,z,r,h)=>part('cyl',color,x,y,z,r,h,r);
  function hedge(x,z,y,size,h){
    const shade=rnd()>.55?0xd9e4bd:0xfaf5e2;
    for(let j=0;j<3;j++)part('leaves',shade,x,y,z,size,h,1,j*Math.PI/3+x,.14);
  }
  function tree(x,z,h){
    part('shade',0xffffff,x,.078,z,h*.94,h*.83,1,0,-Math.PI/2);
    pole(0x655040,x,h*.35,z,.12,h*.7);
    const count=lowPower?6:12;
    for(let j=0;j<count;j++){
      const a=j*2.399,r=Math.sqrt(j/count)*h*.25;
      if(j>2 && j%2===1){
        const dy=h*.58-r*1.42;
        part('cyl',0x60513c,x+Math.cos(a)*r*.5,h*.42+dy*.5,z+Math.sin(a)*r*.5,
          .063,Math.hypot(r,dy),.063,Math.PI/2-a,Math.atan2(r,dy));
      }
      hedge(x+Math.cos(a)*r,z+Math.sin(a)*r,h-r*1.42,h*.43,h*.49);
    }
  }
  function panel(text,x,y,z,w,h,yaw,bg='#8c2534',fg='#fffaf0'){
    group.add(textSign(text,x,y,z,w,h,yaw,bg,fg));
  }
  function obstacle(x,z,w,d,yaw){
    obstacles.push({x,z,w:w/2+.2,d:d/2+.2,c:Math.cos(yaw),s:Math.sin(yaw)});
  }
  function car(x,z,yaw,color){
    cars.push({x,z,yaw,color});
    part('shade',0xffffff,x,.083,z,6.8,3.3,1,yaw,-Math.PI/2);
    obstacle(x,z,4.4,1.86,yaw);
  }
  // OSM 868440629. Ön kenar 1852 Sokak köşesinden kuzeye doğru uzanır.
  const angle=Math.atan2(15.1,1.3), co=Math.cos(angle),si=Math.sin(angle);
  const at=(u,v)=>[221.15+co*u+si*v,-1029.55-si*u+co*v];
  function facade(color,u,y,v,w,h,d,tilt=0){
    const [x,z]=at(u,v);box(color,x,y,z,w,h,d,angle,tilt);
  }
  function label(text,u,y,v,w,h,bg){
    const [x,z]=at(u,v);panel(text,x,y,z,w,h,angle,bg);
  }
  // see: evin (ev.js) gerçek camlı penceresi; burada yalnız kasa çizilir, cam ev.js'te
  function pane(u,y,v,w,h,shutter,glass,see=false){
    if(see){
      for(const [a,b,c,d] of [[u-w/2-.065,u-w/2,y-h/2-.065,y+h/2+.065],[u+w/2,u+w/2+.065,y-h/2-.065,y+h/2+.065],[u-w/2,u+w/2,y+h/2,y+h/2+.065],[u-w/2,u+w/2,y-h/2-.065,y-h/2]])facade(ivory,(a+b)/2,(c+d)/2,v,b-a,d-c,.13);
      seeGlass.push([u,y,v+.079,w,h]);
    }else{
    facade(ivory,u,y,v,w+.13,h+.13,.13);
    facade(glass,u,y,v+.079,w,h,.05);
    }
    for(let k=-1;k<=1;k++)facade(ivory,u+k*w*.25,y,v+.116,.044,h,.045);
    facade(ivory,u,y-h*.5,v+.14,w+.19,.07,.29);
    if(shutter){
      const top=y+h*.5;
      facade(0xe6dfc9,u,top-shutter/2,v+.17,w,shutter,.057);
      for(let i=.07;i<shutter;i+=.09)facade(0xc4bda8,u,top-i,v+.201,w,.011,.012);
      facade(stone,u,top-shutter,v+.199,w,.032,.038);
    }
  }
  function rail(u,y,v,w){
    facade(iron,u,y+.45,v,w,.047,.05);
    facade(iron,u,y-.32,v,w,.04,.04);
    for(let i=0;i<=Math.round(w/.155);i++)facade(iron,u-w/2+w*i/Math.round(w/.155),y+.055,v,.021,.82,.021);
  }
  // Delikli cephe parçası (u0..u1, y0..y1, holes: [u0,u1,y0,y1]): 1705/26'nın girişi ve son kattaki ev (ev.js) için
  function holed(color,u0,u1,y0,y1,v,d,holes){
    let a=u0;
    for(const [h0,h1,hy0,hy1] of holes.sort((p,q)=>p[0]-q[0])){
      if(h0>a)facade(color,(a+h0)/2,(y0+y1)/2,v,h0-a,y1-y0,d);
      if(hy0>y0)facade(color,(h0+h1)/2,(y0+hy0)/2,v,h1-h0,hy0-y0,d);
      if(hy1<y1)facade(color,(h0+h1)/2,(hy1+y1)/2,v,h1-h0,y1-hy1,d);
      a=h1;
    }
    if(u1>a)facade(color,(a+u1)/2,(y0+y1)/2,v,u1-a,y1-y0,d);
  }
  const seeGlass=[];
  holed(cream,-7.58,7.58,0,15.9,.045,.12,[[-1.4,.36,.64,3.0],[.02,2.33,12.8,15.75],[3.68,5.38,13.21,15.21]]);
  holed(0xe2ddd5,3.11,6.11,3.505,16.055,.24,.45,[[3.68,5.38,13.21,15.21]]);
  facade(ivory,0,16.08,.18,15.35,.26,.83);
  for(const u of [-6.52,-2.68,-.18,2.47,6.26])facade(u>3?ivory:peach,u,9.76,.36,.17,12.52,.54);
  for(let j=0;j<4;j++){
    const y=5.15+3.02*j;
    pane(-4.54,y,.16,2.27,1.79,[1.44,0,.36,1.54][j],j===1?0x67483a:0x586161);
    pane(4.53,y,.51,1.7,2,[.24,1.87,1.98,.22][j],0x465259,j===3);
    if(j===0)rail(4.53,y-.35,.81,1.82);
    facade(peach,-.06,y-1.45,.76,5.02,.23,1.55);
    facade(ivory,-.14,y,1.31,.16,2.98,.54);
    for(const u of [-2.53,2.43])facade(cream,u,y,.8,.16,2.92,1.46);
    for(const side of [-1,1]){
      const u=side<0?-1.35:1.13;
      const open=(j===1||j===2)&&side<0;
      pane(u,y+.14,open?.16:1.36,2.1,2.28,[1.88,0,.59,side>0?.26:.23][j],open?0x41403b:0x678ba1,j===3&&side>0);
      facade(peach,u,y-1.07,1.42,2.32,.62,.23);
      if(j===1||j===2)rail(u,y-.83,1.68,2.19);
    }
    for(const side of [-1,1]){
      facade(ivory,side*7.17,y-1.42,-1.27,1.91,.2,3.95);
      facade(cream,side*7.18,y-1.03,.63,1.86,.76,.16);
      rail(side*7.18,y-.85,.72,1.8);
    }
  }
  for(const [u,y] of [[-5.95,10.02],[-5.88,13.87],[5.96,13.95],[7.37,7.7]]){
    facade(0xe4e1d5,u,y,.91,.98,.69,.46);
    const [x,z]=at(u-.12,1.16);
    part('cyl',0x6c7270,x,y,z,.247,.04,.247,angle,Math.PI/2);
    for(let j=-3;j<=3;j++)facade(stone,u-.12,y+j*.057,1.2,.43,.026,.02);
  }
  const banner=new T.Mesh(new T.PlaneGeometry(.92,.65),flag);
  const [fx,fz]=at(1.06,1.738);
  banner.position.set(fx,7.34,fz);banner.rotation.y=angle;group.add(banner);
  // Camlı giriş, interkom, bahçe kapısı ve basamaklar.
  // Giriş: cam kapı ve iç hol ev.js'te (kapı yaklaşınca açılır). Burada yalnız kapı üstü saçak bandı.
  facade(0x413b37,-.52,3.16,.22,1.86,.26,.29);
  pane(-3.8,1.82,.18,3.33,2.4,0,0x4d5956);
  pane(3.43,2.21,.18,5.02,1.74,1.65,0x556776);
  label('26',-1.76,2.12,.41,.7,.38,'#294976');
  label('1705 SOKAK',-4.42,3.28,.41,2.1,.43,'#87302c');
  facade(iron,-1.75,1.57,.31,.2,.56,.14);
  for(let i=0;i<6;i++)facade(stone,-.52,.55-i*.089,1.12+i*.43,2.72,.18,.46);
  for(const side of [-1,1]){
    const u=side<0?-4.8:4.21, w=side<0?5.35:6.41;
    facade(0xf2e5c8,u,.38,3.92,w,.76,.22);
    for(const y of [.79,1.37])facade(ivory,u,y,3.92,w,.044,.047);
    for(let j=0;j<w;j+=.21)facade(ivory,u-w/2+j,1.08,3.92,.029,.62,.036);
    for(let j=0;j<w;j+=.53)hedge(...at(u-w/2+j,3.31),1.14+rnd()*.4,1.8,2.1+rnd());
    facade(iron,-.53+side*1.51,1.62,3.9,.085,3.18,.085);
  }
  // Bahçe kapısı açık (eve giriş yolu): kanat yana katlanmış
  for(let i=0;i<9;i++)facade(iron,-1.97+.02,1.0+i*0.001,3.93-.18-i*.17,.021,1.4,.021);
  facade(iron,-1.95,1.68,3.93-.78,.05,.05,1.55);facade(iron,-1.95,.32,3.93-.78,.05,.05,1.55);
  facade(iron,-.53,3.17,3.93,3.15,.09,.085);
  for(let j=0;j<10;j++)hedge(...at(-1.95+j*.33,3.91),3.12+rnd()*.25,.83,.44+.41*Math.cos(j*.6)**2);
  tree(...at(-6.85,2.3),9.7);tree(...at(7.41,2.4),11.4);
  // Ön bahçe: kapıdan girişe uzanan yol açık bırakılır (bina içi ve basamaklar ev.js'te)
  obstacle(...at(-4.76,1.98),5.62,4.1,angle);obstacle(...at(4.22,1.98),6.64,4.1,angle);
  car(...at(-4.98,5.95),angle,0xa52e26);
  car(...at(5.14,6.39),angle+Math.PI,0xc2bfb8);

  if(seeGlass.length){
    const gm=new T.MeshStandardMaterial({color:0xcfe2e8,metalness:.1,roughness:.04,transparent:true,opacity:.16,depthWrite:false});
    for(const [u,y,v,w,h] of seeGlass){const m=new T.Mesh(new T.BoxGeometry(w,h,.02),gm);const [x,z]=at(u,v);m.position.set(x,y,z);m.rotation.y=angle;group.add(m)}
  }
  buildStreets();
  const shapes={box:new T.BoxGeometry(),cyl:new T.CylinderGeometry(1,1,1,10),leaves:new T.PlaneGeometry(),shade:new T.PlaneGeometry()};
  for(const [type,parts] of Object.entries(batches)){
    const material=type==='leaves'?foliage():type==='shade'?contactShadow():new T.MeshStandardMaterial({roughness:.81});
    if(type==='box')material.userData.plaster=true;
    const mesh=new T.InstancedMesh(shapes[type],material,parts.length);
    parts.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))});
    mesh.castShadow=mesh.receiveShadow=type!=='shade';
    group.add(mesh);
  }
  return {cars,walks,blocked(x,z){
    if(z> -860||z< -1340||x<0||x>500)return false;
    return obstacles.some(b=>{
      const dx=x-b.x,dz=z-b.z;
      return Math.abs(dx*b.c-dz*b.s)<b.w && Math.abs(dx*b.s+dz*b.c)<b.d;
    });
  },update(camera){
    group.visible=!camera||Math.hypot(camera.position.x-222,camera.position.z+1100)<620||camera.position.y>110;
  }};

  function buildStreets(){
    const streets=roadPaths.filter(p=>neighborhoodStreet(p,p.pts));
    const colors=[0xc0c3c2,0xf8f5ed,0xf2f4f0,0x303e49,0x586974,0xa92e27,0xd2d0c8];
    const junctions=streets.flatMap(p=>p.pts);
    const nearCorner=(x,z,limit)=>junctions.some(([a,b])=>Math.hypot(a-x,b-z)<limit);
    const inBlock=(x,z)=>x>95&&x<366&&z< -879&&z> -1314;
    const is26=(x,z)=>Math.hypot(x-228,z+1029)<12.4||simgeOnu(x,z);
    const isSideStreet=p=>p.n==='1851/2. Sokak';
    const main=streets.filter(p=>p.n==='1705. Sokak'||isSideStreet(p));
    for(const p of streets){
      if(main.includes(p)||p.n==='1852. Sokak'||p.n==='1851. Sokak')walks.push(p);
      const leftOnly=isSideStreet(p);
      const station=s=>samplePath(p,s,{});
      for(let s=8;s<p.len-5;s+=6.35+rnd()*2.8){
        const {x,z,dx,dz}=station(s);
        if(!inBlock(x,z)||is26(x,z)||nearCorner(x,z,6))continue;
        const yaw=Math.atan2(-dz,dx);
        for(const side of [-1,1]){
          if((leftOnly&&side<0)||rnd()>(main.includes(p) ? .82 : .5))continue;
          const off=side*(p.w/2-1.06);
          const px=x-dz*off,pz=z+dx*off;
          if(insideBuilding(px,pz,1.5)||cars.some(c=>Math.hypot(c.x-px,c.z-pz)<3.05))continue;
          car(px,pz,yaw+(side<0?Math.PI:0),colors[Math.floor(rnd()*colors.length)]);
        }
      }
      for(const side of [-1,1]){
        for(let s=3;s<p.len-3;s+=3){
          const {x,z,dx,dz}=station(s);
          if(!inBlock(x,z)||is26(x,z)||nearCorner(x,z,5.8))continue;
          const yaw=Math.atan2(-dz,dx),off=side*(p.w/2+1.65);
          const px=x-dz*off,pz=z+dx*off;
          if(insideBuilding(px,pz,.28))continue;
          if(s%18===0)continue;
          // Bahçe duvarları ve aralıklı girişler.
          box(s%36<18?stone:ivory,px,.27,pz,3.02,.5,.18,yaw);
          const metal=s%54<36?iron:ivory;
          box(metal,px,1.065,pz,3,.038,.046,yaw);
          for(let j=-1.4;j<1.47;j+=.24)box(metal,px+dx*j,.788,pz+dz*j,.023,.56,.023,yaw);
          if(s%15===0)pole(stone,px,.661,pz,.15,1.28);
          if(insideBuilding(px-dz*side*.76,pz+dx*side*.76,.23))continue;
          if(rnd()>.18){
            for(let j=-1;j<1.2;j++)hedge(px-dz*side*.61+dx*j,pz+dx*side*.61+dz*j,.95,1.77,2.05+rnd()*.78);
          }
          if(s%15===3 && rnd()>.22)tree(px-dz*side*.73,pz+dx*side*.73,4.4+rnd()*3.65);
        }
      }
      for(let s=11;s<p.len;s+=32){
        const {x,z,dx,dz}=station(s);
        if(!inBlock(x,z)||is26(x,z)||nearCorner(x,z,4))continue;
        const off=p.w/2+.3, px=x-dz*off,pz=z+dx*off, yaw=Math.atan2(-dz,dx);
        pole(0x676764,px,3.62,pz,.067,7.2);
        box(iron,px+dz*.72,7.16,pz-dx*.72,.07,.07,1.51,yaw);
        box(0x41484b,px+dz*1.44,7.11,pz-dx*1.44,.36,.13,.74,yaw);
        box(ivory,px+dz*1.44,7.034,pz-dx*1.44,.29,.03,.67,yaw);
      }
    }
    // Her parselin sadece sokağa bakan kenarına balkon ve cephe kaplaması ekle.
    for(const {b,poly,bb} of buildings){
      if(b.model||b.t||b.shop||b.l<3||!inBlock(bb[0],bb[1]))continue;
      for(let k=0;k<poly.length;k++){
        const [x1,z1]=poly[k],[x2,z2]=poly[(k+1)%poly.length];
        const len=Math.hypot(x2-x1,z2-z1);
        if(len<5.9)continue;
        const x=(x1+x2)/2,z=(z1+z2)/2,dx=(x2-x1)/len,dz=(z2-z1)/len;
        const facesStreet=streets.some(p=>p.pts.slice(1).some(([bx,bz],i)=>{
          const [ax,az]=p.pts[i],vx=bx-ax,vz=bz-az;
          const t=T.MathUtils.clamp(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz),0,1);
          const rx=ax+t*vx-x,rz=az+t*vz-z,d=Math.hypot(rx,rz);
          return d>4 && d<12.1 && -dz*rx+dx*rz>.96*d;
        }));
        if(!facesStreet)continue;
        const yaw=Math.atan2(-dz,dx);
        const block=(c,u,h,v,w,H,D)=>box(c,x+dx*u-dz*v,h,z+dz*u+dx*v,w,H,D,yaw);
        const accent=[0xc29478,0xafb9b7,0xe0c6a2,0x889a9e,0x9f7158][b.s%5];
        const width=Math.min(len*.42,4.65);
        const u=(len-width)*.41*(b.s%2?1:-1);
        const window=b.s%3?0x334752:0x516273;
        const modern=x>244&&x<251&&z< -1180&&z> -1216;
        if(modern){
          for(const side of [-1,1])block(0xaa6b43,side*(len*.5-.71),b.h*.5,.14,1.31,b.h,.33);
          block(0x3a556a,0,b.h*.5,.19,2.52,b.h,.44);
        }
        for(let j=0;j<b.l-1;j++){
          const base=3.2+3*j;
          block(accent,0,base,.11,len,.21,.24);
          block(window,u,base+1.29,.19,width-.17,2.47,.43);
          if((b.s+j)%4===0)block(0xded6c6,u,base+2,.43,width-.17,1.32,.035);
          if(j===1&&x>264&&x<267&&z< -1230&&z> -1252){
            const flag2=new T.Mesh(new T.PlaneGeometry(1.36,.94),flag);
            flag2.position.set(x+dx*u-dz*1.68,base+.58,z+dz*u+dx*1.68);
            flag2.rotation.y=yaw;group.add(flag2);
          }
          for(const side of [-1,0,1])block(ivory,u+side*(width*.5-.08),base+1.33,.44,.096,2.72,.14);
          block(ivory,u,base,.78,width+.27,.18,1.65);
          block(j%3===2?accent:ivory,u,base+.29,1.54,width+.25,.43,.15);
          block(iron,u,base+1.03,1.55,width+.26,.048,.05);
          for(let a=-width*.5;a<=width*.5;a+=.21)block(iron,u+a,base+.75,1.55,.024,.56,.024);
          for(const side of [-1,1])block(ivory,u+side*width/2,base+.47,.86,.14,.9,1.4);
          if((j+b.s)%3===1){
            block(0xdad7c8,-u,base+2.1,.26,.91,.62,.48);
            for(let a=0;a<6;a++)block(0x737974,-u,base+1.9+a*.072,.51,.65,.035,.026);
          }
        }
        block(ivory,u,b.h-.24,.75,width+.37,.15,1.74);
      }
    }
    // Cevdet Bilsay Caddesi, iki yol arasında kısa geçişleri olan çit bitkileri.
    for(const [ax,az,bx,bz] of [[94,-1173,172,-1163.5],[185,-1162.6,246,-1159],[259,-1158,332,-1155],[343,-1154,372,-1153]]){
      const len=Math.hypot(bx-ax,bz-az);
      box(stone,(ax+bx)/2,.157,(az+bz)/2,len,.26,1.27,Math.atan2(az-bz,bx-ax));
      for(let j=.6;j<len;j+=.88)hedge(ax+(bx-ax)*j/len,az+(bz-az)*j/len,.58,1.4,1.08);
    }
    for(const [x,z,yaw,text] of [[222.3,-1016,1.69,'1852 SOKAK'],[229,-1061.7,.11,'ŞEHİT MUSTAFA TUNÇBİLEK'],[172.3,-1080,-1.45,'1851 SOKAK'],[183,-1153,.08,'CEVDET BİLSAY CD.'],[248.6,-1171,-3.07,'1851/2 SOKAK'],[263.4,-1222,.08,'1851/6 SOKAK'],[260.8,-1288,.1,'1851/4 SOKAK']]){
      pole(iron,x,1.31,z,.04,2.6);
      for(const dir of [yaw,yaw+Math.PI])panel(text,x+.05*Math.sin(dir),2.46,z+.05*Math.cos(dir),text.length>14?2.6:1.77,.43,dir);
    }
    tree(261.4,-1186,8.8);
    tree(264.1,-1232,6.8);
    tree(252.6,-1214,5.2);
    tree(224,-1058,8.2);
  }
}
