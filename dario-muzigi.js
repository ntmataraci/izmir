import {gameAudio} from './ses.js';

// Dario Moreno Sokağı'nda “Hatıralar Hayal Oldu” çalar (sokağa yaklaştıkça yükselir).
// Kayıt telifli olduğu için projeyle gelmez: kendi dosyanı şu adla koy →
export const SONG='./models/assets/hatiralar-hayal-oldu.mp3';

export function createStreetSong(button,toast){
  let ctx,gain,source,pending,buffer,tail,target=0,previous=0,muted=false,missing=false,told=false;
  function show(){
    button.setAttribute('aria-pressed',String(!muted&&!missing));
    button.textContent=missing?'Şarkı dosyası yok (models/assets/hatiralar-hayal-oldu.mp3)':muted?'Dario Moreno şarkısını aç':'Dario Moreno şarkısını kapat';
  }
  function play(){
    if(!buffer||!target||source)return;
    source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(gain);source.start();
    gain.gain.setTargetAtTime(target,ctx.currentTime,.3);
  }
  function setLevel(level){
    if(level===target)return;
    target=level;
    if(!level){
      if(!source)return;
      gain.gain.setTargetAtTime(0,ctx.currentTime,.12);
      tail=setTimeout(()=>{source?.stop();source?.disconnect();source=null},700);
      return;
    }
    clearTimeout(tail);
    if(missing){
      if(!told){told=true;toast?.('Dario Moreno Sokağı: şarkıyı duymak için models/assets/hatiralar-hayal-oldu.mp3 dosyasını ekle.')}
      return;
    }
    if(!ctx){
      ctx=gameAudio();if(!ctx){target=0;return}
      gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination);
    }
    if(!pending){
      pending=fetch(SONG).then(r=>{if(!r.ok)throw Error(r.status+' '+r.statusText);return r.arrayBuffer()})
        .then(data=>ctx.decodeAudioData(data)).then(track=>{buffer=track;play()})
        .catch(error=>{console.info('Dario Moreno şarkısı yüklenemedi:',error.message);missing=true;target=0;show();setLevel(level)});
    }
    if(source)gain.gain.setTargetAtTime(level,ctx.currentTime,.2);else play();
  }
  function refresh(){setLevel(muted||document.hidden?0:previous)}
  button.addEventListener('click',()=>{
    if(missing)return;
    muted=!muted;if(!muted&&ctx?.state==='suspended')ctx.resume();show();refresh();
  });
  document.addEventListener('visibilitychange',refresh);
  show();
  return function update(level){
    previous=Math.round(level*.42*1000)/1000;
    refresh();
  };
}
