import {wallet,tl} from './cuzdan.js';
import {gameAudio} from './ses.js';

// Taksi: yürüyerek gidilemeyen bölgelere (önce Tarihi Asansör) ve iskelelere götürür.
// Ücret taksimetre gibi: açılış 50 ₺ + kuş uçuşu metre başına 0,06 ₺ (yol uzunluğu payı dahil).
const OPEN=50,PER_M=.06;
export function fareFor(d){return Math.max(60,Math.round((OPEN+d*PER_M)/5)*5)}

export function createTaxi({spots,stops,getPlayer,isActive,release,go,toast}){
  const root=document.createElement('div');root.id='taksi';
  root.innerHTML=`
    <button id="taxi-call" type="button" hidden><span class="taxi-sign">TAKSİ</span> Taksiyle git <kbd>J</kbd></button>
    <dialog aria-label="Taksi çağır">
      <div class="taxi-top"><span>İZMİR TAKSİ · 7/24</span><button class="taxi-close" aria-label="Kapat">×</button></div>
      <h2>Nereye gidelim?</h2>
      <p>Yürüyerek ulaşılamayan semtlere ve iskelelere taksiyle git. Ücret cüzdandan düşer.</p>
      <div class="taxi-list"></div>
      <small></small>
    </dialog>
    <section class="taxi-ride" hidden>
      <div class="taxi-card"><span class="taxi-sign">TAKSİ</span><strong></strong><em></em>
        <div class="taxi-meter"><span>TAKSİMETRE</span><b>0 ₺</b></div><i><u></u></i></div>
    </section>`;
  document.body.append(root);
  const $=s=>root.querySelector(s);
  const call=$('#taxi-call'),dialog=$('dialog'),list=$('.taxi-list'),ride=$('.taxi-ride');
  let trip=null;
  const here=()=>{const p=getPlayer();return [p.x,p.z]};
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const spotPos=s=>[stops[s.stop].position[0],stops[s.stop].position[2]];
  function open(){
    if(trip||dialog.open||!isActive())return;
    release();
    const p=here(),bal=wallet.balance;
    list.innerHTML='';
    for(const s of spots){
      const d=dist(p,spotPos(s)),fare=fareFor(d),there=d<70;
      const b=document.createElement('button');b.type='button';
      b.innerHTML=`<span><strong>${s.name}</strong><small>${s.sub}</small></span><b>${there?'Buradasın':tl(fare)}</b>`;
      b.disabled=there||!wallet.can(fare);
      if(s.only)b.classList.add('only');
      b.onclick=()=>start(s,fare,d);
      list.append(b);
    }
    $('dialog>small').textContent='Cüzdan '+tl(bal);
    dialog.showModal();
  }
  function start(s,fare,d){
    if(!wallet.spend(fare,'Taksi · '+s.name)){toast('Taksi için bakiye yetersiz.');return}
    dialog.close();
    trip={s,fare,t:0,dur:Math.min(4.2,2.2+d/2500)};
    $('.taxi-card strong').textContent=s.name;
    $('.taxi-card em').textContent=s.sub;
    ride.hidden=false;document.body.classList.add('in-taxi');
    honk();
  }
  function honk(){
    const ac=gameAudio();if(!ac)return;
    for(const [f,d] of [[392,0],[392,.22]]){
      const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=f;
      const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=1400;
      g.gain.setValueAtTime(0,ac.currentTime+d);g.gain.linearRampToValueAtTime(.05,ac.currentTime+d+.01);g.gain.setValueAtTime(.05,ac.currentTime+d+.14);g.gain.linearRampToValueAtTime(0,ac.currentTime+d+.17);
      o.connect(l).connect(g).connect(ac.destination);o.start(ac.currentTime+d);o.stop(ac.currentTime+d+.2);
    }
  }
  function finish(){
    const s=trip.s,fare=trip.fare;trip=null;
    ride.hidden=true;document.body.classList.remove('in-taxi');
    go(s.stop);
    toast(s.name+' · taksi ücreti '+tl(fare)+'.'+(s.note?' '+s.note:''));
  }
  function update(dt){
    if(trip){
      trip.t+=dt;const k=Math.min(1,trip.t/trip.dur);
      $('.taxi-meter b').textContent=tl(Math.round(trip.fare*Math.min(1,k*1.05)));
      $('.taxi-card u').style.width=(k*100)+'%';
      if(k>=1)finish();
      return;
    }
    call.hidden=!isActive();
  }
  call.onclick=open;
  $('.taxi-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',release);
  ride.addEventListener('click',()=>{if(trip)trip.t=trip.dur});
  window.addEventListener('keydown',e=>{
    if(dialog.open||trip){if(e.code==='Escape'&&dialog.open)return;if(trip){e.preventDefault();e.stopImmediatePropagation()}return}
    if(e.code==='KeyJ'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&isActive()){e.preventDefault();e.stopImmediatePropagation();open()}
  },true);
  return {update,open,get busy(){return !!trip||dialog.open}};
}
