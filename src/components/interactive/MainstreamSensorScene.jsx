import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const MODEL_URL = "/models/teaching/mainstream-capnography.glb?v=c067c0f28e34b791";

async function modelResponse(signal) {
  let cache;
  try {
    cache = await window.caches?.open("anaesthesiacore-teaching-models");
    const cached = await cache?.match(MODEL_URL);
    if (cached) return cached;
  } catch {
    /* Private browsing can disable Cache Storage. */
  }
  const response = await fetch(MODEL_URL, { signal });
  if (!response.ok) throw new Error("Sensor model unavailable");
  return response;
}

function addAdapter() {
  const group = new THREE.Group();
  const acrylic = new THREE.MeshStandardMaterial({
    color: 0x6fcede,
    roughness: 0.22,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const face = new THREE.Shape();
  face.moveTo(-12, -11);
  face.lineTo(12, -11);
  face.lineTo(12, 11);
  face.lineTo(-12, 11);
  face.closePath();
  const bore = new THREE.Path();
  bore.absarc(0, 0, 8, 0, Math.PI * 2, true);
  face.holes.push(bore);
  const cell = new THREE.Mesh(
    new THREE.ExtrudeGeometry(face, { depth: 16, bevelEnabled: false, curveSegments: 24 }),
    acrylic
  );
  cell.geometry.translate(0, 0, -8);
  cell.rotation.y = Math.PI / 2;
  group.add(cell);
  for (const direction of [-1, 1]) {
    const connector = new THREE.Mesh(
      new THREE.CylinderGeometry(9.6, 9.6, 16, 32, 1, true),
      acrylic
    );
    connector.rotation.z = Math.PI / 2;
    connector.position.x = direction * 16;
    group.add(connector);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.55, 6, 32), acrylic);
    rim.rotation.y = Math.PI / 2;
    rim.position.x = direction * 24;
    group.add(rim);
    const windowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(4, 20),
      new THREE.MeshStandardMaterial({
        color: 0x80d3ef,
        transparent: true,
        opacity: 0.6,
        roughness: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    windowDisc.position.z = direction * 12.1;
    group.add(windowDisc);
  }
  return group;
}

function addOptics() {
  const optics = new THREE.Group();
  for (const side of [-1, 1]) {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(4, 4, 2, 20),
      new THREE.MeshStandardMaterial({ color: side < 0 ? 0xf49a19 : 0x8556bd, roughness: 0.45 })
    );
    disc.name = side < 0 ? "emitter" : "detector";
    disc.rotation.x = Math.PI / 2;
    disc.position.z = side * 13.8;
    optics.add(disc);
  }
  return optics;
}

function disposeModel(root) {
  const materials = new Set();
  const geometries = new Set();
  const textures = new Set();
  root.traverse((node) => {
    if (node.geometry) geometries.add(node.geometry);
    for (const mat of node.material ? [].concat(node.material) : []) {
      materials.add(mat);
      for (const val of Object.values(mat)) if (val?.isTexture) textures.add(val);
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  for (const texture of textures) {
    texture.dispose();
    texture.source?.data?.close?.();
  }
}

export default function MainstreamSensorScene({ mode, view, part, onSelect, onError }) {
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const failRef = useRef(onError);
  const selectRef = useRef(onSelect);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    selectRef.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    failRef.current = onError;
  }, [onError]);

  useEffect(() => {
    const host = hostRef.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      failRef.current();
      return;
    }
    let active = true;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, 1, 0.2, 1000);
    camera.position.set(69, 53, 92);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0xeaf3f5);
    host.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 65;
    controls.maxDistance = 165;
    controls.target.set(0, 19, 0);
    controls.update();
    const render = () => {
      if (active) renderer.render(scene, camera);
    };
    controls.addEventListener("change", render);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8ea2b2, 2.4));
    const key = new THREE.DirectionalLight(0xffffff, 2.5);
    key.position.set(35, 80, 55);
    scene.add(key);
    scene.add(addAdapter());
    const clip = new THREE.Group();
    const housing = new THREE.Group();
    const optics = addOptics();
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.8, 37.2, 0),
      new THREE.Vector3(2, 41, 0),
      new THREE.Vector3(9, 45, -1),
      new THREE.Vector3(19, 43, -3),
      new THREE.Vector3(29, 37, -4),
    ]);
    const cord = new THREE.Mesh(
      new THREE.TubeGeometry(cordCurve, 18, 1.1, 7, false),
      new THREE.MeshStandardMaterial({ color: 0x293038, roughness: 0.88 })
    );
    housing.add(cord);
    clip.add(housing, optics);
    scene.add(clip);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, 27, 8),
      new THREE.MeshBasicMaterial({ color: 0xf44761 })
    );
    beam.rotation.x = Math.PI / 2;
    scene.add(beam);
    const parts = { clip, housing, optics, beam, render, camera, controls };
    sceneRef.current = parts;

    let touchStart = null;
    const pointerDown = (event) => {
      touchStart = [event.clientX, event.clientY];
    };
    const pointerUp = (event) => {
      if (
        !touchStart ||
        !beam.visible ||
        Math.hypot(event.clientX - touchStart[0], event.clientY - touchStart[1]) > 5
      )
        return;
      const rect = renderer.domElement.getBoundingClientRect();
      const point = new THREE.Vector2(
        (2 * (event.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (event.clientY - rect.top)) / rect.height
      );
      const ray = new THREE.Raycaster();
      ray.setFromCamera(point, camera);
      const hit = ray.intersectObjects(optics.children, false)[0];
      if (hit) selectRef.current(hit.object.name);
    };
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      render();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const lost = (event) => {
      event.preventDefault();
      if (active) failRef.current();
    };
    renderer.domElement.addEventListener("webglcontextlost", lost);
    const controller = new AbortController();
    const load = async () => {
      const response = await modelResponse(controller.signal);
      const bytes = await response.arrayBuffer();
      const model = await new GLTFLoader().parseAsync(bytes, "");
      if (active && window.caches) {
        window.caches
          .open("anaesthesiacore-teaching-models")
          .then((cache) =>
            cache.put(
              MODEL_URL,
              new Response(bytes, { headers: { "Content-Type": "model/gltf-binary" } })
            )
          )
          .catch(() => {});
      }
      if (!active) {
        disposeModel(model.scene);
        return;
      }
      // The model is stored in metres. The adapter and optical overlays use millimetres.
      const lod = new THREE.LOD();
      for (const [level, distance] of [
        [0, 0],
        [1, 127],
        [2, 155],
      ]) {
        const mesh = model.scene.getObjectByName(`SensorHousingL${level}`);
        if (!mesh) {
          disposeModel(model.scene);
          disposeModel(lod);
          throw new Error("Incomplete sensor model");
        }
        mesh.scale.multiplyScalar(1000);
        lod.addLevel(mesh, distance, 0.08);
      }
      housing.add(lod);
      setReady(true);
      render();
    };
    load().catch(() => {
      if (active) failRef.current();
    });
    return () => {
      active = false;
      sceneRef.current = null;
      controller.abort();
      observer.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      disposeModel(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.optics.children.forEach((disc) => {
      disc.material.emissive.setHex(disc.name === part ? 0x59380d : 0);
    });
    scene.beam.visible = mode === "optical";
    scene.housing.visible = mode !== "optical";
    const targetY = mode === "removed" ? 24 : 0;
    const startY = scene.clip.position.y;
    const positionClip = (y) => {
      const delta = y - scene.clip.position.y;
      scene.clip.position.y = y;
      scene.controls.target.y += delta * 0.65;
      scene.camera.position.y += delta * 0.65;
      scene.controls.update();
      scene.render();
    };
    if (startY === targetY || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      positionClip(targetY);
      return;
    }
    const start = performance.now();
    let tick;
    const lift = (now) => {
      const t = Math.min(1, (now - start) / 250);
      positionClip(startY + (targetY - startY) * (t * t * (3 - 2 * t)));
      if (t < 1) tick = requestAnimationFrame(lift);
    };
    tick = requestAnimationFrame(lift);
    return () => cancelAnimationFrame(tick);
  }, [mode, part, ready]);

  useEffect(() => {
    if (!view || !sceneRef.current) return;
    const { camera, controls, render } = sceneRef.current;
    const offset = camera.position.clone().sub(controls.target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    camera.position.copy(controls.target).add(offset);
    controls.update();
    render();
  }, [view]);

  return (
    <div className="relative overflow-hidden rounded-md border border-border">
      <div
        ref={hostRef}
        role="img"
        aria-label="Rotatable capnography assembly. The connector bore runs between the two ends of the adapter."
        style={{ height: "clamp(220px, 45vw, 320px)" }}
        className="[&_canvas]:block [&_canvas]:h-full [&_canvas]:w-full"
      />
      {!ready && (
        <p role="status" className="absolute inset-0 grid place-content-center bg-muted text-sm">
          Loading sensor model…
        </p>
      )}
    </div>
  );
}
