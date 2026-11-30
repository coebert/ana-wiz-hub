import * as THREE from "three";
import probeHousing from "@/components/interactive/linear-probe-housing.json";
import { SVGObject, SVGRenderer } from "three/examples/jsm/renderers/SVGRenderer.js";

// Small metre-scale derivatives of AnaesthesiaSim's icu-bed, monitoring-parts
// and procedure-vascular-kit. Keep educational overlays separate from equipment.
const box = (parent, size, position, color) =>
  mesh(parent, new THREE.BoxGeometry(...size), position, color);
function mesh(parent, geometry, position, color) {
  const node = new THREE.Mesh(
    geometry,
    new THREE.MeshLambertMaterial({ color, flatShading: true })
  );
  node.position.set(...position);
  parent.add(node);
  return node;
}
const cylinder = (parent, radius, length, position, color) =>
  mesh(parent, new THREE.CylinderGeometry(radius, radius, length, 10), position, color);
function ellipsoid(parent, size, position, color) {
  const node = mesh(parent, new THREE.SphereGeometry(1, 10, 8), position, color);
  node.scale.set(...size);
  return node;
}
function line(parent, points, color) {
  const geometry = new THREE.BufferGeometry().setFromPoints(
    points.map((point) => new THREE.Vector3(...point))
  );
  parent.add(new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, linewidth: 2 })));
}
function label(parent, position, value, color = "#233846") {
  const node = document.createElementNS("http://www.w3.org/2000/svg", "text");
  node.textContent = value;
  node.setAttribute("font-family", "system-ui, sans-serif");
  node.setAttribute("font-size", "13");
  node.setAttribute("font-weight", "600");
  node.setAttribute("text-anchor", "middle");
  node.setAttribute("fill", color);
  node.setAttribute("paint-order", "stroke");
  node.setAttribute("stroke", "white");
  node.setAttribute("stroke-width", "3");
  const object = new SVGObject(node);
  object.position.set(...position);
  parent.add(object);
}
function group(parent, position) {
  const node = new THREE.Group();
  node.position.set(...position);
  parent.add(node);
  return node;
}

function pressureScene(scene, state) {
  const shell = 0xc2cdcd,
    metal = 0x839398,
    linen = 0x749493;
  box(scene, [0.77, 0.1, 1.8], [0, 0.21, 0], shell);
  for (const x of [-0.38, 0.38])
    for (const z of [-0.88, 0.88]) {
      cylinder(scene, 0.061, 0.05, [x, 0.09, z], 0x394855).rotation.z = Math.PI / 2;
    }
  for (const z of [-0.57, 0.57]) box(scene, [0.15, 0.25, 0.15], [0, 0.36, z], metal);
  box(scene, [0.96, 0.065, 2.24], [0, 0.505, 0], shell);
  box(scene, [0.86, 0.1, 1.28], [0, 0.6, 0.4], linen);
  const torso = group(scene, [0, 0.55, -0.24]);
  torso.rotation.x = (state.tilt * Math.PI) / 180;
  box(torso, [0.86, 0.1, 0.86], [0, 0.05, -0.43], linen);
  box(torso, [0.47, 0.04, 0.28], [0, 0.126, -0.6], 0xf1eee6);
  ellipsoid(torso, [0.17, 0.115, 0.25], [0, 0.204, -0.29], 0x54868b);
  ellipsoid(torso, [0.095, 0.104, 0.12], [0, 0.229, -0.64], 0xcfa889);
  ellipsoid(scene, [0.17, 0.075, 0.47], [0, 0.728, 0.29], 0x54868b);

  // The cyan marker is on the visible chest wall at the selected reference height.
  const anchor = [0.17, 0.204, -0.29];
  ellipsoid(torso, [0.019, 0.019, 0.019], anchor, 0x003f52);
  const stand = group(scene, [0.56, 0, -0.24]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const leg = box(
      stand,
      [0.24, 0.016, 0.022],
      [Math.cos(a) * 0.12, 0.07, Math.sin(a) * 0.12],
      metal
    );
    leg.rotation.y = -a;
  }
  cylinder(stand, 0.011, 1.86, [0, 1, 0], metal);
  box(stand, [0.16, 0.01, 0.01], [0, 1.93, 0], metal);
  box(stand, [0.105, 0.19, 0.045], [0.03, 1.76, 0], 0x526d82);
  const sensor = group(stand, [0, state.sensorY, 0]);
  box(sensor, [0.03, 0.05, 0.03], [0, 0, 0], metal);
  box(sensor, [0.03, 0.075, 0.024], [0.035, 0, 0], 0x25638e);
  cylinder(sensor, 0.009, 0.012, [0.035, 0.005, 0.016], 0xf4f3ea).rotation.x = Math.PI / 2;
  box(sensor, [0.008, 0.02, 0.006], [0.035, 0.03, 0.014], 0xaf5835);
  const stop = new THREE.Vector3(0.035, 0.005, 0.023);
  const chest = torso.localToWorld(new THREE.Vector3(...anchor));
  sensor.localToWorld(stop);
  line(scene, [chest.toArray(), [stop.x + 0.08, chest.y, stop.z]], 0x07666f);
  label(torso, [0.19, 0.3, -0.43], "Reference");
  label(scene, [stop.x + 0.04, stop.y + 0.09, stop.z + 0.23], "Stopcock");
  if (Math.abs(stop.y - chest.y) > 0.001) {
    line(
      scene,
      [[stop.x + 0.08, chest.y, stop.z], [stop.x + 0.08, stop.y, stop.z], stop.toArray()],
      0xad5c2d
    );
  }
}

const STACK = [
  { y: 0.002, width: 0.044, height: 0.004, color: 0x44778d },
  { y: 0.006, width: 0.042, height: 0.004, color: 0xd1ad70 },
  { y: 0.012, width: 0.041, height: 0.006, color: 0x77a9ae },
  { y: 0.021, width: 0.038, height: 0.012, color: 0x65728c },
];
function ultrasoundScene(scene, state) {
  const probe = group(scene, [0, 0, 0]);
  probe.rotation.y = (state.angle * Math.PI) / 180;
  // Donor scan footprint 44 × 13 mm, grip 34 × 20 × 70 mm.
  const lift = state.exploded ? 0.055 : 0;
  // Generated AS04 donor, original metric bounds and UV-sampled vertex colours.
  const geometry = new THREE.BufferGeometry();
  const positions = Float32Array.from(probeHousing.vertices, (value) => value * probeHousing.scale);
  const colors = new Float32Array(probeHousing.colors.length);
  const color = new THREE.Color();
  for (let i = 0; i < colors.length; i += 3) {
    color.setRGB(
      probeHousing.colors[i] / 255,
      probeHousing.colors[i + 1] / 255,
      probeHousing.colors[i + 2] / 255,
      THREE.SRGBColorSpace
    );
    color.toArray(colors, i);
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(probeHousing.indices);
  geometry.computeVertexNormals();
  geometry.rotateX(-Math.PI / 2);
  const shell = mesh(probe, geometry, [0, 0.0445 + lift, 0], 0xffffff);
  shell.material.vertexColors = true;
  cylinder(probe, 0.0042, 0.014, [0, 0.084 + lift, 0], 0x435d63);
  if (!state.exploded) box(probe, [0.044, 0.01, 0.013], [0, 0.005, 0], 0x44778d);
  for (let i = 0; state.exploded && i < STACK.length; i++) {
    const layer = STACK[i],
      y = layer.y + (state.exploded ? i * 0.008 : 0);
    box(probe, [layer.width, layer.height, 0.013], [0, y, 0], layer.color);
    if (i === 2)
      for (let j = -3; j <= 3; j++) {
        box(probe, [0.00065, layer.height, 0.0134], [j * 0.0045, y, 0], 0x3b6266);
      }
    if (i === state.layer) {
      line(
        probe,
        [
          [-layer.width / 2, y, -0.007],
          [layer.width / 2, y, 0.007],
        ],
        0x162e37
      );
    }
  }
  ellipsoid(probe, [0.0022, 0.0022, 0.0022], [0.016, 0.016 + lift, -0.0049], 0x173438);
  label(scene, [0.044, -0.045, 0], "Right");
  label(scene, [0, -0.045, -0.045], "Head");
  label(probe, [0.018, 0.022 + lift, -0.011], "●");
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.044, 0.036),
    new THREE.MeshBasicMaterial({
      color: 0x6ad1d8,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  plane.position.y = -0.018;
  probe.add(plane);
  const points = [
    [-0.022, 0, 0],
    [-0.022, -0.036, 0],
    [0.022, -0.036, 0],
    [0.022, 0, 0],
    [-0.022, 0, 0],
  ];
  line(probe, points, 0x117e9a);
  for (const x of [-0.011, 0, 0.011])
    line(
      probe,
      [
        [x, 0, 0],
        [x, -0.036, 0],
      ],
      0x70b4c4
    );
  // Body-axis cross remains fixed while the transducer and beam rotate together.
  line(
    scene,
    [
      [-0.035, -0.038, 0],
      [0.035, -0.038, 0],
    ],
    0x8c9293
  );
  line(
    scene,
    [
      [0, -0.038, -0.035],
      [0, -0.038, 0.035],
    ],
    0x8c9293
  );
}
export function drawTeachingScene(host, kind, state) {
  const scene = new THREE.Scene();
  const pressure = kind === "pressure";
  const side = state.sideView;
  const camera = new THREE.OrthographicCamera(-1.6, 1.6, 1, -1, 0.001, 30);
  const rise = pressure ? 1.1 : 0.114;
  camera.left = -rise * 1.6;
  camera.right = rise * 1.6;
  camera.top = rise;
  camera.bottom = -rise;
  camera.updateProjectionMatrix();
  if (pressure) {
    camera.position.set(4, side ? 0.93 : 1.9, side ? 0 : 1.8);
    camera.lookAt(0, 0.93, -0.08);
    pressureScene(scene, state);
  } else {
    camera.position.set(0.13, 0.09, -0.21);
    camera.lookAt(0, 0.046, 0);
    ultrasoundScene(scene, state);
  }
  camera.updateMatrixWorld(true);
  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(3, 4, 2);
  scene.add(key);
  const renderer = new SVGRenderer();
  renderer.setSize(480, 300);
  renderer.setQuality("low");
  renderer.render(scene, camera);
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "auto";
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.replaceChildren(renderer.domElement);
  scene.traverse((node) => {
    node.geometry?.dispose();
    node.material?.dispose();
  });
}
