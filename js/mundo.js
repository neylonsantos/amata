// L2 — terreno PBR, floresta, lago planar, HDRI, god rays, moitas e estalos
import * as THREE from 'three';
import {
  POND, CABANA, START, POSTE, getHeight, fbm2D, seedRand, addObstacle,
} from './config.js';

const TEX = 'a/tex';
const areaCabana = (x, z) => Math.abs(x - CABANA.x) < 3.6 && Math.abs(z - CABANA.z) < 4.5;

async function loadTex(url, srgb = false) {
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

async function loadPbr(base, rep = 4) {
  const [map, normalMap, roughnessMap] = await Promise.all([
    loadTex(`${TEX}/${base}_cor.webp`, true),
    loadTex(`${TEX}/${base}_nor.webp`),
    loadTex(`${TEX}/${base}_rug.webp`),
  ]);
  for (const t of [map, normalMap, roughnessMap]) t.repeat.set(rep, rep);
  return { map, normalMap, roughnessMap };
}

function addUv2(geo) {
  if (!geo.attributes.uv2) geo.setAttribute('uv2', geo.attributes.uv);
  return geo;
}

function mergeGeos(geos) {
  let tv = 0;
  let ti = 0;
  for (const g of geos) {
    tv += g.attributes.position.count;
    ti += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(tv * 3);
  const norm = new Float32Array(tv * 3);
  const uv = new Float32Array(tv * 2);
  const uv2 = new Float32Array(tv * 2);
  const col = new Float32Array(tv * 3);
  const idx = new Uint32Array(ti);
  let vo = 0;
  let io = 0;
  for (const g of geos) {
    const vc = g.attributes.position.count;
    pos.set(g.attributes.position.array, vo * 3);
    norm.set(g.attributes.normal.array, vo * 3);
    if (g.attributes.uv) {
      uv.set(g.attributes.uv.array, vo * 2);
      uv2.set(g.attributes.uv2 ? g.attributes.uv2.array : g.attributes.uv.array, vo * 2);
    }
    if (g.attributes.color) col.set(g.attributes.color.array, vo * 3);
    else col.fill(1, vo * 3, (vo + vc) * 3);
    if (g.index) {
      for (let k = 0; k < g.index.array.length; k++) idx[io + k] = g.index.array[k] + vo;
      io += g.index.array.length;
    } else for (let k = 0; k < vc; k++) idx[io++] = vo + k;
    vo += vc;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('uv2', new THREE.BufferAttribute(uv2, 2));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

function branchTube(points, r0, r1, segs, flare) {
  const rings = points.length;
  const pos = [];
  const uv = [];
  const col = [];
  const idx = [];
  const up = new THREE.Vector3(0, 1, 0);
  const tan = new THREE.Vector3();
  const right = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  for (let r = 0; r < rings; r++) {
    const t = r / (rings - 1);
    const p = points[r];
    if (r < rings - 1) tan.subVectors(points[r + 1], p).normalize();
    else tan.subVectors(p, points[r - 1]).normalize();
    if (Math.abs(tan.dot(up)) > 0.96) right.set(1, 0, 0).cross(tan).normalize();
    else right.crossVectors(tan, up).normalize();
    fwd.crossVectors(right, tan).normalize();
    const rad = r0 * (1 - t) + r1 * t;
    const ao = 0.35 + 0.6 * Math.pow(t, 0.7);
    for (let s = 0; s <= segs; s++) {
      const a = (s / segs) * Math.PI * 2;
      let rr = rad;
      if (flare && t < 0.22) {
        const fk = 1 - t / 0.22;
        rr *= 1 + fk * fk * (0.45 + 0.35 * Math.sin(a * 5));
      }
      const cx = Math.cos(a) * rr;
      const cz = Math.sin(a) * rr;
      pos.push(
        p.x + right.x * cx + fwd.x * cz,
        p.y + right.y * cx + fwd.y * cz,
        p.z + right.z * cx + fwd.z * cz,
      );
      uv.push(s / segs, t * 3.5);
      col.push(ao, ao, ao);
    }
  }
  const st = segs + 1;
  for (let r = 0; r < rings - 1; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * st + s;
      const b = a + st;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('uv2', new THREE.Float32BufferAttribute(uv.slice(), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildTreeVariant(seed, leafCard) {
  const R = seedRand(seed);
  const wood = [];
  const leaf = [];
  const h = 7.4 + R() * 2.2;
  const leanX = (R() - 0.5) * 0.9;
  const leanZ = (R() - 0.5) * 0.9;
  const trunk = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    trunk.push(new THREE.Vector3(
      leanX * t * t + Math.sin(t * 4.2 + seed) * 0.16 * t,
      t * h,
      leanZ * t * t + Math.cos(t * 3.7 + seed) * 0.16 * t,
    ));
  }
  wood.push(branchTube(trunk, 0.34, 0.06, 9, true));
  const card = new THREE.PlaneGeometry(2.15, 2.15);
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const E = new THREE.Euler();
  const S = new THREE.Vector3();
  const leaves = (center, rad, n, ao) => {
    for (let c = 0; c < n; c++) {
      const g = card.clone();
      const cols = new Float32Array(g.attributes.position.count * 3);
      const sh = ao * (0.72 + R() * 0.38);
      cols.fill(sh);
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      const off = new THREE.Vector3(
        (R() - 0.5) * rad * 2,
        (R() - 0.35) * rad * 1.4,
        (R() - 0.5) * rad * 2,
      ).add(center);
      E.set((R() - 0.5) * 1.2, R() * Math.PI * 2, (R() - 0.5) * 1.2);
      Q.setFromEuler(E);
      S.setScalar(0.72 + R() * 0.65);
      M.compose(off, Q, S);
      g.applyMatrix4(M);
      leaf.push(g);
    }
  };
  for (let b = 0; b < 7; b++) {
    const bt = 0.38 + (b / 7) * 0.54;
    const idx = Math.min(trunk.length - 1, Math.floor(bt * (trunk.length - 1)));
    const origin = trunk[idx].clone();
    const ang = b * 2.39996 + R() * 0.4;
    const bl = (1.6 + (1 - bt) * 1.8) * (0.85 + R() * 0.35);
    const dx = Math.cos(ang);
    const dz = Math.sin(ang);
    const bPts = [];
    for (let k = 0; k < 5; k++) {
      const f = k / 4;
      bPts.push(new THREE.Vector3(
        origin.x + dx * bl * f,
        origin.y + (0.35 + f * 0.75) * f * 1.15 - f * f * 0.22,
        origin.z + dz * bl * f,
      ));
    }
    wood.push(branchTube(bPts, 0.14 * (1 - bt * 0.5), 0.025, 6, false));
    leaves(bPts[3], 1.05, 4, 0.65 + bt * 0.35);
    leaves(bPts[4], 1.2, 5, 0.75 + bt * 0.3);
  }
  leaves(trunk[trunk.length - 1], 1.35, 7, 1);
  card.dispose();
  return { woodGeo: mergeGeos(wood), leafGeo: mergeGeos(leaf) };
}

function hash2D(ix, iy, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1274126177);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function periodicNoise2D(u, v, fx, fy, seed) {
  const x0 = Math.floor(u * fx);
  const y0 = Math.floor(v * fy);
  const ux = u * fx - x0;
  const uy = v * fy - y0;
  const a = hash2D(x0, y0, seed);
  const b = hash2D(x0 + 1, y0, seed);
  const c = hash2D(x0, y0 + 1, seed);
  const d = hash2D(x0 + 1, y0 + 1, seed);
  return (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy;
}

function periodicFbm(u, v, fx, fy, seed, oct) {
  let val = 0;
  let amp = 0.5;
  let norm = 0;
  let fX = fx;
  let fY = fy;
  for (let i = 0; i < oct; i++) {
    val += periodicNoise2D(u * fX, v * fY, fX, fY, seed + i * 23) * amp;
    norm += amp;
    fX *= 2;
    fY *= 2;
    amp *= 0.5;
  }
  return (val / norm) * 2 - 1;
}

function makeNightSkyHDRI() {
  const W = 512;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const d = img.data;
  const mLen = Math.hypot(18, 28, -14);
  const mx = 18 / mLen;
  const my = 28 / mLen;
  const mz = -14 / mLen;
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const theta = u * Math.PI * 2;
      const dx = -Math.sin(theta) * sinPhi;
      const dy = cosPhi;
      const dz = -Math.cos(theta) * sinPhi;
      let r;
      let g;
      let b;
      if (dy >= 0) {
        const hFactor = Math.pow(1 - dy, 2.4);
        r = 4 + hFactor * 18;
        g = 9 + hFactor * 29;
        b = 20 + hFactor * 44;
        const mwCoord = Math.abs(dx * 0.55 + dy * 0.35 - dz * 0.75);
        const mwBand = Math.max(0, 1 - mwCoord * 3.4);
        if (mwBand > 0.01) {
          const mwNoise = 0.5 + 0.5 * periodicFbm(u, v, 10, 5, 307, 3);
          const mw = mwBand * mwBand * mwNoise * dy * 24;
          r += mw * 0.7;
          g += mw * 0.85;
          b += mw * 1.15;
        }
        const cloudVal = periodicFbm(u, v, 8, 4, 157, 4);
        const cloudMask = Math.max(0, cloudVal - 0.08) * Math.min(1, dy * 3.5);
        const moonDot = Math.max(0, dx * mx + dy * my + dz * mz);
        const cloudLit = 0.35 + Math.pow(moonDot, 4) * 1.65;
        r += cloudMask * 34 * cloudLit;
        g += cloudMask * 44 * cloudLit;
        b += cloudMask * 62 * cloudLit;
        const halo1 = Math.pow(moonDot, 14) * 48;
        const halo2 = Math.pow(moonDot, 96) * 135;
        const disc = moonDot > 0.9986 ? 245 : 0;
        r += halo1 * 0.78 + halo2 * 0.92 + disc;
        g += halo1 * 0.88 + halo2 * 0.96 + disc;
        b += halo1 * 1.05 + halo2 * 1.05 + disc * 0.96;
      } else {
        const gFactor = Math.min(1, -dy * 2.5);
        r = 16 * (1 - gFactor) + 3 * gFactor;
        g = 26 * (1 - gFactor) + 5 * gFactor;
        b = 38 * (1 - gFactor) + 7 * gFactor;
      }
      const idx = (y * W + x) * 4;
      d[idx] = Math.min(255, Math.max(0, r));
      d[idx + 1] = Math.min(255, Math.max(0, g));
      d[idx + 2] = Math.min(255, Math.max(0, b));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const starRand = seedRand(909);
  for (let i = 0; i < 650; i++) {
    const sx = starRand() * W;
    const sy = starRand() * (H * 0.48);
    const mag = starRand();
    const rad = mag > 0.92 ? 1.35 : mag > 0.7 ? 0.9 : 0.55;
    const alpha = 0.35 + mag * 0.65;
    ctx.fillStyle = mag > 0.85 ? `rgba(215,232,255,${alpha})` : `rgba(245,238,225,${alpha})`;
    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function sculptRock(seed) {
  const g = new THREE.IcosahedronGeometry(0.85, 3);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n1 = fbm2D(vx * 1.4 + seed, vz * 1.4 + vy * 1.1, seed, 3);
    const n2 = fbm2D(vy * 2.8, vx * 2.8 + vz * 2.1, seed + 53, 2);
    const disp = 1 + n1 * 0.34 + n2 * 0.1;
    let ny = vy * disp * 0.76;
    if (ny < -0.32) ny = -0.32 + (ny + 0.32) * 0.3;
    pos.setXYZ(i, vx * disp, ny, vz * disp);
  }
  g.computeVertexNormals();
  return addUv2(g);
}

export async function buildMundo(scene, renderer) {
  if (!scene.fog) scene.fog = new THREE.FogExp2(0x030508, 0.052);

  scene.add(new THREE.HemisphereLight(0x203048, 0x07090b, 0.22));
  const moonLight = new THREE.DirectionalLight(0x5a7cad, 0.34);
  moonLight.position.set(18, 28, -14);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  const mcs = 26;
  moonLight.shadow.camera.left = -mcs;
  moonLight.shadow.camera.right = mcs;
  moonLight.shadow.camera.top = mcs;
  moonLight.shadow.camera.bottom = -mcs;
  moonLight.shadow.bias = -0.0005;
  moonLight.shadow.normalBias = 0.04;
  const moonTarget = new THREE.Object3D();
  scene.add(moonLight, moonTarget);
  moonLight.target = moonTarget;

  const hdriSkyTex = makeNightSkyHDRI();
  const pmremGen = new THREE.PMREMGenerator(renderer);
  pmremGen.compileEquirectangularShader();
  const envRT = pmremGen.fromEquirectangular(hdriSkyTex);
  scene.background = hdriSkyTex;
  scene.environment = envRT.texture;
  pmremGen.dispose();

  const [groundPbr, rockPbr, barkOak, barkBrown, barkWillow, folhaCor, folhaNor] = await Promise.all([
    loadPbr('leaves_forest_ground', 24),
    loadPbr('dry_decay_leaves', 2),
    loadPbr('jolcham_oak_bark_01', 1),
    loadPbr('bark_brown_02', 1),
    loadPbr('bark_willow_02', 1),
    loadTex(`${TEX}/folhas_cor.webp`, true),
    loadTex(`${TEX}/folhas_nor.webp`),
  ]);
  folhaCor.repeat.set(1, 1);
  folhaNor.repeat.set(1, 1);

  const groundGeo = addUv2(new THREE.PlaneGeometry(140, 140, 56, 56));
  groundGeo.rotateX(-Math.PI / 2);
  const gp = groundGeo.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    gp.setY(i, getHeight(gp.getX(i), gp.getZ(i)));
  }
  groundGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({
    ...groundPbr,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.92,
    metalness: 0.03,
    aoMap: groundPbr.roughnessMap,
    aoMapIntensity: 1.35,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  const barkMats = [barkOak, barkBrown, barkWillow].map((bp) => new THREE.MeshStandardMaterial({
    map: bp.map,
    normalMap: bp.normalMap,
    normalScale: new THREE.Vector2(1.8, 1.8),
    aoMap: bp.roughnessMap,
    aoMapIntensity: 1.5,
    vertexColors: true,
    roughness: 0.92,
  }));

  const foliageMat = new THREE.MeshStandardMaterial({
    map: folhaCor,
    normalMap: folhaNor,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
  });

  // A trilha contorna a cabana e segue da varanda até a margem sul do lago.
  const path = [[START.x, START.z], [4.8, 41.5], [4.8, 32], [0, 30.5], [0, POND.z + POND.r + 1]];
  const pathDistance = (x, z) => {
    let best = Infinity;
    for (let i = 1; i < path.length; i++) {
      const [ax, az] = path[i - 1];
      const [bx, bz] = path[i];
      const dx = bx - ax;
      const dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
    }
    return best;
  };
  const freeArea = (x, z, pad = 0, keepPath = true) => {
    if (Math.abs(x - CABANA.x) < 3.6 + pad && Math.abs(z - CABANA.z) < 4.5 + pad) return false;
    if (Math.hypot(x - POND.x, z - POND.z) < POND.r + pad || getHeight(x, z) <= POND.waterY + 0.03) return false;
    if (Math.hypot(x - START.x, z - START.z) < 3.5 + pad || Math.hypot(x - POSTE.x, z - POSTE.z) < 3.5 + pad) return false;
    return !keepPath || pathDistance(x, z) >= 1.2 + pad;
  };
  const rand = seedRand(777);
  const dummy = new THREE.Object3D();
  const variants = [buildTreeVariant(11), buildTreeVariant(29), buildTreeVariant(47)];
  const placements = [[], [], []];
  const treePoints = [];
  for (let attempts = 0; attempts < 9000 && treePoints.length < 600; attempts++) {
    const x = (rand() - 0.5) * 110;
    const z = (rand() - 0.5) * 110;
    if (!freeArea(x, z, 4.8) || treePoints.some((p) => Math.hypot(x - p.x, z - p.z) < 2.1)) continue;
    const young = treePoints.length % 5 === 0;
    const scale = young ? 0.38 + rand() * 0.22 : 0.78 + rand() * 0.65;
    const p = { x, z, y: getHeight(x, z), scale, rotY: rand() * Math.PI * 2 };
    treePoints.push(p);
    placements[treePoints.length % 3].push(p);
    if (!young) addObstacle(x, z, 0.34 * scale);
  }
  variants.forEach((variant, vIdx) => {
    const list = placements[vIdx];
    if (!list.length) return;
    const woodInst = new THREE.InstancedMesh(variant.woodGeo, barkMats[vIdx], list.length);
    const leafInst = new THREE.InstancedMesh(variant.leafGeo, foliageMat, list.length);
    list.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.14, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      woodInst.setMatrixAt(idx, dummy.matrix);
      leafInst.setMatrixAt(idx, dummy.matrix);
    });
    woodInst.instanceMatrix.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
    scene.add(woodInst, leafInst);
  });

  // Cartões cruzados em lotes por setor permitem descarte por frustum.
  const foliageCards = [];
  for (let i = 0; i < 3; i++) {
    const card = new THREE.PlaneGeometry(1, 1);
    card.translate(0, 0.5, 0);
    card.rotateY(i * Math.PI / 3);
    foliageCards.push(card);
  }
  const understoryGeo = mergeGeos(foliageCards);
  const understoryMat = foliageMat.clone();
  understoryMat.color.set(0x66775b);
  const groundWoodMat = barkMats[1].clone();
  groundWoodMat.color.set(0x685a49);
  const groundWoodGeo = new THREE.CylinderGeometry(0.025, 0.035, 1, 5);
  const sectors = new Map();
  const addInstance = (kind, x, z, sx, sy, sz, rx, ry, rz, yOffset = 0) => {
    const key = `${kind}:${Math.floor(x / 16)}:${Math.floor(z / 16)}`;
    if (!sectors.has(key)) sectors.set(key, { kind, matrices: [] });
    dummy.position.set(x, getHeight(x, z) + yOffset, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    sectors.get(key).matrices.push(dummy.matrix.clone());
  };
  const scatter = (count, make) => {
    let made = 0;
    for (let attempt = 0; attempt < count * 8 && made < count; attempt++) {
      const x = (rand() - 0.5) * 110;
      const z = (rand() - 0.5) * 110;
      if (make(x, z)) made++;
    }
  };
  scatter(1400, (x, z) => {
    if (!freeArea(x, z, 1.1)) return false;
    const scale = 0.7 + rand() * 1.3;
    addInstance('foliage', x, z, scale, scale * (0.65 + rand() * 0.6), scale, 0, rand() * Math.PI, 0);
    return true;
  });
  scatter(4000, (x, z) => {
    if (!freeArea(x, z, 0.45)) return false;
    const scale = 0.3 + rand() * 0.6;
    addInstance('foliage', x, z, scale, scale * (0.45 + rand() * 0.5), scale, 0, rand() * Math.PI, 0);
    return true;
  });
  scatter(3200, (x, z) => {
    const long = rand() < 0.025;
    const length = long ? 1.4 + rand() * 1.8 : 0.3 + rand() * 0.8;
    if (!freeArea(x, z, length / 2 + 0.1)) return false;
    const width = long ? 4 : 0.6 + rand() * 0.8;
    addInstance('wood', x, z, width, length, width, Math.PI / 2, rand() * Math.PI, 0, long ? 0.09 : 0.025);
    return true;
  });
  const rockMat = new THREE.MeshStandardMaterial({
    ...rockPbr,
    color: 0x89927a,
    normalScale: new THREE.Vector2(1.6, 1.6),
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.05,
    aoMap: rockPbr.roughnessMap,
    aoMapIntensity: 1.4,
  });
  const rockGeos = [sculptRock(31), sculptRock(89)];
  for (let i = 0; i < 38; i++) {
    const x = (rand() - 0.5) * 104;
    const z = (rand() - 0.5) * 104;
    if (!freeArea(x, z, 1.8)) continue;
    const y = getHeight(x, z);
    const m = new THREE.Mesh(rockGeos[i % 2], rockMat);
    const s = 0.65 + rand() * 1.15;
    m.scale.set(s, s * (0.7 + rand() * 0.35), s);
    m.position.set(x, y + 0.1 * s, z);
    m.rotation.set((rand() - 0.5) * 0.3, rand() * Math.PI * 2, (rand() - 0.5) * 0.3);
    m.receiveShadow = true;
    scene.add(m);
    addObstacle(x, z, 0.5 * s);
  }

  const { waterY } = POND;
  const reflectRT = new THREE.WebGLRenderTarget(512, 512);
  const reflectCamera = new THREE.PerspectiveCamera(68, 1, 0.1, 85);
  const textureMatrix = new THREE.Matrix4();
  const biasMatrix = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const waterMat = new THREE.ShaderMaterial({
    uniforms: {
      tReflect: { value: reflectRT.texture },
      uTexMatrix: { value: textureMatrix },
      uTime: { value: 0 },
      uUseReflect: { value: 1 },
      uFogColor: { value: scene.fog.color.clone() },
      uFogDensity: { value: scene.fog.density },
    },
    vertexShader: `
      uniform mat4 uTexMatrix;
      varying vec4 vProjUv;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vProjUv = uTexMatrix * worldPos;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }`,
    fragmentShader: `
      uniform sampler2D tReflect;
      uniform float uTime;
      uniform float uUseReflect;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec4 vProjUv;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vec2 p = vWorldPos.xz * 1.15;
        float r1 = sin(p.x * 2.1 + uTime * 1.35) * cos(p.y * 1.9 - uTime * 1.1);
        float r2 = sin((p.x - p.y) * 3.4 - uTime * 1.75) * 0.5;
        vec2 ripple = vec2(r1 + r2, r1 - r2) * 0.011;
        vec2 projUv = vProjUv.xy / max(0.0001, vProjUv.w) + ripple;
        projUv = clamp(projUv, 0.002, 0.998);
        vec3 refl = texture2D(tReflect, projUv).rgb;
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 nrm = normalize(vec3(ripple.x * 3.2, 1.0, ripple.y * 3.2));
        float ndotv = clamp(dot(nrm, viewDir), 0.0, 1.0);
        float fresnel = 0.24 + 0.72 * pow(1.0 - ndotv, 3.2);
        vec3 deepWater = vec3(0.015, 0.028, 0.036);
        vec3 flatWater = deepWater * 0.88 + vec3(0.012, 0.02, 0.028) * (0.55 + 0.45 * sin(p.x * 2.6 + uTime * 0.85));
        flatWater += vec3(0.018, 0.03, 0.045) * fresnel * 0.22;
        vec3 reflCol = mix(deepWater, refl * 1.18, fresnel);
        vec3 col = mix(flatWater, reflCol, uUseReflect);
        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
        float radial = length((vUv - 0.5) * 2.0);
        float edgeAlpha = 1.0 - smoothstep(0.76, 1.0, radial);
        gl_FragColor = vec4(col, edgeAlpha * 0.94);
      }`,
    transparent: true,
    depthWrite: false,
  });
  const waterGeo = new THREE.CircleGeometry(POND.r + 0.6, 48);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(POND.x, waterY, POND.z);
  scene.add(waterMesh);

  const _reflLook = new THREE.Vector3();
  function renderPlanarReflection(nowSec, camera) {
    waterMat.uniforms.uTime.value = nowSec;
    if (camera.position.y <= waterY + 0.05) return;
    reflectCamera.aspect = camera.aspect;
    reflectCamera.fov = camera.fov;
    reflectCamera.near = camera.near;
    reflectCamera.far = camera.far;
    reflectCamera.updateProjectionMatrix();
    reflectCamera.position.set(camera.position.x, 2 * waterY - camera.position.y, camera.position.z);
    camera.getWorldDirection(_reflLook);
    reflectCamera.lookAt(
      reflectCamera.position.x + _reflLook.x,
      reflectCamera.position.y - _reflLook.y,
      reflectCamera.position.z + _reflLook.z,
    );
    reflectCamera.updateMatrixWorld();
    textureMatrix.copy(biasMatrix);
    textureMatrix.multiply(reflectCamera.projectionMatrix);
    textureMatrix.multiply(reflectCamera.matrixWorldInverse);
    waterMesh.visible = false;
    const prev = renderer.getRenderTarget();
    const prevSh = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(reflectRT);
    renderer.clear();
    renderer.render(scene, reflectCamera);
    renderer.setRenderTarget(prev);
    renderer.shadowMap.autoUpdate = prevSh;
    waterMesh.visible = true;
  }

  const moonShaftMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x6f96cc) }, uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uTime;
      varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float edge = pow(abs(dot(normalize(vNormalV), viewDir)), 2.2);
        float vert = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
        float shimmer = 0.75 + 0.25 * sin(uTime * 0.55 + vUv.y * 5.0 + vUv.x * 6.28);
        float distFade = 1.0 - smoothstep(14.0, 48.0, length(vViewPos));
        float alpha = edge * vert * shimmer * distFade * 0.13;
        gl_FragColor = vec4(uColor, alpha);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
  const shaftGeo = new THREE.CylinderGeometry(1.1, 2.8, 22, 18, 1, true);
  const godRayMeshes = [];
  [
    [0, -13], [-10, -8], [11, -16], [-18, -22], [18, 8],
    [-14, 15], [6, 20], [-26, 4], [26, -6], [0, 12],
  ].forEach(([sx, sz]) => {
    const shaft = new THREE.Mesh(shaftGeo, moonShaftMat);
    shaft.position.set(sx, getHeight(sx, sz) + 9.5, sz);
    shaft.rotation.set(0.24, 0, -0.32);
    scene.add(shaft);
    godRayMeshes.push(shaft);
  });

  const quality = { waterReflection: true, godRays: true };

  const moitas = [];
  scatter(100, (x, z) => {
    if (!freeArea(x, z, 1.5)) return false;
    const scale = 1.4 + rand() * 0.55;
    addInstance('foliage', x, z, scale, scale, scale, 0, rand() * Math.PI, 0);
    moitas.push({ x, z, r: 1.35, mesh: null });
    return true;
  });
  for (const [key, { kind, matrices }] of sectors) {
    const mesh = new THREE.InstancedMesh(kind === 'wood' ? groundWoodGeo : understoryGeo,
      kind === 'wood' ? groundWoodMat : understoryMat, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    if (kind === 'foliage') {
      for (const moita of moitas) {
        if (key === `foliage:${Math.floor(moita.x / 16)}:${Math.floor(moita.z / 16)}`) moita.mesh = mesh;
      }
    }
  }

  const estalos = [];
  const twigMat = new THREE.MeshStandardMaterial({
    map: barkBrown.map,
    roughness: 0.95,
    color: 0x4a3a2a,
  });
  for (let i = 0; i < 48; i++) {
    const x = (rand() - 0.5) * 88;
    const z = (rand() - 0.5) * 88;
    if (!freeArea(x, z, 0.4, false)) continue;
    const y = getHeight(x, z);
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.55, 6), twigMat);
    tw.rotation.set(rand() * 0.3, rand() * Math.PI * 2, rand() * 0.5);
    tw.position.set(x, y + 0.03, z);
    tw.receiveShadow = true;
    scene.add(tw);
    estalos.push({ x, z, ok: true, mesh: tw });
  }

  function setQuality(opts = {}) {
    if (opts.waterReflection !== undefined) {
      quality.waterReflection = !!opts.waterReflection;
    }
    if (opts.godRays !== undefined) {
      quality.godRays = !!opts.godRays;
      for (const shaft of godRayMeshes) shaft.visible = quality.godRays;
    }
  }

  function update(dt, nowSec, camera, rend) {
    moonShaftMat.uniforms.uTime.value = nowSec;
    moonTarget.position.copy(camera.position);
    moonLight.position.set(camera.position.x + 18, 28, camera.position.z - 14);
    waterMat.uniforms.uTime.value = nowSec;
    const dPond = Math.hypot(camera.position.x - POND.x, camera.position.z - POND.z);
    const wantReflect = quality.waterReflection && dPond < 34;
    waterMat.uniforms.uUseReflect.value = wantReflect ? 1 : 0;
    if (wantReflect) renderPlanarReflection(nowSec, camera);
  }

  return { moitas, estalos, update, setQuality };
}