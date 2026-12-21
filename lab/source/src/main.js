import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import './style.css';

const container = document.querySelector('#scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1323);
scene.fog = new THREE.FogExp2(0x0a1323, .035);
const camera = new THREE.PerspectiveCamera(38, 1, .1, 80);
camera.position.set(4.5, 3.4, 5.8);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;
const reflections = new THREE.PMREMGenerator(renderer);
const studio = new RoomEnvironment();
scene.environment = reflections.fromScene(studio, .04).texture;
scene.environmentIntensity = .72;
studio.dispose();
reflections.dispose();
container.append(renderer.domElement);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.minDistance = 4;
orbit.maxDistance = 15;
orbit.target.set(0, 1.65, 0);
orbit.maxPolarAngle = Math.PI * .49;
orbit.update();
const metal = new THREE.MeshStandardMaterial({ color: 0x8da4bb, metalness: .82, roughness: .28 });
const grainSize = 128;
const grain = new Uint8Array(grainSize * grainSize * 4);
for (let row = 0; row < grainSize; row++) {
  const stripe = 110 + ((row * 73 + row * row * 19) % 45);
  for (let column = 0; column < grainSize; column++) {
    const offset = (row * grainSize + column) * 4;
    grain.fill(stripe + ((column * 17 + row * 11) % 7), offset, offset + 3);
    grain[offset + 3] = 255;
  }
}
const brushing = new THREE.DataTexture(grain, grainSize, grainSize);
brushing.needsUpdate = true;
metal.roughnessMap = brushing;
metal.roughness = .52;
const dark = new THREE.MeshStandardMaterial({ color: 0x17253a, metalness: .8, roughness: .32 });
const blue = new THREE.MeshStandardMaterial({ color: document.body.classList.contains('embedded-lab') ? 0xff4d1c : 0x1268cf, metalness: .65, roughness: .24 });
const rubber = new THREE.MeshStandardMaterial({ color: 0x101824, roughness: .78 });
const glow = new THREE.MeshStandardMaterial({ color: 0x39bdff, emissive: 0x1688ff, emissiveIntensity: 2.3, metalness: .3, roughness: .22 });
function group(parent, x = 0, y = 0, z = 0) {
  const object = new THREE.Group(); parent.add(object); object.position.set(x, y, z); return object;
}
function mesh(parent, geometry, material, x, y, z) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z); object.castShadow = true; object.receiveShadow = true; parent.add(object); return object;
}
function box(parent, material, x, y, z, width, height, depth) {
  return mesh(parent, new RoundedBoxGeometry(width, height, depth, 3, .045), material, x, y, z);
}
function cylinder(parent, material, x, y, z, radius, height, segments = 40) {
  return mesh(parent, new THREE.CylinderGeometry(radius, radius, height, segments), material, x, y, z);
}
function ring(parent, material, x, y, z, radius, thickness) {
  const object = mesh(parent, new THREE.TorusGeometry(radius, thickness, 10, 64), material, x, y, z);
  object.rotation.x = Math.PI / 2; return object;
}
function bolt(parent, x, y, z, radius = .055) {
  const head = cylinder(parent, metal, x, y, z, radius, .045, 6);
  head.rotation.x = Math.PI / 2;
  const inset = cylinder(parent, rubber, x, y, z + .025, radius * .35, .008, 6);
  inset.rotation.x = Math.PI / 2;
}
function bearing(parent, radius) {
  const firstPart = parent.children.length;
  const housing = cylinder(parent, dark, 0, 0, 0, radius, .62);
  housing.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    const cap = cylinder(parent, metal, 0, 0, side * .33, radius * .84, .075);
    cap.rotation.x = Math.PI / 2;
    const hub = cylinder(parent, blue, 0, 0, side * .385, radius * .52, .06);
    hub.rotation.x = Math.PI / 2;
    const light = mesh(parent, new THREE.TorusGeometry(radius * .59, .018, 8, 40), glow, 0, 0, side * .425);
    light.castShadow = false;
    for (let index = 0; index < 8; index++) {
      const angle = index * Math.PI / 4;
      bolt(parent, Math.cos(angle) * radius * .73, Math.sin(angle) * radius * .73, side * .38, .032);
    }
    const shaft = cylinder(parent, dark, 0, 0, side * .44, radius * .28, .055, 12);
    shaft.rotation.x = Math.PI / 2;
    const nut = cylinder(parent, metal, 0, 0, side * .48, radius * .13, .035, 6);
    nut.rotation.x = Math.PI / 2;
  }
  for (const part of parent.children.slice(firstPart)) {
    if (Math.abs(part.position.z) > .25) {
      part.userData.explodeOrigin = part.position.z;
      part.userData.explodeDirection = Math.sign(part.position.z);
    }
  }
}
function link(parent, length, width) {
  box(parent, blue, 0, length / 2, 0, width, length, .43);
  box(parent, dark, 0, length / 2, .23, width * .56, length * .65, .055);
  for (const side of [-1, 1]) {
    box(parent, metal, side * width * .4, length / 2, .23, .055, length * .76, .07);
    bolt(parent, side * width * .29, length * .19, .28);
    bolt(parent, side * width * .29, length * .81, .28);
  }
  for (let index = 0; index < 5; index++)
    box(parent, blue, 0, length * (.32 + index * .09), .272, width * .42, .025, .025);
  const cablePath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-width * .38, .06, -.27),
    new THREE.Vector3(-width * .62, length * .32, -.33),
    new THREE.Vector3(-width * .62, length * .72, -.33),
    new THREE.Vector3(-width * .38, length - .04, -.27)
  ]);
  mesh(parent, new THREE.TubeGeometry(cablePath, 24, .035, 8, false), rubber, 0, 0, 0);
  const piston = cylinder(parent, metal, width * .55, length * .43, -.08, .055, length * .55, 16);
  piston.rotation.z = -.06;
  cylinder(parent, dark, width * .56, length * .27, -.08, .085, length * .31, 20);
  for (const side of [-1, 1]) {
    for (let index = 0; index < 6; index++) {
      const screw = cylinder(parent, metal, side * width * .41, length * (.23 + index * .105), .277, .025, .025, 6);
      screw.rotation.x = Math.PI / 2;
    }
    const sleeve = cylinder(parent, rubber, side * width * .35, length * .12, -.2, .045, .18, 12);
    sleeve.rotation.z = side * .12;
  }
}
scene.add(new THREE.HemisphereLight(0xb8ddff, 0x182039, 2.1));
const key = new THREE.DirectionalLight(0xe3f2ff, 3.5);
key.position.set(4, 8, 5); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = key.shadow.camera.bottom = -7;
key.shadow.camera.right = key.shadow.camera.top = 7;
key.shadow.normalBias = .025; scene.add(key);
const rim = new THREE.PointLight(0x168dff, 35, 12);
rim.position.set(-3, 3, -3); scene.add(rim);
const floor = mesh(scene, new THREE.PlaneGeometry(100, 100), new THREE.MeshStandardMaterial({ color: 0x0a1323, roughness: .83 }), 0, -.18, 0);
floor.rotation.x = -Math.PI / 2;
const grid = new THREE.GridHelper(24, 48, 0x2b5a8b, 0x172e48);
grid.position.y = -.17; scene.add(grid);
const models = group(scene);
const arm = group(models);
const platform = group(models);
for (const radius of [1.22, 1.36, 1.68]) {
  const guide = ring(platform, radius === 1.36 ? glow : blue, 0, -.15, 0, radius, .009);
  guide.castShadow = false;
}
for (let index = 0; index < 72; index++) {
  const angle = index * Math.PI / 36;
  const tick = box(platform, index % 6 === 0 ? glow : blue,
    Math.cos(angle) * 1.53, -.14, Math.sin(angle) * 1.53,
    index % 6 === 0 ? .18 : .065, .012, .025);
  tick.rotation.y = -angle;
}
cylinder(arm, dark, 0, .02, 0, 1.03, .28, 64);
cylinder(arm, metal, 0, .19, 0, .91, .11, 64);
ring(arm, glow, 0, .25, 0, .79, .025);
for (let index = 0; index < 12; index++) {
  const angle = index * Math.PI / 6;
  cylinder(arm, dark, .88 * Math.cos(angle), .26, .88 * Math.sin(angle), .055, .05, 6);
}
const base = group(arm, 0, .27, 0);
cylinder(base, blue, 0, .18, 0, .53, .36);
ring(base, metal, 0, .36, 0, .47, .035);
box(base, dark, 0, .48, 0, .52, .32, .52);
const shoulder = group(base, 0, .65, 0);
bearing(shoulder, .39); link(shoulder, 1.45, .48);
const elbow = group(shoulder, 0, 1.45, 0);
bearing(elbow, .31); link(elbow, 1.18, .36);
const wrist = group(elbow, 0, 1.18, 0);
bearing(wrist, .23);
box(wrist, dark, 0, .25, 0, .3, .34, .33);
for (const side of [-1, 1]) {
  box(wrist, metal, side * .19, .46, 0, .1, .35, .2);
  box(wrist, rubber, side * .14, .63, 0, .12, .12, .19);
  box(wrist, metal, side * .21, .34, 0, .14, .14, .25);
  for (const offset of [-.075, .075]) bolt(wrist, side * .21, .34, offset + .15, .026);
  for (let index = 0; index < 4; index++)
    box(wrist, dark, side * .09, .58 + index * .025, 0, .035, .012, .15);
}
const alternate = group(models);
alternate.visible = false;
let activeModel = 'arm';
function clearAlternate() {
  alternate.traverse(object => { if (object.geometry) object.geometry.dispose(); });
  alternate.clear();
}
function buildRover() {
  box(alternate, blue, 0, .68, 0, 1.65, .4, 2.35);
  box(alternate, dark, 0, .99, 0, 1.3, .26, 1.75);
  for (const x of [-.92, .92]) for (const z of [-.8, .8]) {
    const wheel = cylinder(alternate, rubber, x, .4, z, .4, .25);
    wheel.rotation.z = Math.PI / 2;
    wheel.userData.wheel = true;
    const hub = cylinder(alternate, metal, x * 1.14, .4, z, .2, .07);
    hub.rotation.z = Math.PI / 2;
  }
  cylinder(alternate, metal, 0, 1.34, -.4, .09, .5);
  cylinder(alternate, glow, 0, 1.62, -.4, .25, .12);
  box(alternate, dark, 0, 1.3, .55, .55, .36, .4);
}
function buildHumanoid() {
  box(alternate, blue, 0, 2.15, 0, .88, .9, .5);
  box(alternate, dark, 0, 2.87, 0, .48, .45, .45);
  box(alternate, glow, 0, 2.9, .235, .32, .06, .03);
  for (const side of [-1, 1]) {
    const limb = group(alternate, side * .56, 2.43, 0);
    limb.userData.limb = side < 0 ? 'left' : 'right';
    bearing(limb, .19); limb.rotation.z = side * .2;
    box(limb, metal, 0, -.38, 0, .21, .65, .24);
    cylinder(limb, blue, 0, -.76, 0, .15, .22).rotation.x = Math.PI / 2;
    box(limb, blue, 0, -1.05, 0, .18, .48, .21);
    const leg = group(alternate, side * .23, 1.65, 0);
    leg.userData.limb = side < 0 ? 'leftLeg' : 'rightLeg';
    box(leg, metal, 0, -.37, 0, .26, .7, .3);
    bearing(group(leg, 0, -.72, 0), .16);
    box(leg, blue, 0, -1.12, 0, .24, .65, .26);
    box(leg, dark, 0, -1.55, .1, .3, .19, .54);
  }
}
function buildCloud() {
  const positions = [], colors = [];
  for (let object = 0; object < 5; object++) {
    const angle = object * Math.PI * 2 / 5;
    for (let index = 0; index < 700; index++) {
      const phase = index * 2.39996, height = (index % 47) / 47 * (1 + object * .22);
      positions.push(Math.cos(angle) * 1.4 + Math.cos(phase) * .38, height, Math.sin(angle) * 1.4 + Math.sin(phase) * .38);
      colors.push(.05, .25 + height * .22, 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  alternate.add(new THREE.Points(geometry, new THREE.PointsMaterial({ size: .035, vertexColors: true })));
}
function buildQuadruped() {
  box(alternate, blue, 0, 1.25, 0, .92, .35, 1.8);
  box(alternate, dark, 0, 1.46, 0, .73, .15, 1.42);
  for (const x of [-.52, .52]) for (const z of [-.63, .63]) {
    const leg = group(alternate, x, 1.22, z);
    leg.rotation.z = x > 0 ? .25 : -.25;
    bearing(leg, .17);
    box(leg, metal, 0, -.3, 0, .16, .55, .19);
    const knee = group(leg, 0, -.55, 0);
    bearing(knee, .13); knee.rotation.x = z > 0 ? -.4 : .4;
    box(knee, blue, 0, -.28, 0, .13, .51, .17);
    box(knee, rubber, 0, -.55, .04, .21, .14, .28);
  }
}
function buildElectronics() {
  box(alternate, new THREE.MeshStandardMaterial({color: 0x176755, roughness: .52}), 0, .35, 0, 2.1, .09, 1.6);
  box(alternate, dark, 0, .55, 0, .7, .3, .7);
  box(alternate, metal, 0, .73, 0, .52, .07, .52);
  for (const side of [-1, 1]) for (let index = 0; index < 12; index++) {
    box(alternate, metal, side * .46, .45, -.49 + index * .09, .21, .055, .035);
    box(alternate, metal, -.49 + index * .09, .45, side * .46, .035, .055, .21);
  }
  for (const x of [-.88, .88]) for (const z of [-.62, .62])
    cylinder(alternate, metal, x, .44, z, .08, .1, 12);
  for (let index = 0; index < 6; index++) {
    box(alternate, dark, -.78 + index * .3, .49, -.64, .18, .2, .18);
    cylinder(alternate, metal, -.78 + index * .3, .46, .65, .07, .1, 12);
  }
}
function buildMechanism() {
  box(alternate, dark, 0, .25, 0, 2, .25, 1.5);
  for (const x of [-.55, .55]) {
    const gear = cylinder(alternate, metal, x, .62, 0, .52, .18, 48);
    cylinder(alternate, blue, x, .75, 0, .22, .12, 24);
    for (let index = 0; index < 20; index++) {
      const angle = index * Math.PI / 10;
      const tooth = box(alternate, metal, x + .51 * Math.cos(angle), .62, .51 * Math.sin(angle), .12, .17, .12);
      tooth.rotation.y = -angle;
    }
    gear.castShadow = true;
  }
  for (const x of [-.83, .83]) for (const z of [-.55, .55])
    cylinder(alternate, metal, x, .4, z, .08, .1, 6);
}
function buildDisplay() {
  box(alternate, dark, 0, .24, 0, 2.25, .13, 1.5);
  const screen = group(alternate, 0, .33, -.62);
  screen.rotation.x = -.2;
  box(screen, metal, 0, .8, 0, 2.2, 1.6, .1);
  box(screen, dark, 0, .8, .065, 2.04, 1.43, .04);
  for (let index = 0; index < 5; index++)
    box(screen, glow, -.56 + index * .27, .55, .095, .12, .17 + index * .13, .025);
  for (let index = 0; index < 4; index++)
    box(screen, blue, .76, .47 + index * .25, .1, .24, .08, .03);
  for (let index = 0; index < 5; index++)
    box(alternate, metal, 0, .33, -.33 + index * .19, 1.7, .025, .08);
}
const extraModels = { quadruped: buildQuadruped, electronics: buildElectronics, mechanism: buildMechanism, display: buildDisplay };
const projects = [
  { title: 'Multi-robot control', type: 'ROS 2 / Python', description: 'Browser dashboard for rover control, camera feeds and telemetry.', repo: 'multi-robot-dashboard', model: 'rover' },
  { title: '17-DOF humanoid', type: 'MECHANICAL / SERVO', description: 'Competition-winning humanoid with custom linkages and servo motion.', repo: 'humanoid-pose-studio', model: 'humanoid' },
  { title: 'Sensor localization', type: 'EMBEDDED / SENSING', description: 'Three-sensor geometry and range-error visualization for a disaster-response concept.', repo: 'sensor-localization-lab', model: 'cloud' },
  { title: 'Robot arm simulator', type: 'KINEMATICS / 3D', description: 'Explore articulated joint motion with the interactive arm model above.', repo: 'humanoid-pose-studio', model: 'arm' }
];
const diagrams = [
  '<path d="M32 74h116l12-25H45z M47 49V30h85l15 19 M64 30V19h49v11"/><circle cx="58" cy="76" r="12"/><circle cx="133" cy="76" r="12"/><path d="M58 68v16m-8-8h16m67-8v16m-8-8h16 M112 19V8m-10 0h20"/>',
  '<rect x="79" y="7" width="25" height="18" rx="5"/><path d="M75 30h33l8 25-16 10H82L67 55z M69 34L48 48 37 69m74-35 24 14 10 21 M82 65l-9 20-5 12m32-32 9 20 7 12"/><circle cx="48" cy="48" r="5"/><circle cx="135" cy="48" r="5"/><circle cx="73" cy="85" r="5"/><circle cx="109" cy="85" r="5"/>',
  '<circle cx="92" cy="53" r="35" stroke-dasharray="3 4"/><circle cx="92" cy="53" r="19"/><path d="M35 84L92 15l53 69z M35 84l57-31 53 31 M92 15v38"/><circle cx="35" cy="84" r="6"/><circle cx="92" cy="15" r="6"/><circle cx="145" cy="84" r="6"/><circle cx="92" cy="53" r="5"/>',
  '<path d="M53 91h76l-7-11H60z M85 80l-7-27 13-8 11 26 M80 50l25-33 12 8-24 31 M113 19l18-6 5 10-19 5 M134 14l10-5m-7 14 11-3"/><circle cx="85" cy="52" r="8"/><circle cx="111" cy="23" r="8"/><circle cx="91" cy="74" r="7"/>'
];
const cards = document.querySelector('#cards');
function selectModel(model) {
  if (model !== 'arm' && viewMode !== 'solid') setView('solid');
  activeModel = model;
  arm.visible = model === 'arm'; alternate.visible = model !== 'arm';
  platform.visible = model === 'arm';
  clearAlternate();
  if (model === 'rover') buildRover();
  if (model === 'humanoid') buildHumanoid();
  if (model === 'cloud') buildCloud();
  if (extraModels[model]) extraModels[model]();
  document.querySelector('.scene-header span').textContent = 'MODEL / ' + ({arm:'001', rover:'002', humanoid:'003', cloud:'004', quadruped:'005', electronics:'006', mechanism:'007', display:'008'}[model]);
  const names = {
    arm: ['Base', 'Shoulder', 'Elbow', 'Wrist'],
    rover: ['Heading', 'Wheel spin', 'Sensor pan', 'Tilt'],
    humanoid: ['Heading', 'Left arm', 'Right arm', 'Leg pose'],
    cloud: ['Rotation', 'Scan tilt', 'Spread', 'Height']
  }[model] || ['Heading', 'Tilt', 'Roll', 'Pitch'];
  controls.forEach((control, index) => {
    control.input.parentElement.querySelector('span').textContent = names[index];
    control.value = model === 'arm' ? [25, -35, -52, 15][index] : 0;
  });
  updateJoints();
}
projects.forEach((project, index) => {
  const card = document.createElement('article');
  card.className = 'card';
  card.innerHTML = `<div class="card-top"><span>0${index + 1} / SYSTEM</span><b>↗</b></div><div class="card-art"><svg viewBox="0 0 184 106" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${diagrams[index]}</svg></div><small>${project.type}</small><h3>${project.title}</h3><p>${project.description}</p><div class="card-actions"><button>View in lab ↗</button><a href="https://github.com/arjun-chandroth/${project.repo}">GitHub ↗</a></div>`;
  card.querySelector('button').addEventListener('click', () => { selectModel(project.model); document.querySelector('#lab').scrollIntoView({ behavior: 'smooth' }); });
  cards.append(card);
});
const controls = [
  { name: 'Base', min: -180, max: 180, value: 25, apply: value => base.rotation.y = value },
  { name: 'Shoulder', min: -80, max: 80, value: -35, apply: value => shoulder.rotation.z = value },
  { name: 'Elbow', min: -120, max: 120, value: -52, apply: value => elbow.rotation.z = value },
  { name: 'Wrist', min: -90, max: 90, value: 15, apply: value => wrist.rotation.z = value }
];
let auto = false;
let separation = 0;
let targetSeparation = 0;
let viewMode = 'solid';
let cameraDestination = null;
const studioBackground = new THREE.Color(0x0a1323);
const blueprintMaterial = new THREE.MeshBasicMaterial({ color: 0x103d60 });
const drawingLines = new THREE.LineBasicMaterial({ color: 0x79d8ff, transparent: true, opacity: .85 });
const drawingParts = [];
arm.traverse(part => {
  if (!part.isMesh) return;
  drawingParts.push({ part, material: part.material });
});
for (const entry of drawingParts) {
  entry.edges = new THREE.LineSegments(new THREE.EdgesGeometry(entry.part.geometry, 28), drawingLines);
  entry.edges.visible = false;
  entry.part.add(entry.edges);
}
function setSeparation(value) {
  targetSeparation = value;
  const slider = document.querySelector('#explode');
  if (slider) slider.value = Math.round(value * 100);
}
function applySeparation(value) {
  separation = value;
  base.position.y = .27 + value * .12;
  shoulder.position.y = .65 + value * .22;
  elbow.position.y = 1.45 + value * .32;
  wrist.position.y = 1.18 + value * .32;
  arm.traverse(part => {
    if (part.userData.explodeOrigin !== undefined)
      part.position.z = part.userData.explodeOrigin + part.userData.explodeDirection * value * .42;
  });
}
function setView(mode) {
  viewMode = mode;
  if (activeModel !== 'arm') selectModel('arm');
  setSeparation(mode === 'exploded' ? .8 : 0);
  const blueprint = mode === 'blueprint';
  scene.background.set(blueprint ? 0x092b49 : studioBackground);
  scene.fog.color.copy(scene.background);
  floor.material.color.set(blueprint ? 0x092b49 : 0x0a1323);
  for (const entry of drawingParts) {
    entry.part.material = blueprint ? blueprintMaterial : entry.material;
    entry.edges.visible = blueprint;
  }
  document.body.classList.toggle('blueprint-mode', blueprint);
  for (const button of document.querySelectorAll('.view-tabs button'))
    button.setAttribute('aria-pressed', String(button.id === mode + '-view'));
}
if (document.querySelector('.view-controls')) {
  document.querySelector('#solid-view').addEventListener('click', () => setView('solid'));
  document.querySelector('#exploded-view').addEventListener('click', () => setView('exploded'));
  document.querySelector('#blueprint-view').addEventListener('click', () => setView('blueprint'));
  document.querySelector('#explode').addEventListener('input', event => {
    const amount = +event.target.value / 100;
    if (activeModel !== 'arm') selectModel('arm');
    if (viewMode === 'blueprint') setView('solid');
    setSeparation(amount);
  });
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'portfolio-scroll') return;
    if (!document.querySelector('#scroll-camera').checked || activeModel !== 'arm') return;
    const progress = Math.max(0, Math.min(1, Number(event.data.progress) || 0));
    cameraDestination = new THREE.Vector3(4.5 - progress * 4, 3.4 + progress * .6, 5.8 + progress * 1.4);
  });
  orbit.addEventListener('start', () => { cameraDestination = null; });
}
function updateJoints() {
  controls.forEach(control => {
    control.apply(control.value * Math.PI / 180);
    control.output.textContent = Math.round(control.value) + '°';
    control.input.value = control.value;
  });
  if (activeModel !== 'arm') {
    const [heading, second, third, fourth] = controls.map(control => control.value * Math.PI / 180);
    alternate.rotation.y = heading;
    alternate.rotation.z = activeModel === 'cloud' ? second * .5 : 0;
    alternate.rotation.x = activeModel === 'rover' ? fourth * .2 : 0;
    alternate.scale.set(activeModel === 'cloud' ? 1 + third * .2 : 1, activeModel === 'cloud' ? 1 + fourth * .2 : 1, 1);
    alternate.children.forEach(object => {
      if (object.userData.limb === 'left') object.rotation.z = -.2 + second * .6;
      if (object.userData.limb === 'right') object.rotation.z = .2 + third * .6;
      if (object.userData.limb === 'leftLeg') object.rotation.z = fourth * .3;
      if (object.userData.limb === 'rightLeg') object.rotation.z = -fourth * .3;
      if (object.userData.wheel) object.rotation.y = second;
    });
  } else {
    alternate.rotation.set(0, 0, 0);
    alternate.scale.set(1, 1, 1);
  }
}
controls.forEach(control => {
  const label = document.createElement('label');
  label.innerHTML = `<span>${control.name}</span><output></output><input type="range" min="${control.min}" max="${control.max}" value="${control.value}">`;
  control.input = label.querySelector('input'); control.output = label.querySelector('output');
  control.input.addEventListener('input', () => { auto = false; document.querySelector('#play').textContent = '▶ Auto motion'; control.value = +control.input.value; updateJoints(); });
  document.querySelector('#joints').append(label);
});
updateJoints();
if (document.body.classList.contains('embedded-lab')) {
  const requested = new URLSearchParams(location.search).get('model');
  if (['arm', 'rover', 'humanoid', 'cloud', ...Object.keys(extraModels)].includes(requested)) selectModel(requested);
  window.renderThumbnail = model => {
    selectModel(model);
    const thumbnailCamera = new THREE.PerspectiveCamera(36, 1.6, .1, 80);
    thumbnailCamera.position.set(4.6, 3.4, 5.8);
    thumbnailCamera.lookAt(0, model === 'arm' ? 1.55 : 1.2, 0);
    renderer.setSize(800, 500, false);
    renderer.render(scene, thumbnailCamera);
    const image = renderer.domElement.toDataURL('image/png');
    resize();
    return image;
  };
}
document.querySelector('#play').addEventListener('click', event => { auto = !auto; event.target.textContent = auto ? 'Ⅱ Pause motion' : '▶ Auto motion'; if (auto) selectModel('arm'); });
document.querySelector('#reset').addEventListener('click', () => {
  orbit.reset(); auto = false; document.querySelector('#play').textContent = '▶ Auto motion';
  selectModel('arm');
  if (document.querySelector('.view-controls')) setView('solid');
  cameraDestination = null;
});
function resize() {
  const width = container.clientWidth, height = container.clientHeight;
  if (!width || !height) return;
  camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height);
}
new ResizeObserver(resize).observe(container); resize();
renderer.setAnimationLoop(time => {
  if (Math.abs(separation - targetSeparation) > .0005)
    applySeparation(separation + (targetSeparation - separation) * .1);
  if (cameraDestination) {
    camera.position.lerp(cameraDestination, .055);
    if (camera.position.distanceTo(cameraDestination) < .01) cameraDestination = null;
  }
  if (auto) {
    const wave = time * .001;
    [Math.sin(wave * .8) * 75, -35 + Math.sin(wave) * 30, -52 + Math.cos(wave * 1.2) * 38, Math.sin(wave * 1.5) * 38].forEach((value, index) => controls[index].value = value);
    updateJoints();
  }
  orbit.update(); renderer.render(scene, camera);
});
