import * as THREE from 'three';
import * as B from './base.js';
import { material } from './render.js';
import { imagem } from './carrega.js';
const { ITEM_DEFS } = B;

function posValida(x, z, list) {
  if (x < B.CERCA.x0 + 2 || x > B.CERCA.x1 - 2 || z < B.CERCA.z0 + 2 || z > B.CERCA.z1 - 2) return false;
  if (B.noLago(x, z, 2) || B.naCasa(x, z) || B.terreno(x, z)) return false;
  if (list.some(item => Math.hypot(x - item.x, z - item.z) < 9)) return false;
  let livre = true;
  B.perto(x, z, 2.5, a => { if (Math.hypot(x - a.x, z - a.z) < a.r + 1.3) livre = false; });
  return livre && B.normal(x, z)[1] > 0.85;
}

function createItemMesh(def, mats) {
  const g = new THREE.Group();
  const main = new THREE.Group();
  main.position.y = 0.35;
  g.add(main);
  const add = (geo, mat, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    main.add(mesh);
    return mesh;
  };
  switch (def.shape) {
    case 'key': {
      const ring = add(new THREE.TorusGeometry(0.085, 0.023, 10, 24), mats.key, -0.12);
      ring.rotation.x = Math.PI / 2;
      add(new THREE.BoxGeometry(0.25, 0.035, 0.035), mats.key, 0.04);
      add(new THREE.BoxGeometry(0.035, 0.035, 0.075), mats.key, 0.11, 0, 0.04);
      add(new THREE.BoxGeometry(0.035, 0.035, 0.06), mats.key, 0.16, 0, 0.032);
      break;
    }
    case 'disc': {
      add(new THREE.CylinderGeometry(0.22, 0.22, 0.065, 32), mats.brass);
      const face = add(new THREE.CircleGeometry(0.205, 32), mats.disc, 0, 0.034);
      face.rotation.x = -Math.PI / 2;
      break;
    }
    case 'book':
      add(new THREE.BoxGeometry(0.35, 0.045, 0.43), mats.pages);
      add(new THREE.BoxGeometry(0.36, 0.012, 0.44), mats.cover, 0, -0.029);
      add(new THREE.BoxGeometry(0.36, 0.012, 0.44), mats.book, 0, 0.029);
      break;
    case 'photo': {
      const photo = add(new THREE.BoxGeometry(0.34, 0.008, 0.42), mats.photo);
      photo.rotation.x = -0.14;
      break;
    }
    case 'radio':
      add(new THREE.BoxGeometry(0.32, 0.42, 0.16), mats.radio);
      add(new THREE.CylinderGeometry(0.008, 0.008, 0.27, 8), mats.metal, 0.105, 0.33);
      break;
    case 'battery':
      add(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 24), mats.battery);
      add(new THREE.CylinderGeometry(0.105, 0.105, 0.014, 24), mats.metal, 0, -0.187);
      add(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 24), mats.metal, 0, 0.193);
      break;
    case 'locket': {
      const body = add(new THREE.CylinderGeometry(0.16, 0.16, 0.035, 32), mats.metal);
      body.scale.z = 1.25;
      const face = add(new THREE.CircleGeometry(0.15, 32), mats.locket, 0, 0.019);
      face.rotation.x = -Math.PI / 2;
      face.scale.y = 1.25;
      const ring = add(new THREE.TorusGeometry(0.035, 0.009, 8, 20), mats.metal, 0, 0, -0.23);
      ring.rotation.x = Math.PI / 2;
      break;
    }
    default:
      add(new THREE.BoxGeometry(0.2, 0.2, 0.2), mats.metal);
  }
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.28, 12), mats.stump);
  stump.position.y = 0.14;
  stump.castShadow = true;
  stump.receiveShadow = true;
  g.add(stump);
  return { group: g, mesh: main };
}

export async function createItens(scene, brilho) {
  const names = ['tex/jolcham_oak_bark_01_cor', 'tex/jolcham_oak_bark_01_nor', 'tex/jolcham_oak_bark_01_rug',
    'casa/rusty_metal_02_cor', 'casa/rusty_metal_02_nor', 'casa/rusty_metal_02_rug',
    'itens/bussola', 'itens/diario', 'itens/foto', 'itens/radio', 'itens/pilhas', 'itens/medalhao'];
  const textures = await Promise.all(names.map((name, i) => imagem('a/' + name + '.webp', ![1, 2, 4, 5].includes(i))));
  const [bark, barkN, barkR, rust, rustN, rustR, disc, book, photo, radio, battery, locket] = textures;
  const mats = {
    stump: material({ mapa: bark, norm: barkN, rugo: barkR, rug: 0.92 }),
    key: material({ mapa: rust, norm: rustN, rugo: rustR, rug: 0.45 }),
    disc: material({ mapa: disc, rug: 0.25 }), book: material({ mapa: book, rug: 0.78 }),
    photo: material({ mapa: photo, rug: 0.42, lados: 1 }), radio: material({ mapa: radio, rug: 0.48 }),
    battery: material({ mapa: battery, rug: 0.35 }), locket: material({ mapa: locket, rug: 0.22 }),
    brass: material({ tinta: [0.48, 0.34, 0.14], rug: 0.3 }),
    metal: material({ tinta: [0.45, 0.44, 0.4], rug: 0.35 }),
    pages: material({ tinta: [0.72, 0.65, 0.48], rug: 0.9 }),
    cover: material({ tinta: [0.23, 0.17, 0.1], rug: 0.78 }),
  };
  const root = new THREE.Group();
  scene.add(root);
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
      const built = createItemMesh(def, mats);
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