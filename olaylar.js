import {mafiaGame} from './midye-kacis.js';
import {izmirEvents} from './izmir-olaylari.js';
import {wallet,tl} from './cuzdan.js';
import {sfx} from './ses.js';

// Şehir olayları: yürürken yere ve şansa bağlı çıkan küçük sahneler. Her olay bir çağrıyla
// başlar (G: müdahale et, X: geç) ve tam ekran bir mini oyun açar. Sonuç Ün ve Cüzdan'a yazılır.
//  kavga  · Kordon kıyısı · %10   Karşıyaka–Göztepe taraftar kavgası (dövüş)
//  kapkac · herhangi bir sahil · %10   çantası kapılan kadına yardım (kovalamaca)
//  kalp   · Karşıyaka Çarşısı · %10   yere yığılan adama kalp masajı (ritim)
//  sogus  · tandır/söğüş ustası · Ün > 200 iken %30   çırak olarak kelle söğüş hazırlama (aşçılık)
//  kayip  · iskeleler · %10   annesini kaybeden çocuk (ipucuyla kalabalıkta bul)
//  turist · Kordon, Konak, iskeleler · %12   yolunu kaybeden turist (soru-cevap)
//  simit  · sahil · %10   simitçinin tablası devrildi (yakala)

// ------------------------------------------------------------------ Ün
const FKEY='karsiyaka-un';
let fameValue=0;
try{const v=Number(localStorage.getItem(FKEY));if(localStorage.getItem(FKEY)!==null&&Number.isFinite(v))fameValue=v}catch{/* gizli sekme */}
const fameSubs=new Set();
export const fame={
  get value(){return fameValue},
  add(n,why=''){fameValue+=n;try{localStorage.setItem(FKEY,String(fameValue))}catch{/* yoksay */}for(const f of fameSubs)f(fameValue,n,why);return fameValue},
  on(f){fameSubs.add(f);f(fameValue,0,'');return()=>fameSubs.delete(f)}
};
// Harcanan her 1000 ₺ için +50 Ün (yalnız satın almalar; ceza ve tazminat sayılmaz). Artan kısım saklanır.
const SKEY='karsiyaka-harcama';
let spentAcc=0;try{spentAcc=Number(localStorage.getItem(SKEY))||0}catch{/* yoksay */}
wallet.on((b,d,why,spent)=>{
  if(!spent||d>=0)return;
  spentAcc+=-d;
  while(spentAcc>=1000){spentAcc-=1000;fame.add(50,'Harcama')}
  try{localStorage.setItem(SKEY,String(spentAcc))}catch{/* yoksay */}
});
export const titleOf=v=>v<0?'Mahallenin dertlisi':v<100?'Yeni yüz':v<300?'Tanıdık sima':v<700?'Mahallenin delikanlısı':v<1500?'Kordon’un abisi':'Karşıyaka efsanesi';

// ------------------------------------------------------------------ çizim yardımcıları
const W=960,H=540;
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// 3B sahnenin üstüne yazarken koyu yazılar açılır ve gölge alır (onScene).
let onScene=false;
const at=(map,x,y)=>map?map(x,y):[x,y];
function txt(g,s,x,y,size=18,col='#f6f2e4',align='left',weight=600){
  if(onScene){if(col==='#21332c')col='#fff8e6';g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=3}else g.shadowBlur=0;
  g.font=`${weight} ${size}px Inter,"Segoe UI",Arial,sans-serif`;g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y);g.shadowBlur=0}
function wrapTxt(g,s,x,y,maxW,size=14,col='#ffe9a8',lh=19){g.font=`700 ${size}px Inter,"Segoe UI",Arial,sans-serif`;g.fillStyle=col;g.textAlign='left';g.textBaseline='middle';let line='';for(const w of s.split(' ')){if(line&&g.measureText(line+w).width>maxW){g.fillText(line.trim(),x,y);y+=lh;line=''}line+=w+' '}g.fillText(line.trim(),x,y)}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function meter(g,x,y,w,h,f,col,label){g.fillStyle='rgba(15,25,22,.55)';rr(g,x,y,w,h,h/2);g.fill();g.fillStyle=col;rr(g,x,y,Math.max(h,w*clamp(f,0,1)),h,h/2);g.fill();if(label)txt(g,label,x+8,y+h/2,11,'#fff','left',700)}
// Kıyı fonu: gökyüzü, karşı kıyı, deniz, palmiyeler ve taş zemin. scroll: yatay kayma (px).
function shoreBackdrop(g,scroll=0,ground=430){
  const sky=g.createLinearGradient(0,0,0,ground-120);sky.addColorStop(0,'#9cc7de');sky.addColorStop(1,'#e8eee6');g.fillStyle=sky;g.fillRect(0,0,W,ground);
  g.fillStyle='#a9b6b3';g.beginPath();g.moveTo(0,ground-150);for(let x=0;x<=W;x+=40)g.lineTo(x,ground-150-14*Math.sin((x+scroll*.05)*.012)-8*Math.sin((x+scroll*.05)*.031));g.lineTo(W,ground-120);g.lineTo(0,ground-120);g.fill();
  const sea=g.createLinearGradient(0,ground-122,0,ground-40);sea.addColorStop(0,'#5f9bb5');sea.addColorStop(1,'#2f6f8c');g.fillStyle=sea;g.fillRect(0,ground-122,W,82);
  g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;for(let i=0;i<14;i++){const x=((i*97-scroll*.35)%W+W)%W;g.beginPath();g.moveTo(x,ground-90+(i%4)*12);g.lineTo(x+26,ground-90+(i%4)*12);g.stroke()}
  g.fillStyle='#8d8577';g.fillRect(0,ground-40,W,8);
  for(let i=0;i<6;i++){const x=((i*190-scroll*.8)%(W+190)+W+190)%(W+190)-95;palmTree(g,x,ground-34)}
  g.fillStyle='#d9cdb6';g.fillRect(0,ground-32,W,H-ground+32);
  g.strokeStyle='rgba(120,100,80,.25)';g.lineWidth=1;for(let x=-(scroll%48);x<W;x+=48){g.beginPath();g.moveTo(x,ground-32);g.lineTo(x-40,H);g.stroke()}
  for(let y=ground-32;y<H;y+=22){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
}
function palmTree(g,x,y){
  g.strokeStyle='#7a5a3a';g.lineWidth=9;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+10,y-80,x+4,y-150);g.stroke();
  g.strokeStyle='#3f7a3a';g.lineWidth=7;g.lineCap='round';
  for(let a=0;a<7;a++){const t=a/6*Math.PI;g.beginPath();g.moveTo(x+4,y-150);g.quadraticCurveTo(x+4+Math.cos(t)*40,y-185+Math.sin(t)*4,x+4+Math.cos(t)*70,y-140+Math.abs(Math.cos(t))*10);g.stroke()}
}
// İnsan figürü (ayak ortası x,y; s ölçek; o: renk ve poz)
function person(g,x,y,s,o={}){
  const face=o.face??1,skin=o.skin??'#e2b58f',shirt=o.shirt??'#3a6ea5',pants=o.pants??'#2d3440',ph=o.phase??0;
  g.save();g.translate(x,y);if(o.ko){g.rotate(-Math.PI/2*face);g.translate(0,-10*s)}g.scale(face*s,s);g.lineCap='round';g.lineJoin='round';
  const duck=o.duck?28:0,hip=-72+duck,sh=-128+duck*1.4,step=Math.sin(ph)*(o.run?26:14);
  // bacaklar
  g.strokeStyle=pants;g.lineWidth=15;
  if(o.kick){g.beginPath();g.moveTo(0,hip);g.lineTo(-12,0);g.stroke();g.beginPath();g.moveTo(0,hip);g.lineTo(62,hip-14);g.stroke()}
  else if(o.dress){g.fillStyle=pants;g.beginPath();g.moveTo(-17,hip-6);g.lineTo(17,hip-6);g.lineTo(24,-34);g.lineTo(-24,-34);g.fill();g.strokeStyle=skin;g.lineWidth=8;g.beginPath();g.moveTo(-8,-34);g.lineTo(-8+step*.4,0);g.moveTo(8,-34);g.lineTo(8-step*.4,0);g.stroke()}
  else{g.beginPath();g.moveTo(0,hip);g.lineTo(step,duck?-6:0);g.stroke();g.beginPath();g.moveTo(0,hip);g.lineTo(-step,duck?-6:0);g.stroke()}
  g.fillStyle='#22201e';if(!o.dress&&!o.kick){g.fillRect(step-6,-6,18,7);g.fillRect(-step-6,-6,18,7)}
  // gövde
  g.fillStyle=shirt;rr(g,-18,sh,36,hip-sh+8,10);g.fill();
  if(o.stripe){g.save();rr(g,-18,sh,36,hip-sh+8,10);g.clip();g.fillStyle=o.stripe;for(let i=-18;i<18;i+=12)g.fillRect(i+3,sh,6,hip-sh+8);g.restore()}
  if(o.bag){g.fillStyle=o.bag;rr(g,-30,hip-26,16,20,4);g.fill();g.strokeStyle=o.bag;g.lineWidth=3;g.beginPath();g.moveTo(-22,hip-26);g.lineTo(8,sh+4);g.stroke()}
  // kollar
  g.strokeStyle=shirt;g.lineWidth=11;
  const arm=(ax,ay,bx,by,cx,cy)=>{g.strokeStyle=shirt;g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.stroke();g.strokeStyle=skin;g.lineWidth=9;g.beginPath();g.moveTo(bx,by);g.lineTo(cx,cy);g.stroke();g.fillStyle=skin;g.beginPath();g.arc(cx,cy,6,0,7);g.fill();g.lineWidth=11};
  if(o.punch)arm(6,sh+10,40,sh+12,72,sh+10);
  else if(o.block){arm(6,sh+10,24,sh+30,26,sh-14);arm(-4,sh+10,14,sh+34,16,sh-10)}
  else if(o.wind)arm(4,sh+10,-20,sh-6,-6,sh-34);
  else if(o.reach)arm(6,sh+10,36,sh+20,62,sh+30);
  else{arm(4,sh+10,-step*.5+2,sh+44,-step*.7+4,sh+70)}
  if(!o.punch&&!o.block)arm(-4,sh+10,step*.5-6,sh+44,step*.7-4,sh+68);
  // baş
  g.fillStyle=skin;g.beginPath();g.arc(2,sh-20,17,0,7);g.fill();
  g.fillStyle=o.hair??'#2b2018';g.beginPath();g.arc(2,sh-24,17,Math.PI*1.05,Math.PI*1.95);g.fill();
  if(o.longHair){g.fillRect(-15,sh-26,9,30)}
  if(o.hat){g.fillStyle=o.hat;g.beginPath();g.ellipse(2,sh-35,22,6,0,0,7);g.fill();rr(g,-11,sh-52,26,17,6);g.fill()}
  if(o.glasses){g.strokeStyle='#1b1b1b';g.lineWidth=2.5;g.beginPath();g.arc(9,sh-21,5,0,7);g.stroke();g.beginPath();g.moveTo(14,sh-21);g.lineTo(19,sh-21);g.stroke()}
  else{g.fillStyle='#1b1b1b';g.beginPath();g.arc(10,sh-21,2.2,0,7);g.fill()}
  if(o.mouth==='o'){g.fillStyle='#5a2a20';g.beginPath();g.arc(12,sh-11,3,0,7);g.fill()}
  g.restore();
}

// ------------------------------------------------------------------ 1. Taraftar kavgası
function fightGame(n){
  const ground=440,P={x:300,hp:100,face:1,cd:0,act:'',t:0,ph:0,hurt:0};
  const E=Array.from({length:n},(_,i)=>({x:i===2?-40:740+i*130,hp:40,face:-1,cd:rnd(.9,1.6),wind:0,hurt:0,ko:false,ph:i,t:0}));
  const pops=[];let time=0;
  const pop=(x,y,s,c='#ffd84a')=>pops.push({x,y,s,c,t:0});
  function strike(range,dmg,kb){
    let hit=false;
    for(const e of E){if(e.ko)continue;const d=(e.x-P.x)*P.face;if(d>0&&d<range){e.hp-=dmg;e.hurt=.25;e.x+=kb*P.face;e.wind=0;e.cd=Math.max(e.cd,.5);hit=true;pop(e.x,ground-150,dmg>10?'GÜM!':'PAT!');if(e.hp<=0){e.ko=true;pop(e.x,ground-190,'NAKAVT','#ff8a5c')}}}
    if(hit)sfx.crunch?.(.8);else sfx.swish?.(.4);
  }
  return {
    get s(){return {P,E,pops,ground,block:!P.act&&this._block}},
    title:'Taraftar kavgası',sub:`Kordon · ${n} Göztepeli`,
    hint:'A / D yürü · J yumruk · K tekme · L savun',
    update(dt,inp){
      time+=dt;P.cd-=dt;P.hurt-=dt;
      const alive=E.filter(e=>!e.ko);
      if(P.act){P.t-=dt;if(P.t<=0)P.act=''}
      const block=inp.down.has('KeyL');
      if(!P.act&&!block){
        const mv=(inp.down.has('KeyD')||inp.down.has('ArrowRight')?1:0)-(inp.down.has('KeyA')||inp.down.has('ArrowLeft')?1:0);
        P.x=clamp(P.x+mv*230*dt,40,920);if(mv)P.ph+=dt*11;
      }
      const near=alive.reduce((a,e)=>!a||Math.abs(e.x-P.x)<Math.abs(a.x-P.x)?e:a,null);
      if(near&&!P.act)P.face=near.x>=P.x?1:-1;
      if(!P.act&&!block&&P.cd<=0){
        if(inp.hit.has('KeyJ')){P.act='punch';P.t=.2;P.cd=.34;strike(82,9,26)}
        else if(inp.hit.has('KeyK')){P.act='kick';P.t=.34;P.cd=.72;strike(104,15,60)}
      }
      for(const e of E){
        e.hurt-=dt;if(e.ko)continue;
        const d=P.x-e.x,ad=Math.abs(d);e.face=d>=0?1:-1;
        if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.t=.2;if(ad<88){const dmg=block&&P.face===-e.face?2:7+n;P.hp-=dmg;P.hurt=.25;P.x=clamp(P.x+e.face*(block?6:22),40,920);pop(P.x,ground-160,block?'SAVUNDU':'AH!',block?'#9fe38a':'#ff8a5c');sfx.crunch?.(.5)}e.cd=rnd(1.1,1.9)-n*.12}continue}
        e.cd-=dt;e.t-=dt;
        const crowd=E.some(o=>o!==e&&!o.ko&&Math.abs(o.x-e.x)<46&&Math.sign(P.x-o.x)===Math.sign(d)&&Math.abs(P.x-o.x)<ad);
        if(ad>70&&!crowd){e.x+=Math.sign(d)*(105+e.ph*12)*dt;e.ph+=dt*9}
        else if(ad<=90&&e.cd<=0){e.wind=.42}
      }
      for(const p of pops)p.t+=dt;while(pops.length&&pops[0].t>.9)pops.shift();
      if(!alive.length)return {win:true,msg:n>1?`${n} kişiyi de kaçırdın! Kordon’da adın konuşulacak.`:'Göztepeli kaçtı. Kordon’da adın konuşulacak.'};
      if(P.hp<=0)return {win:false,msg:'Yere düştün. Arkadaşların seni kenara çekti.'};
    },
    draw(g,map){
      if(!map){
      shoreBackdrop(g,0,ground);
      for(const e of E)person(g,e.x,ground,1.05,{face:e.face,shirt:'#f2c21a',stripe:'#c8232b',pants:'#2b2b2b',hair:'#3a2a1c',ko:e.ko,wind:e.wind>0,punch:e.t>0&&!e.ko,phase:e.ph,mouth:e.hurt>0?'o':''});
      person(g,P.x,ground,1.1,{face:P.face,shirt:'#c8232b',stripe:'#14783c',pants:'#1f2a24',hair:'#1c1410',punch:P.act==='punch',kick:P.act==='kick',block:!P.act&&this._block,phase:P.ph,mouth:P.hurt>0?'o':''});
      }
      for(const e of E)if(!e.ko){const [x,y]=at(map,e.x,ground-172);meter(g,x-34,map?y:ground-205,68,8,e.hp/40,'#e8b21a')}
      meter(g,24,24,300,22,P.hp/100,P.hp>35?'#4fb06a':'#e0563c','SEN · KARŞIYAKA');
      txt(g,`Göztepeli: ${E.filter(e=>!e.ko).length} / ${n}`,936,35,15,'#21332c','right',700);
      for(const p of pops){g.globalAlpha=1-p.t/.9;const [x,y]=at(map,p.x,p.y-p.t*40);txt(g,p.s,x,y,26,p.c,'center',900);g.globalAlpha=1}
    },
    setBlock(b){this._block=b},
    // Tanıtım videosu için otomatik oyuncu: en yakın rakibe yürür, yumruk/tekme atar, gelen darbeyi savar.
    bot(inp){
      inp.down.clear();const a=E.filter(e=>!e.ko);if(!a.length)return;
      if(a.some(o=>o.wind>0&&Math.abs(o.x-P.x)<95)&&Math.random()<.6){inp.down.add('KeyL');return}
      const e=a.reduce((m,o)=>Math.abs(o.x-P.x)<Math.abs(m.x-P.x)?o:m),d=e.x-P.x;
      if(Math.abs(d)>72)inp.down.add(d>0?'KeyD':'KeyA');else if(P.cd<=0)inp.hit.add(Math.random()<.35?'KeyK':'KeyJ');
    }
  };
}

// ------------------------------------------------------------------ 2. Kapkaç kovalamacası
function chaseGame(){
  const ground=450;let gap=18,stam=100,t=0,dist=0,thief=8.2,stun=0,jy=0,vy=0,duck=false,ph=0,spawn=1.2,lastHit='';
  const obs=[];
  const KINDS=[{k:'bank',low:true,w:90,h:46,c:'#7a5536'},{k:'köpek',low:true,w:60,h:40,c:'#b08a5a'},{k:'çöp kutusu',low:true,w:40,h:58,c:'#3e6b4f'},{k:'tabela',low:false,w:70,h:30,c:'#d8a42a'},{k:'dal',low:false,w:110,h:24,c:'#4b7a33'}];
  return {
    get s(){return {gap,dist,obs,jy,duck,stun,ground,sprint:stam>0&&stun<=0}},
    title:'Kapkaç',sub:'Sahil · kadının çantasını kapan kaçıyor',
    hint:'Shift depar (kondisyon) · Boşluk / W zıpla · S eğil',
    update(dt,inp){
      t+=dt;stun-=dt;
      const sprint=(inp.down.has('ShiftLeft')||inp.down.has('ShiftRight'))&&stam>0&&stun<=0;
      stam=clamp(stam+(sprint?-24:20)*dt,0,100);
      const speed=stun>0?3:sprint?11.2:7.2;thief=Math.max(7,8.2-t*.03);
      gap+=(thief-speed)*dt;dist+=speed*dt;ph+=speed*dt*1.6;
      if((inp.hit.has('Space')||inp.hit.has('KeyW')||inp.hit.has('ArrowUp'))&&jy<=0){vy=560;jy=.01;sfx.swish?.(.3)}
      if(jy>0){jy+=vy*dt;vy-=1700*dt;if(jy<=0){jy=0;vy=0}}
      const lift=jy;
      duck=(inp.down.has('KeyS')||inp.down.has('ArrowDown'))&&jy<=0;
      spawn-=dt;if(spawn<=0){obs.push({...pick(KINDS),x:this.deep?W+1300:W+60,hit:false});spawn=rnd(1.1,2.1)}
      for(const o of obs){o.x-=speed*60*dt;
        if(!o.hit&&o.x<250&&o.x+o.w>200){const clear=o.low?lift>o.h-6:duck;if(!clear){o.hit=true;stun=.75;lastHit=o.k;sfx.lose?.(.3)}}}
      while(obs.length&&obs[0].x<-140)obs.shift();
      this._lift=lift;this._obs=obs;this._stam=stam;this._jy=jy;
      if(gap<=1.5)return {win:true,msg:'Kapkaççıyı yakaladın, çanta sahibine döndü. Kadın sana teşekkür etti.'};
      if(gap>=42||t>=45)return {win:false,msg:'Kapkaççı ara sokaklarda kayboldu.'};
    },
    // Otomatik oyuncu: kondisyon yettikçe depar, alçak engelden zıplar, yüksekten eğilir.
    bot(inp){
      inp.down.clear();if((this._stam??100)>30)inp.down.add('ShiftLeft');
      const o=(this._obs||[]).find(o=>!o.hit&&o.x+o.w>200&&o.x<420);
      if(o){if(o.low){if(o.x<300&&!(this._jy>0))inp.hit.add('Space')}else if(o.x<330)inp.down.add('KeyS')}
    },
    draw(g,map){
      if(!map){
      shoreBackdrop(g,dist*60,ground);
      for(const o of obs){g.fillStyle=o.c;
        if(o.low){rr(g,o.x,ground-o.h,o.w,o.h,6);g.fill();if(o.k==='köpek'){g.fillStyle='#8a6a40';g.beginPath();g.arc(o.x+o.w,ground-o.h,12,0,7);g.fill()}}
        else{g.fillStyle='#555';g.fillRect(o.x+o.w/2-3,ground-150,6,150-96);g.fillStyle=o.c;rr(g,o.x,ground-126,o.w,o.h,5);g.fill()}
        if(o.x>W-260)txt(g,o.low?'ZIPLA':'EĞİL',o.x+o.w/2,ground-(o.low?o.h+22:150),13,'#2a2a2a','center',800)}
      const tx=225+clamp(gap,0,42)*16;
      person(g,tx,ground,1,{shirt:'#2a2d33',pants:'#3a3f4a',hair:'#111',run:true,phase:ph*1.05,bag:'#b8323a',hat:'#1a1a1a'});
      person(g,225,ground-(this._lift||0),1.05,{shirt:'#c8232b',stripe:'#14783c',pants:'#24313c',run:true,phase:ph,duck,mouth:'o'});
      }else for(const o of obs)if(!o.hit&&o.x>250&&o.x<900){const [x,y]=map(o.x+o.w/2,ground-(o.low?o.h+45:215));txt(g,o.low?'ZIPLA':'EĞİL',x,y,17,o.low?'#ffe27a':'#8fe0ff','center',900)}
      meter(g,24,24,260,20,stam/100,stam>25?'#4fb06a':'#e0563c','KONDİSYON');
      meter(g,24,52,260,20,1-gap/42,'#e8b21a','MESAFE');
      txt(g,`${Math.max(0,45-t).toFixed(0)} sn`,936,34,20,'#21332c','right',800);
      if(stun>0)txt(g,`Tökezledin: ${lastHit}!`,map?480:225,map?150:ground-200,map?26:18,map?'#ff9a84':'#c0392b','center',800);
    }
  };
}

// ------------------------------------------------------------------ 3. Kalp masajı
function cprGame(){
  let stage=0,t=0,dial='',presses=[],good=0,total=0,cycle=0,count=0,breaths=0,checkT=0,press=0,score=0,mistakes=0,lastPress=0,idle=0,msg='Adam yerde, kıpırdamıyor. Önce omzuna dokunup seslen (E).';
  const STAGES=['bilinç','112','solunum','bası','nefes','ambulans'];
  return {
    get s(){return {step:STAGES[stage],press,checkT,t,breaths}},
    title:'Kalp masajı',sub:'Karşıyaka Çarşısı · yere yığılan adam',
    hint:'Adımları izle: E · 1 1 2 · H · Boşluk ritimle · B',
    update(dt,inp){
      t+=dt;press=Math.max(0,press-dt*5);
      const s=STAGES[stage];
      if(s==='bilinç'){if(inp.hit.has('KeyE')){stage++;msg='“Beyefendi, iyi misiniz?” Tepki yok. Hemen 112’yi ara.';sfx.snap?.(.3)}else if(inp.hit.size)msg='Önce omzuna dokunup seslen (E).'}
      else if(s==='112'){for(const k of inp.hit){const d=k.match(/^(?:Digit|Numpad)(\d)$/);if(d){dial+=d[1];if(!'112'.startsWith(dial)){mistakes++;dial='';msg='Yanlış numara. Acil çağrı: 112.'}else if(dial==='112'){stage++;msg='112 arandı: “Ambulans yolda. Nefes alıp almadığına bakın.”';sfx.coin?.(.25)}}}}
      else if(s==='solunum'){if(inp.down.has('KeyH'))checkT+=dt;if(checkT>=2.5){stage++;msg='Normal nefes yok. Göğsün ortasına bas: dakikada 100–120.';lastPress=t}}
      else if(s==='bası'){
        idle=t-lastPress;
        if(inp.hit.has('Space')){const iv=t-lastPress;lastPress=t;press=1;count++;total++;
          if(iv>=.48&&iv<=.62){good++;msg='Ritim iyi'}else if(iv<.48){msg='Çok hızlı'}else msg='Yavaş kaldın';
          presses.push(iv);if(presses.length>6)presses.shift();sfx.board?.(.25);
          if(count>=30){count=0;stage++;breaths=0;msg='2 kurtarıcı nefes ver: B, B'}}
        if(idle>2.2&&total>0){mistakes+=.5;lastPress=t;msg='Bası kesilmesin!'}
      }
      else if(s==='nefes'){if(inp.hit.has('KeyB')){breaths++;sfx.swish?.(.3);if(breaths>=2){cycle++;if(cycle>=3){stage++;t=0}else{stage=3;lastPress=t;msg=`${cycle+1}. tur: 30 bası`}}}}
      else if(s==='ambulans'){if(t>2.2){score=total?good/total:0;const win=score>=.6&&mistakes<3;return {win,msg:win?`Ambulans geldi. Ritim isabetin %${Math.round(score*100)}. Sağlıkçılar: “Hayatını kurtardınız.”`:`Ambulans geldi ama bası ritmi tutmadı (isabet %${Math.round(score*100)}).`}}}
    },
    draw(g,map){
      if(!map){
      g.fillStyle='#cfc6b4';g.fillRect(0,0,W,H);
      g.strokeStyle='rgba(90,80,60,.18)';for(let x=0;x<W;x+=60){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=0;y<H;y+=60){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
      // yatan adam (üstten)
      const cx=360,cy=290;
      g.fillStyle='#384a6a';rr(g,cx-160,cy-48,250,96,30);g.fill();
      g.fillStyle='#2c3138';g.fillRect(cx+80,cy-40,190,34);g.fillRect(cx+80,cy+6,190,34);
      g.fillStyle='#e2b58f';g.beginPath();g.arc(cx-200,cy,40,0,7);g.fill();g.fillStyle='#bbb';g.beginPath();g.arc(cx-214,cy,36,Math.PI*.6,Math.PI*1.4);g.fill();
      g.strokeStyle='#384a6a';g.lineWidth=22;g.lineCap='round';g.beginPath();g.moveTo(cx-120,cy-48);g.lineTo(cx-40,cy-100);g.moveTo(cx-120,cy+48);g.lineTo(cx-40,cy+100);g.stroke();
      // kurtarıcının elleri
      const sq=press*16;
      g.fillStyle='#c8232b';rr(g,cx-118,cy-150-sq*.2,44,110,14);g.fill();
      g.fillStyle='#e8bf98';g.beginPath();g.ellipse(cx-96,cy-4+sq*.25,30-sq*.4,22-sq*.3,0,0,7);g.fill();g.strokeStyle='#c99a74';g.lineWidth=3;g.stroke();
      }
      // panel
      g.fillStyle='rgba(20,32,28,.86)';rr(g,640,24,296,492,16);g.fill();
      STAGES.slice(0,5).forEach((n,i)=>{const lab=['1 · Seslen (E)','2 · 112’yi ara (1 1 2)','3 · Nefese bak (H basılı)','4 · 30 bası (Boşluk)','5 · 2 nefes (B B)'][i];txt(g,lab,660,58+i*30,14,i<stage?'#9fe38a':i===stage?'#ffd84a':'#c9d1c8','left',i===stage?800:500)});
      txt(g,`Tur ${Math.min(cycle+1,3)} / 3`,660,218,14,'#c9d1c8');
      if(STAGES[stage]==='112')txt(g,'Tuşlanan: '+(dial||'—'),660,246,16,'#fff','left',800);
      if(STAGES[stage]==='solunum')meter(g,660,238,250,16,checkT/2.5,'#6fb5d8','Bak · dinle · hisset');
      if(STAGES[stage]==='bası'||STAGES[stage]==='nefes'){
        txt(g,`Bası ${count} / 30`,660,250,18,'#fff','left',800);
        const avg=presses.length>1?presses.slice(1).reduce((a,b)=>a+b,0)/(presses.length-1):0,bpm=avg?Math.round(60/avg):0;
        txt(g,bpm?`${bpm} / dk`:'— / dk',660,284,30,bpm>=97&&bpm<=125?'#9fe38a':'#ff8a5c','left',900);
        txt(g,'hedef 100–120',800,288,12,'#c9d1c8');
        // metronom
        const beat=((performance.now()/1000)%.545)/.545;g.fillStyle='#ffd84a';g.globalAlpha=1-beat;g.beginPath();g.arc(890,268,10+beat*14,0,7);g.fill();g.globalAlpha=1;
        meter(g,660,316,250,14,total?good/total:0,'#4fb06a','isabet');
      }
      if(STAGES[stage]==='ambulans'){txt(g,'Ambulans geldi!',660,260,22,'#fff','left',900);g.fillStyle=Math.floor(performance.now()/250)%2?'#e0453a':'#3a7be0';g.beginPath();g.arc(880,262,14,0,7);g.fill()}
      wrapTxt(g,msg,660,360,256);
      g.font='500 11px Inter,Arial';g.fillStyle='#aeb8ad';g.textAlign='left';
      ['Gerçek hayatta: 112’yi ara, OED (defibrilatör) iste.','Göğüs kemiğinin ortasına, 5–6 cm derinlikte,','dakikada 100–120 bası. Eğitim almadıysan','nefes vermeden yalnız bası da yapabilirsin.'].forEach((l,i)=>g.fillText(l,660,430+i*18));
    }
  };
}

// ------------------------------------------------------------------ 4. Söğüşçüye yardım
function sogusGame(){
  const CUTS=[{p:'Sol yanak',z:.16,n:2},{p:'Sağ yanak',z:.16,n:2},{p:'Dil',z:.09,n:3},{p:'Gözler',z:.1,n:2},{p:'Beyin',z:.07,n:2}];
  const ORDERS=[['lavas','et','sogan','kimyon','sar'],['lavas','et','domates','sogan','kimyon','sar'],['lavas','et','kimyon','sar'],['lavas','et','sogan','pul','sar']];
  const ING={lavas:'Lavaş',et:'Doğranmış et',sogan:'Doğranmış soğan',domates:'Domates',kimyon:'Kimyon',pul:'Pul biber',sar:'Sar'};
  const KEYS=['lavas','et','sogan','domates','kimyon','pul','sar'];
  let phase='cut',ci=0,hits=0,pos=0,dir=1,zone=rnd(.25,.75),miss=0,flash=0,chop=0,last='',chopT=8,orders=[pick(ORDERS),pick(ORDERS)],oi=0,step=0,built=[],ot=22,msg='Bıçak işarete gelince Boşluk: ince ve tek darbe.';
  const speed=()=>1.1+ci*.12;
  return {
    get s(){return {phase,ci,hits,pos,zone,width:(CUTS[ci]??CUTS.at(-1)).z,flash,chop,last,built,cuts:CUTS.length}},
    title:'Söğüşçüye yardım',sub:'Tandır ustası · çırak bugün işi bırakmış',
    hint:'Boşluk kes · A/D sırayla doğra · 1–7 malzeme',
    update(dt,inp){
      flash=Math.max(0,flash-dt);
      if(phase==='cut'){
        pos+=dir*speed()*dt;if(pos>1){pos=1;dir=-1}if(pos<0){pos=0;dir=1}
        if(inp.hit.has('Space')){const c=CUTS[ci];
          if(Math.abs(pos-zone)<=c.z/2){hits++;flash=.3;sfx.snap?.(.4);msg=`${c.p}: temiz kesim.`;zone=rnd(.15,.85);if(hits>=c.n){ci++;hits=0;if(ci>=CUTS.length){phase='chop';msg='Eti ve soğanı doğra: A ve D’ye sırayla hızlı bas.'}}}
          else{miss++;sfx.lose?.(.3);msg=`${c.p}: bıçak kaydı! (${miss} / 4)`}
          if(miss>=4)return {win:false,msg:'Usta bıçağı elinden aldı: “Kelleyi heba ettin evlat.”'}}
      }else if(phase==='chop'){
        chopT-=dt;
        for(const k of inp.hit)if((k==='KeyA'||k==='KeyD')&&k!==last){last=k;chop+=3.2;sfx.board?.(.2)}
        if(chop>=100){phase='wrap';msg='Fişe bak: malzemeyi sırayla koy (1–7).'}
        else if(chopT<=0)return {win:false,msg:'Doğrama yetişmedi, müşteriler kalkıp gitti.'};
      }else{
        ot-=dt;const order=orders[oi];
        for(const k of inp.hit){const d=k.match(/^(?:Digit|Numpad)([1-7])$/);if(!d)continue;const ing=KEYS[+d[1]-1];
          if(ing===order[step]){built.push(ing);step++;sfx.snap?.(.25);if(step>=order.length){oi++;step=0;built=[];ot=22;sfx.coin?.(.4);msg='Dürüm hazır, müşteri memnun!';if(oi>=orders.length)return {win:true,msg:'Usta omzuna vurdu: “Aferin evlat, yarın da gel.” İki dürüm de tam kıvamında.'}}}
          else{miss++;sfx.lose?.(.3);msg=`Yanlış malzeme: ${ING[ing]} (${miss} / 4)`;if(miss>=4)return {win:false,msg:'Siparişler karıştı, usta işi geri aldı.'}}}
        if(ot<=0)return {win:false,msg:'Müşteri beklemekten sıkılıp gitti.'};
      }
    },
    draw(g,map){
      const ink=map?'#fff3d8':'#3a2a1a';
      if(!map){
      g.fillStyle='#3b2a20';g.fillRect(0,0,W,H);g.fillStyle='#d9d2c4';g.fillRect(0,0,W,90);
      txt(g,'TANDIR · KELLE · SÖĞÜŞ',W/2,45,26,'#8a2b1f','center',900);
      g.fillStyle='#b98a58';rr(g,120,120,560,380,24);g.fill();g.strokeStyle='#9a6f42';g.lineWidth=3;for(let i=0;i<8;i++){g.beginPath();g.moveTo(130,150+i*44);g.lineTo(670,150+i*44);g.stroke()}
      }
      if(phase==='cut'){
        if(!map){
        // stilize haşlanmış baş: bölgeler etiketli (çizgi film tarzı)
        g.fillStyle='#c9a27a';g.beginPath();g.ellipse(400,300,190,120,0,0,7);g.fill();
        g.fillStyle='#b48a62';g.beginPath();g.ellipse(560,300,60,52,0,0,7);g.fill();
        const zones=[['Sol yanak',320,250],['Sağ yanak',320,350],['Dil',540,300],['Gözler',450,300],['Beyin',260,300]];
        zones.forEach(([n,x,y])=>{const i=CUTS.findIndex(c=>c.p===n),done=i<ci,cur=i===ci;g.fillStyle=done?'rgba(120,180,110,.75)':cur?'rgba(255,216,74,.85)':'rgba(255,255,255,.35)';g.beginPath();g.arc(x,y,cur?34:28,0,7);g.fill();txt(g,n,x,y,12,'#3a2a1a','center',800)});
        }
        // kesim çubuğu
        const c=CUTS[ci]??CUTS.at(-1),bx=130,by=470,bw=540;
        g.fillStyle='rgba(0,0,0,.45)';rr(g,bx,by,bw,22,11);g.fill();
        g.fillStyle=flash?'#9fe38a':'#4fb06a';g.fillRect(bx+bw*(zone-c.z/2),by,bw*c.z,22);
        g.fillStyle='#e9eef0';g.fillRect(bx+bw*pos-3,by-14,6,50);g.fillStyle='#5a4030';g.fillRect(bx+bw*pos-5,by-34,10,22);
        txt(g,`${c.p} · ${hits} / ${c.n}`,700,140,18,'#f3e6cf','left',800);
      }else if(phase==='chop'){
        meter(g,140,140,520,24,chop/100,'#e8b21a','DOĞRA');txt(g,`${Math.max(0,chopT).toFixed(1)} sn`,660,180,16,ink,'right',800);
        if(!map){
        for(let i=0;i<Math.floor(chop/4);i++){g.fillStyle=i%3?'#a5643e':'#efe8d6';g.fillRect(200+(i*37)%380,300+(i*53)%140,14,9)}
        const up=last==='KeyA';g.fillStyle='#e9eef0';g.save();g.translate(400,up?220:280);g.rotate(up?-.3:.05);g.fillRect(-90,-8,150,16);g.fillStyle='#4a3020';g.fillRect(60,-9,60,18);g.restore();
        }
      }else{
        const order=orders[oi]??orders.at(-1);
        if(!map){
        g.fillStyle='#f0e3c2';g.beginPath();g.arc(400,320,150,0,7);g.fill();
        built.forEach((b,i)=>{g.fillStyle={et:'#9a5a3a',sogan:'#efe9e0',domates:'#d8432f',kimyon:'#8a6a30',pul:'#b0281c',lavas:'#f0e3c2'}[b]||'#ccc';if(b==='lavas')return;for(let k=0;k<14;k++){g.fillRect(320+((k*41+i*17)%160),260+((k*29+i*23)%120),b==='kimyon'||b==='pul'?4:16,b==='kimyon'||b==='pul'?4:10)}});
        }
        g.fillStyle='#f7f2e6';rr(g,700,120,230,260,10);g.fill();
        txt(g,`Fiş ${oi+1} / 2`,716,146,15,'#8a2b1f','left',900);
        order.forEach((o,i)=>txt(g,(i<step?'✓ ':'· ')+ING[o],716,178+i*26,15,i<step?'#3f8a4a':'#3a2a1a','left',i===step?800:500));
        txt(g,`${Math.max(0,ot).toFixed(0)} sn`,916,146,15,'#3a2a1a','right',800);
        KEYS.forEach((k,i)=>{g.fillStyle='rgba(255,255,255,.9)';rr(g,700+(i%2)*118,396+Math.floor(i/2)*34,112,28,7);g.fill();txt(g,`${i+1} ${ING[k]}`,708+(i%2)*118,410+Math.floor(i/2)*34,12,'#3a2a1a','left',700)});
      }
      if(map){g.fillStyle='rgba(20,28,25,.62)';rr(g,124,88,560,40,12);g.fill()}
      wrapTxt(g,msg,140,108,520,14,ink);
      txt(g,`Hata ${miss} / 4`,936,108,14,map?'#ffb09a':'#8a2b1f','right',800);
    }
  };
}

// ------------------------------------------------------------------ 5. Kayıp çocuk
function lostChildGame(){
  const HATS=[null,'#c8232b','#2c6fb0','#e8b21a'],BAGS=[null,'#e8b21a','#1d1d1d','#c8232b'],SHIRTS=['#6a4c93','#3f8a5a','#d77a3a','#4a6fa5','#b0405a','#7a7a7a'];
  const COLOR={'#c8232b':'kırmızı','#2c6fb0':'mavi','#e8b21a':'sarı','#1d1d1d':'siyah'};
  const target={hat:pick(HATS.slice(1)),bag:pick(BAGS.slice(1)),glasses:Math.random()<.5,shirt:pick(SHIRTS)};
  const people=[];
  for(let i=0;i<12;i++){let p;do{p={hat:pick(HATS),bag:pick(BAGS),glasses:Math.random()<.5,shirt:pick(SHIRTS)}}while(p.hat===target.hat&&p.bag===target.bag&&p.glasses===target.glasses);people.push(p)}
  // Yanıltıcı benzerler: her biri bir ipucunda ayrılır.
  people[2]={...target,hat:pick(HATS.filter(h=>h!==target.hat))};people[5]={...target,bag:pick(BAGS.filter(b=>b!==target.bag))};people[9]={...target,glasses:!target.glasses};
  const ti=[0,3,4,6,7,8,10,11][Math.floor(Math.random()*8)];people[ti]={...target};
  const clues=[`Annemin ${COLOR[target.hat]} bir şapkası var`,`Elinde ${COLOR[target.bag]} bir çanta vardı`,target.glasses?'Gözlük takıyor':'Gözlük takmıyor'];
  let sel=0,t=35,wrong=0,shown=1,msg='Çocuk ağlıyor: “Annemi kaybettim…”';
  return {
    get s(){return {people,sel,wrong,target:ti}},
    title:'Kayıp çocuk',sub:'İskele · annesini arayan çocuk',
    hint:'Ok tuşları seç · Boşluk göster · ya da tıkla',
    update(dt,inp){
      t-=dt;if(t<=0)return {win:false,msg:'Zabıta geldi ve çocuğu iskele görevlisine teslim etti.'};
      shown=Math.min(3,1+Math.floor((35-t)/5));
      if(inp.hit.has('ArrowRight')||inp.hit.has('KeyD'))sel=(sel+1)%12;if(inp.hit.has('ArrowLeft')||inp.hit.has('KeyA'))sel=(sel+11)%12;
      if(inp.hit.has('ArrowDown')||inp.hit.has('KeyS'))sel=(sel+6)%12;if(inp.hit.has('ArrowUp')||inp.hit.has('KeyW'))sel=(sel+6)%12;
      if(inp.mouse.click){const col=Math.floor((inp.mouse.x-60)/140),row=inp.mouse.y>330?1:0;if(col>=0&&col<6&&inp.mouse.y>120){sel=row*6+col;inp.hit.add('Space')}}
      if(inp.hit.has('Space')){
        if(sel===ti)return {win:true,msg:'“Anneee!” Çocuk annesine koştu. Annesi sana sarıldı.'};
        wrong++;sfx.lose?.(.3);msg=`“O değil abi…” (${wrong} / 2)`;if(wrong>=2)return {win:false,msg:'Çocuk iyice korktu; iskele görevlisi anons yaptırdı.'};
      }
    },
    draw(g,map){
      if(!map){
      g.fillStyle='#e8e2d4';g.fillRect(0,0,W,H);g.fillStyle='#cfc6b2';g.fillRect(0,300,W,240);
      people.forEach((p,i)=>{const x=130+(i%6)*140,y=i<6?290:510;
        if(i===sel){g.fillStyle='rgba(255,216,74,.55)';rr(g,x-58,y-210,116,216,14);g.fill()}
        person(g,x,y,.95,{shirt:p.shirt,pants:'#3a3a48',dress:i%2===0,longHair:true,hair:i%3?'#3a2418':'#8a5a2a',hat:p.hat,glasses:p.glasses,bag:p.bag,face:i%2?1:-1})});
      }
      g.fillStyle='rgba(20,32,28,.86)';rr(g,24,16,W-48,92,14);g.fill();
      txt(g,msg,44,40,16,'#ffe9a8','left',700);
      clues.slice(0,shown).forEach((c,i)=>txt(g,'• '+c,44+i*300,76,14,'#fff','left',600));
      txt(g,`${Math.max(0,t).toFixed(0)} sn`,916,40,18,'#fff','right',800);
    }
  };
}

// ------------------------------------------------------------------ 6. Turiste yol tarifi
function touristGame(){
  const POOL=[
    ['How can I get from Alsancak to Karşıyaka?',['By ferry from the pier','There is a bridge across the bay','Only by plane'],0],
    ['Where is the famous clock tower?',['Konak Square','Bostanlı Marina','Karşıyaka Çarşı'],0],
    ['Where is the historic elevator, the Asansör?',['Karataş, by Dario Moreno Street','In the middle of Kordon','Inside Kemeraltı'],0],
    ['What is boyoz?',['A flaky İzmir pastry, often eaten with egg','A kind of fish','A ferry ticket'],0],
    ['What is the Kordon?',['The seaside promenade in Alsancak','A football stadium','A mountain road'],0],
    ['Which sea is this bay part of?',['The Aegean Sea','The Black Sea','The Red Sea'],0],
    ['What is kumru?',['An İzmir sandwich with sausage and cheese','A dessert with honey','A hot drink'],0],
    ['Where is the Kemeraltı bazaar?',['Next to Konak','In Bostanlı','On the ferry'],0],
    ['What number do I call in an emergency in Turkey?',['112','911','999'],0]
  ];
  const qs=[...POOL].sort(()=>Math.random()-.5).slice(0,3).map(([q,a,c])=>{const order=[0,1,2].sort(()=>Math.random()-.5);return {q,a:order.map(i=>a[i]),c:order.indexOf(c)}});
  let qi=0,right=0,t=0,fb='',fbT=0;
  return {
    get s(){return {qi,fb,fbT}},
    title:'Turiste yol tarifi',sub:'Yolunu kaybeden bir turist',
    hint:'1 / 2 / 3 ya da tıkla',
    update(dt,inp){
      t+=dt;fbT-=dt;if(fbT>0)return;if(qi>=qs.length)return {win:right>=2,msg:right>=2?`“Thank you so much!” ${right} / 3 doğru. Turist bahşiş bıraktı.`:`Turist kafası karışık ayrıldı (${right} / 3 doğru).`};
      let a=-1;for(const k of inp.hit){const d=k.match(/^(?:Digit|Numpad)([1-3])$/);if(d)a=+d[1]-1}
      if(inp.mouse.click&&inp.mouse.x>360)for(let i=0;i<3;i++)if(inp.mouse.y>250+i*80&&inp.mouse.y<310+i*80)a=i;
      if(a>=0){const ok=a===qs[qi].c;if(ok){right++;sfx.coin?.(.25)}else sfx.lose?.(.25);fb=ok?'Doğru!':'Yanlış: '+qs[qi].a[qs[qi].c];fbT=1.3;qi++}
    },
    draw(g,map){
      if(!map){
      shoreBackdrop(g,0,520);
      person(g,190,500,1.5,{shirt:'#e86a3a',pants:'#4a5a3a',hat:'#f2e2a0',glasses:true,bag:'#2c6fb0',hair:'#d8b060',skin:'#f0c8a8'});
      }
      const q=qs[Math.min(qi,qs.length-1)];
      g.fillStyle='#fffdf4';rr(g,340,70,580,140,16);g.fill();g.beginPath();g.moveTo(340,150);g.lineTo(300,190);g.lineTo(360,170);g.fill();
      txt(g,`Soru ${Math.min(qi+1,3)} / 3`,364,98,13,'#8a7a5a','left',800);
      g.font='700 20px Inter,Arial';g.fillStyle='#2a2a2a';g.textAlign='left';
      const words=q.q.split(' ');let line='',y=134;for(const w of words){if(g.measureText(line+w).width>530){g.fillText(line,364,y);line='';y+=28}line+=w+' '}g.fillText(line,364,y);
      q.a.forEach((a,i)=>{g.fillStyle='rgba(255,255,255,.92)';rr(g,360,250+i*80,560,60,12);g.fill();txt(g,`${i+1}  ${a}`,384,280+i*80,17,'#24403a','left',700)});
      if(fbT>0){g.fillStyle=fb==='Doğru!'?'rgba(79,176,106,.92)':'rgba(224,86,60,.92)';rr(g,360,210,560,32,8);g.fill();txt(g,fb,640,226,15,'#fff','center',800)}
    }
  };
}

// ------------------------------------------------------------------ 7. Simitçinin tablası
function simitGame(){
  let x=W/2,t=25,caught=0,missed=0,spawn=0;const items=[],gulls=[];let gs=3;
  return {
    get s(){return {x,items,gulls,caught}},
    title:'Simitçinin tablası',sub:'Sahil · rüzgâr simit tablasını devirdi',
    hint:'A / D ya da fare ile sepeti taşı · 14 simit topla',
    // Otomatik oyuncu: yere en yakın simitin altına koşar.
    bot(inp){
      inp.down.clear();const s=(this._items||[]).filter(s=>!s.done&&s.y<450).sort((a,b)=>b.y-a.y)[0];
      if(s&&Math.abs(s.x-this._x)>18)inp.down.add(s.x>this._x?'KeyD':'KeyA');
    },
    update(dt,inp){
      t-=dt;
      const mv=(inp.down.has('KeyD')||inp.down.has('ArrowRight')?1:0)-(inp.down.has('KeyA')||inp.down.has('ArrowLeft')?1:0);
      if(mv)x+=mv*520*dt;else if(inp.mouse.moved)x+=(inp.mouse.x-x)*Math.min(1,dt*14);
      x=clamp(x,60,W-60);
      spawn-=dt;if(spawn<=0){items.push({x:rnd(60,W-60),y:-20,vy:rnd(150,260),r:rnd(0,6)});spawn=rnd(.35,.7)}
      gs-=dt;if(gs<=0){gulls.push({x:Math.random()<.5?-60:W+60,y:rnd(140,330),vx:0});gulls.at(-1).vx=gulls.at(-1).x<0?rnd(220,320):-rnd(220,320);gs=rnd(2,3.5)}
      for(const s of items){s.y+=s.vy*dt;s.r+=dt*3;if(!s.done&&s.y>440&&s.y<470&&Math.abs(s.x-x)<62){s.done=true;caught++;sfx.coin?.(.15)}if(!s.done&&s.y>H){s.done=true;missed++}}
      for(const q of gulls){q.x+=q.vx*dt;for(const s of items)if(!s.done&&Math.hypot(s.x-q.x,s.y-q.y)<34){s.done=true;s.gull=q}}
      this._items=items;this._x=x;
      if(t<=0)return {win:caught>=14,msg:caught>=14?`${caught} simit kurtardın. Simitçi: “Allah razı olsun, bu da senden olsun.”`:`${caught} simit kurtarabildin, martılar bayram etti.`};
    },
    draw(g,map){
      if(!map){
      shoreBackdrop(g,0,520);
      g.fillStyle='#8a5a2a';rr(g,40,330,120,16,4);g.fill();person(g,100,520,1.1,{shirt:'#f2f0ea',pants:'#3a3a3a',mouth:'o',reach:true});
      for(const s of items){if(s.done)continue;g.save();g.translate(s.x,s.y);g.rotate(s.r);g.strokeStyle='#a05a22';g.lineWidth=9;g.beginPath();g.arc(0,0,15,0,7);g.stroke();g.fillStyle='#f3e3b0';for(let i=0;i<6;i++){g.fillRect(Math.cos(i)*15-1,Math.sin(i)*15-1,3,3)}g.restore()}
      for(const q of gulls){g.save();g.translate(q.x,q.y);g.scale(q.vx>0?1:-1,1);g.fillStyle='#f4f4f0';g.beginPath();g.ellipse(0,0,22,9,0,0,7);g.fill();g.strokeStyle='#9aa0a3';g.lineWidth=5;const f=Math.sin(performance.now()/90)*10;g.beginPath();g.moveTo(-6,-2);g.lineTo(-22,-14-f);g.moveTo(4,-2);g.lineTo(18,-16-f);g.stroke();g.fillStyle='#e8b21a';g.fillRect(20,-2,8,3);g.restore()}
      g.fillStyle='#b07a3a';rr(g,x-62,450,124,40,10);g.fill();g.strokeStyle='#8a5a2a';g.lineWidth=3;for(let i=-50;i<60;i+=20){g.beginPath();g.moveTo(x+i,452);g.lineTo(x+i,488);g.stroke()}
      }
      txt(g,`Simit ${caught} / 14`,24,34,20,'#21332c','left',900);txt(g,`${Math.max(0,t).toFixed(0)} sn`,936,34,20,'#21332c','right',900);
    }
  };
}

// ------------------------------------------------------------------ olay tanımları
const mafia={
  title:'Midye mafyası',
  make:()=>mafiaGame({shoreBackdrop,person,txt,rr}),
  reward:win=>win?[]:[{money:-wallet.balance}]
};
const EVENTS={
  ...izmirEvents({txt,rr,shoreBackdrop,person}),
  kavga:{where:'kordon',chance:.10,title:'Taraftar kavgası',call:'Kordon’da Göztepeli bir grup, Karşıyaka formalı bir genci sıkıştırmış!',
    make:()=>{const n=1+Math.floor(Math.random()*3);const g=fightGame(n);g.n=n;return g},
    reward:(win,g)=>win?[{fame:50*2**g.n}]:[{fame:-30}]},
  kapkac:{where:'sahil',chance:.10,title:'Kapkaç!',call:'“İmdat! Çantamı kaptılar!” Bir kadının çantasını kapan genç koşarak kaçıyor.',
    make:chaseGame,reward:win=>win?[{fame:50}]:[]},
  kalp:{where:'carsi',chance:.10,title:'Biri yere yığıldı',call:'Çarşıda yaşlı bir adam birden yere yığıldı. Kimse ne yapacağını bilmiyor!',
    make:cprGame,reward:win=>win?[{fame:200}]:[{fame:-200}]},
  sogus:{where:'sogus',chance:.30,need:()=>fame.value>200,title:'Söğüşçüye yardım',call:'Tandır ustası: “Çırak bugün işi bıraktı, bir el atar mısın? Karşılığını veririm.”',
    make:sogusGame,reward:win=>win?[{money:1000},{fame:100}]:[{fame:-200}]},
  kayip:{where:'iskele',chance:.10,title:'Kayıp çocuk',call:'İskelede küçük bir çocuk ağlıyor: “Annemi kaybettim…”',
    make:lostChildGame,reward:win=>win?[{fame:60}]:[{fame:-10}]},
  turist:{where:'turist',chance:.12,title:'Yolunu kaybeden turist',call:'Elinde harita olan bir turist sana yaklaşıyor: “Excuse me, can you help me?”',
    make:touristGame,reward:win=>win?[{fame:40},{money:50}]:[{fame:-10}]},
  simit:{where:'sahil',chance:.10,title:'Simitçinin tablası',call:'Rüzgâr simitçinin tablasını devirdi, simitler havada! Martılar da geliyor…',
    make:simitGame,reward:win=>win?[{fame:30},{money:40}]:[]}
};

// ------------------------------------------------------------------ yönetici
export function createEvents({stage=null,where,isActive,isHud,release,toast,forced,onWin=()=>{},onOffer=()=>{}}){
  // Ün rozeti (cüzdanın üstünde)
  const badge=document.createElement('div');badge.className='fame';
  (document.getElementById('app') || document.body).appendChild(badge);
  badge.innerHTML='<span class="fame-k">Ün</span><strong></strong><small></small>';
  fame.on((v,d)=>{badge.querySelector('strong').textContent=v.toLocaleString('tr-TR');badge.querySelector('small').textContent=titleOf(v);
    if(!d)return;const f=document.createElement('i');f.className='fame-fly '+(d>0?'plus':'minus');f.textContent=(d>0?'+':'−')+Math.abs(d)+' Ün';badge.appendChild(f);setTimeout(()=>f.remove(),1700)});

  // Çağrı kartı
  const call=document.createElement('div');call.className='olay-call';call.hidden=true;
  call.innerHTML='<small>OLAY</small><strong></strong><p></p><div><button class="olay-go"><kbd>G</kbd> Müdahale et</button><button class="olay-skip"><kbd>X</kbd> Geç</button></div><i></i>';
  document.body.appendChild(call);

  // Oyun penceresi
  const dlg=document.createElement('dialog');dlg.id='olay';dlg.setAttribute('aria-label','Olay');
  dlg.innerHTML='<header><div><small></small><strong></strong></div><button class="olay-x" aria-label="Duraklat">×</button></header><canvas width="960" height="540"></canvas><div class="olay-pad" style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;padding:6px 10px;background:#10221d"><button type="button" data-k="KeyE">E · Seslen</button><button type="button" data-k="Digit1">1</button><button type="button" data-k="Digit2">2</button><button type="button" data-k="Digit3">3</button><button type="button" data-k="Digit4">4</button><button type="button" data-k="Digit5">5</button><button type="button" data-k="Digit6">6</button><button type="button" data-k="Digit7">7</button><button type="button" data-k="KeyH">H · Basılı tut</button><button type="button" data-k="KeyA">◀ A</button><button type="button" data-k="KeyD">D ▶</button><button type="button" data-k="KeyW">▲ W</button><button type="button" data-k="KeyS">▼ S</button><button type="button" data-k="ShiftLeft">Depar</button><button type="button" data-k="Space">Boşluk</button><button type="button" data-k="KeyB">B · Nefes</button><button type="button" data-k="KeyJ">J</button><button type="button" data-k="KeyK">K</button><button type="button" data-k="KeyL">L</button></div><footer><span class="olay-hint"></span></footer><section class="olay-end" hidden><small></small><h2></h2><p></p><ul></ul><button class="olay-ok">Devam · Boşluk</button></section><section class="olay-pause" hidden><h2>Duraklatıldı</h2><p>Boşluk: devam · Esc: vazgeç (kaybetmiş sayılırsın)</p></section>';
  document.body.appendChild(dlg);
  const cv=dlg.querySelector('canvas'),g=cv.getContext('2d'),endBox=dlg.querySelector('.olay-end'),pauseBox=dlg.querySelector('.olay-pause');
  dlg.querySelectorAll('.olay-pad button').forEach(b=>{
    b.style.cssText='border:0;border-radius:7px;padding:6px 11px;background:#23463c;color:#f5f2e6;font:700 12px system-ui;cursor:pointer;user-select:none;touch-action:manipulation';
    const k=b.dataset.k;
    b.addEventListener('pointerdown',e=>{e.preventDefault();inp.hit.add(k);inp.down.add(k)});
    b.addEventListener('pointerup',()=>inp.down.delete(k));
    b.addEventListener('pointercancel',()=>inp.down.delete(k));
    b.addEventListener('pointerleave',()=>inp.down.delete(k));
  });

  // Test paneli: sahne araçlarındaki ⚡ düğmesiyle her olay yer/şans beklemeden başlatılır.
  {
    const btn=document.createElement('button');btn.className='icon-button olay-test-btn';btn.type='button';btn.textContent='⚡';
    btn.title='Olayları test et';btn.setAttribute('aria-label','Olayları test et');btn.setAttribute('aria-expanded','false');
    const panel=document.createElement('div');panel.className='olay-test';panel.hidden=true;
    panel.innerHTML='<p>Olayı hemen başlat (test)</p>';
    const list=[...Object.entries(EVENTS),['mafya',mafia]];
    for(const [id,e] of list){
      const b=document.createElement('button');b.type='button';b.textContent=e.title;
      b.onclick=ev2=>{ev2.stopPropagation();closePanel();if(!dlg.open)begin(id,e)};
      panel.appendChild(b);
    }
    const closePanel=()=>{panel.hidden=true;btn.setAttribute('aria-expanded','false')};
    btn.onclick=e=>{e.stopPropagation();if(!panel.hidden){closePanel();return}
      const r=btn.getBoundingClientRect();panel.style.top=(r.bottom+8)+'px';panel.style.right=Math.max(8,innerWidth-r.right)+'px';
      panel.hidden=false;btn.setAttribute('aria-expanded','true')};
    panel.addEventListener('click',e=>e.stopPropagation());
    document.addEventListener('click',closePanel);
    const tools=document.querySelector('.scene-tools');
    (tools||document.body).insertBefore(btn,tools?.querySelector('#sound-toggle')||null);
    document.body.appendChild(panel);
  }

  let autopilot=false; // tanıtım videosunda mini oyunları kendisi oynar
  let pending=null,callT=0,clock=0,cool=20,game=null,ev=null,raf=0,last=0,paused=false,ended=false,sogusArmed=true,forceId=forced;
  const CHECK=35,CALL_TIME=16;
  // Tuş takımında her olay yalnız kendi tuşlarını gösterir; dokunarak oynananlarda takım gizlenir.
  const PAD={kavga:'KeyA KeyD KeyJ KeyK KeyL',kapkac:'ShiftLeft Space KeyS',kalp:'KeyE Digit1 Digit2 KeyH Space KeyB',sogus:'Space KeyA KeyD Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7',simit:'KeyA KeyD'};
  let view=null,hudK=1; // view: açık 3B sahne (olay3b.js); yoksa eski 2B çizim
  const inp={down:new Set(),hit:new Set(),mouse:{x:0,y:0,click:false,moved:false}};

  function offer(id){
    if(pending||game||!EVENTS[id])return;
    pending=id;callT=CALL_TIME;const e=EVENTS[id];
    call.querySelector('strong').textContent=e.title;call.querySelector('p').textContent=e.call;call.hidden=false;
    onOffer(id);
    sfx.snap?.(.5);
  }
  function dismiss(){pending=null;call.hidden=true;cool=25}
  function begin(id=pending,definition=EVENTS[id]){
    if(!id)return;dismiss();ev={id,...definition};game=ev.make();paused=false;ended=false;
    dlg.querySelector('header small').textContent=game.sub;dlg.querySelector('header strong').textContent=game.title;dlg.querySelector('.olay-hint').textContent=game.hint+'  ·  Esc duraklat';
    pauseBox.querySelector('p').textContent=id==='mafya'?'Boşluk ile devam et. Esc ile vazgeçersen cüzdanın sıfırlanır.':'Boşluk ile devam et, Esc ile vazgeç (kaybetmiş sayılırsın).';
    const pad=dlg.querySelector('.olay-pad'),keys=(PAD[id]||'').split(' ');for(const b of pad.children)b.hidden=!keys.includes(b.dataset.k);pad.hidden=!PAD[id];
    endBox.hidden=true;pauseBox.hidden=true;inp.down.clear();inp.hit.clear();inp.mouse.click=false;inp.mouse.moved=false;
    view=stage?.open(id,game)||null;dlg.classList.toggle('uc',!!view);
    release();dlg.showModal();sizeHud();last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
  }
  function finish(res){
    ended=true;
    const lines=ev.reward(res.win,game);
    const ul=endBox.querySelector('ul');ul.innerHTML='';
    for(const r of lines){const li=document.createElement('li');
      if(r.fame){fame.add(r.fame,ev.title);li.textContent=(r.fame>0?'+':'−')+Math.abs(r.fame)+' Ün';li.className=r.fame>0?'plus':'minus'}
      if(r.money){wallet.add(r.money,ev.title);li.textContent=(r.money>0?'+':'−')+tl(Math.abs(r.money));li.className=r.money>0?'plus':'minus'}
      ul.appendChild(li)}
    if(ev.id==='mafya'){
      if(!res.win&&lines[0].money===0)ul.innerHTML='';
      const status=document.createElement('li');
      status.textContent=res.win?'Para ve Ün değişmedi':'Cüzdan '+tl(wallet.balance);
      ul.appendChild(status);
    }else if(!lines.length){const li=document.createElement('li');li.textContent='Ün değişmedi';ul.appendChild(li)}
    endBox.querySelector('small').textContent=ev.title.toLocaleUpperCase('tr');
    endBox.querySelector('h2').textContent=res.win?'Başardın!':'Olmadı…';
    endBox.querySelector('p').textContent=res.msg+'  Ünün: '+fame.value.toLocaleString('tr-TR')+' · '+titleOf(fame.value);
    endBox.hidden=false;endBox.querySelector('.olay-ok').focus({preventScroll:true});
    if(res.win){sfx.coin?.();onWin(ev.id);}else sfx.lose?.();
  }
  function closeView(){view?.close();view=null;onScene=false;dlg.classList.remove('uc')}
  // 3B'de yazı katmanı ekran çözünürlüğünde çizilir; oyun koordinatları hep 960×540 kalır.
  function sizeHud(){
    const r=cv.getBoundingClientRect();hudK=view?Math.max(1,Math.min(2,r.width/W*Math.min(devicePixelRatio,1.5))):1;
    const w=Math.round(W*hudK),h=Math.round(H*hudK);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    g.setTransform(hudK,0,0,hudK,0,0);
  }
  window.addEventListener('resize',()=>{if(dlg.open)sizeHud()});
  function close(){cancelAnimationFrame(raf);closeView();game=null;ev=null;dlg.close();cool=40;release()}
  function drawTileFrame(ctx){
    ctx.save();
    ctx.strokeStyle='rgba(20,100,88,.85)';ctx.lineWidth=8;ctx.strokeRect(4,4,W-8,H-8);
    ctx.strokeStyle='rgba(244,196,78,.78)';ctx.lineWidth=2;ctx.strokeRect(10,10,W-20,H-20);
    for(const [cx,cy] of [[14,14],[W-14,14],[14,H-14],[W-14,H-14]]){
      ctx.fillStyle='#f4c44e';ctx.beginPath();ctx.arc(cx,cy,5,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function loop(now){
    if(!dlg.open)return;
    const dt=Math.min(.05,(now-last)/1000);last=now;
    if(view&&!view.ready){
      g.clearRect(0,0,W,H);onScene=true;txt(g,'Sahne hazırlanıyor…',W/2,H/2,24,'#fff','center',800);onScene=false;
      inp.hit.clear();inp.mouse.click=false;raf=requestAnimationFrame(loop);return;
    }
    if(view&&inp.mouse.click)Object.assign(inp.mouse,view.pick?.(inp.mouse.x,inp.mouse.y));
    if(!paused&&!ended&&game){if(autopilot)game.bot?.(inp,dt);game.setBlock?.(inp.down.has('KeyL'));const r=game.update(dt,inp);if(r)finish(r)}
    if(game){
      g.clearRect(0,0,W,H);
      if(view)try{view.frame(paused?0:dt,ended)}catch(e){console.warn('3B olay sahnesi durdu, 2B çizime geçildi:',e);closeView();sizeHud()}
      if(view){onScene=true;if(!ended)game.draw(g,view.map);onScene=false}
      else{game.draw(g);drawTileFrame(g)}
    }
    inp.hit.clear();inp.mouse.click=false;
    raf=requestAnimationFrame(loop);
  }
  const point=e=>{const r=cv.getBoundingClientRect();inp.mouse.x=(e.clientX-r.left)/r.width*W;inp.mouse.y=(e.clientY-r.top)/r.height*H};
  cv.addEventListener('pointermove',e=>{point(e);inp.mouse.moved=true});
  cv.addEventListener('pointerdown',e=>{point(e);inp.mouse.click=true});
  dlg.querySelector('.olay-ok').onclick=close;
  dlg.querySelector('.olay-x').onclick=()=>{if(ended)close();else{paused=!paused;pauseBox.hidden=!paused}};
  dlg.addEventListener('cancel',e=>e.preventDefault());
  call.querySelector('.olay-go').onclick=()=>begin();
  call.querySelector('.olay-skip').onclick=dismiss;
  window.addEventListener('keydown',e=>{
    if(dlg.open){
      e.stopImmediatePropagation();if(e.code!=='Tab')e.preventDefault();
      if(ended){if(!e.repeat&&['Space','Enter','Escape'].includes(e.code))close();return}
      if(e.code==='Escape'&&!e.repeat){if(paused){paused=false;pauseBox.hidden=true;finish({win:false,msg:'Olaydan vazgeçtin.'})}else{paused=true;pauseBox.hidden=false}return}
      if(paused){if(e.code==='Space'&&!e.repeat){paused=false;pauseBox.hidden=true}return}
      if(!e.repeat)inp.hit.add(e.code);inp.down.add(e.code);return;
    }
    if(pending&&isActive()&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
      if(e.code==='KeyG'){e.preventDefault();e.stopImmediatePropagation();begin()}
      else if(e.code==='KeyX'){e.preventDefault();e.stopImmediatePropagation();dismiss()}
    }
  },true);
  window.addEventListener('keyup',e=>inp.down.delete(e.code),true);
  window.addEventListener('blur',()=>{inp.down.clear();if(game&&!ended){paused=true;pauseBox.hidden=false}});

  return {
    get busy(){return dlg.open},
    set autopilot(v){autopilot=!!v;if(!v)inp.down.clear()},
    startMafia(){if(!game)begin('mafya',mafia)},
    // Ödül/ceza uygulamadan sessizce kapat (tanıtım videosu kesitleri için).
    abort(){if(dlg.open){cancelAnimationFrame(raf);closeView();game=null;ev=null;dlg.close();release()}},
    force(id){if(EVENTS[id])begin(id)},
    offer,
    update(dt){
      badge.hidden=!isHud();
      const active=isActive();
      call.hidden=!pending||!active;
      if(!active)return;
      if(forceId){const id=forceId;forceId=null;if(EVENTS[id]){offer(id);return}}
      if(pending){callT-=dt;call.querySelector('i').style.transform=`scaleX(${Math.max(0,callT/CALL_TIME)})`;if(callT<=0){dismiss();toast('Olay geçti. Bir dahaki sefere…')}return}
      const here=where();
      // Söğüşçü: tezgâha her yaklaşışta bir kez zar atılır.
      if(here.sogus){if(sogusArmed){sogusArmed=false;if(EVENTS.sogus.need()&&Math.random()<EVENTS.sogus.chance){offer('sogus');return}}}else sogusArmed=true;
      cool-=dt;if(cool>0)return;
      clock+=dt;if(clock<CHECK)return;clock=0;
      const ids=Object.keys(EVENTS).filter(id=>id!=='sogus'&&here[EVENTS[id].where]&&(!EVENTS[id].need||EVENTS[id].need())).sort(()=>Math.random()-.5);
      for(const id of ids)if(Math.random()<EVENTS[id].chance){offer(id);return}
    }
  };
}
