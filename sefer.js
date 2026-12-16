import {IZGU,onIzgu} from './izgu.js';
import {wallet,tl} from './cuzdan.js';
import {createSailing,createMetro,FARE,LANES} from './korfez.js';
import {AX,AZ,MARKET,quay} from './alsancak.js';
import {sfx} from './ses.js';
import {PORTS,LINES} from './iskeleler.js';
import {fame} from './olaylar.js';

export function terminal(x,z){
  if(Math.hypot(x-30,z-42)<11||Math.hypot(x-38,z-58)<10)return 'vapur';
  if(Math.hypot(x-76.2,z+572.7)<10)return 'metro';
  if(Math.abs(x-AX)<11&&z>=AZ-49&&z<AZ+6)return 'donus';
  for(const key of ['pasaport','konak']){
    const g=PORTS[key].gate;
    if(g&&Math.hypot(x-g[0],z-g[1])<9)return key;
  }
  return null;
}
export function createTransit({world,camera,player,reducedMotion,active,release,arrive,pose,toast}){
  const sail=createSailing(world,camera,reducedMotion),rail=createMetro(world,camera,reducedMotion);
  const overlay=document.createElement('div');
  overlay.id='sefer';
  overlay.innerHTML=`
    <button id="board-ride" hidden></button>
    <dialog aria-label="Bilet al">
      <div class="ticket-top"><span>İZMİR &nbsp; / &nbsp; KÖRFEZ</span><button aria-label="Kapat">×</button></div>
      <h2></h2><p></p><div class="dest" role="group" aria-label="Varış iskelesi"></div><div class="fare"><span>Tek yön</span><strong>${tl(FARE)}</strong></div>
      <button id="passenger"></button><button id="captain">Dümeni al · Kayalardan kaç</button>
      <small></small>
    </dialog>
    <section id="voyage" hidden>
      <div class="trip-card"><strong></strong><span></span><progress max="1"></progress></div>
      <div class="helm"><button aria-label="Sola kır">◀</button><div><strong></strong><span>A / D · Şerit değiştir</span></div><button aria-label="Sağa kır">▶</button></div>
      <div class="gull-deck" hidden style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center;background:rgba(18,32,28,.86);padding:8px 12px;border-radius:12px;color:#f5f2e6;font-size:12px">
        <button id="buy-tea" type="button" style="padding:5px 9px;border-radius:8px;background:#2f6a4f;color:#fff;font-weight:600">☕ Çay 20 ₺</button>
        <button id="buy-gevrek" type="button" style="padding:5px 9px;border-radius:8px;background:#8a5a2f;color:#fff;font-weight:600">🥯 Gevrek 20 ₺</button>
        <button id="throw-gevrek" type="button" hidden style="padding:5px 10px;border-radius:8px;background:#d8a42a;color:#1d241f;font-weight:700">Martıya at (Boşluk)</button>
        <span id="gull-score" style="font-weight:700;color:#ffd34d"></span>
      </div>
      <div class="trip-actions"><button id="pause-ride">Duraklat</button><button id="skip-ride">Yolculuğu geç</button></div>
    </section>`;
  document.body.append(overlay);
  const el=s=>overlay.querySelector(s);
  const pubButton=document.getElementById('izgu-walk');
  const board=el('#board-ride'),guide=document.getElementById('als-place'),ticket=el('dialog'),trip=el('#voyage');
  const passenger=el('#passenger'),captain=el('#captain'),skip=el('#skip-ride'),pause=el('#pause-ride');
  const gullDeck=el('.gull-deck'),buyTea=el('#buy-tea'),buyGevrek=el('#buy-gevrek'),throwGevrek=el('#throw-gevrek'),gullScore=el('#gull-score');
  let port=null,ride=null,walking=[],manual=false,paused=false,previousHits=0,dest='alsancak',arrival='alsancak';
  let gevrekLeft=0,gullCatches=0,gullCombo=0;
  function updateGullUI(){
    const onDeck=ride===sail&&!manual;
    gullDeck.hidden=!onDeck;
    if(!onDeck)return;
    throwGevrek.hidden=gevrekLeft<=0;
    throwGevrek.textContent=`🥯 Martıya at (${gevrekLeft}) · Boşluk`;
    gullScore.textContent=gullCatches?`Martı: ${gullCatches}`+(gullCombo>1?` (×${gullCombo} kombo)`:''):'Büfeden çay/gevrek al';
  }
  function tossGevrek(){
    if(ride!==sail||manual||paused||gevrekLeft<=0)return;
    if(sail.throwCrumb()){gevrekLeft--;sfx.swish?.(.25);updateGullUI();}
  }
  buyTea.onclick=()=>{
    if(!wallet.spend(20,'Vapur çayı')){toast('Çay için 20 ₺ gerekiyor.');return}
    sfx.coin?.(.3);fame.add(2,'Vapur çayı');toast('İnce belli bardakta sıcak çay! (+2 Ün)');
  };
  buyGevrek.onclick=()=>{
    if(!wallet.spend(20,'Vapur gevreği')){toast('Gevrek için 20 ₺ gerekiyor.');return}
    sfx.coin?.(.3);gevrekLeft+=10;updateGullUI();toast('10 parça gevrek aldın! Boşluk ile martılara at.');
  };
  throwGevrek.onclick=tossGevrek;
  const here=()=>terminal(player.x,player.z);
  // Alsancak rehber kartı yalnızca iskele ve çarşı çevresinde; Pasaport ve Konak normal arayüzü kullanır.
  const far=()=>player.z>AZ-80&&player.x>AX-420;
  const from=()=>port==='donus'?'alsancak':port;
  const destBox=el('.dest');
  destBox.innerHTML=LINES.map(k=>'<button type="button" data-port="'+k+'">'+PORTS[k].name+'</button>').join('');
  function title(){
    const train=port==='metro';
    el('dialog h2').textContent=train?'Alaybey → Alsancak':port==='vapur'?'Karşıyaka → '+PORTS[dest].name:PORTS[from()].name+' → Karşıyaka';
    for(const b of destBox.children)b.classList.toggle('on',b.dataset.port===dest);
  }
  destBox.onclick=e=>{const k=e.target.closest('button')?.dataset.port;if(k){dest=k;title()}};
  function open(){
    if(!active()||ride||ticket.open||!here())return;
    walking=[];port=here();release();
    const train=port==='metro',back=!train&&port!=='vapur',ok=wallet.can(FARE);
    destBox.hidden=port!=='vapur';title();
    el('dialog p').textContent=train?'İZBAN ile tünelden geç. Kısa kıyı sahnesinden sonra Alsancak İskelesi’nde in.':
      'Yolcu olarak körfezi izle veya dümeni al. Kayalara çarpmak vapuru yavaşlatır. Ek ücret yok.';
    passenger.textContent=train?'İZBAN’a bin':'Yolcu olarak bin';
    captain.hidden=train;
    passenger.disabled=captain.disabled=!ok&&!back;
    el('dialog small').textContent='Cüzdan '+tl(wallet.balance)+(ok?'':back?' · Dönüş biletiyle bakiye eksiye düşecek.':' · Bilet için bakiye yetersiz.');
    board.hidden=true;ticket.showModal();
  }
  function toggle(){
    paused=!paused;pause.textContent=paused?'Devam et':'Duraklat';
  }
  function start(pilot){
    if(!ticket.open||ride||port!==here())return;
    const train=port==='metro',back=!train&&port!=='vapur';
    const reason=train?'Alaybey İZBAN':'Vapur bileti';
    arrival=train?'alsancak':back?'karsiyaka':dest;
    // Karşıyaka–Alsancak dışındaki hatlar iskeleler.js'deki yanaşma noktalarını kullanır.
    const other=back?from():dest;
    const leg=train||other==='alsancak'?null:back?[PORTS[other].dock,PORTS.karsiyaka.dock]:[PORTS.karsiyaka.dock,PORTS[other].dock];
    if(!wallet.spend(FARE,reason)){
      if(!back)return;
      // Son biletiyle gelen yolcu karşı kıyıda mahsur kalmasın.
      wallet.add(-FARE,reason);
    }
    ride=train?rail:sail;manual=pilot;paused=false;previousHits=0;
    gevrekLeft=0;gullCatches=0;gullCombo=0;
    ticket.close();release();sfx.depart(train);
    document.body.classList.add('at-sea');trip.hidden=false;
    el('.trip-card strong').textContent=el('dialog h2').textContent;
    el('.helm').hidden=!pilot;skip.hidden=pilot;
    pause.textContent='Duraklat';
    updateGullUI();
    ride.begin(back,manual,leg);updateRide(0);
  }
  function finish(score=''){
    if(!ride)return;
    const back=arrival==='karsiyaka';
    const bonus=gullCatches?Math.min(60,gullCatches*3):0;
    if(bonus){fame.add(bonus,'Vapurda martı besleme');score+=` Martılarla +${bonus} Ün.`;}
    ride.stop();ride=null;trip.hidden=true;gullDeck.hidden=true;
    document.body.classList.remove('at-sea');
    arrive(back,arrival);release();
    document.body.classList.toggle('in-als',far());
    toast(PORTS[arrival].name+' İskelesi’ne geldin.'+score);
  }
  function updateRide(dt){
    if(!ride||paused)return;
    const {p,passed,hits,lane,impact,next,gullCaught}=ride.move(dt);
    if(gullCaught){
      gullCatches+=gullCaught;gullCombo+=gullCaught;
      sfx.gull?.();
      updateGullUI();
    }
    el('progress').value=p;
    el('.trip-card span').textContent=manual?(passed-hits)+' / 8 temiz geçiş':ride===rail?
      p<.49?'Yer altı · Alaybey':p<.83?'Körfez manzarası':'İskeleye varış':'Yolcu güvertesi · '+Math.floor(p*100)+'%';
    if(manual){
      const blocked=next?.lanes;
      const hint=blocked?.includes(lane)?LANES.find(n=>!blocked.includes(n)&&Math.abs(lane-n)===1)??LANES.find(n=>!blocked.includes(n)):lane;
      el('.helm strong').textContent=impact?'Kayaya çarptın!':!next?'İskeleye yaklaşıyoruz':hint===lane?'Rota açık':hint<lane?'← Sola kır':'Sağa kır →';
      if(hits>previousHits){previousHits=hits;sfx.board()}
    }
    if(p>=1)finish(manual?' '+(passed-hits)+'/8 temiz geçiş.':'');
  }
  // İskele ve çarşı arasında isteğe bağlı rehberli yürüyüş.
  function walk(toPub=false){
    if(!far()||ride||ticket.open)return;
    if(walking.length){walking=[];release();return}
    const x=player.x-AX,z=player.z-AZ;
    const inBars=onIzgu(x,z-MARKET),atMarket=z>=MARKET-7;
    const path=inBars?[[IZGU,z],[IZGU,MARKET]]:atMarket?[[x,MARKET]]:[[0,z],[0,MARKET]];
    if(toPub)path.push([IZGU,MARKET],[IZGU,MARKET+34]);
    else if(atMarket)path.push([0,MARKET],[0,-27]);
    else path.push([-380,MARKET]);
    walking=path.map(([x,z])=>quay(x,z));
    release();
  }
  function guideStep(dt){
    if(!walking.length)return false;
    const [x,z]=walking[0],dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz);
    if(d<.04){walking.shift();return true}
    const f=Math.min(1,dt*7.5/d);
    const a=player.x+dx*f,b=player.z+dz*f;
    if(!world.canWalk(a,b)){
      walking=[];toast('Yolun ortasına çıkıp yürüyüşü yeniden başlatabilirsin.');return false;
    }
    pose(a,b,Math.atan2(-dx,-dz),dt);
    return true;
  }
  function update(){
    if(ride)return;
    if(document.body.classList.contains('in-als')!==far())document.body.classList.toggle('in-als',far());
    const enabled=active()&&!ticket.open;
    const id=enabled&&here();
    board.hidden=!id;
    if(id&&board.dataset.port!==id){board.dataset.port=id;board.textContent='V  ·  '+(id==='metro'?'Alsancak’a İZBAN':id==='vapur'?'Vapur seferleri':'Karşıyaka vapuru')+'  ·  '+tl(FARE);}
    if(far()){
      const z=player.z-AZ;
      const inBars=onIzgu(player.x-AX,z-MARKET);
      pubButton.hidden=inBars||walking.length>0;
      const label=inBars?'Muzaffer İzgü Sk.':z<0?'Vapur İskelesi':z<55?'Kordon':z<MARKET-7?'Enver Dündar Başar Sk.':'Kıbrıs Şehitleri Cd.';
      const button=walking.length?'Yürüyüşü durdur':z>=MARKET-7?'İskeleye yürü':'Çarşıya yürü';
      if(guide.querySelector('h2').textContent!==label)guide.querySelector('h2').textContent=label;
      if(guide.querySelector('button').textContent!==button)guide.querySelector('button').textContent=button;
    }
  }
  board.onclick=open;guide.querySelector('#als-walk').onclick=()=>walk();
  pubButton.onclick=()=>walk(true);
  el('.ticket-top button').onclick=()=>ticket.close();
  ticket.onclose=release;passenger.onclick=()=>start(false);captain.onclick=()=>start(true);
  pause.onclick=toggle;skip.onclick=()=>{if(!manual)finish()};
  const steer=d=>{if(ride&&manual&&!paused)sail.steer(d)};
  el('.helm button:first-child').onclick=()=>steer(-1);
  el('.helm button:last-child').onclick=()=>steer(1);
  window.addEventListener('blur',()=>{if(ride&&!paused)toggle()});
  window.addEventListener('keydown',e=>{
    if(ticket.open){e.stopImmediatePropagation();return}
    if(ride){
      e.stopImmediatePropagation();
      if(e.code==='Tab'||e.ctrlKey||e.metaKey)return;
      e.preventDefault();if(e.repeat)return;
      if(e.code==='Space'&&ride===sail&&!manual&&gevrekLeft>0&&!paused){tossGevrek();return}
      if(e.code==='Escape'||e.code==='Space')toggle();
      if(['KeyA','ArrowLeft'].includes(e.code))steer(-1);
      if(['KeyD','ArrowRight'].includes(e.code))steer(1);
      if(e.code==='Enter'&&e.target.matches?.('button'))e.target.click();
      return;
    }
    if(e.code==='KeyV'&&!e.repeat&&here()&&active()){
      e.preventDefault();e.stopImmediatePropagation();open();
    }
    if(/^(Key[WASD]|Arrow)/.test(e.code))walking=[];
  },true);
  return {update,open,updateRide,guideStep,stopWalk(){walking=[]},get busy(){return !!ride},get far(){return far()}};
}
