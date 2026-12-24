// Siyah elbiseli, çizmeli kurgusal kadın. Priya modelinin (models/yayalar) giysisi kodla değiştirilir;
// gerçek bir kişinin yüzü ya da benzerliği kullanılmamıştır.
import * as THREE from './vendor/three.module.min.js';

function makeKit(T,root,rig){
  const get=n=>root.getObjectByName(n),outfit=get('Outfit_original'),body=get('Body'),hair=get('Hair'),skinMesh=get('Skin_original');
  const sk=outfit;
  return {T,root,rig,outfit,body,hair,arms:skinMesh,
    // Dinlenme pozu koordinatlarında geometri + ağırlık işlevi: (x,y,z)=>[['Hips',.5],['LeftUpLeg',.5]] (en çok 4 kemik)
    skin(geo,mat,weight){
      const P=geo.attributes.position,I=[],W=[],bones=sk.skeleton.bones;
      for(let i=0;i<P.count;i++){const w=weight(P.getX(i),P.getY(i),P.getZ(i)).filter(a=>a[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,4),s=w.reduce((a,b)=>a+b[1],0);
        for(let k=0;k<4;k++){const e=w[k];const j=e?bones.findIndex(b=>b.name==='mixamorig'+e[0]):0;if(j<0)throw Error('kemik yok '+e[0]);I.push(j);W.push(e?e[1]/s:0)}}
      geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(I,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(W,4));
      const m=new T.SkinnedMesh(geo,mat);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;sk.parent.add(m);m.bind(sk.skeleton,sk.bindMatrix);return m},
    // Dokuyu boyar. glsl içinde: vec3 p (dinlenme pozu konumu, metre), vec3 c (doğrusal renk, değiştirilebilir), discard serbest.
    recolor(mesh,glsl){const m=mesh.material=mesh.material.clone();m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRest=position;');
      s.fragmentShader='varying vec3 vRest;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{vec3 p=vRest;vec3 c=diffuseColor.rgb;\n'+glsl+'\ndiffuseColor.rgb=c;}')};m.customProgramCacheKey=()=>glsl;return m}
  }}

function dress(kit){
  const {T}=kit,ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  const lerpTable=(tab,y)=>{for(let i=0;i<tab.length-1;i++){const a=tab[i],b=tab[i+1];if(y<=a[0]&&y>=b[0]){const k=(a[0]-y)/(a[0]-b[0]);return a.map((v,j)=>v+(b[j]-v)*k)}}return y>tab[0][0]?tab[0]:tab.at(-1)};
  // kısa tişört kolunun taşan ağzını kola oturt: uzun kol gibi dursun
  const og=kit.outfit.geometry=kit.outfit.geometry.clone(),OP=og.attributes.position=og.attributes.position.clone();
  for(let i=0;i<OP.count;i++){const x=OP.getX(i),sg=Math.sign(x)||1,ax=Math.abs(x);if(ax<.19||ax>.42)continue;
    const A=[.172,1.38,-.061],D=[.187,-.17,-.002],L2=D[0]**2+D[1]**2+D[2]**2,q=[ax-A[0],OP.getY(i)-A[1],OP.getZ(i)-A[2]],t=(q[0]*D[0]+q[1]*D[1]+q[2]*D[2])/L2;if(t<.2||t>1.2)continue;
    const r=[q[0]-D[0]*t,q[1]-D[1]*t,q[2]-D[2]*t],l=Math.hypot(...r),m=.064-.020*ss(.2,.9,t);if(l>m){const k=m/l;OP.setXYZ(i,sg*(A[0]+D[0]*t+r[0]*k),A[1]+D[1]*t+r[1]*k,A[2]+D[2]*t+r[2]*k)}}
  og.computeVertexNormals();
  const om=kit.recolor(kit.outfit,`
    float ax=abs(p.x),l=dot(c,vec3(.3,.59,.11));
    if(p.y<.44&&p.y>(p.z<0.?.066:.10))discard;
    if(p.y<.968&&p.y>.62&&ax<.25)discard;
    float ten=smoothstep(.02,.07,c.r-c.g);
    float kir=mix(.8+l*.9,.75+l*.8,ten);
    float yaka=1.335+ax*1.5;
    float v=smoothstep(yaka-.003,yaka+.003,p.y)*step(-.02,p.z)*step(ax,.09);
    vec3 deri=mix(vec3(.50,.27,.18)*(.82+l*.9),c,ten);
    if(p.y>.93)c=mix(vec3(.0165,.0155,.0175)*kir,deri,v);
    else if(p.y>.12)c=vec3(.013,.012,.013)*(.7+l*2.);
    else c=vec3(.011)*(.8+l*1.5);`);
  const eski=om.onBeforeCompile;om.onBeforeCompile=q=>{eski(q);q.fragmentShader=q.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n if(vRest.y<.12)roughnessFactor=.32;')};
  // saç: hazır saç uzatılır; ön tutamlar omzun önünden göğse, arkası sırta iner
  for(const M of [kit.hair,kit.body]){const kafa=M===kit.body;
  const hg=M.geometry=M.geometry.clone(),H=hg.attributes.position=hg.attributes.position.clone(),bones=M.skeleton.bones,ix=n=>bones.findIndex(b=>b.name==='mixamorig'+n);
  const hi=new Uint16Array(H.count*4),hw=new Float32Array(H.count*4),oi=hg.attributes.skinIndex,ow=hg.attributes.skinWeight;
  for(let i=0;i<H.count;i++){let x=H.getX(i),y=H.getY(i),z=H.getZ(i);
    if(kafa&&(z>-.108||y>1.50)){for(let k=0;k<4;k++){hi[i*4+k]=oi.getComponent(i,k);hw[i*4+k]=ow.getComponent(i,k)}continue}
    const d=Math.max(0,1.50-y),on=ss(-.085,-.045,z)*ss(.03,.06,Math.abs(x));
    const ny=y-d*(1.0-.05*on),in_=ss(1.46,1.30,ny);
    z+=on*in_*.125-(1-on)*in_*.004;x*=1-on*in_*.10;H.setXYZ(i,x,ny,z);
    const h=ss(1.30,1.50,ny);hi.set([ix('Head'),ix('Spine2'),0,0],i*4);hw.set([h,1-h,0,0],i*4)}
  hg.setAttribute('skinIndex',new T.BufferAttribute(hi,4));hg.setAttribute('skinWeight',new T.BufferAttribute(hw,4));if(!kafa)hg.computeVertexNormals();}
  kit.recolor(kit.body,`float l=dot(c,vec3(.3,.59,.11));float s=(1.-smoothstep(-.075,-.045,p.z))*(1.-smoothstep(.10,.22,l));c=mix(c,vec3(.30,.215,.185)*l*1.05,s);`);
  kit.recolor(kit.hair,`float l=dot(c,vec3(.3,.59,.11));c=vec3(.30,.215,.185)*l*1.05;`);
  const kumas=new T.MeshStandardMaterial({color:new T.Color().setRGB(.0165,.0155,.0175),roughness:.88,side:T.DoubleSide});
  const deri=new T.MeshStandardMaterial({color:new T.Color().setRGB(.012,.0115,.012),roughness:.3,metalness:.05,side:T.DoubleSide});
  // Halka dizisinden kapalı yüzey
  const tup=(ys,n,at)=>{const v=[],ix=[];ys.forEach((y,r)=>{for(let i=0;i<=n;i++){const p=at(y,i/n*Math.PI*2);v.push(p[0],p[1],p[2]);if(r&&i){const a=(r-1)*(n+1)+i-1,b=a+n+1;ix.push(a,a+1,b,a+1,b+1,b)}}});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();
    const N=g.attributes.normal;for(let r=0;r<ys.length;r++){const a=r*(n+1),b=a+n;const x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}return g};
  // etek: [y, rx, rz, z merkezi]
  const E=[[1.04,.122,.098,-.010],[1.0,.1455,.1255,-.0205],[.96,.160,.132,-.022],[.90,.171,.132,-.022],[.82,.175,.122,-.022],[.72,.179,.106,-.020],[.62,.172,.092,-.022],[.555,.168,.086,-.024],[.55,.160,.078,-.024]];
  const ey=[];for(let i=0;i<=34;i++)ey.push(1.04-.49*i/34);
  kit.skin(tup(ey,56,(y,a)=>{const [,rx,rz,cz]=lerpTable(E,y),s=Math.sin(a),k=Math.cos(a),kv=.0022*Math.sin(a*9+y*22)*ss(1,.7,y)+.0016*Math.sin(a*5-y*41);
    const e=.86;return[Math.sign(s)*Math.abs(s)**e*(rx+kv),y,cz+Math.sign(k)*Math.abs(k)**e*(rz+kv)]}),kumas,(x,y)=>{const b=1-ss(.86,.985,y),l=ss(-.06,.06,x);return[['Hips',(1-b)*(1-ss(.98,1.05,y))+.0001],['Spine',(1-b)*ss(.98,1.05,y)],['LeftUpLeg',b*l],['RightUpLeg',b*(1-l)]]});
  // çizme konçları: hafif bol, bilekte ve ortada kırışık
  const C=[[.475,.064,.071,-.040],[.42,.0655,.073,-.046],[.33,.063,.071,-.054],[.23,.0575,.064,-.056],[.15,.050,.057,-.054],[.085,.047,.057,-.050],[.055,.041,.052,-.046]];
  const cy=[];for(let i=0;i<=40;i++)cy.push(.475-.42*i/40);
  for(const [side,sg] of [['Left',1],['Right',-1]]){
    kit.skin(tup([.462,...cy],32,(y,a,)=>{const [,rx,rz,cz]=lerpTable(C,y),w=ss(.40,.30,y)*ss(.06,.13,y),kr=w*(.0034*Math.sin(y*92+Math.sin(a+sg)*1.8)+.0022*Math.sin(y*57-a*2));
      return[sg*(.106+ (0.475-y)*.022)+Math.sin(a)*(rx+kr),y+w*.004*Math.sin(a*2+y*40),cz+Math.cos(a)*(rz+kr)]}),deri,(x,y)=>{const f=1-ss(.07,.15,y);return[[side+'Leg',1-f+.0001],[side+'Foot',f]]});
  }
  const altin=new T.MeshStandardMaterial({color:0xd9a441,metalness:.85,roughness:.28});
  for(const sg of [1,-1]){const g=new T.TorusGeometry(.0085,.0016,6,16);g.rotateY(Math.PI/2);g.translate(sg*.077,1.543,-.028);kit.skin(g,altin,()=>[['Head',1]])}
}
function sit(kit){
  const {T,rig,root}=kit,v=(x,y,z)=>new T.Vector3(x,y,z);
  rig.sit(.557);root.updateWorldMatrix(true,true);
  const aim=(j,c,dir)=>{j.parent.updateWorldMatrix(true,false);const inv=j.parent.getWorldQuaternion(new T.Quaternion()).invert(),t=dir.normalize().applyQuaternion(root.getWorldQuaternion(new T.Quaternion())).applyQuaternion(inv),k=c.position.clone().normalize().applyQuaternion(j.quaternion);j.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(k,t));j.updateWorldMatrix(false,true)};
  // Dizler bitişik, bacaklar hafifçe yana eğik
  for(const [s,o] of [['Left',1],['Right',-1]]){
    aim(rig.bone(s+'UpLeg'),rig.bone(s+'Leg'),v(-.035*o+.05,-.10,1));
    aim(rig.bone(s+'Leg'),rig.bone(s+'Foot'),v(.20-.03*o,-1,s==='Left'?.02:.12));
    aim(rig.bone(s+'Foot'),rig.bone(s+'ToeBase'),v(.16,-.62,1));
  }
  rig.arm('Right',v(-.02,.715,.30),v(.55,-.30,.75));
  rig.arm('Left',v(.13,.70,.27),v(-.45,-.25,.9));
}

// Ayakta: yürüme ve bekleme klipleriyle çalışır.
export function giydir(root){root.updateMatrixWorld(true);dress(makeKit(THREE,root,null));return root}
// Bankta oturan: rig, sahil.js poseRig çıktısıdır.
export function oturt(root,rig){sit(makeKit(THREE,root,rig))}
