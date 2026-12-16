import * as T from './vendor/three.module.min.js';

// Kaynaklar, sahnedeki armatürlerin gerçek konumlarından alınır.
// Aynı ışıkları tekrar kullanarak gece boyunca shader sayısını sabit tut.
export function streetLighting(scene, sources, lowPower) {
  const group = new T.Group();
  scene.add(group);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64,64,0,64,64,64);
  for (const [r,a] of [[0,1],[.1,.58],[.26,.17],[.6,.035],[1,0]]) {
    gradient.addColorStop(r, 'rgba(255,255,255,'+a+')');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,128,128);
  const halo = new T.SpriteMaterial({
    map:new T.CanvasTexture(canvas), color:0xffc476, opacity:.72,
    blending:T.AdditiveBlending, depthWrite:false
  });
  const sprites = Array.from({length:lowPower ? 6 : 16}, () => {
    const sprite = new T.Sprite(halo);
    group.add(sprite);
    return sprite;
  });
  const slots = Array.from({length:lowPower ? 0 : 3}, () => {
    const light = new T.PointLight(0xffcd8e,0,12,2);
    group.add(light);
    return {light,source:null};
  });
  const near = [], last = new T.Vector3(), toward = new T.Vector3();
  let fresh = true;
  function enable(on) {
    group.visible = on;
    fresh = true;
  }
  function update(eye,dt) {
    if (!group.visible) return;
    // Arama yalnızca yürüdükçe yenilenir. Işınlanmada eski ışıkları taşıma.
    const move = eye.distanceToSquared(last);
    if (fresh || move > .64) {
      last.copy(eye);
      near.length = 0;
      for (const source of sources) {
        const d = eye.distanceToSquared(source.pos);
        if (d > 10000) continue;
        source.dist = d;
        near.push(source);
      }
      near.sort((a,b)=>a.dist-b.dist);
    }
    for (let i=0;i<sprites.length;i++) {
      const sprite=sprites[i], s=near[i];
      sprite.visible=!!s;
      if (!s) continue;
      toward.subVectors(eye,s.pos).normalize();
      sprite.position.copy(s.pos).addScaledVector(toward,.32);
      sprite.scale.setScalar(3.4*(1-T.MathUtils.smoothstep(s.dist,4900,10000)));
    }
    const reset = fresh || move > 400;
    const wanted = near.slice(0,slots.length).filter(s=>s.dist<625);
    if (reset) for (const slot of slots) slot.source=null;
    for (const slot of slots) {
      const light=slot.light;
      if (slot.source && !wanted.includes(slot.source)) {
        light.intensity=Math.max(0,light.intensity-dt*300);
        if (light.intensity>0) continue;
        slot.source=null;
      }
      if (!slot.source) {
        slot.source=wanted.find(s=>!slots.some(other=>other.source===s));
        light.intensity=0;
        if (!slot.source) continue;
        light.position.copy(slot.source.pos);
        light.position.y-=.52;
        light.distance=light.position.y*1.7+4;
      }
      const power=1.65*light.position.y**2*(1-T.MathUtils.smoothstep(slot.source.dist,225,625));
      light.intensity=reset ? power : T.MathUtils.lerp(light.intensity,power,1-Math.exp(-dt*9));
    }
    fresh=false;
  }
  return {enable,update};
}
