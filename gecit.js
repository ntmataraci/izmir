import * as T from './vendor/three.module.min.js';

// Yerel x bulvar boyunca, +z iskeleye doğru. Şeritler ve durma çizgileri
// aynı koordinat sisteminde hesaplanır.
const angle=.67, c=Math.cos(angle),s=Math.sin(angle);
const X=-35.4,Z=.6;
export const point=(x,z)=>[X+x*c+z*s,Z-x*s+z*c];
export const along=(x,z)=>(x-X)*c-(z-Z)*s;
export const across=(x,z)=>(x-X)*s+(z-Z)*c;
export const stopLine=4.3;
export function createCrossing(scene,box,cyl,textSign){
  const steel=0x394746, black=0x151b1c;
  const rect=(color,x,y,z,w,h,d)=>{const [a,b]=point(x,z);box(color,a,y,b,w,h,d,angle)};
  const pole=(x,z,h,r)=>{const [a,b]=point(x,z);cyl(steel,a,h/2,b,r,h)};
  rect(0x484b4c,0,.071,0,14,.004,14.8);
  for(let i=-7;i<=7;i++)rect(0xf4f2e8,0,.078,i*.96,5.65,.008,.51);
  const posts=[];
  const lamps=[0xff281a,0xffb611,0x20f58b].map(color=>new T.MeshBasicMaterial({color}));
  const discs=new T.CircleGeometry(.143,24);
  const display=document.createElement('canvas');display.width=256;display.height=320;
  const ctx=display.getContext('2d'),texture=new T.CanvasTexture(display);
  texture.colorSpace=T.SRGBColorSpace;
  const signals=new T.MeshBasicMaterial({map:texture});
  const board=new T.PlaneGeometry(.59,.74);
  for(const side of [-1,1]){
    const x=-side*stopLine,z=side*7.85;
    rect(0xeeeeec,x,.081,side*3.62,.29,.012,6.98);
    rect(0xb7b6ae,0,.08,z,6.25,.034,.88);
    for(let i=-15;i<=15;i++)rect(0xeeb43e,i*.185,.105,z,.163,.025,.56);
    pole(x,z,5.7,.099);
    rect(steel,x,5.56,side*5.3,.155,.17,5.22);
    const yaw=angle-side*Math.PI/2;
    for(const [v,h] of [[z,3.64],[side*3.55,4.93]]){
      rect(black,x,h,v,.37,1.19,.49);
      for(let i=0;i<3;i++){
        const lamp=new T.Mesh(discs,lamps[i]),[a,b]=point(x-side*.20,v);
        lamp.position.set(a,h+.372-i*.372,b);lamp.rotation.y=yaw;scene.add(lamp);
        rect(steel,x-side*.24,h+.54-i*.372,v,.31,.048,.42);
      }
    }
    const px=side*3.05;
    pole(px,z,3.11,.078);
    rect(black,px,2.53,z,.66,.84,.24);
    posts.push(point(px,z),point(x,z));
    for(const face of [1,-1]){
      const [a,b]=point(px,z+face*.135);
      const screen=new T.Mesh(board,signals);screen.position.set(a,2.53,b);
      screen.rotation.y=angle+(face<0?Math.PI:0);scene.add(screen);
    }
    const [a,b]=point(px, z-side*.03);
    textSign(side===1?'ÇARŞI  ↑':'İSKELE  ↑',a,3.27,b,1.65,.4,angle+(side===1?0:Math.PI),'#17575b','#fff');
  }
  // 16 s araç yeşili, 3 s sarı, 2 s boşaltma, 15 s yaya, 3 s boşaltma.
  let time=0,last=-1;
  const light={
    blocked(x,z){return posts.some(([a,b])=>Math.hypot(a-x,b-z)<.32)},
    update(dt){
      time=(time+dt)%39;
      light.walk=time>=21&&time<36;
      light.left=light.walk?36-time:0;
      light.stop=time>=16;
      if(Math.floor(time)===last)return;
      last=Math.floor(time);
      lamps.forEach((m,i)=>m.color.setHex(i===(time<16?2:time<19?1:0)?[0xff2414,0xffbf12,0x13ff8a][i]:[0x451917,0x453715,0x0b3824][i]));
      ctx.fillStyle='#071113';ctx.fillRect(0,0,256,320);
      ctx.fillStyle=ctx.strokeStyle=light.walk?'#30ff93':'#ff3927';
      ctx.beginPath();ctx.arc(128,40,23,0,Math.PI*2);ctx.fill();
      ctx.lineWidth=19;ctx.lineCap='round';
      function path(...p){ctx.beginPath();for(let i=0;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.stroke()}
      path(128,80,128,136);
      if(light.walk){path(69,128,126,80,184,113);path(69,195,128,132,178,194)}
      else{path(89,143,89,84,167,84,167,143);path(111,198,111,133,145,133,145,198)}
      ctx.font='bold 94px monospace';ctx.textAlign='center';
      ctx.fillText(String(Math.ceil(light.walk?light.left:time<21?21-time:60-time)).padStart(2,'0'),128,296);
      texture.needsUpdate=true;
    }
  };
  light.update(0);
  return light;
}
