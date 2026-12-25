const tau=2*Math.PI,cos=Math.cos,sin=Math.sin;
const stone=0xe5dece,iron=0x29484c,wood=0xac7146,blue=0x168e98,red=0xce5042,gold=0xf2b33f,leaf=0x59813c;

// Kuyruktan buruna eliptik kesitler. Beş gövde ve yüzgeçleri tek çizimde.
function monument({T,scene,put,lowPower},x,z){
  const pos=[],colors=[],indices=[],N=lowPower?12:22;
  const dark=new T.Color(0x24586b),light=new T.Color(0xe1f3ec),eye=new T.Color(0x10232c);
  const profile=[[-1.88,-.38,.05,.035],[-1.62,-.33,.13,.095],[-1.25,-.15,.17,.14],
    [-.82,.025,.235,.215],[-.4,.125,.32,.29],[0,.16,.38,.34],[.42,.14,.39,.35],
    [.78,.09,.35,.32],[1.06,.04,.285,.267],[1.23,.01,.21,.21],[1.33,-.05,.115,.154],
    [1.45,-.087,.075,.124],[1.72,-.105,.054,.078],[1.78,-.1,.012,.015]];
  for(let k=0;k<5;k++){
    const a=k*2.22,tilt=.64+k*.114,scale=1-k*.048;
    const reach=1.82*cos(tilt)+.35*sin(tilt)+.18,base=1.05+k*.82;
    function vertex(u,v,w,c){
      const r=scale*(reach+u*cos(tilt)-v*sin(tilt));
      pos.push(r*cos(a)+w*scale*sin(a),base+scale*(u*sin(tilt)+v*cos(tilt)+1.82*sin(tilt)+.35*cos(tilt)),w*scale*cos(a)-r*sin(a));
      colors.push(c.r,c.g,c.b);return pos.length/3-1;
    }
    for(let i=0;i<profile.length;i++){
      const [u,v,h,w]=profile[i];
      for(let j=0;j<N;j++){
        const t=tau*j/N,c=dark.clone().lerp(light,T.MathUtils.smoothstep(-cos(t),-.24,.8));
        const id=vertex(u,v+h*cos(t),w*sin(t),c),next=id+(j===N-1?1-N:1);
        if(i)indices.push(id-N,next-N,id,id,next-N,next);
        if((!i||i===profile.length-1)&&j>0&&j<N-1)
          indices.push(id-j,...(i?[id,next]:[next,id]));
      }
    }
    // Çift taraflı, ortası kabarık orak biçimli yüzgeçler.
    function fin(loop,center,thick){
      const rim=loop.map(p=>vertex(...p,dark));
      for(const side of [-1,1]){
        const id=vertex(...center.map((v,i)=>v+side*thick[i]),dark);
        rim.forEach((q,i)=>indices.push(id,...(side>0?[q,rim[(i+1)%rim.length]]:[rim[(i+1)%rim.length],q])));
      }
    }
    fin([[-.72,.22,0],[-.48,.56,0],[-.62,.94,0],[-.32,.82,0],[.14,.46,0]],[-.33,.58,0],[0,0,.068]);
    for(const s of [-1,1]){
      fin([[.74,.04,.21*s],[.51,-.19,.54*s],[-.02,-.46,.83*s],[.16,-.2,.48*s],[.19,.01,.24*s]],
        [.38,-.16,.46*s],[0,.05,0]);
      fin([[-1.46,-.31,0],[-1.64,-.31,.43*s],[-2.02,-.23,.72*s],[-1.93,-.36,.32*s],[-1.84,-.39,0]],
        [-1.76,-.32,.27*s],[0,.055,0]);
      const pupil=vertex(1.04,.02,s*.287,eye);
      for(let i=0;i<8;i++){
        const t=tau*i/8,id=vertex(1.04+.043*cos(t),.02+.035*sin(t),s*.278,eye);
        if(i)indices.push(pupil,id-1,id);
        if(i===7)indices.push(pupil,id,pupil+1);
      }
    }
  }
  // Kaideyi kuyruklara bağlayan, yukarı doğru incelen dalga kıvrımları.
  const foam=new T.Color(0xe5f5f2),water=new T.Color(0x3799a6);
  for(let i=0;i<=32;i++)for(let j=0;j<N;j++){
    const t=i/32,a=tau*j/N,f=(1+cos(3*a-10*t))/2;
    const r=(.72-.49*t)*(.84+.37*f),id=pos.length/3,next=id+(j===N-1?1-N:1);
    pos.push(r*cos(a),.97+3.73*t+.16*t*f,r*sin(a));
    colors.push(...water.clone().lerp(foam,.16+.84*f*f).toArray());
    if(i)indices.push(id-N,id,next-N,id,next,next-N);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.33,metalness:.38,side:T.DoubleSide}));
  mesh.position.set(x,0,z);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  const tier=(c,y,r,h)=>put('cyl',c,x,y,z,r,h,r);
  tier(stone,.135,4.65,.27);tier(iron,.335,4.39,.13);tier(stone,.475,4.45,.15);
  tier(0x449fab,.558,4.1,.025);tier(stone,.73,1.24,.35);tier(blue,.97,.89,.16);
  tier(0xbde9ed,4.68,.22,.08);
}

export function buildDogu(ctx){
  const {B,T,hash,free,pip,area,coastD,lowPower,put,bench,textSign}=ctx;
  const solids=[],used=[],limit=lowPower?1750:3500;
  let budget=limit;
  const parks=B.areas.filter(a=>['square','green'].includes(a.k)&&a.p.some(p=>p[0]>-2130));
  const mark=B.marks.dolphins;
  function vacant(x,z,r){
    return x-r>=-2130&&x+r<=-1061&&!used.some(([a,b,d])=>(a-x)**2+(b-z)**2<(r+d+.65)**2)&&free(x,z,r);
  }
  if(mark&&vacant(...mark,4.65)){
    monument(ctx,...mark);used.push([...mark,6]);solids.push([...mark,4.48]);budget-=7;
  }
  // Yerleşimin tüm ayak izini ayır. Oturma yerleri de bank kayıtlarına girer.
  function place(kind,x,z,a,r){
    used.push([x,z,r,kind]);
    const at=(u,v)=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)];
    function part(type,c,u,y,v,w,h,d,roll=0){
      const [X,Z]=at(u,v);
      put(type,c,X,y,Z,w,h,d,0,a,roll);budget--;
    }
    const box=(...args)=>part('box',...args);
    const pole=(c,u,v,h,w=.06)=>part('cyl',c,u,h/2,v,w,h,w);
    const solid=(u,v,d)=>solids.push([...at(u,v),d]);
    function seat(u,v,sea=true){bench(...at(u,v),a,0,sea);budget-=sea?6:10;solid(u,v,.57)}
    function label(t,y,v,w,h){
      const [X,Z]=at(0,v);textSign(t,X,y,Z,w,h,a,'#20484a','#fff2d5');
    }
    const sides=[-1,1],accent=hash(x+z)>.5?blue:red;
    if(kind==='seat'){seat(0,0,coastD(x,z)<70);return}
    if(kind==='flowers'){
      part('cyl',stone,0,.18,0,r-.1,.36,r-.1);
      part('cyl',leaf,0,.37,0,r-.23,.13,r-.23);
      for(let j=0;j<15;j++){
        const t=j*2.4,d=(r-.44)*Math.sqrt(j/15);
        part('ico',j%3?accent:gold,d*cos(t),.49+.09*hash(x+j),d*sin(t),.32,.21,.32);
      }
      solid(0,0,r-.2);
    }else if(kind==='info'){
      for(const s of sides)pole(iron,s*.96,0,2.3);
      box(wood,0,1.63,0,2.18,1.31,.13);
      label('BOSTANLI  •  SAHİL',1.99,.074,2,.46);
      label(x<-1700?'Bostanlı Vapur İskelesi':'Uçan Yunuslar Anıtı',1.45,.075,2,.53);
      solid(0,0,.88);
    }else if(kind==='bike'){
      for(let i=-2;i<=2;i++){
        for(const s of sides)pole(iron,i*.79,s*.37,.82,.04);
        box(iron,i*.79,.82,0,.08,.08,.82);solid(i*.79,0,.36);
      }
    }else if(kind==='shade'){
      for(const s of sides)for(const t of sides){
        pole(wood,s*2.15,t*1.32,2.83,.12);solid(s*2.15,t*1.32,.17);
      }
      for(const s of sides)box(iron,0,2.78,s*1.32,5,.18,.19);
      for(let j=-6;j<=6;j++)box(wood,j*.39,2.95,0,.23,.15,3.55);
      seat(-1.15,-.65);seat(1.15,-.65);
    }else if(kind==='kiosk'){
      box(stone,0,1.36,0,3.85,2.72,2.6);
      box(iron,0,1.65,1.31,3.25,1.38,.08);
      for(const s of sides)box(wood,s*1.48,1.65,1.38,.21,1.42,.12);
      box(wood,0,1,1.54,3.6,.15,.55);
      box(accent,0,2.87,.27,4.32,.32,3.65);
      label('BÜFE',2.53,1.37,1.95,.39);
      for(let i=-1;i<=1;i++)solid(i*1.22,0,1.29);
    }else if(kind==='play'){
      part('cyl',0xbb7559,0,.067,0,4,.062,4);
      // Kule, basamaklar, oluklu kaydırak ve çift salıncak.
      for(const s of sides)for(const t of sides)pole(blue,-1.6+s*.67,-1.3+t*.67,2.94,.085);
      box(gold,-1.6,1.42,-1.3,1.55,.17,1.55);
      part('cone',red,-1.6,3.36,-1.3,1.22,.95,1.22);
      for(let i=0;i<5;i++)box(wood,-2.39-i*.22,.65-i*.12,-1.3,.26,1.30-i*.24,.85);
      box(gold,.36,.84,-1.3,2.98,.1,.93,-.46);
      for(const s of sides)box(red,.36,.96,-1.3+s*.49,2.98,.24,.085,-.46);
      for(const s of sides){
        pole(blue,1.82*s,1.6,2.54,.09);solid(1.82*s,1.6,.13);
        box(red,.82*s,.55,1.6,.77,.11,.41);
        for(const t of sides)box(iron,.82*s+t*.33,1.55,1.6,.032,2,.032);
      }
      box(gold,0,2.56,1.6,3.95,.16,.16);
      solid(-1.6,-1.3,.92);solid(.5,-1.3,.61);
    }else if(kind==='gym'){
      for(const s of sides){
        pole(blue,-1.52+s*.77,0,2.27,.09);solid(-1.52+s*.77,0,.13);
        pole(blue,1.34,s*.48,1.15,.08);
        box(gold,1.34,1.18,s*.48,2.16,.09,.09);
        for(const t of sides)pole(blue,1.34+t*.98,s*.48,1.14);
      }
      box(gold,-1.52,2.26,0,1.78,.1,.1);solid(1.34,0,.73);
    }else if(kind==='fish'){
      seat(0,-.63);
      for(const s of sides){
        pole(iron,s*.8,.5,.73);
        const [X,Z]=at(s*.8,1.65),rot=new T.Euler().setFromRotationMatrix(
          new T.Matrix4().makeRotationY(a).multiply(new T.Matrix4().makeRotationX(.78)));
        put('cyl',gold,X,1.89,Z,.022,3.22,.022,rot.x,rot.y,rot.z);budget--;
        box(wood,s*.8,.74,.5,.14,.09,.21);
      }
      part('cyl',blue,0,.24,.56,.23,.48,.23);
    }else if(kind==='table'){
      pole(iron,0,0,.78);
      part('cyl',wood,0,.8,0,.46,.08,.46);
      for(const s of sides){
        pole(iron,s*.77,0,.45,.085);
        box(accent,s*.77,.46,0,.44,.09,.47);
        box(accent,s*.96,.69,0,.065,.46,.46);
      }
      if(hash(x-z)>.57){
        pole(stone,0,0,2.33,.035);part('cone',accent,0,2.45,0,1.13,.48,1.13);
      }
      solid(0,0,.84);
    }
  }
  const sizes={play:4.15,gym:2.7,shade:3.2,kiosk:3.1,flowers:1.65,info:1.2,bike:1.95,fish:1.94,seat:1.22,table:1.16};
  const costs={play:24,gym:11,shade:31,kiosk:7,flowers:17,info:3,bike:15,fish:13,seat:10,table:10};
  const spacing={kiosk:275,gym:145,play:155,shade:68,bike:70};
  const fits=(x,z,r,p)=>pip(x,z,p)&&p.every((q,i)=>ctx.segDist(x,z,...q,...p[(i+1)%p.length])[0]>=r);
  function tryAt(kind,x,z,a,p){
    const r=sizes[kind];
    if(spacing[kind]&&used.some(([u,v,,k])=>k===kind&&(u-x)**2+(v-z)**2<spacing[kind]**2))return false;
    if(budget<costs[kind]||p&&!fits(x,z,r,p)||!vacant(x,z,r))return false;
    place(kind,x,z,a,r);return true;
  }
  // Anıtın çevresinden iskele meydanına. Yol ya da ray denk gelirse yakında başka yer ara.
  function around(kind,x,z,a,range=18){
    for(let j=0;j<95;j++){
      const t=j*2.4,d=range*Math.sqrt(j/95);
      if(tryAt(kind,x+d*cos(t),z+d*sin(t),a))return true;
    }
    return false;
  }
  if(mark){
    const [x,z]=mark;
    for(const [kind,u,v] of [['play',-28,5],['gym',22,7],['shade',-15,14],['kiosk',-39,-7],
      ['bike',13,-6],['info',-10,-4],['flowers',-8,4],['flowers',6,7],['seat',8,-5],['seat',-4,-9]])
      around(kind,x+u,z+v,-.36,12);
  }
  around('info',-1904,201,-.5);
  around('bike',-1919,186,-.5);
  around('shade',-1899,212,-.5);
  // Kıyı boyunca eşit aralıkla örnekle, keskin liman dönüşlerini atla.
  let run=0,index=0;
  const sequence=['shade','flowers','gym','seat','bike','flowers','play','seat','kiosk','flowers','seat'];
  for(let i=1;i<B.coast.length;i++){
    const [x,z]=B.coast[i-1],[X,Z]=B.coast[i],L=Math.hypot(X-x,Z-z);
    if(X<-1850||x>-1080||X-x<L*.61||!L)continue;
    const dx=(X-x)/L,dz=(Z-z)/L,a=Math.atan2(-dz,dx);
    for(;run<L;run+=lowPower?26:16){
      const u=x+run*dx,v=z+run*dz,k=index++;
      if(k%5===1)for(const d of [2.25,2.7,3.2,4]){
        if(tryAt('fish',u+dz*d,v-dx*d,a))break;
      }
      if(Math.hypot(u+1433,v-447)<49)continue;
      const kind=sequence[k%sequence.length];
      for(const d of [16,21,26,12,31]){
        const px=u+dz*d,pz=v-dx*d;
        if(parks.some(o=>pip(px,pz,o.p))&&tryAt(kind,px,pz,a))break;
      }
    }
    run-=L;
  }
  // Sadece geniş kaldırımlarda, giriş aksı dışında ve önünde en az 1,6 m geçişle.
  const cafes=[];
  for(const b of B.buildings){
    if(!b.shop)continue;
    for(const i of b.f||[]){
      const [x,z]=b.p[i],[X,Z]=b.p[(i+1)%b.p.length],L=Math.hypot(X-x,Z-z);
      if(x<-2130||x>-1061||L<6)continue;
      const tenants=(b.g||[]).filter(q=>q[0]===i);
      if(tenants.length&&!tenants.some(q=>/^(cafe|coffee|restaurant|bar|fast_food|ice_cream)$/.test(q[2])))continue;
      cafes.push({x,z,L,dx:(X-x)/L,dz:(Z-z)/L,key:hash(b.s+i*.57)+(tenants.length?0:1)});
    }
  }
  cafes.sort((a,b)=>a.key-b.key);
  let tables=0;
  for(const {x,z,L,dx,dz} of cafes){
    if(tables>=(lowPower?23:50))break;
    for(const t of [2,L-2]){
      const u=x+dx*t-dz*1.48,v=z+dz*t+dx*1.48;
      if(!free(u-dz*2,v+dx*2,.82))continue;
      if(tryAt('table',u,v,Math.atan2(-dz,dx)))tables++;
    }
  }
  // İç mahallelerde önce her parka bir odak, sonra alanı yetenlere ek oturma yerleri.
  const lots=parks.map(({p,k},i)=>{
    const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);
    return {p,k,i,A:Math.abs(area(p)),x:Math.max(-2130,Math.min(...xs)),X:Math.min(-1061,Math.max(...xs)),z:Math.min(...zs),Z:Math.max(...zs)};
  }).filter(o=>o.A>65&&o.X-o.x>3&&o.Z-o.z>3&&o.z<300&&o.X-o.x<600).sort((a,b)=>b.A-a.A);
  for(let pass=0;pass<4;pass++)for(const {p,k,i,A,x,X,z,Z} of lots){
    if(budget<10||A<pass*620||lowPower&&hash(i+pass*.77)>.55&&i%4)continue;
    const n=91*i+pass*137.47;
    const feature=k==='square'?(i%2?'bike':'kiosk'):A<430?'seat':['play','gym','kiosk','shade','flowers'][i%5];
    const kind=pass===0?feature:pass===2?'flowers':'seat';
    for(let j=0;j<42;j++){
      const u=x+(X-x)*hash(n+j),v=z+(Z-z)*hash(n+j+.37);
      if(tryAt(j<28?kind:'seat',u,v,tau*hash(n+8),p))break;
    }
  }
  return {solids};
}
