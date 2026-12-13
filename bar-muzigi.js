import {AX,AZ,MARKET} from './alsancak.js';
import {rockLevel} from './izgu.js';
import {gameAudio} from './ses.js';

// Sefer seslerinin açtığı bağlamı kullan. İlk yaklaşmada yükle, çıkınca döngüyü durdur.
export function createRockMusic(button){
  let ctx,gain,source,pending,buffer,tail,previous=0,target=0,muted=false;
  function show(){
    button.setAttribute('aria-pressed',String(!muted));
    button.textContent=muted?'Rock müziğini aç':'Rock müziğini kapat';
  }
  function play(){
    if(!buffer||!target||source)return;
    source=ctx.createBufferSource();
    source.buffer=buffer;source.loop=true;source.connect(gain);source.start();
    gain.gain.setTargetAtTime(target,ctx.currentTime,.22);
  }
  function setLevel(level){
    if(level===target)return;
    target=level;
    if(!level){
      if(!source)return;
      gain.gain.setTargetAtTime(0,ctx.currentTime,.085);
      tail=setTimeout(()=>{
        source?.stop();source?.disconnect();source=null;
      },550);
      return;
    }
    clearTimeout(tail);
    if(!ctx){
      ctx=gameAudio();
      if(!ctx){target=0;return}
      gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination);
    }
    if(!pending){
      pending=fetch('./models/assets/izgu-rock.mp3').then(r=>{
        if(!r.ok)throw Error(r.statusText);
        return r.arrayBuffer();
      }).then(data=>ctx.decodeAudioData(data)).then(track=>{
        buffer=track;play();
      }).catch(error=>{
        console.warn('Rock parçası yüklenemedi',error);muted=true;pending=null;target=0;show();
      });
    }
    if(source)gain.gain.setTargetAtTime(level,ctx.currentTime,.16);
    else play();
  }
  function refresh(){setLevel(muted||document.hidden?0:previous)}
  button.addEventListener('click',()=>{
    muted=!muted;
    if(!muted&&ctx?.state==='suspended')ctx.resume();
    show();refresh();
  });
  document.addEventListener('visibilitychange',refresh);
  show();
  return function update(x,z,active,night){
    const volume=active?rockLevel(x-AX,z-AZ-MARKET)*(night ? .32 : .22):0;
    previous=Math.round(volume*1000)/1000;
    refresh();
  };
}
