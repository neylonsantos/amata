import * as THREE from 'three';
import * as B from './base.js';
import { material } from './render.js';
const { ITEM_DEFS } = B;

function posValida(x, z, list) {
  if (x < B.CERCA.x0 + 2 || x > B.CERCA.x1 - 2 || z < B.CERCA.z0 + 2 || z > B.CERCA.z1 - 2) return false;
  if (B.noLago(x, z, 2) || B.naCasa(x, z) || B.terreno(x, z)) return false;
  if (list.some(item => Math.hypot(x - item.x, z - item.z) < 9)) return false;
  let livre = true;
  B.perto(x, z, 2.5, a => { if (Math.hypot(x - a.x, z - a.z) < a.r + 1.3) livre = false; });
  return livre && B.normal(x, z)[1] > 0.85;
}

function createItemMesh(def, stumpMat) {
  const g = new THREE.Group();
  const color = new THREE.Color(def.color);
  const mat = material({ tinta: [color.r, color.g, color.b], rug: 0.30 });
  let main;
  switch (def.shape) {
    case 'disc':
      main = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 16), mat);
      main.rotation.x = Math.PI / 2;
      break;
    case 'locket':
      main = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 10, 20), mat);
      main.rotation.x = Math.PI / 2;
      break;
    case 'book':
      main = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.44), mat);
      break;
    case 'photo':
      main = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.42), mat);
      break;
    case 'radio':
      main = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.16), mat);
      break;
    case 'battery':
      main = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 12), mat);
      break;
    case 'key':
      main = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 14), mat);
      {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.06), mat);
        blade.position.set(0.14, -0.08, 0);
        g.add(blade);
      }
      break;
    default:
      main = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), mat);
  }
  main.position.y = 0.35;
  g.add(main);

  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.28, 8), stumpMat);
  stump.position.y = 0.14;
  stump.castShadow = true;
  stump.receiveShadow = true;
  g.add(stump);

  return { group: g, mesh: main };
}

export function createItens(scene, brilho) {
  const root = new THREE.Group();
  scene.add(root);

  const stumpColor = new THREE.Color(0x3d2e22);
  const stumpMat = material({ tinta: [stumpColor.r, stumpColor.g, stumpColor.b], rug: 0.92 });
  let list = [];
  let Rand = B.sorte(4401);

  function spawn() {
    while (root.children.length) root.remove(root.children[0]);
    list = [];
    for (let i = 0; i < ITEM_DEFS.length; i++) {
      const def = ITEM_DEFS[i];
      let x, z;
      for (let attempt = 0; attempt < 300; attempt++) {
        const tz = B.clamp(-23 + i * 19 + (Rand() - 0.5) * 16, B.CERCA.z0 + 2, B.CERCA.z1 - 2);
        const tx = B.trilha(tz) + (Rand() < 0.5 ? -1 : 1) * (2.5 + Rand() * 5);
        if (posValida(tx, tz, list)) { x = tx; z = tz; break; }
      }
      if (x == null) {
        for (let tz = B.CERCA.z0 + 3; tz <= B.CERCA.z1 - 3 && x == null; tz += 3) {
          for (let tx = B.CERCA.x0 + 3; tx <= B.CERCA.x1 - 3; tx += 3) {
            if (posValida(tx, tz, list)) { x = tx; z = tz; break; }
          }
        }
      }
      if (x == null) throw new Error('Não há posição livre para todos os itens');
      const y = B.altura(x, z);
      const built = createItemMesh(def, stumpMat);
      built.group.position.set(x, y, z);
      root.add(built.group);

      list.push({
        ...def,
        x,
        y,
        z,
        found: false,
        phase: Rand() * Math.PI * 2,
        group: built.group,
        mesh: built.mesh,
      });
    }
  }

  function reset() {
    Rand = B.sorte(4401);
    spawn();
  }

  function update(dt, nowSec) {
    for (const it of list) {
      if (it.found) continue;
      const bob = Math.sin(nowSec * 1.6 + it.phase) * 0.04;
      it.mesh.position.y = 0.35 + bob;
      it.mesh.rotation.y += dt * 0.45;
    }
  }

  function getNear(x, z, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const it of list) {
      if (it.found) continue;
      const d = Math.hypot(x - it.x, z - it.z);
      if (d < bestD) {
        bestD = d;
        best = it;
      }
    }
    return best;
  }

  function collect(item) {
    if (!item || item.found) return false;
    item.found = true;
    item.group.visible = false;
    return true;
  }

  spawn();

  return { list, reset, update, getNear, collect };
}