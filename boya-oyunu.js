import {stand,steps,newJob,specialCustomer} from './boyaci.js';
import {shoes,loadShoe,paintShoe} from './ayakkabi.js';
import {wallet,tl} from './cuzdan.js';
import {fame} from './olaylar.js';
import {sfx} from './ses.js';

export function createShine({isActive,player,release,reducedMotion}){
  const prompt=document.createElement('button');
  prompt.hidden=true;prompt.id='shine-prompt';
  prompt.innerHTML='<kbd>Boşluk</kbd> Boyacı sehpasına otur';
  const panel=document.createElement('dialog');
  panel.id='shine';panel.setAttribute('aria-label','İskele ayakkabı boyacısı');
  panel.innerHTML=`
    <header><span>İSKELE <b>✦</b> BOYACI</span><span class="shine-money"></span><button class="shine-close" aria-label="Duraklat veya kalk">×</button></header>
    <main>
      <div class="shine-steps">${steps.map(([,tool],i)=>'<span><b>0'+(i+1)+'</b> '+tool+'</span>').join('')}</div>
      <div class="shine-photo"><canvas width="1296" height="666"></canvas></div>
      <section class="shine-console">
        <small class="shine-label"></small>
        <h2 aria-live="polite"></h2>
        <p></p>
        <div class="shine-play" hidden>
          <div class="shine-track"><div></div><i></i></div>
          <div class="shine-keys">${['A','S','D','X'].map(k=>'<button data-key="'+k+'">'+k+'</button>').join('')}</div>
        </div>
        <div class="shine-actions"><button class="shine-main"></button><button class="shine-leave"></button></div>
      </section>
    </main>`;
  document.body.append(prompt,panel);
  const el=s=>panel.querySelector(s);
  const canvas=el('canvas'),track=el('.shine-track'),cursor=el('.shine-track i');
  const play=el('.shine-play'),primary=el('.shine-main'),leave=el('.shine-leave');
  const label=el('.shine-label'),title=el('h2'),info=el('p');
  const keys=[...panel.querySelectorAll('[data-key]')];
  let special=false;
  function setSpecial(value){
    special=value;
    el('[data-key="X"]').hidden=!special;
    el('.shine-steps span').lastChild.textContent=special?' 👅 Dil':' '+steps[0][1];
  }
  let state='off',shoe=null,job=null,bag=[],request=0,start=0,stroke=-1;
  function nearby(){
    return Math.hypot(player.x-stand.x,player.z-stand.z)<4.95&&isActive();
  }
  function view(next,caption,heading,body,action='',exit='Kalk'){
    state=next;panel.dataset.state=state;
    label.textContent=caption;title.textContent=heading;info.textContent=body;
    el('.shine-money').textContent='Cüzdan  '+tl(wallet.balance);
    const playing=next==='beat'||next==='feedback';
    play.hidden=!playing;el('.shine-actions').hidden=playing;
    primary.textContent=action;primary.hidden=!action;leave.textContent=exit;
    [...el('.shine-steps').children].forEach((item,i)=>{
      item.className=job&&job.hits>=(i+1)*3?'done':job&&job.stage===i?'now':'';
    });
    if(!playing)(action?primary:leave).focus({preventScroll:true});
  }
  function draw(age=500){
    if(shoe)paintShoe(canvas,shoe,job?.hits||0,stroke,age,reducedMotion,special);
  }
  async function customer(){
    const token=++request;
    job=shoe=null;stroke=-1;setSpecial(false);
    canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    view('load','İSKELE','Müşteri geliyor…','');
    if(!bag.length)bag=shoes.map((_,i)=>i);
    const index=bag.splice(Math.floor(Math.random()*bag.length),1)[0];
    try{
      const loaded=await loadShoe(index);
      if(token!==request)return;
      setSpecial(specialCustomer(fame.value));
      shoe=loaded;draw();
      if(special){
        view('ready','DOMİNANT KADIN · '+shoe.name,'“Yalayarak temizleyeceksin seni zavallı!”',
          'Altın alanda ilk harfe, hemen ardından X’e bas (AX, SX, DX). Başarıda +2.000 ₺ ve Ünün 1 olur. Üç hatada veya işi yarım bırakırsan cüzdanın sıfırlanır.',
          'Kabul et · Boşluk','Reddet');
        return;
      }
      view('ready',shoe.name,'Ayakkabıyı parlat','Çizgi altın alana girince yanan tuşa bas. Her aşamada 3 isabet gerek. Kazanç 1d6 × 10 ₺. Üç hatada 1d6 × 50 ₺ tazminat. Bakiye eksiye düşebilir.','Başla · Boşluk');
    }catch(error){
      if(token!==request)return;
      console.warn('Ayakkabı yüklenemedi',error);
      view('error','İSKELE','Fotoğraf açılamadı','Cüzdanın değişmedi.','Başka müşteri');
    }
  }
  function open(){
    if(panel.open||!nearby())return;
    release();prompt.hidden=true;panel.showModal();customer();
  }
  function close(){
    request++;panel.close();state='off';job=shoe=null;release();
  }
  function lightKey(){
    for(const button of keys){
      const on=button.dataset.key===job.key;
      button.classList.toggle('lit',on);button.setAttribute('aria-pressed',on);
    }
  }
  function beat(){
    job.restartBeat();
    stroke=-1;draw();
    track.className='shine-track';cursor.style.left='0%';
    lightKey();
    view('beat','Aşama '+(job.stage+1)+' / 5   ·   Hata '+job.misses+' / 3',special&&job.stage===0?'👅 Tozları temizle':steps[job.stage][0],
      (job.hits%3+1)+'. vuruş   ·   '+(special?job.pattern.match(/../g):job.pattern.split('')).join(' → ')+'   ·   Altın alanda '+job.key+' tuşuna bas');
    start=performance.now();
  }
  function finish(){
    if(state!=='feedback'&&state!=='pause')return;
    state='settling';
    const result=job.result||job.finish();
    if(result.special){
      const reason='Dominant Kadın';
      if(result.win){
        fame.add(1-fame.value,reason);
        wallet.add(2000,reason);
        sfx.coin();
      }else{
        wallet.add(-wallet.balance,reason);
        sfx.lose();
      }
      draw();
      view('result',reason,result.win?'İş tamamlandı!':'Cüzdanın sıfırlandı.',
        (result.win?'+2.000 ₺   ·   ':'')+'Ün '+fame.value+'   ·   Bakiye '+tl(wallet.balance),'Sıradaki müşteri');
      return;
    }
    const {die,amount}=result,win=amount>0;
    wallet.add(amount,win?'Ayakkabı boyası':'Boya tazminatı');
    if(win)sfx.coin();else sfx.lose();
    draw();
    view('result',win?'İŞ TAMAMLANDI':'TAZMİNAT',win?'Ayna gibi oldu!':'Müşterinin pantolonuna boya sıçrattın!',
      'Zar '+die+' × '+(win?'10':'50')+' ₺   ·   '+(win?'+':'−')+tl(Math.abs(amount))+'   ·   Bakiye '+tl(wallet.balance),'Sıradaki müşteri');
  }
  function hit(key){
    if(state!=='beat')return;
    const now=performance.now(),progress=(now-start)/job.period,stage=job.stage;
    const right=key===job.key,late=progress>job.limit,second=job.waitingX;
    const ok=job.press(key,progress);
    if(ok&&job.waitingX){
      lightKey();
      cursor.style.left=100*progress+'%';
      info.textContent=key+'X   ·   Hemen X’e bas!';
      return;
    }
    state='feedback';panel.dataset.state=state;
    stroke=ok?stage:-1;start=now;
    track.classList.add(ok?'good':'bad');
    if(!second)cursor.style.left=Math.min(100,100*progress)+'%';
    label.textContent='Aşama '+(stage+1)+' / 5   ·   Hata '+job.misses+' / 3';
    info.textContent=ok?(job.hits%3?'Tam zamanında!':'Aşama tamamlandı!'):
      !key||late?'Geç kaldın!':!right?'Yanlış tuş!':'Çok erken!';
    if(ok)sfx.brush(stage);else sfx.lose(.4);
    if(job.result)finish();
  }
  function pause(){
    if(state!=='beat'&&state!=='feedback')return;
    stroke=-1;draw();
    view('pause','MOLA','İş henüz bitmedi',special?'Yarım bırakırsan cüzdanın sıfırlanır.':'Yarım bırakırsan 1d6 × 50 ₺ tazminat ödersin.','Devam et',special?'Bırak ve cüzdanı sıfırla':'Bırak ve tazminat öde');
  }
  function proceed(){
    if(state==='ready'){job=newJob(Math.random,special);beat()}
    else if(state==='pause')beat();
    else if(state==='result'||state==='error')customer();
  }
  function back(){
    if(state==='pause')beat();
    else if(state==='beat'||state==='feedback')pause();
    else close();
  }
  prompt.onclick=open;primary.onclick=proceed;
  leave.onclick=()=>state==='pause'?finish():close();
  el('.shine-close').onclick=back;
  panel.addEventListener('cancel',e=>{e.preventDefault();back()});
  for(const button of keys)button.onclick=()=>hit(button.dataset.key);
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey){if(panel.open)e.stopImmediatePropagation();return}
    if(!panel.open){
      if(e.code!=='Space'||e.repeat||!nearby()||e.target.closest?.('input,select,textarea,button:not(#shine-prompt)'))return;
      e.preventDefault();e.stopImmediatePropagation();open();return;
    }
    if(e.code==='Tab')return;
    e.stopImmediatePropagation();
    if(['Space','Enter'].includes(e.code)&&e.target.matches('button')&&play.hidden){
      if(e.repeat)e.preventDefault();
      return;
    }
    e.preventDefault();
    if(e.repeat)return;
    if(e.code==='Escape')back();
    else if(e.code==='Space'||e.code==='Enter')proceed();
    else if(/^Key[ASD]$/.test(e.code)||(special&&e.code==='KeyX'))hit(e.code[3]);
  },true);
  window.addEventListener('blur',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  return {
    get busy(){return panel.open},
    update(now){
      if(!panel.open){
        const show=nearby();
        if(prompt.hidden===show)prompt.hidden=!show;
        return;
      }
      if(state==='beat'){
        const fraction=Math.max(0,(now-start)/job.period);
        if(job.waitingX){
          if(fraction>job.limit)hit(null);
          return;
        }
        cursor.style.left=(fraction*100)+'%';
        track.classList.toggle('inside',fraction>=.38&&fraction<=.66);
        if(fraction>.66)hit(null);
      }else if(state==='feedback'){
        draw(now-start);
        if(now-start>=(stroke>=0&&job.hits%3===0?790:490))beat();
      }
    }
  };
}
