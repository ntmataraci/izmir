import * as T from './vendor/three.module.min.js';

export const amazonlar = [[-46.6, -3.6], [-39.2, -11.2]];
export const anitMerkezi = [348.1, -38];
export const insanHaklari = [-830.5, 643];

// Anayasa Meydanı'ndaki üç üst üste OSM izi aynı yapıya ait.
export function anitIzi(b) {
  return b.n === 'Atatürk, Annesi ve Kadın Hakları Anıtı' ||
    (Math.hypot(b.p[0] - anitMerkezi[0], b.p[1] - anitMerkezi[1]) < 9 && (b.h === 36 || b.mh === 6.5));
}

export function addMonuments(scene, box, cyl, textSign, flagMaterial) {
  const stone = 0xe7e4db, bronze = 0x513b2e;
  const [x,z] = anitMerkezi;
  cyl(0xb3afa5,x,.08,z,17.5,.16);
  cyl(0xd5d1c8,x,.21,z,16.8,.12);
  const concrete = new T.MeshStandardMaterial({ color: stone, roughness: .8 });
  // Yedi plakanın kaideye yaklaşan kısımları dışa kıvrılır.
  for (let i=0; i<7; i++) {
    const height = [36,38.5,41.7,39,35.5,37,40][i];
    const shape = new T.Shape();
    shape.moveTo(4.1,height);
    shape.lineTo(4.1,9);
    shape.bezierCurveTo(4.1,6.2,8.4,2,11,.25);
    shape.lineTo(15.6,.25);
    shape.bezierCurveTo(11,2.6,6,6.6,5.8,10);
    shape.lineTo(4.8,height);
    shape.closePath();
    const geometry = new T.ExtrudeGeometry(shape,{depth:2.6,bevelEnabled:false});
    geometry.translate(0,0,-1.3);
    const panel = new T.Mesh(geometry,concrete);
    panel.position.set(x,0,z);
    panel.rotation.y = i*2*Math.PI/7;
    panel.castShadow = panel.receiveShadow = true;
    scene.add(panel);
  }
  cyl(stone,x,8.7,z,6.6,.5);
  cyl(bronze,x,11.1,z,6.45,4.4);
  const map = new T.TextureLoader().load('./models/anit-kusak.jpg');
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  map.repeat.x = 3;
  const belt = new T.Mesh(new T.CylinderGeometry(6.49,6.49,4.3,96,1,true),
    new T.MeshStandardMaterial({map, bumpMap:map, bumpScale:.22, roughness:.68, metalness:.18}));
  belt.rotation.y = Math.PI/2;
  belt.position.set(x,11.1,z);
  scene.add(belt);
  cyl(0xb1b3b4,x-10,12,z+15,.11,24);
  const flag = new T.Mesh(new T.PlaneGeometry(5.6,3.5),flagMaterial);
  flag.position.set(x-7.2,22,z+15);
  scene.add(flag);
  textSign('ATATÜRK, ANNESİ VE KADIN HAKLARI ANITI',x-15.2,.8,z,6,.87,-Math.PI/2,'#463b32','#efdfb8');

  // İnsan Hakları Anıtı. Yol levhası kapının içinden denize doğru yükselir.
  const [cx,cz] = insanHaklari;
  const metal = 0x635345;
  cyl(0xc0bdb3,cx,.035,cz,15,.07);
  cyl(0x839c99,cx,.12,cz,8,.12);
  box(stone,cx,.28,cz,8,.27,12);
  for (const side of [-1,1]) box(metal,cx+side*4.2,5,cz,1.25,10,1.5);
  box(metal,cx,10,cz,9.65,1.2,1.5);
  const strip = (offset, y, width, length, color) => {
    const angle = Math.atan2(8.2,12);
    const part = new T.Mesh(new T.BoxGeometry(width,.16,length),new T.MeshStandardMaterial({color,roughness:.68}));
    part.position.set(offset,y,0);
    part.rotation.x = -angle;
    return part;
  };
  const road = new T.Group();
  road.position.set(cx,4.56,cz);
  const ramp = strip(0,0,6,Math.hypot(8.2,12),0x3a3e42);
  const vertices = ramp.geometry.attributes.position;
  for(let i=0;i<vertices.count;i++) {
    if(vertices.getZ(i)>0)vertices.setX(i,vertices.getX(i)*.41);
  }
  ramp.geometry.computeVertexNormals();
  road.add(ramp);
  for(const side of [-1,1]) {
    const rail = strip(side*2.11,.12,.15,14.65,0xb29a72);
    const edge = rail.geometry.attributes.position;
    for(let i=0;i<edge.count;i++)edge.setX(i,edge.getX(i)-side*.88*Math.sign(edge.getZ(i)));
    road.add(rail);
  }
  for(let i=0;i<13;i++) {
    const dash = strip(0,0,.095,.65,0xd9cdb0);
    dash.position.set(0,(i-6)*.62+.17,(i-6)*.91);
    road.add(dash);
  }
  scene.add(road);
  textSign('İNSAN HAKLARI ANITI',cx,.65,cz-6.22,4,.62,Math.PI,'#403c38','#f1e2bd');
  for(const [px,pz] of amazonlar) {
    cyl(0xbdb6a9,px,.16,pz,1.04,.32);
    cyl(stone,px,1,pz,.72,1.55);
    cyl(0xd9cdbc,px,1.78,pz,.85,.16);
    cyl(bronze,px,1.94,pz,.48,.18);
  }
}
