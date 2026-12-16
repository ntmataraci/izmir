import * as T from './vendor/three.module.min.js';

import {panTables,panPoint,panYaw as yaw} from './carsi-rota.js';
const c=Math.cos(yaw),s=Math.sin(yaw),[x0,z0]=panPoint(0,0);
export function bookFront(b,ax,az,bx,bz){
  return b.s===801 && Math.hypot((ax+bx)/2+154.95,(az+bz)/2+157.2)<.1;
}

function print(draw,w=1024,h=512){
  const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
  draw(sheet.getContext('2d'),w,h);
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xfff5e9,emissiveIntensity:.54,roughness:.72});
}
function bookRow(seed){
  const palette=['#d75230','#183c49','#f0ddd1','#c4a453','#963940','#255681','#5c8871','#faf2de','#524355','#252831'];
  const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  return print((g,W,H)=>{
    g.fillStyle='#291e19';g.fillRect(0,0,W,H);
    for(let x=3;x<W-14;){
      const w=13+Math.floor(random()*25),h=H*(.69+random()*.29),i=Math.floor(random()*palette.length);
      g.fillStyle=palette[i];g.fillRect(x,H-h,w,h);
      g.fillStyle='#0005';g.fillRect(x,H-h,3,h);
      g.fillStyle='#fff4';g.fillRect(x+4,H-h,2,h);
      g.fillStyle=[2,3,7].includes(i)?'#36241d':'#f6eac7';
      g.fillRect(x+3,H-19,w-6,3);g.fillRect(x+4,H-h+11,w-8,2);
      g.save();g.translate(x+w*.47,H-h+20);g.rotate(Math.PI/2);g.font='bold '+Math.min(w*.59,15)+'px Georgia';
      g.fillText(['EGE','SEYAHAT','ROMAN','SANAT','ÖYKÜLER','İZMİR','TARİH','DENEMELER'][Math.floor(random()*8)],0,4,h-52);g.restore();
      x+=w+1;
    }
  },1024,240);
}
export function createBookstore(scene){
  const room=new T.Group();room.name='Pan Kitabevi';room.position.set(x0,0,z0);room.rotation.y=yaw;scene.add(room);
  const walls=[],pieces=[],dummy=new T.Object3D();
  const oak=0xb17c51,dark=0x392621,ivory=0xffefd3,red=0xa51c28,brass=0xc49d65;
  const block=(color,x,y,z,w,h,d,rot=0)=>{
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=rot;dummy.updateMatrix();
    pieces.push([dummy.matrix.clone(),color]);
  };
  function panel(mat,x,y,z,w,h,rot=0){
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);
    mesh.position.set(x,y,z);mesh.rotation.y=rot;room.add(mesh);return mesh;
  }
  function label(text,x,y,z,w,h,bg='#981b26',ink='#fff6de',rot=0){
    panel(print((g,W,H)=>{
      g.fillStyle=bg;g.fillRect(0,0,W,H);
      g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;
      g.font='bold '+Math.round(H*.62)+'px Georgia';g.fillText(text,W/2,H*.53,W*.92);
    },1024,Math.round(1024*h/w)),x,y,z,w,h,rot);
  }
  const glow=new T.MeshBasicMaterial({color:0xffe5a9});
  const glass=new T.MeshStandardMaterial({color:0x97c7d6,metalness:.32,roughness:.12,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide});
  // Eşik, ahşap zemin, asma tavan ve ışıklar.
  block(dark,0,.065,-3.77,9.19,.04,7.76);
  for(let i=0;i<37;i++)block([0xd1a678,0xc39266,0xcc9966,0xd8ac81][i%4],(i-18)*.247,.092,-3.77,.244,.016,7.75);
  block(ivory,0,4.08,-3.74,9.19,.24,7.7);
  block(0xb78560,0,2,-7.54,9.19,4,.16);
  for(const side of [-1,1]){
    block(ivory,side*4.48,2,-3.74,.18,4,7.55);
    for(let j=0;j<3;j++){
      block(dark,side*2.65,3.78,-1.28-j*2.42,2.35,.09,.17);
      panel(glow,side*2.65,3.73,-1.28-j*2.42,2.28,.15).rotation.x=-Math.PI/2;
    }
  }
  // Pan: solda açık kapı, ortada kitap vitrini, sağda apartman demir kapısı.
  const iron=0x262325,stone=0xe3cdb1;
  for(const [u,w] of [[-6.61,4.06],[5.16,1.16]]){
    block(0x686154,u,2.1,-.08,w,4.2,.16);
    for(let i=0;i<29;i++)block(0x928774,u,.2+i*.13,.012,w,.115,.034);
    block(iron,u,4,.05,w,.39,.21);
  }
  for(const [u,w] of [[-4,1.16],[-1.14,.5],[2.18,.56],[4.35,.5]]){
    for(let j=0;j<7;j++)block(j%2?stone:0xd8bfa6,u,.23+.46*j,.08,w,.452,.36);
    block(iron,u,.11,.105,w,.22,.39);
    if(u===-1.14||u===2.18){
      block(brass,u,2.48,.32,.13,.39,.13);panel(glow,u,2.48,.392,.095,.29);
      label(u<0?'17/A':'17',u,2.09,.264,.26,.135,'#233657');
    }
  }
  block(iron,3.28,1.6,.01,1.7,3.2,.12);
  for(let i=0;i<9;i++)block(0x514843,2.5+i*.195,1.67,.098,.027,2.98,.042);
  for(let j=0;j<13;j++)block(0x514843,3.28,.2+j*.24,.102,1.66,.027,.056);
  block(brass,2.67,1,.162,.16,.04,.06);
  for(const u of [-3.4,-1.4,-.88,1.9])block(iron,u,1.6,.11,.08,3.2,.19);
  block(iron,.51,.22,.12,2.8,.4,.31);
  panel(glass,.51,1.78,.16,2.74,2.76);
  panel(glass,-3.34,1.6,-.86,1.84,3,Math.PI/2);
  block(iron,0,3.2,.035,9.2,.39,.39);
  block(stone,0,3.81,.04,9.2,.84,.44);
  label('P A N',-1.16,3.975,.266,2,.454,'#ddc5a7','#261c19');
  label('BOOKSTORE  &  CAFE',-1.16,3.77,.267,1.48,.112,'#ddc5a7','#32251d');
  block(iron,0,3.32,.54,9.25,.12,1.15);
  block(iron,0,3.12,1.08,9.24,.38,.09);
  label('PAN  |  BOOKSTORE  &  CAFE',1.12,3.12,1.13,4.5,.37,'#272426','#e4d7c1');
  label('PAN  KİTABEVİ',0,3.59,-7.44,6.24,.62,'#282527');
  label('ÇIKIŞ',-2.4,3.22,-.17,1.4,.4,'#166256','#fff',Math.PI);
  for(const u of [-2.45,-.28,.55,1.38]){
    block(iron,u,3.34,-1.04,.016,1.29,.016);
    const shade=new T.Mesh(new T.CylinderGeometry(.05,.21,.19,20),new T.MeshStandardMaterial({color:brass}));
    shade.position.set(u,2.71,-1.04);room.add(shade);
    const bulb=new T.Mesh(new T.SphereGeometry(.105,12,8),glow);bulb.position.set(u,2.62,-1.04);room.add(bulb);
  }
  // Yuvarlak kafe masaları ve ince demir sandalyeler.
  const patio=panTables;
  const tabletop=new T.MeshStandardMaterial({color:0x705442,roughness:.42});
  for(const [u,v] of patio){
    const top=new T.Mesh(new T.CylinderGeometry(.35,.35,.047,28),tabletop);
    top.position.set(u,.82,v);room.add(top);
    block(iron,u,.437,v,.055,.745,.055);
    for(const a of [0,Math.PI/2])block(iron,u,.112,v,.49,.04,.045,a);
    for(const dir of [-1,1]){
      const x=u+dir*.55;
      for(const i of [-1,1])for(const j of [-1,1])block(iron,x+i*.17,.28,v+j*.17,.021,.46,.021);
      for(let j=-4;j<=4;j++){
        block(iron,x,.505,v+j*.048,.4,.022,.035);
        block(iron,x+dir*.2,.71,v+j*.048,.02,.42-.009*j*j,.019);
      }
      block(iron,x+dir*.2,.895,v,.026,.03,.41);
    }
  }
  const rows=[17,29,171,220,91,410].map(bookRow);
  function shelf(x,z,yaw,width,n,title,seed){
    const a=Math.cos(yaw),b=Math.sin(yaw);
    const at=(u,v)=>[x+a*u+b*v,z-b*u+a*v];
    function wood(u,y,v,w,h,d,color=oak){
      const [X,Z]=at(u,v);block(color,X,y,Z,w,h,d,yaw);
    }
    const top=.2+n*.38;
    wood(0,top/2,0,width,top,.28,dark);
    for(const side of [-1,1])wood(side*(width/2-.035),top/2,.04,.07,top,.43);
    for(let i=0;i<n;i++){
      const y=.19+i*.38,[X,Z]=at(0,.155);
      wood(0,y,.04,width,.052,.43);
      panel(rows[(i+seed)%rows.length],X,y+.196,Z,width-.12,.349,yaw);
    }
    wood(0,top,.04,width+.036,.073,.45);
    if(title){
      const [X,Z]=at(0,.194);
      label(title,X,top+.19,Z,width,.33,'#342620','#ffeac0',yaw);
    }
    walls.push([x,z,Math.abs(a)*width/2+Math.abs(b)*.24,Math.abs(b)*width/2+Math.abs(a)*.24]);
  }
  ['EDEBİYAT','TARİH','SANAT','ÇOCUK'].forEach((name,i)=>shelf((i-1.5)*2,-7.2,0,1.96,7,name,i));
  for(const side of [-1,1]){
    for(let i=0;i<3;i++)shelf(side*4.14,-1.65-i*2.06,-side*Math.PI/2,2.02,7,null,i+1);
    if(side===1)shelf(.51,-.48,0,2.7,3,'YENİ ÇIKANLAR',2);
    shelf(side*1.98,-4.42,-side*Math.PI/2,2.12,4,null,side+2);
    shelf(side*2.32,-4.42,side*Math.PI/2,2.12,4,null,side+3);
    if(side===1)for(let i=0;i<5;i++){
      const x=.51+(i-2)*.49;
      const bg=['#2d5260','#a44132','#f1ce83','#30533b','#463f54'][i];
      const title=['KÖRFEZ','İZMİR','VAPUR','KIYI','YOL'][i];
      block(ivory,x,1.96,-.44,.436,.64,.072);
      panel(print((g,W,H)=>{
        g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle='#ffecbd';
        g.beginPath();g.arc(W*.5,H*.53,68,0,Math.PI*2);g.fill();
        g.fillStyle='#172e36';g.beginPath();g.moveTo(0,H*.49);g.lineTo(W,H*.69);g.lineTo(W,H);g.lineTo(0,H);g.fill();
        g.fillStyle='white';g.textAlign='center';g.font='bold 52px Georgia';g.fillText(title,W/2,92,W*.88);
        g.font='21px Georgia';g.fillText('PAN',W/2,H-30);
      },350,512),x,1.96,-.4,.435,.64);
    }
  }
  // Ödeme bankosu ve farklı kalınlıklarda kitap yığınları.
  block(oak,2.2,.59,-2.17,2.08,1,.64);block(dark,2.2,1.13,-2.17,2.2,.085,.74);
  walls.push([2.2,-2.17,1.1,.37]);
  label('KASA',2.2,.75,-1.84,1.04,.3);
  block(0x24272b,2.65,1.42,-2.18,.54,.43,.07);
  block(dark,2.65,1.21,-2.18,.11,.18,.15);
  for(let i=0;i<6;i++){
    block(i%2?red:dark,1.68,1.19+i*.057,-2.15,.38,.055,.26,i*.16);
    block(ivory,1.68,1.19+i*.057,-2.15,.38,.041,.263,i*.16);
  }
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.72}),pieces.length);
  pieces.forEach(([m,tint],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(tint))});
  mesh.castShadow=mesh.receiveShadow=true;room.add(mesh);
  function reader(u,v,angle,height){
    return {x:x0+c*u+s*v,y:.101,z:z0-s*u+c*v,yaw:yaw+angle,
      stationary:true,waiting:true,height,build:1,phase:height*3};
  }
  return {
    people:[reader(2.64,-2.9,0,.96),reader(-1.12,-4.5,-Math.PI/2,1.02),reader(.94,-6.2,Math.PI,.98)],
    walkable(x,z){
    const u=c*(x-x0)-s*(z-z0),v=s*(x-x0)+c*(z-z0);
    if(patio.some(([a,b])=>Math.abs(a-u)<.91&&Math.abs(b-v)<.52))return false;
    if(Math.abs(u)>4.6||v>.5||v< -7.65)return null;
    if(v>-.34)return Math.abs(u+2.4)<.79;
    if(Math.abs(u)>4.04||v< -7)return false;
    return !walls.some(([a,b,w,d])=>Math.abs(a-u)<w+.25&&Math.abs(b-v)<d+.25);
  }};
}

export function createBookstoreNotes({getPlayer,isActive,profile,toast}){
  const toW=(u,v)=>[x0+c*u+s*v,z0-s*u+c*v];
  const NOTES=[
    {id:'zubeyde',u:-3,v:-6.4,title:'Zübeyde Hanım ve Karşıyaka',text:'Atatürk’ün annesi Zübeyde Hanım, ömrünün son günlerini Karşıyaka’daki Latife Hanım Köşkü’nde geçirdi ve 14 Ocak 1923’te burada vefat etti. Anayasa Meydanı’ndaki anıt bu bağı yaşatır.'},
    {id:'dario',u:-1,v:-6.4,title:'Dario Moreno ve Asansör',text:'Karataş’ta 1907’de Nesim Levi Bayraklıoğlu tarafından yaptırılan Tarihi Asansör’e çıkan sokağın eski adı Asansör Çıkmazı’ydı; burada yaşayan ünlü sanatçı Dario Moreno’nun adını aldı.'},
    {id:'ksk1912',u:1,v:-6.4,title:'Kaf Sin Kaf · 1912',text:'Karşıyaka Spor Kulübü 1 Kasım 1912’de kuruldu. Kırmızı ve yeşil renkleri, İzmir gençliğinin köklü spor tutkusunun ve semt kimliğinin simgesidir.'},
    {id:'bostanli',u:3,v:-6.4,title:'Bostanlı’nın Kıyısı',text:'Eski adı Papaz İskelesi olan Bostanlı, günümüzde yelken kulübü, balıkçı barınağı ve gün batımı izlenen seyir terasıyla körfezin en canlı buluşma noktalarındandır.'},
    {id:'carsi',u:.51,v:-1.2,title:'Kemalpaşa Çarşısı',text:'Vapur iskelesinden İZBAN hattına uzanan Kemalpaşa Caddesi, yüzyılı aşkın süredir Karşıyaka’nın ticaret ve buluşma eksenidir.'}
  ].map(n=>({...n,pos:toW(n.u,n.v)}));

  const prompt=document.createElement('div');
  prompt.className='npc-prompt';prompt.style.bottom='92px';prompt.hidden=true;
  document.body.append(prompt);

  const dlg=document.createElement('dialog');
  dlg.style.cssText='max-width:440px;padding:24px;border-radius:18px;background:#faf7ee;color:#22362b;border:0;box-shadow:0 20px 60px rgba(0,0,0,.4)';
  dlg.innerHTML='<small style="letter-spacing:1.2px;text-transform:uppercase;color:#6c7b70;font-weight:700">PAN KİTABEVİ · İZMİR NOTU</small><h2 style="font:24px Georgia,serif;margin:8px 0 10px"></h2><p style="font-size:14px;line-height:1.65;color:#3d4d44;margin:0 0 18px"></p><button type="button" class="primary-button" style="width:100%">Kapat (Esc)</button>';
  document.body.append(dlg);
  dlg.querySelector('button').onclick=()=>dlg.close();

  let near=null;
  function readNote(n){
    if(!n)return;
    dlg.querySelector('h2').textContent=n.title;
    dlg.querySelector('p').textContent=n.text;
    dlg.showModal();
    profile?.recordBookNote(n.id);
    toast(`📖 "${n.title}" İzmir Günlüğü’ne işlendi.`);
  }

  window.addEventListener('keydown',e=>{
    if(dlg.open){if(e.code==='Escape'){e.preventDefault();dlg.close()}return}
    if(!isActive()||!near||e.repeat)return;
    if(e.code==='KeyE'||e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();readNote(near)}
  },true);
  prompt.onclick=()=>readNote(near);

  return {
    update(){
      if(!isActive()||dlg.open){prompt.hidden=true;near=null;return}
      const p=getPlayer();
      let best=2.1,found=null;
      for(const n of NOTES){const d=Math.hypot(n.pos[0]-p.x,n.pos[1]-p.z);if(d<best){best=d;found=n}}
      near=found;
      prompt.hidden=!near;
      if(near)prompt.textContent=`E / Boşluk: Anekdot oku — ${near.title}`;
    }
  };
}
