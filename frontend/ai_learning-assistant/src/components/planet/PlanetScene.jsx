import React, { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as THREE from "three";

/*
 * Planet Delta: a tiny low-poly world where knowledge gets delivered.
 *
 *  - a small planet with oceans, hills, trees and little "library" houses
 *  - the golden Δ monument on the north pole (the Delta logo, in 3D)
 *  - paper planes orbiting the planet, carrying pages
 *  - drag (mouse or touch) to spin the planet; it keeps its momentum
 *
 * mode "intro"   : camera arrives from far away, exposes flyIn() for the Begin button
 * mode "ambient" : calmer framing used behind the sign-in form
 */

const PALETTE = {
  deepWater: "#3a4fd6",
  water: "#6a82f5",
  sand: "#f6e7b0",
  grass: "#2fb59a",
  grassDark: "#129c8a",
  hill: "#0d8173",
  rock: "#9fa9c4",
  snow: "#ffffff",
  trunk: "#6b4a3a",
  leaves: ["#0b6a5f", "#129c8a", "#2fb59a"],
  roofs: ["#d9475b", "#ffd84d", "#3a4fd6", "#9b5de5"],
  walls: "#fdfbf5",
  gold: "#ffd84d",
};

// Small deterministic pseudo-noise (no dependency)
const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const smoothNoise = (v) => {
  let n = 0;
  let amp = 1;
  let freq = 1.4;
  for (let o = 0; o < 4; o++) {
    n += amp * (Math.sin(v.x * freq + 1.3) * Math.cos(v.y * freq * 1.1 - 0.7) * Math.sin(v.z * freq * 0.9 + 2.1));
    amp *= 0.5;
    freq *= 2.1;
  }
  return n;
};

const PLANET_RADIUS = 1.6;
const LAND_BIAS = 0.14; // more land, less ocean

const buildPlanet = () => {
  const geo = new THREE.IcosahedronGeometry(PLANET_RADIUS, 5).toNonIndexed();
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const heights = [];

  // Displace vertices
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();
    const n = smoothNoise(dir.clone().multiplyScalar(1.6)) + LAND_BIAS;
    const h = Math.max(n, -0.05);
    heights.push(n);
    const r = PLANET_RADIUS + (h > 0 ? h * 0.32 : 0);
    v.copy(dir.multiplyScalar(r));
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  // Flat colour per face based on average height
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let f = 0; f < pos.count; f += 3) {
    const h = (heights[f] + heights[f + 1] + heights[f + 2]) / 3;
    if (h < -0.12) c.set(PALETTE.deepWater);
    else if (h < 0) c.set(PALETTE.water);
    else if (h < 0.06) c.set(PALETTE.sand);
    else if (h < 0.28) c.set(hash(f, 1, 2) > 0.5 ? PALETTE.grass : PALETTE.grassDark);
    else if (h < 0.48) c.set(PALETTE.hill);
    else if (h < 0.62) c.set(PALETTE.rock);
    else c.set(PALETTE.snow);
    for (let k = 0; k < 3; k++) colors.set([c.r, c.g, c.b], (f + k) * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 })
  );

  return { mesh, heightAt: (dir) => smoothNoise(dir.clone().multiplyScalar(1.6)) + LAND_BIAS };
};

// Place an object on the surface, oriented along the normal
const placeOnSurface = (obj, dir, height) => {
  const d = dir.clone().normalize();
  obj.position.copy(d.multiplyScalar(PLANET_RADIUS + Math.max(height, 0) * 0.32 - 0.01));
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
};

const randomDir = (seed) => {
  const u = hash(seed, 3.1, 7.7) * 2 - 1;
  const t = hash(seed, 9.2, 1.4) * Math.PI * 2;
  const s = Math.sqrt(1 - u * u);
  return new THREE.Vector3(s * Math.cos(t), u, s * Math.sin(t));
};

const buildTree = (seed) => {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.016, 0.06, 5),
    new THREE.MeshStandardMaterial({ color: PALETTE.trunk, flatShading: true })
  );
  trunk.position.y = 0.03;
  const crown = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.14, 6),
    new THREE.MeshStandardMaterial({ color: PALETTE.leaves[Math.floor(hash(seed, 2, 2) * 3)], flatShading: true })
  );
  crown.position.y = 0.12;
  g.add(trunk, crown);
  const s = 0.55 + hash(seed, 5, 5) * 0.45;
  g.scale.setScalar(s);
  return g;
};

const buildHouse = (seed) => {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.07, 0.09),
    new THREE.MeshStandardMaterial({ color: PALETTE.walls, flatShading: true })
  );
  body.position.y = 0.035;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.06, 4),
    new THREE.MeshStandardMaterial({ color: PALETTE.roofs[seed % PALETTE.roofs.length], flatShading: true })
  );
  roof.position.y = 0.1;
  roof.rotation.y = Math.PI / 4;
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.035, 0.002),
    new THREE.MeshStandardMaterial({ color: "#172036" })
  );
  door.position.set(0, 0.018, 0.046);
  g.add(body, roof, door);
  g.rotation.y = hash(seed, 8, 8) * Math.PI;
  g.scale.setScalar(0.8);
  return g;
};

// The Δ monument: a golden triangular pyramid with a floating halo
const buildMonument = () => {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({
    color: PALETTE.gold,
    emissive: "#ffb800",
    emissiveIntensity: 0.35,
    flatShading: true,
    roughness: 0.35,
    metalness: 0.25,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 3), new THREE.MeshStandardMaterial({ color: "#e4e8f2", flatShading: true }));
  base.position.y = 0.02;
  const pyramid = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 3), gold);
  pyramid.position.y = 0.2;
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.008, 6, 48),
    new THREE.MeshBasicMaterial({ color: PALETTE.gold, transparent: true, opacity: 0.8 })
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.42;
  const light = new THREE.PointLight("#ffd84d", 1.4, 1.6, 2);
  light.position.y = 0.45;
  g.add(base, pyramid, halo, light);
  g.userData = { pyramid, halo };
  return g;
};

// A folded paper plane
const buildPlane = () => {
  const geo = new THREE.BufferGeometry();
  const v = new Float32Array([
    0, 0, 0.12, -0.07, 0, -0.06, 0, 0.012, -0.04,
    0, 0, 0.12, 0, 0.012, -0.04, 0.07, 0, -0.06,
    0, 0, 0.12, 0, 0.012, -0.04, 0, -0.03, -0.05,
  ]);
  geo.setAttribute("position", new THREE.BufferAttribute(v, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: "#ffffff", side: THREE.DoubleSide, flatShading: true, roughness: 0.6 }));
};

const buildCloud = (seed) => {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: "#ffffff", emissive: "#c9d0e2", emissiveIntensity: 0.45, flatShading: true });
  const n = 3 + Math.floor(hash(seed, 1, 9) * 3);
  for (let i = 0; i < n; i++) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07 + hash(seed, i, 3) * 0.05, 0), m);
    puff.position.set((i - n / 2) * 0.07, hash(seed, i, 4) * 0.03, hash(seed, i, 5) * 0.04);
    puff.scale.set(1, 0.7, 1);
    g.add(puff);
  }
  return g;
};

const buildStars = (count) => {
  const geo = new THREE.BufferGeometry();
  const p = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const d = randomDir(i + 1000).multiplyScalar(18 + hash(i, 4, 4) * 22);
    p.set([d.x, d.y, d.z], i * 3);
  }
  geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: "#dfe6fe", size: 0.08, sizeAttenuation: true, transparent: true, opacity: 0.85 }));
};

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const PlanetScene = forwardRef(({ mode = "intro", className = "", lookY = 0, onProgress, onReady }, ref) => {
  const mountRef = useRef(null);
  const api = useRef({});

  useImperativeHandle(ref, () => ({
    flyIn: () => api.current.flyIn?.() ?? Promise.resolve(),
  }));

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isIntro = mode === "intro";

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      // No WebGL: let the page continue without the 3D scene
      onProgress?.(100);
      onReady?.();
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.cursor = "grab";

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog("#0f1626", 16, 40);
    const camera = new THREE.PerspectiveCamera(isIntro ? 38 : 34, 1, 0.1, 100);
    const restZ = isIntro ? 10.2 : 10.6;
    camera.position.set(0, 0.6, isIntro ? 30 : restZ);
    camera.lookAt(0, 0, 0);

    // Lights
    scene.add(new THREE.HemisphereLight("#dfe6fe", "#1f2842", 1.25));
    const sun = new THREE.DirectionalLight("#fff4d6", 2.1);
    sun.position.set(4, 5, 4);
    scene.add(sun);
    const rim = new THREE.DirectionalLight("#7086f4", 1.2);
    rim.position.set(-5, -1, -4);
    scene.add(rim);

    // World
    const world = new THREE.Group();
    const BASE_TILT = 0.42; // north pole leans towards the viewer
    world.rotation.z = 0.18;
    world.rotation.x = BASE_TILT;
    scene.add(world);
    const spin = new THREE.Group();
    world.add(spin);

    const { mesh: planet, heightAt } = buildPlanet();
    spin.add(planet);

    // Atmosphere glow
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(PLANET_RADIUS * 1.22, 48, 48),
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.BackSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { glow: { value: new THREE.Color("#7086f4") } },
        vertexShader: `varying vec3 vN; varying vec3 vV;
          void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `uniform vec3 glow; varying vec3 vN; varying vec3 vV;
          void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = vec4(glow, f * 0.55); }`,
      })
    );
    world.add(atmosphere);

    // Monument on the north pole
    const monument = buildMonument();
    monument.scale.setScalar(1.35);
    const north = new THREE.Vector3(0, 1, 0);
    placeOnSurface(monument, north, Math.max(heightAt(north), 0.02));
    spin.add(monument);

    // Trees and houses on land only
    let placedTrees = 0;
    let placedHouses = 0;
    for (let i = 0; i < 900 && (placedTrees < 70 || placedHouses < 10); i++) {
      const dir = randomDir(i);
      if (dir.y > 0.93) continue; // keep the pole clear for the monument
      const h = heightAt(dir);
      if (h < 0.07 || h > 0.45) continue;
      if (placedHouses < 10 && h < 0.2 && hash(i, 6, 6) > 0.8) {
        const house = buildHouse(i);
        placeOnSurface(house, dir, h);
        spin.add(house);
        placedHouses++;
      } else if (placedTrees < 70) {
        const tree = buildTree(i);
        placeOnSurface(tree, dir, h);
        spin.add(tree);
        placedTrees++;
      }
    }

    // Clouds
    const clouds = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const cloud = buildCloud(i + 50);
      const dir = randomDir(i + 300);
      cloud.position.copy(dir.multiplyScalar(PLANET_RADIUS + 0.55));
      cloud.lookAt(0, 0, 0);
      clouds.add(cloud);
    }
    world.add(clouds);

    // Orbiting paper planes carrying knowledge
    const orbits = [];
    for (let i = 0; i < 6; i++) {
      const pivot = new THREE.Group();
      pivot.rotation.set(hash(i, 1, 1) * Math.PI, hash(i, 2, 2) * Math.PI, hash(i, 3, 3) * Math.PI);
      const plane = buildPlane();
      const r = 2.15 + hash(i, 4, 4) * 0.7;
      plane.position.set(r, 0, 0);
      plane.rotation.set(0, 0, -0.25);
      pivot.add(plane);
      world.add(pivot);
      orbits.push({ pivot, plane, speed: 0.25 + hash(i, 5, 5) * 0.35, phase: hash(i, 6, 6) * Math.PI * 2 });
    }

    const stars = buildStars(isIntro ? 1400 : 700);
    scene.add(stars);

    // Resize
    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      // keep the planet fully visible in portrait screens
      camera.fov = (isIntro ? 38 : 34) * (w / h < 0.8 ? 1.45 : 1);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    // Drag to spin, with inertia
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let velX = 0.0025;
    let velY = 0;
    const pointer = { x: 0, y: 0 };

    const onDown = (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.style.cursor = "grabbing";
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e) => {
      const rect = mount.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      if (!dragging) return;
      velX = (e.clientX - lastX) * 0.005;
      velY = (e.clientY - lastY) * 0.003;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
      renderer.domElement.style.cursor = "grab";
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    // Intro "loading": the camera travels in from deep space
    const start = performance.now();
    const arrival = reduceMotion ? 1 : isIntro ? 2600 : 1600;
    let fly = null; // { t0, resolve }
    let lastProgress = -1;
    let readyFired = false;

    api.current.flyIn = () =>
      new Promise((resolve) => {
        if (reduceMotion) return resolve();
        fly = { t0: performance.now(), resolve, from: camera.position.clone() };
      });

    let frame;
    let visible = true;
    const onVisibility = () => {
      visible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    const clock = new THREE.Clock();
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (!visible) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const now = performance.now();

      // Arrival
      const p = Math.min((now - start) / arrival, 1);
      const pct = Math.round(p * 100);
      if (pct !== lastProgress) {
        lastProgress = pct;
        onProgress?.(pct);
      }
      if (p >= 1 && !readyFired) {
        readyFired = true;
        onReady?.();
      }

      if (fly) {
        // Dive towards the monument
        const f = Math.min((now - fly.t0) / 1400, 1);
        const e = easeInOut(f);
        camera.position.lerpVectors(fly.from, new THREE.Vector3(0.35, 2.3, 1.2), e);
        camera.lookAt(0, 1.6 * e, 0);
        velX *= 0.9;
        if (f >= 1 && fly.resolve) {
          fly.resolve();
          fly.resolve = null;
        }
      } else {
        const startZ = isIntro ? 30 : restZ + 3;
        const z = startZ + (restZ - startZ) * easeInOut(p);
        // gentle parallax with the pointer
        camera.position.x += (pointer.x * 0.35 - camera.position.x) * 0.04;
        camera.position.y += (0.6 - pointer.y * 0.25 - camera.position.y) * 0.04;
        camera.position.z = z;
        camera.lookAt(0, lookY, 0);
      }

      // Planet spin with inertia, settling back to a slow idle spin
      if (!reduceMotion) {
        spin.rotation.y += velX;
        world.rotation.x = THREE.MathUtils.clamp(world.rotation.x + velY, BASE_TILT - 0.9, BASE_TILT + 0.6);
        if (!dragging) {
          velX += (0.0025 - velX) * 0.02;
          velY *= 0.92;
          world.rotation.x += (BASE_TILT - world.rotation.x) * 0.01;
        }

        monument.userData.pyramid.rotation.y = t * 0.6;
        monument.userData.halo.position.y = 0.42 + Math.sin(t * 2) * 0.03;
        monument.userData.halo.material.opacity = 0.55 + Math.sin(t * 2) * 0.25;
        clouds.rotation.y = t * 0.03;
        stars.rotation.y = t * 0.004;

        orbits.forEach((o) => {
          o.pivot.rotation.y = o.phase + t * o.speed;
          o.plane.position.y = Math.sin(t * 2 + o.phase) * 0.05;
        });
      }

      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      scene.traverse((obj) => {
        obj.geometry?.dispose?.();
        if (obj.material) [].concat(obj.material).forEach((m) => m.dispose());
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  return <div ref={mountRef} className={`h-full w-full ${className}`} />;
});

PlanetScene.displayName = "PlanetScene";

export default PlanetScene;
