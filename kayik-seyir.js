import * as T from './vendor/three.module.min.js';

export function createSailing({world,player,camera,getFishing,release,restore,toast,reducedMotion}){
  let boat=null,home,heading=0,speed=0,time=0,clearance=0,lastWarning=-10;
  let phase=0,catches=0,lookOffset=0,lookPitch=null;
  const hud=document.createElement('div');
  hud.id='boat-helm';hud.hidden=true;
  hud.innerHTML='<strong></strong><span>W / S · Gaz / geri &nbsp; A / D · Dümen</span><div><button>O · Olta at</button><button>U · Rıhtıma dön</button></div>';
  document.body.append(hud);
  const status=hud.querySelector('strong'),[cast,back]=hud.querySelectorAll('button');
  const wake=new T.Group();
  const foam=new T.MeshBasicMaterial({color:0xc6eef1,transparent:true,opacity:.4,depthWrite:false});
  const circle=new T.CircleGeometry(1,8);
  for(let i=0;i<40;i++){
    const patch=new T.Mesh(circle,foam);
    patch.rotation.x=-Math.PI/2;wake.add(patch);
  }
  wake.visible=false;world.scene.add(wake);
  const hotspot=new T.Mesh(new T.RingGeometry(8,9.2,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x68f0d4,transparent:true,opacity:.65,side:T.DoubleSide,depthWrite:false}));
  hotspot.visible=false;world.scene.add(hotspot);
  let hotPos=[0,0],hotValid=false;
  function placeHotspot(px,pz){
    for(let i=0;i<16;i++){
      const a=Math.random()*Math.PI*2,r=70+Math.random()*90,x=px+Math.cos(a)*r,z=pz+Math.sin(a)*r;
      if(world.isWater(x,z)&&world.shore(x,z).d>=42){hotPos=[x,z];hotValid=true;hotspot.position.set(x,-.48,z);return}
    }
    hotValid=false;
  }
  function board(b,yaw,pitch){
    if(boat||getFishing().state!=='none')return;
    phase=catches=0;
    centerLook();
    hud.className=b.canoe?'canoe':'';
    hud.querySelector('span').textContent=b.canoe?'W / S · Kürek çek / geri    A / D · Dön\nSürükle · Etrafa bak    Çift tık · Öne bak':'W / S · Gaz / geri   A / D · Dümen';
    back.textContent=b.canoe?'U · Sahile dön':'U · Rıhtıma dön';
    home={p:player.clone(),yaw,pitch};
    boat=b;heading=b.hd-Math.PI/2;speed=0;
    player.set(b.x,1.5,b.z);
    // Kavisli rıhtımda komşu kayıklar arasından düz çıkış yoksa
    // manevrayı otomatik tamamlayıp en yakın açık noktada dümen ver.
    const course=heading;
    let clear=false;
    for(const offset of [0,10,16,24,36,52,72]){
      for(const turn of offset?[0,.4,-.4,.8,-.8,1.2,-1.2,1.6,-1.6,2.2,-2.2,Math.PI]:[0]){
        const angle=course+turn,dx=-Math.sin(angle),dz=-Math.cos(angle);
        const x=b.x+dx*offset,z=b.z+dz*offset;
        if(![0,2,4,6,8,10,12,14].every(d=>navigable(x+d*dx,z+d*dz,angle)))continue;
        player.set(x,1.5,z);heading=angle;clear=true;break;
      }
      if(clear)break;
    }
    clearance=world.shore(player.x,player.z).d;
    boat.lines.visible=false;hud.hidden=false;document.body.classList.add('sailing');
    if(getFishing()?.gear?.finder)placeHotspot(player.x,player.z);
    release();
    if(b.canoe){toast('Üç balık yakala! W ile açıl, O ile oltanı at.');return}
    toast('W ile rıhtımdan ayrıl. Büyük balıklar için kıyıdan 40 m açıl.');
  }
  function dock(){
    if(!boat)return;
    document.body.classList.remove('sailing');getFishing().stow();
    boat.model.position.set(boat.x,0,boat.z);boat.model.rotation.set(0,0,0);
    boat.stroke?.(0,0);boat.showCatch?.(0);
    boat.lines.visible=true;boat=null;wake.visible=false;hotspot.visible=false;hud.hidden=true;
    player.copy(home.p);restore(home.yaw,home.pitch);release();
  }
  function askDock(){
    if(getFishing().busy){toast('Önce balığı çek.');return}
    const message=boat.canoe?'Sahile döndün. Bu turda '+catches+' balık yakaladın.':'Kayığı bağladın. Balıkların kovada.';
    dock();toast(message);
  }
  back.onclick=askDock;
  cast.onclick=()=>{cast.blur();getFishing().boatAction()};
  window.addEventListener('keydown',e=>{
    if(!boat||e.code!=='KeyU'||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
    e.stopImmediatePropagation();e.preventDefault();askDock();
  },true);
  function navigable(x,z,angle){
    if(Math.hypot(x-boat.x,z-boat.z)>1200)return false;
    for(const off of [0,boat.len*.5,-boat.len*.5]){
      const a=x-Math.sin(angle)*off,b=z-Math.cos(angle)*off;
      if(!world.isWater(a,b))return false;
      for(const other of world.boats){
        if(other===boat||Math.abs(a-other.x)>7||Math.abs(b-other.z)>7)continue;
        const u=a-other.x,v=b-other.z;
        if(Math.abs(u*Math.cos(other.hd)-v*Math.sin(other.hd))<other.len*.5+.65&&
          Math.abs(u*Math.sin(other.hd)+v*Math.cos(other.hd))<1.95)return false;
      }
    }
    return true;
  }
  function update(dt,throttle,turn){
    time+=dt;
    const fishing=getFishing(),anchored=fishing.state!=='none';
    if(anchored)speed=0;
    else{
      const next=heading-turn*dt*1.12;
      if(turn&&navigable(player.x,player.z,next))heading=next;
      if(boat.canoe)phase+=throttle*dt*4.6;
      const desired=throttle*(boat.canoe?(throttle>0?3.8:2.2)+.32*Math.sin(phase*2):(throttle>0?10:4));
      speed+=Math.max(-9*dt,Math.min(7*dt,desired-speed));
      const x=player.x-Math.sin(heading)*speed*dt,z=player.z-Math.cos(heading)*speed*dt;
      if(speed&&navigable(x,z,heading)){player.x=x;player.z=z}
      else if(speed){
        speed=0;
        if(time-lastWarning>3){toast('Geçiş kapalı. Geri git veya yön değiştir.');lastWarning=time}
      }
    }
    clearance=world.shore(player.x,player.z).d;
    const bob=reducedMotion?0:Math.sin(time*1.7)*.038;
    boat.model.position.set(player.x,bob,player.z);
    boat.model.rotation.y=heading+Math.PI/2-boat.hd;
    boat.stroke?.(phase,reducedMotion||anchored?0:Math.min(1,Math.abs(speed)/2));
    wake.visible=speed>1&&!reducedMotion;
    if(wake.visible){
      wake.position.set(player.x,-.548,player.z);wake.rotation.y=heading;
      wake.children.forEach((p,i)=>{
        const age=(time*1.25+i*.123)%1;
        p.position.set((i%2?1:-1)*(.45+age*1.6),0,boat.len/2+age*speed*.85);
        p.scale.set(.18*(1-age)+.05,.55*(1-age)+.08,1);
      });
    }
    const hasFinder=!!fishing.gear?.finder;
    hotspot.visible=hasFinder&&hotValid;
    if(hotspot.visible){const s=1+Math.sin(time*3)*.08;hotspot.scale.set(s,1,s);}
    const inHot=hasFinder&&hotValid&&Math.hypot(player.x-hotPos[0],player.z-hotPos[1])<15;
    const area=inHot?'📡 Balık Sürüsü (Nadir Şans!)':clearance>=40?'Açık su · Büyük balık':'Kıyı · '+Math.ceil(40-clearance)+' m daha açıl';
    status.textContent=(anchored?'Demirde':Math.round(Math.abs(speed)*3.6)+' km/sa')+'  ·  '+area;
    if(boat.canoe)status.textContent=(catches>=3?'✓ Hedef tamam · '+catches+' balık':'Kano · '+catches+'/3 balık')+'  ·  '+area;
    cast.disabled=fishing.busy;
    cast.textContent=!anchored?'O · Olta at':fishing.state==='bite'?'Balığı çek':'Oltayı topla';
    hud.hidden=fishing.busy;
    return heading;
  }
  function centerLook(){
    lookOffset=0;
    lookPitch=null;
  }
  function defaultPitch(){
    const drop=(getFishing().state==='none'?2.48:1.88)-1.1*(1-Math.max(0,Math.cos(lookOffset)));
    return -Math.atan2(drop,5.36);
  }
  function lookAround(dx,dy=0){
    if(!boat?.canoe)return false;
    if(dy)lookPitch=T.MathUtils.clamp((lookPitch??defaultPitch())-dy*.0038,-1.4,1.35);
    lookOffset=T.MathUtils.clamp(lookOffset-dx*.0045,-Math.PI*.8,Math.PI*.8);
    return true;
  }
  function view(){
    const dx=Math.sin(heading),dz=Math.cos(heading),d=boat.len*.58+5;
    const side=getFishing().state==='none'?1.15:5;
    if(boat.canoe){
      const y=.77+boat.model.position.y;
      camera.position.set(player.x+.36*dx,y,player.z+.36*dz);
      const angle=heading+lookOffset;
      camera.rotation.set(lookPitch??defaultPitch(),angle,0,'YXZ');
      world.focus(player.x,player.z,95);
      return;
    }
    camera.position.set(player.x+d*dx+side*dz,4.7,player.z+d*dz-side*dx);
    camera.lookAt(player.x-3*dx,.65,player.z-3*dz);
    world.focus(player.x,player.z,95);
  }
  return {board,dock,update,view,lookAround,centerLook,
    get lookOffset(){return boat?.canoe?lookOffset:0},
    recordCatch(){if(boat?.canoe)boat.showCatch(++catches)},get active(){return !!boat},
    get sound(){return boat&&!boat.canoe?{speed,anchored:getFishing().state!=='none'}:null},
    get tackle(){return boat?{dx:-Math.sin(heading),dz:-Math.cos(heading),canoe:!!boat.canoe,reach:boat.canoe ? .66 : boat.len*.43,deep:clearance>=40,hot:!!getFishing()?.gear?.finder&&hotValid&&Math.hypot(player.x-hotPos[0],player.z-hotPos[1])<15}:null}
  };
}
