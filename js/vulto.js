import * as THREE from 'three';
import * as B from './base.js';
import { material } from './render.js';
const { CABANA, clamp, noLago } = B;
const getHeight = B.altura, naCabana = (x, z) => Math.hypot(x - CABANA.x, z - CABANA.z) < CABANA.safeR;
const seedRand = B.sorte, resolveCollision = B.colide;

const CATCH_DIST = 1.85;
const INVESTIGA_MAX = 4.5;
const RECUO_COOLDOWN = 4;
const CABANA_CAMP_MAX = 3.5;

const PATROL_WAYPOINTS = [
  { x: -34, z: -22 },
  { x: 34, z: -20 },
  { x: -28, z: 6 },
  { x: 30, z: 8 },
  { x: -40, z: 16 },
  { x: 42, z: 12 },
  { x: -12, z: -36 },
  { x: 14, z: -34 },
  { x: -36, z: -6 },
  { x: 38, z: -4 },
  { x: -22, z: 22 },
  { x: 26, z: -10 },
  { x: 10, z: 20 },
  { x: -8, z: -16 },
  { x: -32, z: 28 },
  { x: 32, z: 26 },
];

function giro(a, b, k) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}

function buildVultoMesh() {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const cloakMat = material({ tinta: [0.014, 0.012, 0.015], rug: 0.96, lados: true });
  const clawMat = material({ tinta: [0.02, 0.018, 0.016], rug: 0.72 });

  const cloakGeo = new THREE.CylinderGeometry(0.26, 0.68, 2.18, 20, 14, true);
  const cPos = cloakGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const vx = cPos.getX(i);
    const vy = cPos.getY(i);
    const vz = cPos.getZ(i);
    const t = (vy + 1.09) / 2.18;
    const ang = Math.atan2(vz, vx);
    const folds =
      Math.sin(ang * 7 + t * 2.5) * 0.065 * (1 - t * 0.65) +
      Math.cos(ang * 11 - t * 3.0) * 0.03 * (1 - t * 0.5);
    const shoulderW = t > 0.72 ? 1.0 + Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.42 : 1.0;
    const r = Math.hypot(vx, vz) * shoulderW + folds;
    let ny = vy;
    if (t < 0.08) ny += Math.sin(ang * 9) * 0.11 * (1 - t / 0.08);
    const hunchZ = t > 0.6 ? (t - 0.6) * 0.28 : 0;
    cPos.setXYZ(i, Math.cos(ang) * r, ny, Math.sin(ang) * r + hunchZ);
  }
  cloakGeo.computeVertexNormals();
  const bodyMesh = new THREE.Mesh(cloakGeo, cloakMat);
  bodyMesh.position.y = 1.15;
  bodyMesh.castShadow = true;
  rig.add(bodyMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.26, 0.12);
  const hoodGeo = new THREE.SphereGeometry(0.32, 16, 12);
  const hPos = hoodGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    let hx = hPos.getX(i);
    let hy = hPos.getY(i);
    let hz = hPos.getZ(i);
    if (hz > 0.05) {
      hz *= 1.38;
      hx *= 0.86;
    }
    if (hz < -0.05 && hy > 0.0) {
      hz *= 1.25;
      hy *= 1.15;
    }
    hPos.setXYZ(i, hx, hy * 1.12, hz);
  }
  hoodGeo.computeVertexNormals();
  const hoodMesh = new THREE.Mesh(hoodGeo, cloakMat);
  hoodMesh.castShadow = true;
  headGroup.add(hoodMesh);

  const faceVoid = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    material({ tinta: [0.001, 0.001, 0.001], rug: 1 }),
  );
  faceVoid.position.set(0, -0.02, 0.14);
  headGroup.add(faceVoid);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xb19a7b, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const eyes = new THREE.Group();
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
  eyeL.position.set(-0.075, 0.02, 0.33);
  eyeR.position.set(0.075, 0.02, 0.33);
  eyes.add(eyeL, eyeR);
  rig.add(headGroup);

  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.44, 2.02, 0.08);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.72, 8), cloakMat);
    upper.position.y = -0.34;
    upper.castShadow = true;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.68, 0);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.032, 0.72, 8), cloakMat);
    fore.position.y = -0.34;
    fore.castShadow = true;
    elbow.add(fore);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.045), clawMat);
    palm.position.y = -0.74;
    elbow.add(palm);
    const clawGeo = new THREE.ConeGeometry(0.012, 0.22, 6);
    for (let f = 0; f < 4; f++) {
      const claw = new THREE.Mesh(clawGeo, clawMat);
      claw.position.set((f - 1.5) * 0.024, -0.88, 0.03);
      claw.rotation.x = Math.PI + 0.25;
      elbow.add(claw);
    }
    shoulder.add(elbow);
    return { shoulder, elbow };
  }

  const armL = makeArm(-1);
  const armR = makeArm(1);
  rig.add(armL.shoulder, armR.shoulder);

  return { root, rig, headGroup, eyes, armL, armR };
}

function percebe(v, jogador) {
  const dx = jogador.x - v.x;
  const dz = jogador.z - v.z;
  const d = Math.hypot(dx, dz) || 1e-3;
  let k = 0;

  const luz = !!jogador.luz;
  const baixo = !!jogador.baixo;
  const moita = !!jogador.moita;
  const correndo = !!jogador.correndo;
  const claro = jogador.claro ?? 0;
  const escondido = !luz && baixo && moita;
  const barulho = jogador.barulho ?? 6;
  const barulhoAlto = correndo || barulho > 10;

  if (barulhoAlto && d < barulho) {
    k += 1.05 * (1 - d / barulho) + 0.12;
  } else if (barulho > 8 && d < barulho * 0.45) {
    k += 0.42 * (1 - d / (barulho * 0.45));
  }

  const olha = (Math.sin(v.ang) * dx + Math.cos(v.ang) * dz) / d;
  const cone = olha > -0.15 ? 1 : olha > -0.6 ? 0.32 : 0;

  let r = luz ? (baixo ? 15 : 23) : (baixo ? 2.4 : 4.8) * (correndo ? 1.55 : 1);
  r *= 1 + 1.35 * claro;
  if (escondido) r *= 0.4;
  if (v.state === 'cacando') r = Math.max(r * 1.45, 10);
  if (v.fuga) r = Math.max(r * 1.9, 14);

  if (cone && d < r) {
    let vis = cone * (0.32 + 2.0 * (1 - d / r));
    if (!luz && d > 3.2) vis *= 0.2;
    if (escondido) vis *= 0.12;
    k += vis;
  }

  if (!escondido && d < 4 && (luz || correndo || !baixo)) {
    k += 0.5 * (1 - d / 4);
  }

  return k;
}

function empurraCabana(pos) {
  const ex = pos.x - CABANA.x;
  const ez = pos.z - CABANA.z;
  const e = Math.hypot(ex, ez);
  const minR = CABANA.safeR + 0.8;
  if (e < minR && e > 1e-4) {
    const push = (minR - e) / e;
    pos.x += ex * push;
    pos.z += ez * push;
  }
}

function distCabana(x, z) {
  return Math.hypot(x - CABANA.x, z - CABANA.z);
}

export function createVulto(scene, brilho) {
  const built = buildVultoMesh();
  const mesh = built.root;
  scene.add(mesh);
  if (brilho) brilho.add(built.eyes);

  const v = {
    x: 28,
    z: -34,
    ang: 0,
    viu: 0,
    state: 'patrulha',
    fuga: false,
    espera: 0,
    ux: 0,
    uz: 0,
    rota: null,
    dura: 0,
    ang0: 0,
    vel: 0,
    gv: 0,
    fase: 0,
    teleportTimer: 11,
    itensColetados: 0,
    dist: 99,
    investigaT: 0,
    recuoTimer: 0,
    cabanaCampT: 0,
    wpHint: 0,
    Rand: seedRand(9031),
  };

  function mixExp(cur, target, dt, rate) {
    return cur + (target - cur) * (1 - Math.exp(-dt * rate));
  }

  function wpOk(x, z, jogador, { longeJogador = 0, longeCabana = 0, prefZNorte = false } = {}) {
    if (noLago(x, z, 2.2)) return false;
    if (naCabana(x, z)) return false;
    if (x < B.CERCA.x0 + 3 || x > B.CERCA.x1 - 3 || z < B.CERCA.z0 + 3 || z > B.CERCA.z1 - 3) return false;
    if (longeJogador > 0 && Math.hypot(x - jogador.x, z - jogador.z) < longeJogador) return false;
    if (longeCabana > 0 && distCabana(x, z) < longeCabana) return false;
    if (prefZNorte && z > 12) return false;
    return true;
  }

  function escolheWaypointPatrulha(jogador) {
    const start = (v.wpHint + (v.Rand() * PATROL_WAYPOINTS.length) | 0) % PATROL_WAYPOINTS.length;
    for (let n = 0; n < PATROL_WAYPOINTS.length; n++) {
      const wp = PATROL_WAYPOINTS[(start + n) % PATROL_WAYPOINTS.length];
      const jitterX = wp.x + (v.Rand() - 0.5) * 6;
      const jitterZ = wp.z + (v.Rand() - 0.5) * 6;
      if (wpOk(jitterX, jitterZ, jogador, { longeJogador: 14, longeCabana: 10 })) {
        v.rota = { x: jitterX, z: jitterZ };
        v.dura = 20 + v.Rand() * 10;
        v.wpHint = (start + n + 1) % PATROL_WAYPOINTS.length;
        return;
      }
    }
    for (let i = 0; i < 16; i++) {
      const ang = v.Rand() * Math.PI * 2;
      const dist = 14 + v.Rand() * 26;
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      if (wpOk(x, z, jogador, { longeJogador: 12, longeCabana: 12 })) {
        v.rota = { x, z };
        v.dura = 18 + v.Rand() * 8;
        return;
      }
    }
    v.rota = { x: -24, z: -18 };
    v.dura = 15;
  }

  function escolheWaypointRecuo(jogador) {
    for (let i = 0; i < 24; i++) {
      const wp = PATROL_WAYPOINTS[(v.wpHint + i) % PATROL_WAYPOINTS.length];
      const x = wp.x + (v.Rand() - 0.5) * 10;
      const z = wp.z + (v.Rand() - 0.5) * 10;
      if (
        wpOk(x, z, jogador, {
          longeJogador: 28,
          longeCabana: 28,
          prefZNorte: true,
        })
      ) {
        v.rota = { x, z };
        v.dura = 22;
        v.wpHint = (v.wpHint + i + 2) % PATROL_WAYPOINTS.length;
        return;
      }
    }
    for (let i = 0; i < 20; i++) {
      const ang = v.Rand() * Math.PI * 2;
      const dist = 30 + v.Rand() * 18;
      const x = jogador.x + Math.cos(ang) * dist;
      const z = jogador.z + Math.sin(ang) * dist;
      if (z > 8) continue;
      if (wpOk(x, z, jogador, { longeJogador: 28, longeCabana: 28, prefZNorte: true })) {
        v.rota = { x, z };
        v.dura = 20;
        return;
      }
    }
    v.rota = { x: -32, z: -24 };
    v.dura = 18;
  }

  function move(alvoX, alvoZ, speed, dt) {
    const D = Math.hypot(alvoX - v.x, alvoZ - v.z);
    const caca = speed > 2;
    const wobble =
      (caca ? 0.08 : 0.38) * Math.sin(v.fase * 1.55 + mesh.id) * clamp((D - 1) / 4, 0, 1);
    const a = Math.atan2(alvoX - v.x, alvoZ - v.z) + wobble;
    v.gv = mixExp(v.gv, clamp(giro(0, a - v.ang, 1), -1, 1) * (caca ? 5.5 : 1.9), dt, 5);
    v.ang += v.gv * dt;
    v.vel = mixExp(v.vel, speed * (1 - 0.35 * clamp(Math.abs(v.gv) / 2, 0, 1)), dt, 2.6);
    const s = v.vel * (1 + (caca ? 0.22 : 0.34) * Math.sin(v.fase * 12.566 - 0.6));
    v.x += Math.sin(v.ang) * s * dt;
    v.z += Math.cos(v.ang) * s * dt;
    const pos = { x: v.x, z: v.z };
    resolveCollision(pos, 0.34);
    empurraCabana(pos);
    v.x = clamp(pos.x, B.CERCA.x0, B.CERCA.x1);
    v.z = clamp(pos.z, B.CERCA.z0, B.CERCA.z1);
    v.fase += (v.vel * dt) / (1.02 + 0.42 * clamp(v.vel / 3.5, 0, 1));
  }

  function desiste(jogador, cb, wasCacando) {
    if (wasCacando && cb.onLost) cb.onLost();
    v.viu = 0;
    v.state = 'patrulha';
    v.espera = 0;
    v.investigaT = 0;
    v.cabanaCampT = 0;
    v.recuoTimer = RECUO_COOLDOWN;
    escolheWaypointRecuo(jogador);
    const dx = v.rota.x - jogador.x;
    const dz = v.rota.z - jogador.z;
    v.ang = Math.atan2(dx, dz);
  }

  function animar(nowSec, danger) {
    const gait = nowSec * (2.6 + danger * 2.2);
    built.rig.position.y = Math.abs(Math.sin(gait)) * 0.09;
    built.rig.rotation.z = Math.sin(gait) * 0.055;
    built.headGroup.rotation.z =
      Math.sin(nowSec * 1.9) * 0.14 + (danger > 0.5 ? Math.sin(nowSec * 19) * 0.06 : 0);
    built.headGroup.rotation.x = 0.08 + Math.sin(nowSec * 1.3) * 0.05;
    const reach = danger * 1.15;
    built.armL.shoulder.rotation.x = -reach + Math.sin(gait) * 0.35;
    built.armR.shoulder.rotation.x = -reach - Math.sin(gait) * 0.35;
    built.armL.elbow.rotation.x = -0.35 - reach * 0.35;
    built.armR.elbow.rotation.x = -0.35 - reach * 0.35;
  }

  function syncMesh(nowSec) {
    const y = getHeight(v.x, v.z);
    mesh.position.set(v.x, y, v.z);
    mesh.rotation.y = v.ang;
    const danger = v.state === 'cacando' ? clamp(1 - (v.dist - 2.2) / 14, 0, 1) : 0;
    animar(nowSec, danger);
    if (brilho) {
      mesh.updateMatrixWorld(true);
      built.headGroup.getWorldPosition(built.eyes.position);
      built.headGroup.getWorldQuaternion(built.eyes.quaternion);
      built.headGroup.getWorldScale(built.eyes.scale);
      built.eyes.visible = mesh.visible;
    }
  }

  function reset() {
    v.x = 28;
    v.z = -34;
    v.ang = v.Rand() * Math.PI * 2;
    v.viu = 0;
    v.state = 'patrulha';
    v.fuga = false;
    v.espera = 0;
    v.rota = null;
    v.teleportTimer = 11;
    v.itensColetados = 0;
    v.vel = 0;
    v.investigaT = 0;
    v.recuoTimer = 0;
    v.cabanaCampT = 0;
    syncMesh(0);
  }

  function setFuga(on) {
    v.fuga = !!on;
    if (v.fuga && v.state === 'patrulha') {
      v.state = 'cacando';
      v.viu = Math.max(v.viu, 0.9);
    }
  }

  function update(dt, nowSec, jogador, cb) {
    cb = cb || {};
    const k = percebe(v, jogador);

    if (k > 0.1) {
      v.ux = jogador.x;
      v.uz = jogador.z;
      v.investigaT = 0;
    }

    v.dist = Math.hypot(jogador.x - v.x, jogador.z - v.z);

    const pertoBordaCabana = distCabana(v.x, v.z) < CABANA.safeR + 5.5;
    if (!v.fuga) {
      if (naCabana(jogador.x, jogador.z) && v.state !== 'patrulha') {
        const wasCacando = v.state === 'cacando';
        desiste(jogador, cb, wasCacando);
      } else if (pertoBordaCabana) {
        if (v.vel < 0.4) v.cabanaCampT += dt;
        else v.cabanaCampT = Math.max(0, v.cabanaCampT - dt * 0.5);
        if (v.cabanaCampT >= CABANA_CAMP_MAX && v.state !== 'patrulha') {
          const wasCacando = v.state === 'cacando';
          desiste(jogador, cb, wasCacando);
        }
      } else {
        v.cabanaCampT = 0;
      }
    }

    const dec =
      v.state === 'cacando' ? 0.17 : v.state === 'desconfiado' ? 0.14 : 0.11;
    v.viu = clamp(v.viu + (k > 0 ? k * dt * 0.82 : -dt * dec), 0, 1.15);

    if (v.fuga) {
      if (v.state !== 'cacando') {
        v.state = 'cacando';
        v.viu = Math.max(v.viu, 0.95);
      }
    } else if (v.state !== 'cacando' && v.viu >= 1) {
      v.state = 'cacando';
      v.viu = 1.12;
      if (cb.onSpotted) cb.onSpotted();
    } else if (v.state === 'patrulha' && v.viu > 0.36) {
      v.state = 'desconfiado';
      v.investigaT = 0;
      if (cb.onSuspect) cb.onSuspect();
    } else if (v.state === 'desconfiado' && v.viu < 0.06) {
      v.state = 'patrulha';
      v.rota = null;
    }

    if (v.state === 'desconfiado') {
      if (k < 0.08) v.investigaT += dt;
      else v.investigaT = 0;
      if (v.investigaT >= INVESTIGA_MAX) {
        desiste(jogador, cb, true);
      }
    }

    if (v.state === 'cacando' && v.viu < 0.32 && k < 0.06) {
      desiste(jogador, cb, true);
    }

    if (v.recuoTimer > 0) {
      v.recuoTimer = Math.max(0, v.recuoTimer - dt);
    }

    if (v.state === 'cacando') {
      const alvoX = jogador.x;
      const alvoZ = jogador.z;
      const pressa = clamp(1 - (v.dist - 4) / 20, 0, 1);
      const huntSpeed = v.fuga ? 4.3 + 1.7 * pressa : 3.0 + v.itensColetados * 0.16;
      if (!naCabana(jogador.x, jogador.z)) {
        move(alvoX, alvoZ, huntSpeed, dt);
      } else if (v.fuga) {
        move(CABANA.doorX, CABANA.doorZ, huntSpeed * 0.85, dt);
      } else {
        v.vel *= Math.exp(-dt * 3);
      }
      if (v.dist < CATCH_DIST && !naCabana(jogador.x, jogador.z) && cb.onCatch) {
        cb.onCatch();
      }
    } else if (v.espera > 0) {
      v.espera -= dt;
      v.vel *= Math.exp(-dt * 5);
      v.ang0 = v.ang0 ?? v.ang;
      const alvoAng =
        v.state === 'desconfiado'
          ? Math.atan2(v.ux - v.x, v.uz - v.z)
          : v.ang0 + Math.sin(nowSec * 0.5 + v.fase) * 0.9;
      v.ang = giro(v.ang, alvoAng, 1 - Math.exp(-dt * 3));
    } else if (v.state === 'desconfiado') {
      const chegou = Math.hypot(v.ux - v.x, v.uz - v.z) < 1.5;
      if (chegou) {
        v.espera = 1.2 + v.Rand() * 1.6;
        v.viu = Math.min(v.viu, 0.22);
        v.ux += (v.Rand() - 0.5) * 5;
        v.uz += (v.Rand() - 0.5) * 5;
      } else {
        move(v.ux, v.uz, 1.28, dt);
      }
    } else {
      if (!v.rota || Math.hypot(v.rota.x - v.x, v.rota.z - v.z) < 1.4 || (v.dura -= dt) < 0) {
        if (v.rota && v.recuoTimer <= 0 && v.Rand() < 0.45) {
          v.espera = 1.2 + v.Rand() * 2.8;
          v.ang0 = v.ang;
        }
        escolheWaypointPatrulha(jogador);
      }
      const patrulhaSpeed = v.recuoTimer > 0 ? 1.55 : 0.88;
      move(v.rota.x, v.rota.z, patrulhaSpeed, dt);
    }

    if (v.fuga) {
      v.teleportTimer -= dt;
      if (v.teleportTimer <= 0 && v.dist > 20 && !naCabana(jogador.x, jogador.z)) {
        v.teleportTimer = 7 + v.Rand() * 4;
        const yaw = jogador.ang ?? 0;
        const backAng = yaw + (v.Rand() - 0.5) * 1.0;
        const spawnD = 14 + v.Rand() * 6;
        let tx = jogador.x + Math.sin(backAng) * spawnD;
        let tz = jogador.z + Math.cos(backAng) * spawnD;
        tx = clamp(tx, B.CERCA.x0, B.CERCA.x1);
        tz = clamp(tz, B.CERCA.z0, B.CERCA.z1);
        if (!naCabana(tx, tz) && !noLago(tx, tz, 1.5)) {
          v.x = tx;
          v.z = tz;
        }
      }
    }

    syncMesh(nowSec);
  }

  reset();

  return {
    mesh,
    get state() {
      return v.state;
    },
    get viu() {
      return v.viu;
    },
    get dist() {
      return v.dist;
    },
    set itensColetados(n) {
      v.itensColetados = n | 0;
    },
    reset,
    setFuga,
    update,
  };
}