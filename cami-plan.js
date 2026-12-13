// Yerel u ekseni caminin sağına, v ekseni Kemal Paşa Caddesi'ne yönelir.
// 1722 Sokak'taki üç panorama arasındaki ortalama doğrultu.
export const camiYaw=145.12*Math.PI/180;
const c=Math.cos(camiYaw),s=Math.sin(camiYaw);
export const point=(u,v)=>[-155+c*u+s*v,-52-s*u+c*v];
const left=point(-5.6,36),cafe=point(-5.6,14.2),right=point(4.2,36.4);
const akay=point(4.2,24.6),liz=point(4.2,15);
const mid=(a,b,...shops)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,...shops];
export const camiStores=[
  mid([-125.3,-72.8],left,['Efes',19,'b2967a',1,'3e291a']),
  mid(left,cafe,['EFES',19,'b2967a',12,'3e291a'],['',24,'1b4c35',10]),
  mid(liz,akay,['Liz Kuyumculuk',19,'d6c9aa',3,'735638'],['ECZANE',5,'edece5',3,'bd1928'],['AKAY',19,'312126',4,'efcd89']),
  mid(akay,right,['Siena Gold',19,'212423',4,'ddaa72'],['mardeluz',19,'292631',4],['Mira Diamond',19,'272d81',4]),
  mid(right,[-147.1,-91.5],['Mira Diamond',19,'272d81',4],['',19,'232123',7])
];
export function refineCamiArea(raw){
  // Yalnızca sokağa bakan kenarları düzenle. Ham veriyi ve gözlem noktalarını koru.
  const buildings=raw.buildings.map(b=>{
    const p=b.p;
    if(b.s===647&&p[0]===-125.3)return {...b,p:[...p.slice(0,2),...left,...cafe,...p.slice(2)]};
    if(b.s===870&&p[0]===-154.2)return {...b,p:[...p.slice(0,4),...akay,...right,...p.slice(6)]};
    if(b.s===995&&p[0]===-156.6)return {...b,p:[...p.slice(0,2),...liz,...akay,...p.slice(2)]};
    if(b.t==='mosque'&&b.n==='M. Kemalpaşa Camii')return {...b,carsiCami:true,
      p:[[-9,1],[13,1],[13,-14],[-9,-14]].flatMap(([u,v])=>point(u,v))};
    return b;
  });
  const roads=[...raw.roads,{k:'living_street',n:'1722. Sokak',w:10.4,
    p:[...point(-.4,42.3),...point(-.5,25.6),...point(.15,15.4),...point(.15,9)]}];
  const replaced=new Set(['Mira Diamond',"Colin's",'Önder Pırlanta','A&C Kuyumculuk','Siena Gold','Akay','Liz Kuyumculuk','Efes']);
  const signs=raw.signs.filter(t=>!replaced.has(t.t)||Math.hypot(t.x+143,t.z+76)>23);
  return {...raw,buildings,roads,signs};
}
