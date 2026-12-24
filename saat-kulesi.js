import * as T from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

// Sahil Saat Kulesi: models/saat-kulesi.glb (Tripo ile üretildi, dokusuna işlenmiş gölge giderildi). Temsilîdir, gerçek bir yapı değildir.
// Yer: Sahil durağının 33 m batısındaki boş alan. Model yüklenmezse yalnızca kaide görünür.
export const sahilKulesi = { x: -124, z: 128, boy: 16, yaw: .94, yaricap: 2.5 };

export function addSeasideTower({ scene, cyl, textSign, streetFixtures }) {
  const { x, z, boy, yaw, yaricap } = sahilKulesi;
  streetFixtures.push([x, z, yaricap]); // yürünemez alan
  cyl(0xb9b3a6, x, .07, z, 4.2, .14);
  cyl(0xd3ccbd, x, .1, z, 3.5, .2);
  const front = 2.05;
  textSign('SAHİL SAAT KULESİ', x + Math.sin(yaw) * front, .4, z + Math.cos(yaw) * front, 1.9, .28, yaw, '#4a3f35', '#f1e2bd');

  const materials = [];
  let night = false;
  // Gece alttan aydınlatılmış taş etkisi: ek ışık kaynağı kullanmadan, kendi dokusuyla parlar.
  const glow = () => { for (const m of materials) m.emissiveIntensity = night ? .55 : 0; };
  new GLTFLoader().loadAsync('./models/saat-kulesi.glb').then(({ scene: model }) => {
    const box = new T.Box3().setFromObject(model), k = boy / (box.max.y - box.min.y);
    model.scale.multiplyScalar(k);
    model.position.set(x, .2 - box.min.y * k, z); // modelin merkezi ortada, tabanı kaideye oturt
    model.rotation.y = yaw - Math.PI / 2; // modelin +x cephesi denize baksın
    model.name = 'Sahil Saat Kulesi';
    model.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      const m = o.material;
      m.emissive.set(0xffc98a); m.emissiveMap = m.map;
      if (!materials.includes(m)) materials.push(m);
    });
    glow();
    scene.add(model);
  }).catch(e => console.warn('Saat kulesi yüklenemedi:', e?.message || e));
  return { setNight(on) { night = on; glow(); } };
}
