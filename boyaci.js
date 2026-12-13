// İskelenin denize bakan salonunda, ilk durağın karşısında.
export const stand={x:32.55,z:45.55,yaw:Math.atan2(-2.55,-3.55)};
const c=Math.cos(stand.yaw),s=Math.sin(stand.yaw);
export function atStand(x,z){
  const a=x-stand.x,b=z-stand.z;
  return Math.abs(a*c-b*s)<1.22 && Math.abs(a*s+b*c+.33)<1;
}

export function buildStand({floor,box,cyl,textSign}){
  const wood=0x71391e,oak=0x9a5330,brass=0xcea251,ink=0x163e39,leather=0x352419;
  const pt=(a,b)=>[stand.x+a*c+b*s,stand.z-a*s+b*c];
  function part(color,a,h,b,w,y,d,rx=0){
    const [x,z]=pt(a,b);box(color,x,floor+h,z,w,y,d,stand.yaw,rx);
  }
  function tin(color,a,h,b,r,y){
    const [x,z]=pt(a,b);cyl(color,x,floor+h,z,r,y);
  }
  function label(t,y,b,w,h){
    const [x,z]=pt(0,b);textSign(t,x,floor+y,z,w,h,stand.yaw,'#143831','#ffe6a3');
  }
  // Ceviz sandık, pirinç çıtalar ve tabure.
  part(wood,0,.33,0,1.83,.49,.61);
  for(const y of [.12,.565])part(brass,0,y,0,1.88,.047,.65);
  for(const a of [-.85,-.35,.35,.85]){
    part(brass,a,.33,.314,.045,.47,.024);
    for(const b of [-.23,.23])part(leather,a,.06,b,.088,.12,.088);
  }
  for(const a of [-.6,.6]){
    for(const h of [.226,.437]){
      part(oak,a,h,.311,.415,.18,.03);
      part(brass,a,h,.345,.094,.026,.052);
    }
  }
  part(ink,0,.337,.315,.65,.36,.029);label('BOYACI',.34,.334,.62,.225);
  part(oak,0,.436,-.914,.51,.11,.42);part(leather,0,.515,-.914,.51,.075,.415);
  for(const a of [-.19,.19])for(const b of [-.76,-1.07])part(wood,a,.22,b,.06,.44,.06);
  tin(brass,0,.704,.05,.069,.245);tin(wood,0,.607,.05,.135,.039);
  part(brass,0,.838,.05,.21,.075,.39,-.13);
  part(leather,0,.89,.05,.19,.046,.38,-.13);
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const a=side*(.29+i*.167);
      tin([leather,0x983931,ink,0x283645][i],a,.65,.123,.071,.114);
      tin(brass,a,.716,.123,.074,.024);
      tin(ink,a,.731,.123,.049,.007);
    }
    part(leather,side*.53,.635,-.115,.27,.072,.11);
    part(oak,side*.53,.691,-.115,.285,.047,.126);
    part(brass,side*.887,1.08,-.24,.036,1.05,.036);
  }
  part(brass,0,1.69,-.24,1.88,.37,.067);
  label('AYAKKABI BOYASI',1.69,-.198,1.81,.312);
}

export const steps=[
  ['Tozları fırçala','Fırça','ASD','DSA'],
  ['Islak bezle temizle','Islak bez','SAD','SDA'],
  ['Kuru bezle kurula','Kuru bez','DSA','ASD'],
  ['Boyayı sür','Boya','ADS','DAS'],
  ['Cilayı parlat','Cila','DAS','SAD']
];

// Her müşteri için bir kez, iş başlamadan önce kontrol edilir.
export const specialCustomer=(value,random=Math.random)=>value<=0 && random()<.30;

// Özel işte her vuruş X ile tamamlanır. Hatalı nota tekrarlanır.
export function newJob(random=Math.random,special=false){
  const sequence=steps.map(row=>{
    const pattern=row[2+Math.floor(random()*2)];
    return special?[...pattern].map(k=>k+'X').join(''):pattern;
  });
  let deadline=null,hits=0,misses=0,result=null;
  return {
    get hits(){return hits},
    get misses(){return misses},
    get result(){return result},
    get stage(){return Math.min(4,Math.floor(hits/3))},
    get pattern(){return sequence[this.stage]},
    get waitingX(){return deadline!==null},
    get limit(){return deadline??.66},
    restartBeat(){deadline=null},
    get index(){return (hits%3)*(special?2:1)+Number(this.waitingX)},
    get key(){return this.pattern[this.index]},
    get period(){return [1650,1520,1400,1280,1150][this.stage]},
    press(key,progress){
      if(result)return;
      const ok=key===this.key && progress>=.38 && progress<=this.limit;
      if(!ok){misses++;deadline=null}
      else if(special&&!this.waitingX)deadline=progress+350/this.period;
      else {hits++;deadline=null}
      if(hits===15||misses===3)this.finish();
      return ok;
    },
    finish(){
      if(result)return;
      if(special){
        result={special:true,win:hits===15};
        return result;
      }
      const die=Math.floor(random()*6)+1;
      result={die,amount:die*(hits===15?10:-50)};
      return result;
    }
  };
}
