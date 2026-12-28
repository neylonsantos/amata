import * as THREE from 'three';
import * as B from './base.js';
import { material } from './render.js';
const { CABANA, clamp, noLago } = B;
const getHeight = B.altura, naCabana = (x, z) => Math.hypot(x - CABANA.x, z - CABANA.z) < CABANA.safeR;
const seedRand = B.sorte, resolveCollision = B.colide;

const CATCH_DIST = 1.85;
const INVESTIGA_MAX = 7.2;
const RECUO_COOLDOWN = 4;
const CABANA_CAMP_MAX = 4.5;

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

  const eyeMat = material({ tinta: [0.78, 0.68, 0.52], rug: 0.12 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
  eyeL.position.set(-0.075, 0.02, 0.33);
  eyeR.position.set(0.075, 0.02, 0.33);
  headGroup.add(eyeL, eyeR);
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

  return { root, rig, headGroup, armL, armR };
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
  const movendo = Math.hypot(jogador.vx || 0, jogador.vz || 0) > 0.22;
  const claro = jogador.claro ?? 0;
  const escondido = !luz && baixo && moita;
  const barulho = jogador.barulho ?? 6;
  const barulhoAlto = correndo || barulho > 10;
  const itensEscala = 1 + (v.itensColetados || 0) * 0.12;

  if (barulhoAlto && d < barulho * itensEscala) {
    k += 1.15 * (1 - d / (barulho * itensEscala)) + 0.16;
  } else if (barulho > 6 && d < barulho * 0.75 * itensEscala) {
    k += 0.55 * (1 - d / (barulho * 0.75 * itensEscala));
  } else if (movendo && d < 6.5 * itensEscala) {
    k += 0.42 * (1 - d / (6.5 * itensEscala));
  }

  const olha = (Math.sin(v.ang) * dx + Math.cos(v.ang) * dz) / d;
  const cone = olha > -0.2 ? 1 : olha > -0.65 ? 0.38 : 0;

  let r;
  if (luz) {
    r = baixo ? 16 : 25;
  } else if (escondido && !movendo) {
    r = 3.8;
  } else if (baixo) {
    r = movendo ? 7.8 : 5.8;
  } else {
    r = correndo ? 14.5 : 9.8;
  }
  r *= itensEscala * (1 + 1.2 * claro);
  if (escondido && movendo) r *= 0.75;
  if (v.state === 'cacando') r = Math.max(r * 1.45, 11);
  if (v.fuga) r = Math.max(r * 1.9, 15);

  if (cone && d < r) {
    let vis = cone * (0.38 + 2.1 * (1 - d / r));
    if (!luz) {
      if (escondido) vis *= movendo ? 0.48 : 0.28;
      else vis *= movendo ? 0.78 : 0.56;
    }
    k += vis;
  }

  // Sentido de proximidade / respiração no escuro (evita ficar colado invisível)
  const proxR = escondido && !movendo ? 2.8 : 5.0 * itensEscala;
  if (d < proxR) {
    k += (escondido && !movendo ? 0.65 : 0.85) * (1 - d / proxR);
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

export function createVulto(scene) {
  const built = buildVultoMesh();
  const mesh = built.root;
  scene.add(mesh);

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
    if (noLago(x, z, 2.2) || B.naCasa(x, z)) return false;
    if (naCabana(x, z)) return false;
    if (x < B.CERCA.x0 + 3 || x > B.CERCA.x1 - 3 || z < B.CERCA.z0 + 3 || z > B.CERCA.z1 - 3) return false;
    if (longeJogador > 0 && Math.hypot(x - jogador.x, z - jogador.z) < longeJogador) return false;
    if (longeCabana > 0 && distCabana(x, z) < longeCabana) return false;
    if (prefZNorte && z > 12) return false;
    return true;
  }

  function pontoAnel(jogador, minimo, maximo, foraVisao = false) {
    for (let i = 0; i < 80; i++) {
      const ang = v.Rand() * Math.PI * 2;
      const dist = minimo + v.Rand() * (maximo - minimo);
      const x = jogador.x + Math.cos(ang) * dist;
      const z = jogador.z + Math.sin(ang) * dist;
      const dot = ((x - jogador.x) * (jogador.dirX ?? 0) + (z - jogador.z) * (jogador.dirZ ?? -1)) / dist;
      if (wpOk(x, z, jogador) && (!foraVisao || dot < -0.2)) return { x, z };
    }
    return null;
  }

  function escolheWaypointPatrulha(jogador) {
    const n = v.itensColetados;
    const minimo = n < 3 ? 20 : n < 5 ? 15 : 11;
    const maximo = n < 3 ? 34 : n < 5 ? 26 : 21;
    v.rota = pontoAnel(jogador, minimo, maximo) || { x: v.x, z: v.z };
    v.dura = 20 + v.Rand() * 10;
  }

  function escolheWaypointRecuo(jogador) {
    v.rota = pontoAnel(jogador, 24, 30) || pontoAnel(jogador, 30, 40) || { x: v.x, z: v.z };
    v.dura = 22;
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
  }

  function reset() {
    const inicio = pontoAnel(B.START, 44, 56) || pontoAnel(B.START, 36, 44);
    v.x = inicio?.x ?? B.START.x - 26;
    v.z = inicio?.z ?? B.START.z - 42;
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
    v.buscaT = 0;
    v.buscaPonto = null;
    v.luzT = 0;
    v.longeT = 0;
    v.repos = null;
    v.calmaT = 18;
    v.fase = 0;
    syncMesh(0);
  }

  function ouvir(x, z, alcance) {
    if (v.fuga || v.calmaT > 0 || Math.hypot(x - v.x, z - v.z) > alcance * (1 + v.itensColetados * 0.08)) return;
    v.ux = x;
    v.uz = z;
    v.ang = Math.atan2(x - v.x, z - v.z);
    v.viu = clamp(v.viu + 0.35 + v.Rand() * 0.2, 0, 1.15);
    if (v.state !== 'cacando') v.state = 'desconfiado';
    v.investigaT = 0;
    v.buscaT = 0;
    v.buscaPonto = null;
    v.espera = 0;
  }

  function setFuga(on) {
    v.fuga = !!on;
    if (v.fuga && v.state !== 'cacando') {
      v.state = 'cacando';
      v.viu = Math.max(v.viu, 0.9);
    }
  }

  function update(dt, nowSec, jogador, cb) {
    cb = cb || {};
    if (v.calmaT > 0) {
      v.calmaT = v.itensColetados > 0 ? 0 : Math.max(0, v.calmaT - dt);
      v.viu = 0;
      v.state = 'patrulha';
      v.dist = Math.hypot(jogador.x - v.x, jogador.z - v.z);
      if (!v.rota || Math.hypot(v.rota.x - v.x, v.rota.z - v.z) < 2) {
        v.rota = pontoAnel(B.START, 42, 56) || { x: -24, z: -18 };
      }
      move(v.rota.x, v.rota.z, 1.35, dt, cb);
      syncMesh(nowSec);
      return;
    }
    if (v.repos) {
      const dx = v.x - jogador.x, dz = v.z - jogador.z;
      const dot = (dx * (jogador.dirX ?? 0) + dz * (jogador.dirZ ?? -1)) / (Math.hypot(dx, dz) || 1);
      if (dot >= -0.2 || v.state !== 'patrulha') v.repos = null;
      else {
        const t = 1 - Math.exp(-dt * 1.6);
        const x = v.x + (v.repos.x - v.x) * t;
        const z = v.z + (v.repos.z - v.z) * t;
        if (wpOk(x, z, jogador)) { v.x = x; v.z = z; }
        else v.repos = null;
        if (v.repos && Math.hypot(v.x - v.repos.x, v.z - v.repos.z) < 0.5) v.repos = null;
      }
    }
    const faseAnterior = v.fase;
    const k = percebe(v, jogador);

    if (k > 0.1) {
      v.ux = jogador.x;
      v.uz = jogador.z;
      v.investigaT = 0;
      v.buscaT = 0;
      v.buscaPonto = null;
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
    }

    if (!v.fuga && v.state === 'cacando' && v.viu < 0.32 && k < 0.06) {
      desiste(jogador, cb, true);
    }

    if (v.recuoTimer > 0) {
      v.recuoTimer = Math.max(0, v.recuoTimer - dt);
    }

    if (v.state === 'cacando') {
      const velocidade = Math.hypot(jogador.vx ?? 0, jogador.vz ?? 0);
      const adiante = v.dist > 3.5 && velocidade > 0.1 ? 1.6 + 1.0 * clamp(v.dist / 20, 0, 1) : 0;
      const alvoX = jogador.x + (velocidade ? (jogador.vx ?? 0) / velocidade * adiante : 0);
      const alvoZ = jogador.z + (velocidade ? (jogador.vz ?? 0) / velocidade * adiante : 0);
      const pressa = clamp(1 - (v.dist - 4) / 20, 0, 1);
      const huntSpeed = v.fuga ? 4.7 + 0.6 * pressa : 3.70 + v.itensColetados * 0.14;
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
    } else if (v.state === 'espreita') {
      v.vel = 0;
      v.ang = giro(v.ang, Math.atan2(jogador.x - v.x, jogador.z - v.z), 1 - Math.exp(-dt * 3));
      const dot = ((v.x - jogador.x) * (jogador.dirX ?? 0) + (v.z - jogador.z) * (jogador.dirZ ?? -1)) / (v.dist || 1);
      v.luzT = jogador.luz && dot > 0.88 ? v.luzT + dt : 0;
      if (v.luzT > 0.85) {
        v.state = 'cacando';
        v.viu = 1.12;
        if (cb.onSpotted) cb.onSpotted();
      } else if ((v.espera -= dt) <= 0) {
        v.state = 'patrulha';
        v.rota = null;
      }
    } else if (v.state === 'desconfiado') {
      if (!v.buscaPonto && Math.hypot(v.ux - v.x, v.uz - v.z) < 1.5) {
        v.buscaT = 0.001;
        v.buscaPonto = { x: v.ux, z: v.uz };
      }
      if (v.buscaPonto) {
        v.buscaT += dt;
        if (v.buscaT >= INVESTIGA_MAX) {
          desiste(jogador, cb, false);
        } else {
          const etapa = Math.min(2, Math.floor(v.buscaT / (INVESTIGA_MAX / 3)));
          const ang = v.buscaAng + etapa * 1.1;
          const raio = 4 + etapa * 1.5;
          move(v.buscaPonto.x + Math.cos(ang) * raio, v.buscaPonto.z + Math.sin(ang) * raio, 2.3 + v.itensColetados * 0.12, dt);
        }
      } else {
        v.investigaT += dt;
        if (v.investigaT > 25) desiste(jogador, cb, false);
        else {
          v.buscaAng = Math.atan2(v.z - v.uz, v.x - v.ux);
          move(v.ux, v.uz, 2.3 + v.itensColetados * 0.12, dt);
        }
      }
    } else {
      if (!v.rota || Math.hypot(v.rota.x - v.x, v.rota.z - v.z) < 1.4 || (v.dura -= dt) < 0) {
        escolheWaypointPatrulha(jogador);
      }
      if (!v.fuga && v.recuoTimer <= 0 && v.dist >= 11 && v.dist <= 22 && v.Rand() < dt * 0.035) {
        v.state = 'espreita';
        v.espera = 3 + v.Rand() * 2;
        v.luzT = 0;
      } else move(v.rota.x, v.rota.z, 1.55 + v.itensColetados * 0.10, dt);
    }

    const dotVisao = ((v.x - jogador.x) * (jogador.dirX ?? 0) + (v.z - jogador.z) * (jogador.dirZ ?? -1)) / (v.dist || 1);
    v.longeT = !v.fuga && v.state === 'patrulha' && v.dist > 46 && dotVisao < -0.2 ? v.longeT + dt : 0;
    if (v.longeT > 10) {
      const destino = pontoAnel(jogador, 28, 34, true);
      if (destino) {
        v.repos = destino;
        v.rota = null;
        v.vel = 0;
      }
      v.longeT = 0;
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

    if (v.dist < 34 && cb.onStep) {
      for (let passo = Math.floor(faseAnterior * 2); passo < Math.floor(v.fase * 2); passo++) cb.onStep(v.x, v.z, v.state === 'cacando');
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
    ouvir,
    update,
  };
}