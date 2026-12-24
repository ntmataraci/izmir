import * as T from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

// Motosiklet: models/motor.glb. Parçalar: govde, gidon (ön çatal ve çamurlukla), on / arka tekerlek,
// uzak (trafikte kullanılan tek parça sade hâli). Boyalı yüzeyler maskeyle ayrılır, her motora ayrı renk verilir.
export const MOTOR_RENK = [0xb3261e, 0xe9dfc6, 0x1f5fa8, 0x2f6b4a, 0xe08a1e, 0x24272b, 0x6fb3c9, 0xd9c23a];
const TILT = .33, HEAD = [0, .447, -.558]; // gidon ekseninin eğimi ve üzerindeki nokta
let parts = null;

export function loadMotor() {
  return parts ??= new GLTFLoader().loadAsync('./models/motor.glb').then(({ scene }) => {
    const m = {}; scene.updateMatrixWorld(true);
    scene.traverse(o => { if (o.isMesh) m[o.name] = o; });
    return m;
  });
}
// color verilmezse renk InstancedMesh.instanceColor'dan gelir.
export function motorPaint(src, color = null) {
  const mat = src.clone(), mask = { value: src.aoMap }, tint = { value: new T.Color(color ?? 0xffffff) };
  mat.aoMap = null;
  mat.customProgramCacheKey = () => 'motor-boya';
  mat.onBeforeCompile = s => {
    s.uniforms.boyaMaske = mask; s.uniforms.boyaRenk = tint;
    s.fragmentShader = 'uniform sampler2D boyaMaske;uniform vec3 boyaRenk;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      vec3 boya=boyaRenk;
      #ifdef USE_COLOR
        boya*=vColor;
      #endif
      diffuseColor.rgb*=mix(vec3(1.),boya,texture2D(boyaMaske,vMapUv).r);`);
  };
  return mat;
}

// Binilebilir motor. Geometri sonradan yüklenir; tutamak ve basamak noktaları baştan hazırdır (surus.js).
export function motorModel(color) {
  const group = new T.Group(), steer = new T.Group(), front = new T.Group(), rear = new T.Group(), grips = [], feet = [];
  steer.position.set(...HEAD); steer.rotation.x = TILT; group.add(steer);
  const inSteer = (o, x, y, z) => { o.position.set(x, y, z); group.add(o); group.updateMatrixWorld(true); steer.attach(o); return o; };
  for (const s of [-1, 1]) {
    grips.push(inSteer(new T.Object3D(), s * .265, .955, -.215));
    const f = new T.Object3D(); f.position.set(s * .19, .2, -.06); group.add(f); feet.push(f);
  }
  inSteer(front, 0, .28, -.651); rear.position.set(0, .2837, .5524); group.add(rear);
  const ready = loadMotor().then(m => {
    const mat = motorPaint(m.govde.material, color);
    const add = (src, parent, x = 0, y = 0, z = 0) => { const o = new T.Mesh(src.geometry, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
    add(m.govde, group); add(m.on, front); add(m.arka, rear);
    const bar = add(m.gidon, group); bar.position.copy(m.gidon.position);
    // Gidon o an çevrilmiş olabilir: düz konumda bağla.
    const y = steer.rotation.y; steer.rotation.y = 0;
    const keep = group.matrixWorld.clone(); steer.updateMatrix();
    bar.updateMatrix(); bar.matrix.premultiply(steer.matrix.clone().invert()); bar.matrix.decompose(bar.position, bar.quaternion, bar.scale);
    group.remove(bar); steer.add(bar); steer.rotation.y = y; group.matrixWorld.copy(keep);
  }).catch(e => console.warn('Motor modeli yüklenemedi:', e?.message || e));
  return { group, wheels: [front, rear], radius: .2835, steer, crank: null, grips, feet, ready };
}
