// Loads a rigged, full-body 3D character (GLB) and drives it: an idle stance,
// an arm that points at the board, a hand that gestures while talking, a head
// that turns and nods, and mouth shapes if the model has them.
//
// Works with any humanoid GLB that uses standard bone names (Hips, Spine, Head,
// LeftArm, LeftForeArm, LeftHand ...), with or without a "mixamorig" prefix.
// That covers avatars exported from Avaturn, Avatar SDK and Mixamo.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const V = () => new THREE.Vector3();
const a = V(), b = V(), c = V(), d = V(), n = V(), down = V();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();

// Turns `bone` so the line from it to `child` points at `target` (all in world space).
function aim(bone, child, target) {
  bone.getWorldPosition(a);
  child.getWorldPosition(b).sub(a).normalize();
  c.copy(target).sub(a).normalize();
  q1.setFromUnitVectors(b, c);
  bone.getWorldQuaternion(q2);
  bone.parent.getWorldQuaternion(q3).invert();
  bone.quaternion.copy(q3.multiply(q1).multiply(q2));
  bone.updateWorldMatrix(false, true);
}

export class TeacherRig {
  // restPose: ignore the model's own animations (used to test avatars that have none)
  static async load(url, { tint, restPose } = {}) {
    const gltf = await new GLTFLoader().loadAsync(url);
    if (restPose) gltf.animations = [];
    return new TeacherRig(gltf, tint);
  }

  constructor(gltf, tint) {
    const model = gltf.scene;
    this.group = new THREE.Group();
    this.group.add(model);
    this.mouths = [];
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.frustumCulled = false;
      if (tint) { o.material = o.material.clone(); const joints = /joint/i.test(o.material.name); o.material.color.set(joints ? tint.accent : tint.body); o.material.metalness = joints ? 0.6 : 0.1; o.material.roughness = joints ? 0.35 : 0.6; }
      const dict = o.morphTargetDictionary;
      if (dict) { const jaw = dict.jawOpen ?? dict.mouthOpen ?? dict.viseme_aa; const round = dict.viseme_O ?? dict.mouthFunnel; if (jaw !== undefined) this.mouths.push({ mesh: o, jaw, round }); }
    });

    // stand the character on the floor at a known height
    model.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(model);
    model.scale.multiplyScalar(1.74 / (box.max.y - box.min.y));
    model.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(model);
    model.position.x -= (box.max.x + box.min.x) / 2;
    model.position.z -= (box.max.z + box.min.z) / 2;
    model.position.y -= box.min.y;

    const bones = [];
    model.traverse((o) => { if (o.isBone) bones.push(o); });
    const find = (re) => bones.find((o) => re.test(o.name)) || null;
    this.head = find(/Head$/i);
    this.neck = find(/Neck$/i);
    this.spine = find(/Spine2$/i) || find(/Spine1$/i) || find(/Spine$/i);
    this.arms = ['Left', 'Right'].map((side, i) => ({
      upper: find(new RegExp(`${side}Arm$`, 'i')), fore: find(new RegExp(`${side}ForeArm$`, 'i')), hand: find(new RegExp(`${side}Hand$`, 'i')),
      sign: i === 0 ? 1 : -1, weight: 0, target: V(), goal: V(), saved: [new THREE.Quaternion(), new THREE.Quaternion()]
    })).filter((arm) => arm.upper && arm.fore && arm.hand);
    this.canPoint = this.arms.length === 2;
    for (const arm of this.arms) { arm.rest = [arm.upper.quaternion.clone(), arm.fore.quaternion.clone()]; }

    // use the model's own idle animation when it has one
    this.mixer = new THREE.AnimationMixer(model);
    const idle = gltf.animations.find((clip) => /idle/i.test(clip.name)) || (gltf.animations.length === 1 ? gltf.animations[0] : null);
    this.hasIdle = Boolean(idle);
    if (idle) this.mixer.clipAction(idle).play();
    this.t = 0;
  }

  // Two-bone reach: places the hand as close to `target` as the arm allows.
  reach(arm, target) {
    arm.upper.getWorldPosition(a); arm.fore.getWorldPosition(b); arm.hand.getWorldPosition(c);
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
    d.copy(target).sub(a);
    const len = Math.min(Math.max(d.length(), 0.05), (l1 + l2) * 0.985);
    d.normalize();
    const along = (l1 * l1 - l2 * l2 + len * len) / (2 * len);
    const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    // the elbow bends down, back and slightly away from the body
    n.set(arm.sign * 0.35, -1, -0.45).applyQuaternion(this.group.getWorldQuaternion(q1));
    n.addScaledVector(d, -n.dot(d)).normalize();
    const elbow = V().copy(a).addScaledVector(d, along).addScaledVector(n, out);
    const hand = V().copy(a).addScaledVector(d, len);
    aim(arm.upper, arm.fore, elbow);
    aim(arm.fore, arm.hand, hand);
  }

  // pointAt: a world position for the left hand to point at, or null. talking: true while speaking.
  update(dt, { pointAt, talking, lookTurn = 0 }) {
    this.t += dt;
    const t = this.t, g = this.group;
    if (!this.hasIdle) for (const arm of this.arms) { arm.upper.quaternion.copy(arm.rest[0]); arm.fore.quaternion.copy(arm.rest[1]); }
    this.mixer.update(dt);
    g.updateMatrixWorld(true);

    for (const arm of this.arms) {
      const pointing = arm.sign === 1 && pointAt;
      const gesturing = arm.sign === -1 && talking;
      arm.upper.getWorldPosition(a);
      // without an idle animation the arms start straight out, so bring them down first
      if (!this.hasIdle) { this.reach(arm, down.set(arm.sign * 0.1, -0.6, 0.06).applyQuaternion(g.getWorldQuaternion(q1)).add(a)); arm.upper.getWorldPosition(a); }
      if (pointing) arm.goal.copy(pointAt);
      else if (gesturing) arm.goal.set(-0.16 + 0.05 * Math.sin(t * 2.3), -0.2 + 0.07 * Math.sin(t * 3.1 + 1), 0.36).applyQuaternion(g.getWorldQuaternion(q1)).add(a);
      const want = pointing ? 1 : gesturing ? 0.85 : 0;
      arm.weight += (want - arm.weight) * Math.min(1, dt * 4.5);
      if (arm.weight < 0.01) { if (want === 0) arm.target.copy(a); continue; }
      if (arm.target.lengthSq() === 0) arm.target.copy(arm.goal);
      arm.target.lerp(arm.goal, Math.min(1, dt * 7));
      arm.saved[0].copy(arm.upper.quaternion); arm.saved[1].copy(arm.fore.quaternion);
      this.reach(arm, arm.target);
      arm.upper.quaternion.copy(arm.saved[0].slerp(arm.upper.quaternion, arm.weight));
      arm.fore.quaternion.copy(arm.saved[1].slerp(arm.fore.quaternion, arm.weight));
      arm.upper.updateWorldMatrix(false, true);
    }

    if (this.head) {
      this.turn = (this.turn || 0) + (lookTurn - (this.turn || 0)) * Math.min(1, dt * 4);
      this.head.rotateY(this.turn * 0.6);
      if (this.neck) this.neck.rotateY(this.turn * 0.4);
      if (talking) { this.head.rotateX(Math.sin(t * 7.5) * 0.025 + Math.sin(t * 2.9) * 0.02); this.head.rotateZ(Math.sin(t * 1.7) * 0.02); }
    }
    if (this.spine && !this.hasIdle) this.spine.rotateX(Math.sin(t * 1.4) * 0.008);

    // mouth shapes, for avatars that have them
    const open = talking ? Math.max(0, Math.sin(t * 13) * 0.5 + Math.sin(t * 7.3) * 0.35 + 0.15) * 0.55 : 0;
    for (const m of this.mouths) {
      const inf = m.mesh.morphTargetInfluences;
      inf[m.jaw] += (open - inf[m.jaw]) * Math.min(1, dt * 18);
      if (m.round !== undefined) inf[m.round] += ((talking ? Math.max(0, Math.sin(t * 5.1)) * 0.3 : 0) - inf[m.round]) * Math.min(1, dt * 12);
    }
  }
}
