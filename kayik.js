import * as T from './vendor/three.module.min.js';

const names=['İmbat','Deniz Kızı','Martı','Körfez','İnciraltı','Yakamoz','Sakız','Fora','Mercan','Çipura','Kısmet','Ege'];
const cream=0xf1ead7,teak=0xb87b45,oak=0x74472c,metal=0xb1b4af,rubber=0x222d32,glass=0x284957;

// Gövde kesitleri kıçtan başa. Donanım ve kaplama tekne başına tek ağda birleşir.
export function boatyard(scene,textSign){
  const boats=[];
  const shapes={box:new T.BoxGeometry(),cyl:new T.CylinderGeometry(1,1,1,10),sphere:new T.SphereGeometry(1,10,8)};
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68});
  const geometry=(vertices,colors,indices)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(indices);g.computeVertexNormals();
    return new T.Mesh(g,mat);
  };
  function launch(x,z,hd,L,trim,px,pz){
    const vertices=[],colors=[],indices=[];
    const vtx=new T.Vector3(),rot=new T.Euler();
    function put(type,col,u,y,v,a,b,c,rx=0,ry=0,rz=0){
      const shape=shapes[type],pos=shape.attributes.position,offset=vertices.length/3;
      color.setHex(col);rot.set(rx,ry,rz,'YXZ');
      for(let i=0;i<pos.count;i++){
        vtx.set(pos.getX(i)*a,pos.getY(i)*b,pos.getZ(i)*c).applyEuler(rot);
        vertices.push(vtx.x+u,vtx.y+y,vtx.z+v);colors.push(color.r,color.g,color.b);
      }
      for(const j of shape.index.array)indices.push(j+offset);
    }
    const color=new T.Color();
    function quad(a,b,c,d,col){
      color.setHex(col);
      for(const v of [a,b,c,a,c,d]){
        indices.push(vertices.length/3);vertices.push(...v);colors.push(color.r,color.g,color.b);
      }
    }
    const cos=Math.cos(hd),sin=Math.sin(hd),w=Math.min(1.12,L*.17);
    const P=(u,y,v)=>[cos*u+sin*v,y,-sin*u+cos*v];
    const box=(col,u,y,v,a,b,c,tilt=0)=>put('box',col,...P(u,y,v),a,b,c,0,hd,tilt);
    const rod=(col,u,y,v,r,h)=>put('cyl',col,...P(u,y,v),r,h,r);
    function beam(col,a,b,r){
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
      put('box',col,...P(...a.map((v,i)=>(v+b[i])/2)),Math.hypot(dx,dy,dz),r,r,0,
        hd+Math.atan2(-dz,dx),Math.atan2(dy,Math.hypot(dx,dz)));
    }
    const cabin=L>5.4,mast=L>6.5;
    const stern=-L/2;
    const stations=[[-.5,.76,.09],[-.37,.9,.045],[-.2,.98,.012],[0,1,0],[.14,.95,.03],[.26,.82,.085],[.36,.59,.15],[.445,.27,.245],[.5,.009,.34]];
    for(const k of [-1,1]){
      let prev;
      for(const [ratio,width,rise] of stations){
        const u=ratio*L,v=k*w*width;
        const section=[
          [0,-.99,rubber],[.63,-.77,0x833628],[.91,-.47,cream],[.98,-.14+rise,trim],
          [1,.014+rise,cream],[1.012,.05+rise,oak],[1.012,.12+rise,teak],
          [.86,.12+rise,oak],[.86,.05+rise,0xdbd5c6],[.78,-.29,oak],[0,-.29,oak]
        ].map(([f,h,col])=>[P(u,h,v*f),col]);
        if(prev)for(let i=0;i<section.length-1;i++)
          quad(prev[i][0],section[i][0],section[i+1][0],prev[i+1][0],section[i][1]);
        else for(let i=0;i<6;i++){
          const a=section[i][0],b=section[i+1][0];
          quad(a,b,P(u,b[1],0),P(u,a[1],0),section[i][1]);
        }
        if(prev&&ratio>=.36)quad(prev[7][0],section[7][0],P(u,.12+rise,0),P(prev.u,prev.h,0),teak);
        if(prev&&ratio<=.26)for(let j=0;j<5;j++){
          const a=j/5,b=a+.192;
          quad(P(prev.u,-.275,prev.v*a),P(u,-.275,.77*v*a),P(u,-.275,.77*v*b),P(prev.u,-.275,prev.v*b),[teak,0xb58155,0xa5683c][j%3]);
        }
        prev=Object.assign(section,{u,v:.77*v,h:.12+rise});
      }
      for(const t of [-.37,-.2,0,.15])beam(oak,[L*t,-.27,k*w*.69],[L*t,.06,k*w*(t<-.3?.76:.844)],.053);
      // Usturmaçalar, kıç palamarı ve baş korkuluğu.
      for(const t of [-.23,.115]){
        const u=t*L,v=k*(w+.085);
        rod(cream,u,-.17,v,.09,.34);
        for(const h of [-.35,.01])put('sphere',trim,...P(u,h,v),.09,.08,.09);
        beam(oak,[u,.04,v],[u,.14,k*w*.92],.025);
      }

      rod(metal,stern+.14,.206,k*w*.65,.044,.16);
      const rail=[[.26*L,.5,k*w*.74],[.36*L,.6,k*w*.53],[.485*L,.83,0]];
      for(let i=0;i<3;i++){
        const [a,b,c]=rail[i];rod(metal,a,b-.2,c,.018,.4);
        if(i)beam(metal,rail[i-1],rail[i],.033);
      }
    }
    box(cream,stern+.06,-.04,0,.12,.45,w*1.45);
    box(teak,stern+.075,.187,0,.16,.06,w*1.5);
    for(const t of cabin?[-.32]:[-.31,-.03,.22]){
      box(oak,L*t,-.08,0,.28,.33,.13);
      for(const d of [-1,1])box(teak,L*t+d*.09,.082,0,.17,.064,w*(t>.1?1.37:1.49));
    }
    // Dıştan takma motor, kaporta ve şaft.
    const motor=stern-.22;
    box(rubber,motor,-.15,0,.19,.98,.22);
    box(rubber,motor,.35,0,.48,.34,.39);
    put('sphere',rubber,...P(motor,.5,0),.243,.095,.199);
    box(trim,motor,.325,0,.49,.058,.4);
    box(cream,motor-.248,.395,0,.014,.035,.24);
    if(cabin){
      const cw=w*1.29,center=L*.075;
      box(cream,center,.13,0,1.55,.78,cw);
      box(glass,center, .884,0,1.5,.74,cw-.045);
      for(const k of [-1,1]){
        for(const a of [-.73,0,.73])box(cream,center+a,.88,k*(cw/2-.02),.074,.76,.08);
        box(trim,center,.55,k*cw/2,1.57,.09,.04);
        box(cream,center+k*.75,.88,0,.075,.75,.055);
        rod(metal,center-.6,1.42,k*cw*.43,.035,.21);
      }
      box(oak,center-.786,.42,0,.06,1.5,.48);
      box(glass,center-.825,.855,0,.02,.55,.38);
      box(teak,center-.84,.49,0,.025,.035,.47);
      box(cream,center,1.28,0,1.85,.11,cw+.27);
      box(trim,center,1.355,0,1.88,.07,cw+.3);
      rod(cream,center,1.49,0,.085,.22);
      // Can simidi
      for(let i=0;i<16;i++){
        const point=j=>[center-.84,.74+.163*Math.cos(j*Math.PI/8),cw*.34+.163*Math.sin(j*Math.PI/8)];
        beam(i%4===0?cream:0xeb541d,point(i),point(i+1),.068);
      }
      if(mast){
        rod(metal,center+.45,2.35,0,.038,2.25);
        box(cream,center+.45,3.08,0,.045,.05,.83);
        for(const k of [-1,1])beam(0x918679,[center+.45,3.28,0],[center-.73,1.4,k*cw*.5],.013);
        rod(rubber,center-.6,1.98,-.44,.014,1.2);
      }
    }
    const id=px.toFixed(2)+','+pz.toFixed(2);
    const name=names[boats.length%names.length]+' '+(1+Math.floor(boats.length/names.length));
    const [a,b,c]=P(cabin?L*.075-.96:L*.26-.04,cabin?1.26:.075,0);
    if(!cabin)box(oak,L*.26,.07,0,.07,.24,w*1.32);
    const sign=textSign(name,a,b,c,cabin?1.12:.88,.185,hd-Math.PI/2,'#153847','#fff2c8');
    const model=geometry(vertices,colors,indices);
    model.receiveShadow=true;model.add(sign);model.position.set(x,0,z);scene.add(model);
    vertices.length=colors.length=indices.length=0;
    for(const k of [-1,1])beam(0xc6b18c,[stern,.2,k*w*.66],[stern-1.5,.32,0],.032);
    const lines=geometry(vertices,colors,indices);
    lines.position.copy(model.position);scene.add(lines);
    boats.push({id,x,z,hd,model,lines,px,pz,len:L,name,trim,sign,type:mast?'Direkli balıkçı teknesi':cabin?'Kamaralı kayık':'Açık kayık',price:mast?2000:cabin?1500:950});
  }
  function finish(){return boats}
  return {launch,finish};
}
