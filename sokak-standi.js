import * as T from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

// Hazır modelden yerleştirilen iki parça: Cumhuriyet Meydanı'ndaki atlı anıt ve sahildeki yemek standı.
function place(scene, url, x, y, z, yaw, scale) {
  new GLTFLoader().loadAsync(url).then(({ scene: m }) => {
    m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(scale); scene.add(m);
  }).catch(e => console.warn(url + ' yüklenemedi:', e?.message || e));
}

// Modelin boyu 1 birim, at -x yönüne bakar; meydanda denize (-z) döndürülür.
export function addHorseMonument(scene, at) {
  if (at) place(scene, './models/atli-anit.glb', at.x, at.y, at.z, -Math.PI / 2, at.h);
}

const MENU = [
  { id: 'pilav', name: 'Nohutlu pilav', price: 90, line: 'Karabiberi üstünde, buyur.' },
  { id: 'pilav', name: 'Tavuklu pilav', price: 130, line: 'Tavuğu bol koydum.' },
  { id: 'kumru', name: 'Kumru', price: 150, line: 'Ekmeği nohut mayalı, sıcak sıcak.' },
  { id: 'ayran', name: 'Ayran', price: 35 },
  { id: 'cay', name: 'Çay', price: 20 }
];

// Tezgâh yürüyüş yoluna koşut durur; satıcı kara tarafında, müşteri deniz tarafında.
export function addFoodStand({ scene, streetFixtures }) {
  const x = -88, z = 112, a = Math.atan2(-.79, .6), k = 1.08, y = .06;
  const at = (u, v) => [x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v];
  place(scene, './models/sokak-standi.glb', x, y, z, a, k);
  for (const v of [-1.05, -.35, .35, 1.05]) streetFixtures.push([...at(0, v), .55]);
  const [vx, vz] = at(-.85, -.1), [sx, sz] = at(1.35, 0);
  const yaw = Math.atan2(sx - vx, sz - vz);
  const npc = { x: vx, y: .07, z: vz, yaw, baseYaw: yaw, stationary: true, waiting: true, phase: 2.1, height: .98, build: 1.03,
    model: 2, outfit: { shirt: 0xf3f1ea, pants: 0x30353b, shoe: 0x262423, pattern: 5 } };
  return { staff: [npc], spots: [{ kind: 'stand', title: 'Sahil Pilavcısı', who: 'Pilavcı', greet: 'Hoş geldin! Pilav yeni demlendi, kumru da var.', items: MENU,
    talk: ['Akşamüstü burası dolar, erken geldin.', 'Nohudu akşamdan ıslatırım, sırrı bu.', 'Vapurdan inen önce bana uğrar.'], x: sx, z: sz, r: 1.9, npc }] };
}
