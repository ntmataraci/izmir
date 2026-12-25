// Karşıyaka ile aynı dört sütunlu cephe atlasları. Her hücre kendi malzeme gruplarını taşır.
const boya=[0xfffaf0,0xe5d6bf,0xe5e4df,0xbcd3de,0xf6ceb7,0xf7efd5,0xcacccc,0xfffefa];
const yali=[0xfffefa,0xf4f4ed,0xe4edf2,0xffeadc,0xfaf4e6,0xdde2e4];
const levha=['#24584e','#723a38','#24384a','#493a35','#365e72','#916234'];
const genel=['MARKET','FIRIN','KUAFÖR','KAFE','ECZANE','PASTANE','TERZİ','MANAV'];
export function buildFacades(ctx,buildings){
  const {Builder,mats,hash,colorOf,white,area,pip,segDist,insideBuilding,coastD,decor,lowPower,box,cyl,put}=ctx;
  const signs=[],doors=[],cells=new Map();
  let awnings=0,parts=0;
  const pick=(list,n)=>list[Math.floor(hash(n)*list.length)];
  for(const [idx,b] of buildings.entries()){
    const {p,s}=b,A=Math.abs(area(p));
    if(!A||['mosque','ferry','kiosk'].includes(b.t))continue;
    const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]),mean=v=>v.reduce((a,c)=>a+c,0)/v.length;
    const cx=mean(xs),cz=mean(zs),key=Math.floor(cx/300)+','+Math.floor(cz/300);
    if(!cells.has(key))cells.set(key,new Map());
    const cell=cells.get(key);
    function layer(mat){if(!cell.has(mat))cell.set(mat,new Builder());return cell.get(mat)}
    const plain=layer(mats.plain),school=b.t==='school',sea=coastD(cx,cz)<140&&!school;
    const floors=Math.max(1,b.l||(school?3:A<105?2+Math.floor(hash(s+3)*3):5+Math.floor(hash(s+3)*4)));
    const gh=b.shop?4.2:3.2,h=gh+3*(floors-1),r=hash(s+13);
    const style=school?1:r<.4?0:r<.78?2:r<.91?1:3;
    const col=colorOf(pick(school?[0xf4dda7,0xf1c895]:sea?yali:boya,s+1));
    const u=Math.floor(hash(s+7)*4),v=Math.floor(hash(s+2)*4);
    // Mahya yalnız bütün saçakların iç tarafında kalıyorsa üçgen yelpaze güvenli.
    const pitched=floors<=4&&!school&&p.every(([x,z],i)=>{
      const [X,Z]=p[(i+1)%p.length];return (X-x)*(cz-z)-(Z-z)*(cx-x)<=0;
    });
    const edges=[];
    for(let i=0;i<p.length;i++){
      const [x,z]=p[i],[X,Z]=p[(i+1)%p.length],L=Math.hypot(X-x,Z-z);
      if(L<.01)continue;
      const dx=(X-x)/L,dz=(Z-z)/L,nx=-dz,nz=dx,wall=[x,z,X,Z];
      const at=(t,d)=>[x+dx*t+nx*d,z+dz*t+nz*d];
      const clear=(t,w,d)=>{
        const count=Math.max(1,Math.ceil(w/1.2));
        for(let j=0;j<=count;j++){
          const [a,c]=at(t+w*(j/count-.5),d/2);
          if(insideBuilding(a,c,Math.max(.27,d*.5),idx)||pip(a,c,p))return false;
        }
        return true;
      };
      const names=(b.g||[]).filter(q=>q[0]===i),front=b.f?.includes(i)||names.length;
      const bays=L>=2.4||names.length?Math.max(1,Math.round(L/3.2)):0;
      // Ortadaki bölmeye konut atlasının kapılı sütununu getir.
      const shop=b.shop&&front&&bays,mid=Math.floor(bays/2),off=shop?u:(2-mid%4+4)%4;
      layer(shop?mats.shop:mats.res).wall(...wall,0,gh,bays?off/4:.01,bays?(off+bays)/4:.05,0,1,shop?white:col);
      if(floors>1)layer(mats.facade[style]).wall(...wall,gh,h,bays?u/4:.01,bays?(u+bays)/4:.05,v/4,(v+floors-1)/4,col);
      if(pitched)layer(mats.tile).tri3([x,h,z],[X,h,Z],[cx,h+Math.min(.29*Math.sqrt(A),3.4),cz],white,4);
      else{
        plain.wall(...wall,h,h+.72,0,1,0,1,col);
        plain.wall(X,Z,x,z,h,h+.72,0,1,0,1,col);
      }
      if(!bays)continue;
      const seed=s*17+i*3.71,a=Math.atan2(-dz,dx);
      if(shop){
        const count=names.length||1,w=L/count;
        for(let j=0;j<count;j++){
          const t=(j+.5)*w,k=seed+j*.81,[sx,sz]=at(t,.12);
          const [,name,type]=names[j]||[],title=name||(hash(k+.1)<.4?pick(genel,k+.2):'');
          const red=type==='pharmacy'||title==='ECZANE';
          if(title)signs.push({x:sx,z:sz,a,w:w*.94,y:3.81,t:title,bg:red?'#b52330':pick(levha,k+.3),fg:'#fff9e9'});
          if(w>=3&&!lowPower&&parts<45000&&hash(k+.5)<.64&&clear(t,w*.86,2.2)){
            decor.onWall('tente',...wall,t,3.28,0,w*.86,pick([0xece1c8,0x28574a,0x934539,0xe4cfac],k+.6));
            parts++;awnings++;
          }
        }
      }
      const [mx,mz]=at(L/2,0),[fx,fz]=at(L/2,6);
      const facing=sea?coastD(mx,mz)-coastD(fx,fz):0;
      const door=(mid+.5)*L/bays;
      edges.push({wall,L,at,clear,nx,nz,shop,seed,bays,door,score:(front?30:0)+Math.min(25,L)+facing*8});
    }
    edges.sort((a,b)=>b.score-a.score);
    const entry=edges.find(e=>!e.shop&&e.clear(e.door,1.1,1.5));
    if(entry)doors.push([...entry.at(entry.door,.12),entry.nx,entry.nz]);
    if(!pitched)layer(mats.roof).flat(p,h+.025,colorOf(pick([0xd9d6cd,0xbfbab2,0xe4ded3],s+9)),8);
    if(lowPower)continue;
    // Tam düşey sıra için yer ayır. Klima, balkonla aynı pencereye gelmesin.
    const kind=sea&&r<.72?'balkon-cam':pick(['balkon-ferforje','balkon-beton','balkon-cam'],s+4);
    let balcony=false;
    for(const e of edges.slice(0,3)){
      const {wall,L,clear,bays,seed}=e;
      if(floors<2||parts>=45000)break;
      if(!balcony&&!school&&L>=5.2&&(sea||hash(s+6)<.68)){
        const w=sea?L-1.8:Math.min(6.8,L*.52),n=Math.ceil(w/(sea?4:3.6));
        if(parts+n*(floors-1)<=45000&&clear(L/2,w,2)){
          for(let f=0;f<floors-1;f++)for(let j=0;j<n;j++)
            decor.onWall(kind,...wall,(L-w)/2+(j+.5)*w/n,gh+3*f-.06,0,w/n/2.4);
          parts+=n*(floors-1);balcony=true;continue;
        }
      }
      for(let f=0;f<floors-1&&parts<45000;f++){
        if(hash(seed+f*1.61)>.23)continue;
        const t=Math.max(.75,Math.min(L-.75,(Math.floor(hash(seed+f+.4)*bays)+.17)*L/bays));
        if(clear(t,1.1,.9)){decor.onWall('klima',...wall,t,gh+3*f+.42,.03);parts++}
      }
    }
    if(pitched)continue;
    const x0=Math.min(...xs),z0=Math.min(...zs),w=Math.max(...xs)-x0,d=Math.max(...zs)-z0,used=[];
    for(let k=0;k<Math.min(4,1+Math.floor(A/115));k++){
      const q=hash(s+k*4.73),tower=!k&&floors>=5&&q<.55,R=tower?2:q<.5?1.45:.95;
      for(let j=0;j<9;j++){
        const n=s*31+k*11+j,x=x0+w*hash(n),z=z0+d*hash(n+.45);
        if(!pip(x,z,p)||used.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+R)||
          p.some((a,i)=>segDist(x,z,...a,...p[(i+1)%p.length])[0]<R))continue;
        used.push([x,z,R]);
        if(tower){box(0xd6d2c9,x,h+1.2,z,2.8,2.4,2.4);box(0xbdbab3,x,h+2.46,z,3,.14,2.6)}
        else if(q<.5){
          box(0x304961,x,h+.93,z+.12,1.3,.09,2,0,.63);
          box(0x939995,x,h+.69,z-.61,1.1,1.38,.09);
          put('cyl',0xeeeae0,x,h+1.68,z-.61,.29,1.55,.29,0,0,Math.PI/2);
        }else if(q<.76)cyl(0x57728b,x,h+.78,z,.68,1.56);
        else decor.add('anten',x,h+.03,z,hash(n+1)*6.28);
        break;
      }
    }
  }
  for(const cell of cells.values())for(const [mat,builder] of cell)builder.mesh(mat);
  return {signs,awnings,doors};
}
