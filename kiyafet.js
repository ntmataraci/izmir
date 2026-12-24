import * as T from './vendor/three.module.min.js';

// Kombinler moda.jpeg tablosundan koda aktarıldı. Her mevsim için
// 10 kadın ve 10 erkek takımı. [üst, alt, ayakkabı, desen].
// Desen: 0 çizgili, 1 ekose, 3 dikey çizgi/çiçekli, 5 düz.
const M={
  kis:{
    kadin:[[0xb48a62,0x4a6c8c,0x5b382d,5],[0xd8cbbd,0x3d3a36,0x2f2d2c,5],[0x8a5c38,0x6a4226,0x3d322c,5],
      [0x5b5a3f,0x2d4259,0xa0703f,5],[0x8c7d6c,0x241f1e,0x312c2a,1],[0x2c2c30,0x1a1a1c,0x8c6243,5],
      [0x523e32,0x301d19,0x2b2725,5],[0x1d2233,0x2a2a2e,0x4a3226,5],[0x8f8070,0x213c54,0x493d35,5],
      [0xd2c2a6,0x6a462b,0xd8d2c8,5]],
    erkek:[[0x5a5a5c,0x232324,0x423a36,5],[0x262628,0x384c63,0x433f39,5],[0x6a4733,0x1e2633,0x553e31,5],
      [0x1c1f2b,0xa38f74,0x664739,5],[0x4e553d,0x655a47,0x43362f,5],[0x2b3448,0x534c3b,0x6d4e39,5],
      [0x8e5f33,0x412f26,0x674534,5],[0xa08a70,0x1d242d,0x3b302a,5],[0x7a5236,0x504945,0x483430,5],
      [0x3f4150,0x2b4155,0x634634,1]]
  },
  bahar:{
    kadin:[[0xc8b08a,0x6a88a6,0xe6e2da,5],[0x6e8aa6,0xc8c0b0,0x2b2b2a,3],[0xe8c0c0,0xd8cbb5,0xc8b49a,5],
      [0xd5c6b0,0xd8c6b0,0xbca694,5],[0x5d6644,0x6a88a6,0xe6e2da,5],[0x768aa0,0xd8c4b0,0x845f4b,3],
      [0xc8b49a,0xa8865e,0x5f453d,5],[0x8e5f3c,0xc2a888,0xb09681,5],[0xb8a08a,0xd4b8a4,0xe6e2da,5],
      [0xdcd2c2,0xd8cebd,0xe6e2da,5]],
    erkek:[[0x6e6b52,0xc0b098,0xe2ded6,5],[0x5a7a9c,0xb09a78,0xd0ccc2,0],[0x5d5c3e,0x1f2733,0x725038,5],
      [0xc4b69e,0x776855,0xe2ded6,5],[0x292d3f,0xc0ad92,0x583e37,5],[0x8a5a34,0x2e2925,0x4c3128,5],
      [0x3f4753,0xb4a284,0xe2ded6,5],[0x5d5a40,0x313f51,0x764e38,5],[0xd5c7b4,0xb4a084,0x584038,5],
      [0x6c6c52,0x6c6450,0x6a6455,5]]
  },
  yaz:{
    kadin:[[0xe2d8c6,0xe2d8c6,0x835c45,5],[0xf2f0ea,0x7a9ab8,0xa8886a,5],[0xeadcc0,0xeadcc0,0xb89a7a,3],
      [0xf4f2ec,0xe2d8c6,0xccc0b0,5],[0xf0ece4,0xd8c4a6,0x936e5b,5],[0xeee2cc,0xd8c4a8,0x9a8473,3],
      [0xf6f4ee,0xf2eee6,0xd8d2c6,5],[0xd6c4a8,0xd6c4a8,0xae9380,5],[0xa8b6cc,0xa8b6cc,0xe6e2da,0],
      [0xf2eee6,0x6d6a48,0x95715c,5]],
    erkek:[[0xe8e0d2,0xd8cbb5,0xc1ad94,5],[0xa89a84,0xc8b48e,0x78614d,5],[0xb8b8a4,0xe0d8ca,0x96877c,3],
      [0xf2f2f0,0xd2c0a0,0xaca191,5],[0xb4c2d4,0xc8b48e,0x876345,0],[0xe8dfcf,0x5a7898,0xe2ded6,5],
      [0xf4f4f2,0x6a6a48,0x9f9489,5],[0xe4d6be,0xe0d6c6,0x826155,5],[0xd2c4ac,0xd8cab0,0x684d3e,5],
      [0xece6da,0xd0c0a0,0xe2ded6,5]]
  }
};
// Sonbahar tablodaki bahar ve kış takımlarını karıştırır.
M.sonbahar={kadin:M.bahar.kadin.map((b,i)=>i%2?M.kis.kadin[i]:b),erkek:M.bahar.erkek.map((b,i)=>i%2?M.kis.erkek[i]:b)};

export const KADIN=new Set([0,3,5]); // emma, hannah, priya
let season='bahar',version=0;
export function setSeason(s){if(M[s]&&s!==season){season=s;version++;}return season;}
export function seasonVersion(){return version;}

// Aynı takım art arda gelmesin; tonlar kişiden kişiye biraz oynasın.
const tmp=new T.Color();
function shade(hex,k){tmp.setHex(hex).offsetHSL(0,0,k);return tmp.getHex();}
export function lookFor(i,female=i%2===0){
  const list=M[season][female?'kadin':'erkek'];
  const [top,bottom,shoe,pattern]=list[(i*7+Math.floor(i/10)*3)%list.length];
  const k=((i*37)%9-4)*.012;
  return mevsimlik({shirt:shade(top,k),pants:shade(bottom,-k*.6),shoe,pattern},i,female);
}
// Mevsimlik kesim. kol: kumaşın bittiği yer (0 modelin kendisi, 1 uzun, 2 kısa); paca: bu yüksekliğin altında bacak açık;
// bot: ayakkabının çıktığı yükseklik; etek/kaban/atki/bere: üstüne eklenen parçalar.
const YUN=[0x8f2f2b,0x2d4a3a,0xd9d2c3,0x2f3f63,0xc08a3e,0x6b3f55,0x4a4d52,0x0f7a3d];
const ETEK=[0xd9b8a8,0x8fa9c4,0xe9e2d2,0xb9c39a,0xc98f7e,0x35506e,0xe3c56c,0x7f6a93];
// Üst giysinin dokusu boyayı açar; ceket eteği aynı tonda görünsün.
function kabanRengi(hex){tmp.setHex(hex).multiplyScalar(1.45);tmp.r=Math.min(1,tmp.r+.004);tmp.g=Math.min(1,tmp.g+.004);tmp.b=Math.min(1,tmp.b+.004);return tmp.getHex();}
function mevsimlik(l,i,female){
  const n=(i*5+3)%20,yun=YUN[(i*3+1)%YUN.length];
  if(season==='kis'){
    l.kol=1;if(l.pattern===5&&n%3)l.pattern=6; // örgü kazak
    l.bot=female?(n<14?.43:.24):(n<13?.25:.17);
    if(n%5<2)l.kaban=kabanRengi(l.shirt);
    if(n%2===0)l.atki=yun;
    if(n%7<4)l.bere=YUN[(i*5+2)%YUN.length];
  }else if(season==='sonbahar'){
    l.kol=1;l.bot=female&&n%3===0?.4:.16;if(n%4===1)l.pattern=6;
    if(n%5===2)l.atki=yun;
  }else if(season==='yaz'){
    l.kol=2;
    if(female){
      if(n<12){l.etek=n<5?l.shirt:ETEK[i%ETEK.length];l.paca=.8;}
      else if(n<17)l.paca=.6;
    }else if(n<15)l.paca=.53;
  }else{
    l.kol=n%3===0?2:1;
    if(female&&n<7){l.etek=ETEK[(i*3)%ETEK.length];l.paca=.8;}
  }
  return l;
}

// Sınırlar GLB'nin iskelete bağlanmadan önceki metre cinsinden konumları.
// Kol açıklığı, yaka, kemer ve ayakkabı yüksekliği modele göre değişiyor.
const cuts=[
  [.402,1.39,.955,.115],[.557,1.48,1.02,.13],[.582,1.49,.975,.125],
  [.303,1.365,.926,.106],[.606,1.486,1.018,.129],[.282,1.358,.957,.103]
];
// Çıplak kol ve bacağın rengi: her modelin kendi el dokusundan ölçüldü.
const TEN=[0xd4a089,0xba846c,0x8c5d45,0xd3a088,0xc17e5b,0xd29e87];
// Ek parçalar iskelete bağlanır; geometri model tipi başına bir kez üretilir. Halkalar: [y, rx, rz, z merkezi].
const PARCA={
  etek:[[1.03,.154,.126,-.02],[.98,.178,.150,-.021],[.92,.193,.157,-.022],[.82,.201,.157,-.022],[.70,.211,.153,-.021],[.60,.224,.161,-.021],[.53,.234,.168,-.021]],
  kaban:{k:[[1.06,.160,.128,-.018],[.99,.187,.150,-.018],[.90,.200,.160,-.018],[.80,.206,.160,-.018],[.70,.211,.160,-.018],[.64,.214,.161,-.018]],
    e:[[1.06,.186,.150,.014],[.99,.204,.164,.018],[.90,.213,.172,.02],[.80,.215,.170,.02],[.72,.217,.168,.018],[.68,.218,.167,.018]]},
};
const hazir=new Map();
function halka(ys,n,at){
  const v=[],ix=[];
  ys.forEach((y,r)=>{for(let i=0;i<=n;i++){v.push(...at(y,i/n*Math.PI*2));if(r&&i){const a=(r-1)*(n+1)+i-1,b=a+n+1;ix.push(a,a+1,b,a+1,b+1,b);}}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();
  const N=g.attributes.normal;
  for(let r=0;r<ys.length;r++){const a=r*(n+1),b=a+n,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l);}
  return g;
}
function parca(tur,female,skeleton){
  const key=tur+(female?'k':'e');
  if(hazir.has(key))return hazir.get(key);
  const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  let g,weight;
  if(tur==='etek'||tur==='kaban'){
    const tab=tur==='etek'?PARCA.etek:PARCA.kaban[female?'k':'e'],top=tab[0][0],end=tab.at(-1)[0],ys=[];
    for(let i=0;i<=16;i++)ys.push(top-(top-end)*i/16);
    const at=y=>{for(let i=1;i<tab.length;i++)if(y>=tab[i][0]-1e-6){const a=tab[i-1],b=tab[i],k=(a[0]-y)/(a[0]-b[0]);return a.map((q,j)=>q+(b[j]-q)*k);}return tab.at(-1);};
    const pli=tur==='etek'?.011:.003;
    g=halka(ys,40,(y,a)=>{const [,rx,rz,cz]=at(y),w=pli*ss(.95,.6,y)*Math.sin(a*(tur==='etek'?11:5));return[Math.sin(a)*(rx+w),y,cz+Math.cos(a)*(rz+w)];});
    weight=(x,y)=>{const b=(1-ss(.72,.98,y))*(tur==='etek'?.92:.8),l=ss(-.13,.13,x);return[['Hips',1-b],['LeftUpLeg',b*l],['RightUpLeg',b*(1-l)]];};
  }else if(tur==='atki'){
    const y0=female?1.455:1.525,z0=female?-.052:.008,R=female?.078:.088,ys=[0,1,2,3,4,5,6,7,8];
    const ring=halka(ys,22,(k,a)=>{const t=k/8*Math.PI*2,r=R+Math.cos(t)*.027;return[Math.sin(a)*r*1.06,y0+Math.sin(t)*.037-Math.cos(a)*.022,z0+Math.cos(a)*r];});
    // Göğse sarkan uç
    const tail=new T.BoxGeometry(.075,.29,.022,1,4,1);tail.rotateZ(.08);tail.translate(.045,y0-.16,z0+R+(female?.052:.075));
    g=birlestir(ring,tail);weight=(x,y)=>{const n=ss(y0-.06,y0+.01,y);return[['Neck',n*.6],['Spine2',1-n*.6]];};
  }else{ // bere
    const c=female?[0,1.655,-.047]:[0,1.728,.018],r=female?[.101,.118,.121]:[.102,.115,.124],ys=[];
    for(let i=0;i<=9;i++)ys.push(i/9);
    g=halka(ys,24,(k,a)=>{const t=k*1.66+.001,b=k>.86?1.045:1,s=Math.sin(t);return[c[0]+Math.sin(a)*s*r[0]*b,c[1]+Math.cos(t)*r[1]+.012-(1-k)*.0,c[2]+Math.cos(a)*s*r[2]*b-(k*k)*.012+(Math.cos(a)<0?-.004:0)];});
    // Ponpon
    const p=new T.SphereGeometry(.026,10,8);p.translate(c[0],c[1]+r[1]+.026,c[2]-.004);
    g=birlestir(g,p);weight=()=>[['Head',1]];
  }
  const P=g.attributes.position,I=[],W=[],bones=skeleton.bones,ix=n=>bones.findIndex(b=>/^mixamorig:?/.test(b.name)&&b.name.replace(/^mixamorig:?/,'')===n);
  for(let i=0;i<P.count;i++){const w=weight(P.getX(i),P.getY(i));for(let k=0;k<4;k++){I.push(w[k]?Math.max(0,ix(w[k][0])):0);W.push(w[k]?.[1]||0);}}
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(W,4));
  hazir.set(key,g);return g;
}
function birlestir(a,b){
  const pa=a.attributes.position,pb=b.attributes.position,g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([...pa.array,...pb.array],3));
  g.setAttribute('normal',new T.Float32BufferAttribute([...a.attributes.normal.array,...b.attributes.normal.array],3));
  g.setIndex([...a.index.array,...[...b.index.array].map(i=>i+pa.count)]);return g;
}
const kumas=new Map(); // aynı renkteki parçalar tek malzemeyi paylaşır
function kumasRengi(hex){if(!kumas.has(hex))kumas.set(hex,new T.MeshStandardMaterial({color:hex,roughness:.95,side:T.DoubleSide}));return kumas.get(hex);}

export function dress(root,model){
  const female=KADIN.has(model)||model===6||!(model>=0);
  const outfit=root.getObjectByName('Outfit_original');
  const material=outfit.material=outfit.material.clone();
  const shirt=new T.Color(),pants=new T.Color(),shoe=new T.Color(),stripe=new T.Color(),pattern={value:0},ten=new T.Color(TEN[model]??TEN[3]),kesim=new T.Vector4(0,0,0,female?1:0);
  const ekler={};
  const cut=new T.Vector4(...(cuts[model]||cuts[3]));
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{shirt:{value:shirt},pants:{value:pants},shoe:{value:shoe},stripe:{value:stripe},pattern,cut:{value:cut},ten:{value:ten},kesim:{value:kesim}});
    // Açık bacak ve kolda bol kumaş, uzvun ekseni çevresinde incelir; çizme konçta hafifçe kalınlaşır.
    shader.vertexShader=`varying vec3 restPos;
      uniform vec4 kesim;
      float uzuv(vec3 p,out vec3 r,out float R){
        bool k=kesim.w>.5;float s=p.x<0.?-1.:1.,v=0.;R=1.;r=vec3(0.);
        if(p.y<.86&&kesim.y>0.&&p.y<kesim.y&&p.y>.085){
          vec3 f=k?vec3(.118,.1,-.063):vec3(.117,.102,-.015),d=k?vec3(.104,.499,-.032):vec3(.109,.497,.016),u=k?vec3(.088,.923,0.):vec3(.088,.895,0.);
          vec3 c=p.y<d.y?mix(f,d,(p.y-f.y)/(d.y-f.y)):mix(d,u,(p.y-d.y)/(u.y-d.y));
          r=vec3(p.x-c.x*s,0.,p.z-c.z+(p.y<.45?.012*smoothstep(.1,.33,p.y):0.));
          R=p.y<.33?mix(.037,.055,smoothstep(.1,.33,p.y)):p.y<.5?mix(.055,.052,(p.y-.33)/.17):mix(.052,.082,smoothstep(.5,.8,p.y));
          if(!k)R*=1.08;v=1.;
        }
        float b=kesim.x>1.5?.30:9.;
        if(v<.5&&abs(p.x)>b&&p.y>.98){
          vec3 A=k?vec3(.172,1.38,-.061):vec3(.21,1.428,-.025),B=k?vec3(.359,1.21,-.063):vec3(.416,1.23,-.019),C=k?vec3(.524,1.063,.031):vec3(.588,1.046,.081);
          vec3 q=vec3(abs(p.x),p.yz),o=q.x<B.x?A:B,e=q.x<B.x?B-A:C-B;float t=clamp(dot(q-o,e)/dot(e,e),0.,1.);
          r=q-o-e*t;r.x*=s;R=(q.x<B.x?mix(.052,.043,t):mix(.043,.029,t))*(k?.92:1.08);v=1.;
        }
        return v;
      }
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      vec3 uzR=vec3(0.);float uzL=1.;float acik=uzuv(position,uzR,uzL);
      if(acik>.5&&length(uzR)>.004)objectNormal=normalize(mix(objectNormal,normalize(uzR),.75));`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      restPos=position;
      {vec3 r=vec3(0.);float R=1.;if(uzuv(position,r,R)>.5){float l=length(r);if(l>R)transformed-=r*(1.-R/l);}
       if(kesim.z>.12&&position.y<kesim.z+.012&&position.y>.07)transformed+=objectNormal*.008*smoothstep(.07,.13,position.y);}`);
    shader.fragmentShader=`
      varying vec3 restPos;
      uniform vec3 shirt,pants,shoe,stripe;
      uniform vec4 cut,kesim;
      uniform vec3 ten;
      uniform float pattern;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float y=restPos.y, x=abs(restPos.x);
      float leg=1.-smoothstep(cut.z-.013,cut.z+.013,y);
      float botY=kesim.z>0.?kesim.z+.012*sin(restPos.x*60.):cut.w;
      float boot=1.-smoothstep(botY-.006,botY+.006,y);
      float sleeve=1.-smoothstep(cut.x-.018,cut.x+.005,x);
      float collar=1.-smoothstep(cut.y,cut.y+.08,y-.32*x);
      vec3 base=diffuseColor.rgb;
      // Modelle birleşik kol dokusunda kumaşla teni, orijinal doku renginden ayır.
      float outer=smoothstep(.195,.233,x);
      if(cut.x<.46){
        float skin=smoothstep(.01,.047,base.g-base.b)*smoothstep(.035,.1,base.r-base.g);
        sleeve*=1.-skin*outer;
      }else if(cut.x<.57){
        sleeve*=1.-smoothstep(.04,.085,base.g)*smoothstep(.46,.525,x);
      }else{
        sleeve*=1.-smoothstep(.011,.036,base.r-base.g)*smoothstep(.49,.55,x);
      }
      // Mevsimlik kol: uzun kolda ten de kumaşla kaplanır, kısa kolda kumaş ten olur.
      if(kesim.x>.5)sleeve=1.;
      float ciplak=0.;
      if(kesim.x>1.5)ciplak=smoothstep(.303,.309,x);
      if(kesim.y>0.)ciplak=max(ciplak,(1.-smoothstep(kesim.y-.004,kesim.y+.004,y))*step(y,.9));
      // Dikiş, kumaş kıvrımı ve baskının ışık-gölge farkını koru.
      float luma=dot(base,vec3(.299,.587,.114));
      float refLuma=mix(cut.x>.57?.049:.162,.155,leg);
      float depth=clamp(pow(max(luma,.001)/refLuma,.47),.21,1.59);
      vec3 dye=shirt;
      float h=1.-smoothstep(.09,.145,abs(fract(y*15.)-.5));
      float v=1.-smoothstep(.07,.13,abs(fract(restPos.x*16.)-.5));
      if(pattern<.5) dye=mix(dye,vec3(.9,.87,.8),.69*h);
      else if(pattern<1.5) dye*=1.-.42*max(h,v);
      else if(pattern<2.5) dye=mix(dye,vec3(.06,.09,.14),.72*step(y,cut.z+.17));
      else if(pattern<3.5) dye=mix(dye,vec3(.85,.83,.77),v*.48);
      else if(pattern<4.5) dye=mix(dye,stripe,step(.5,fract(restPos.x*7.+.25))); // forma: dikey çubuk
      // Ceketin lapeli ve gömlek yakasında orijinal açık kumaşı koru.
      if(cut.x>.57 && y>cut.z+.14 && x<.102) dye=mix(dye,base,smoothstep(.16,.39,luma));
      if(pattern>5.5)dye*=.80+.2*smoothstep(-.4,.5,sin(restPos.x*380.+.9*sin(y*300.)))-.13*step(.93,fract(y*17.));
      dye=mix(mix(dye,pants,leg),shoe,boot);
      // Kaplanan ten dokusu kumaştan çok açık; ışık farkını yumuşat.
      if(kesim.x>.5&&kesim.x<1.5)depth=mix(depth,clamp(depth,.78,.96),smoothstep(cut.x-.05,cut.x,x)*step(cut.x,.5));
      ciplak*=1.-boot;
      dye=mix(dye,ten*(.93+.07*sin(y*31.)),ciplak);depth=mix(depth,mix(1.,depth,.12),ciplak);
      float mask=mix(collar*sleeve,1.,leg);
      diffuseColor.rgb=mix(base,dye*depth,max(mask*.94,ciplak));
    `);
  };
  return look=>{
    shirt.setHex(look.shirt);pants.setHex(look.etek??look.pants);shoe.setHex(look.shoe);pattern.value=look.pattern;if(look.stripe!=null)stripe.setHex(look.stripe);
    kesim.set(look.kol||0,look.paca||0,look.bot||0,female?1:0);
    for(const tur of ['etek','kaban','atki','bere']){
      const renk=look[tur];
      if(renk==null){if(ekler[tur])ekler[tur].visible=false;continue;}
      const mesh=ekler[tur]??=(()=>{
        const m=new T.SkinnedMesh(parca(tur,female,outfit.skeleton),kumasRengi(renk));
        m.frustumCulled=false;m.castShadow=m.receiveShadow=true;outfit.parent.add(m);m.bind(outfit.skeleton,outfit.bindMatrix);return m;
      })();
      mesh.visible=true;mesh.material=kumasRengi(renk);
    }
  };
}
