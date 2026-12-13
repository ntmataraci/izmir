import * as T from './vendor/three.module.min.js';

// Kıyı fotoğraflarındaki koyu renkli giydirme cam. Ufuk ve karşı kıyı
// yansıması tüm katlarda tek yüzey olarak devam eder.
function glazing() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const g=canvas.getContext('2d');
  const sky=g.createLinearGradient(0,0,0,512);
  for(const [p,c] of [[0,'#304656'],[.42,'#7a9caf'],[.72,'#bec9c7'],[.76,'#738792'],[1,'#293942']]) sky.addColorStop(p,c);
  g.fillStyle=sky; g.fillRect(0,0,512,512);
  for(let i=0;i<100;i++){
    g.fillStyle='rgba(24,39,48,.54)';
    g.fillRect(i*5.2,355+28*Math.sin(i*.24)+17*Math.cos(i*13),6,200);
  }
  for(let i=0;i<24;i++) for(let j=0;j<10;j++){
    const x=i*512/24,y=j*51.2;
    g.fillStyle='rgba(10,22,29,'+(.22+.17*Math.sin(i*123+j*41))+')';
    g.fillRect(x,y,22,52);
    g.strokeStyle='#32454a';g.strokeRect(x,y,512/24,51.2);
    g.fillStyle='#ffffff40';g.fillRect(x+1,y,1,51);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace; map.anisotropy=4;
  return new T.MeshStandardMaterial({map,vertexColors:true,roughness:.23,metalness:.14});
}

export function buildPasaportBlocks({AX,AZ,box,textSign,roadV,batch,plain,facadeMats,displayMats,colorOf,solids}) {
  // kordon_raw içindeki kıyı parsellerinin u aralıkları, oyun yoluna
  // hizalanmış yaklaşık cepheler. Boşluklar sokaklar ve Cumhuriyet Meydanı.
  // Başlangıç, bitiş, zemin üstü kat, cephe tipi, varsa otel tabelası.
  const lots=[
    [-2134,-2100,4,1],[-2100,-2075,5,0],[-2061,-2034,4,2],[-2034,-2012,5,1],
    [-2000,-1967,5,2],[-1967,-1938,5,0],
    [-1908,-1885,4,1,'KEY HOTEL'],[-1885,-1856,6,2],[-1856,-1831,7,3,'PAMUK PLAZA'],
    [-1831,-1817,3,0],[-1807,-1783,5,1],[-1758,-1710,8,3,'İZMİR MARRIOTT'],
    [-1710,-1685,6,0],[-1685,-1669,7,2],[-1669,-1643,6,1],
    [-1630,-1609,8,3],[-1609,-1590,5,0],[-1590,-1566,7,2],
    [-1555,-1536,6,1],[-1536,-1516,8,3],[-1516,-1507,6,0],
    [-1507,-1493,7,2],[-1493,-1462,5,1],[-1462,-1442,6,0],
    [-1428,-1400,7,3],[-1400,-1384,6,1],[-1384,-1372,7,4,'PIER PASAPORT HOTEL'],
    [-1372,-1356,8,2],[-1356,-1336,7,5,'KORDON HOTEL'],
    [-1336,-1311,7,0],[-1311,-1291,6,1],
    [-1183,-1151,8,3],[-1151,-1127,7,2],[-1127,-1104,8,1],
    [-1091,-1070,6,0],[-1070,-1044,7,2],[-1044,-1023,8,3],[-1023,-1000,7,0]
  ];
  const glass=glazing(), cream=0xefe6d6, trim=0x343f43;
  const colors=[0xebd9c1,0xf8f4e8,0xe2dfd6,0xd6d9d6,0xe9e7df,0xd8c5b3];
  const shades=[0x35505b,0x762e26,0xe1d9bb,0x3b423e,0x9a522d];
  const wall=(m,a,b,y,h,u,v,col)=>batch(m).wall(AX+a[0],AZ+a[1],AX+b[0],AZ+b[1],y,h,0,u,0,v,colorOf(col));
  function block(left,right,levels,style,id,label,rear=false){
    const line=u=>rear?Math.max(142,roadV(u)+55):roadV(u)+11.4;
    const a=[left,line(left)],b=[right,line(right)],depth=rear?29:23;
    const poly=[a,b,[right,b[1]+depth],[left,a[1]+depth]];
    const h=4.1+levels*3.16, col=colors[id%colors.length];
    const len=Math.hypot(right-left,b[1]-a[1]), c=(right-left)/len,s=(b[1]-a[1])/len;
    const pt=(x,d)=>[AX+left+c*x+s*d,AZ+a[1]+s*x-c*d];
    const yaw=-Math.atan2(s,c);
    function part(color,x,y,d,w,height,thick,tilt=0){
      const [X,Z]=pt(x,d);
      box(color,X,y,Z,w,height,thick,yaw,tilt);
    }
    const mat=facadeMats[style%4], n=Math.max(3,Math.round(len/3.15));
    for(let j=0;j<4;j++){
      const start=poly[(j+1)%4],end=poly[j];
      const bays=j%2?7:n;
      if(j===0&&!rear){
        if(style>=3) wall(glass,start,end,4.1,h,1,1,style===5?0xa3c6a3:style===4?0x86caff:0xb5c6d3);
        else wall(mat,start,end,4.1,h,bays/4,levels/4,col);
      }else wall(mat,start,end,.06,h,bays/4,(levels+1)/4,col);
    }
    batch(plain).flat(poly.map(([x,z])=>[AX+x,AZ+z]),h,colorOf(0x888884),4);
    part(0xbcbcb3,len*.55,h+.84,-8,len*.45,1.7,6);
    if(rear)return;
    solids.push(['poly',poly]);
    part(cream,len/2,h+.12,.25,len,.28,.85);
    for(let f=0;f<levels;f++){
      const y=4.1+f*3.16;
      if(style===5) part(0x922623,len*.69,y+.34,.16,len*.62,.69,.32);
      if(style===2||style===1){
        part(style===2?0xd6cfbc:cream,len/2,y,.37,len,.21,style===2?1:1.65);
        if(style===1){
          part(0x627577,len/2,y+.55,1.12,len,.78,.08);
          part(trim,len/2,y+.98,1.12,len,.055,.09);
        }
      }
      if(style===0&&f%2===0){
        part(0xd4d1bf,len*.23,y+1,.3,.89,.58,.55);
        part(0x7d7f7b,len*.22,y+1,.59,.44,.4,.04);
      }
    }
    for(let j=0;j<=n;j++){
      const x=len*j/n;
      if(style===2||style===1||j===0||j===n)
        part(cream,x,2.05+h/2,.27,style===4?1.12:.24,h-4.1,style===1?.65:.75);
      if(j===n)break;
      // Otel lobisi, kafe ve mağazaların bitişik camları aynı işletmeye ait.
      const door=Math.floor(n/2);
      const tile=j===door?0:label?(j<door?12:24):
        [12,6,16,24,7,9,14,15,3,24,1,17][(id*5+(j<door?0:1))%12];
      const atlas=tile>=16?1:0, grid=atlas?3:4, cell=tile-16*atlas;
      const u=cell%grid/grid,v=1-(Math.floor(cell/grid)+1)/grid;
      batch(displayMats[atlas]).wall(...pt(x+len/n,.045),...pt(x,.045),.08,3.32,
        u+.006,u+1/grid-.006,v+.006,v+1/grid-.006,colorOf(0xffffff));
      part(trim,x,1.68,.11,.14,3.3,.2);
      if(style===1||style===5||style===2){
        part(j%2?cream:shades[id%5],x+len/n/2,3.21,.88,len/n,.12,1.86,-.29);
        part(j%2?cream:shades[id%5],x+len/n/2,2.89,1.76,len/n,.24,.08);
      }
    }
    part(shades[id%5],len/2,3.71,.06,len,.83,.27);
    if(label){
      const [x,z]=pt(len/2,.76);
      textSign(label,x,h-.99,z,len*.83,1.67,yaw+Math.PI,'#253848','#fff9e8');
      const [u,v]=pt(len/2,.25);
      textSign(label,u,3.72,v,Math.min(7,len*.75),.69,yaw+Math.PI,'#233438','#f8e9d2');
    }
  }
  lots.forEach(([a,b,n,t,label],i)=>block(a,b,n,t,i,label));
  for(let i=-13;i<25;i++){
    const u=-1740+31*i;
    block(u,u+27,5+Math.abs(i*7)%6,Math.abs(i)%4,Math.abs(i),null,true);
  }
}
