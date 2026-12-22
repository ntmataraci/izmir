import {onUlvi,ulviFrontage} from './ulvi-plan.js';
import {camiStores} from './cami-plan.js';
// Cephe orta noktaları oyunun metre cinsinden OSM yerel koordinatlarında.
// Her satır dışarıdan bakıldığında soldan sağa okunur. Son sayı cephe payıdır.
// Street View referansları ve yaklaşık yerleşim kapsamı için bkz. data/carsi-kaynaklar.md.
export const frontage=[
  ...camiStores,
  // İskele tarafından yürürken sol sıra
  [-62.8,-23.5,['Ayla Tantuni',7,'842522',3],['Teknosa',6,'e96d20',4],['Watsons',10,'009da9',4]],
  [-72.1,-33.8,['İpek',11,'783538'],['Mezzo',13,'29262a']],
  [-95.7,-42.9,['Armağan Optik',3,'165e86'],['Bargello',21,'232428']],
  [-101.2,-52.6,['Garanti BBVA',1,'138644',2],['VakıfBank',1,'f1bd32',1,'21242a']],
  [-106.8,-57.6,['Baydöner',7,'b72a20']],
  [-112.2,-62.3,['Blackspade',13,'17171c']],
  [-118,-67.1,['Vodafone',15,'d51a23']],
  [-123.2,-71,['Erler Altın',19,'292725',1,'efcd85']],
  [-150.9,-94.4,['Sakıpağa Dönerevi',7,'963c2b']],
  [-160.6,-103.2,['Chicky & Dany',2,'bb3620']],
  [-168.4,-108.9,['Watsons',10,'00a6b8']],
  [-175.2,-113.3,['LC Waikiki',13,'ece8dd',1,'154986']],
  [-181.1,-117,['',6,'ece8dd']],
  [-188.6,-122,['Mis Döner',7,'ab3525']],
  [-200.1,-130.1,['Ferah Eczanesi',5,'fffbee',1,'c11c29'],['Türk Telekom',15,'144b68']],
  [-206.8,-135.8,['NBB',13,'1f2224'],['Cadde City',6,'2b3335']],
  [-213,-140.4,['Yükseliş',15,'183c66']],
  [-228.1,-150.3,['Suwen',13,'494144',1],['Ziraat Bankası',1,'ce1d2a',3]],
  [-244.2,-154.1,['Koton',13,'242424',11],['',6,'242424',11]],
  [-247,-169.8,['Koton',13,'242424',12],['Bargello',21,'232428',5],['Yükseliş Plus',15,'212c35',5]],
  [-263.4,-183.3,['Penti',13,'f2e9e0',1,'d73f77']],
  [-271.1,-188.5,['Tuğba Kuruyemiş',4,'6b3422']],
  [-293.4,-197.9,['DeFacto',6,'413e39']],
  [-311.6,-209.9,['Cadde City',13,'373833'],['SuperStep',20,'1d2328']],
  // Sağ sıra. Köşe mağazasının iki cephesi var.
  [-62.5,-39.4,['Boğatepe',12,'345346',5],['Cızz Bızz Balıkevi',12,'254960',7],['Türkiye İş Bankası',1,'165195',25]],
  [-86.1,-57.4,['Popeyes',2,'e45c20']],
  [-102.5,-70.5,['Turkcell',15,'174683',1,'ffda4a']],
  [-113.3,-79.1,['Ramo Usta',7,'973724',3],['Atasun Optik',3,'ed601e',5],['Küçük Avcı',4,'58362d',3]],
  [-126,-89.2,['Flormar',10,'19191b'],['Can Kardeşler Kuruyemiş',4,'65312a']],
  [-139.1,-101.1,['Gratis',10,'63259c',6,'ffd63e'],['Evim Pastanesi',14,'682f25',4]],
  [-149.8,-108.3,['Can Mücevherat',19,'1e252d',1,'e1bc73'],['Helvacı Ali',14,'454337']],
  [-170.5,-122.1,['Murat Tırpan',19,'173579']],
  [-164.3,-123,['Murat Tırpan',19,'173579']],
  [-181.9,-131.8,['Kasaba Jeans',6,'232633']],
  [-196.4,-141.2,['Hello Accessories',9,'efe3dc',1,'5c4241']],
  [-205.9,-148.3,['Addax',13,'151617']],
  [-211.4,-153.2,['MAD Parfüm',21,'1c2021']],
  [-220.9,-163.7,['Burger King',2,'b92324']],
  [-225.9,-170.1,['Loya',13,'bcb5a8']],
  [-231.1,-173.6,['Çeşnili Döner',7,'32251d',1,'f4bc45']],
  [-238.8,-175.3,['Greyder',20,'252529',3,'eed2a1'],['Pidematik',7,'a92721',2]],
  [-243.5,-179.1,['Nergis Çiçekçilik',18,'385747']],
  [-250,-183.6,['Deva Eczanesi',5,'fffbee',1,'bd1a25'],['Moda Accessories',9,'443737']],
  [-265.5,-192.9,['Ataköy',20,'352821'],['Vodafone',15,'d51a23']],
  [-286.7,-209.8,['Kaan Optik',3,'21455b',6],['Sümer Satış Mağazası',6,'285d68',5],['Akbank',1,'d82029',10]]
];

// 0–15 carsi-cepheler, 16–24 carsi-vitrinler atlası.
const categories=[
  [/bank|bbva|atm|ptt/,1,'194e78'],[/eczane/,5,'bd2427'],[/kitap|kültür yayın/,8,'234466'],
  [/optik|gözlük/,3,'334d59'],[/kuruyemiş|baharat|çerez/,4,'70412a'],[/kuyum|altın|mücevher|atasay|gold|diamond|pırlanta|saat/,19,'2e2924'],
  [/güzellik|parfüm|perfume|perfumum|bargello/,21,'433039'],[/gratis|mion|watsons|flormar|procsin|kozmetik|yves rocher/,10,'27685f'],
  [/telefon|telekom|turkcell|mobil|vodafone|samsung|gsm|iletişim|elektronik|teknoloji/,15,'1d4663'],
  [/döner|tantuni|kebap|iskender|pide/,7,'903827'],[/pizza|tavuk|burger|popeyes|doyuyo|piliç/,2,'b83922'],
  [/pastane|baklava|helva/,14,'703723'],[/fırın|simit|unlu|börek/,16,'693a24'],[/ayakkabı|superstep|greyder|ataköy|trex spor/,20,'272b2c'],
  [/aksesuar|accessories|çanta/,9,'493739'],[/çiçek|flora/,18,'385747'],[/manav|meyve/,23,'35664b'],[/kahve|coffee|cafe|kafe/,24,'594337'],
  [/jeans|colin|tudors|mavi|defacto|giyim|kumaş/,6,'263951'],[/koton|loya|ipek|lc waikiki|addax|moda|penti|fashion|suwen|spazio|ambar|tekstil/,13,'302d30']
];
export function storeStyle(name){
  const row=categories.find(([pattern])=>pattern.test(name.toLocaleLowerCase('tr-TR')));
  return row?row.slice(1):[12,'414648'];
}
export const inBazaar=(x,z)=>onUlvi(x,z)||x>-421&&x<25&&(Math.abs(z-x*.76-13)<46||(x>-157&&x<-122&&z<-56&&z>-88)||(x>-185&&x<-122&&z>-182&&z<-112));

// Harita etiketini ancak üzerinde durduğu duvara ata. Aynı noktaya yığılmış
// kayıtları başka vitrinlere taşımadan tekilleştir.
export function planShops(signs,data){
  const allFronts=data?[...frontage,...ulviFrontage(data)]:frontage;
  const isPan=t=>t.t==='Pan'&&Math.hypot(t.x+154.8,t.z+157.7)<1;
  const local=signs.filter(t=>!isPan(t)&&inBazaar(t.x,t.z));
  const consumed=new Set(),labels=[],matched=new Set();
  function layout(ax,az,bx,bz){
    const length=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length;
    const mx=(ax+bx)/2,mz=(az+bz)/2,a=Math.atan2(-dz,dx);
    // Hizalanan duvarın eski orta noktası da cephe listesiyle eşleşir (hizala.js).
    const was=data?.eskiOrta?.(mx,mz);
    const fixed=allFronts.find(([x,z])=>Math.hypot(mx-x,mz-z)<.24||was&&Math.hypot(was[0]-x,was[1]-z)<.24);
    const nearby=[];
    for(const t of local){
      const u=(t.x-ax)*dx+(t.z-az)*dz,v=(t.z-az)*dx-(t.x-ax)*dz;
      if(Math.cos(a-t.a)<.98||Math.abs(v-.12)>.24||u<-.17||u>length+.17)continue;
      consumed.add(t);
      if(!nearby.some(p=>p.name===t.t))nearby.push({name:t.t,u});
    }
    let stores;
    if(fixed){matched.add(fixed);stores=fixed.slice(2)}
    else{
      nearby.sort((a,b)=>a.u-b.u);
      const unique=[];
      for(const t of nearby)if(!unique.length||t.u-unique.at(-1).u>=2.6)unique.push(t);
      stores=unique.slice(0,Math.max(1,Math.floor(length/2.5))).map(t=>[t.name,...storeStyle(t.name)]);
    }
    if(!stores.length)stores=[['',12,'4f534f']];
    const total=stores.reduce((sum,t)=>sum+(t[3]??1),0);
    let u=0;
    return stores.map(([name,tile,bg,weight=1,fg='fffaf0'])=>{
      const width=length*weight/total,center=u+width/2;
      u+=width;
      const x=ax+dx*center,z=az+dz*center;
      if(name)labels.push({x:x-dz*.12,z:z+dx*.12,a,w:width-.08,y:3.64,t:name,bg:'#'+bg,fg:'#'+fg});
      return {name,x,z,a,width,tile,bg:parseInt(bg,16)};
    });
  }
  return {layout,labels,matched,consumed,all:()=>[
    ...labels,...signs.filter(t=>!consumed.has(t)&&t.t!=='Batı İskele'&&!isPan(t))
  ]};
}
