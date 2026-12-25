import {createCanoe} from './kano.js';
import {createSailing} from './kayik-seyir.js';
import {boatShop} from './kayik-satis.js';
import {createRockMusic} from './bar-muzigi.js';
import {createTransit} from './sefer.js';
import {PORTS} from './iskeleler.js';
import {AX,AZ,quayShore} from './alsancak.js';
import {createShine} from './boya-oyunu.js';
import * as T from './vendor/three.module.min.js';
import {createWorld} from './world.js';
import {STOPS,TOUR,BAZAAR_TOUR,FOOD_TOUR,CAMI_TOUR,ALAYBEY_TOUR,SCHOOL_TOUR,CROSSING_TOUR,NEIGHBORHOOD,closestStop,KARSIYAKA_STOPS} from './route.js';
import {KORDON} from './data/kordon_osm.js';
import {loadCharacters} from './karakter.js';
import {createSnowFight} from './kar-topu.js';
import {createLens} from './objektif.js';
import {createVisuals} from './gorsel.js';
import {createRentals} from './bisiklet.js';
import {createBalloonGame} from './balon.js';
import {createRadar} from './radar.js';
import {createHome} from './ev.js';
import {createPerf} from './performans.js';
import {createChunks} from './parcalar.js';
import {createFurniture} from './esyalar.js';
import {createPlayerAvatar} from './oyuncu-karakter.js';
import {createCoklu} from './coklu.js';
import {createCollisions} from './carpisma.js';
import {createGoogleMapController,streetViewUrl,googleMapsUrl} from './googlemap.js';
import {createInteraction} from './etkilesim.js';
import {createFishing} from './balik.js';
import {createFreeThrow} from './basket.js';
import {createWalletUI} from './cuzdan.js';
import {createMusselStall} from './midye.js';
import {createLiftRide} from './asansor-binis.js';
import {createTaxi} from './taksi.js';
import {createStreetSong} from './dario-muzigi.js';
import {KARATAS} from './data/asansor_osm.js';
import {BOSTANLI} from './data/bostanli_osm.js';
import {createEvents} from './olaylar.js';
import {createAmbience} from './ortam-sesi.js';
import {createTrailer} from './tanitim.js';
import {createProfile} from './profil.js';
import {createPhone} from './telefon.js';
import {createPetInteraction} from './hayvanlar.js';
import {createKidsMatch} from './cocuklar.js';
import {createBookstoreNotes} from './kitabevi.js';
import {createCultureActivities} from './oyun-kultur.js';
import {createPhotoMode} from './fotograf.js';
import {fame} from './olaylar.js';
import {createEventStage} from './olay3b.js';
import {sfx} from './ses.js';
import {registerKeyHandler} from './girdi.js';
let ambience=null,seaRough=.4,trailerDrive=null; // trailerDrive: tanıtımda kayığın gaz/dümeni // ortam sesi ve havadan gelen deniz dalgalılığı

const $=id=>document.getElementById(id);
const app=$('app'),container=$('world');
const updateRock=createRockMusic($('rock-toggle'));
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=matchMedia('(pointer: coarse)').matches;
const keys=new Set();
let world,renderer,camera,characters=null,gmap=null,visuals=null,rentals=null,avatar=null,collide=null,profile=null,phone=null,coklu=null;
let visited=new Set();
let perf=null,chunks=null,esya=null,evim=null,radar=null,balloon=null,sailing=null,shop=null,transit=null,lens=null,inter=null,fishing=null,hoops=null,karTopu=null,shine=null,walletUI=null,stall=null,lift=null,taxi=null,events=null,eventStage=null,pets=null,kidsMatch=null,bookNotes=null,culture=null,photoMode=null;
const updateSong=createStreetSong($('dario-toggle'),(...a)=>toast(...a));
let mode='overview',currentStop=0,hasStarted=false,lightIndex=0;
// glance: koşarken ya da sürerken kameranın karakter yönünden (yaw) sapması. Karakter düz gider, yalnız bakış döner.
let glance=0,going=false,seenYaw=Math.PI;
let yaw=Math.PI,pitch=0,elapsed=0,walkingDistance=0;
let tour=null,transition=null,lastTime=0,lastUI=0,pointer=null,toastTimer;
const player=new T.Vector3().fromArray(STOPS[0].position);
const EYE=1.65;
const ORBIT_HOME={theta:.62,phi:.9,radius:620,target:[-110,0,-80]};
const orbit={theta:ORBIT_HOME.theta,phi:ORBIT_HOME.phi,radius:ORBIT_HOME.radius,target:new T.Vector3().fromArray(ORBIT_HOME.target)};
const joy={x:0,y:0,pointerId:null};
const lookTarget=new T.Vector3(),projected=new T.Vector3();

function icon(id,name){$(id).querySelector('use').setAttribute('href','#i-'+name)}
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),3800)}
function showError(error){
  console.error('3D scene unavailable:',error);
  $('loading').hidden=true;$('error').hidden=false;
  const stop=hasStarted?currentStop+1:Number(new URLSearchParams(location.search).get('durak'));
  if(stop>=1&&stop<=KARSIYAKA_STOPS)$('photo-fallback').href='./macera.html?durak='+stop;
  if(renderer)renderer.setAnimationLoop(null);
}

// Ters-Z derinlik, logaritmik derinliğin kapattığı erken derinlik elemesini geri getirir (büyük hız farkı).
// Desteklenmeyen ekran kartında ve dokunmatik cihazda eskisi gibi logaritmik derinlik kullanılır.
function depthMode(){
  const gl=document.createElement('canvas').getContext('webgl2');
  const ok=!coarse&&!!gl?.getExtension('EXT_clip_control')&&!!gl.getExtension('EXT_color_buffer_float')&&!new URLSearchParams(location.search).has('logz');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return ok?{reverseDepthBuffer:true}:{logarithmicDepthBuffer:true};
}
// three r170: setReversed clipControl'ü bayrak değişmeden önceki değere göre ayarlıyor ve gölge geçişi
// ters-Z bilmiyor. İkisi de burada düzeltilir; vendor dosyası olduğu gibi kalır.
function fixReverseDepth(r){
  if(!r.capabilities.reverseDepthBuffer)return;
  const gl=r.getContext(),ext=gl.getExtension('EXT_clip_control'),d=r.state.buffers.depth,set=d.setReversed;
  d.setReversed=on=>{
    set.call(d,on);
    ext.clipControlEXT(ext.LOWER_LEFT_EXT,on?ext.ZERO_TO_ONE_EXT:ext.NEGATIVE_ONE_TO_ONE_EXT);
    d.setClear(.5);d.setClear(1);
  };
  d.setReversed(true);
  const shadow=r.shadowMap,render=shadow.render;
  shadow.render=(...a)=>{
    if(!shadow.enabled||(!shadow.autoUpdate&&!shadow.needsUpdate)||!a[0].length)return;
    d.setReversed(false);render.apply(shadow,a);d.setReversed(true);
  };
}
try{
  renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance',...depthMode()});
  fixReverseDepth(renderer);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=!coarse;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  container.appendChild(renderer.domElement);
  camera=new T.PerspectiveCamera(coarse?62:56,innerWidth/innerHeight,.2,7000);
  lens=createLens(renderer,camera,coarse);
  world=createWorld({lowPower:coarse,maxAnisotropy:Math.min(8,renderer.capabilities.getMaxAnisotropy()),keepClear:STOPS.map(s=>[s.position[0],s.position[2]])});
  if(lens)lens.sky=world.look.sky;
  visuals=createVisuals({renderer,world,lowPower:coarse});
  // Kare hızı düşünce çözünürlüğü kendiliğinden düşür (F3: performans paneli)
  // Dünya parçaları: uzaktakiler çizilmez, uzağa ışınlanınca kısa yükleme perdesi
  chunks=createChunks({scene:world.scene,renderer,coarse});
  perf=createPerf({lens,renderer,coarse,chunks,stats:()=>visuals?.stats?.frame});
  profile=createProfile({toast});
  visited=profile.visited;
  setup();
  const beach=STOPS.find(s=>s.id==='sahil');
  const canoe=createCanoe(world,beach.position);
  if(canoe)world.boats.push(canoe);
  sailing=createSailing({world,player,camera,getFishing:()=>fishing,toast,reducedMotion,
    release:()=>releaseInput(),restore:(a,p)=>{yaw=a;pitch=p}});
  shop=boatShop({board:b=>{sailing.board(b,yaw,pitch);if(!ambience)toggleSound(false)},boats:world.boats,player,getYaw:()=>yaw,
    getFishing:()=>fishing,
    active:()=>free()&&!lift?.busy&&!taxi?.busy,release:()=>releaseInput()});
  // Şehir olayları (kavga, kapkaç, kalp masajı, söğüşçü…). Tuşları ilk dinleyen olsun diye önce kurulur.
  {
    const musicStops=STOPS.filter(s=>['izgu','dario-moreno'].includes(s.id));
    const piers=STOPS.filter(s=>/İskele/.test(s.short+s.title)).map(s=>[s.position[0],s.position[2]]);
    const bazaar=BAZAAR_TOUR.map(n=>n.p).filter(p=>Math.hypot(p[0]-STOPS[0].position[0],p[1]-STOPS[0].position[2])>60);
    const tandir=world.interactions.spots.filter(s=>s.kind==='tandir');
    const stage=eventStage=createEventStage({renderer,lens,world,getPlayer:()=>avatar?.chosen});
    events=createEvents({stage,toast,forced:new URLSearchParams(location.search).get('olay'),
      onWin:()=>profile.recordEventWin(),
      onOffer:()=>{if(mode==='walk'&&!reducedMotion)pitch=Math.min(1,pitch+.03);},
      isHud:()=>!sailing?.active&&mode==='walk'&&!tour&&!phone?.busy,
      isActive:()=>!sailing?.active&&mode==='walk'&&!tour&&!transit?.busy&&!stall?.busy&&!hoops?.busy&&!karTopu?.busy&&!shine?.busy&&!inter?.seat&&!lift?.busy&&!taxi?.busy&&!phone?.busy&&
        (!fishing||fishing.state==='none')&&app.classList.contains('menu-closed')&&!document.querySelector('dialog[open]'),
      release:()=>{keys.clear();pointer=null;resetJoystick();container.classList.remove('dragging');resumeWalk()},
      where:()=>{
        const x=player.x,z=player.z,sh=world.shore(x,z).d,south=z>AZ-400&&x>AX-2785;
        const pier=piers.some(([a,b])=>Math.hypot(x-a,z-b)<45);
        return {muzik:musicStops.some(({position:p})=>Math.hypot(x-p[0],z-p[2])<65),sahil:sh<35,kordon:south&&sh<45,carsi:sh>50&&bazaar.some(([a,b])=>Math.hypot(x-a,z-b)<16),iskele:pier,
          turist:pier||(z>AZ-400&&sh<80),sogus:tandir.some(s=>Math.hypot(x-s.x,z-s.z)<s.r+2.5)};
      }});
  }
  transit=createTransit({world,camera,player,reducedMotion,toast,
    active:()=>!sailing?.active&&mode==='walk'&&!tour&&!lift?.busy&&!taxi?.busy&&!hoops?.busy&&!karTopu?.busy&&!inter?.seat&&!shine?.busy&&!fishing?.busy&&!stall?.busy&&!phone?.busy&&
      app.classList.contains('menu-closed')&&!document.querySelector('dialog[open]'),
    release:()=>{keys.clear();pointer=null;resetJoystick();container.classList.remove('dragging');resumeWalk()},
    arrive:(back,key)=>{
      if(back){gotoStop(0);return}
      const pier=key&&key!=='alsancak'&&PORTS[key];
      if(pier){player.set(pier.gate[0],1.73,pier.gate[1]);yaw=pier.face;pitch=.012;return}
      player.set(AX,1.73,AZ-32);yaw=Math.PI;pitch=.012;
    },
    pose:(x,z,angle,dt)=>{player.set(x,1.73,z);yaw+=wrap(angle-yaw)*Math.min(1,dt*4.8);pitch*=1-Math.min(1,dt*3)}
  });
  const rideLink=new URLSearchParams(location.search).get('tur');
  if(rideLink==='vapur'||rideLink==='metro')goToTerminal(rideLink==='metro');
  // Tezgâhtayken şehir ve diğer oyunların girdi döngüsü durur.
  shine=createShine({player,reducedMotion,
    isActive:()=>!sailing?.active&&mode==='walk'&&!tour&&!lift?.busy&&!taxi?.busy&&!transit?.busy&&!hoops?.busy&&!karTopu?.busy&&!stall?.busy&&!phone?.busy&&(!fishing||fishing.state==='none')&&!inter?.seat&&
      app.classList.contains('menu-closed')&&!document.querySelector('dialog[open]'),
    release:()=>{keys.clear();resetJoystick();pointer=null;container.classList.remove('dragging');resumeWalk()}});
  // Sahilde kendi midye tezgâhın (M). Tezgâhtayken tuşların hepsini o alır, bu yüzden önce kurulur.
  stall=createMusselStall({scene:world.scene,world,getPlayer:()=>player,getYaw:()=>yaw,toast,
    onMafia:()=>events?.startMafia(),
    getPeriod:()=>world.getTimeInfo().period,
    setPose:(x,z,y,p)=>{player.x=x;player.z=z;player.y=world.heightAt(x,z)+EYE;yaw=y;pitch=p;keys.clear()},
    isActive:()=>!sailing?.active&&mode==='walk'&&!tour&&!lift?.busy&&!taxi?.busy&&!transit?.busy&&!hoops?.busy&&!karTopu?.busy&&!shine?.busy&&!inter?.seat&&!phone?.busy&&(!fishing||fishing.state==='none')&&!document.querySelector('dialog[open]')});
  // Alaybey basket sahası: serbest atış düellosu.
  hoops=createFreeThrow({scene:world.scene,camera,court:world.court,getPlayer:()=>player,toast,
    onWin:()=>profile.recordBasketballWin(),
    setPose:(x,z,y,p)=>{player.x=x;player.z=z;player.y=world.heightAt(x,z)+EYE;yaw=y;pitch=p;keys.clear()},
    isActive:()=>!sailing?.active&&mode==='walk'&&!tour&&!lift?.busy&&!taxi?.busy&&!transit?.busy&&!stall?.busy&&!phone?.busy&&!document.querySelector('dialog[open]')});
  // Kışın sahil durağının yanında kar topu savaşı (kar-topu.js).
  karTopu=createSnowFight({scene:world.scene,camera,world,getPlayer:()=>player,toast,EYE,
    setPose:(x,z,y,p)=>{player.x=x;player.z=z;player.y=world.heightAt(x,z)+EYE;yaw=y;pitch=p;keys.clear()},
    isActive:()=>!sailing?.active&&mode==='walk'&&!tour&&!lift?.busy&&!taxi?.busy&&!transit?.busy&&!stall?.busy&&!hoops?.busy&&!balloon?.busy&&!shine?.busy&&!inter?.seat&&!rentals?.riding&&!phone?.busy&&!photoMode?.busy&&(!fishing||fishing.state==='none')&&!document.querySelector('dialog[open]')});
  // Kıyıda balık tutma (O: olta at). Boşluk tuşunu satıcılardan önce dinler.
  fishing=createFishing({getBoat:()=>sailing.tackle,scene:world.scene,camera,world,getPlayer:()=>player,toast,quick:new URLSearchParams(location.search).get('balik')==='hizli',
    onCatch:(kind,deep)=>{sailing.recordCatch();profile.recordFish(kind,deep)},
    isNight:()=>world.getTimeInfo().period==='gece',
    isActive:()=>mode==='walk'&&!tour&&!lift?.busy&&!taxi?.busy&&!transit?.busy&&!stall?.busy&&!phone?.busy&&!photoMode?.busy&&!document.querySelector('dialog[open]')});
  // Barmen, dönerci ve fırıncılarla konuşma; masaya ve banka oturma.
  inter=createInteraction({scene:world.scene,camera,spots:world.interactions.spots,seats:world.interactions.seats,toast,profile,
    getPeriod:()=>world.getTimeInfo().period,
    onFurnBuy:id=>esya?.addToDepo?.(id),
    isActive:()=>!sailing?.active&&mode==='walk'&&!tour&&!lift?.busy&&!taxi?.busy&&!transit?.busy&&!stall?.busy&&!phone?.busy&&!document.querySelector('dialog[open]'),getPlayer:()=>player,
    onSit:s=>{yaw=s.yaw;pitch=s.table?-.42:-.08;keys.clear()}});
  // Cüzdan: balık satışı ve basket kazandırır, yeme içme harcatır.
  walletUI=createWalletUI(()=>mode==='walk'&&!tour);
  // Yürüyerek ulaşılamayan bölgeler: taksi (J) ve Karataş'ta Tarihi Asansör (B).
  const free=()=>!sailing?.active&&mode==='walk'&&!tour&&!transit?.busy&&!stall?.busy&&!hoops?.busy&&!karTopu?.busy&&!balloon?.busy&&!shine?.busy&&!inter?.seat&&!phone?.busy&&!photoMode?.busy&&
    (!fishing||fishing.state==='none')&&app.classList.contains('menu-closed')&&!document.querySelector('dialog[open]');
  const releaseInput=()=>{keys.clear();pointer=null;resetJoystick();container.classList.remove('dragging');resumeWalk()};
  lift=createLiftRide({scene:world.scene,getPlayer:()=>player,getView:()=>({yaw,pitch}),toast,eye:EYE,
    setPose:(x,y,z,yw,p)=>{player.set(x,y,z);yaw=yw;pitch=p;keys.clear()},
    isActive:()=>free()&&!taxi?.busy});
  taxi=createTaxi({stops:STOPS,getPlayer:()=>player,toast,release:releaseInput,go:i=>gotoStop(i),
    isActive:()=>free()&&!lift?.busy,
    spots:[{name:'Tarihi Asansör',sub:'Karataş · Dario Moreno Sokağı',stop:27},{name:'Karşıyaka İskelesi',sub:'Vapur · Çarşı',stop:0},
      {name:'Alsancak İskelesi',sub:'Vapur · Kordon',stop:21},{name:'Konak İskelesi',sub:'Vapur · Tramvay · Üst Geçit',stop:26},
      {name:'Konak Meydanı · Saat Kulesi',sub:'Yalı Camii · Hükûmet Konağı · Kemeraltı',stop:STOPS.findIndex(s=>s.id==='konak-meydani')},
      {name:'Bostanlı İskelesi',sub:'Vapur · Barınak · Uçan Yunuslar',stop:31}]});
  // Kiralık bisiklet ve scooter istasyonları (10 ₺ / kullanım)
  rentals=createRentals({scene:world.scene,world,stops:STOPS,getPlayer:()=>player,toast,isActive:()=>free()&&!lift?.busy&&!taxi?.busy,thirdPerson:()=>!!avatar?.thirdPerson,setYaw:v=>{yaw=v}});
  // İskelenin doğusunda deniz kenarı balon atışı (N, 50 ₺)
  balloon=createBalloonGame({scene:world.scene,camera,world,getPlayer:()=>player,toast,
    setPose:(x,z,y,p)=>{player.x=x;player.z=z;player.y=world.heightAt(x,z)+EYE;yaw=y;pitch=p;keys.clear();pointer=null;resetJoystick();container.classList.remove('dragging')},
    isActive:()=>free()&&!lift?.busy&&!taxi?.busy&&!rentals?.riding});
  // Sol altta yuvarlak radar: oyuncu ortada, harita yürüdüğün yöne döner (tıkla: yakınlaştır/uzaklaştır)
  radar=createRadar({osm:world.osm,getPlayer:()=>player,getYaw:()=>yaw,
    isVisible:()=>mode==='walk'&&!tour&&!sailing?.active&&!transit?.busy&&!balloon?.busy&&!lift?.busy&&app.classList.contains('menu-closed'),
    blips:()=>[...STOPS.map((s,i)=>({x:s.position[0],z:s.position[2],color:visited.has(i)?'#6e9158':'#2f5a47',label:String(i+1)})),
      {x:balloon.pos.x,z:balloon.pos.z,color:'#c0283a',label:'🎈',edge:true},...(rentals?.stations||[]).map(s=>({x:s.x,z:s.z,color:'#1f8a70',label:'🛵'})),...(coklu?.noktalar()||[])]});
  // 1705 Sk. No. 26: girilebilen apartman, son kat sağdaki daire oyuncunun evi (ev.js)
  evim=createHome({scene:world.scene,world,toast,
    furnitureCount:()=>esya?.placed?.length||0,
    comfortScore:()=>esya?.comfortScore?.()||0,
    canGo:()=>free()&&!lift?.busy&&!taxi?.busy&&!balloon?.busy,
    goHome:()=>{
      if(!(free()&&!lift?.busy&&!taxi?.busy&&!balloon?.busy)){toast('Şu an eve ışınlanamazsın.');return}
      gotoStop(Math.max(0,STOPS.findIndex(s=>s.id==='1705')));evim.teleport(player,'ev',EYE);yaw=-1.6567;pitch=0;keys.clear();
      const cnt=esya?.placed?.length||0;
      toast(cnt?`🏠 Evindesin · 1705 Sk. No. 26, Daire 10 (4. kat). Evinde ${cnt} eşya yerleştirilmiş.`:'🏠 Evindesin · 1705 Sk. No. 26, Daire 10 (4. kat). Telefondan (T) Ev Kataloğu’nu açıp eşya yerleştirebilirsin.');
    }});
  // Ev eşyaları: katalogdan al, yerleştir, taşı, geri sat (esyalar.js)
  esya=createFurniture({home:evim,renderer,toast,getPlayer:()=>player,getYaw:()=>yaw,canUse:()=>free()&&!lift?.busy&&!taxi?.busy&&!balloon?.busy,
    onChange:()=>profile.checkQuests(),
    getFishing:()=>fishing,
    getInter:()=>inter,
    onWardrobe:()=>phone?.open('bag'),
    onSleep:()=>{
      const ti=world.getTimeInfo();
      const nextDay=ti.day+1;
      world.setClock(8*60,nextDay,ti.liveClock);
      const pool=['acik','acik','bulutlu','ruzgarli','yagmur'];
      const w=pool[Math.floor(Math.random()*pool.length)];
      const r=world.setWeather(undefined,w);
      $('weather-label').textContent=r.seasonName+' · '+r.weatherName;
      app.dataset.hava=r.weather;seaRough=r.rough;ambience?.setWind(r.rough);
      toast(`☀ Günaydın! Gün ${nextDay} · 08:00 · Hava: ${r.weatherName}`);
    }});
  profile.setFurnitureGetter(()=>esya?.placed?.length||0);
  profile.setComfortGetter(()=>esya?.comfortScore?.()||0);
  // Oyuncu karakteri (erkek/kız, 3. şahıs) ve insan/araç çarpışması
  avatar=createPlayerAvatar({scene:world.scene,renderer,getPlayer:()=>player,eye:EYE,toast});
  avatar.setOutfit(profile.outfit);
  collide=createCollisions({scene:world.scene,world,getPlayer:()=>player,toast,onHit:h=>{avatar?.hit(h.car?1:h.strength);rentals?.recordCollision?.();},shakeScale:()=>profile.calmMultiplier});
  photoMode=createPhotoMode({renderer,scene:world.scene,camera,avatar,toast,release:releaseInput,canOpen:()=>free()&&!lift?.busy&&!taxi?.busy&&!balloon?.busy,onWallUpdate:url=>esya?.refreshWallPhoto?.(url)});
  pets=createPetInteraction({animals:world.animals,getPlayer:()=>player,isActive:()=>free()&&!lift?.busy&&!taxi?.busy&&!balloon?.busy,profile,inter,fishing,toast});
  kidsMatch=createKidsMatch({kids:world.kids,getPlayer:()=>player,getYaw:()=>yaw,isActive:()=>free()&&!lift?.busy&&!taxi?.busy&&!balloon?.busy,toast});
  bookNotes=createBookstoreNotes({getPlayer:()=>player,isActive:()=>free()&&!lift?.busy&&!taxi?.busy&&!balloon?.busy,profile,toast});
  culture=createCultureActivities({scene:world.scene,world,getPlayer:()=>player,isActive:()=>free()&&!lift?.busy&&!taxi?.busy&&!balloon?.busy,toast,release:releaseInput});
  window.addEventListener('ksk-frp-complete',()=>{fame.add(120,'Kule Sakinleri FRP');esya?.addToDepo?.('frp-zar');toast('🎲 FRP Macerası tamamlandı! +120 Ün ve FRP Zar Seti evinin deposuna eklendi.');});
  // İzmir Cepte akıllı telefon arayüzü (T / sağ alt düğme)
  phone=createPhone({
    profile,
    toast,
    release:releaseInput,
    isHud:()=>mode==='walk'&&!tour&&!sailing?.active&&!transit?.busy&&!balloon?.busy&&!lift?.busy&&app.classList.contains('menu-closed'),
    canOpen:()=>free()&&!lift?.busy&&!taxi?.busy&&!balloon?.busy&&!events?.busy,
    actions:{
      taxi:()=>taxi?.open(),
      // Sahilde değilsen önce Sahil durağına gider, sonra kurulum penceresini açar.
      mussel:()=>{const s=world.shore?.(player.x,player.z);if(!s||s.d>22){gotoStop(Math.max(0,STOPS.findIndex(x=>x.id==='sahil')));toast('Sahile geldin · midye tezgâhını burada kurabilirsin (M).')}stall?.open()},
      home:()=>evim?.teleport&&(()=>{if(free()&&!lift?.busy&&!taxi?.busy&&!balloon?.busy){gotoStop(Math.max(0,STOPS.findIndex(s=>s.id==='1705')));evim.teleport(player,'ev',EYE);yaw=-1.6567;pitch=0;keys.clear();}})(),
      furniture:()=>esya?.open(),
      coklu:()=>coklu?.ac(),
      character:()=>avatar?.open(),
      toggleView:()=>avatar?.toggleView(),
      isThirdPerson:()=>!!avatar?.thirdPerson,
      gmap:()=>gmap?.openTab('satellite'),
      photo:()=>photoMode?.enter(),
      album:()=>photoMode?.openAlbum(),
      getFishLog:()=>fishing?.fishLog||{},
      toggleSound:()=>toggleSound(),
      isSoundOn:()=>!!ambience?.on,
      toggleRadio:async()=>{if(!ambience?.on)await toggleSound(false);const on=ambience?.toggleRadio();toast(on?'📻 Körfez Radyosu açıldı.':'📻 Körfez Radyosu kapatıldı.');return on},
      isRadioOn:()=>!!ambience?.radioOn,
      fullscreen:()=>$('fullscreen').click(),
      toggleHud:()=>radar?.toggleHud(),
      applyOutfit:()=>avatar?.setOutfit(profile.outfit),
      getEnv:()=>({lightIndex,season:document.querySelector('.weather-chips[data-group="mevsim"] button[aria-pressed="true"]')?.dataset.v||'bahar',weather:app.dataset.hava||'acik'}),
      getTimeInfo:()=>world.getTimeInfo(),
      toggleLiveClock:()=>{const ti=world.getTimeInfo();world.setClock(ti.minutes,ti.day,!ti.liveClock);toast(!ti.liveClock?'⏱ Canlı saat açıldı (16 dk = 1 oyun günü)':'⏱ Canlı saat duraklatıldı')},
      setLight:i=>{const p=world.setLighting(i);lightIndex=i;$('time-label').textContent=p.name;app.classList.toggle('night',p.night);icon('time-toggle',p.night?'moon':'sun');document.querySelectorAll('[data-group="isik"] button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.v)===i+1)))},
      setWeather:(s,w)=>{const r=world.setWeather(s,w);$('weather-label').textContent=r.seasonName+' · '+r.weatherName;document.querySelectorAll('.weather-chips:not([data-group="isik"]) button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===(b.parentElement.dataset.group==='mevsim'?r.season:r.weather))));app.dataset.hava=r.weather;seaRough=r.rough;ambience?.setWind(r.rough)}
    }
  });
  // Çok oyunculu (coklu.js): sahne içi bilgi ve arkadaşın yanına gitme
  coklu=createCoklu({scene:world.scene,camera,toast,birak:releaseInput,serbest:free,
    gorunsun:()=>mode==='walk'&&!tour&&!transit?.busy&&app.classList.contains('menu-closed'),
    benim:()=>({x:player.x,y:player.y-(inter?.seat?1.17:EYE),z:player.z,yon:rentals?.riding?yaw+Math.PI:avatar?.thirdPerson?avatar.yon:yaw+Math.PI,arac:rentals?.kind||null,
      gorunur:mode==='walk'&&!sailing?.active&&!transit?.busy&&!taxi?.busy,forma:profile?.outfit?.jersey||null,karakter:avatar?.chosen}),
    ortam:{al:()=>({isik:lightIndex,mevsim:document.querySelector('.weather-chips[data-group="mevsim"] button[aria-pressed="true"]')?.dataset.v||'bahar',hava:app.dataset.hava||'acik'}),
      uygula:o=>{if(o.isik!==lightIndex)phone.actions.setLight(o.isik);phone.actions.setWeather(o.mevsim,o.hava)}},
    git:(x,y,z)=>{
      if(!free()||lift?.busy||taxi?.busy||balloon?.busy||events?.busy||rentals?.mounting)return false;
      for(const r of [1.6,2.4,3.4])for(let i=0;i<8;i++){const a=i*Math.PI/4,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(!world.canWalk(px,pz))continue;
        gotoStop(closestStop(px,pz).index);player.set(px,world.heightAt(px,pz)+EYE,pz);yaw=Math.atan2(px-x,pz-z);pitch=0;return true}
      return false}});
  if(coklu.davet)setTimeout(()=>coklu.ac(),1200);
  renderer.setAnimationLoop(animate);
  loadCharacters(world).then(c=>{characters=c}).catch(err=>console.warn('Karakterler yüklenemedi:',err));
  window.__tourDebug={coklu:()=>coklu,lens:()=>lens,stage:()=>eventStage,events:()=>events,getState:()=>({mode,currentStop,position:player.toArray(),glance,yaw,pitch,visited:[...visited],tour:tour?{segment:tour.segment,paused:tour.paused}:null,stats:world.stats,orbit:{theta:orbit.theta,phi:orbit.phi,radius:orbit.radius,target:orbit.target.toArray()}}),canWalk:(x,z)=>world.canWalk(x,z),gotoStop:i=>gotoStop(i),setOrbit:o=>{Object.assign(orbit,{theta:o.theta??orbit.theta,phi:o.phi??orbit.phi,radius:o.radius??orbit.radius});if(o.target)orbit.target.fromArray(o.target)},setLight:i=>{lightIndex=i;world.setLighting(i)},look:(y,p)=>{yaw=y;pitch=p},place:(x,z)=>{player.x=x;player.z=z},visuals:()=>visuals?.stats,balloon:()=>balloon&&{...balloon.state,busy:balloon.busy},balloonGame:()=>balloon,home:()=>evim?.state,homeGo:k=>{evim.teleport(player,k,EYE);return evim.state},homeWalk:(du,dv,n)=>evim.walkLocal(player,du,dv,n,EYE),esya:()=>esya,kids:()=>world.kids?.state,mods:()=>({radar,evim,esya,balloon,rentals,avatar,collide,visuals,world,renderer}),radar:()=>radar&&{zoom:radar.zoom,tiles:radar.tiles},rentals:()=>rentals&&{riding:rentals.riding,kind:rentals.kind,stations:rentals.stations,hepsi:rentals.vehicles,near:rentals.vehicles.map(v=>[v.kind,+v.x.toFixed(1),+v.z.toFixed(1)]).slice(0,8)},rent:()=>rentals?.toggle(),avatar:()=>avatar?.state,pickAvatar:id=>avatar?.open(),world:()=>world,karakterler:()=>characters,karTopu:()=>karTopu,collide:()=>collide,shops:()=>world.interactions.spots.filter(s=>s.kind.startsWith('dukkan-')).map(s=>({title:s.title,x:s.x,z:s.z,nx:s.npc.x,nz:s.npc.z})),olay:id=>events?.force(id),teklif:id=>events?.offer(id)};
}catch(error){showError(error)}

function setWalkMenu(open){
  const button=$('menu-toggle');
  button.hidden=mode!=='walk';
  app.classList.toggle('menu-closed',mode==='walk'&&!open);
  if(open)requestAnimationFrame(()=>document.querySelector('.stop.active')?.scrollIntoView({block:'nearest'}));
  button.setAttribute('aria-expanded',String(open));
  const label=open?'Menüyü kapat':'Menüyü aç';
  button.setAttribute('aria-label',label);
  button.title=label+' (Esc)';
  icon('menu-toggle',open?'close':'menu');
}
function resumeWalk(){
  if(mode!=='walk')return;
  if($('help-dialog').open)$('help-dialog').close();
  if(!app.classList.contains('menu-closed'))setWalkMenu(false);
  if(document.activeElement!==container)container.focus({preventScroll:true});
}
function setView(next,opts={}){
  if(next!=='walk')sailing?.dock();
  mode=next;app.classList.toggle('is-overview',mode==='overview');app.classList.toggle('is-walk',mode==='walk');
  setWalkMenu(false);
  $('mode-walk').classList.toggle('active',mode==='walk');$('mode-overview').classList.toggle('active',mode==='overview');
  $('mode-walk').setAttribute('aria-pressed',String(mode==='walk'));$('mode-overview').setAttribute('aria-pressed',String(mode==='overview'));
  $('intro').hidden=mode!=='overview'||hasStarted;
  $('place-card').hidden=mode!=='walk';
  $('overview-hint').hidden=mode!=='overview';
  $('joystick').hidden=mode!=='walk'||!!tour;
  if(mode==='walk'){$('world').setAttribute('aria-label','3D yürüyüş. W A S D veya yön tuşlarıyla yürü. Basılı tutup sürükleyerek etrafına bak.');if(!opts.noVisit)visit(currentStop)}
  else $('world').setAttribute('aria-label','3D kuş bakışı görünüm. Sürükleyerek şehri çevir. Fare tekerleğiyle yaklaş veya uzaklaş.');
  keys.clear();joy.x=joy.y=0;
}
function updateLiveMapLink(){
  const el=$('real-map');if(!el)return;
  // Karşı kıyıda körfez sıkıştırılmış olduğundan koordinat yerine durağın adıyla aranır.
  const south=mode==='walk'?player.z>AZ-400:STOPS[currentStop].side!==undefined;
  if(south){
    const s=mode==='walk'?STOPS[closestStop(player.x,player.z).index]:STOPS[currentStop];
    el.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s.query);
    el.title='Gerçek konumu Google Haritalar\'da aç';
  }else if(mode==='walk'){
    el.href=streetViewUrl(player.x,player.z,yaw+glance,pitch);
    el.title='Bulunduğun konumu Google Street View ile aç';
  }else{
    const p=STOPS[currentStop];
    el.href=p.pano?'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+p.pano+'&heading='+p.heading:googleMapsUrl(p.position[0],p.position[2],{satellite:true});
    el.title='Gerçek konumu Google Haritalar\'da aç';
  }
}
function updatePlace(index){
  currentStop=index;const p=STOPS[index];
  $('photo-here').href='./macera.html?durak='+(index+1);
  $('photo-here').style.display=index<KARSIYAKA_STOPS?'':'none';
  $('place-eyebrow').textContent=String(index+1).padStart(2,'0')+' / '+p.category;
  $('place-title').textContent=p.title;$('place-description').textContent=p.description;
  updateLiveMapLink();
  $('neighborhood-tour').hidden=index<7||index>14;
  $('cami-tour').hidden=![2,18,19].includes(index);
  $('ride-link').hidden=index!==0&&index!==20;
  $('ride-link').textContent=index===20?'Alaybey İZBAN · 100 ₺':'Alsancak vapuru · 100 ₺';
  $('alaybey-tour').hidden=index!==20;
  $('school-tour').hidden=index!==12;
  $('food-tour').hidden=index!==18;
  $('bazaar-tour').hidden=![0,15].includes(index);
  $('dario-toggle').hidden=p.side!=='karatas';
  $('next-stop').innerHTML=(index===STOPS.length-1?'İskeleye dön':'Sonraki durak')+' <svg><use href="#i-arrow"/></svg>';
  document.querySelectorAll('.stop').forEach((button,i)=>{button.classList.toggle('active',i===index&&mode==='walk');button.setAttribute('aria-current',i===index&&mode==='walk'?'location':'false')});
}
function refreshVisitedUI(){
  document.querySelectorAll('[data-stop]').forEach(b=>b.classList.toggle('visited',visited.has(Number(b.dataset.stop))));
  $('visit-count').textContent=visited.size+' / '+STOPS.length+' keşfedildi';
}
function visit(index){
  const previous=visited.size;
  if(profile)profile.recordVisit(index);else visited.add(index);
  updatePlace(index);
  refreshVisitedUI();
  if(visited.size===STOPS.length&&previous<STOPS.length)toast('Tüm durakları keşfettin. İstersen serbestçe gezmeye devam et.');
}
function angleFromTarget(pos,target){return Math.atan2(-(target[0]-pos[0]),-(target[2]-pos[2]))}
function wrap(a){return Math.atan2(Math.sin(a),Math.cos(a))}
function gotoStop(index,{guide=false}={}){
  sailing?.dock();transit?.stopWalk();lift?.cancel();
  document.body.classList.remove('in-als');
  if(!guide)stopTour(false);
  transition=null;hasStarted=true;
  const p=STOPS[index];player.fromArray(p.position);player.y=world.heightAt(player.x,player.z)+EYE;yaw=angleFromTarget(p.position,p.target);pitch=p.pitch??.025;
  currentStop=index;setView('walk');updatePlace(index);container.focus({preventScroll:true});
  document.querySelector('.stop.active')?.scrollIntoView({block:'nearest'});
}
function home(){
  stopTour(false);transition=null;hasStarted=false;
  orbit.theta=ORBIT_HOME.theta;orbit.phi=ORBIT_HOME.phi;orbit.radius=innerWidth<560?780:ORBIT_HOME.radius;orbit.target.fromArray(ORBIT_HOME.target);
  setView('overview');updatePlace(currentStop);
}
function startTour(route=TOUR){
  const north=route===NEIGHBORHOOD;
  gotoStop(route.find(n=>n.stop!==undefined).stop,{guide:true});
  if(route[0].stop===undefined){
    const {p,look}=route[0];
    player.set(p[0],world.heightAt(...p)+EYE,p[1]);pitch=.072;
    yaw=Math.atan2(p[0]-look[0],p[1]-look[1]);
  }
  tour={route,north,segment:0,progress:0,pause:route[0].pause,paused:false,
    count:route[0].stop===undefined?0:1,total:route.filter(n=>n.stop!==undefined).length,
    title:route===ALAYBEY_TOUR?'Migros arkasından Alaybey İZBAN’a':route===SCHOOL_TOUR?'Ankara İlkokulu avlusu':route===CAMI_TOUR?'Çarşıdan M. Kemalpaşa Camii’ne':route===FOOD_TOUR?'1690 Sokak’ta yürüyüş':north?'1705’ten 1851/2’ye':route===TOUR?'Kıyıdan çarşıya':'Pan Kitabevi’ne doğru'};
  $('tour-player').hidden=false;$('tour-pause').setAttribute('aria-label','Turu duraklat');icon('tour-pause','pause');
  $('tour-title').textContent=tour.title;$('tour-progress').style.width='0%';$('tour-counter').textContent=tour.count+' / '+tour.total;
  $('joystick').hidden=true;
}
function stopTour(notify=false){
  if(!tour)return;tour=null;$('tour-player').hidden=true;$('joystick').hidden=mode!=='walk';
  resumeWalk();
  if(notify)toast('Serbest yürüyüşe geçtin. Yön artık sende.');
}
function toggleTourPause(){if(!tour)return;tour.paused=!tour.paused;icon('tour-pause',tour.paused?'play':'pause');$('tour-pause').setAttribute('aria-label',tour.paused?'Tura devam et':'Turu duraklat');$('tour-title').textContent=tour.paused?'Bir nefeslik mola':tour.title}
function updateTour(dt){
  if(!tour||tour.paused)return;
  const node=tour.route[tour.segment];
  const viewingEntrance=tour.pause>0 && STOPS[node.stop]?.pitch!=null;
  pitch=T.MathUtils.lerp(pitch,viewingEntrance ? STOPS[node.stop].pitch : .025,dt*1.8);
  if(tour.pause>0){
    const targetYaw=Math.atan2(-(node.look[0]-player.x),-(node.look[1]-player.z));
    yaw+=wrap(targetYaw-yaw)*Math.min(1,dt*1.5);
    tour.pause-=dt;return;
  }
  const next=tour.route[tour.segment+1];
  if(node.signal&&tour.progress===0){
    const forward=Math.atan2(-(node.look[0]-player.x),-(node.look[1]-player.z));
    yaw+=wrap(forward-yaw)*Math.min(1,dt*3);
    if(world.signal.left<5){
      $('tour-title').textContent='Yaya ışığını bekliyoruz';
      return;
    }
    $('tour-title').textContent=tour.title;
  }
  if(!next){
    const message=tour.route===ALAYBEY_TOUR?'Alaybey İZBAN girişindesin. Meydana dönüp 1671 Sokak’a çıkabilirsin.':tour.route===SCHOOL_TOUR?'Okulun avlusundasın. Kapıdan Ulvi Başman Sokağı’na dönebilirsin.':tour.route===CAMI_TOUR?'M. Kemalpaşa Camii’ne geldin. Meydanda serbestçe yürüyebilirsin.':tour.route===FOOD_TOUR?'Karşında çarşı girişi. Sokağı yürüyerek keşfedebilirsin.':tour.north?'1851/2 Sokak’ın sonuna geldin.':tour.route===TOUR?'Tur tamamlandı. Çarşıda gezmeye devam edebilir veya iskeleye dönebilirsin.':'Kitabevindesin. Rafların arasında serbestçe dolaşabilirsin.';
    stopTour(false);toast(message);return;
  }
  const distance=Math.hypot(next.p[0]-node.p[0],next.p[1]-node.p[1]);
  const speed=node.signal?4:(next.speed??7);
  tour.progress=Math.min(1,tour.progress+dt*speed/Math.max(distance,.01));
  player.x=T.MathUtils.lerp(node.p[0],next.p[0],tour.progress);player.z=T.MathUtils.lerp(node.p[1],next.p[1],tour.progress);
  player.y=T.MathUtils.lerp(player.y,world.heightAt(player.x,player.z)+EYE,Math.min(1,dt*6));
  // During travel, look towards the next waypoint for a comfortable continuous walk.
  const travelYaw=Math.atan2(-(next.p[0]-node.p[0]),-(next.p[1]-node.p[1]));
  yaw+=wrap(travelYaw-yaw)*Math.min(1,dt*2.2);
  if(tour.progress>=1){
    tour.segment++;tour.progress=0;tour.pause=next.pause||0;
    if(next.stop!==undefined){visit(next.stop);$('tour-counter').textContent=(++tour.count)+' / '+tour.total}
  }
  $('tour-progress').style.width=((tour.segment+tour.progress)/(tour.route.length-1)*100)+'%';
}

function goToTerminal(train){
  gotoStop(train?20:0);
  if(train){player.set(72,1.73,-569.5);yaw=Math.atan2(-.798,.602);pitch=.062}
  transit.open();
}
function setup(){
  if(innerWidth<560)orbit.radius=780;
  STOPS.forEach((p,i)=>{
    const el=document.createElement('button');el.className='poi-marker';el.dataset.stop=String(i);el.setAttribute('aria-label',p.title+' durağına git');el.innerHTML='<span>'+String(i+1).padStart(2,'0')+'</span>'+p.short;
    el.addEventListener('click',()=>gotoStop(i));$('markers').appendChild(el);
  });
  document.querySelectorAll('.stop').forEach(el=>el.addEventListener('click',()=>gotoStop(Number(el.dataset.stop))));
  $('start').addEventListener('click',()=>gotoStop(0));
  $('menu-toggle').addEventListener('click',()=>{
    setWalkMenu(app.classList.contains('menu-closed'));
    if(app.classList.contains('menu-closed'))container.focus({preventScroll:true});
  });
  $('start-tour').addEventListener('click',()=>startTour());
  $('neighborhood-tour').addEventListener('click',()=>startTour(NEIGHBORHOOD));
  $('cami-tour').addEventListener('click',()=>startTour(CAMI_TOUR));
  $('ride-link').addEventListener('click',()=>goToTerminal(currentStop===20));
  $('alaybey-tour').addEventListener('click',()=>startTour(ALAYBEY_TOUR));
  $('school-tour').addEventListener('click',()=>startTour(SCHOOL_TOUR));
  $('food-tour').addEventListener('click',()=>startTour(FOOD_TOUR));
  $('bazaar-tour').addEventListener('click',()=>startTour(currentStop===15?CROSSING_TOUR:BAZAAR_TOUR));
  $('mode-walk').addEventListener('click',()=>{hasStarted=true;setView('walk');updatePlace(currentStop);container.focus({preventScroll:true})});
  $('mode-overview').addEventListener('click',()=>{stopTour(false);transition=null;setView('overview');updatePlace(currentStop)});
  $('home').addEventListener('click',home);
  $('next-stop').addEventListener('click',()=>gotoStop((currentStop+1)%STOPS.length));
  $('tour-pause').addEventListener('click',toggleTourPause);$('tour-stop').addEventListener('click',()=>stopTour(true));
  function applyLight(index){
    const p=world.setLighting(index);
    lightIndex=index;
    $('time-label').textContent=p.name;
    $('time-toggle').setAttribute('aria-label','Işık: '+p.name+'. Değiştirmek için tıkla.');
    app.classList.toggle('night',p.night);
    icon('time-toggle',p.night?'moon':'sun');
    document.querySelectorAll('[data-group="isik"] button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.v)===index+1)));
  }
  $('time-toggle').addEventListener('click',()=>applyLight((lightIndex+1)%world.lightPresets.length));
  // Mevsim ve hava paneli
  const applyWeather=(season,weather)=>{
    const r=world.setWeather(season,weather);
    $('weather-label').textContent=r.seasonName+' · '+r.weatherName;
    $('weather-toggle').setAttribute('aria-label','Mevsim ve hava: '+r.seasonName+', '+r.weatherName.toLocaleLowerCase('tr')+'. Seçmek için tıkla.');
    document.querySelectorAll('.weather-chips:not([data-group="isik"]) button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===(b.parentElement.dataset.group==='mevsim'?r.season:r.weather))));
    app.dataset.hava=r.weather;seaRough=r.rough;ambience?.setWind(r.rough);ambience?.setRain?.(r.weather==='yagmur');
  };
  const weatherPanel=$('weather-panel');
  const closeWeather=()=>{weatherPanel.hidden=true;$('weather-toggle').setAttribute('aria-expanded','false')};
  $('weather-toggle').addEventListener('click',e=>{e.stopPropagation();weatherPanel.hidden=!weatherPanel.hidden;$('weather-toggle').setAttribute('aria-expanded',String(!weatherPanel.hidden))});
  weatherPanel.addEventListener('click',e=>{
    e.stopPropagation();
    const b=e.target.closest('button[data-v]');if(!b)return;
    if(b.parentElement.dataset.group==='isik')applyLight(Number(b.dataset.v)-1);
    else if(b.parentElement.dataset.group==='mevsim'){applyWeather(b.dataset.v);if(b.dataset.v==='kis')toast('Kış geldi! Sahil durağının yanında kar topu savaşı var.')}else applyWeather(undefined,b.dataset.v);
  });
  document.addEventListener('click',()=>{if(!weatherPanel.hidden)closeWeather()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!weatherPanel.hidden)closeWeather()});
  $('help').addEventListener('click',()=>{keys.clear();if(tour&&!tour.paused)toggleTourPause();$('help-dialog').showModal()});
  $('help-close').addEventListener('click',()=>$('help-dialog').close());
  $('help-go').addEventListener('click',()=>{$('help-dialog').close();if(mode==='overview')gotoStop(0);else resumeWalk()});
  $('help-dialog').addEventListener('click',e=>{const r=$('help-dialog').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('help-dialog').close()});
  $('fullscreen').addEventListener('click',async()=>{
    try{if(!document.fullscreenElement){if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('Bu tarayıcı tam ekranı desteklemiyor. Tarayıcı menüsünü kullanabilirsin.')}else await document.exitFullscreen()}catch{toast('Tam ekran bu tarayıcıda açılamadı.')}
  });
  document.addEventListener('fullscreenchange',()=>$('fullscreen').setAttribute('aria-label',document.fullscreenElement?'Tam ekrandan çık':'Tam ekran'));
  $('sound-toggle').addEventListener('click',()=>toggleSound());
  gmap=createGoogleMapController({
    getState:()=>({mode,position:player.toArray(),yaw,pitch,orbitTarget:orbit.target.toArray(),orbitTheta:orbit.theta}),
    onToast:toast,
    onSatelliteApply:res=>world.setSatelliteOverlay?.(res)
  });
  $('street-view-btn')?.addEventListener('click',()=>gmap.openTab('street'));
  $('map-toggle').addEventListener('click',()=>{const closed=$('minimap-card').classList.toggle('collapsed');$('map-toggle').textContent=closed?'+':'−';$('map-toggle').setAttribute('aria-label',closed?'Küçük haritayı göster':'Küçük haritayı gizle');$('map-toggle').title=closed?'Haritayı göster':'Haritayı gizle'});
  $('map-button').addEventListener('click',e=>{
    const r=$('minimap').getBoundingClientRect();const px=(e.clientX-r.left)/r.width*500,py=(e.clientY-r.top)/r.height*284;
    let best=0,dist=Infinity;STOPS.forEach((s,i)=>{const p=mapXY(s.position[0],s.position[2]);let d=Math.hypot(p[0]-px,p[1]-py);if(d<dist){dist=d;best=i}});gotoStop(best);
  });
  setupInput();updatePlace(0);refreshVisitedUI();
  // Doğrudan bağlantı: ?durak=1..27, ?tur=vapur/metro/alaybey/ankara/camii/1690/1705/carsi/gecit/kitabevi ve ?isik=1..3
  const params=new URLSearchParams(location.search);
  const northStart=params.get('tur')==='1705'||['8','9','10','11','12','14','15'].includes(params.get('durak'));
  const li=Number(params.get('isik')??(northStart?2:1));
  applyLight(Number.isInteger(li)&&li>=1&&li<=world.lightPresets.length?li-1:0);
  // ?mevsim=kis/bahar/yaz/sonbahar ve ?hava=acik/bulutlu/ruzgarli/yagmur/kar. Mevsim verilmezse takvimden gelir.
  const month=new Date().getMonth();
  const calendarSeason=month<2||month===11?'kis':month<5?'bahar':month<8?'yaz':'sonbahar';
  applyWeather(params.get('mevsim')||calendarSeason,params.get('hava')||'acik');
  const di=Number(params.get('durak'));if(di>=1&&di<=STOPS.length)gotoStop(di-1);
  // Tanıtım videosu (menüdeki 🎬 ya da ?tanitim=1).
  createTrailer({world,player,orbit,EYE,STOPS,get events(){return events},get sailing(){return sailing},get stall(){return stall},get fishing(){return fishing},get inter(){return inter},drive:d=>{trailerDrive=d},getYaw:()=>yaw,auto:params.get('tanitim')==='1',
    gotoStop:i=>gotoStop(i),setView:m=>{hasStarted=true;setView(m);updatePlace(currentStop)},setLook:(y,p)=>{yaw=y;pitch=p},
    light:i=>applyLight(i),weather:(s,w)=>applyWeather(s,w),sound:async on=>{if(!!ambience?.on!==on)await toggleSound()}});
  if(params.get('tur')==='alaybey')startTour(ALAYBEY_TOUR);
  if(params.get('tur')==='ankara')startTour(SCHOOL_TOUR);
  if(params.get('tur')==='camii')startTour(CAMI_TOUR);
  if(params.get('tur')==='1690')startTour(FOOD_TOUR);
  if(params.get('tur')==='1705')startTour(NEIGHBORHOOD);
  if(params.get('tur')==='carsi')startTour(BAZAAR_TOUR);
  if(params.get('tur')==='gecit')startTour(CROSSING_TOUR);
  if(params.get('tur')==='kitabevi')startTour(BAZAAR_TOUR.slice(BAZAAR_TOUR.findIndex(n=>n.stop===16)));
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();showError(new Error('WebGL bağlamı kayboldu.'))});
  addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();resetJoystick()}lastTime=performance.now()});
}

function setupInput(){
  document.addEventListener('keydown',e=>{
    if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;
    if(document.querySelector('dialog[open]')&&!$('help-dialog').open)return;
    const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE'];
    if($('help-dialog').open && (mode!=='walk'||!movement.includes(e.code)))return;
    if(movement.includes(e.code)){
      e.preventDefault();if(mode!=='walk')return;
      resumeWalk();
      if(tour)stopTour(true);keys.add(e.code);
    }
    if(e.code==='ShiftLeft'||e.code==='ShiftRight')keys.add(e.code);
    if(e.code==='Space'&&tour&&document.activeElement===container){e.preventDefault();toggleTourPause()}
    if(e.code==='Escape'&&!e.repeat){
      keys.clear();resetJoystick();
      if(mode==='walk')$('menu-toggle').click();
    }
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{keys.clear();pointer=null;resetJoystick();container.classList.remove('dragging')});
  container.addEventListener('contextmenu',e=>e.preventDefault());
  container.addEventListener('dblclick',()=>sailing?.centerLook());
  container.addEventListener('pointerdown',e=>{
    if((e.button!==0&&e.button!==2)||pointer)return;
    resumeWalk();
    container.setPointerCapture(e.pointerId);pointer={id:e.pointerId,free:e.button===0&&e.pointerType!=='touch',x:e.clientX,y:e.clientY,pan:mode==='overview'&&(e.button===2||e.shiftKey)};container.classList.add('dragging');
  });
  container.addEventListener('pointermove',e=>{
    if(!pointer||e.pointerId!==pointer.id)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer.x=e.clientX;pointer.y=e.clientY;
    if(sailing?.lookAround(dx,dy))return;
    if(mode==='overview'&&pointer.pan){
      // Kuş bakışında haritayı kaydır (sağ tık veya Shift + sürükle)
      const k=orbit.radius*.0018,sx=Math.cos(orbit.theta),sz=-Math.sin(orbit.theta),fx=-Math.sin(orbit.theta),fz=-Math.cos(orbit.theta);
      orbit.target.x=T.MathUtils.clamp(orbit.target.x-(sx*dx-fx*dy)*k,-1000,1080);
      orbit.target.z=T.MathUtils.clamp(orbit.target.z-(sz*dx-fz*dy)*k,-780,420);
    }
    else if(mode==='overview'){orbit.theta-=dx*.006;orbit.phi=T.MathUtils.clamp(orbit.phi-dy*.005,.22,1.35)}
    else {
      // Sol tuş: hareket halindeyken yalnız bakış döner. Sağ tuş ve dokunmatik ekran: karakterin yönü de döner.
      if(pointer.free&&(going||glance||rentals?.riding))glance-=dx*.0038;
      else{const same=yaw===seenYaw;yaw-=dx*.0038;if(same)seenYaw=yaw}
      pitch=T.MathUtils.clamp(pitch-dy*.0038,-1.1,1.12);
    }
  });
  const release=e=>{if(pointer?.id===e.pointerId){pointer=null;container.classList.remove('dragging')}};
  container.addEventListener('pointerup',release);container.addEventListener('pointercancel',release);container.addEventListener('lostpointercapture',release);
  container.addEventListener('wheel',e=>{if(mode==='overview'){e.preventDefault();orbit.radius=T.MathUtils.clamp(orbit.radius*(1+e.deltaY*.0011),60,1500)}},{passive:false});
  const joystick=$('joystick');
  joystick.addEventListener('pointerdown',e=>{
    if(joy.pointerId!==null)return;
    e.preventDefault();
    resumeWalk();
    joy.pointerId=e.pointerId;
    joystick.setPointerCapture(e.pointerId);
    if(tour)stopTour(true);
    moveJoystick(e);
  });
  joystick.addEventListener('pointermove',e=>{if(e.pointerId===joy.pointerId){e.preventDefault();moveJoystick(e)}});
  ['pointerup','pointercancel','lostpointercapture'].forEach(evt=>joystick.addEventListener(evt,e=>{if(e.pointerId===joy.pointerId)resetJoystick()}));
}
function moveJoystick(e){
  const r=$('joystick').getBoundingClientRect(),radius=r.width*.32;
  let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const len=Math.hypot(dx,dy);
  if(len>radius){dx=dx/len*radius;dy=dy/len*radius}joy.x=dx/radius;joy.y=dy/radius;
  $('joystick-knob').style.transform=`translate(${dx}px,${dy}px)`;
}
function resetJoystick(){joy.x=joy.y=0;joy.pointerId=null;$('joystick-knob').style.transform='translate(0,0)'}
let stepAcc=0,tramBellCool=0;
function settleGlance(dt){
  if(pointer?.free||!glance)return;
  glance=wrap(glance);
  if(going||rentals?.riding){
    // Bırakınca kamera yumuşakça karakterin arkasına döner; duran araçta bakış olduğu yerde kalır.
    if(going)glance=Math.abs(glance)<.002?0:glance*Math.exp(-dt*4.5);
  }else{yaw+=glance;glance=0} // ayakta dururken bakılan yön korunur
}
function updatePlayer(dt){
  going=false;
  if(tour){going=!tour.paused;updateTour(dt);return}
  if($('help-dialog').open||document.querySelector('dialog[open]'))return;
  if(keys.has('KeyQ'))yaw+=dt*1.5;if(keys.has('KeyE'))yaw-=dt*1.5;
  let f=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-joy.y;
  let r=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joy.x;
  if(trailerDrive){f=trailerDrive[0];r=trailerDrive[1]}
  if(sailing?.active){
    yaw=sailing.update(dt,Math.max(-1,Math.min(1,f)),Math.max(-1,Math.min(1,r)));
    return;
  }
  let len=Math.hypot(f,r);
  if(len>=.03)transit.stopWalk();
  if(app.classList.contains('menu-closed')&&transit.guideStep(dt)){going=true;return}
  if(fishing?.busy||hoops?.busy||balloon?.busy||stall?.busy||lift?.busy||taxi?.busy)return; // balık çekerken yerinde dur
  // Otururken yürümeye başlamak ayağa kaldırır; ışınlanınca oturma biter.
  const seat=inter?.seat;
  if(seat){
    if(len>=.03||Math.hypot(player.x-seat.x,player.z-seat.z)>2.5){const b=inter.stand();if(len>=.03){player.x=b.x;player.z=b.z}}
    else{player.set(seat.x,seat.y+1.17,seat.z);return}
  }
  // Bisiklet ve scooter: W/S hızlanır ve frenler, A/D gidonu çevirir; tuş bırakılınca araç süzülür.
  if(rentals?.mounting)return;
  let ridePower=1;
  if(rentals?.riding){const d=rentals.drive(dt,f,r);yaw-=d.turn;f=d.f;r=0;ridePower=d.k;len=d.k;if(len<.005)ambience?.setRideSpeed?.(0)}
  if(len<(rentals?.riding?.005:.03))return;
  going=true;
  if(len>1){f/=len;r/=len}
  // Karakter hep koşar; Shift ile yavaş yürür. Kiralık araçta aracın hızı (Shift ile biraz hızlanır).
  const shift=keys.has('ShiftLeft')||keys.has('ShiftRight');
  const mul=profile?.speedMultiplier||1;
  const speed=(rentals?.speed?rentals.speed*(shift?1.25:1)*ridePower:shift?2.6:9)*mul;
  const dx=(-Math.sin(yaw)*f+Math.cos(yaw)*r)*speed*dt;
  const dz=(-Math.cos(yaw)*f-Math.sin(yaw)*r)*speed*dt;
  const px0=player.x,pz0=player.z;
  // Apartman ve bahçesi: duvarlar, merdiven ve katlar ev.js'te çözülür (bisikletle girilmez)
  const homeNext=evim?.zone(player.x+dx,player.z+dz);
  if(homeNext&&rentals?.riding)return;
  if(evim&&(homeNext||evim.zone(player.x,player.z))){evim.move(player,dx,dz,EYE,dt);const step=Math.hypot(dx,dz);walkingDistance+=step;profile?.addDistance(step);stepAcc+=step;if(stepAcc>=.85){stepAcc=0;sfx.footstep?.('indoor');}return}
  if(world.canWalk(player.x+dx,player.z))player.x+=dx;
  if(world.canWalk(player.x,player.z+dz))player.z+=dz;
  // İnsan ve araçlarla çarpışma (carpisma.js)
  if(collide){const [cx,cz]=collide.resolve(px0,pz0,player.x,player.z,speed);if(world.canWalk(cx,cz)&&!balloon?.blocks(cx,cz)){player.x=cx;player.z=cz}else{player.x=px0;player.z=pz0}}
  player.y=T.MathUtils.lerp(player.y,world.heightAt(player.x,player.z)+EYE,Math.min(1,dt*8));
  const step=Math.hypot(player.x-px0,player.z-pz0);
  walkingDistance+=step;profile?.addDistance(step);
  ambience?.setRideSpeed?.(rentals?.riding?speed:0);
  if(!rentals?.riding){
    stepAcc+=step;
    if(stepAcc>=(shift?.75:1.15)){
      stepAcc=0;
      const surf=world.heightAt(player.x,player.z)>.4?'wood':'stone';
      sfx.footstep?.(surf);
    }
  }
}
const firstOnly=()=>!!(inter?.seat||karTopu?.busy||fishing?.busy||hoops?.busy||balloon?.busy||stall?.busy||shine?.busy||lift?.busy||sailing?.active||events?.busy);
function updateCamera(dt){
  const baseFov=coarse?62:56;
  const near26=mode==='walk'&&!evim?.zone(player.x,player.z)?1-T.MathUtils.smootherstep(Math.hypot(player.x-231.3,player.z+1028.4),3,19):0;
  const fov=T.MathUtils.lerp(baseFov,76,near26)+7*(rentals?.vel>0?rentals.vel**2:0); // hızlanınca görüş açılır
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  if(mode==='overview'){
    const r=orbit.radius;
    camera.position.set(orbit.target.x+r*Math.sin(orbit.phi)*Math.sin(orbit.theta),r*Math.cos(orbit.phi),orbit.target.z+r*Math.sin(orbit.phi)*Math.cos(orbit.theta));
    camera.lookAt(orbit.target);
    world.focus(orbit.target.x,orbit.target.z,T.MathUtils.clamp(orbit.radius*.55,120,560));
  }else{
    if(yaw!==seenYaw)glance=0; // ışınlanma, koltuk ya da oyun yönü değiştirdi
    updatePlayer(dt);settleGlance(dt);seenYaw=yaw;
    const view=yaw+glance;
    if(sailing?.active)sailing.view();
    else {
      // 3. şahıs: karakterin omzunun arkasından bak (koltuk, olta gibi anlarda 1. şahıs).
      if(avatar?.thirdPerson&&!firstOnly())avatar.placeCamera(camera,view,pitch,dt,(x,z)=>evim?.zone(x,z)?evim.clear(x,z):world.canWalk(x,z)&&!collide?.carAt(x,z),!!rentals?.riding);
      else{
      camera.position.copy(player);
      lookTarget.set(player.x-Math.sin(view)*Math.cos(pitch),player.y+Math.sin(pitch),player.z-Math.cos(view)*Math.cos(pitch));
      camera.lookAt(lookTarget);
      }
      collide?.applyShake(camera,reducedMotion);
      const reach=player.z< -810?25:36;
      world.focus(player.x-Math.sin(view)*reach,player.z-Math.cos(view)*reach,reach*2);
    }
  }
  camera.updateMatrixWorld();
  const direction=mode==='overview'?orbit.theta:yaw+glance+(sailing?.lookOffset??0);
  $('compass-needle').style.transform=`rotate(${-direction*180/Math.PI}deg)`;
}

const markerElements=()=>[...$('markers').children];
function updateMarkers(){
  markerElements().forEach((el,i)=>{
    const s=STOPS[i];projected.fromArray(s.marker).project(camera);
    const sx=(projected.x*.5+.5)*innerWidth,sy=(-projected.y*.5+.5)*innerHeight;
    const dist=camera.position.distanceTo(new T.Vector3().fromArray(s.marker));
    const within=projected.z<1&&projected.z>-1&&sx>20&&sx<innerWidth-90&&sy>110&&sy<innerHeight-150;
    const show=within&&(mode==='overview'||(dist<260&&i!==currentStop));
    el.hidden=!show;if(show)el.style.transform=`translate(${sx}px,${sy}px) translate(-50%,-100%)`;
  });
}
const mapCanvas=$('minimap'),ctx=mapCanvas.getContext('2d');
// Mini harita: OSM verisinden bir kez çizilen taban + her karede oyuncu ve duraklar
const MAP={cx:-245,cz:165,k:.25};
function mapXY(x,z){return [250+(x-MAP.cx)*MAP.k,142+(z-MAP.cz)*MAP.k]}
let mapBase=null;
function buildMapBase(){
  const c=document.createElement('canvas');c.width=500;c.height=284;const g=c.getContext('2d'),o=world.osm;
  const path=(flat,close)=>{g.beginPath();for(let i=0;i<flat.length;i+=2){const p=mapXY(flat[i],flat[i+1]);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}if(close)g.closePath()};
  g.fillStyle='#b5d9ca';g.fillRect(0,0,500,284);
  path(o.land,true);g.fillStyle='#eef0e4';g.fill();
  for(const a of o.areas){if(a.k==='green'||a.k==='pitch'){path(a.p,true);g.fillStyle='#cfe0b6';g.fill()}else if(a.k==='paving'){path(a.p,true);g.fillStyle='#f8f5ea';g.fill()}}
  g.lineCap='round';g.lineJoin='round';
  for(const r of o.roads){const car=!/footway|path|steps|cycleway|pedestrian|living_street/.test(r.k);path(r.p,false);g.strokeStyle=r.k==='pedestrian'?'#f2dcb4':car?'#ffffff':'#f6f2e6';g.lineWidth=Math.max(1,r.w*MAP.k);g.stroke()}
  for(const b of o.buildings){path(b.p,true);g.fillStyle=b.t==='pier'?'#e7e1cf':'#cdd3bf';g.fill()}
  g.setLineDash([2,3]);g.strokeStyle='#5b8f7c';g.lineWidth=1.2;for(const r of o.rails){path(r,false);g.stroke()}g.setLineDash([]);
  mapBase=c;
}
// Karşı kıyı: Alsancak'tan Konak'a Birinci Kordon (kordon_osm.js, yerel u,v -> dünya AX+u, AZ+v).
function buildSouthBase(){
  const c=document.createElement('canvas');c.width=500;c.height=284;const g=c.getContext('2d');
  const line=(pts,close)=>{g.beginPath();pts.forEach(([u,v],i)=>{const p=mapXY(AX+u,AZ+v);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});if(close)g.closePath()};
  g.fillStyle='#b5d9ca';g.fillRect(0,0,500,284);
  line([[260,-60],[-107,-60],[-107,0],...KORDON.coast,[-2900,KORDON.coast.at(-1)[1]],[-2900,900],[260,900]],true);g.fillStyle='#eef0e4';g.fill();
  for(const a of [...KORDON.grass,...KORDON.squares]){line(a.p||a,true);g.fillStyle='#cfe0b6';g.fill()}
  for(const p of KORDON.piers){line(p.p,true);g.fillStyle='#cdd3bf';g.fill()}
  for(const b of KORDON.breakwaters){line(b,false);g.strokeStyle='#cdd3bf';g.lineWidth=2;g.stroke()}
  g.lineCap='round';line(KORDON.base.map(([u],i)=>[u,KORDON.road[i]]),false);g.strokeStyle='#ffffff';g.lineWidth=3;g.stroke();
  mapBase=c;
}
// Karataş: Tarihi Asansör çevresi (asansor_osm.js, yerel u,v -> dünya AX+u, AZ+v).
function buildKaratasBase(){
  const c=document.createElement('canvas');c.width=500;c.height=284;const g=c.getContext('2d'),K=KARATAS;
  const line=(pts,close)=>{g.beginPath();pts.forEach(([u,v],i)=>{const p=mapXY(AX+u,AZ+v);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});if(close)g.closePath()};
  g.fillStyle='#b5d9ca';g.fillRect(0,0,500,284);
  line(K.region,true);g.fillStyle='#eef0e4';g.fill();
  g.lineCap='round';g.lineJoin='round';
  for(const r of K.roads){line(r.p,false);g.strokeStyle=r.n&&/Moreno/.test(r.n)?'#f2dcb4':'#ffffff';g.lineWidth=/footway|path|steps|pedestrian/.test(r.k)?1.5:3;g.stroke()}
  for(const b of K.buildings){line(b.p,true);g.fillStyle='#cdd3bf';g.fill()}
  line(K.lift,true);g.fillStyle='#a5533a';g.fill();
  mapBase=c;
}
// Girne - Bostanlı: Karşıyaka tabanının üstüne batı kıyısı (bostanli_osm.js, Karşıyaka ile aynı çerçeve).
function buildWestBase(){
  buildMapBase();
  const g=mapBase.getContext('2d'),B=BOSTANLI;
  const line=(pts,close)=>{g.beginPath();pts.forEach(([x,z],i)=>{const p=mapXY(x,z);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});if(close)g.closePath()};
  const west=[...B.coast.filter(p=>p[0]<=B.x0),[B.x0,-3000],[-6000,-3000]];
  line(west,true);g.fillStyle='#eef0e4';g.fill();
  for(const a of B.areas){line(a.p,true);g.fillStyle=a.k==='square'?'#f8f5ea':'#cfe0b6';g.fill()}
  g.lineCap='round';g.lineJoin='round';
  for(const r of B.roads){const car=!/footway|path|steps|cycleway|pedestrian/.test(r.k);line(r.p,false);g.strokeStyle=car?'#ffffff':'#f6f2e6';g.lineWidth=car?2:1;g.stroke()}
  for(const b of B.buildings){line(b.p,true);g.fillStyle='#cdd3bf';g.fill()}
}
function drawMinimap(){
  const north=mode==='walk'&&player.z< -730;
  const kar=mode==='walk'?player.x<AX-2785&&player.z>AZ-400:STOPS[currentStop].side==='karatas';
  const south=!kar&&(mode==='walk'?player.z>AZ-400:STOPS[currentStop].side==='south');
  const west=!kar&&(mode==='walk'?player.x<-990&&player.z<AZ-400:STOPS[currentStop].side==='bostanli');
  const center=kar?[-3200,2540,.42]:west?[-1700,330,.21]:south?[AX-1250,AZ+110,.17]:north?[220,-1100,.59]:[-245,165,.25];
  if(MAP.cz!==center[1]||MAP.cx!==center[0]){[MAP.cx,MAP.cz,MAP.k]=center;mapBase=null}
  ctx.clearRect(0,0,500,284);
  if(!mapBase)kar?buildKaratasBase():west?buildWestBase():south?buildSouthBase():buildMapBase();
  ctx.drawImage(mapBase,0,0);
  ctx.strokeStyle='#809667';ctx.lineWidth=2;ctx.setLineDash([3,5]);ctx.beginPath();(south||kar||west?[]:north?NEIGHBORHOOD:TOUR).forEach((n,i)=>{const p=mapXY(...n.p);i?ctx.lineTo(...p):ctx.moveTo(...p)});ctx.stroke();ctx.setLineDash([]);
  STOPS.forEach((stop,i)=>{const p=mapXY(stop.position[0],stop.position[2]);ctx.fillStyle=visited.has(i)?'#6e9158':'#315c49';ctx.beginPath();ctx.arc(...p,10,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fffceb';ctx.font='10px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i+1),p[0],p[1]+.5)});
  if(mode==='walk'){
    const p=mapXY(player.x,player.z);ctx.save();ctx.translate(...p);ctx.rotate(-yaw);ctx.fillStyle='#477d63';ctx.globalAlpha=.2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-13,-24);ctx.quadraticCurveTo(0,-33,13,-24);ctx.closePath();ctx.fill();ctx.globalAlpha=1;ctx.fillStyle='#f6f8dc';ctx.strokeStyle='#295d42';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
  }
  ctx.fillStyle='#7a8e70';ctx.font='10px Arial';ctx.textAlign='right';ctx.fillText('K ↑',482,17);
  ctx.fillStyle='rgba(60,80,70,.75)';ctx.font='9px Arial';ctx.fillText('© OpenStreetMap katkıcıları',494,278);
}

async function toggleSound(notify=true){
  try{
    if(!ambience){ambience=createAmbience({shore:(x,z)=>{const s=world.shore(x,z),q=quayShore(x,z);return q.d<s.d?q:s},crowd:()=>world.crowd()});ambience.setWind(seaRough)}
    const on=await ambience.toggle();
    icon('sound-toggle',on?'sound':'mute');$('sound-toggle').setAttribute('aria-pressed',String(on));$('sound-toggle').setAttribute('aria-label',on?'Ortam sesini kapat':'Ortam sesini aç');
    if(notify)toast(on?'Ortam sesi açık · Kıyıda dalga, çarşıda kalabalık':'Ortam sesi kapalı');
  }catch{toast('Ses başlatılamadı. Tarayıcının ses izinlerini kontrol edebilirsin.')}
}
function updateAmbience(now){
  if(!ambience?.on)return;
  const e=camera.matrixWorld.elements,x=mode==='walk'?player.x:camera.position.x,z=mode==='walk'?player.z:camera.position.z;
  ambience.update(x,z,-e[8],-e[10],world.lightPresets[lightIndex].night,now,sailing?.sound,mode==='walk'?player.y:camera.position.y);
}

let firstFrame=true;
function animate(now){
  if(document.hidden){lastTime=now;return}
  updateRock(player.x,player.z,mode==='walk'&&!transit.busy&&transit.far,world.lightPresets[lightIndex].night);
  updateSong(mode==='walk'&&!transit.busy&&!taxi?.busy?world.karatas.musicLevel(player.x,player.y,player.z):0);
  if(!transit?.busy)shine?.update(now);
  updateAmbience(now);
  if(tramBellCool>0)tramBellCool-=.016;
  else if(ambience?.on&&mode==='walk'&&Math.abs(player.z)<25&&Math.random()<.002){tramBellCool=18;sfx.tramBell?.();}
  if(shop?.busy||shine?.busy||events?.busy){lastTime=now;return}
  const dt=Math.min((now-lastTime)/1000||.016,transit.busy ? .2 : .04);lastTime=now;elapsed+=dt;
  if(transit.busy){
    world.update(elapsed,reducedMotion,camera);
    transit.updateRide(dt);
  }else{
    updateCamera(dt);world.update(elapsed,reducedMotion,camera);
    inter?.update(dt);fishing?.update(dt);hoops?.update(dt);karTopu?.update(dt);stall?.update(dt);lift?.update(dt);taxi?.update(dt);events?.update(dt);shop?.update();walletUI?.update();rentals?.update(dt,yaw);ambience?.setMotor?.(rentals?.kind==='motor'?Math.abs(rentals.vel):null);balloon?.update(dt);radar?.update(dt);evim?.update(dt,camera,player,EYE);esya?.update(dt);phone?.update(dt);pets?.update();kidsMatch?.update();bookNotes?.update();culture?.update(dt);if(world.kids&&!world.kids.toast)world.kids.toast=toast;
    if(mode==='walk'&&!sailing?.active&&!inter?.seat)collide?.update(dt,(mx,mz)=>{if(world.canWalk(player.x+mx,player.z))player.x+=mx;if(world.canWalk(player.x,player.z+mz))player.z+=mz});if(characters)characters.update(dt,reducedMotion,camera);
    transit.update();
  }
  chunks?.update(camera);visuals?.update(now);perf?.update();
  avatar?.update(Math.min(.05,dt||.016),{walking:mode==='walk'&&!transit?.busy&&!sailing?.active,firstOnly:firstOnly(),rider:rentals?.rider,canPick:!tour&&!events?.busy});
  coklu?.update(Math.min(.05,dt||.016));
  const near=mode==='overview'?4:.2;
  if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
  // Kuş bakışında şehir 1,5 km uzaktan görülür: sis yalnız bu karede inceltilir.
  const fog=world.scene.fog,fogD=fog?.density;if(fog&&mode==='overview')fog.density=fogD*.3;
  if(lens)lens(world.scene);
  else renderer.render(world.scene,camera);
  if(fog)fog.density=fogD;
  if(!transit.busy&&(mode==='overview'||!transit.far)&&now-lastUI>100){
    updateMarkers();drawMinimap();updateLiveMapLink();gmap?.update();
    if(mode==='walk'&&!tour){const nearby=closestStop(player.x,player.z);if(nearby.distance<23&&(!visited.has(nearby.index)||nearby.index!==currentStop))visit(nearby.index)}
    lastUI=now;
  }else if(!transit.busy&&transit.far&&mode==='walk'&&!tour&&now-lastUI>100){
    // Alsancak rehber kartı açıkken de yakındaki duraklar keşfedilmiş sayılır.
    const nearby=closestStop(player.x,player.z);if(nearby.distance<23&&!visited.has(nearby.index))visit(nearby.index);
    lastUI=now;
  }
  if(firstFrame){firstFrame=false;$('loading').classList.add('loaded');setTimeout(()=>$('loading').hidden=true,700)}
}
