/* =====================================================================
   3D resort explorer. Uses the locally vendored Three.js r185 addons.
   The named GLB and HDRI are optional; the procedural resort and sky are
   the working fallback until those assets are supplied.
   ===================================================================== */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

const COL = { villa: 0xc98a4b, exec: 0x7fa6c9, sup: 0xb59ad6, dbl: 0xe3c36f };
const FLOOR_H = 3.2, ROOM_H = 2.25;
const DOT = { free: 0x6fdc9c, booked: 0x8a93a6, unknown: 0x4b5565, pending: 0xe3c36f };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const vec = a => new THREE.Vector3(a[0], a[1], a[2]);

function makeSkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#27466e');
  gradient.addColorStop(0.58, '#9bb7ce');
  gradient.addColorStop(1, '#e3d8c3');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createResort(container, cfg) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.className = 'resort-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const skyTexture = makeSkyTexture();
  scene.background = skyTexture;
  scene.fog = new THREE.Fog(0x9bb7ce, 150, 320);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 700);
  scene.add(new THREE.HemisphereLight(0xe5f0ff, 0x354a30, 1.4));
  const sun = new THREE.DirectionalLight(0xffe6c1, 1.8);
  sun.position.set(40, 70, 30);
  scene.add(sun);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !cfg.RM;
  controls.dampingFactor = 0.08;
  controls.minDistance = 9;
  controls.maxDistance = 190;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(0, 4, 0);

  const mat = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...options });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), mat(0x52744a));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  scene.add(ground);
  // Fictional landscaped grounds: a path, reflecting pool and mixed tree line.
  const path = new THREE.Mesh(new THREE.PlaneGeometry(7, 58), mat(0xb9ad91));
  path.rotation.x = -Math.PI / 2; path.position.set(0, 0.02, 20); scene.add(path);
  const poolEdge = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.25, 8.2), mat(0xd6c9b2));
  poolEdge.position.set(20, 0.02, -2); scene.add(poolEdge);
  const pool = new THREE.Mesh(new THREE.BoxGeometry(12, 0.32, 7), mat(0x3b9caa, { roughness: 0.2, metalness: 0.12 }));
  pool.position.set(20, 0.18, -2); scene.add(pool);
  const trunkMat = mat(0x70513a), leafMats = [mat(0x355c43), mat(0x416c4c), mat(0x527b55)];
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 2.6, 7), crownGeo = new THREE.IcosahedronGeometry(1.35, 1);
  const treeSpots = [[-30,-24],[-24,-34],[-34,-8],[-27,10],[-24,29],[-18,54],[28,-30],[34,-18],[31,12],[27,28],[38,47],[22,58],[-48,-15],[-46,8],[-42,36],[48,-4],[47,20],[44,40],[-12,-37],[12,-39],[-12,58],[12,62],[-38,60],[39,62]];
  treeSpots.forEach(([x,z], i) => {
    const tree = new THREE.Group(), trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1.3; tree.add(trunk);
    const crown = new THREE.Mesh(crownGeo, leafMats[i % leafMats.length]);
    crown.position.y = 3.1; crown.scale.set(1, 1.28, 1); tree.add(crown);
    tree.position.set(x, 0, z); tree.rotation.y = i * 0.73; scene.add(tree);
  });
  for (let i = -26; i <= 26; i++) {
    const row = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 150), mat(i % 2 ? 0x668954 : 0x5b7f4b));
    row.position.set(i * 3.6, 0.08, 40);
    scene.add(row);
  }
  const hillMat = mat(0x496b4d);
  [[-80, -8, -100, 60, 30, 46], [10, -6, -130, 80, 36, 50], [95, -10, -80, 66, 30, 44], [-140, -12, -20, 70, 34, 50]]
    .forEach(([x, y, z, sx, sy, sz]) => {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), hillMat);
      hill.position.set(x, y, z);
      hill.scale.set(sx, sy, sz);
      scene.add(hill);
    });

  const placeholder = new THREE.Group();
  placeholder.name = 'ProceduralPlaceholder';
  scene.add(placeholder);
  const roomByKey = new Map((cfg.rooms || []).map(r => [r.key, r]));
  const roomNodes = new Map();
  const unitList = [];

  cfg.buildings.forEach(def => {
    const node = new THREE.Group();
    node.name = def.node;
    node.position.set(def.x, def.kind === 'level' ? (def.level - 1) * FLOOR_H : 0, def.z);
    node.userData = { kind: 'building', id: def.id, name: def.name, floors: 1 };
    placeholder.add(node);
    const height = def.kind === 'level' ? FLOOR_H : 3;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(def.w, height, def.d),
      mat(def.color || 0xd9cbb0, { transparent: true, opacity: 0.96 })
    );
    body.position.y = height / 2;
    node.add(body);
    const slotWidth = def.w / def.floors[0].length;
    const windowMat = mat(0x9bc8d2, { roughness: 0.22, metalness: 0.15, emissive: 0x172b31 });
    def.floors[0].forEach((_, j) => {
      const x = -def.w / 2 + slotWidth * (j + 0.5);
      const windowPanel = new THREE.Mesh(new THREE.BoxGeometry(Math.max(1, slotWidth * 0.42), 1.05, 0.12), windowMat);
      windowPanel.position.set(x, height * 0.57, -def.d / 2 - 0.04); node.add(windowPanel);
      const balcony = new THREE.Mesh(new THREE.BoxGeometry(slotWidth * 0.8, 0.12, 1.1), mat(0x83735e));
      balcony.position.set(x, 0.25, -def.d / 2 - 0.58); node.add(balcony);
    });
    const edge = new THREE.LineSegments(
      new THREE.EdgesGeometry(body.geometry),
      new THREE.LineBasicMaterial({ color: 0x263244, transparent: true, opacity: 0.65 })
    );
    edge.position.copy(body.position);
    node.add(edge);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(def.w + 0.6, 0.35, def.d + 0.6), mat(0x574331));
    roof.position.y = height + 0.18;
    node.add(roof);

    const unitRooms = [];
    def.floors.forEach((slots, f) => {
      const slotWidth = def.w / slots.length;
      slots.forEach((type, j) => {
        const no = def.roomNos[f][j];
        const room = roomByKey.get(`${def.id}:${f}:${j}`);
        const roomNode = new THREE.Group();
        roomNode.name = room ? room.node : 'Room_' + no;
        roomNode.userData = { resortRoom: true, room };
        roomNode.visible = false;
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(1.2, slotWidth * 0.76), ROOM_H, def.d * 0.72),
          mat(COL[type] || 0xffffff, { emissive: 0x111111 })
        );
        box.position.y = ROOM_H / 2 + 0.25;
        roomNode.add(box);
        if (room) {
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.25, 12, 8),
            mat(DOT.pending, { emissive: 0x111111 })
          );
          dot.position.set(0, ROOM_H / 2 + 0.63, 0);
          box.add(dot);
          room.dot = dot;
          roomNodes.set(room.key, roomNode);
          unitRooms.push(roomNode);
        }
        node.add(roomNode);
        roomNode.position.x = -def.w / 2 + slotWidth * (j + 0.5);
      });
    });
    const materials = prepareMaterials(node);
    unitList.push({ def, node, materials, roomNodes: unitRooms, basePosition: node.position.clone() });
  });

  const placeholderRooms = [...roomNodes.entries()];
  const models = new Map(unitList.map(unit => [unit.def.id, unit]));
  const preset = cfg.views[0];
  camera.position.copy(vec(preset.position));
  controls.target.copy(vec(preset.target));
  controls.update();

  let focusId = null, activeViewId = cfg.views[0].id, hovered = null, exploded = false, loadedModel = null, hdrTexture = null, pmrem = null;
  let activeUnits = unitList;
  let cameraGoal = null;

  function prepareMaterials(root) {
    const materials = [];
    root.traverse(object => {
      if (!object.isMesh || !object.material) return;
      const cloned = (Array.isArray(object.material) ? object.material : [object.material]).map(source => {
        const material = source.clone();
        material.userData.baseOpacity = material.opacity;
        material.userData.baseTransparent = material.transparent;
        material.userData.baseDepthWrite = material.depthWrite;
        material.userData.baseEmissive = material.emissive ? material.emissive.clone() : null;
        materials.push(material);
        return material;
      });
      object.material = Array.isArray(object.material) ? cloned : cloned[0];
    });
    return materials;
  }

  function restoreHighlight(target) {
    if (!target) return;
    target.traverse(object => {
      if (!object.isMesh || !object.material) return;
      (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => {
        if (material.emissive && material.userData.baseEmissive) material.emissive.copy(material.userData.baseEmissive);
      });
    });
  }

  function highlight(target) {
    if (!target) return;
    target.traverse(object => {
      if (!object.isMesh || !object.material) return;
      (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => {
        if (material.emissive) material.emissive.copy(material.userData.baseEmissive || new THREE.Color()).add(new THREE.Color(0x332711));
      });
    });
  }

  function applyUnitOpacity(unit, opacity) {
    unit.materials.forEach(material => {
      material.transparent = opacity < 0.999 || material.userData.baseTransparent;
      material.opacity = opacity * material.userData.baseOpacity;
      material.depthWrite = opacity < 0.999 ? false : material.userData.baseDepthWrite;
      material.needsUpdate = true;
    });
  }

  function setHover(target) {
    if (target === hovered || (target && hovered && target.node === hovered.node)) return;
    restoreHighlight(hovered && hovered.node ? hovered.node : hovered);
    hovered = target;
    highlight(hovered && hovered.node ? hovered.node : hovered);
    if (!cfg.onHover) return;
    if (!hovered) return cfg.onHover(null);
    cfg.onHover(hovered.room ? {
      ...hovered.room,
      kind: 'room',
      title: `Room ${hovered.room.no} · ${cfg.typeName(hovered.room.type)}`,
      status: hovered.room.status || 'pending'
    } : hovered.def ? {
      kind: 'building',
      id: hovered.def.id,
      name: hovered.def.name,
      floors: 1
    } : null);
  }

  function refresh() {
    activeUnits.forEach(unit => {
      applyUnitOpacity(unit, focusId && unit.def.id !== focusId ? 0.16 : (focusId ? 0.3 : 1));
      unit.node.visible = true;
      unit.roomNodes.forEach(roomNode => { roomNode.visible = focusId === unit.def.id; });
    });
  }

  function cameraMove(position, target) {
    cameraGoal = { position: position.clone(), target: target.clone() };
    if (cfg.RM) {
      camera.position.copy(cameraGoal.position);
      controls.target.copy(cameraGoal.target);
      controls.update();
      cameraGoal = null;
      return;
    }
    controls.enabled = false;
  }

  function setView(id) {
    const view = cfg.views.find(v => v.id === id);
    if (!view) return;
    focusId = null;
    activeViewId = id;
    refresh();
    cameraMove(vec(view.position), vec(view.target));
  }

  function focus(id) {
    focusId = id || null;
    if (focusId) activeViewId = null;
    refresh();
    if (!focusId) {
      setView(cfg.views[0].id);
      return;
    }
    const unit = models.get(focusId);
    if (!unit) return;
    const bounds = new THREE.Box3().setFromObject(unit.node);
    const center = bounds.isEmpty() ? unit.node.getWorldPosition(new THREE.Vector3()) : bounds.getCenter(new THREE.Vector3());
    const size = bounds.isEmpty() ? new THREE.Vector3(8, 4, 6) : bounds.getSize(new THREE.Vector3());
    const direction = vec(cfg.views[0].position).sub(vec(cfg.views[0].target)).normalize();
    const distance = Math.max(size.x, size.y, size.z) * 2.7 + 7;
    cameraMove(center.clone().addScaledVector(direction, distance), center);
  }

  function applyExplosion() {
    activeUnits.forEach(unit => {
      unit.node.position.copy(unit.basePosition);
      if (exploded && unit.def.kind === 'level' && unit.def.level > 1) unit.node.position.y += (unit.def.level - 1) * (cfg.explodeDistance || 3.2);
    });
  }

  function setExploded(value) {
    exploded = !!value;
    applyExplosion();
    if (focusId) focus(focusId);
  }

  async function loadOptionalModel() {
    if (!cfg.modelEnabled || !cfg.modelFile) return;
    const response = await fetch(cfg.modelFile, { method: 'HEAD', cache: 'no-store' });
    if (!response.ok) return;
    const draco = new DRACOLoader();
    draco.setDecoderPath(new URL(cfg.dracoDecoderPath, location.href).href);
    const loader = new GLTFLoader().setDRACOLoader(draco);
    try {
      const gltf = await loader.loadAsync(cfg.modelFile);
      const root = gltf.scene;
      const modelUnits = cfg.buildings.map(def => {
        const node = root.getObjectByName(def.node);
        if (!node) throw new Error(`Missing model node ${def.node}`);
        const roomNodesInUnit = [];
        def.floors.forEach((slots, f) => slots.forEach((_, j) => {
          const room = roomByKey.get(`${def.id}:${f}:${j}`);
          const roomNode = room && node.getObjectByName(room.node);
          if (!roomNode) throw new Error(`Missing ${room ? room.node : 'room'} under ${def.node}`);
          roomNode.visible = false;
          roomNode.userData.resortRoom = true;
          roomNode.userData.room = room;
          roomNodes.set(room.key, roomNode);
          roomNodesInUnit.push(roomNode);
        }));
        node.userData = { ...node.userData, kind: 'building', id: def.id, name: def.name, floors: 1 };
        return { def, node, materials: prepareMaterials(node), basePosition: node.position.clone(), roomNodes: roomNodesInUnit };
      });
      root.name = 'WesternValleyResort';
      scene.add(root);
      placeholder.visible = false;
      loadedModel = root;
      activeUnits = modelUnits;
      modelUnits.forEach(unit => models.set(unit.def.id, unit));
      applyExplosion();
      refresh();
      if (focusId) focus(focusId);
    } catch (error) {
      cfg.onError && cfg.onError(`Could not load ${cfg.modelFile}: ${error.message}`);
    } finally {
      draco.dispose();
    }
  }

  async function loadOptionalHdri() {
    if (!cfg.hdriEnabled || !cfg.hdriFile) return;
    const response = await fetch(cfg.hdriFile, { method: 'HEAD', cache: 'no-store' });
    if (!response.ok) return;
    try {
      hdrTexture = await new HDRLoader().loadAsync(cfg.hdriFile);
      hdrTexture.mapping = THREE.EquirectangularReflectionMapping;
      pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromEquirectangular(hdrTexture).texture;
      scene.background = hdrTexture;
    } catch (error) {
      cfg.onError && cfg.onError(`Could not load ${cfg.hdriFile}: ${error.message}`);
    }
  }

  Promise.all([loadOptionalModel(), loadOptionalHdri()]).catch(error => {
    cfg.onError && cfg.onError(`Could not initialize optional resort assets: ${error.message}`);
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const targets = [];
    activeUnits.forEach(unit => {
      targets.push(unit.node);
      if (focusId === unit.def.id) targets.push(...unit.roomNodes);
    });
    const hits = raycaster.intersectObjects(targets, true);
    let buildingHit = null;
    for (const hit of hits) {
      let node = hit.object;
      while (node && node !== scene) {
        if (node.userData.resortRoom && node.userData.room && node.userData.room.building === focusId) {
          return { node, room: node.userData.room };
        }
        const unit = activeUnits.find(item => item.node === node);
        if (unit) buildingHit = buildingHit || unit;
        node = node.parent;
      }
    }
    return buildingHit;
  }

  let pointerStart = null, dragged = false;
  canvas.addEventListener('pointerdown', event => {
    pointerStart = { x: event.clientX, y: event.clientY };
    dragged = false;
  });
  canvas.addEventListener('pointermove', event => {
    if (pointerStart && event.buttons) {
      if (Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 6) dragged = true;
      return;
    }
    setHover(pick(event));
  });
  canvas.addEventListener('pointerup', event => {
    if (pointerStart && !dragged) {
      const target = pick(event);
      if (target && target.room) cfg.onSelect && cfg.onSelect(target.room);
      else if (target && target.def) cfg.onFocus && cfg.onFocus(target.def.id);
    }
    pointerStart = null;
  });
  canvas.addEventListener('pointercancel', () => { pointerStart = null; });
  canvas.addEventListener('pointerleave', () => setHover(null));

  let raf = 0, running = false, lastFrame = 0;
  function size() {
    const width = container.clientWidth || 1, height = container.clientHeight || 1;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(() => { if (running) size(); });
  resizeObserver.observe(container);
  function loop(now) {
    if (!running) return;
    const delta = Math.min(0.05, lastFrame ? (now - lastFrame) / 1000 : 0.016);
    lastFrame = now;
    if (cameraGoal) {
      const k = cfg.RM ? 1 : 1 - Math.exp(-delta * 5.5);
      camera.position.lerp(cameraGoal.position, k);
      controls.target.lerp(cameraGoal.target, k);
      if (camera.position.distanceTo(cameraGoal.position) < 0.03 && controls.target.distanceTo(cameraGoal.target) < 0.03) {
        camera.position.copy(cameraGoal.position);
        controls.target.copy(cameraGoal.target);
        cameraGoal = null;
        controls.enabled = true;
      }
    }
    controls.update();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  function show() {
    if (running) return;
    running = true;
    lastFrame = 0;
    size();
    loop(performance.now());
  }
  function hide() {
    running = false;
    cancelAnimationFrame(raf);
    setHover(null);
  }

  function setStatus(map) {
    (cfg.rooms || []).forEach(room => {
      room.status = map && map[room.no] || 'pending';
      const placeholderRoom = placeholderRooms.find(([key]) => key === room.key);
      if (placeholderRoom && room.dot) room.dot.material.color.setHex(DOT[room.status] || DOT.pending);
    });
    if (hovered && hovered.room && cfg.onHover) cfg.onHover({ ...hovered.room, kind: 'room', status: hovered.room.status });
  }
  function screenOf(key) {
    const unit = models.get(key);
    const room = roomNodes.get(key);
    const node = room || (unit && unit.node);
    if (!node) return null;
    camera.updateMatrixWorld();
    const bounds = new THREE.Box3().setFromObject(node);
    const center = bounds.isEmpty() ? node.getWorldPosition(new THREE.Vector3()) : bounds.getCenter(new THREE.Vector3());
    const point = center.project(camera);
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left + (point.x + 1) / 2 * rect.width, y: rect.top + (1 - point.y) / 2 * rect.height };
  }

  refresh();
  return {
    show, hide, focus, setView, setExploded, setStatus, screenOf,
    rooms: cfg.rooms,
    buildings: cfg.buildings,
    dispose() {
      hide();
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      skyTexture.dispose();
      hdrTexture && hdrTexture.dispose();
      pmrem && pmrem.dispose();
      loadedModel && scene.remove(loadedModel);
      canvas.remove();
    },
    get focusId() { return focusId; },
    get exploded() { return exploded; },
    get viewId() { return activeViewId; },
    get modelLoaded() { return !!loadedModel; }
  };
}
