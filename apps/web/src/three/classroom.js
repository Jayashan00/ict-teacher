// The 3D classroom: a full-body teacher standing beside a smart board, giving a
// short lesson. The teacher turns to the board, points at each part as it
// appears, then turns back to the class and explains it.
import * as THREE from 'three';
import { SmartBoard, SW, SH } from './smartboard.js';
import { TeacherRig } from './teacherRig.js';

const BOARD = { w: 3.6, h: 2.025, x: 0.92, y: 1.78, z: 0.42 };
const LOOK = { x: 0.1, y: 1.52, halfW: 3.0, halfH: 1.68 };
const TEACHER_X = -1.9;

// The teacher is a man, so the voice-over looks for a male voice in the chosen
// language. Browsers do not label voices by gender, so this goes by the names
// that Edge, Chrome, Windows, macOS and Android give their male voices.
const MALE = /\bmale\b|prabhat|ravi|sameera|kumar|valluvar|anbu|surya|ryan|guy|david|mark|george|james|thomas|daniel|rishi|alex|fred|christopher|eric|roger|steffan|andrew|brian|william|liam|connor|duncan|mitchell/i;
const FEMALE = /female|neerja|thilini|saranya|pallavi|kani|venba|heera|zira|jenny|aria|sonia|libby|samantha|susan|hazel|michelle|ana|emma|ava|natasha|clara|molly|maisie|karen|moira|tessa|veena|lekha/i;
function pickVoice(lang) {
  const all = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang));
  if (!all.length) return null;
  const score = (v) =>
    (MALE.test(v.name) && !/female/i.test(v.name) ? 100 : FEMALE.test(v.name) ? -100 : 0) +
    (/natural|neural|online/i.test(v.name) ? 10 : 0) +
    (/[-_](IN|LK)$/i.test(v.lang) ? 6 : /[-_]GB$/i.test(v.lang) ? 3 : 0);
  return all.slice().sort((a, b) => score(b) - score(a))[0];
}

export class Classroom {
  constructor(el, { lesson, lang = 'en', sound = false, modelUrl, isDefaultModel, onState }) {
    this.el = el;
    this.lesson = lesson;
    this.lang = lang;
    this.sound = sound;
    this.onState = onState || (() => {});
    this.playing = false; this.done = false; this.i = 0; this.alive = true; this.visible = true;
    this.t = 0; this.pointer = { x: 0, y: 0 }; this.talking = false; this.phase = 'idle';

    const renderer = (this.renderer = new THREE.WebGLRenderer({ antialias: true }));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color('#F6EEDC');
    this.camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 60);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xdfd0b2, 1.9));
    const sun = new THREE.DirectionalLight(0xfff1d8, 2.0);
    sun.position.set(-3.5, 5.5, 5.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -1, near: 0.5, far: 18 });
    sun.shadow.bias = -0.0004;
    sun.shadow.radius = 7;
    sun.shadow.intensity = 0.42;
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xdfe8ff, 0.5);
    fill.position.set(4, 2, 4);
    scene.add(fill);

    const std = (color, rough = 0.85, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    const add = (geo, mat, x, y, z, shadow = false) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      m.castShadow = shadow;
      scene.add(m);
      return m;
    };
    // room
    add(new THREE.PlaneGeometry(22, 9), std('#FBF5E6', 1), 0, 4.5, 0);
    add(new THREE.PlaneGeometry(22, 10), std('#DCC49E', 0.75), 0, 0, 5).rotation.x = -Math.PI / 2;
    add(new THREE.BoxGeometry(22, 0.16, 0.05), std('#EFE3CB'), 0, 0.08, 0.025);
    add(new THREE.BoxGeometry(22, 0.05, 0.04), std('#E3D4B6'), 0, 0.98, 0.02);
    add(new THREE.CircleGeometry(1.05, 64), std('#22335C', 0.95), TEACHER_X, 0.006, 1.25).rotation.x = -Math.PI / 2;
    add(new THREE.RingGeometry(1.05, 1.1, 64), std('#E0A63A', 0.5, 0.4), TEACHER_X, 0.007, 1.25).rotation.x = -Math.PI / 2;

    // smart board: an interactive flat panel on a rolling stand
    this.board = new SmartBoard(lesson);
    this.board.setLang(lang);
    this.tex = new THREE.CanvasTexture(this.board.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const bx = BOARD.x, by = BOARD.y, bz = BOARD.z, W = BOARD.w, H = BOARD.h;
    const shell = std('#0D1014', 0.38, 0.35), trim = std('#2B313B', 0.3, 0.6), steel = std('#B8BDC6', 0.32, 0.85), rubber = std('#17191D', 0.8);
    // body, thin bezel, and the thicker bottom edge with speakers and buttons
    add(new THREE.BoxGeometry(W + 0.09, H + 0.09, 0.075), shell, bx, by, bz, true);
    add(new THREE.BoxGeometry(W + 0.11, H + 0.11, 0.03), trim, bx, by, bz - 0.03, true);
    add(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }), bx, by, bz + 0.039);
    add(new THREE.BoxGeometry(W + 0.09, 0.13, 0.085), shell, bx, by - H / 2 - 0.108, bz + 0.004, true);
    const grille = Object.assign(document.createElement('canvas'), { width: 512, height: 32 });
    const gc = grille.getContext('2d');
    gc.fillStyle = '#0D1014'; gc.fillRect(0, 0, 512, 32);
    gc.fillStyle = '#2E343E';
    for (let gx = 6; gx < 512; gx += 8) for (let gy = 6; gy < 32; gy += 8) { gc.beginPath(); gc.arc(gx, gy, 1.6, 0, Math.PI * 2); gc.fill(); }
    const grilleTex = new THREE.CanvasTexture(grille);
    grilleTex.colorSpace = THREE.SRGBColorSpace;
    for (const side of [-1, 1]) add(new THREE.PlaneGeometry(0.9, 0.055), new THREE.MeshBasicMaterial({ map: grilleTex }), bx + side * (W / 2 - 0.6), by - H / 2 - 0.108, bz + 0.048);
    for (let k = 0; k < 4; k++) add(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 12), trim, bx - 0.09 + k * 0.06, by - H / 2 - 0.108, bz + 0.05).rotation.x = Math.PI / 2;
    add(new THREE.CircleGeometry(0.008, 12), new THREE.MeshBasicMaterial({ color: '#52E08A' }), bx + 0.2, by - H / 2 - 0.108, bz + 0.049);
    // glass: a faint diagonal reflection over the screen
    const sheen = Object.assign(document.createElement('canvas'), { width: 256, height: 144 });
    const sc = sheen.getContext('2d');
    const sg = sc.createLinearGradient(0, 0, 256, 144);
    sg.addColorStop(0, 'rgba(255,255,255,0.20)'); sg.addColorStop(0.28, 'rgba(255,255,255,0.03)'); sg.addColorStop(0.5, 'rgba(255,255,255,0)');
    sg.addColorStop(0.72, 'rgba(255,255,255,0.05)'); sg.addColorStop(1, 'rgba(0,0,0,0.10)');
    sc.fillStyle = sg; sc.fillRect(0, 0, 256, 144);
    add(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sheen), transparent: true, depthWrite: false }), bx, by, bz + 0.041).receiveShadow = false;
    // rolling stand: two steel posts, feet with castors, and a shelf with the pen and remote
    for (const side of [-1, 1]) {
      const px = bx + side * 0.95;
      add(new THREE.BoxGeometry(0.075, by + 0.5, 0.05), steel, px, (by + 0.5) / 2 + 0.07, bz - 0.07, true);
      add(new THREE.BoxGeometry(0.085, 0.045, 1.0), steel, px, 0.085, bz + 0.02, true);
      for (const fz of [-0.44, 0.44]) add(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), rubber, px, 0.035, bz + 0.02 + fz, true).rotation.z = Math.PI / 2;
    }
    add(new THREE.BoxGeometry(1.9, 0.05, 0.04), steel, bx, 0.34, bz - 0.07, true);
    add(new THREE.BoxGeometry(1.3, 0.025, 0.26), shell, bx, by - H / 2 - 0.3, bz + 0.07, true);
    add(new THREE.CylinderGeometry(0.011, 0.011, 0.17, 10), std('#E0A63A', 0.4, 0.5), bx - 0.3, by - H / 2 - 0.275, bz + 0.1, true).rotation.z = Math.PI / 2;
    add(new THREE.BoxGeometry(0.16, 0.018, 0.05), std('#30363F', 0.5), bx + 0.25, by - H / 2 - 0.279, bz + 0.1, true);
    // the screen lights what is in front of it a little
    const screenLight = new THREE.PointLight(0xfff6e2, 1.2, 4.5, 1.6);
    screenLight.position.set(bx - 0.6, by, bz + 1.2);
    scene.add(screenLight);

    // a plant and a low cabinet, so the room is not bare
    const potX = 3.55;
    add(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 24), std('#22335C', 0.6), potX, 0.18, 0.7, true);
    const leaf = std('#3F7D5C', 0.7);
    for (let k = 0; k < 9; k++) {
      const m = add(new THREE.SphereGeometry(0.09, 12, 10), leaf, potX, 0.36, 0.7, true);
      const ang = (k / 9) * Math.PI * 2, lean = 0.35 + (k % 3) * 0.18;
      m.scale.set(1, 6 + (k % 3) * 1.6, 0.5);
      m.rotation.set(Math.cos(ang) * lean, 0, -Math.sin(ang) * lean);
      m.position.set(potX + Math.sin(ang) * lean * 0.5, 0.36 + 0.5, 0.7 + Math.cos(ang) * lean * 0.5);
    }
    add(new THREE.BoxGeometry(1.3, 0.62, 0.42), std('#C9A06A', 0.6), -4.1, 0.31, 0.4, true);
    add(new THREE.BoxGeometry(0.34, 0.24, 0.02), std('#16223F', 0.5), -4.25, 0.76, 0.42, true).rotation.x = -0.25;
    add(new THREE.BoxGeometry(0.3, 0.05, 0.22), std('#8A2432', 0.7), -3.85, 0.645, 0.4, true);

    // the teacher
    this.rig = null;
    this.pointAt = new THREE.Vector3();
    const place = (rig) => {
      if (!this.alive) return;
      this.rig = rig;
      rig.group.position.set(TEACHER_X, 0, 1.25);
      rig.group.rotation.y = Math.atan2(this.camera.position.x - TEACHER_X, this.camera.position.z - 1.25);
      scene.add(rig.group);
      this.emit();
    };
    const standIn = { tint: { body: '#22335C', accent: '#E0A63A' } };
    TeacherRig.load(modelUrl, { tint: isDefaultModel ? standIn.tint : null, restPose: /[?&]restpose/.test(window.location.search) }).then(place)
      // if the teacher's own character cannot be loaded, show the stand-in rather than an empty room
      .catch(() => (isDefaultModel ? Promise.reject() : TeacherRig.load('/models/teacher-default.glb', standIn).then(place)))
      .catch(() => { this.modelFailed = true; this.emit(); });

    this.onMove = (e) => {
      const r = el.getBoundingClientRect();
      this.pointer.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      this.pointer.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
    };
    window.addEventListener('pointermove', this.onMove, { passive: true });
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(el);
    // pause when scrolled out of view, and carry on when the visitor scrolls back
    this.io = new IntersectionObserver((e) => {
      this.visible = e[0].isIntersecting;
      if (!this.visible && this.playing) { this.pause(); this.autoPaused = true; }
      else if (this.visible && this.autoPaused) { this.autoPaused = false; this.play(); }
    }, { threshold: 0.35 });
    this.io.observe(el);
    this.resize();
    try { window.speechSynthesis?.getVoices(); } catch { /* not supported */ }
    this.board.show(['cover']);
    this.last = performance.now();
    this.raf = requestAnimationFrame((n) => this.frame(n));
    this.emit();
  }

  get steps() { return this.lesson.steps; }
  emit() {
    const s = this.steps[this.i];
    this.onState({ playing: this.playing, done: this.done, step: this.i, total: this.steps.length, caption: s ? s.say[this.lang] || s.say.en : '', talking: this.talking, ready: Boolean(this.rig), modelFailed: Boolean(this.modelFailed) });
  }

  /* ---------- controls ---------- */
  play() {
    if (this.done) return this.restart();
    this.playing = true;
    if (!this.started) { this.started = true; this.beginStep(); } else { if (this.clip && this.clipBusy) this.clip.play().catch(() => {}); this.emit(); }
  }
  pause() {
    this.playing = false; this.autoPaused = false;
    if (this.clip && this.clipBusy) this.clip.pause(); else this.hush();
    this.emit();
  }
  restart() {
    this.hush();
    this.board.reset();
    this.board.show(['cover']);
    this.i = 0; this.done = false; this.started = false;
    this.play();
  }
  // turning the voice on, or changing language, says the current step again from its start
  setSound(on) { this.sound = on; if (!on) this.hush(); else if (this.playing && this.started) this.beginStep(); }
  setLang(lang) { this.lang = lang; this.board.setLang(lang); this.hush(); if (this.playing && this.started) this.beginStep(); else this.emit(); }
  hush() {
    this.speaking = false; this.utter = null; this.clipBusy = false;
    if (this.clip) { this.clip.onended = this.clip.onerror = null; this.clip.pause(); this.clip = null; }
    try { window.speechSynthesis?.cancel(); } catch { /* not supported */ }
  }

  // Says the step aloud. A recording made in the admin panel is used first; if
  // there is none, the browser's own voice for the language, when the device has one.
  speak(text) {
    this.hush();
    this.heard = false;
    if (!this.sound) return;
    const url = this.steps[this.i].audio?.[this.lang];
    if (url) {
      const clip = (this.clip = new Audio(url));
      this.clipBusy = true;
      clip.onended = clip.onerror = () => { if (this.clip === clip) this.clipBusy = false; };
      clip.play().catch(() => { if (this.clip === clip) this.clipBusy = false; });
      return;
    }
    if (!('speechSynthesis' in window)) return;
    const voice = pickVoice(this.lang);
    if (!voice && this.lang !== 'en') return; // no Sinhala or Tamil voice on this device: captions only
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice || null;
    u.lang = voice?.lang || 'en-GB';
    u.rate = this.lang === 'en' ? 0.96 : 0.9;
    // if the device only offers a voice we could not confirm as male, lower it a little
    u.pitch = voice && MALE.test(voice.name) ? 1 : 0.8;
    u.onstart = () => { if (this.utter === u) this.heard = true; };
    u.onend = u.onerror = () => { if (this.utter === u) this.speaking = false; };
    this.utter = u;
    this.speaking = true;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  beginStep() {
    const s = this.steps[this.i], text = s.say[this.lang] || s.say.en;
    this.elapsed = 0; this.hold = 0;
    this.board.show(s.show);
    this.board.point(s.point);
    // long scripts (Sinhala, Tamil) are counted by letters, English by words
    this.estimate = Math.max(text.split(/\s+/).length * 0.4, text.length * 0.062) + 1.4;
    this.speak(text);
    this.emit();
  }
  busy() {
    if (this.clip) return this.clipBusy && this.elapsed < 120;
    return this.sound && this.heard ? this.speaking && this.elapsed < this.estimate * 2.4 + 4 : this.elapsed < this.estimate;
  }

  advance(dt) {
    this.elapsed += dt;
    const s = this.steps[this.i];
    // first half of a step: face the board and point. Then turn to the class.
    this.phase = s.point && this.elapsed < Math.max(2.6, this.estimate * 0.55) ? 'point' : 'talk';
    if (this.busy()) return;
    this.hold += dt;
    if (this.hold < 0.6) return;
    if (this.i + 1 >= this.steps.length) { this.done = true; this.playing = false; this.phase = 'idle'; this.board.point(null); this.emit(); }
    else { this.i++; this.beginStep(); }
  }

  frame(now) {
    if (!this.alive) return;
    this.raf = requestAnimationFrame((n) => this.frame(n));
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.visible || document.hidden) return;
    this.t += dt;
    if (this.playing) this.advance(dt); else this.phase = 'idle';
    const talking = this.playing && this.busy();
    if (talking !== this.talking) { this.talking = talking; this.emit(); }

    this.board.update(dt, this.t, this.i, this.steps.length);
    this.tex.needsUpdate = true;

    if (this.rig) {
      const g = this.rig.group, pointing = this.phase === 'point';
      let target = null;
      if (pointing) {
        const [bx, by] = this.board.anchor(this.steps[this.i].point);
        target = this.pointAt.set(BOARD.x - BOARD.w / 2 + (bx / SW) * BOARD.w, BOARD.y + BOARD.h / 2 - (by / SH) * BOARD.h, BOARD.z + 0.08);
      }
      // He stands at the side of the picture, so 'facing the class' means turning towards the camera.
      const front = Math.atan2(this.camera.position.x - g.position.x, this.camera.position.z - g.position.z);
      g.rotation.y += ((pointing ? front + 0.5 : front) - g.rotation.y) * Math.min(1, dt * 3);
      this.rig.update(dt, { pointAt: this.rig.canPoint ? target : null, talking, lookTurn: pointing ? 0.45 : this.pointer.x * 0.1 });
    }

    const cam = this.camera;
    cam.position.x += (LOOK.x + this.pointer.x * 0.22 - cam.position.x) * 0.05;
    cam.position.y += (LOOK.y - this.pointer.y * 0.1 - cam.position.y) * 0.05;
    cam.lookAt(LOOK.x, LOOK.y, 0);
    this.renderer.render(this.scene, cam);
  }

  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    const cam = this.camera;
    cam.aspect = w / h;
    const tan = Math.tan((cam.fov * Math.PI) / 360);
    cam.position.set(LOOK.x, LOOK.y, Math.max(LOOK.halfH / tan, LOOK.halfW / (tan * cam.aspect)));
    cam.updateProjectionMatrix();
  }

  dispose() {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    this.hush();
    window.removeEventListener('pointermove', this.onMove);
    this.ro.disconnect();
    this.io.disconnect();
    this.scene.traverse((o) => { o.geometry?.dispose?.(); });
    this.tex.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
