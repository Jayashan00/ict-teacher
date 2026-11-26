// The 3D hero. The teacher's cut-out photo always faces the viewer, undistorted,
// while the scene around him is 3D: the pedestal, the brass rings, and topic
// cards and beads that orbit him, passing in front and behind as the pointer moves.
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const CHIPS = ['</>', '01', '{ }', 'SQL', 'Py', 'www', 'AND', 'IoT'];

function chipTexture(label) {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const x = c.getContext('2d');
  x.fillStyle = '#FBF7EE';
  x.beginPath(); x.roundRect(8, 8, 240, 240, 56); x.fill();
  x.strokeStyle = '#E39A1C'; x.lineWidth = 6;
  x.beginPath(); x.roundRect(8, 8, 240, 240, 56); x.stroke();
  x.fillStyle = '#0B1330'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${label.length > 2 ? 78 : 104}px "Bricolage Grotesque Variable", system-ui, sans-serif`;
  x.fillText(label, 128, 134);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function build(el, { image }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6d8bd, 1.6));
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.8);
  sun.position.set(-3, 4, 5);
  scene.add(sun);

  const stage = new THREE.Group();
  scene.add(stage);
  const navy = new THREE.MeshStandardMaterial({ color: '#22346F', roughness: 0.42, metalness: 0.25 });
  const brass = new THREE.MeshStandardMaterial({ color: '#E0A63A', roughness: 0.32, metalness: 0.55 });

  // backdrop: a glowing portal. A lit disc, a brass rim, a ring of tick marks
  // that turns slowly, and a soft halo of light. It stays square to the viewer.
  const spot = (stops, size = 256) => {
    const cv = Object.assign(document.createElement('canvas'), { width: size, height: size });
    const cx = cv.getContext('2d'), g = cx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([at, col]) => g.addColorStop(at, col));
    cx.fillStyle = g; cx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const portal = new THREE.Group();
  portal.position.set(0, 0.42, -0.6);
  scene.add(portal);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 3.7), new THREE.MeshBasicMaterial({ map: spot([[0, 'rgba(96,170,255,0.5)'], [0.6, 'rgba(70,120,255,0.14)'], [1, 'rgba(70,120,255,0)']]), transparent: true, depthWrite: false }));
  glow.position.z = -0.05;
  portal.add(glow);
  portal.add(new THREE.Mesh(new THREE.CircleGeometry(1.3, 96), new THREE.MeshBasicMaterial({ map: spot([[0, '#3A58B8'], [0.7, '#1E2F6E'], [1, '#14204F']]) })));
  portal.add(new THREE.Mesh(new THREE.TorusGeometry(1.33, 0.03, 16, 160), new THREE.MeshBasicMaterial({ color: '#F0B23A' })));
  const ticks = new THREE.Group();
  for (let k = 0; k < 60; k++) {
    const long = k % 5 === 0, tick = new THREE.Mesh(new THREE.PlaneGeometry(0.012, long ? 0.11 : 0.05), new THREE.MeshBasicMaterial({ color: long ? '#F0B23A' : '#78E1FF', transparent: true, opacity: long ? 0.95 : 0.6 }));
    const ang = (k / 60) * Math.PI * 2;
    tick.position.set(Math.cos(ang) * 1.5, Math.sin(ang) * 1.5, 0);
    tick.rotation.z = ang - Math.PI / 2;
    ticks.add(tick);
  }
  portal.add(ticks);
  // drifting motes of light
  const motes = Array.from({ length: 34 }, (_, k) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.012 + (k % 3) * 0.006, 10), new THREE.MeshBasicMaterial({ color: k % 3 ? '#78E1FF' : '#F0B23A', transparent: true, opacity: 0.75 }));
    m.userData = { x: (Math.random() - 0.5) * 3.4, y: Math.random() * 4 - 2, z: -0.4 + Math.random() * 1.6, v: 0.05 + Math.random() * 0.12 };
    scene.add(m);
    return m;
  });

  // the teacher: the photo itself, kept flat so his face and body never warp
  const loader = new THREE.TextureLoader();
  let ready = false;
  const photo = loader.load(image, () => { ready = true; });
  photo.colorSpace = THREE.SRGBColorSpace;
  photo.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const figure = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), new THREE.MeshBasicMaterial({ map: photo, transparent: true, alphaTest: 0.5, toneMapped: false }));
  figure.position.set(0, 0.02, 0.12);
  scene.add(figure); // not part of the turning stage

  // pedestal the figure rises from
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.2, 0.5, 72), navy);
  base.position.set(0, -1.62, 0);
  stage.add(base);
  // a pool of light under the pedestal
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.3), new THREE.MeshBasicMaterial({ map: spot([[0, 'rgba(240,178,58,0.45)'], [0.5, 'rgba(96,170,255,0.14)'], [1, 'rgba(96,170,255,0)']]), transparent: true, depthWrite: false }));
  pool.position.set(0, -1.86, -0.3);
  scene.add(pool);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.026, 12, 120), new THREE.MeshBasicMaterial({ color: '#F0B23A' }));
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, -1.37, 0);
  stage.add(rim);

  // orbiting topic cards and beads
  const orbit = new THREE.Group();
  stage.add(orbit);
  const chips = CHIPS.map((label, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ map: chipTexture(label), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
    m.userData = { a: (i / CHIPS.length) * Math.PI * 2, r: 1.5 + (i % 3) * 0.12, y: ((i % 3) - 1) * 0.2, s: 0.22, w: i * 1.7 };
    orbit.add(m);
    return m;
  });
  const beads = Array.from({ length: 10 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.03 + (i % 3) * 0.012, 16, 12), brass);
    m.userData = { a: i * 0.63, r: 1.72 + (i % 4) * 0.07, y: -1.0 + i * 0.26, s: -0.14 - (i % 3) * 0.04 };
    orbit.add(m);
    return m;
  });

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointer = { x: 0, y: 0 };
  let alive = true, visible = true, t = 0, last = performance.now(), intro = calm ? 1 : 0, raf;

  function place(time) {
    for (const m of chips) {
      const u = m.userData, a = u.a + time * u.s;
      // the orbit is tilted: low where it crosses in front of him, high where it passes behind
      m.position.set(Math.sin(a) * u.r, u.y - Math.cos(a) * 0.95 + Math.sin(time * 0.9 + u.w) * 0.04, Math.cos(a) * u.r * 0.78);
      m.rotation.y = Math.sin(a) * 0.5;
      m.rotation.z = Math.sin(time * 0.6 + u.w) * 0.08;
    }
    for (const m of beads) { const u = m.userData, a = u.a + time * u.s; m.position.set(Math.sin(a) * u.r, u.y, Math.cos(a) * u.r * 0.78); }
  }
  function render() {
    const e = 1 - Math.pow(1 - intro, 3);
    stage.rotation.y += (pointer.x * 0.3 + (calm ? 0 : Math.sin(t * 0.45) * 0.045) + (1 - e) * -0.9 - stage.rotation.y) * 0.08;
    stage.rotation.x += (pointer.y * 0.04 - stage.rotation.x) * 0.08;
    orbit.scale.setScalar(0.4 + e * 0.6);
    // he shifts very slightly against the background, which gives depth without bending the photo
    figure.position.x += (-pointer.x * 0.05 - figure.position.x) * 0.08;
    figure.position.y = 0.02 + (calm ? 0 : Math.sin(t * 1.1) * 0.01);
    ticks.rotation.z = calm ? 0 : t * 0.06;
    for (const m of motes) { const u = m.userData; m.position.set(u.x + Math.sin(t * 0.4 + u.y) * 0.08, ((u.y + (calm ? 0 : t * u.v) + 2) % 4) - 2, u.z); }
    renderer.render(scene, camera);
  }
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible || document.hidden) return;
    t += dt;
    if (intro < 1 && ready) intro = Math.min(1, intro + dt / 1.6);
    place(t);
    render();
  }
  function resize() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, -0.08, Math.max(1.86 / tan, 2.0 / (tan * camera.aspect)));
    camera.lookAt(0, -0.08, 0);
    camera.updateProjectionMatrix();
    if (calm) { place(0); render(); }
  }
  const onMove = (e) => {
    const r = el.getBoundingClientRect();
    pointer.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 1.6));
    pointer.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 1.6));
    if (calm) { for (let i = 0; i < 12; i++) render(); }
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; });
  io.observe(el);
  resize();
  if (calm) photo.onUpdate = () => { place(0); render(); };
  else raf = requestAnimationFrame(frame);
  if (calm) setTimeout(() => { place(0); render(); }, 600);

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onMove);
    ro.disconnect();
    io.disconnect();
    scene.traverse((o) => { o.geometry?.dispose?.(); o.material?.map?.dispose?.(); });
    renderer.dispose();
    renderer.domElement.remove();
  };
}

export default function Hero3D({ image, alt }) {
  const box = useRef(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    try { return build(box.current, { image }); } catch { setFailed(true); return undefined; }
  }, [image]);
  return (
    <div className="hero3d" ref={box} role="img" aria-label={alt}>
      {failed && <img src={image} alt="" />}
    </div>
  );
}
