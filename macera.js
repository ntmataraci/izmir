import {STOPS} from './route.js';

// Her odak, kırpılmamış sahne genişliği ve yüksekliğinin yüzdesi olarak saklanır.
const stops=[
  [1,54,49,'Vapur iskelesi','Üst güverte','İskeledeki banktan körfeze bak. Vapuru takip edersen karşı kıyının siluetini görebilirsin.'],
  [2,59,56,'Karşıyaka sahili','Kıyıda bekleyiş','Katlanır sandalye kıyıda. Balıkçının oltası suya doğru uzanıyor.'],
  [5,50,57,'Anayasa Meydanı','Bronz kuşak','Beyaz plakaların ortasındaki kuşakta kadınların yaşamından sahneler var. Anıtın çevresini yürüyerek dolaşabilirsin.'],
  [6,50,52,'İnsan Hakları Anıtı','Göğe uzanan yol','Kapının içindeki yolun kesik çizgilerini aşağıdan yukarıya doğru izle.'],
  [7,49,53,'Batı İskele','Sarı tentenin ardı','Açık kapının ardında ahşap bir bar var. İçerideki masalara yaklaşmak için 3B yürüyüşe geç.','İçeri gir'],
  [18,55,64,'İskele Meydanı','Vapurdan önce','Cam tezgâhta gevrekler dizili. Arkada Karşıyaka yazısının altında yolcular vapuru bekliyor.'],
  [16,86,36,'İskeleden çarşıya','Yaya ışığı','Geri sayımın ardından yayalara yeşil yanıyor. 3B turda diğer yayalarla birlikte karşıya geçip kitapçıya kadar yürüyebilirsin.','Geçitten kitapçıya yürü'],
  [3,81,54,'Çarşı girişi','Bayrakların altında','Girişte solda turuncu Teknosa tabelası, sağda bankanın önündeki ahşap gölgelik var.'],
  [19,25,61,'1690 Sokak','Kuruyemişçi köşesi','Çizgili tentenin altında kuruyemiş kasaları, karşıda döner tezgâhları var. Masaların arasından sokağın ilerisine doğru yürü.','1690 Sokak’ta yürü'],
  [20,42,50,'M. Kemalpaşa Camii','1722 Sokak’ın sonu','Yeşil camlı kemerin üzerinde gri kubbe yükseliyor. Çarşıdan gelirken kuyumcuları ve yeşil şemsiyeli kafeyi geçiyorsun.','Çarşıdan camiye yürü'],
  [17,42,47,'Pan Kitabevi','Tiyatro Sokağı','Masanın arkasındaki açık kapıdan gir. Vitrindeki yeni kitaplara ve içerideki raflara göz atabilirsin.','Kitabevine gir'],
  [4,28,51,'Kemal Paşa Caddesi','Vitrinler','Zemin kattaki camlarda sokağın diğer tarafı yansıyor. Biraz yukarıda eski apartmanların pencereleri başlıyor.'],
  [21,41,48,'Alaybey İZBAN','Migros’un arka sokağı','Şemsiyelerin arasındaki mavi İZBAN tabelasını bul. Çıtırım Döner’in önünden geçen yaya yolu istasyona çıkıyor.','İstasyona yürü'],
  [13,34,23,'Ankara İlkokulu','Ulvi Başman Sokağı','Mavi tabelanın altından avluya bak. Renkli pencere çerçevelerinin arasında kırmızı bayrak asılı.','Avluya yürü'],
  [12,54,62,'Gülbahçe Camii','Revak','Küçük kubbelerin altındaki kemerler gölgeli girişe açılıyor.'],
  [8,55,39,'1705 Sokak · No. 26','Balkondaki bayrak','Çamla geniş yapraklı ağacın arasından yukarı bak. Kırmızı bayrağın hemen altında bahçe duvarını saran sarmaşıklar var.','1705’ten 1851/2’ye yürü'],
  [14,49,52,'Kule Sakinleri','Cam kapının ardı','Vitrinin üzerindeki müzik aletleri panosunu bul. Masanın etrafındaki grup bir sonraki oyuncuyu bekliyor.','Masaya otur'],
  [15,50,63,'FRP masası','Zar sırası sende','Masada bir oyun haritası, minyatürler ve zarlar var. 3B masaya geçip R ile yirmi, F ile on yüzlü zar atabilirsin.','Zar atmaya geç'],
  [10,59,58,'1851/3 Sokak','Nevzatbey Apartmanı','Ahşap kaplama kapının üzerinden cam cumbaya kadar devam ediyor. Komşu binanın girişini de görebiliyor musun?'],
  [11,47,46,'Karşıyaka Lisesi','Okulun bahçesi','Ağaç gölgelerinin arasından giriş saçağına bak. Okul adı lacivert tabelada.'],
  [9,79,78,'1851/2 Sokak','Sokağın kedisi','Beyaz bahçe çitinin dibindeki sarmanı gördün mü? Ağaç gölgeleri kaldırımın üzerinden yolun ortasına kadar uzanıyor.']
].map(([id,x,y,title,heading,body,action])=>({id,x,y,title,heading,body,action,src:'./models/macera/'+id+'.jpg'}));
const $=id=>document.getElementById(id);
const view=$('view'),stage=$('stage'),frame=$('frame'),detail=$('detail'),book=$('book'),note=$('note');
const key='ksk-album-v1',collected=new Set();
try{for(const id of JSON.parse(localStorage.getItem(key)||'[]'))if(stops.some(s=>s.id===id))collected.add(id)}catch{}
const find=id=>stops.findIndex(s=>s.id===id);
const number=n=>String(n).padStart(2,'0');
let index=0,scene,request=0,zoom=1,dx=0,dy=0,drag=null;
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));

function layout(center=false){
  const img=$('scene');
  if(!scene||!img.naturalWidth)return;
  const w=stage.clientWidth,h=stage.clientHeight,aspect=img.naturalWidth/img.naturalHeight;
  const width=Math.max(w,h*aspect)*zoom,height=width/aspect;
  if(center){
    dx=width*(.5-scene.x/100);
    dy=height*(.5-scene.y/100);
    if(!note.hidden && w<980)dy-=Math.min(h*.2,note.offsetHeight*.55);
  }
  dx=clamp(dx,(w-width)/2,(width-w)/2);
  dy=clamp(dy,(h-height)/2,(height-h)/2);
  frame.style.width=width+'px';
  frame.style.height=height+'px';
  frame.style.transform='translate('+((w-width)/2+dx)+'px,'+((h-height)/2+dy)+'px)';
}
function changeZoom(factor,x=innerWidth/2,y=innerHeight/2){
  const old=zoom;
  zoom=clamp(zoom*factor,1,3.4);
  dx=(dx-x+innerWidth/2)*zoom/old+x-innerWidth/2;
  dy=(dy-y+innerHeight/2)*zoom/old+y-innerHeight/2;
  layout();
}
function refresh(){
  $('count').textContent=collected.size+' / '+stops.length;
  const saved=collected.has(scene.id);
  detail.classList.toggle('saved',saved);
  detail.querySelector('use').setAttribute('href',saved?'#check':'#camera');
  detail.setAttribute('aria-label',saved?'Albüm notunu oku':'Ayrıntıyı albüme ekle');
  $('tip').textContent=saved?'Bu kare albümünde.': 'Kamera simgesine dokun, ayrıntıyı albümüne ekle.';
  $('progress').textContent=collected.size===stops.length?'Bütün kareleri topladın. Karşıyaka albümün tamamlandı.':collected.size+' / '+stops.length+' kare topladın. Bir sahne seçerek oraya gidebilirsin.';
  for(const [i,button] of [...$('gallery').children].entries()){
    button.classList.toggle('saved',collected.has(stops[i].id));
    button.setAttribute('aria-current',String(i===index));
  }
}
function clean(enabled){
  view.classList.toggle('clean',enabled);
  $('hide').setAttribute('aria-label',enabled?'Arayüzü göster':'Arayüzü gizle');
  $('hide').title=(enabled?'Arayüzü göster':'Arayüzü gizle')+' (H)';
}
function reset(){
  view.classList.remove('inspect');note.hidden=true;
  zoom=1;dx=dy=0;layout(true);
}
async function show(i){
  const token=++request;
  index=(i+stops.length)%stops.length;
  scene=stops[index];drag=null;clean(false);reset();
  const next=stops[(index+1)%stops.length];
  $('walk').href='./index.html?durak='+scene.id;
  $('title').textContent=scene.title;
  $('category').textContent=number(index+1)+'  /  '+STOPS[scene.id-1].category;
  $('next').querySelector('span').textContent=next.title;
  $('prev').title=stops[(index+stops.length-1)%stops.length].title;
  document.title=scene.title+' · Karşıyaka';
  history.replaceState(null,'','?durak='+scene.id);
  stage.classList.add('busy');detail.hidden=true;
  $('message').hidden=true;
  refresh();
  const img=new Image();
  img.alt=scene.title+' — temsili oyun sahnesi';img.draggable=false;img.id='scene';
  img.src=scene.src;
  try{await img.decode()}catch{
    if(token!==request)return;
    $('message').textContent='Bu kare yüklenemedi. Başka bir durak seçebilirsin.';
    $('message').hidden=false;return;
  }
  if(token!==request)return;
  $('scene').replaceWith(img);
  detail.style.left=scene.x+'%';detail.style.top=scene.y+'%';
  detail.classList.toggle('low',scene.y>68);
  detail.hidden=false;layout(true);
  stage.classList.remove('busy');
  const preload=new Image();preload.src=next.src;
}
function inspect(){
  if(detail.hidden)return;
  const first=!collected.has(scene.id);
  collected.add(scene.id);
  try{localStorage.setItem(key,JSON.stringify([...collected]))}catch{}
  $('stamp').textContent=collected.size===stops.length?'Albüm tamamlandı':first?'Albüme eklendi':'Albümden';
  note.querySelector('h2').textContent=scene.heading;
  note.querySelector('p').textContent=scene.body;
  $('action').textContent=(scene.action||'Burada 3B yürü')+' →';
  const actions={8:'tur=1705',13:'tur=ankara',14:'durak=15',16:'tur=gecit',17:'tur=kitabevi',19:'tur=1690',20:'tur=camii',21:'tur=alaybey'};
  $('action').href=actions[scene.id]?'./index.html?'+actions[scene.id]:$('walk').href;
  view.classList.add('inspect');note.hidden=false;
  refresh();zoom=1.85;layout(true);$('back').focus({preventScroll:true});
}
for(const [i,s] of stops.entries()){
  const b=document.createElement('button'),img=new Image();
  img.alt='';img.loading='lazy';img.src=s.src;
  b.append(img,s.title);
  b.onclick=()=>{book.close();show(i)};
  $('gallery').append(b);
}
detail.onclick=inspect;
$('back').onclick=()=>{reset();detail.focus({preventScroll:true})};
$('album').onclick=()=>book.showModal();
$('close-book').onclick=()=>book.close();
$('next').onclick=()=>show(index+1);
$('prev').onclick=()=>show(index-1);
$('hide').onclick=()=>clean(!view.classList.contains('clean'));
stage.addEventListener('pointerdown',e=>{
  if(e.target.closest('button')||drag)return;
  stage.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx,dy};
});
stage.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  dx=drag.dx+e.clientX-drag.x;dy=drag.dy+e.clientY-drag.y;layout();
});
stage.addEventListener('lostpointercapture',()=>drag=null);
stage.addEventListener('wheel',e=>{e.preventDefault();changeZoom(Math.exp(-e.deltaY*.0014),e.clientX,e.clientY)},{passive:false});
stage.addEventListener('dblclick',e=>{if(!e.target.closest('button'))zoom>1?reset():changeZoom(2,e.clientX,e.clientY)});
addEventListener('resize',()=>layout(true));
addEventListener('keydown',e=>{
  if(book.open||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
  if(['ArrowRight','ArrowUp','KeyW','KeyD'].includes(e.code))show(index+1);
  if(['ArrowLeft','ArrowDown','KeyA','KeyS'].includes(e.code))show(index-1);
  if(e.code==='KeyH'&&note.hidden)$('hide').click();
  if(e.code==='KeyE'&&note.hidden&&!view.classList.contains('clean'))inspect();
  if(e.code==='Escape'){clean(false);reset()}
  if(e.key==='+')changeZoom(1.3);
  if(e.key==='-')changeZoom(1/1.3);
});
const requested=find(Number(new URLSearchParams(location.search).get('durak')));
show(requested<0?find(8):requested);
