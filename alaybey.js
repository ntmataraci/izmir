import * as T from './vendor/three.module.min.js';

// 1690 – 1671, alaybeymetro1.mp4. Yer altındaki peronlar zemin kaplaması değil.
export function alaybeyMap(raw){
  return {...raw,
    areas:raw.areas.filter(a=>!(a.k==='platform'&&
      ((a.p[0]===41.5&&a.p[1]===-548.9)||(a.p[0]===166.5&&a.p[1]===-630.1)))),
    buildings:raw.buildings.map(b=>{
      const at=(s,x)=>b.s===s&&b.p[0]===x;
      if(at(296,83.1))return {...b,alaybey:true,n:'Alaybey İZBAN',mh:3,h:4.8,l:1};
      if(at(662,33.2))return {...b,alaybey:true,h:3.5,l:1};
      if(at(698,-41.6))return {...b,alaybey:true};
      if(at(14,56.6))return {...b,l:7,h:21.8,shop:true};
      if(at(995,48.5)||at(833,66.5))return {...b,shop:true};
      return b;
    })
  };
}

// Yerel +z, cephenin dışına bakar. İstasyonun güneybatı ucu meydan tarafı.
export function addAlaybey({scene,box,cyl,put,textSign,tree,lampHeadMat,lowPower,storefront}){
  const cars=[],diners=[],solid=[];
  const cream=0xf5f1e4,steel=0x8b9396,black=0x303337,blue=0x154176,glass=0x52747d;
  function frame(x,z,yaw=0){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const point=(a,b)=>[x+c*a+s*b,z-s*a+c*b];
    function part(color,a,y,b,w,h,d,rx=0,mat){
      const [X,Z]=point(a,b);
      box(color,X,y,Z,w,h,d,yaw,rx,mat);
    }
    function sign(t,a,y,b,w,h,bg,fg){
      const [X,Z]=point(a,b);
      textSign(t,X,y,Z,w,h,yaw,bg,fg);
    }
    function block(a,b,w,d){
      const [X,Z]=point(a,b);
      solid.push([X,Z,c,s,w/2+.19,d/2+.19]);
    }
    return {point,part,sign,block};
  }
  function blocked(x,z){
    if(x< -46||x>142||z< -665||z> -510)return false;
    return solid.some(([X,Z,c,s,w,d])=>Math.abs((x-X)*c-(z-Z)*s)<w&&Math.abs((x-X)*s+(z-Z)*c)<d);
  }
  function car(x,z,yaw,color){
    cars.push({x,z,yaw,color});
    frame(x,z,yaw).block(0,0,4.2,1.73);
  }
  const axis=-Math.atan2(.798,.602);
  const station=frame(76.2,-572.7,axis);
  {
    const {part:P,sign,block}=station;

    P(0xbec6c6,0,4.22,-32.7,22.8,.46,71);
    // Metal saçak ve aydınlatma şeritleri
    for(let j=-4;j<=4;j++){
      P(steel,2.28*j,3.95,-3.6,.09,.16,12.4);
      if(j%2)P(cream,2.28*j,3.85,-3.6,.116,.051,8.4,0,lampHeadMat);
    }
    P(steel,0,4.51,-32.7,23.1,.14,71.4);
    // Kapalı servis hacmi ve iki yandaki yaya geçişleri.
    P(0xdee0d8,0,2,-37,15,4,54);block(0,-37,15,54);
    for(const side of [-1,1]){
      P(glass,side*7.53,2.35,-37,.08,2.6,54);
      for(let i=0;i<=27;i++)P(steel,side*7.61,2,-10-2*i,.16,4,.1);
      for(let i=0;i<=11;i++){
        const a=side*10.6,b=-6*i;
        P(0xb6bfc1,a,2,b,.42,4,.42);block(a,b,.42,.42);
      }
      P(blue,side*11.43,4.08,-32.7,.16,.57,71);
      for(let i=0;i<9;i++)P(cream,side*9,3.94,-i*8,.2,.08,3,0,lampHeadMat);
      // Eğimli cam yan kanatlar
      const a=side*6.6;
      block(a,6,3.5,12);
      P(0xbcbfbd,a,.39,6,3.5,.68,12);
      P(glass,a,1.85,6,3.42,2.3,12);
      P(steel,a,1.47,6,3.49,.1,12.1);
      P(steel,a,3.04,6,3.65,.09,12.2);
      for(let i=0;i<=6;i++)for(const edge of [-1,1])
        P(steel,a+edge*1.72,1.85,i*2,.09,2.35,.09);
      for(let i=0;i<12;i++){
        const h=(11-i)*.078;
        P(0x9eb3b2,a,3.09+h,i+.5,3.54,.09,1.01,.078);
        P(glass,a,3.04+h/2,i+.5,3.42,h+.08,1);
      }
      P(steel,side*4.62,2,2,.19,4,.19);block(side*4.62,2,.19,.19);
    }
    P(blue,0,3.87,2.9,22.95,1.14,.28);
    sign('İZBAN   •   ALAYBEY',0,3.88,3.06,8.8,1.07,'#12386c','#ffffff');
    P(0xd64039,0,3.28,2.91,22.95,.07,.3);
    for(let i=-3;i<=3;i++){
      P(black,i*2.05,1.84,-9.96,2,3.68,.12);
      P(glass,i*2.05,1.95,-9.85,1.85,3.08,.12);
      P(cream,i*2.05,1.52,-9.77,1.85,.075,.06);
    }
    for(let i=-3;i<3;i++){
      const a=(i+.5)*1.38;
      P(steel,a,.59,-6,.31,1,1.38);block(a,-6,.31,1.38);
      P(black,a,1.14,-6,.34,.1,1.44);
      P(0x62cf74,a,.98,-5.298,.22,.08,.03);
    }
    for(const a of [-5.4,-6.7,5.4,6.7]){
      P(blue,a,1.16,-3,1.09,2.14,1);block(a,-3,1.09,1);
      P(black,a,1.51,-2.48,.88,.73,.09);
      P(0xa6d9e2,a,1.51,-2.42,.73,.56,.04);
      P(steel,a,.84,-2.42,.58,.18,.16);
    }
    sign('İZMİRİM KART',-6,2.52,-2.61,2.9,.54,'#134069','#ffffff');
    for(let j=-2;j<=2;j++)P(0xe3ae41,j*.074,.104,14,.057,.016,36);
  }

  // Alaybey Katlı Otoparkı. Migros kuzeyde, 1690/1 arka cephe boyunca uzanır.
  const garage=frame(3.4,-629.65,-.135);
  garage.part(0xc8ac91,0,9.4,0,83,18.8,47.45);
  for(const [a,b,yaw,w] of [[0,23.73,0,83],[0,-23.73,Math.PI,83],[41.5,0,Math.PI/2,47.45],[-41.5,0,-Math.PI/2,47.45]]){
    const {part:P,sign}=frame(...garage.point(a,b),yaw-.135);
    for(let i=0;i<5;i++){
      P(0x544d45,0,5.55+i*2.89,.04,w-.3,2.28,.14);
      P(0xe1c8ac,0,4.23+i*2.89,.15,w,.33,.36);
    }
    const n=Math.round(w/2.15);
    for(let i=0;i<=n;i++)P(0xe5cdb4,(i/n-.5)*w,11.44,.26,.85,14.69,.45);
    P(cream,0,18.85,0,w+.25,.22,.94);
    for(let i=0;i<w-4;i+=5.4){
      P(0x464441,i-w/2+2.8,1.81,.07,4.8,3.38,.15);
      P(0xbfb9ad,i-w/2+2.8,1.62,.18,4.59,3.06,.12);
    }
    if(yaw===Math.PI){
      for(let i=0;i<=12;i++)P(steel,17.1+i*1.78,1.58,.47,.11,3,.19);
      for(const a of [26,30])P(0xff781b,a,1.41,.48,6,.12,.06);
      P(black,28,1.61,.5,3.6,3.13,.13);
      for(const a of [27.17,28.83]){
        P(glass,a,1.55,.59,1.57,2.83,.09);
        P(cream,a,1.47,.65,1.57,.11,.06);
      }
      P(cream,28,3.46,.44,22,1.17,.76);
      sign('MİGROS',28,3.46,.85,8,1.13,'#ff7316','#ffffff');
    }else if(!yaw){
      P(black,25,1.82,.37,8,3.56,.17);
      sign('P   ALAYBEY KATLI OTOPARKI',25,4.17,.52,8,.94,'#194576','#ffffff');
    }
  }
  // Batıdaki duvar, ağaçlıklı alan ve köşedeki trafo.
  for(const [x,z,angle,len] of [[34.5,-578,-1.38,27],[7,-595,-.125,60]]){
    const {part:P,block}=frame(x,z,angle);
    P(0xd39885,0,1.07,0,len,2.1,.31);block(0,0,len,.31);
    P(0xbbb3a0,0,2.15,0,len+.1,.15,.41);
    for(let i=-len/2;i<len/2;i+=3)P(0xae8271,i,1.11,0,.24,2.21,.41);
  }
  const kiosk=frame(35.7,-589,-.13);
  kiosk.part(0xd2a253,0,1.54,0,4,3,3.3);kiosk.block(0,0,4,3.3);
  kiosk.part(0xa78a5f,0,3.1,0,4.25,.16,3.55);
  for(let i=0;i<14;i++)kiosk.part(0x674f41,2.02,1+i*.11,0,.08,.054,2.2);
  for(let i=0;i<8;i++){
    const x=30-i*.7,z=-588+i*3.6;
    cyl(0x695345,x,1.53,z,.16,3);
    put('ico',0x345335,x,5.7,z,1.84,5+i%3,1.9);
    if(i%2===0)tree(x-8,z,8+i*.4);
  }
  for(let i=0;i<7;i++)tree(24-5*i,-588-i*.6,8+i%3);
  for(let i=0;i<6;i++)car(-19+i*8.3,-605.1+i*1.1,-.13,[cream,steel,black][i%3]);
  car(46.35,-585,1.34,cream);car(44.85,-578.7,1.34,steel);car(40.1,-586.6,1.39,black);
  // 1690'ın yaya girişinde taze meyve tezgâhları ve kasalar.
  function parasol(x,z,r,color){
    put('cone',color,x,2.72,z,r,.69,r);
    cyl(color,x,2.35,z,r,.135);
    cyl(cream,x,1.59,z,.043,3);
    box(cream,x,.165,z,.66,.14,.66);
    frame(x,z).block(0,0,.48,.48);
  }
  for(const [i,z] of [-577,-572.5,-568].entries()){
    const x=36.6-i*.87;
    parasol(x-.5,z,2.15,[0x275843,0xb82639,cream][i]);
    const {part:P,point,block}=frame(x+.84,z,1.38);
    P(0x66533a,0,.43,0,3.65,.72,1.27);block(0,0,3.7,1.5);
    for(let k=0;k<6;k++){
      const a=(k-2.5)*.593;
      P(blue,a,.84,0,.57,.2,1.31);
      for(let j=0;j<3;j++)P(0x5589b1,a,.8+.055*j,.661,.56,.022,.018);
      const color=[0xb83234,0xe69522,0x88a338,0xeeda58,0x542e4b,0x42733b][(k+i*2)%6];
      for(let j=0;j<(lowPower?8:20);j++){
        const [u,v]=point(a+(j%3-1)*.16,(j%7-3)*.17);
        put('ico',color,u,.967+.055*Math.sin(j*7),v,.1,.097,.115);
      }
    }
  }
  const shops=frame(46.15,-578.75,-1.8);
  for(let i=-1;i<=1;i++){
    shops.part([0x385748,0xaa5140,0xd1b579][i+1],6*i,3.16,.82,5.95,.11,1.84,.17);
    shops.part(cream,6*i,2.97,1.69,5.95,.21,.08);
  }
  for(const a of [-9.1,-3.1,2.9,8.9])shops.part(steel,a,1.56,1.68,.07,3,.07);
  const warning=frame(38,-564.4,Math.PI);
  cyl(steel,38,1.48,-564.4,.049,2.85);
  warning.sign('YAYA BÖLGESİ',0,2.61,.072,1.42,.46,'#ffffff','#202524');
  warning.sign('TAŞIT GİREMEZ',0,2.19,.072,1.42,.4,'#af2428','#ffffff');
  for(let i=0;i<5;i++){
    const x=36.5+2.6*i;
    if(i===2)continue;
    cyl(black,x,.45,-562.6,.108,.74);
    cyl(cream,x,.702,-562.6,.113,.062);
    frame(x,-562.6).block(0,0,.2,.2);
  }
  // 00:12–00:16. İstasyon aksının iki yanında açık hava masaları.
  function table(x,z,n){
    box(n%2?0xd7bb6a:0xacc657,x,.84,z,.8,.064,.78);
    cyl(black,x,.47,z,.053,.7);cyl(black,x,.13,z,.29,.06);
    frame(x,z).block(0,0,.8,.8);
    for(const side of [-1,1]){
      const chair=frame(x+side*.79,z,-side*Math.PI/2);
      const P=chair.part;
      P(0x8d2933,0,.54,0,.45,.084,.45);P(black,0,.804,-.215,.47,.53,.064);
      chair.block(0,0,.48,.48);
      for(const a of [-.19,.19])for(const b of [-.19,.19])P(black,a,.32,b,.038,.45,.038);
      if((n+side)%5===0)continue;
      diners.push({x:x+side*.79,z,y:.09,yaw:-side*Math.PI/2,model:(n+(side===1?3:0))%6});
      cyl(cream,x+.24*side,.891,z-.115,.09,.03);
      cyl(0x80381e,x+.24*side,.966,z-.115,.047,.13);
    }
  }
  for(const [n,[x,z]] of [[45.8,-550],[49.6,-553.2],[46,-554.45],[50,-557.6]].entries()){
    parasol(x,z,2.17,n===1||n===2?0xb51f3c:cream);
    table(x,z-1.03,n*2);table(x,z+1.03,n*2+1);
  }
  // Çıtırım Döner'in köşeyi dönen tabelası, turuncu çizgili tente ve motor.
  const doner=frame(55.75,-538.4,-1.95);
  doner.part(black,0,1.84,.24,4.4,3.52,.4);
  storefront(doner.point(0,.51),1.94,-1.95,3.74,2.2,1);
  doner.part(cream,0,2.92,.73,2.84,.065,.24,0,lampHeadMat);
  doner.part(0x465258,0,.72,.48,4.3,1.3,.16);
  doner.part(steel,0,1.41,.61,4.42,.08,.46);
  doner.part(0xe89e30,0,3.36,.46,4.64,.95,.38);
  doner.sign('ÇITIRIM DÖNER',0,3.36,.67,4.55,.87,'#ffb62f','#201f1c');
  const sideShop=frame(63.8,-546.3,axis-Math.PI/2);
  sideShop.part(0xe89e30,0,3.36,.35,16.5,1.02,.49);
  sideShop.sign('ÇITIRIM DÖNER    •    SANDVİÇ',0,3.36,.61,10.2,.98,'#ffb62f','#201f1c');
  const awning=frame(55.8,-540.3,-1.88);
  for(const a of [-1.91,1.91]){
    doner.part(0xefaa31,a,1.58,.54,.19,3,.23);
    awning.part(cream,a,1.41,6.62,.09,2.68,.09);
    awning.part(cream,a,.16,6.62,.28,.14,1.13);
    awning.block(a,6.62,.1,.1);
  }
  for(let i=0;i<20;i++)awning.part(i%2?cream:0xed8832,(i-9.5)*.218,2.95,3.76,.221,.075,6.21,.083);
  awning.part(cream,0,2.5,6.84,4.37,.42,.08);
  awning.sign('ÇITIRIM DÖNER',0,2.5,6.9,4.28,.41,'#fff2cd','#462b1c');
  for(let i=0;i<2;i++)table(...awning.point(0,2.03+3*i),8+i);
  const bike=frame(48,-540.4,-.62);
  bike.block(0,0,1.92,.67);
  for(const a of [-.67,.67]){
    const [x,z]=bike.point(a,0);
    put('cyl',black,x,.397,z,.31,.16,.31,Math.PI/2,-.62,0);
    put('cyl',steel,x,.397,z,.18,.17,.18,Math.PI/2,-.62,0);
  }
  bike.part(0x216681,-.27,.68,0,1.03,.38,.48);
  bike.part(black,-.32,.91,0,.82,.12,.45);
  bike.part(0x216681,.52,.87,0,.29,.64,.45);
  bike.part(steel,.48,1.24,0,.082,.08,.84);
  bike.part(cream,.682,1,0,.07,.13,.29);
  for(const [x,z] of [[31,-560],[24,-555],[20,-552],[55,-566],[60,-570],[64,-573]]){
    tree(x,z,7.6);
    cyl(0xb6a488,x,.37,z,1.09,.57);
    cyl(0x575239,x,.66,z,.96,.055);
    frame(x,z).block(0,0,1.8,1.8);
    for(let i=0;i<12;i++)put('ico',i%3===0?0xad515e:0x425f34,x+.71*Math.cos(i*.524),.86,z+.71*Math.sin(i*.524),.49,.24,.42);
  }
  const pharmacy=frame(59.5,-529.8,Math.PI-.216);
  pharmacy.sign('ECZANE',-3.75,3.38,.31,7.5,1.19,'#ffffff','#bc242b');
  pharmacy.part(0x227b57,4.1,2.98,1.12,7.5,.16,2.41,.21);
  pharmacy.sign('AKTÜEL',4.1,3.66,.29,7.5,.86,'#bf3733','#ffffff');
  // Havalandırma yapısı ve meydan ucundaki kepenk.
  const vent=frame(36.45,-540.9,axis+Math.PI);
  vent.part(0xe1ded0,0,1.78,-14.55,10.91,3.52,29.2);
  vent.part(steel,0,3.58,-14.55,11.21,.17,29.6);
  for(const a of [-4,4]){
    vent.part(black,a,2,.12,2.14,2.25,.14);
    for(let i=0;i<14;i++)vent.part(steel,a,1+.16*i,.21,2.17,.068,.1,.31);
  }
  vent.part(0x396044,0,2.99,1,5.78,.19,2.2,.15);
  for(let i=0;i<27;i++)vent.part(0xb7b3ad,0,.14+i*.1,.15,5.25,.086,.22);
  if(scene){
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=256;
    const g=canvas.getContext('2d');
    g.fillStyle='#c4bdb8';g.fillRect(0,0,512,256);
    g.strokeStyle='#a04a79';g.lineWidth=6;g.lineCap='round';
    g.stroke(new Path2D('M45 156 Q-2 46 91 93 T122 163 L76 124 Q87 182 161 208 C210 92 98 -4 181 53 S277 198 203 188 L233 75 Q292 44 290 146 Q354 212 366 133 C290 -43 246 157 358 144 L411 65 L388 177 L482 125 M128 28 L253 39 M69 223 Q227 199 382 229'));
    for(let y=0;y<256;y+=10){
      g.fillStyle='rgba(39,30,24,.33)';g.fillRect(0,y,512,2);
      g.fillStyle='rgba(255,255,255,.36)';g.fillRect(0,y+2,512,1);
    }
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const shutter=new T.Mesh(new T.PlaneGeometry(5.24,2.66),new T.MeshStandardMaterial({map:texture}));
    const [x,z]=vent.point(0,.27);
    shutter.rotation.y=axis+Math.PI;shutter.position.set(x,1.44,z);scene.add(shutter);
  }
  for(let i=0;i<3;i++)car(36-i*5,-528+i*2.35,.5,[cream,steel,cream][i]);
  return {blocked,cars,diners};
}
