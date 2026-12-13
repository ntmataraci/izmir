import * as T from './vendor/three.module.min.js';

// Kordon girişinin sivri kemerleri ve deniz kanadının ahşap doğramaları.
// Tek atlas içinde sıva, gölgeli söve, cam yansımaları ve doğramalar.
function facadeAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1536; canvas.height = 512;
  const g = canvas.getContext('2d');
  const rect = (c,x,y,w,h) => { g.fillStyle=c; g.fillRect(x,y,w,h); };
  function wash(y,h,colors) {
    const grad=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    rect(grad,0,y,256,h);
  }
  for (let i=0;i<6;i++) {
    g.save(); g.translate(256*i,0);
    wash(0,512,['#986330','#e6ac55','#efbb66','#e7ae59','#d49946']);
    const arch=i===1||i===2, door=i===3, wide=i===4;
    if(i!==5) {
      const x=wide?10:38, y=arch?142:72, bottom=door?512:480;
      g.beginPath(); g.moveTo(x,bottom); g.lineTo(x,y);
      if(arch) {
        g.quadraticCurveTo(x,80,128,42);
        g.quadraticCurveTo(256-x,80,256-x,y);
      } else g.lineTo(256-x,y);
      g.lineTo(256-x,bottom);
      g.shadowColor='#502b19'; g.shadowBlur=11; g.shadowOffsetY=8;
      g.strokeStyle='#fff1cc'; g.lineWidth=31; g.stroke();
      g.shadowBlur=0; g.shadowOffsetY=0;
      g.strokeStyle='#a47a49'; g.lineWidth=12; g.stroke();
      g.clip();
      wash(0,512,['#141313','#211e1b','#52717d','#829699','#404c4e','#23353c','#182027']);
      for(let k=0;k<10;k++) rect('#11191e66',k*28,255+19*Math.sin(k*13),25,120);
      for(let j=0;j<3;j++) rect('#fff3c213',j*65+38,80,9,330);
      const wood='#37251d';
      for(const xx of [x,256-x,128,...(wide?[66,190]:[])]) {
        rect(wood,xx-6,0,12,512); rect('#856044',xx-5,0,2,512);
      }
      for(const yy of [y,y+84,bottom-8,...(door?[371]:[])]) {
        rect(wood,0,yy,256,12); rect('#92623e',0,yy,256,2);
      }
      if(i===2) for(let k=0;k<7;k++) rect('#181919',50+26*k,0,4,512);
      if(door) for(const xx of [111,145]) rect('#dab271',xx,294,5,55);
    }
    g.restore();
  }
  const pixels=g.getImageData(0,0,1536,512);
  let seed=71;
  for(let i=0;i<pixels.data.length;i+=4) {
    seed=seed*16807%2147483647;
    const n=seed/2147483647*20-10;
    for(let k=0;k<3;k++) pixels.data[i+k]+=n;
  }
  g.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace; map.anisotropy=4;
  return new T.MeshStandardMaterial({map,vertexColors:true,roughness:.68});
}

export function buildPasaport({scene,flag,o,AX,AZ,box,put,textSign,batch,colorOf,roofMat,stoneMat,plain,solids,decks,walls}) {
  // z=0 yolcu kapısı, -z denize doğru. Eksenleri OSM'nin uzun kenarından al.
  const dir=Math.sign(o.s), c=o.s*dir, s=-o.c*dir, yaw=Math.atan2(-s,c);
  const local=(x,z)=>[o.mid[0]+c*x-s*(z+o.len/2),o.mid[1]+s*x+c*(z+o.len/2)];
  const P=(x,y,z)=>{const [u,v]=local(x,z);return [AX+u,y,AZ+v]};
  const B=(col,x,y,z,w,h,d)=>box(col,...P(x,y,z),w,h,d,yaw);
  const panel=batch(facadeAtlas()), tile=batch(roofMat);
  const cream=0xffedc9, gold=0xeab45e, iron=0x313437, wood=0x533527;
  const corners=(w,a,b)=>[local(-w,a),local(w,a),local(w,b),local(-w,b)];
  const apron=corners(13,-10,7);
  decks.push(apron); walls(apron,-1.15,.1,0x918371);
  batch(stoneMat).flat(apron.map(([u,v])=>[AX+u,AZ+v]),.113,colorOf(0xe0d8c5),2);
  solids.push(['poly',corners(10.7,-8,.24)]);
  function face(x,z,w,h,side=0,type=5,y=.1) {
    const dx=side?0:w/2, dz=-side*w/2;
    const [a,,b]=P(x-dx,0,z-dz),[u,,v]=P(x+dx,0,z+dz);
    panel.wall(a,b,u,v,y,y+h,(type+.006)/6,(type+.994)/6,.003,.997,colorOf(0xffffff));
  }
  function roof(x,z,w,d,y,rise) {
    B(wood,x,y-.1,z,w,.21,d);
    B(cream,x,y-.24,z,w-.32,.09,d-.32);
    const pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>P(x+a*w/2,y,z+b*d/2));
    const ridge=k=>P(x+k*Math.max(0,(w-d)/2),y+rise,z+k*Math.max(0,(d-w)/2));
    const tri=(a,b,c)=>tile.tri3(a,b,c,colorOf(0xe58d68),2.4);
    const p=ridge(-1), q=ridge(1);
    tri(pts[0],pts[1],p); tri(pts[2],pts[3],q);
    tri(pts[1],pts[2],q); tri(pts[3],pts[0],p);
    if(w!==d){tri(pts[1],p,q);tri(pts[3],p,q);}

  }


  // Girişte iki renk taş döşeme ve pirinç direkli bayraklar
  for(let j=0;j<10;j++) for(let i=-18;i<18;i++) {
    const x=i*.7,z=j*.7;
    batch(plain).flat([[x,z],[x+.695,z],[x+.695,z+.695],[x,z+.695]].map(([u,v])=>{
      const [a,,b]=P(u,0,v);return [a,b];
    }),.163,colorOf((i+j)%2?0x777875:0xd4cbb8),1);
  }
  function banner(x,z,y,angle) {
    B(0x957a51,x,y-1,z,.062,3.5,.062);
    put('sphere',0xe5b866,...P(x,y+.79,z),.087,.087,.087);
    const geom=new T.PlaneGeometry(1.68,1.05,14,2);
    const pos=geom.attributes.position;
    for(let i=0;i<pos.count;i++) {
      const u=pos.getX(i)+.84;
      pos.setXYZ(i,u,pos.getY(i)-u*.14,.15*Math.sin(5*u));
    }
    geom.computeVertexNormals();
    const mesh=new T.Mesh(geom,flag);
    mesh.position.set(...P(x,y,z)); mesh.rotation.y=yaw+angle; scene.add(mesh);
  }
  // Fotoğraftaki beş açıklıklı enine giriş binası.
  B(gold,0,4.42,-4.02,21.4,8.64,7.96);
  face(0,0,21.4,8.65);
  roof(0,-4,23.1,9.6,8.85,1.46);
  B(gold,0,4.83,-2.35,4.5,9.46,5.13);
  face(0,.23,4.5,9.46);
  roof(0,-2.3,5.9,6.8,9.76,1.06);
  for(const k of [-1,1]) {
    banner(k*6.43,.76,6.35,k===1?-.55:-2.59);
    B(iron,k*6.43,3.68,.47,.15,.13,.73);
    banner(k*6.13,-44.59,6.64,1.1);
    face(k*10.72,-4,8,8.6,k);
    for(const z of [-1.65,-4,-6.35]) for(const y of [.78,4.82])
      face(k*10.76,z,1.7,3.09,k,1,y);
    for(const x of [2.18,6.43,10.48]) {
      B(0xd0984e,k*x,4.34,.12,.34,8.48,.37);
      for(const y of [.42,4.26,8.25]) B(cream,k*x,y,.16,.5,.19,.48);
    }
    B(cream,k*6.48,.42,.05,8.38,.58,.18);
    B(cream,k*6.48,4.24,.055,8.38,.12,.18);
    face(k*8.45,.04,2.67,3.3,0,2,.75);
    face(k*8.45,.04,2.72,3.58,0,1,4.61);
    for(const t of [-1,0,1]) face(k*4.3+t*1.05,.04,1.05,3.25,0,1,4.8);
    for(const x of [8.45,4.3]) B(cream,k*x,4.93,.115,3.2,.13,.29);
    face(k*4.3,.06,2.8,3.38,0,4,.74);
    roof(k*4.3,.94,3.25,2,3.52,.56);
    if(k===-1) B(wood,k*4.3,3.17,1.91,2.62,.53,.1);
    B(wood,k*4.3,1.08,.15,2.87,.12,.36);
    for(const x of [3,5.6]) B(wood,k*x,2.96,.48,.1,1.05,.11);
    B(cream,k*1.69,4.75,.32,.22,9.24,.32);
    B(wood,k*1.29,1.76,.4,.16,3.38,.3);
  }
  face(0,.255,3.07,4.34,0,1,4.65);
  face(0,.267,2.54,3.84,0,3,.12);
  B(cream,0,4.07,.36,3.37,.94,.29);
  textSign('PASAPORT',...P(0,4.07,.52),3.04,.68,yaw,'#154356','#fff4d7');
  textSign('İZDENİZ',...P(-4.3,3.17,1.97),2.54,.45,yaw,'#163557','#ffffff');

  // Denizden görünen arka cephenin pencereleri, geçidin üstünde devam eder.
  for(let i=-4;i<=4;i++){
    const x=i*2.24;
    for(const y of Math.abs(i)>2?[.9,4.86]:[4.86]){
      panel.wall(...local(x+.92,-8.04).map((p,j)=>p+(j?AZ:AX)),
        ...local(x-.92,-8.04).map((p,j)=>p+(j?AZ:AX)),y,y+3.06,
        1.006/6,1.994/6,.003,.997,colorOf(0xffffff));
      B(cream,x,y+.13,-8.13,1.91,.13,.28);
    }
  }
  B(cream,0,4.24,-8.08,21.4,.15,.23);

  // Camlı geçit ve basamaklı deniz kanadı
  B(iron,0,1.9,-15,9.6,3.6,14);
  B(0x536775,0,3.86,-15,10.8,.34,14.5);
  for(const k of [-1,1]) {
    for(let z=-9;z>-22;z-=2) {
      face(k*4.83,z,1.96,3.46,k,4,.16);
      B(iron,k*4.92,1.94,z+1,.25,3.6,.12);
    }
  }
  for(const [a,b,left,right,h,count] of [[-22,-45.6,-4.85,4.85,7.8,9],[-45.6,-64,-3.55,4.85,8.12,7],[-64,-o.len,-2.35,4.85,7.52,2]]) {
    const x=(left+right)/2,z=(a+b)/2,w=right-left,d=a-b;
    B(gold,x,h/2,z,w,h,d);
    roof(x,z,w+1.44,d+1.34,h+.12,1.43);
    for(const [y,col] of [[.46,0xc3a576],[3.85,cream],[h-.36,cream]])
      B(col,x,y,z,w+.25,.16,d+.22);
    for(const k of [-1,1]) {
      const edge=k===1?right:left;
      face(edge+k*.015,z,d,h-.2,k);
      for(let j=0;j<count;j++) {
        const pos=a-(j+.5)*d/count;
        for(const y of [.58,4.42]) {
          face(edge+k*.04,pos,1.98,2.84,k,j%4===1?1:4,y);
          B(cream,edge+k*.1,y+.13,pos,.26,.12,2);
        }
        if(j%3===0) B(cream,edge+k*.13,h/2,pos+1.13,.16,h-.3,.17);
      }
    }
    if(a===-22) for(const dx of [-2.8,0,2.8]) face(dx,a+.04,2,2.78,0,1,4.35);
    if(b===-o.len) for(const dx of [-2,0,2]) {
      B(wood,x+dx,5.65,b-.045,1.43,2.38,.09);
      B(0x435663,x+dx,5.65,b-.1,1.22,2.16,.04);
      B(cream,x+dx,4.48,b-.08,1.65,.13,.19);
    }
  }
  for(const k of [-1,1]) {
    for(const z of [-41,-58]) {
      const edge=k===1?4.85:z===-41?-4.85:-3.55;
      const width=z===-41?8:4.4;
      B(cream,edge+k*.8,3.93,z,1.8,.22,width);
      for(const y of [4.18,4.96]) B(iron,edge+k*1.64,y,z,.07,.065,width);
      for(let t=-width/2;t<=width/2;t+=.2)
        B(iron,edge+k*1.64,4.51,z+t,.04,.94,.04);
      for(const dir of [-1,1]) {
        B(iron,edge+k*.84,4.96,z+dir*width/2,1.63,.07,.07);
        B(cream,edge+k*1.28,2.04,z+dir*(width/2-.41),.24,3.82,.24);
      }
    }
    for(const y of [.38,1.09]) B(iron,k*8.51,y,-39,.065,.065,69);
    for(let i=0;i<=138;i++) B(iron,k*8.51,.6,-4.5-i*.5,.055,1,.055);
    for(let i=0;i<9;i++) {
      const z=-10-i*7.6;
      B(0x524539,k*8.77,-.49,z,.44,1.65,.52);
      B(iron,k*8.15,.37,z,.43,.52,.43);
      B(iron,k*8.15,.65,z,.63,.09,.63);
    }
  }
  // Sekiz dilimli kubbe ve alem
  B(gold,.65,9,-58,7.15,2.72,7.12);
  B(cream,.65,10.22,-58,7.63,.26,7.63);
  B(wood,.65,10.42,-58,8.21,.18,8.21);
  const profile=[[3.58,10.51],[3.54,10.95],[3.25,11.57],[2.71,12.08],[1.92,12.55],[.76,13.01],[.13,13.52]];
  const ring=([r,y],i)=>P(.65+r*Math.cos(i*Math.PI/4),y,-58+r*Math.sin(i*Math.PI/4));
  for(let i=0;i<8;i++) for(let j=1;j<profile.length;j++) {
    const a=ring(profile[j-1],i), b=ring(profile[j-1],i+1), u=ring(profile[j],i), v=ring(profile[j],i+1);
    const col=colorOf(i%2?0xd5c9b4:0xe4d8c2);
    batch(plain).tri3(a,b,u,col,3); batch(plain).tri3(b,u,v,col,3);
  }
  B(iron,.65,13.84,-58,.09,1.21,.09);
  put('sphere',0xb68840,...P(.65,13.65,-58),.23,.27,.23);
  for(const k of [-1,1]) textSign('PASAPORT',...P(.65+k*3.6,9.7,-58),3.45,.62,yaw+k*Math.PI/2,'#154356','#fff4d7');
}
