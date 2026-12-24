import {dress,lookFor,KADIN,seasonVersion} from './kiyafet.js';
import {giydir,oturt} from './elbiseli-kadin.js';
import * as T from './vendor/three.module.min.js';
import { clone as cloneSkinned } from './vendor/SkeletonUtils.js';
import { amazonlar } from './anitlar.js';

const v = (x,y,z) => new T.Vector3(x,y,z);
const up = v(0,1,0);
const metal = 0x42464a, red = 0xb52528;
const bronze = new T.MeshStandardMaterial({color:0x665044,metalness:.34,roughness:.62,side:T.DoubleSide});

function mesh(parent, geometry, surface, x=0, y=0, z=0) {
  const material = surface.isMaterial ? surface : new T.MeshStandardMaterial({color:surface});
  const part = new T.Mesh(geometry,material);
  part.position.set(x,y,z);
  part.castShadow = part.receiveShadow = true;
  parent.add(part);
  return part;
}
function box(parent,color,x,y,z,w,h,d) {
  return mesh(parent,new T.BoxGeometry(w,h,d),color,x,y,z);
}
function rod(parent,color,start,end,radius,tip=radius) {
  const delta = end.clone().sub(start);
  const part = mesh(parent,new T.CylinderGeometry(tip,radius,delta.length(),12),color);
  part.position.lerpVectors(start,end,.5);
  part.quaternion.setFromUnitVectors(up,delta.normalize());
  return part;
}

// Bütün hedefler karakterin kendi koordinatlarında. Eklem uzunlukları iskeletten gelir.
export function poseRig(root) {
  const bone = name => root.getObjectByName('mixamorig'+name);
  const rest = new Map();
  function point(node) {
    return root.worldToLocal(node.getWorldPosition(new T.Vector3()));
  }
  function aim(joint,child,direction) {
    const inverse = joint.parent.getWorldQuaternion(new T.Quaternion()).invert();
    const target = direction.clone().normalize().applyQuaternion(root.getWorldQuaternion(new T.Quaternion())).applyQuaternion(inverse);
    const current = child.position.clone().normalize().applyQuaternion(joint.quaternion);
    joint.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(current,target));
  }
  function arm(side,target,grip) {
    const upper=bone(side+'Arm'), elbow=bone(side+'ForeArm'), hand=bone(side+'Hand');
    for (const joint of [upper,elbow,hand]) {
      if (!rest.has(joint)) rest.set(joint,joint.quaternion.clone());
      joint.quaternion.copy(rest.get(joint));
    }
    const axis=target.clone().sub(point(upper));
    const a=elbow.position.length(), b=hand.position.length();
    const distance=T.MathUtils.clamp(axis.length(),Math.abs(a-b)+.001,a+b-.001);
    axis.normalize();
    const along=(a*a-b*b+distance*distance)/(2*distance);
    const bend=v(side==='Right'?-.38:.38,-1,-.32);
    bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    const first=axis.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
    aim(upper,elbow,first);
    aim(elbow,hand,axis.multiplyScalar(distance).sub(first));
    aim(hand,bone(side+'HandMiddle1'),grip);
  }
  function sit(hipsY=.557, style=0) {
    const hips=bone('Hips');
    hips.position.set(0,hipsY,-.03);
    const ground=hipsY<.3;
    const rock=hipsY>=.3&&hipsY<.45;
    for(const side of ['Left','Right']) {
      const thigh=bone(side+'UpLeg'), knee=bone(side+'Leg'), foot=bone(side+'Foot');
      const outward=side==='Left'?1:-1;
      if(!ground&&!rock) {
        aim(thigh,knee,v(.13*outward,-.15,1));
        aim(knee,foot,v(.05*outward,-1,.22));
        aim(foot,bone(side+'ToeBase'),v(.17*outward,-.68,1));
        arm(side,v(.17*outward,.722,.26),v(0,-.52,1));
      } else if(rock) {
        // Kayalık üstünde ayakları sarkıtarak veya bir diz bükülü oturma
        if(style===1&&side==='Right') {
          aim(thigh,knee,v(-.12,.48,.86));
          aim(knee,foot,v(-.04,-.9,.44));
          aim(foot,bone(side+'ToeBase'),v(-.08,-.2,1));
          arm(side,v(-.15,.64,.31),v(0,-.55,1));
        } else {
          aim(thigh,knee,v(.18*outward,-.12,1));
          aim(knee,foot,v(.06*outward,-.94,.34));
          aim(foot,bone(side+'ToeBase'),v(.16*outward,-.45,1));
          arm(side,v(.2*outward,.5,.22),v(0,-.55,1));
        }
      } else if(style===0) {
        // Bağdaş / çim üzerinde rahat oturuş
        aim(thigh,knee,v(.56*outward,.08,.82));
        aim(knee,foot,v(-.76*outward,-.16,.62));
        aim(foot,bone(side+'ToeBase'),v(.14*outward,-.18,1));
        arm(side,v(.18*outward,.25,.25),v(0,-.5,1));
      } else if(style===1) {
        // Bacaklar öne uzatılmış oturuş
        aim(thigh,knee,v(.16*outward,-.03,1));
        aim(knee,foot,v(.07*outward,-.11,1));
        aim(foot,bone(side+'ToeBase'),v(.18*outward,.58,.82));
        arm(side,side==='Left'?v(.33,.06,-.11):v(-.18,.26,.25),side==='Left'?v(0,-1,-.2):v(0,-.5,1));
      } else {
        // Tek diz bükülü oturuş
        if(side==='Right') {
          aim(thigh,knee,v(-.14,.62,.78));
          aim(knee,foot,v(-.05,-.86,.5));
          aim(foot,bone(side+'ToeBase'),v(-.08,-.15,1));
          arm(side,v(-.16,.43,.31),v(0,-.55,1));
        } else {
          aim(thigh,knee,v(.2,-.03,.98));
          aim(knee,foot,v(.08,-.12,.99));
          aim(foot,bone(side+'ToeBase'),v(.15,.5,.85));
          arm(side,v(.32,.06,-.1),v(0,-1,-.2));
        }
      }
    }
  }
  return {bone,point,arm,sit};
}

function beverage(parent,beer) {
  const glass=new T.Group();
  parent.add(glass);
  if(beer) {
    const amber=0x5e310e;
    rod(glass,amber,v(0,-.09,0),v(0,.05,0),.033);
    rod(glass,amber,v(0,.05,0),v(0,.09,0),.033,.014);
    rod(glass,amber,v(0,.09,0),v(0,.155,0),.014);
    rod(glass,0xdec393,v(0,-.053,0),v(0,.019,0),.0335);
    rod(glass,0x315a40,v(0,-.04,0),v(0,-.004,0),.034);
    rod(glass,0xc19e50,v(0,.139,0),v(0,.15,0),.016);
  } else {
    const clear=new T.MeshStandardMaterial({color:0xc5e5ed,transparent:true,opacity:.38,roughness:.15});
    rod(glass,clear,v(0,-.075,0),v(0,.075,0),.025,.029);
    rod(glass,0xf5f5e7,v(0,-.067,0),v(0,.027,0),.024,.026);
    mesh(glass,new T.TorusGeometry(.029,.0018,6,20),0xe5edf1,0,.075,0).rotation.x=Math.PI/2;
  }
  return glass;
}

function seated(root,rig,drink,phase,atTable=false,onGrass=null,hipsY=null) {
  const ground=onGrass!==null&&hipsY===null;
  const rock=hipsY!==null&&hipsY<.45;
  rig.sit(hipsY??(ground?.145:.557), onGrass??0);
  const head=rig.bone('Head');
  const headRest=head?head.rotation.y:0;
  if (!drink) {
    if(!ground&&!rock)return;
    return time=>{
      if(head)head.rotation.y=headRest+Math.sin(time*.55+phase)*.22;
    };
  }
  const beer=drink==='bira', glass=beverage(root,beer);
  const mouth=rig.point(root.getObjectByName('Bip01_MBottomLip'));
  const rest=rock?v(-.17,.58,.28):ground?v(-.17,.29,.27):atTable?v(-.17,.844,.36):v(-.17,.8,.32);
  const peanut=atTable?mesh(root,new T.SphereGeometry(.012,8,6),0xefbc75):null;
  const bowl=v(.126,.815,.429);
  const fingers=v(.16,.85,.29);
  return time=>{
    if((ground||rock)&&head)head.rotation.y=headRest+Math.sin(time*.5+phase)*.2;
    const cycle=(time+phase)%12;
    const sip=T.MathUtils.smootherstep(cycle,2,3.6)*(1-T.MathUtils.smootherstep(cycle,4.8,6.5));
    glass.rotation.x=-sip*(beer?1.48:1.03);
    const raised=v(0,beer?.155:.075,0).applyQuaternion(glass.quaternion);
    glass.position.lerpVectors(rest,mouth.clone().add(v(0,.006,.018)).sub(raised),sip);
    rig.arm('Right',glass.position.clone().add(v(-.066,-.028,-.044)),v(.6,.17,1));
    if(atTable) {
      const reach=T.MathUtils.smootherstep(cycle,6.6,7.6);
      const bite=T.MathUtils.smootherstep(cycle,7.9,9.2);
      const lower=T.MathUtils.smootherstep(cycle,9.6,11.1);
      const tip=fingers.clone().lerp(bowl,reach).lerp(mouth,bite).lerp(fingers,lower);
      tip.z+=.1*(Math.sin(Math.PI*bite)+Math.sin(Math.PI*lower));
      const grip=v(-.035,-.055,.105).lerp(v(-.077,.05,-.058),bite*(1-lower));
      rig.arm('Left',tip.clone().sub(grip),grip);
      peanut.visible=cycle>=7.65&&cycle<9.3;
      peanut.position.copy(tip);
    }
  };
}

function blanketTexture(accent) {
  const c=document.createElement('canvas'),g=c.getContext('2d');
  c.width=c.height=256;
  g.fillStyle='#e6dfd0';g.fillRect(0,0,256,256);
  g.fillStyle=accent;
  for(const y of [20,52,192,224])g.fillRect(0,y,256,12);
  g.fillStyle='#2a4752';
  for(const y of [38,210])g.fillRect(0,y,256,6);
  g.fillStyle='rgba(40,35,30,.08)';
  for(let x=0;x<256;x+=8)g.fillRect(x,0,2,256);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  return t;
}

function buildGuitar(root) {
  const g=new T.Group();
  const topWood=0xc67c3e, sideWood=0x6b391c, neckWood=0x3a2214, dark=0x1b1410, ivory=0xe8e0cf;
  // Gövde (alt ve üst kavis)
  const lower=mesh(g,new T.CylinderGeometry(.17,.17,.085,18),sideWood,-.08,-.03,0);
  lower.rotation.x=Math.PI/2;
  const lowerTop=mesh(g,new T.CylinderGeometry(.165,.165,.012,18),topWood,-.08,-.03,.04);
  lowerTop.rotation.x=Math.PI/2;
  const upper=mesh(g,new T.CylinderGeometry(.13,.13,.085,18),sideWood,.08,.04,0);
  upper.rotation.x=Math.PI/2;
  const upperTop=mesh(g,new T.CylinderGeometry(.125,.125,.012,18),topWood,.08,.04,.04);
  upperTop.rotation.x=Math.PI/2;
  // Ses deliği ve köprü
  const hole=mesh(g,new T.CylinderGeometry(.048,.048,.015,16),dark,.02,.01,.045);
  hole.rotation.x=Math.PI/2;
  box(g,ivory,.02,.01,.048,.11,.11,.004);
  box(g,dark,-.12,-.05,.049,.035,.09,.012);
  // Sap, klavye ve burgular
  const neck=new T.Group();
  neck.position.set(.16,.075,.01);
  neck.rotation.z=-.32;
  box(neck,neckWood,.2,.0,0,.42,.042,.045);
  box(neck,dark,.2,0,.024,.42,.038,.006);
  box(neck,neckWood,.44,0,-.005,.1,.052,.025);
  for(let i=0;i<3;i++)for(const s of [-1,1])box(neck,0xcad0d4,.42+i*.024,s*.032,-.005,.01,.014,.01);
  g.add(neck);
  // Teller
  for(let s=-2;s<=2;s++)box(g,ivory,.05,.02+s*.006,.053,.36,.002,.002);
  g.position.set(-.01,.69,.27);
  g.rotation.set(-.12,-.18,.34);
  root.add(g);
  return g;
}

function guitarist(root,rig,phase=0) {
  rig.sit(.38,1);
  buildGuitar(root);
  const head=rig.bone('Head');
  const headRest=head?head.rotation.y:0;
  return time=>{
    const strum=Math.sin(time*7.2+phase);
    const chord=Math.sin(time*.85+phase)*.04;
    rig.arm('Left',v(.24+chord,.79+chord*.5,.24),v(-.3,.85,.45));
    rig.arm('Right',v(-.04,.69+strum*.055,.32),v(-.55,-.35,.75));
    if(head) {
      head.rotation.y=headRest+Math.sin(time*.6+phase)*.15;
      head.rotation.z=Math.sin(time*1.8+phase)*.06;
    }
  };
}

function grassGroupCamp(scene,x,z,yaw,accent) {
  const g=new T.Group();
  g.position.set(x,.036,z);g.rotation.y=yaw;g.visible=false;
  const mat=new T.MeshStandardMaterial({map:blanketTexture(accent),roughness:.95});
  const rug=new T.Mesh(new T.PlaneGeometry(2.35,2.05).rotateX(-Math.PI/2),mat);
  rug.position.y=.006;rug.receiveShadow=true;g.add(rug);
  // Sıcak ışıklı masa/piknik feneri ve merkezdeki içecek/çerez ikramı
  const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
  const gg=glowCanvas.getContext('2d');const gr=gg.createRadialGradient(64,64,2,64,64,62);
  gr.addColorStop(0,'rgba(255,200,115,.55)');gr.addColorStop(.5,'rgba(255,175,85,.18)');gr.addColorStop(1,'rgba(255,160,70,0)');
  gg.fillStyle=gr;gg.fillRect(0,0,128,128);
  const pool=new T.Mesh(new T.PlaneGeometry(2.2,2.2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(glowCanvas),transparent:true,depthWrite:false}));
  pool.position.y=.01;g.add(pool);
  mesh(g,new T.CylinderGeometry(.065,.075,.035,12),0x2d3538,0,.025,0);
  const lantern=new T.Mesh(new T.CylinderGeometry(.052,.052,.13,12),new T.MeshStandardMaterial({color:0xffe4b2,emissive:0xffbe66,emissiveIntensity:1.5,roughness:.25}));
  lantern.position.set(0,.105,0);g.add(lantern);
  mesh(g,new T.CylinderGeometry(.07,.07,.025,12),0x2d3538,0,.18,0);
  mesh(g,new T.CylinderGeometry(.11,.08,.05,12),0xc95f3c,.22,.032,.14);
  mesh(g,new T.CylinderGeometry(.032,.032,.17,10),0x36593b,-.24,.09,.18);
  mesh(g,new T.CylinderGeometry(.032,.032,.17,10),0x5e310e,-.18,.09,-.21);
  scene.add(g);
  return g;
}

function fishingClothes(root,index,pattern) {
  const outfit=root.getObjectByName('Outfit_original');
  const fabric=outfit.material=outfit.material.clone();
  fabric.customProgramCacheKey=()=> 'angler-'+index;
  fabric.onBeforeCompile=shader=>{
    shader.uniforms.pattern={value:pattern};
    shader.vertexShader='varying vec3 clothPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nclothPos=position;');
    shader.fragmentShader='varying vec3 clothPos; uniform sampler2D pattern;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float lightness = dot(diffuseColor.rgb, vec3(.3,.55,.15));
      if (clothPos.y > .88 && clothPos.y < 1.53) {
        ${index===0 ? `
          vec2 tile = abs(fract(vec2(clothPos.x + clothPos.z,clothPos.y)*vec2(2.6,1.8))*2.-1.);
          diffuseColor.rgb = texture2D(pattern,vec2(.775,.32)+tile*vec2(.132,.205)).rgb*(.7+lightness);
        ` : `
          diffuseColor.rgb = vec3(.95,.925,.86)*clamp(pow(lightness,.44)*1.62,.16,.95);
        `}
      } else if (clothPos.y > .12) {
        diffuseColor.rgb = ${index===0?'vec3(.68,.52,.36)':'vec3(.09,.125,.15)'} * clamp(lightness*4.+.17,.2,1.);
      }
    `);
  };
}

function fishing(root,rig,index,pattern) {
  fishingClothes(root,index,pattern);
  const handle=v(-.076,1.03+index*.045,.325);
  const direction=v(.05,[.75,.89,.39][index],1).normalize();
  const tip=handle.clone().addScaledVector(direction,3.65);
  rod(root,metal,handle.clone().addScaledVector(direction,-.33),handle,.021);
  rod(root,index===0?red:0x262b32,handle,tip,.014,.003);
  const reel=handle.clone().add(v(.035,-.08,.028));
  rod(root,0x9a9994,reel,reel.clone().add(v(.085,0,0)),.046);
  for(let i=1;i<=6;i++){
    const pos=handle.clone().lerp(tip,i/6);
    mesh(root,new T.TorusGeometry(.014,.0025,5,10),metal,pos.x,pos.y-.014,pos.z).rotation.x=-.6;
  }
  const line=new T.BufferGeometry().setFromPoints([reel,tip,tip.clone().add(v(.2,-tip.y-.5,3.8))]);
  root.add(new T.Line(line,new T.LineBasicMaterial({color:0xc6d3d8,transparent:true,opacity:.56})));
  rig.arm('Right',handle.clone().add(v(-.057,-.02,-.052)),v(.55,.35,1));
  rig.arm('Left',reel.clone().add(v(.106,.01,-.04)),v(-1,-.3,.4));
  const cooler=index===1?red:0x3b6b8b;
  box(root,cooler,.62,.15,-.17,.4,.29,.26);
  box(root,0xf5efe1,.62,.31,-.17,.42,.05,.28);
  if(index===1) {
    for(const x of [-.96,-.49]) {
      for (const sign of [-1,1]) rod(root,metal,v(x,.02,-.48+sign*.24),v(x,.45,-.48-sign*.24),.013);
      rod(root,metal,v(x,.43,-.7),v(x,.88,-.78),.013);
      rod(root,metal,v(.8,.02,x+.63),v(1.12,1.02,.08),.012);
    }
    rod(root,metal,v(1.45,0,.08),v(1.12,1.02,.08),.012);
    box(root,red,-.725,.45,-.48,.48,.04,.47);
    box(root,red,-.725,.74,-.75,.48,.27,.04).rotation.x=-.16;
  }
  if(index===2) {
    rod(root,0xe5e4d9,v(-.56,0,0),v(-.56,.3,0),.12,.15);
    rod(root,metal,v(-.8,.01,-.45),v(-.76,1.1,2.45),.012,.004);
  }
}

function amazon(root,rig,index) {
  root.traverse(node=>{
    if(!node.isMesh)return;
    if(node.name==='Hair') {
      node.material=node.material.clone();
      node.material.color.setHex(0x735946);
    } else node.material=bronze;
  });
  const side=index?'Right':'Left', other=index?'Left':'Right', sign=index?-1:1;
  rig.arm(side,v(.156*sign,1.61,.09),v(-sign,.26,.4));
  rig.arm(other,v(-.19*sign,1.01,-.115),v(.1,-1,0));
  const hem=new T.CylinderGeometry(.155,.31,.55,48,9, true);
  const pos=hem.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const fall=(.275-pos.getY(i))/.55;
    const fold=Math.sin(Math.atan2(pos.getZ(i),pos.getX(i))*14);
    pos.setX(i,pos.getX(i)*(1+.066*fold));
    pos.setZ(i,pos.getZ(i)*.87-.28*fall*fall);
    pos.setY(i,pos.getY(i)+fall*(.018*fold-.22*pos.getZ(i)));
  }
  hem.computeVertexNormals();
  mesh(root,hem,bronze,0,.747,0);
  const path=new T.CatmullRomCurve3([v(.1*sign,1.65,.1),v(.24*sign,1.69,-.35),v(.15*sign,1.55,-.82),v(-.12*sign,1.31,-.75),v(-.19*sign,.95,-.115)]);
  const cloth=new T.PlaneGeometry(1,1,42,6);
  const p=cloth.attributes.position;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)+.5, width=p.getY(i)*Math.sin(Math.PI*u);
    const point=path.getPoint(u);
    p.setXYZ(i,point.x+width*.18,point.y+width*.26,point.z+Math.sin(width*10)*.025);
  }
  cloth.computeVertexNormals();
  mesh(root,cloth,bronze);
}

export const EVENING_SPOTS = {
  guitar: { x: -150.63, z: 196.65 },
  groups: [
    { x: -157, z: 178 },
    { x: -187, z: 229 },
    { x: -281, z: 299 },
    { x: 421, z: -128 },
    { x: -150, z: 196 },
  ],
};

export function createWaterfront(scene,assets,benches,lowPower,guests,diners=[],barSeats=[]) {
  const sites=[];
  const pattern=new T.TextureLoader().load('./models/assets/olta1.jpg');
  pattern.colorSpace=T.SRGBColorSpace;
  function add(name,asset,x,y,z,yaw,setup,scale=1) {
    sites.push({name,asset:assets[asset],x,y,z,yaw,setup,scale,seq:sites.length+71,dressed:-1});
  }
  amazonlar.forEach(([x,z],i)=>add('Amazon Kadını',5,x,2.03,z,.8+(i?-.35:.35), (root,rig)=>amazon(root,rig,i),2.18));
  guests.forEach(({model,x,y,z,yaw},i)=>{
    add('Batı İskele müşterisi',model,x,y,z,yaw,(root,rig)=>seated(root,rig,'bira',i*5.27,true));
  });
  diners.forEach(({model,x,y,z,yaw},i)=>{
    add('1690 Sokak müşterisi',model,x,y,z,yaw,(root,rig)=>{
      rig.sit();
      const mouth=rig.point(root.getObjectByName('Bip01_MBottomLip'));
      const plate=v(-.064,.94,.356),rest=v(-.151,.909,.265);
      const hand=v(),bite=mesh(root,new T.SphereGeometry(.028,8,6),0xb67536);
      rig.arm('Left',v(.16,.915,.285),v(-.25,-.1,1));
      return time=>{
        const t=(time+i*3.42)%10;
        const reach=T.MathUtils.smootherstep(t,2,3.2);
        const up=T.MathUtils.smootherstep(t,3.4,4.7);
        const lower=T.MathUtils.smootherstep(t,5,6.6);
        hand.lerpVectors(rest,plate,reach).lerp(mouth,up).lerp(rest,lower);
        hand.z+=.105*Math.sin(Math.PI*(up-lower));
        bite.visible=t>=3.26&&t<4.75;bite.position.copy(hand);
        rig.arm('Right',hand.add(v(-.044,-.024,-.055)),v(.39,.24,1));
      };
    });
  });
  // Sahil durağı önündeki düz rıhtım. Oltalar körfeze bakar.
  [39,52,65].forEach((s,i)=>{
    add('Balıkçı '+(i+1),[2,1,4][i],-122.3+.663*s-.78,.018,174.8-.748*s-.69,.846,
      (root,rig)=>fishing(root,rig,i,pattern));
  });
  barSeats.forEach(({model,x,y,z,yaw,nightOnly},i)=>{
    add('Muzaffer İzgü · bar müşterisi',model,x,y,z,yaw,(root,rig)=>seated(root,rig,'bira',i*3.71,true));
    const site=sites.at(-1);
    site.nightOnly=nightOnly;
    site.range=lowPower?14:26;
  });
  // Akşam ve gece sahil çimlerinde piknik örtüsü üstünde oturan 3-4 kişilik gruplar (toplam 14 kişi).
  const lawnGroups=[
    {cx:-157,cz:178,yaw:.72,accent:'#b5493a',members:[
      {model:0,r:1.05,ang:.2,style:0,drink:'bira'},
      {model:1,r:1.12,ang:1.85,style:1,drink:null},
      {model:3,r:1.08,ang:3.45,style:2,drink:'rakı'},
      {model:4,r:1.1,ang:4.95,style:0,drink:'bira'},
    ]},
    {cx:-187,cz:229,yaw:.85,accent:'#316258',members:[
      {model:5,r:1.06,ang:.4,style:2,drink:'bira'},
      {model:2,r:1.12,ang:2.5,style:0,drink:null},
      {model:0,r:1.05,ang:4.55,style:1,drink:'rakı'},
    ]},
    {cx:-281,cz:299,yaw:.68,accent:'#9b5b36',members:[
      {model:3,r:1.08,ang:.15,style:1,drink:'bira'},
      {model:4,r:1.1,ang:1.75,style:0,drink:'bira'},
      {model:5,r:1.04,ang:3.3,style:2,drink:null},
      {model:1,r:1.12,ang:4.85,style:0,drink:'rakı'},
    ]},
    {cx:421,cz:-128,yaw:-.52,accent:'#3d5678',members:[
      {model:2,r:1.08,ang:.5,style:0,drink:'bira'},
      {model:3,r:1.05,ang:2.65,style:1,drink:'rakı'},
      {model:4,r:1.1,ang:4.7,style:2,drink:null},
    ]},
  ];
  const camps=[];
  lawnGroups.forEach((grp,gi)=>{
    camps.push({cx:grp.cx,cz:grp.cz,group:grassGroupCamp(scene,grp.cx,grp.cz,grp.yaw,grp.accent)});
    grp.members.forEach((m,mi)=>{
      const a=grp.yaw+m.ang;
      const px=grp.cx+Math.cos(a)*m.r, pz=grp.cz+Math.sin(a)*m.r;
      const faceCenter=Math.atan2(grp.cx-px,grp.cz-pz);
      add('Sahil çimlerinde oturan',m.model,px,.035,pz,faceCenter,
        (root,rig)=>seated(root,rig,m.drink,gi*3.1+mi*2.35,false,m.style));
      const site=sites.at(-1);
      site.nightOnly=true;
      site.range=lowPower?55:115;
    });
  });
  let coastIndex=0;
  // Siyah elbiseli kadın: iskele yakınındaki bankta oturur; ayaktaki kopyası daha ileride denizi izler.
  const yakin=(x,z,min=0)=>benches.filter(b=>b.seaside&&!b.occupied&&Math.hypot(b.x-x,b.z-z)>=min).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
  const bank=yakin(-96,124);
  if(bank){
    bank.elbiseli=true;
    add('Elbiseli kadın (oturan)',5,bank.x,bank.y,bank.z,bank.rotation,(root,rig)=>{
      giydir(root);oturt(root,rig);
      const head=rig.bone('Head'),q=head.quaternion.clone(),e=new T.Euler(),d=new T.Quaternion();
      return time=>{e.set(.03*Math.sin(time*.6),.22*Math.sin(time*.23),0);head.quaternion.copy(q).multiply(d.setFromEuler(e))};
    });
    sites.at(-1).ozel=true;
    const b=yakin(bank.x,bank.z,45);
    if(b){
      const c=Math.cos(b.rotation),s=Math.sin(b.rotation);
      add('Elbiseli kadın (ayakta)',5,b.x+c*2.1+s*1.5,b.y,b.z-s*2.1+c*1.5,b.rotation+.25,(root,rig)=>{
        giydir(root);
        const head=rig.bone('Head'),chest=rig.bone('Spine2'),q=head.quaternion.clone(),k=chest.quaternion.clone(),e=new T.Euler(),d=new T.Quaternion();
        return time=>{e.set(0,.3*Math.sin(time*.19),0);head.quaternion.copy(q).multiply(d.setFromEuler(e));e.set(.012*Math.sin(time*1.5),0,0);chest.quaternion.copy(k).multiply(d.setFromEuler(e))};
      });
      sites.at(-1).ozel=true;
    }
  }
  // Oyuncunun oturabileceği boş bank yerleri (yüz bankın önüne bakar).
  const freeSeats=[];
  const benchSeat=(b,offset)=>freeSeats.push({x:b.x+Math.cos(b.rotation)*offset,z:b.z-Math.sin(b.rotation)*offset,y:b.y,
    face:[Math.sin(b.rotation),Math.cos(b.rotation)],bench:true,name:b.seaside?'Sahil bankı':'Bank'});
  for(const [i,b] of benches.entries()) {
    if(b.elbiseli)continue;
    if(!b.occupied && !b.seaside && i%3!==0){benchSeat(b,-.4);benchSeat(b,.4);continue;}
    const drinks=b.seaside && (coastIndex++%3===0 || Math.hypot(b.x+96,b.z-124)<38);
    if(!drinks)benchSeat(b,-.42);
    const seats=drinks?[-.39,.39]:[.2];
    seats.forEach((offset,k)=>{
      const kind=drinks?(k?'bira':'rakı'):null;
      add(kind||'Dinlenen yaya',drinks?(k?1:4):i%6,b.x+Math.cos(b.rotation)*offset,b.y,
        b.z-Math.sin(b.rotation)*offset,b.rotation,(root,rig)=>seated(root,rig,kind,(i*2.7+k*4.6)%12));
    });
  }
  // Deniz kenarındaki kayalıkların üstünde oturan 4 kişilik grup (biri akustik gitar çalar; akşam ve gece görünür).
  const rockPts=[
    {s:17.4,off:1.65,top:.36,yaw:.88,model:1,guitar:true},
    {s:15.2,off:1.95,top:.3,yaw:1.18,model:0,style:1,drink:'bira'},
    {s:19.6,off:1.85,top:.32,yaw:.54,model:3,style:0,drink:'rakı'},
    {s:21.3,off:1.45,top:.27,yaw:.32,model:4,style:1,drink:null},
  ];
  const rockPos=(s,off)=>[-163+.638*s+.77*off,209-.77*s+.638*off];
  const rockMat=new T.MeshStandardMaterial({color:0x7e7a70,roughness:.94});
  const rockGeo=new T.DodecahedronGeometry(1,1);
  rockPts.forEach((rk,ri)=>{
    const [rx,rz]=rockPos(rk.s,rk.off);
    const boulder=new T.Mesh(rockGeo,rockMat);
    boulder.position.set(rx,rk.top-.38,rz);
    boulder.scale.set(1.05,.52,.98);
    boulder.rotation.y=ri*1.1;
    boulder.castShadow=boulder.receiveShadow=true;
    scene.add(boulder);
    add(rk.guitar?'Kayalıkta gitarist':'Kayalıkta oturan',rk.model,rx,rk.top,rz,rk.yaw,
      rk.guitar?(root,rig)=>guitarist(root,rig,1.4):(root,rig)=>seated(root,rig,rk.drink,ri*2.9,false,rk.style??0,.38));
    const site=sites.at(-1);
    site.nightOnly=true;
    site.range=lowPower?55:115;
  });
  {
    const [lx,lz]=rockPos(18.1,1.25);
    const rockCamp=new T.Group();
    rockCamp.position.set(lx,.24,lz);rockCamp.visible=false;
    mesh(rockCamp,new T.CylinderGeometry(.055,.065,.03,12),0x2d3538,0,.015,0);
    const lantern=new T.Mesh(new T.CylinderGeometry(.045,.045,.11,12),new T.MeshStandardMaterial({color:0xffe4b2,emissive:0xffbe66,emissiveIntensity:1.5,roughness:.25}));
    lantern.position.set(0,.085,0);rockCamp.add(lantern);
    mesh(rockCamp,new T.CylinderGeometry(.06,.06,.02,12),0x2d3538,0,.15,0);
    mesh(rockCamp,new T.CylinderGeometry(.03,.03,.16,10),0x36593b,.18,.08,.12);
    scene.add(rockCamp);
    camps.push({cx:lx,cz:lz,group:rockCamp});
  }
  const update=(time,camera,night=false)=>{
    if(!camera)return;
    for(const camp of camps) {
      camp.group.visible=night&&Math.hypot(camera.position.x-camp.cx,camera.position.z-camp.cz)<(lowPower?55:115);
    }
    for(const site of sites) {
      const {x,y,z,asset}=site;
      const range=site.range??(site.scale>1?400:lowPower?42:85);
      const visible=(!site.nightOnly||night)&&Math.hypot(camera.position.x-x,camera.position.y-y,camera.position.z-z)<range;
      if(site.root)site.root.visible=visible;
      if(!visible || !asset.template)continue;
      if(!site.root) {
        const root=cloneSkinned(asset.template);
        root.name=site.name;
        if(site.scale===1&&!site.ozel)site.dressUp=dress(root,asset.model);
        const mixer=new T.AnimationMixer(root);
        mixer.clipAction(asset.idle).play();
        mixer.update(.05);
        root.traverse(node=>{
          if(node.isMesh){node.castShadow=true;node.receiveShadow=true;node.frustumCulled=false;}
        });
        site.animate=site.setup(root,poseRig(root));
        root.position.set(x,y,z);
        root.rotation.y=site.yaw;
        root.scale.setScalar(site.scale);
        scene.add(root);
        site.root=root;
      }
      if(site.dressUp&&site.dressed!==seasonVersion()){
        site.dressUp(lookFor(site.seq,KADIN.has(asset.model)));site.dressed=seasonVersion();
      }
      site.animate?.(time);
    }
  };
  update.freeSeats=freeSeats;
  return update;
}
