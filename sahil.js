import {dress,lookFor,KADIN,seasonVersion} from './kiyafet.js';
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
function poseRig(root) {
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
  function sit() {
    const hips=bone('Hips');
    hips.position.set(0,.557,-.03);
    for(const side of ['Left','Right']) {
      const thigh=bone(side+'UpLeg'), knee=bone(side+'Leg'), foot=bone(side+'Foot');
      const outward=side==='Left'?1:-1;
      aim(thigh,knee,v(.13*outward,-.15,1));
      aim(knee,foot,v(.05*outward,-1,.22));
      aim(foot,bone(side+'ToeBase'),v(.17*outward,-.68,1));
      arm(side,v(.17*outward,.722,.26),v(0,-.52,1));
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

function seated(root,rig,drink,phase,atTable=false) {
  rig.sit();
  if (!drink) return;
  const beer=drink==='bira', glass=beverage(root,beer);
  const mouth=rig.point(root.getObjectByName('Bip01_MBottomLip'));
  const rest=atTable?v(-.17,.844,.36):v(-.17,.8,.32);
  const peanut=atTable?mesh(root,new T.SphereGeometry(.012,8,6),0xefbc75):null;
  const bowl=v(.126,.815,.429);
  const fingers=v(.16,.85,.29);
  return time=>{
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
  let coastIndex=0;
  // Oyuncunun oturabileceği boş bank yerleri (yüz bankın önüne bakar).
  const freeSeats=[];
  const benchSeat=(b,offset)=>freeSeats.push({x:b.x+Math.cos(b.rotation)*offset,z:b.z-Math.sin(b.rotation)*offset,y:b.y,
    face:[Math.sin(b.rotation),Math.cos(b.rotation)],bench:true,name:b.seaside?'Sahil bankı':'Bank'});
  for(const [i,b] of benches.entries()) {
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
  const update=(time,camera,night=false)=>{
    if(!camera)return;
    for(const site of sites) {
      const {x,y,z,asset}=site;
      const range=site.range??(site.scale>1?400:lowPower?42:85);
      const visible=(!site.nightOnly||night)&&Math.hypot(camera.position.x-x,camera.position.y-y,camera.position.z-z)<range;
      if(site.root)site.root.visible=visible;
      if(!visible || !asset.template)continue;
      if(!site.root) {
        const root=cloneSkinned(asset.template);
        root.name=site.name;
        if(site.scale===1)site.dressUp=dress(root,asset.model);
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
