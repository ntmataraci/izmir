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
  return {shirt:shade(top,k),pants:shade(bottom,-k*.6),shoe,pattern};
}

// Sınırlar GLB'nin iskelete bağlanmadan önceki metre cinsinden konumları.
// Kol açıklığı, yaka, kemer ve ayakkabı yüksekliği modele göre değişiyor.
const cuts=[
  [.402,1.39,.955,.115],[.557,1.48,1.02,.13],[.582,1.49,.975,.125],
  [.303,1.365,.926,.106],[.606,1.486,1.018,.129],[.282,1.358,.957,.103]
];
export function dress(root,model){
  const outfit=root.getObjectByName('Outfit_original');
  const material=outfit.material=outfit.material.clone();
  const shirt=new T.Color(),pants=new T.Color(),shoe=new T.Color(),stripe=new T.Color(),pattern={value:0};
  const cut=new T.Vector4(...(cuts[model]||cuts[3]));
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{shirt:{value:shirt},pants:{value:pants},shoe:{value:shoe},stripe:{value:stripe},pattern,cut:{value:cut}});
    shader.vertexShader='varying vec3 restPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n restPos=position;');
    shader.fragmentShader=`
      varying vec3 restPos;
      uniform vec3 shirt,pants,shoe,stripe;
      uniform vec4 cut;
      uniform float pattern;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float y=restPos.y, x=abs(restPos.x);
      float leg=1.-smoothstep(cut.z-.013,cut.z+.013,y);
      float boot=1.-smoothstep(cut.w-.012,cut.w+.012,y);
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
      dye=mix(mix(dye,pants,leg),shoe,boot);
      float mask=mix(collar*sleeve,1.,leg);
      diffuseColor.rgb=mix(base,dye*depth,mask*.94);
    `);
  };
  return look=>{
    shirt.setHex(look.shirt);pants.setHex(look.pants);shoe.setHex(look.shoe);pattern.value=look.pattern;if(look.stripe!=null)stripe.setHex(look.stripe);
  };
}
