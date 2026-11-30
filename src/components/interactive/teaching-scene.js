import * as THREE from 'three';
import probeHousing from '@/components/interactive/linear-probe-housing.json';
import { SVGObject, SVGRenderer } from 'three/examples/jsm/renderers/SVGRenderer.js';

// Small metre-scale derivatives of AnaesthesiaSim's icu-bed, monitoring-parts
// and procedure-vascular-kit. Keep educational overlays separate from equipment.
const box = (parent, size, position, color) => mesh(parent, new THREE.BoxGeometry(...size), position, color);
function mesh(parent, geometry, position, color) {
  const node = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color, flatShading: true }));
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
  const geometry = new THREE.BufferGeometry().setFromPoints(points.map(point => new THREE.Vector3(...point)));
  parent.add(new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, linewidth: 2 })));
}
function label(parent, position, value, color = '#233846') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  node.textContent = value;
  node.setAttribute('font-family', 'system-ui, sans-serif');
  node.setAttribute('font-size', '13');
  node.setAttribute('font-weight', '600');
  node.setAttribute('text-anchor', 'middle');
  node.setAttribute('fill', color);
  node.setAttribute('paint-order', 'stroke');
  node.setAttribute('stroke', 'white');
  node.setAttribute('stroke-width', '3');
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
  const shell = 0xc2cdcd, metal = 0x839398, linen = 0x749493;
  box(scene, [.77,.10,1.80], [0,.21,0], shell);
  for (const x of [-.38,.38]) for (const z of [-.88,.88]) {
    cylinder(scene,.061,.05,[x,.09,z],0x394855).rotation.z = Math.PI / 2;
  }
  for (const z of [-.57,.57]) box(scene,[.15,.25,.15],[0,.36,z],metal);
  box(scene,[.96,.065,2.24],[0,.505,0],shell);
  box(scene,[.86,.10,1.28],[0,.60,.40],linen);
  const torso = group(scene,[0,.55,-.24]);
  torso.rotation.x = state.tilt * Math.PI / 180;
  box(torso,[.86,.10,.86],[0,.05,-.43],linen);
  box(torso,[.47,.04,.28],[0,.126,-.60],0xf1eee6);
  ellipsoid(torso,[.17,.115,.25],[0,.204,-.29],0x54868b);
  ellipsoid(torso,[.095,.104,.12],[0,.229,-.64],0xcfa889);
  ellipsoid(scene,[.17,.075,.47],[0,.728,.29],0x54868b);

  // The cyan marker is on the visible chest wall at the selected reference height.
  const anchor = [.17,.204,-.29];
  ellipsoid(torso,[.019,.019,.019],anchor,0x003f52);
  const stand = group(scene,[.56,0,-.24]);
  for(let i=0;i<5;i++){
    const a=i/5*Math.PI*2+.3;
    const leg=box(stand,[.24,.016,.022],[Math.cos(a)*.12,.07,Math.sin(a)*.12],metal);
    leg.rotation.y=-a;
  }
  cylinder(stand,.011,1.86,[0,1,0],metal);
  box(stand,[.16,.01,.01],[0,1.93,0],metal);
  box(stand,[.105,.19,.045],[.03,1.76,0],0x526d82);
  const sensor = group(stand,[0,state.sensorY,0]);
  box(sensor,[.03,.05,.03],[0,0,0],metal);
  box(sensor,[.03,.075,.024],[.035,0,0],0x25638e);
  cylinder(sensor,.009,.012,[.035,.005,.016],0xf4f3ea).rotation.x = Math.PI / 2;
  box(sensor,[.008,.02,.006],[.035,.03,.014],0xaf5835);
  const stop = new THREE.Vector3(.035,.005,.023);
  const chest = torso.localToWorld(new THREE.Vector3(...anchor));
  sensor.localToWorld(stop);
  line(scene,[chest.toArray(),[stop.x+.08,chest.y,stop.z]],0x07666f);
  label(torso,[.19,.30,-.43],'Reference');
  label(scene,[stop.x+.04,stop.y+.09,stop.z+.23],'Stopcock');
  if (Math.abs(stop.y-chest.y) > .001) {
    line(scene,[[stop.x+.08,chest.y,stop.z],[stop.x+.08,stop.y,stop.z],stop.toArray()],0xad5c2d);
  }
}

const STACK = [
  { y: .002, width: .044, height: .004, color: 0x44778d },
  { y: .006, width: .042, height: .004, color: 0xd1ad70 },
  { y: .012, width: .041, height: .006, color: 0x77a9ae },
  { y: .021, width: .038, height: .012, color: 0x65728c },
];
function ultrasoundScene(scene, state) {
  const probe=group(scene,[0,0,0]);
  probe.rotation.y=state.angle*Math.PI/180;
  // Donor scan footprint 44 × 13 mm, grip 34 × 20 × 70 mm.
  const lift = state.exploded ? .055 : 0;
  // Generated AS04 donor, original metric bounds and UV-sampled vertex colours.
  const geometry = new THREE.BufferGeometry();
  const positions = Float32Array.from(probeHousing.vertices, value => value * probeHousing.scale);
  const colors = new Float32Array(probeHousing.colors.length);
  const color = new THREE.Color();
  for (let i = 0; i < colors.length; i += 3) {
    color.setRGB(probeHousing.colors[i]/255,probeHousing.colors[i+1]/255,probeHousing.colors[i+2]/255,THREE.SRGBColorSpace);
    color.toArray(colors,i);
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geometry.setIndex(probeHousing.indices);
  geometry.computeVertexNormals();
  geometry.rotateX(-Math.PI/2);
  const shell=mesh(probe,geometry,[0,.0445+lift,0],0xffffff);
  shell.material.vertexColors=true;
  cylinder(probe,.0042,.014,[0,.084+lift,0],0x435d63);
  if (!state.exploded) box(probe,[.044,.010,.013],[0,.005,0],0x44778d);
  for (let i=0; state.exploded && i<STACK.length; i++) {
    const layer=STACK[i], y=layer.y+(state.exploded?i*.008:0);
    box(probe,[layer.width,layer.height,.013],[0,y,0],layer.color);
    if(i===2) for(let j=-3;j<=3;j++) {
      box(probe,[.00065,layer.height,.0134],[j*.0045,y,0],0x3b6266);
    }
    if(i===state.layer) {
      line(probe,[[-layer.width/2,y,-.007],[layer.width/2,y,.007]],0x162e37);
    }
  }
  ellipsoid(probe,[.0022,.0022,.0022],[.016,.016+lift,-.0049],0x173438);
  label(scene,[.044,-.045,0],'Right');
  label(scene,[0,-.045,-.045],'Head');
  label(probe,[.018,.022+lift,-.011],'●');
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(.044,.036), new THREE.MeshBasicMaterial({
    color: 0x6ad1d8, transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false
  }));
  plane.position.y = -.018;
  probe.add(plane);
  const points=[[-.022,0,0],[-.022,-.036,0],[.022,-.036,0],[.022,0,0],[-.022,0,0]];
  line(probe,points,0x117e9a);
  for (const x of [-.011,0,.011]) line(probe,[[x,0,0],[x,-.036,0]],0x70b4c4);
  // Body-axis cross remains fixed while the transducer and beam rotate together.
  line(scene,[[-.035,-.038,0],[.035,-.038,0]],0x8c9293);
  line(scene,[[0,-.038,-.035],[0,-.038,.035]],0x8c9293);
}
export function drawTeachingScene(host, kind, state) {
  const scene = new THREE.Scene();
  const pressure = kind === 'pressure';
  const side = state.sideView;
  const camera = new THREE.OrthographicCamera(-1.6,1.6,1,-1,.001,30);
  const rise = pressure ? 1.1 : .114;
  camera.left=-rise*1.6; camera.right=rise*1.6; camera.top=rise; camera.bottom=-rise;
  camera.updateProjectionMatrix();
  if (pressure) {
    camera.position.set(4,side ? .93 : 1.9,side?0:1.8);
    camera.lookAt(0,.93,-.08);
    pressureScene(scene,state);
  } else {
    camera.position.set(.13,.09,-.21);
    camera.lookAt(0,.046,0);
    ultrasoundScene(scene,state);
  }
  camera.updateMatrixWorld(true);
  scene.add(new THREE.AmbientLight(0xffffff,.9));
  const key = new THREE.DirectionalLight(0xffffff,1.1);
  key.position.set(3,4,2);
  scene.add(key);
  const renderer=new SVGRenderer();
  renderer.setSize(480,300);
  renderer.setQuality('low');
  renderer.render(scene,camera);
  renderer.domElement.style.width='100%';
  renderer.domElement.style.height='auto';
  renderer.domElement.setAttribute('aria-hidden','true');
  host.replaceChildren(renderer.domElement);
  scene.traverse(node=>{ node.geometry?.dispose(); node.material?.dispose(); });
}