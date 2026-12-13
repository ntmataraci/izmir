import {fromLatLon} from './googlemap.js';

// ankarailkokulu.mp4, 00:21.87. Kamera, kapıdan sokağa doğru 5,4 m ötede.
// u Ulvi Başman boyunca kuzeybatıya, v okuldan karşı dükkânlara doğru artar.
export const schoolPano=[38.4555524,27.1171132];
export const schoolCamera=fromLatLon(...schoolPano);
export const schoolYaw=Math.atan2(31.1,-39.3);
const [X,Z]=schoolCamera,c=Math.cos(schoolYaw),s=Math.sin(schoolYaw);
export const ulvi=(u,v)=>[X+c*u+s*v,Z-s*u+c*v];
export const schoolLocal=(x,z)=>[(x-X)*c-(z-Z)*s,(x-X)*s+(z-Z)*c];
export const schoolGate=ulvi(.8,-5.4);
export const schoolName='Ankara İlkokulu';
export const streetName='Ulvi Başman Sokağı';
export const schoolOutline=[[-283.5,4.2],[-263.8,-27.5],[-256.1,-22.1],[-280.7,18.6],
  [-331.1,-4.6],[-322.4,-23.3],[-315.5,-20.1],[-317.8,-15.4],[-291.7,-3.3],[-293.3,-.3]];

const fronts=[
  [-40,-1,['',4,'7b4530']],[-29,-1,['BAHARAT',4,'6c3828'],['',15,'942b2c']],
  [-32,1,['Ev Dekor',12,'d89a3a']],[-21,1,['Tuana Çeyiz',12,'b9503e']],
  [-13,1,['',13,'dd6f3c']],[-7,1,['Mesut İletişim',15,'222226']],
  [6,1,['Kazan Köfte',7,'282721']],[15,1,['MONASART',12,'ece9dd',1,'523d27']],
  [24,-1,['',9,'a34c2a']],[32,-1,['BAHARAT & KURUYEMİŞ',4,'49362b']],
  [42,1,['ÇARŞI PAZAR',13,'23242a']],[50,-1,['Peynir Diyarı',4,'546635'],['',15,'323739']],
  [82,1,['Aslan Kasap',7,'a82023']],[88,1,['AİLE ÇAY OCAĞI',24,'8e3f2d']],
  [99,-1,['MİGROS',12,'e66c15'],['',12,'767460']],[98,1,['TEKNİK SERVİS',15,'18191b']]
];

export const onUlvi=(x,z)=>{
  const [u,v]=schoolLocal(x,z);
  return u>=-47&&u<=117&&Math.abs(v+2)<8;
};
export function ulviMap(raw){
  const buildings=raw.buildings.map(b=>{
    if(b.n===schoolName)return {...b,p:schoolOutline.flat(),h:8.6,l:2};
    const p=b.p;
    if(!p.some((x,i)=>!(i%2)&&onUlvi(x,p[i+1])))return b;
    const coords=[];
    for(let i=0;i<p.length;i+=2){
      const [u,v]=schoolLocal(p[i],p[i+1]);
      // Sokak eksenine taşmış küçük cepheleri karşıdaki dükkân sırasına çek.
      if(b.s===898&&u>19&&u<27)coords.push(...ulvi(u,v+4.15));
      else if(u>-11&&u<27&&v>-3&&v<2.3)coords.push(...ulvi(u,2.3));
      else coords.push(p[i],p[i+1]);
    }
    return {...b,p:coords,shop:1};
  });
  const roads=raw.roads.map(r=>r.n!==streetName?r:{...r,k:'living_street',w:9,
    p:[...r.p.slice(0,2),...ulvi(-27,-1.3),...ulvi(-14,-1),...ulvi(0,-1.2),...ulvi(23,-1.65),...r.p.slice(4)]});
  return {...raw,buildings,roads};
}

// Her tabelayı yalnızca doğru sırada ve caddeye paralel duvara bağla.
export function ulviFrontage(data){
  const rows=[];
  for(const b of data.buildings){
    if(!b.shop)continue;
    const p=b.p;
    for(let i=0;i<p.length;i+=2){
      const x=p[i],z=p[i+1],a=p[(i+2)%p.length],d=p[(i+3)%p.length];
      const [u,v]=schoolLocal(x,z),[end,w]=schoolLocal(a,d);
      if(!onUlvi((x+a)/2,(z+d)/2)||Math.abs(v-w)>2||Math.abs(end-u)<3)continue;
      for(const [pos,side,...stores] of fronts){
        if((w+v+4)*side<=0||(end-u)*side>=0||pos<Math.min(u,end)||pos>Math.max(u,end))continue;
        rows.push([(x+a)/2,(z+d)/2,...stores]);
      }
    }
  }
  return rows;
}
