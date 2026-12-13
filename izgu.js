import * as T from './vendor/three.module.min.js';

// Kıbrıs Şehitleri'ndeki kavşağa göre, metre. bar1–bar6, Eylül 2025.
export const IZGU=-166.875, WIDTH=7.6, END=87;
export function onIzgu(x,d){
  return Math.abs(x-IZGU)<WIDTH/2-.21&&d>7&&d<END-.42;
}
export function rockLevel(x,d){
  const t=n=>Math.min(1,Math.max(0,n));
  return t((d-3)/13)*t((WIDTH/2+1.5-Math.abs(x-IZGU))/2.3)*t((END+3-d)/12);
}

export function buildIzgu({scene,AX,AZ,MARKET,B,C,sign,put,solid,slab,batch,colorOf,stoneMat,
    facadeMats,groundMat,lampHeadMat,flag,tree,lowPower}){
  const X=AX+IZGU,Z=AZ+MARKET,wall=WIDTH/2;
  const iron=0x282b2b,oak=0x945431,cream=0xf0dcb7,green=0x154739;
  const seats=[],lights=[];
  // Oyuncunun oturabileceği boş tabureler ve her barın kapısındaki barmen.
  const playerSeats=[],barmen=[];
  const box=(col,x,y,z,w,h,d,ry=0,rx=0,m)=>B(col,IZGU+x,y,MARKET+z,w,h,d,ry,rx,m);
  const cyl=(c,x,y,z,r,h)=>C(c,IZGU+x,y,MARKET+z,r,h);
  const block=(x,z,w,d)=>solid(IZGU+x,MARKET+z,w,d);
  const label=(t,x,y,z,w,h,angle,bg,fg)=>sign(t,IZGU+x,y,MARKET+z,w,h,angle,bg,fg);
  const floor=(x,z,w,d,h,col,size)=>slab(stoneMat,IZGU+x,MARKET+z,w,d,h,col,size);
  const bulb=(x,y,z,r)=>put('sphere',cream,X+x,y,Z+z,r,r,r,0,0,0,lampHeadMat);
  const arch=(x,y,z,r,start,span,n,thickness)=>{
    for(let j=0;j<n;j++){
      const a=start+(j+.5)*span/n;
      put('cyl',iron,X+x+r*Math.cos(a),y+r*Math.sin(a),Z+z,thickness,2*r*Math.sin(span/n/2)*1.03,thickness,0,0,a);
    }
  };
  slab(groundMat,IZGU,MARKET+47.25,WIDTH,79.5,.082,0xb5bcc0,2.42);
  const texture=new T.TextureLoader().load('./models/assets/izgu-barlar.jpg');
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const pubMaterial=new T.MeshStandardMaterial({map:texture,emissiveMap:texture,emissive:0xffebda,
    vertexColors:true,roughness:.44,emissiveIntensity:.24});
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d'),halo=ctx.createRadialGradient(64,64,0,64,64,64);
  halo.addColorStop(0,'rgba(255,235,180,1)');halo.addColorStop(.16,'rgba(255,169,75,.42)');
  halo.addColorStop(.56,'rgba(254,134,43,.12)');halo.addColorStop(1,'rgba(255,102,12,0)');
  ctx.fillStyle=halo;ctx.fillRect(0,0,128,128);
  const lightMap=new T.CanvasTexture(canvas);
  const nightGroup=new T.Group();scene.add(nightGroup);
  const spriteMat=new T.SpriteMaterial({map:lightMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  const poolMat=new T.MeshBasicMaterial({map:lightMap,transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false});
  const poolGeo=new T.PlaneGeometry(7.58,12).rotateX(-Math.PI/2);
  function flare(x,y,z,w){
    const sprite=new T.Sprite(spriteMat);
    sprite.position.set(X+x,y,Z+z);sprite.scale.setScalar(w);nightGroup.add(sprite);
  }
  for(const x of [-.86,.86])floor(x,47.25,.165,79.5,.087,0x54585a,.82);
  for(let i=0;i<8;i++){
    const z=9.4+i*10.35,s=i%2?1:-1;
    cyl(iron,s*3.21,1.91,z,.054,3.7);
    arch(s*1.6,3.76,z,1.61,0,Math.PI,18,.044);
    cyl(iron,0,3.7,z,.3,.1);
    bulb(0,3.6,z,.125);lights.push(z);
    flare(0,3.51,z,2.26);
    const pool=new T.Mesh(poolGeo,poolMat);pool.position.set(X,.099,Z+z);nightGroup.add(pool);
    if(i){
      box(iron,0,3.36,z+4.2,WIDTH,.025,.025);
      for(let j=-5;j<=5;j++)bulb(j*.55,3.29,z+4.2,.054);
    }
  }
  // bar1–2. Beyaz köşe binası, sokağın tabelası ve karşıdaki Karataş.
  label('KARATAŞ',7.8,3.88,-7.17,10.9,1.22,0,'#342d23','#ff693b');
  label('MUZAFFER İZGÜ SOKAĞI',-5.97,2.93,7.19,3.89,.64,Math.PI,'#15294a','#ffffff');
  label('ROCK BAR   ↑',1.91,3.51,7.24,3.18,.68,Math.PI,'#211b1c','#fbb057');
  box(iron,1.91,3.51,7.31,3.22,.73,.09);
  label('KIBRIS ŞEHİTLERİ',1.91,3.51,7.37,3.18,.68,0);
  const pubs=[
    ['SHOT BAR','ROCK BAR','PUB','SCOTCH PUB','CANLI MÜZİK','BAR','PUB','KAFE'],
    ['MÜZİK','BAR','ROCK BAR','DUVAR','PUB','ROCK','BAR','KAFE']
  ];
  const plaster=[0xa15c45,0xd4bd98,0x424143,0xb58854,0x804c3e,0xb4a389,0x5c726b,0xaabbad];
  const shades=[green,0x343130,green,0xbf792e,0x322c2d,0x634434];
  for(const side of [1,-1]){
    for(let j=0;j<8;j++){
      const z=12.5+10*j,k=side>0?0:1,door=side<0&&j===2;
      const name=pubs[k][j],angle=-side*Math.PI/2;
      const x=side*wall;
      const part=(color,out,y,a,w,h,d)=>box(color,side*(wall-out),y,z+a,d,h,w);
      // Arka yapı ve üst katlar. İlk blokların üstü çarşı cephesiyle ortaktır.
      const h=j<2?11:6.8+((j*3+k)%4)*2.86;
      part(plaster[(j+2*k)%8],-5.04,h/2,0,10.01,h,10);
      const edge=-side*4.99;
      batch(facadeMats[(j+k)%4]).wall(X+x, Z+z+edge,X+x,Z+z-edge,3.83,h,0,.75,0,Math.round((h-3.8)/3)/4,colorOf(0xe1d5c3));
      part(cream,.08,3.83,0,10,.15,.28);
      part(iron,.095,1.66,.4,8.66,2.98,.19);
      for(let i=0;i<2;i++){
        const v=z-2.62+4.14*i;
        const tile=i===0?((j+k)%3===1?2:0):((j+k)%2?3:1);
        const u=(tile%2)*.5,b=tile<2 ? .5 : 0;
        const xx=X+x-side*.203;
        batch(pubMaterial).wall(xx,Z+v-side*2.07,xx,Z+v+side*2.07,
          .13,2.94,u+.006,u+.494,b+.006,b+.494,colorOf(0xfff6eb));
        part(oak,.245,1.53,v-z+2.07,.082,2.86,.11);
      }
      for(const a of [-4.81,-2.56,4.52])part(iron,.24,1.6,a,.15,3.2,.17);
      part(iron,.28,2.95,0,9.69,.23,.14);
      label(name,side*(wall-.36),2.92,z,4.4,.61,angle,'#231f1c','#ffce7c');
      // Açık tenteler, tente eteği, asılı çift yüzlü levha.
      const shade=shades[(j+k)%shades.length];
      box(shade,side*2.46,3.23,z,9.78,.094,2.85,angle,.219);
      part(shade,2.72,2.835,0,9.78,.21,.065);
      part(iron,2.68,2.72,0,9.78,.052,.078);
      const sx=side*2.23,sz=z-3.14;
      part(iron,.92,2.69,-3.14,.064,.064,1.88);
      box(iron,sx,2.36,sz,1.69,.61,.1);
      const neon=name==='DUVAR'?'#ffcf61':name.includes('ROCK')?'#ff826b':'#fff1cd';
      for(const dir of [-1,1])label(name,sx,2.36,sz+dir*.069,1.62,.55,dir<0?Math.PI:0,'#191c22',neon);
      flare(side*1.14,2.64,z,.9);
      for(let n=-3;n<=3;n++)bulb(side*1.14,2.69,z+n*1.3,.037);
      if(door){
        for(let i=0;i<7;i++)part(oak,1.63-i*.225,.163+i*.155,-2.29,2.01,.17,.27);
        part(iron,.215,2.02,-2.29,2.02,2.06,.1);
        block(side*2.94,z-2.29,1.78,2.06);
      }
      if((j+k)%2===0||name==='DUVAR'){
        // bar4–6. Ferforje, kara tahta ve sarı bira kasaları.
        for(let i=0;i<13;i++)part(cream,.32,1.84,.26+i*.236,.021,1.97,.027);
        for(const y of [1.12,2.52])part(cream,.33,y,1.68,3.3,.026,.04);
        part(oak,.41,1.69,2.94,1.09,1.41,.085);
        for(let i=0;i<3;i++)label(['CANLI','ROCK','21.00'][i],side*(wall-.47),2.12-i*.43,z+2.94,.96,.44,angle,'#19382c','#f7e5ad');
        for(let i=0;i<3;i++){
          part(iron,.65,.288+i*.36,3.98,.6,.345,.44);
          label('TUBORG',side*(wall-.883),.29+i*.36,z+3.98,.54,.225,angle,'#ebbd3f','#241c13');
        }
        block(side*3.15,z+3.98,.51,.64);
      }
      if(j===1||j===4)box(cream,side*3.32,2.07,z-1.9,.81,1.16,.045,angle,0,flag);
      // Barmen kapının önünde sokağa bakar; sipariş masaların arasından verilir.
      barmen.push({x:X+side*3.12,z:Z+z-.43,yaw:-side*Math.PI/2,title:name,spot:[X+side*1.3,Z+z-.43]});
      for(const dz of [-1.99,1.12]){
        if(door&&dz<0)continue;
        const a=side*1.998,b=z+dz;
        const top=(j+k)%3?oak:0xb0814e;
        box(top,a,.844,b,1.12,.085,.77);
        cyl(iron,a,.46,b,.057,.73);
        box(iron,a,.109,b,.55,.06,.46);
        block(a,b,1.18,2.36);
        cyl(0x335736,a-.22,.993,b,.052,.223);cyl(0x335736,a-.22,1.14,b,.028,.1);
        cyl(cream,a+.17,.907,b,.119,.042);
        for(let i=0;i<6;i++)cyl(0xc9944e,a+.17+.07*Math.sin(i),.94,b+.07*Math.cos(i),.025,.024);
        for(const dir of [-1,1]){
          const p=b+dir*.794;
          box(top,a,.526,p,.48,.071,.47);
          for(const t of [-.194,.194]){
            box(iron,a+t,.544,p+dir*.19,.043,.9,.039);
            box(iron,a+t,.298,p-dir*.19,.043,.42,.039);
          }
          for(let q=0;q<3;q++)box(top,a,.725+.104*q,p+dir*.19,.458,.074,.035);
          // Her masada bir tabure (gece de) oyuncu için boş kalır.
          if(dir===(j%2?1:-1)){playerSeats.push({x:X+a,z:Z+p,y:.085,face:[0,-dir],table:[X+a,.89,Z+b],name:name});continue;}
          const i=seats.length;
          seats.push({x:X+a,z:Z+p,y:.085,yaw:dir>0?Math.PI:0,model:(i*5+j)%6,nightOnly:i%8!==3});
        }
      }
    }
  }
  box(0xb9a381,0,3.1,END+.4,9,6.2,.8);
  tree(X+2.65,Z+END-1,6.5);
  label('MUZAFFER İZGÜ',0,2.67,END-.06,5,.71,Math.PI,'#194052','#fff8de');
  // Yakın lambalar arasında ışık kesintisiz kayar. Uzak lambalarda sabit ışık lekeleri kullanılır.
  const glow=new T.PointLight(0xffbd77,0,12,1.55);
  scene.add(glow);
  function update(camera,night){
    const d=camera.position.z-Z;
    const near=night&&Math.abs(camera.position.x-X)<8&&d>1&&d<END+3;
    nightGroup.visible=night&&Math.abs(camera.position.x-X)<115&&d>-80&&d<END+30;
    pubMaterial.emissiveIntensity=night ? .93 : .35;
    glow.intensity=near?(lowPower?26:41):0;
    if(near){
      const ahead=-camera.matrixWorld.elements[10]*3.65;
      glow.position.set(X,3.23,Z+Math.max(lights[0],Math.min(lights.at(-1),d+ahead)));
    }
  }
  return {seats,playerSeats,barmen,update};
}
