import {IZGU,WIDTH,buildIzgu,onIzgu} from './izgu.js';
// Oyunun sıkıştırılmış körfezinde yerel (0,0) rıhtımın ortası.
// +z iskeleden içeri, -x Kıbrıs Şehitleri'nde videodaki yürüyüş yönü.
export const AX=710, AZ=2610, MARKET=222;
export const quay=(x,z)=>[AX+x,AZ+z];
// Rıhtım kenarına en yakın nokta. Yalnız ortam sesi kullanır; olta ve tezgâh world.shore ile çalışır.
export function quayShore(x,z){
  const u=x-AX,v=z-AZ;
  if(v<=0&&Math.abs(u)<11.5){ // iskele güvertesi: en yakın yan ya da uç
    const side=11.5-Math.abs(u),end=Math.max(0,v+50);
    return end<side?{d:end,x,z:AZ-50}:{d:side,x:AX+(u<0?-11.5:11.5),z};
  }
  const e=Math.max(-108,Math.min(108,u));
  return {d:Math.hypot(u-e,v),x:AX+e,z:AZ};
}
export const alsRoute=[[0,-32],[0,5],[0,55],[0,110],[0,140],[0,MARKET],[-98,MARKET],[-228,MARKET],[-380,MARKET]].map(p=>quay(...p));

export function buildAlsancak({scene,box,cyl,put,textSign,bench,lamp,palm,tree,Builder,colorOf,
  facadeMats,shopMat,displayMats,groundMat,grassMat,asphaltMat,stoneMat,roofMat,flag,lampHeadMat,lowPower}){
  const surfaces=new Map(),cars=[],diners=[],blocks=[];
  const cream=0xf5f0de,stone=0xc6b8a0,metal=0x566365,navy=0x254353,blue=0x236096,wood=0x8b5440;
  function batch(mat){
    if(!surfaces.has(mat))surfaces.set(mat,new Builder());
    return surfaces.get(mat);
  }
  function slab(mat,x,z,w,d,h,color=0xffffff,size=4){
    batch(mat).flat([quay(x-w/2,z-d/2),quay(x+w/2,z-d/2),quay(x+w/2,z+d/2),quay(x-w/2,z+d/2)],h,colorOf(color),size);
  }
  function B(color,x,y,z,w,h,d,yaw=0,rx=0,mat){
    box(color,x+AX,y,z+AZ,w,h,d,yaw,rx,mat);
  }
  function C(color,x,y,z,r,h){cyl(color,x+AX,y,z+AZ,r,h)}
  function sign(text,x,y,z,w,h,yaw=Math.PI,bg='#1e4858',fg='#fff7dd'){
    textSign(text,x+AX,y,z+AZ,w,h,yaw,bg,fg);
  }
  function solid(x,z,w,d){blocks.push([x,z,w*.5+.23,d*.5+.23])}
  function canWalk(x,z){
    const u=x-AX,v=z-AZ;
    const inside=Math.abs(u)<10.75&&v>=-49&&v<=0 ||
      Math.abs(u)<108&&v>0&&v<54.6 ||
      Math.abs(u)<4.65&&v>=54&&v<=MARKET ||
      Math.abs(u)<61&&v>105&&v<119 ||
      onIzgu(u,v-MARKET)||
      u>=-395&&u<38&&Math.abs(v-MARKET)<7.25;
    return inside&&!blocks.some(([a,b,w,d])=>Math.abs(u-a)<w&&Math.abs(v-b)<d);
  }
  // 00:00. Açık bekleme salonu, dış gişeler ve iki kademeli beyaz saçak.
  B(stone,0,-.71,-25,23,1.54,50);
  slab(stoneMat,0,-25,23,50,.077,0xddd6c8);
  B(cream,0,5.17,-20,22,.48,30);B(cream,0,6.73,-20,13,.36,23);
  B(navy,0,5.92,-20,11,1.09,20);
  for(let i=-5;i<=5;i++)B(cream,i,5.98,-9.95,.075,1.09,.11);
  for(const side of [-1,1]){
    const x=side*8;
    B(cream,x,2.45,-21,4.9,4.95,23);solid(x,-21,5,23);
    B(navy,x,2.55,-9.39,4.87,2.5,.24);
    for(let i=-2;i<3;i++)B(metal,x+i*.91,2.55,-9.24,.06,2.52,.08);
    for(const h of [1.4,2.95,3.71])B(metal,x,h,-9.22,4.86,.057,.08);
    B(blue,side*6.6,1.05,-7,1.15,2,1);solid(side*6.6,-7,1.2,1);
    B(0x9acfda,side*6.6,1.35,-6.48,.87,.66,.12);
    for(let j=0;j<5;j++){
      B(0x42616a,side*5.48,2.68,-12-j*4.5,.18,2.75,4.4);
      C(cream,side*9.64,2.52,-6-j*7,.21,5);solid(side*9.64,-6-j*7,.46,.46);
    }
    for(let j=0;j<13;j++)C(metal,side*11,.6,-j*4,.045,1.2);
    B(metal,side*11,1.2,-25,.07,.07,50);
    B(cream,side*3.1,4.87,-20,.28,.1,23,0,0,lampHeadMat);
    C(metal,side*14,5,1,.06,10);B(cream,side*14+1.23,9,1,2.5,1.59,.035,0,0,flag);
    for(const x of [2.4,3.9]){
      B(metal,x*side,.63,-12,.36,1.13,1.64);solid(x*side,-12,.36,1.64);
      B(navy,x*side,1.24,-12,.37,.11,1.64);
    }
  }
  for(const [z,yaw] of [[-4.74,0],[-35.26,Math.PI]]){
    sign('ALSANCAK',0,5.2,z,6.9,.84,yaw,'#faf8f0','#1b516b');
    sign('İZDENİZ',4.45,5.2,z,2,.84,yaw,'#1677a1','#ffffff');
  }
  sign('KARŞIYAKA   •   VAPUR',0,3.85,-10,6.8,.91,0);
  sign('ÇIKIŞ   ↑   KORDON',0,3.85,-29,6.8,.91);
  // 00:05–00:12. Kordon, çim parterler, Atatürk Caddesi.
  // İskelenin batısı (u < -108) gerçek Kordon geometrisiyle kordon.js'te kurulur.
  B(stone,521,-.83,310,1258,1.7,620);
  slab(groundMat,221,165,658,330,.05,0xe9dfcf);
  slab(asphaltMat,131,46,478,9,.071);
  slab(asphaltMat,0,112,190,13,.071);
  for(const side of [-1,1]){
    if(side>0)slab(grassMat,175,23,328,28,.079);else slab(grassMat,-59.5,23,97,28,.079);
    for(let i=0;i<17;i++){
      const x=side*(17+14*i);
      if(x<-104)continue;
      palm(AX+x,AZ+34,9+i%4);
      lamp(AX+x,AZ+6,5.3);
      bench(AX+x+2.7,AZ+7,Math.PI,.08,false);
      solid(x+2.7,7,2.6,.65);solid(x,6,.2,.2);solid(x,34,.7,.7);
      if(i<7){
        B(0x57764a,x,.31,13,8,.48,1.16);solid(x,13,8,1.16);
        for(let j=0;j<12;j++)put('ico',j%2?0xcb5260:cream,AX+x-3.6+j*.64,.63,AZ+13,.32,.18,.32);
      }
    }
    for(let j=0;j<9;j++){
      const x=side*(13+j*9),z=j%2?43:49;
      cars.push({x:AX+x,z:AZ+z,yaw:side===1?0:Math.PI,color:[cream,0x637683,0x762b31,0xc6c5be][j%4]});
      solid(x,z,4.6,1.95);
    }
    for(let j=0;j<6;j++)C(navy,side*(3+j*1.63),.47,52,.11,.89);
  }
  for(const z of [46,112])for(let j=-3;j<=3;j++)B(cream,0,.086,z+j*1.23,4.8,.012,.57);
  slab(stoneMat,0,78,9.7,54,.078,0xe2d9cd,3);
  slab(stoneMat,0,167,9.7,96,.078,0xe2d9cd,3);
  // Vitrin önü, oluklar ve ortadaki geniş yaya bandı.
  slab(stoneMat,-179,MARKET,442,6.4,.079,0xd3d0c7,3.6);
  for(const side of [-1,1]){
    slab(stoneMat,-179,MARKET+side*5.35,442,4.3,.079,0xe3d9cc,2.4);
    slab(stoneMat,-179,MARKET+side*3.2,442,.38,.082,0x989891,1.8);
    for(let x=-388;x<39;x+=16){
      const z=MARKET+side*3.2;
      B(metal,x,.087,z,.68,.009,.34);
      if(!lowPower)for(let k=-4;k<=4;k++)B(0x30373a,x+k*.065,.094,z,.032,.008,.25);
    }
  }
  const colors=[0xe3d4bc,0xe0e1dd,0xc79b89,0xcbd1cf,0xf2e7d0,0xe5cbb1];
  let serial=0;
  // Dış normal +z. Dört yüze de pencere ve zemin kat dokusu kapla.
  function building(x,z,w,d,levels,yaw,name,bg,terrace=false){
    const id=serial++,h=4.25+3.04*levels,paint=colorOf(colors[id%colors.length]);
    const points=[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]].map(p=>quay(...p));
    for(let i=0;i<4;i++){
      const [a,b]=points[i],[u,v]=points[(i+1)%4],n=Math.round(Math.hypot(a-u,b-v)/3.5);
      batch(facadeMats[id%4]).wall(a,b,u,v,4.22,h,0,n/4,0,levels/4,paint);
      batch(shopMat).wall(a,b,u,v,0,4.23,id%4/4,(id%4+n)/4,0,1,colorOf(0xffffff));
    }
    slab(roofMat,x,z,w,d,h);
    B(cream,x,h+.12,z,w+.2,.25,d+.2);
    const c=Math.cos(yaw),s=Math.sin(yaw),len=Math.abs(c)>.5?w:d,depth=(Math.abs(c)>.5?d:w)/2;
    const pt=(a,b)=>[x+a*c+(b+depth)*s,z-a*s+(b+depth)*c];
    function part(col,a,y,b,W,H,D,rx=0){
      const [px,pz]=pt(a,b);B(col,px,y,pz,W,H,D,yaw,rx);
    }
    const market=Math.abs(z-MARKET)===16.5&&len>9;
    const bay=market&&id%4===1;
    for(let i=0;i<levels;i++){
      const y=4.25+i*3.04;
      part(cream,0,y,.135,len,.18,.31);
      if(bay){
        // Kapalı çıkma, pencere kayıtları ve kat silmeleri.
        const a=-len*.16,w=len*.43;
        part(cream,a,y+1.52,.51,w,3.04,1.04);
        part(id%3?0x52717c:0x39515b,a,y+1.73,1.045,w-.25,1.94,.06);
        part(stone,a,y+.7,1.09,w+.15,.12,.24);
        for(let k=-1;k<=1;k++)part(cream,a+k*w*.24,y+1.73,1.09,.07,1.98,.07);
        if(!lowPower)part(cream,a,y+2.32,1.09,w,.06,.06);
      }else if(id%3!==0){
        const a=(id%2-.5)*len*.42;
        part(stone,a,y+.1,.54,len*.46,.19,1.15);
        part(metal,a,y+1,.99,len*.46,.07,.08);
        for(let k=-3;k<=3;k++)part(cream,a+k*len*.074,y+.55,.99,.045,.91,.05);
        if(market&&i<3&&(i+id)%3===0){
          part(wood,a,y+.83,1.09,1.35,.24,.29);
          for(let k=-2;k<=2;k++){
            const [fx,fz]=pt(a+k*.25,1.12);
            put('sphere',k%2?0x557446:0x375e45,AX+fx,y+1.02,AZ+fz,.21,.18,.19);
          }
        }
      }
      if(i%2===id%2)part(cream,len*.39,y+1,.23,.8,.54,.45);
    }
    // Her vitrinde ayrı kapı, doğrama ve mağaza türüne uygun raf görseli.
    if(name||z>200||Math.abs(x)<120){
      const tiles=/Vodafone|TEKNİK|Tekno|mobil/.test(name)?[15,22]:
        /Waikiki|İPEKYOL|VİNTAGE|BUTİK|SPOR|AYAKKABI/.test(name)?[6,13,17]:
        /Börek|KAFE|KUMRU|ORA|ŞİŞ|KAHVE|DÖNER|KOKOREÇ|BREW|SANDVİÇ|PİZZA|ÖZSÜT|FIRIN|MİDYE|BURGER|BİSTRO|TATLI|PASTANE/.test(name)?[7,12,2]:
        /DÖVİZ/.test(name)?[1]:/mion|ECZANE/.test(name)?[10,21]:
        /OPTİK/.test(name)?[3]:[[11,17],[9,19],[2,7],[3,6],[10,21]][id%5];
      const n=Math.round(len/3.24);
      for(let j=0;j<n;j++){
        const a=len*(j/n-.5),b=a+len/n,door=j===Math.floor(n/2);
        const tile=door?0:tiles[j%tiles.length],atlas=tile>=16?1:0,grid=atlas?3:4;
        const cell=tile-16*atlas,u=cell%grid/grid,v=1-(Math.floor(cell/grid)+1)/grid;
        const [ax,az]=pt(a,.046),[bx,bz]=pt(b,.046);
        batch(displayMats[atlas]).wall(ax+AX,az+AZ,bx+AX,bz+AZ,.09,3.21,
          u+.005,u+1/grid-.005,v+.005,v+1/grid-.005,colorOf(0xffffff));
        part(metal,a,1.65,.1,.093,3.18,.15);
        if(door)for(const dir of [-1,1])part(cream,(a+b)*.5+dir*.1,1.32,.16,.032,.56,.051);
      }
      part(metal,0,3.19,.1,len,.08,.13);
    }
    if(!name)return;
    const [px,pz]=pt(0,.255);
    const fascia=market&&id%3===0?wood:navy;
    part(fascia,0,3.65,.1,len-.12,1.08,.26);
    sign(name,px,3.65,pz,Math.min(len-.21,market?Math.max(4.3,name.length*.69):11.6),1.04,yaw,bg||'#263336','#fff5db');
    if(market){
      // Caddenin iki yönünden de okunan çıkma tabela.
      if(id%3===0||/ECZANE|KİTAP|OPTİK/.test(name)){
        const a=len*.39,label=name==='ECZANE'?'E':name.split(' ')[0];
        part(metal,a,4.02,.86,.08,.08,1.73);
        part(fascia,a,3.61,1.02,.14,.8,1.42);
        for(const dir of [-1,1]){
          const [sx,sz]=pt(a+dir*.078,1.02);
          sign(label,sx,3.61,sz,1.37,.73,yaw+dir*Math.PI/2,bg,'#fff7dd');
        }
      }
      // Vitrin eşikleri ve saçak altı aydınlatması.
      part(stone,0,.145,.18,len-.1,.13,.36);
      const [lx,lz]=pt(0,.26);
      B(cream,lx,3.09,lz,len-.45,.055,.13,yaw,0,lampHeadMat);
    }
    const canvasColor=[0x963932,0x335451,0x35343a,0xd1b186][id%4];
    if(id%4||terrace){
      const depth=market?(terrace?2.46:1.26+id%3*.23):2;
      const edge=3.16-depth*.19;
      part(canvasColor,0,(3.16+edge)/2,depth/2,len-.18,.1,depth*1.02,.19);
      part(canvasColor,0,edge-.1,depth,len-.18,.24,.09);
      if(market){
        const count=Math.ceil(len/3.7);
        for(let k=0;k<=count;k++){
          const a=(len-.4)*(k/count-.5);
          part(metal,a,(3.16+edge)/2-.085,depth/2,.048,.052,depth*1.02,.19);
        }
        if(terrace)part(cream,0,edge-.17,depth+.05,len-.2,.04,.018);
      }
    }
    if(market&&terrace){
      const a=len*.33;
      const [tx,tz]=pt(a,2.14);
      solid(tx,tz,.82,.56);
      for(const dir of [-1,1])part(wood,a,.68,2.14+dir*.14,.81,1.23,.065,-dir*.22);
      part(0x253c39,a,.73,2.32,.72,1,.06,-.22);
      sign('MENÜ',tx,1.04,tz+c*.17,.61,.2,yaw,'#253c39');
      for(let k=0;k<4;k++)part(cream,a,.84-.13*k,2.35+k*.029,.43+.1*(k%2),.021,.015);
      for(const dir of [-1,1]){
        const [fx,fz]=pt(dir*(len/2-.86),1.28);
        solid(fx,fz,.8,.66);
        part(wood,dir*(len/2-.86),.38,1.28,.8,.62,.66);
        for(let k=-1;k<=1;k++)put('sphere',k?0x375e45:0x557446,AX+fx+k*.21,k?.86:1.06,AZ+fz,.26,.38,.32);
      }
    }else if(market&&/KİTAP|SAHAF|İPEKYOL|Waikiki|LOVA|FOTOĞRAF|BUTİK/.test(name)){
      const a=-len*.29,[tx,tz]=pt(a,.83);
      solid(tx,tz,2,.69);
      if(/KİTAP|SAHAF|FOTOĞRAF/.test(name)){
        part(wood,a,.86,.57,2,1.52,.1);
        for(let k=0;k<3;k++){
          part(wood,a,.25+k*.48,.84,2,.06,.58);
          for(let j=0;j<7;j++)part([blue,cream,0x963932,0xd1b186,navy][(j+k)%5],a+(j-3)*.27,.46+k*.48,.81,.24,.37,.07,-.2);
        }
      }else{
        for(const dir of [-1,1]){
          part(metal,a+dir*.92,.86,.83,.05,1.52,.05);
          part(metal,a+dir*.92,.14,.83,.1,.1,.65);
        }
        part(metal,a,1.6,.83,1.9,.05,.05);
        for(let j=0;j<13;j++){
          const p=a+(j-6)*.133;
          part(metal,p,1.52,.83,.018,.16,.018);
          part([cream,0x963932,blue,navy,0xd1b186][Math.floor(j/3)],p,1.05,.83,.115,.8+(j%3)*.06,.47);
        }
      }
    }
    if(terrace){
      for(const a of [-2.1,1.55]){
        const [tx,tz]=pt(a,1.34);
        part(wood,a,.85,1.34,.84,.083,.84);C(metal,tx,.48,tz,.05,.81);
        solid(tx,tz,Math.abs(c)*2+.91,Math.abs(s)*2+.91);
        for(const side of [-1,1]){
          const [cx,cz]=pt(a+side*.8,1.34);
          part(wood,a+side*.8,.52,1.34,.46,.07,.47);
          part(wood,a+side*1.04,.74,1.34,.06,.49,.48);
          C(metal,cx,.29,cz,.073,.43);
          C(cream,tx+.27*side*c,.961,tz-.27*side*s,.059,.15);
          if(!lowPower||side>0)diners.push({x:AX+cx,y:.08,z:AZ+cz,yaw:yaw-side*Math.PI/2,model:(id+side+6)%6});
        }
      }
    }
  }
  for(const side of [-1,1]){
    for(let j=0;j<22;j++)building(side*(13.5+j*17.5),64,17.5,18,6+j%3,Math.PI,
      j===0&&side<0?'BREW MOOD':j===1&&side>0?'KORDON':null);
    for(let j=0;j<4;j++)building(side*12.8,77+j*8,16,8,5+j%2,-side*Math.PI/2,
      (side<0?['COFFEE & TEA','ÇEYREK  •  MİDYE & KOKOREÇ','DÖNER','KAFE']:['KAHVE','BİSTRO','TATLI','FIRIN'])[j],j===2?'#932c2e':null,j===1);
  }
  // 00:24–00:43. Kilisenin duvarı, taş alınlık ve kemerli pencereler.
  const church=0x9d8068;
  B(cream,-4.92,1.05,156,.4,2.1,74);
  B(church,-16,6,159,13,12,53);
  for(const side of [-1,1])put('box',0x795343,AX-16+side*3.37,13.52,AZ+159,7.65,.27,54,0,0,-side*.438);
  put('cyl',0x544e48,AX-16,10.5,AZ+132.22,1.12,.24,1.12,Math.PI/2);
  for(let i=1;i<17;i++)B(0xb79d80,-16,i*.68,132.17,13.04,.033,.15);
  for(const a of [-21,-11])B(stone,a,6,132.16,.57,12,.58);
  for(let j=0;j<8;j++){
    const z=137+j*6.4;
    B(0x433f38,-9.44,7.8,z,.18,3.64,1.53);
    put('cyl',0x433f38,AX-9.44,9.62,AZ+z,.76,.18,.76,0,0,Math.PI/2);
    B(stone,-9.28,6,z+1.62,.46,12,.49);
    if(j===3||j===6)tree(AX-7.1,AZ+z,6.8);
  }
  for(let i=0;i<22;i++){
    const w=13-i*.58;
    B(church,-16,12.1+i*.14,132.4,w,.15,.25);
  }
  C(metal,-16,16.1,132.4,.093,2.8);B(metal,-16,16.5,132.4,1.46,.17,.17);
  for(let j=0;j<36;j++)B(metal,-4.94,2.72,121+2*j,.08,1.36,.08);
  B(metal,-4.94,3.35,156,.09,.07,73);
  for(let i=0;i<5;i++)building(13,128.5+19*i,16.5,19,2+i%2,-Math.PI/2,null);
  for(let i=0;i<2;i++)building(-13,198.4+10.7*i,16.5,10.7,3,Math.PI/2,i?'mobil team':null);
  // 00:43–01:49. Kıbrıs Şehitleri'nde karşı sıradaki ve sağdaki cepheler.
  // Aradaki küçük işletmeler temsili. null, İzgü Sokak geçidi.
  const left=['Teyzem Börek','ÇİÇEKÇİ','Vodafone','Tekno Pluss','SAHAF','yakın','KAFE','TAKI','ÇÖP ŞİŞ','KİTAP','PLAK',null,'ECZANE','GÖZLÜK','PASTANE','OPTİK','ÇANTA','FIRIN','mion','BUTİK','LOVA','İZMİR MİDYE','KURUYEMİŞ','KORDON DÖVİZ','FOTOĞRAF'];
  const right=['TEKNİK SERVİS','SAAT','İPEKYOL','AYAKKABI','LC Waikiki','SPOR','PİZZA','ORA','DONDURMA','KUMRU','BÜFE','BURGER','SANDVİÇ','KIRTASİYE','KAHVE','VİNTAGE','BİSTRO','PASTANE','PARFÜMERİ','ÇİKOLATA','BUTİK','ÖZSÜT'];
  const tones=['#155365','#bb302f','#d98c26','#63463e','#253236'];
  const row=(names,side)=>{
    let edge=side===1?28:-21.25;
    for(let i=0;i<names.length;i++){
      const width=i===names.length-1?edge+400.5:13+(i%6)*1.65;
      if(side===1&&edge-width<IZGU&&IZGU<edge){
        // Karataş karşısındaki köşe bloklarını ayır, sokak ağzı açık kalsın.
        for(const dir of [1,-1]){
          const end=dir===1?edge:edge-width,corner=IZGU+dir*(WIDTH/2+.1);
          building((end+corner)/2,MARKET+16.5,Math.abs(end-corner),18,dir===1?2:4,Math.PI,null);
        }
        edge-=width;continue;
      }
      const name=names[i];
      building(edge-width/2,MARKET+side*16.5,width,18,3+(i*3+(side>0?2:0))%5,side===1?Math.PI:0,name,
        name==='LC Waikiki'?'#22439c':name==='ECZANE'?'#b32331':tones[i%5],/ORA|ŞİŞ|KAHVE|KAFE|ÖZSÜT|Börek|BURGER|KUMRU/.test(name));
      edge-=width;
    }
  };
  row(left,1);row(right,-1);
  building(-409,MARKET,17,54,5,Math.PI/2,null);
  building(48,MARKET,18,43,5,-Math.PI/2,null);
  for(let j=0;j<17;j++){
    const x=j===7?IZGU-6:-12-22*j;
    lamp(AX+x,AZ+MARKET+4.4,5.2);solid(x,MARKET+4.4,.22,.22);
    if(j%3===0){
      tree(AX+x,AZ+MARKET-4.21,6);
      B(metal,x,7,MARKET,.038,.038,15);B(cream,x,6.15,MARKET,.045,1.67,2.6,0,0,flag);
      const z=MARKET-4.21;
      for(const dir of [-1,1]){
        B(stone,x+dir*.72,.14,z,.13,.12,1.57);
        B(stone,x,.14,z+dir*.72,1.31,.12,.13);
      }
      B(0x584436,x,.095,z,1.32,.02,1.32);
      solid(x,z,1.56,1.56);
    }
  }
  for(const [x,z,yaw,label] of [[3,53,Math.PI,'ENVER DÜNDAR BAŞAR SK. ↑'],[3,103,Math.PI,'CUMHURİYET BLV.'],[2,215,Math.PI,'KIBRIS ŞEHİTLERİ CD. →'],[-8,225,-Math.PI/2,'İSKELE   ←']]){
    C(metal,x,1.55,z,.056,3.1);solid(x,z,.14,.14);sign(label,x,2.88,z,4.5,.63,yaw,'#165a75');
  }
  sign('KIBRIS ŞEHİTLERİ  ↑',-7.93,2.88,225,4.5,.63,Math.PI/2,'#165a75');
  for(const z of [53,103,215])sign('VAPUR İSKELESİ   ↑',z===215?2:3,2.88,z+.08,4.5,.63,0);
  sign('ÇIKIŞ   ↑   KORDON',0,3.85,-10.06,6.8,.91);
  sign('KARŞIYAKA   ↑',0,3.85,-28.94,6.8,.91,0);
  // Ampul dizileri ve videodaki kırmızı tekerlekli tezgâhlar.
  for(const z of [74,83,92,101]){
    B(metal,0,5.65,z,9.6,.023,.023);
    for(let i=-4;i<=4;i++){
      C(metal,i,5.53,z,.021,.22);
      put('sphere',cream,AX+i,5.36,AZ+z,.075,.1,.075,0,0,0,lampHeadMat);
    }
  }
  for(const x of [-103,-242,-338]){
    const z=MARKET+4.35;
    solid(x,z,2.05,1.17);
    B(0xa72826,x,.61,z,2,.77,1.04);
    for(const dir of [-1,1]){
      put('cyl',navy,AX+x+dir*.65,.35,AZ+z-.51,.28,.12,.28,Math.PI/2);
      for(const a of [-1,1])B(cream,x+dir*.92,1.44,z+a*.43,.07,1.04,.07);
    }
    for(let j=0;j<10;j++)B(j%2?0xb8392f:cream,x-.99+j*.22,1.99,z,.22,.19,1.28);
    for(let j=0;j<6;j++)C(0xb96b2a,x-.72+j*.29,1.104,z,.13,.22);
    sign('SİMİT',x,.71,z-.535,1.04,.36,Math.PI,'#a32629');
  }
  const bars=buildIzgu({scene,AX,AZ,MARKET,B,C,sign,put,solid,slab,batch,colorOf,stoneMat,
    facadeMats,groundMat,lampHeadMat,flag,tree,lowPower});
  for(const [m,b] of surfaces)b.mesh(m);
  return {cars,diners,canWalk,bars};
}

