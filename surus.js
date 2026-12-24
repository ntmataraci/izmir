import * as T from './vendor/three.module.min.js';

// Sürücü pozu: karakterin kalçası seleye, elleri gidona, ayakları pedala ya da tablaya iki kemikli
// ters kinematikle oturtulur. Hedefler aracın kendi noktalarıdır (bisiklet.js), bu yüzden gidon
// dönünce eller, pedal dönünce bacaklar kendiliğinden izler.
const V = () => new T.Vector3(), Q = () => new T.Quaternion();
const a = V(), b = V(), c = V(), d1 = V(), d2 = V(), knee = V(), perp = V(), tgt = V(), end = V(), up = V(), fwd = V(), right = V(), pole = V(), hip = V(), off = V();
const q = Q(), pq = Q(), qv = Q(), qy = Q(), turnY = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);
const nat = { LeftFoot: V(), RightFoot: V(), LeftHand: V(), RightHand: V() };
const smooth = (x, lo, hi) => T.MathUtils.smoothstep(x, lo, hi);
const USED = ['Hips', 'Spine', 'Spine1', 'Neck', 'Head', ...['Left', 'Right'].flatMap(s => ['UpLeg', 'Leg', 'Foot', 'Arm', 'ForeArm', 'Hand', ...['Index', 'Middle', 'Ring', 'Pinky'].flatMap(f => [1, 2, 3].map(n => 'Hand' + f + n))].map(n => s + n))];

export function createRiderPose() {
  let owner = null, bones = {}, kept = [];
  function bind(root) {
    owner = root; bones = {}; root.traverse(o => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, '')] = o; });
    kept = USED.filter(n => bones[n]).map(n => ({ o: bones[n], q: Q() })); kept.on = false;
  }
  // Dünya uzayında bir dönüşü kemiğe uygular.
  function spin(o, world) { o.parent.getWorldQuaternion(pq); o.quaternion.premultiply(q.copy(pq).invert().multiply(world).multiply(pq)); o.updateWorldMatrix(false, true); }
  const bend = (name, axis, angle) => { const o = bones[name]; if (o && angle) spin(o, qv.setFromAxisAngle(axis, angle)); };
  function aim(o, child, point, k = 1) {
    o.getWorldPosition(a); child.getWorldPosition(b);
    qv.setFromUnitVectors(b.sub(a).normalize(), c.copy(point).sub(a).normalize()); if (k < 1) qv.slerp(qy.identity(), 1 - k); spin(o, qv);
  }
  function limb(u, l, e, target, bendTo) {
    const U = bones[u], L = bones[l], E = bones[e]; if (!U || !L || !E) return;
    U.getWorldPosition(d1); L.getWorldPosition(d2); E.getWorldPosition(end);
    const l1 = d1.distanceTo(d2), l2 = d2.distanceTo(end); d2.copy(target).sub(d1);
    const d = T.MathUtils.clamp(d2.length(), Math.abs(l1 - l2) + .02, l1 + l2 - .004); d2.normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    perp.copy(bendTo).addScaledVector(d2, -bendTo.dot(d2)).normalize();
    knee.copy(d1).addScaledVector(d2, x).addScaledVector(perp, h); end.copy(d1).addScaledVector(d2, d);
    aim(U, L, knee); aim(L, E, end);
  }
  return {
    // Animasyon her karede yalnız değişen kemikleri yazar; poz birikmesin diye önce geri alınır.
    restore(root) { if (owner !== root) bind(root); if (kept.on) { for (const k of kept) k.o.quaternion.copy(k.q); kept.on = false; } },
    // holder: karakterin zemindeki kökü, lean: içindeki kaydırılabilir düğüm, r: rentals.rider
    apply(root, holder, lean, r) {
      if (owner !== root) bind(root);
      for (const k of kept) k.q.copy(k.o.quaternion); kept.on = true;
      const g = r.v.group, motor = r.v.kind === 'motor', bike = r.v.kind !== 'scooter', k = smooth(r.k, 0, 1);
      g.updateWorldMatrix(true, true); g.getWorldQuaternion(qv);
      up.set(0, 1, 0).applyQuaternion(qv); fwd.set(0, 0, -1).applyQuaternion(qv); right.set(1, 0, 0).applyQuaternion(qv);
      holder.quaternion.slerp(qy.copy(qv).multiply(turnY), k); lean.position.set(0, 0, 0); lean.rotation.set(0, 0, 0); holder.updateWorldMatrix(true, true);
      for (const n in nat) bones[n]?.getWorldPosition(nat[n]);
      // Gövde: öne eğim, pedal salınımı, hızlanırken biraz daha eğil, frende doğrul
      const pitch = ((motor ? .1 : bike ? .46 : .2) + r.accel * .12) * k, sway = bike && !motor ? Math.sin(r.crank) * .035 * r.vel * k : 0, side = d1.copy(right).negate();
      bend('Spine', side, 0); bend('Spine', right, -pitch * .6); bend('Spine1', right, -pitch * .4); bend('Spine', fwd, sway);
      bend('Neck', right, pitch * .35); bend('Head', right, pitch * .4); bend('Head', up, r.steer * .5 * k);
      // Kalça
      const H = bones.Hips; H.getWorldPosition(hip);
      if (motor) tgt.set(0, .88, .15).applyMatrix4(g.matrixWorld); // motorun selesi
      else if (bike) tgt.set(0, 1.0 + Math.sin(r.crank * 2) * .008 * r.vel, .2).applyMatrix4(g.matrixWorld);
      else { holder.getWorldPosition(b); tgt.set(-.01, .21 + (hip.y - b.y) - .07 - r.push * .05, .02).applyMatrix4(g.matrixWorld); }
      holder.getWorldQuaternion(q).invert(); lean.position.copy(tgt.sub(hip).multiplyScalar(k).applyQuaternion(q)); lean.updateWorldMatrix(true, true);
      for (const s of ['Left', 'Right']) {
        const sg = s === 'Left' ? -1 : 1, foot = s + 'Foot';
        // Binerken sağ bacak arkadan aşar, sol ayak en son yerden kesilir; inerken tersi.
        const w = sg > 0 ? smooth(r.k, .05, .72) : smooth(r.k, .6, 1), arc = Math.sin(Math.PI * w);
        r.v.feet[sg < 0 ? 0 : 1].getWorldPosition(tgt); tgt.addScaledVector(up, bike ? .1 : .085).addScaledVector(fwd, bike ? -.07 : 0);
        if (!bike && sg > 0 && r.push > .01) { // scooter: sağ ayakla yerden iterek hızlanma
          const u = r.pushPh % 1, z = u < .5 ? .28 - .8 * u * 2 : -.52 + .8 * (u - .5) * 2, y = u < .5 ? .1 : .1 + .2 * Math.sin((u - .5) * 2 * Math.PI);
          off.set(.24, y, -z).applyMatrix4(g.matrixWorld); tgt.lerp(off, r.push);
        }
        end.copy(nat[foot]).lerp(tgt, w).addScaledVector(up, arc * (sg > 0 ? (bike ? .75 : .16) : .1)).addScaledVector(fwd, -arc * (sg > 0 && bike ? .5 : 0));
        tgt.copy(end); pole.copy(fwd).multiplyScalar(1).addScaledVector(right, sg * (motor ? .3 : bike ? .12 : .16)).addScaledVector(up, .25);
        limb(s + 'UpLeg', s + 'Leg', foot, tgt, pole);
        const toe = bones[s + 'ToeBase'];
        if (toe) { bones[foot].getWorldPosition(end); end.addScaledVector(fwd, 1).addScaledVector(up, motor ? -.2 : bike ? -.42 : -.5).addScaledVector(right, sg * .12); aim(bones[foot], toe, end, w); }
        // Eller gidona ilk uzanan, son bırakandır.
        const hw = smooth(r.k, 0, .35); r.v.grips[sg < 0 ? 0 : 1].getWorldPosition(tgt); tgt.addScaledVector(fwd, -.075).addScaledVector(up, .045);
        end.copy(nat[s + 'Hand']).lerp(tgt, hw); tgt.copy(end); pole.copy(right).multiplyScalar(sg * .75).addScaledVector(up, -.8).addScaledVector(fwd, -.25);
        if (hw > .01) limb(s + 'Arm', s + 'ForeArm', s + 'Hand', tgt, pole);
        const mid = bones[s + 'HandMiddle1'];
        if (mid) {
          bones[s + 'Hand'].getWorldPosition(end); end.addScaledVector(fwd, 1).addScaledVector(up, -.35); aim(bones[s + 'Hand'], mid, end, hw);
          // Avuç aşağı: başparmak içe bakana dek bilek kendi ekseninde döner, parmaklar gidonu kavrar.
          const th = bones[s + 'HandThumb1']; bones[s + 'Hand'].getWorldPosition(a); mid.getWorldPosition(b); d1.copy(b).sub(a).normalize();
          th.getWorldPosition(c).sub(a); c.addScaledVector(d1, -c.dot(d1)).normalize(); d2.copy(right).multiplyScalar(-sg); d2.addScaledVector(d1, -d2.dot(d1)).normalize();
          const ang = Math.atan2(perp.copy(c).cross(d2).dot(d1), c.dot(d2)); spin(bones[s + 'Hand'], qv.setFromAxisAngle(d1, ang * hw));
          for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (const [n, cu] of [[1, .75], [2, 1.05], [3, .6]]) bend(s + 'Hand' + f + n, right, -cu * hw);
        }
      }
    }
  };
}
