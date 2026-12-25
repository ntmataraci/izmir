import {wallet,tl} from './cuzdan.js';
import {sfx} from './ses.js';
import {fame} from './olaylar.js';
import {discountedPrice,fameDiscount} from './profil.js';
import {FISH,PRICE} from './balik.js';

const key=id=>'bostanli-kayik:'+id;
export function ownedName(id){
  try{return localStorage.getItem(key(id))||''}catch{return ''}
}
export function buyBoat(boat,name){
  const price=discountedPrice(boat.price,fame.value);
  if(ownedName(boat.id)||!wallet.can(price))return false;
  try{localStorage.setItem(key(boat.id),name)}catch{return false}
  return wallet.spend(price,'Kayık · '+name);
}

export function facingBoat(boats,player,yaw){
  let best=null,score=Infinity;
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw);
  for(const boat of boats){
    const d=Math.hypot(player.x-boat.px,player.z-boat.pz);
    if(boat.canoe){if(d<10)return boat;continue}
    if(d>5.5)continue;
    const x=boat.x-player.x,z=boat.z-player.z;
    const cos=(dx*x+dz*z)/Math.hypot(x,z);
    if(cos<.89)continue;
    const cost=(1-cos)*60+d;
    if(cost<score){score=cost;best=boat}
  }
  return best;
}

function paintName(boat,name){
  const map=boat.sign.material.map,g=map.image.getContext('2d');
  g.fillStyle='#144e43';g.fillRect(0,0,512,96);
  g.strokeStyle='#fac77a';g.lineWidth=5;g.strokeRect(5,5,502,86);
  g.fillStyle='#fff5d8';g.fillText(name,256,51,476);map.needsUpdate=true;
}

export function boatShop({boats,player,getYaw,active,release,board,getFishing=()=>null}){
  for(const b of boats){
    const saved=ownedName(b.id);
    if(saved)paintName(b,saved);
  }
  const hint=document.createElement('button'),dlg=document.createElement('dialog');
  hint.id='boat-hint';hint.hidden=true;dlg.id='boat-shop';
  dlg.setAttribute('aria-labelledby','boat-title');
  dlg.innerHTML=`<small>BOSTANLI  /  BALIKÇI RIHTIMI</small>
    <h2 id="boat-title"></h2><p></p>
    <label>Kayığın adı<input maxlength="16" autocomplete="off" spellcheck="false"></label>
    <div><span>Cüzdan</span><b></b></div>
    <div><span>Satış fiyatı</span><strong></strong></div>
    <output aria-live="polite"></output>
    <button type="button" class="boat-board" hidden>Kayığa bin</button>
    <div id="fish-board" style="margin-top:10px;padding-top:10px;border-top:1px solid #d7d2c2;font-size:12px"></div>
    <footer><button type="button">Kapat</button><button type="button">Satın al</button></footer>`;
  document.body.append(hint,dlg);
  const el=q=>dlg.querySelector(q);
  const input=el('input'),action=el('footer button:last-child'),status=el('output');
  let selected=null,lastHint='';
  const target=()=>active()?facingBoat(boats,player,getYaw()):null;
  function show(boat){
    const saved=ownedName(boat.id);
    const price=discountedPrice(boat.price,fame.value);
    const disc=fameDiscount(fame.value);
    el('h2').textContent=saved||boat.name;
    el('p').textContent=boat.type+'  ·  '+boat.len.toFixed(1).replace('.',',')+' m  ·  Bostanlı'+(disc?` · %${Math.round(disc*100)} ün indirimi`:'');
    input.value=saved||boat.name;
    el('b').textContent=tl(wallet.balance);
    el('strong').textContent=saved?'Sana ait':tl(price);
    el('.boat-board').hidden=!saved;
    action.textContent=saved?'Adı kaydet':'Satın al';
    action.disabled=!saved&&!wallet.can(price);
    status.textContent=saved?'Kayığın bu rıhtımda bağlı.':action.disabled?
      'Bakiye yetersiz. '+tl(price-wallet.balance)+' daha gerekiyor.':
      'Satın aldıktan sonra '+tl(wallet.balance-price)+' kalacak.';
    renderFishBoard();
  }
  function renderFishBoard(){
    const box=el('#fish-board'),f=getFishing();
    if(!box||!f){return}
    const log=f.fishLog||{},gear=f.gear||{};
    const items=[
      {id:'line',name:'Sağlam Misina',desc:'Gerilim %35 yavaş artar',price:300},
      {id:'bucket',name:'Geniş Livar',desc:'Bölge +%18, satış +%15',price:400},
      {id:'finder',name:'Balık Bulucu',desc:'Açık suda sürü halkası',price:600}
    ];
    let html='<strong>🎣 Ekipman & Körfez Balık Defteri</strong><div style="display:grid;gap:4px;margin:6px 0 8px">';
    for(const it of items){
      const own=!!gear[it.id];
      html+=`<div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><span><b>${it.name}</b> · <small>${it.desc}</small></span><button type="button" data-gear="${it.id}" data-price="${it.price}" style="padding:3px 8px;border-radius:6px;background:${own?'#6d8575':'#284f3e'};color:#fff;font-weight:700" ${own?'disabled':''}>${own?'Alındı':tl(it.price)}</button></div>`;
    }
    html+='</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:3px 10px">';
    for(const [k,info] of Object.entries(FISH)){
      const r=log[k];
      html+=`<span>${r?'✅':'⬜'} ${info.name} (${tl(PRICE[k])}): <b>${r?`${r.maxLen} cm · ${r.maxKg.toFixed(2)} kg`:'—'}</b></span>`;
    }
    html+='</div>';
    box.innerHTML=html;
    box.querySelectorAll('button[data-gear]').forEach(b=>b.onclick=()=>{
      const it=items.find(x=>x.id===b.dataset.gear);
      if(it&&f.buyGear(it.id,it.price,it.name))renderFishBoard();
    });
  }
  function open(){
    const boat=target();
    if(!boat||dlg.open)return;
    if(boat.canoe){hint.hidden=true;board(boat);return}
    selected=boat;release();hint.hidden=true;show(boat);dlg.showModal();
    el('footer button').focus();
  }
  hint.onclick=open;
  el('.boat-board').onclick=()=>{
    if(!selected||!ownedName(selected.id))return;
    const boat=selected;
    dlg.close();board(boat);
  };
  el('footer button').onclick=()=>dlg.close();
  dlg.onclose=()=>{selected=null;lastHint='';release()};
  action.onclick=()=>{
    if(!selected||!dlg.open)return;
    const name=input.value.trim();
    if(!name){status.textContent='Bir kayık adı yaz.';return}
    const saved=ownedName(selected.id);
    if(saved){
      try{localStorage.setItem(key(selected.id),name)}catch{status.textContent='Ad kaydedilemedi.';return}
    }else if(!buyBoat(selected,name)){
      show(selected);status.textContent='Satın alma tamamlanamadı. Bakiye ve tarayıcı depolamasını kontrol et.';return;
    }else sfx.coin();
    paintName(selected,name);show(selected);
    status.textContent=saved?'Kayığın adı güncellendi.':'Kayık artık senin. '+tl(selected.price)+' ödendi.';
  };
  window.addEventListener('keydown',e=>{
    if(dlg.open){
      e.stopImmediatePropagation();
      if(e.code==='Escape'){e.preventDefault();dlg.close()}
      return;
    }
    if(e.code==='KeyU'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&target()){
      e.preventDefault();e.stopImmediatePropagation();open();
    }
  },true);
  return {
    get busy(){return dlg.open},
    update(){
      const boat=target();
      hint.hidden=!boat;
      if(!boat||boat.id===lastHint)return;
      lastHint=boat.id;
      if(boat.canoe){hint.textContent='U  ·  Kanoyla balık avı  ·  Ücretsiz';return}
      const saved=ownedName(boat.id);
      const price=discountedPrice(boat.price,fame.value);
      hint.textContent=saved?'U  ·  Kayığım  ·  '+saved:'U  ·  '+boat.name+'  ·  Satın al  '+tl(price);
    }
  };
}
