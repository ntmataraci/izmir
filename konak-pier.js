import * as T from './vendor/three.module.min.js';

// Tek dokuda tuğla kemer, taş söveli pencere ve üç gözlü alınlık.
function pierAtlas() {
  const canvas=document.createElement('canvas');
  canvas.width=1536; canvas.height=512;
  const g=canvas.getContext('2d');
  function rect(c,x,y,w,h) {g.fillStyle=c;g.fillRect(x,y,w,h);}
  function outline(c,w) {g.strokeStyle=c;g.lineWidth=w;g.stroke();}
  for(let i=0;i<3;i++){
    g.save();g.translate(i*512,0);
    if(i===2){
      g.beginPath();g.moveTo(0,512);g.lineTo(256,0);g.lineTo(512,512);g.closePath();g.clip();
    }
    rect(i===1?'#e9dfc9':'#ab7353',0,0,512,512);
    const dy=i===1?45:i===2?16:10;
    for(let y=0;y<512;y+=dy)for(let x=-(y/dy%2)*dy;x<512;x+=2*dy){
      rect('#fff1c933',x,y,2*dy,1);
      rect('#61361835',x,y,1,dy);
      rect(Math.sin(x*31+y)>.12?'#ffffff10':'#471d1610',x,y,2*dy,dy);
    }
    if(i===2){
      for(const [x,y,r] of [[256,282,53],[137,421,27],[375,421,27]]){
        g.beginPath();g.ellipse(x,y,r*.28,r,0,0,Math.PI*2);
        g.fillStyle='#20333c';g.fill();outline('#ffe7be',9);
        rect('#101d21',x-2,y-r,4,2*r);
      }
    }else{
      const a=i===0?85:118,top=i===0?169:62;
      g.beginPath();g.moveTo(a,517);g.lineTo(a,top);
      if(i===0)g.bezierCurveTo(a,5,512-a,5,512-a,top);
      else g.lineTo(512-a,top);
      g.lineTo(512-a,517);
      g.shadowColor='#4b3123';g.shadowBlur=12;g.shadowOffsetY=9;
      outline('#fff0d2',42);g.shadowBlur=0;g.shadowOffsetY=0;outline('#876a50',12);
      g.clip();
      const grad=g.createLinearGradient(0,0,0,512);
      ['#121d24','#475358','#7e9ca0','#38464a','#1c262a'].forEach((c,j)=>grad.addColorStop(j/4,c));
      rect(grad,0,0,512,512);
      for(let j=0;j<20;j++)rect('#18232a80',j*26,275+Math.sin(j)*22,26,165);
      for(const x of [a,256,512-a,176,336])rect('#302a26',x-5,0,10,512);
      for(const y of [top,top+90,485])rect('#292321',0,y,512,10);
      if(!i)for(let n=-3;n<=3;n++){
        g.beginPath();g.moveTo(256,top);g.lineTo(256+n*65,12);outline('#302921',5);
      }
    }
    g.restore();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.69,vertexColors:true});
}

export function buildKonakPier({o,AX,AZ,box,put,textSign,batch,colorOf,roofMat,plain,solids,flag,displayMats}){
  // Yerel +z kara yönü, giriş yol sınırının gerisinde.
  const c=Math.abs(o.s),s=-Math.sign(o.s)*o.c,yaw=Math.atan2(-s,c);
  const length=o.len-4, mid=-length/2;
  const uv=(x,z)=>[o.mid[0]+x*c-(z-mid-2)*s,o.mid[1]+x*s+(z-mid-2)*c];
  const P=(x,y,z)=>{const [u,v]=uv(x,z);return [AX+u,y,AZ+v]};
  const B=(col,x,y,z,w,h,d)=>box(col,...P(x,y,z),w,h,d,yaw);
  const solid=(a,b,z,t)=>solids.push(['poly',[uv(a,z),uv(b,z),uv(b,t),uv(a,t)]]);
  const atlas=batch(pierAtlas()), tiles=batch(roofMat), white=colorOf(0xffffff);
  const stone=0xefe2c9,iron=0x28373b,brick=0xb37853,wood=0x6b4c37;
  const front=(x,z,k)=>[x,z,k,0], side=(x,z,k)=>[x,z,0,-k];
  function panel([x,z,dx,dz],y,w,h,type){
    const [a,,b]=P(x-dx*w/2,0,z-dz*w/2),[u,,v]=P(x+dx*w/2,0,z+dz*w/2);
    if(type===3)batch(displayMats[1]).wall(a,b,u,v,y,y+h,.672,.994,.006,.328,white);
    else atlas.wall(a,b,u,v,y,y+h,(type+.003)/3,(type+.997)/3,.003,.997,white);
  }
  function slope(a,b,d,e){
    const col=colorOf(0xffae86);
    tiles.tri3(a,b,d,col,2.25);tiles.tri3(b,e,d,col,2.25);
  }
  function gable(x,z,w,d,y,r,across=false){
    const pt=(a,b,h)=>across?P(x+b,h,z+a):P(x+a,h,z+b);
    for(const k of [-1,1]){
      const v=k*w/2;
      slope(pt(v,-d/2,y),pt(v,d/2,y),pt(0,-d/2,y+r),pt(0,d/2,y+r));
      if(across) B(iron,x,y,z+v,d,.15,.16);
      else B(iron,x+v,y,z,.16,.15,d);
      panel(across?side(x+k*(d/2-.24),z,k):front(x,z+k*(d/2-.24),k),y-.05,w,r+.08,2);
    }
  }
  const half=15, tower=12;
  solid(-half,half,0,-length);
  B(brick,0,2.65,mid,30,5.16,length);
  B(iron,0,6.52,mid,16,3.4,length);
  gable(0,mid,17.4,length+.64,8.15,1.72);
  for(const k of [-1,1]){
    const line=(x,y,z)=>P(k*x,y,z);
    slope(line(15.7,5.17,.3),line(15.7,5.17,-length-.3),line(7.98,7.31,.3),line(7.98,7.31,-length-.3));
    B(wood,k*15.56,5.12,mid,.35,.22,length+.55);
    B(0x60787b,k*8.02,7.72,mid,.09,.73,length);
    for(let z=-1;z>-length;z-=3.6)B(iron,k*8.1,7.74,z,.16,.81,.11);
    // Alınlıklardaki iki alçak yan çatı arasını kapat.
    const end=k===1?0:-length;
    for(const j of [-1,1]){
      for(let i=0;i<22;i++)B(brick,j*(8.14+i*.32),5.12+(22-i)*.045,end-k*.14,.33,(22-i)*.09,.26);
    }
    for(let i=-3;i<=3;i++){
      panel(front(4*i,end+k*.035,k),.14,3.99,4.93,0);
      B(stone,i*4-1.94,2.62,end+k*.09,.23,5.1,.25);
    }
    // Vitray kemerlerin altında çift kapı ve döküm sundurma.
    for(const x of [-4,0,4]){
      const [a,,b]=P(x-1.31*k,0,end+k*.15),[u,,v]=P(x+1.31*k,0,end+k*.15);
      batch(displayMats[0]).wall(a,b,u,v,.14,3.13,.006,.244,.756,.994,white);
      B(iron,x,3.17,end+k*.17,2.84,.14,.18);
      for(const j of [-1,1])B(0xc69a58,x+j*.13,1.49,end+k*.21,.045,.65,.06);
    }
    for(let j=-4;j<=4;j++){
      B(iron,j*1.23,3.97,end+k*1.22,.08,.12,2.57);
    }
    for(const j of [-1,1]){
      const angle=Math.atan2(1.72,8.7);
      put('box',stone,...P(j*4.35,8.95,end+k*.14),8.93,.21,.23,0,yaw,-j*angle);
      put('box',stone,...P(j*11.82,6.18,end+k*.14),8.02,.19,.23,0,yaw,-j*Math.atan2(2.14,7.72));
      B(stone,j*7.91,6.61,end+k*.16,.32,3.1,.32);
    }
    B(stone,0,5.15,end+k*.11,30,.25,.34);
    B(brick,0,6.67,end+k*.05,16,2.82,.18);
    B(iron,0,3.83,end+k*1.18,10.9,.22,2.5);
    for(const x of [-5,5])B(iron,x,1.96,end+k*2.21,.18,3.76,.18);
    textSign('KONAK PIER',...P(0,6.62,end+k*.2),11.8,1.68,yaw+(k<0?Math.PI:0),'#273638','#fff1ce');
  }

  // Merkezi taş bina, kırma çatı ve her iki taraftaki bayraklar.
  B(stone,0,6.15,mid,31,12.2,24);
  for(const y of [.53,4.46,8.58,12.17])B(0xd4c3a8,0,y,mid,31.56,.23,24.55);
  for(const k of [-1,1]){
    const a=P(15.99*k,12.3,mid-12.52),b=P(15.99*k,12.3,mid+12.52);
    const tip=P(k*3.47,15.18,mid);
    tiles.tri3(a,b,tip,colorOf(0xffad80),2.25);
    slope(P(-15.99,12.3,mid+k*12.52),P(15.99,12.3,mid+k*12.52),P(-3.47,15.18,mid),P(3.47,15.18,mid));
    for(let j=-3;j<=3;j++)for(const y of [.5,5.12,9.04]){
      const z=mid+j*3.24;
      panel(side(k*15.53,z,k),y,3.2,y<1?3.82:2.88,y<1?0:1);
      B(stone,k*15.65,y,z,.35,.14,2.13);
    }
    batch(flag).wall(...uv(k*15.82,mid+k*1.88).map((p,i)=>p+(i?AZ:AX)),
      ...uv(k*15.82,mid-k*1.88).map((p,i)=>p+(i?AZ:AX)),5.27,7.62,0,1,0,1,white);
    for(const dir of [-1,1]){
      const port=mid+dir*length*.28;
      B(brick,k*15.28,2.63,port,1.12,5.12,10.2);
      gable(k*12.12,port,10.4,8.16,5.16,2.76,true);
      panel(side(k*15.88,port,k),.17,4.36,4.84,0);
      for(const j of [-1,1])B(stone,k*15.92,2.6,port+j*4.81,.29,5.1,.34);
      const start=mid+dir*12.15,span=length/2-12.15,count=Math.round(span/4.5),w=span/count;
      for(let j=0;j<count;j++){
        const z=start+dir*w*(j+.5);
        if(Math.abs(z-port)<5.2)continue;
        panel(side(k*15.04,z,k),.16,w,4.9,0);
        if(j%4===0)continue;
        panel(side(k*15.1,z,k),.18,w-.08,3.06,3);
        B(0x54605c,k*16.61,3.52,z,3.37,.16,w);
        for(const t of [-1,0,1])B(iron,k*16.62,3.65,z+t*w*.42,3.45,.08,.08);
        B(iron,k*18.17,1.83,z+w*.48,.09,3.4,.09);
        B(wood,k*16.64,.94,z,1.02,.09,1.09);
        B(iron,k*16.64,.53,z,.15,.83,.15);
        for(const t of [-1,1]){
          B(wood,k*16.64,.55,z+t*.86,.53,.1,.49);
          B(wood,k*16.64,.81,z+t*1.1,.53,.64,.09);
          for(const leg of [-1,1])B(iron,k*16.64+leg*.2,.34,z+t*.86,.054,.46,.37);
          B(wood,k*16.64,.69,z+t*.86,.053,.055,.48);
        }
        B(stone,k*16.64,1.09,z,.135,.23,.135);
        put('sphere',0x557047,...P(k*16.64,1.25,z),.15,.13,.14);
        B(iron,k*16.64,3.26,z,.025,.45,.025);
        put('sphere',0xffdb92,...P(k*16.64,2.98,z),.17,.16,.17);
        solid(k*15,k*17.32,z-1.2,z+1.2);
      }
    }
    // Dış yürüyüş şeridi masa ve sandalyelerin dışında kalır.
    for(const y of [.44,1.14])B(iron,k*20.31,y,mid,.09,.08,length);
    for(let i=0;i<length;i+=2.6)B(iron,k*20.31,.64,-i,.1,1.14,.1);
  }
}
