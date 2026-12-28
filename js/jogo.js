import * as THREE from 'three';
import { START, CABANA, POND, POSTE, CENA, ITEM_DEFS, clamp, mix, suave as smoothstep, altura as getHeight, noLago, colide } from './base.js';
import { resolveCollision } from './config.js';
import { Imagem, comum } from './render.js';
import { Mata } from './mata.js';
import { abre, andamento, espera } from './carrega.js';
const naCabana = (x, z) => Math.hypot(x - CABANA.x, z - CABANA.z) < CABANA.safeR;
import { Som } from './som.js';
import { Ambiente } from './ambiente.js';
import { buildMarcos } from './marcos.js';
import { createVulto } from './vulto.js';
import { createItens } from './itens.js';
import { DEFAULTS, loadSettings, saveSettings, resetSettings } from './settings.js';

const $ = (id) => document.getElementById(id);
const on = (el, ev, fn, opts) => el.addEventListener(ev, fn, opts);
const V = THREE.Vector3;

const toque = matchMedia('(pointer:coarse)').matches;
const TOTAL_ITENS = ITEM_DEFS.length;

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(56, 1, 0.05, 120);
const canvas = $('c');
const brilho = new THREE.Scene();
const im = new Imagem(canvas);
const mundo = new Mata(scene);

const som = new Som();
const amb = new Ambiente(som, toque);
let marcos;
let vulto;
let itens;

const J = { estado: 'carrega', t: 0 };
const eu = {
  x: START.x,
  z: START.z,
  ang: START.ang,
  a: START.ang,
  inc: 0,
  i: 0,
  vx: 0,
  vz: 0,
  v: 0,
  y: 0,
  alt: 1.56,
  baixo: false,
  corre: false,
  luz: true,
  lk: 1,
  pilha: 100,
  folego: 1,
  passo: 0,
  lado: 1,
  zoom: 1,
  quer: false,
  barulho: 0,
  claro: 0,
  medo: 0,
  moita: false,
  tremor: 0,
  bum0: 0,
  estalo: -99,
};
const tecla = {};
const ACAO = {
  KeyW: 'f',
  ArrowUp: 'f',
  KeyS: 't',
  ArrowDown: 't',
  KeyA: 'e',
  ArrowLeft: 'e',
  KeyD: 'd',
  ArrowRight: 'd',
  ShiftLeft: 'corre',
  ShiftRight: 'corre',
  KeyQ: 'zoom',
};
let joy = { x: 0, y: 0 };
let fuga = false;
let coletados = [];
let pertoItem = null;
let lendo = null;
let morre = null;
let cenaFim = 0;
let falha = 0;
let golpe = 0;
let cacaFx = 0;
let batFx = 0;
let pulso = 0;
let tsom = 0;
let piscaAte = 0;
let fecha = 0;
let avisoT = 0;
let toastT = 0;
const L = {};
const etapas = {};
let falas = {};
let filaFalas = [];
let proximaFala = 0;
let partida = 0;

const mola = (o, alvo, w, z, dt) => {
  o.v += ((alvo - o.p) * w * w - 2 * z * w * o.v) * dt;
  o.p += o.v * dt;
  return o.p;
};
const M = {
  a: { p: 0, v: 0 },
  i: { p: 0, v: 0 },
  r: { p: 0, v: 0 },
  f: { p: 0, v: 0 },
  l: { p: 0, v: 0 },
  pa: { p: 0, v: 0 },
  pi: { p: 0, v: 0 },
  pr: { p: 0, v: 0 },
  la: { p: eu.a, v: 0 },
  li: { p: eu.i, v: 0 },
};
let vfa = 0;
let vla = 0;
let bateu = 0;

const niveis = toque ? [720, 576, 468, 400] : [1000, 900, 760, 640, 540, 450];
let nv = toque ? 1 : 2;
let piso = nv;
let tpiso = 0;
let ruim = 0;
let bom = 0;
let ql = 0;
let lento = 0;

let settings = loadSettings();
let configFrom = 'capa';
const OLHA_BASE = 0.0021;
const TOUCH_OLHA = 0.0052;

function pct(n) {
  return `${Math.round(n * 100)}%`;
}

function applyFixedQuality(q) {
  im.alt = q === 'low' ? 540 : q === 'medium' ? 760 : 1000;
  im.tamanho(innerWidth, innerHeight);
}

function applySettings(s) {
  settings = s;
  som.setVolumes({ master: s.masterVol, amb: s.ambVol, sfx: s.sfxVol });
  document.body.classList.toggle('sem-fx', !s.cameraFx);
  if (s.quality === 'auto') ajusta();
  else applyFixedQuality(s.quality);
  syncSettingsUI(s);
}

function syncSettingsUI(s) {
  $('cfg-master').value = Math.round(s.masterVol * 100);
  $('cfg-master-n').textContent = pct(s.masterVol);
  $('cfg-amb').value = Math.round(s.ambVol * 100);
  $('cfg-amb-n').textContent = pct(s.ambVol);
  $('cfg-sfx').value = Math.round(s.sfxVol * 100);
  $('cfg-sfx-n').textContent = pct(s.sfxVol);
  $('cfg-mouse-sens').value = Math.round(s.mouseSens * 100);
  $('cfg-mouse-sens-n').textContent = `${s.mouseSens.toFixed(1)}×`;
  $('cfg-fov').value = Math.round(s.fov);
  $('cfg-fov-n').textContent = `${Math.round(s.fov)}°`;
  $('cfg-water-refl').checked = s.waterReflection;
  $('cfg-god-rays').checked = s.godRays;
  $('cfg-camera-fx').checked = s.cameraFx;
  $('cfg-invert-y').checked = s.invertY;
  for (const id of ['auto', 'low', 'medium', 'high']) {
    $(`cfg-q-${id}`)?.classList.toggle('ativo', s.quality === id);
  }
}

function patchSettings(partial) {
  Object.assign(settings, partial);
  saveSettings(settings);
  applySettings(settings);
}

function abreConfig(from) {
  configFrom = from;
  syncSettingsUI(settings);
  J.estado = 'config';
  tela('config');
}

function voltaConfig() {
  if (configFrom === 'pausa') {
    J.estado = 'pausa';
    tela('pausa');
  } else {
    J.estado = 'capa';
    tela('capa');
  }
}

function bindSettingsUI() {
  const bindVol = (id, key, labelId) => {
    on($(id), 'input', (e) => {
      const v = Number(e.target.value) / 100;
      $(labelId).textContent = pct(v);
      patchSettings({ [key]: v });
    });
  };
  bindVol('cfg-master', 'masterVol', 'cfg-master-n');
  bindVol('cfg-amb', 'ambVol', 'cfg-amb-n');
  bindVol('cfg-sfx', 'sfxVol', 'cfg-sfx-n');

  on($('cfg-mouse-sens'), 'input', (e) => {
    const v = clamp(Number(e.target.value) / 100, 0.4, 2);
    $('cfg-mouse-sens-n').textContent = `${v.toFixed(1)}×`;
    patchSettings({ mouseSens: v });
  });
  on($('cfg-fov'), 'input', (e) => {
    const v = clamp(Number(e.target.value), 55, 85);
    $('cfg-fov-n').textContent = `${v}°`;
    patchSettings({ fov: v });
  });

  for (const btn of document.querySelectorAll('.cfg-qual button')) {
    on(btn, 'click', () => {
      const q = btn.dataset.q;
      if (!q) return;
      patchSettings({ quality: q });
    });
  }

  on($('cfg-water-refl'), 'change', (e) => {
    patchSettings({ waterReflection: e.target.checked });
  });
  on($('cfg-god-rays'), 'change', (e) => {
    patchSettings({ godRays: e.target.checked });
  });
  on($('cfg-camera-fx'), 'change', (e) => {
    patchSettings({ cameraFx: e.target.checked });
  });
  on($('cfg-invert-y'), 'change', (e) => {
    patchSettings({ invertY: e.target.checked });
  });

  on($('cfg-reset'), 'click', () => {
    applySettings(resetSettings());
  });
  on($('cfg-voltar'), 'click', voltaConfig);
  on($('cfg-abrir-capa'), 'click', () => abreConfig('capa'));
  on($('cfg-abrir-pausa'), 'click', () => abreConfig('pausa'));
}

function ajusta() {
  if (settings.quality !== 'auto') {
    applyFixedQuality(settings.quality);
    return;
  }
  im.alt = niveis[clamp(nv, 0, niveis.length - 1)];
  im.tamanho(innerWidth, innerHeight);
}

const aviso = (s, d = 5) => {
  const e = $('aviso');
  e.textContent = s;
  e.className = 'v';
  clearTimeout(avisoT);
  avisoT = setTimeout(() => {
    e.className = '';
  }, d * 1000);
};

function escondeToastItem() {
  clearTimeout(toastT);
  toastT = 0;
  const el = $('item-toast');
  if (!el) return;
  el.classList.remove('v');
  el.hidden = true;
}

function mostraToastItem(def) {
  const el = $('item-toast');
  if (!el) return;
  $('toast-nome').textContent = def.name;
  $('toast-nota').textContent = def.note;
  clearTimeout(toastT);
  el.hidden = false;
  el.classList.remove('v');
  void el.offsetWidth;
  el.classList.add('v');
  toastT = setTimeout(escondeToastItem, 6500);
  if (!etapas.tab) etapas.tab = 1;
}

const BUSOLA = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];

function atualizaSlots() {
  const slots = $('slots')?.querySelectorAll('.slot');
  if (!slots) return;
  ITEM_DEFS.forEach((def, i) => {
    slots[i]?.classList.toggle('on', coletados.includes(def.id));
  });
}

function pulsaObjetivo() {
  const h = $('hud-tr');
  h?.classList.add('pulse');
  setTimeout(() => h?.classList.remove('pulse'), 2000);
}

function tela(n) {
  for (const s of document.querySelectorAll('.tela')) s.hidden = s.id !== `t-${n}`;
  document.body.dataset.tela = n || '';
  if (n) escondeToastItem();
  if (n && n !== 'le' && document.pointerLockElement) document.exitPointerLock();
}

async function prende() {
  if (toque) return;
  try {
    await $('c').requestPointerLock({ unadjustedMovement: true });
  } catch {
    try {
      await $('c').requestPointerLock();
    } catch {
      J.solto = true;
    }
  }
}

function hora() {
  const s = Math.floor(J.t);
  const d = (n) => String(n).padStart(2, '0');
  return `${d((s / 3600) | 0)}:${d(((s / 60) | 0) % 60)}:${d(s % 60)}`;
}

function placar() {
  $('rec').textContent = hora();
  const pilha = $('pilha');
  pilha.style.width = `${eu.pilha}%`;
  pilha.classList.toggle('low', eu.pilha < 20);
  $('folego-bar').style.width = `${clamp(eu.folego, 0, 1) * 100}%`;

  const bi = (Math.round(((eu.a + Math.PI) / (Math.PI / 4))) % 8 + 8) % 8;
  $('bussola').textContent = BUSOLA[bi];

  if (eu.moita && eu.baixo) $('postura').textContent = 'ESCONDIDO';
  else if (eu.baixo) $('postura').textContent = 'AGACHADO';
  else $('postura').textContent = 'EM PÉ';

  $('zoom').textContent = `OPT ${eu.zoom > 1.05 ? eu.zoom.toFixed(1) : '1.0'}`;

  const v = vulto?.viu ?? 0;
  $('olho').style.opacity = v > 0.04 ? 0.35 + 0.65 * clamp(v * 1.4) : 0;
  $('iris').setAttribute('r', 2 + 4 * clamp(v));
  $('olho').style.color =
    v >= 0.99 ? '#e5484d' : v >= 0.45 ? '#f0b35a' : '#8a9a92';

  const perto = J.estado === 'jogo' && itemTemPrioridade();
  $('mira').classList.toggle('alvo', !!perto);
  const pp = $('pickup-prompt');
  if (perto) {
    pp.textContent = `[E] ${pertoItem.name}`;
    pp.classList.add('v');
  } else if (J.estado === 'jogo' && portaPerto()) {
    pp.textContent = marcos.isPortaAberta() ? '[E] Fechar porta' : '[E] Abrir porta';
    pp.classList.add('v');
  } else pp.classList.remove('v');

  atualizaSlots();
}

function atualizaConta() {
  const n = coletados.length;
  $('n').textContent = `${n} / ${TOTAL_ITENS}`;
  $('obj').textContent = fuga || n >= TOTAL_ITENS
    ? 'Correr — Cabana Sul'
    : 'Recolher 7 itens';
  atualizaSlots();
  pulsaObjetivo();
}

function galeria() {
  J.estado = 'pausa';
  const g = $('pistas');
  g.replaceChildren(
    ...ITEM_DEFS.map((def) => {
      const ok = coletados.includes(def.id);
      const cor = `#${def.color.toString(16).padStart(6, '0')}`;
      const b = document.createElement('button');
      b.className = `campo-card${ok ? ' ok' : ''}`;
      b.type = 'button';
      b.disabled = !ok;
      const sw = document.createElement('div');
      sw.className = 'swatch';
      sw.style.background = ok ? cor : '#7de2b822';
      const nome = document.createElement('span');
      nome.className = 'nome';
      nome.textContent = def.name;
      const st = document.createElement('span');
      st.className = 'st';
      st.textContent = ok ? 'ENCONTRADO' : 'PENDENTE';
      b.append(sw, nome, st);
      b.onclick = () => abreLeitura(def, 'pausa');
      return b;
    }),
  );
  $('p-obj').textContent = $('obj').textContent;
  tela('pausa');
}

function abreLeitura(def, volta) {
  lendo = { def, volta };
  $('le-t').textContent = def.name;
  $('le-sub').textContent = def.lore || def.note;
  J.estado = 'le';
  J.desde = performance.now();
  for (const k in tecla) tecla[k] = 0;
  tela('le');
}

function fechaLeitura() {
  if (performance.now() - (J.desde ?? 0) < 350) return;
  const v = lendo?.volta;
  lendo = null;
  if (v === 'pausa') {
    galeria();
    return;
  }
  J.estado = 'jogo';
  tela('');
  prende();
  if (!etapas.tab) {
    etapas.tab = 1;
    aviso(toque ? 'Tab abre os registros de campo' : 'Tab abre a mochila / registros de campo', 5);
  }
}

function flash() {
  $('flash').className = '';
  void $('flash').offsetWidth;
  $('flash').className = 'v';
}

function portaPerto() {
  return marcos && Math.hypot(eu.x - CABANA.doorX, eu.z - CABANA.doorZ) < 2;
}

function itemTemPrioridade() {
  if (!pertoItem) return false;
  if (!portaPerto() || !Number.isFinite(pertoItem.x) || !Number.isFinite(pertoItem.z)) return true;
  return Math.hypot(eu.x - pertoItem.x, eu.z - pertoItem.z) <= Math.hypot(eu.x - CABANA.doorX, eu.z - CABANA.doorZ);
}

function interagePortaOuItem() {
  if (J.estado !== 'jogo') return;
  if (itemTemPrioridade()) {
    coletaItem();
  } else if (portaPerto()) {
    marcos.togglePorta();
    som.toca('range');
    vulto.ouvir(CABANA.doorX, CABANA.doorZ, 24);
  } else if (pertoItem) coletaItem();
}

function coletaItem() {
  if (!pertoItem || J.estado !== 'jogo') return;
  const item = pertoItem;
  if (!itens.collect(item)) return;
  coletados.push(item.id);
  som.toca('galho', { vol: 0.55, taxa: 1.15, eco: 0.25 });
  flash();
  if (item.id === 'pilhas') {
    eu.pilha = clamp(eu.pilha + 38, 0, 100);
    aviso('Pilhas recuperadas — lanterna recarregada', 4);
  }
  vulto.itensColetados = coletados.length;
  vulto.ouvir(item.x, item.z, 20 + coletados.length * 2);
  atualizaConta();
  mostraToastItem(item);
  if (coletados.length >= TOTAL_ITENS && !fuga) {
    fuga = true;
    vulto.setFuga(true);
    marcos.update(0, J.t, true);
    $('obj').textContent = 'Correr — Cabana Sul';
    aviso('Corra para a Cabana Sul antes que ele te alcance!', 6);
    som.toca('susto', { vol: 0.75, eco: 0.35 });
    eu.tremor = 0.9;
  }
  pertoItem = itens.getNear(eu.x, eu.z, 2.4);
}

function estadoMeu() {
  return {
    x: eu.x,
    z: eu.z,
    ang: eu.a,
    vx: eu.vx,
    vz: eu.vz,
    dirX: -Math.sin(eu.a),
    dirZ: -Math.cos(eu.a),
    luz: eu.luz && eu.lk > 0.2,
    barulho: eu.barulho,
    claro: eu.claro,
    baixo: eu.baixo,
    moita: eu.moita,
    correndo: eu.corre,
  };
}

function anda(dt) {
  const g = (k) => (tecla[k] ? 1 : 0);
  let mx = g('d') - g('e') + joy.x;
  let mz = g('f') - g('t') + joy.y;
  const n = Math.hypot(mx, mz);
  if (n > 1) {
    mx /= n;
    mz /= n;
  }
  const querCorre = (tecla.corre || joy.corre) && mz > 0.1 && !eu.baixo && n > 0.1;
  eu.corre = querCorre && (eu.folego > 0.02 || fuga);
  eu.folego = clamp(eu.folego + dt * (eu.corre ? -0.1 : 0.13));
  let v = eu.baixo ? 0.85 : eu.corre ? (eu.folego > 0.03 ? 4.05 : 3.45) : 1.75;
  if (mz < -0.1) v *= 0.75;
  v *= 1 - (0.35 * (eu.zoom - 1)) / 1.3;
  if (noLago(eu.x, eu.z, 0.2)) v *= 0.55;

  const s = Math.sin(eu.ang);
  const c = Math.cos(eu.ang);
  const tx = (mx * c - mz * s) * v;
  const tz = (-mx * s - mz * c) * v;
  const k = 1 - Math.exp(-dt * (eu.corre ? 5 : 8));
  eu.vx += (tx - eu.vx) * k;
  eu.vz += (tz - eu.vz) * k;

  const pos = { x: eu.x + eu.vx * dt, z: eu.z + eu.vz * dt };
  colide(pos, 0.24);
  if (Math.abs(pos.x - CABANA.x) < 4 && Math.abs(pos.z - CABANA.z) < 5) resolveCollision(pos, 0.24);
  const real = Math.hypot(pos.x - eu.x, pos.z - eu.z);
  eu.x = pos.x;
  eu.z = pos.z;
  eu.v = real / Math.max(dt, 1e-4);

  eu.passo += real / (eu.corre ? 1.18 : eu.baixo ? 0.55 : 0.74);
  if (eu.passo > 1) {
    eu.passo -= 1;
    eu.lado *= -1;
    if (som.pronto) som.passo(eu.corre ? 'correr' : 'passo', eu.corre ? 0.6 : eu.baixo ? 0.13 : 0.42);
    eu.bum0 = eu.corre ? 1 : eu.baixo ? 0.12 : 0.42;
  }

  eu.barulho = eu.v < 0.15 ? 0.6 : eu.corre ? 14 : eu.baixo ? 1.6 : 5;
  if (mundo?.estalos) {
    for (const e of mundo.estalos) {
      if (e.ok && eu.v > 0.2 && Math.hypot(e.x - eu.x, e.z - eu.z) < 0.34) {
        e.ok = false;
        setTimeout(() => {
          e.ok = true;
        }, 9000);
        if (!eu.baixo || Math.random() < 0.35) {
          amb.quebra(eu.baixo ? 0.35 : 0.8);
          vulto.ouvir(eu.x, eu.z, 30);
          eu.estalo = J.t;
          if (!etapas.g1) {
            etapas.g1 = 1;
            aviso('Galho seco estalou — agache ou contorne', 5);
          }
        }
      }
    }
  }
  if (J.t - eu.estalo < 0.5) eu.barulho = eu.baixo ? 7 : 17;

  eu.alt += ((eu.baixo ? 0.82 : 1.56) - eu.alt) * (1 - Math.exp(-dt * 7));
  let m = 9;
  if (mundo?.moitas) {
    for (const p of mundo.moitas) {
      const d = (p.x - eu.x) ** 2 + (p.z - eu.z) ** 2;
      if (d < m) m = d;
    }
  }
  eu.moita = m < 1.7;
}

function atualizaClaro() {
  let c = 0;
  if (marcos?.poste?.k > 0) {
    const d2 = (marcos.poste.x - eu.x) ** 2 + (marcos.poste.z - eu.z) ** 2;
    if (d2 < marcos.poste.alc ** 2) c += 2.2 / (d2 + 6);
  }
  if (marcos?.lamp?.k > 0.05) {
    const d2 = (marcos.lamp.x - eu.x) ** 2 + (marcos.lamp.z - eu.z) ** 2;
    if (d2 < marcos.lamp.alc ** 2) c += 3.5 / (d2 + 4);
  }
  if (eu.luz && eu.lk > 0.15) c += 0.65;
  eu.claro = mix(eu.claro, clamp(c * 1.4), 0.14);
}

function lanterna(dt) {
  if (eu.luz) {
    eu.pilha = Math.max(0, eu.pilha - dt * 0.11);
    if (eu.pilha <= 0) {
      eu.luz = false;
      aviso('Lanterna sem pilha', 4);
    }
  }
  let k = eu.luz ? 1 : 0;
  if (J.t < piscaAte) k *= Math.random() < 0.35 ? 0.6 : 0.02;
  if (eu.pilha < 18 && Math.sin(J.t * 3.1) * Math.sin(J.t * 7.7) > 0.88) k *= 0.35;
  if (fuga && J.estado === 'jogo' && Math.sin(J.t * 2.3) * Math.sin(J.t * 5.9) > 0.8) k *= 0.32;
  eu.lk += (k - eu.lk) * (1 - Math.exp(-dt * 45));
  return 15 * eu.lk;
}

function camera(dt) {
  const z = eu.quer ? 2.3 : 1;
  eu.zoom += (z - eu.zoom) * (1 - Math.exp(-dt * 7));
  const bar = J.estado === 'capa' ? 1 : mix(0.76, 0.95, clamp((eu.zoom - 1) / 1.3));
  const half = Math.tan((settings.fov * Math.PI) / 180 / 2);
  cam.fov = (2 * Math.atan(half / bar / eu.zoom) * 180) / Math.PI;

  const n2 = Math.max(1, Math.ceil(dt / 0.006));
  const h = dt / n2;
  const preso = J.estado !== 'jogo';
  const s0 = Math.sin(eu.a);
  const c0 = Math.cos(eu.a);
  const fre = -(eu.vx * s0 + eu.vz * c0);
  const lad = eu.vx * c0 - eu.vz * s0;
  const af = (fre - vfa) / dt;
  const al = (lad - vla) / dt;
  vfa = fre;
  vla = lad;

  {
    const q = Math.hypot(eu.vx, eu.vz);
    const falta = q > 1.2 && eu.v < q * 0.55;
    if (falta && !bateu) {
      const k = clamp(q / 3.5, 0.25, 1);
      M.pi.v += 1.5 * k;
      M.pr.v += (Math.random() < 0.5 ? -1 : 1) * 1.3 * k;
      M.pa.v += (Math.random() - 0.5) * 1.6 * k;
      M.f.v -= 0.8 * k;
    }
    bateu = falta ? 0.35 : Math.max(0, bateu - dt);
  }
  if (eu.bum0) {
    const k = eu.bum0;
    const l = eu.lado;
    eu.bum0 = 0;
    M.pi.v -= 0.3 * k;
    M.pr.v += 0.26 * k * l;
    M.pa.v += 0.16 * k * l * (0.6 + Math.random() * 0.8);
    M.l.v -= 0.3 * k;
  }

  for (let q = 0; q < n2; q++) {
    if (preso) {
      eu.a += (eu.ang - eu.a) * (1 - Math.exp(-h * 19));
      eu.i += (eu.inc - eu.i) * (1 - Math.exp(-h * 19));
      M.a.v = 0;
      M.i.v = 0;
    } else {
      M.a.p = eu.a;
      M.i.p = eu.i;
      eu.a = mola(M.a, eu.ang, 21, 0.74, h);
      eu.i = mola(M.i, eu.inc, 21, 0.74, h);
    }
    mola(M.r, clamp(-M.a.v * 0.022, -0.07, 0.07) - clamp(lad * 0.012, -0.03, 0.03), 9, 0.55, h);
    mola(M.f, clamp(-af * 0.012, -0.07, 0.07), 8, 0.5, h);
    mola(M.l, 0, 26, 0.32, h);
    mola(M.pa, 0, 24, 0.26, h);
    mola(M.pi, 0, 27, 0.27, h);
    mola(M.pr, 0, 23, 0.25, h);
    mola(M.la, eu.a, preso ? 20 : 12.5, 0.62, h);
    mola(M.li, eu.i, preso ? 20 : 12.5, 0.62, h);
  }

  eu.tremor = Math.max(0, eu.tremor - dt * 0.35);
  const cansaco = Math.max(0, 1 - eu.folego - 0.25);
  const medoTreme = Math.max(0, eu.medo - 0.28);
  const f = 0.005 * medoTreme + 0.014 * eu.tremor + 0.0035 * cansaco;
  const n = (a, b, c) => Math.sin(J.t * a + c) * 0.6 + Math.sin(J.t * b + c * 2.1) * 0.4;
  const mv = clamp(eu.v / 2) * (eu.corre ? 2.1 : 1);
  const w = (eu.passo + (eu.lado > 0 ? 1 : 0)) * Math.PI;
  const ar = Math.sin(J.t * (1.35 + 3.6 * cansaco)) * (0.007 * cansaco);
  const y = getHeight(eu.x, eu.z);
  eu.y = eu.y == null || Math.abs(eu.y - y) > 2 ? y : mix(eu.y, y, 1 - Math.exp(-dt * 9));

  const sx = Math.sin(w) * 0.026 * mv;
  const sz = M.f.p;
  cam.position.set(
    eu.x + Math.cos(eu.a) * sx - Math.sin(eu.a) * sz,
    eu.y + eu.alt - Math.abs(Math.sin(w)) * 0.03 * mv + M.l.p * 0.1 + ar * 0.5,
    eu.z - Math.sin(eu.a) * sx - Math.cos(eu.a) * sz,
  );
  cam.rotation.set(
    eu.i + n(1.7, 4.3, 1) * f + Math.sin(w * 2) * 0.0065 * mv + M.pi.p + ar * 0.35 - M.f.p * 0.45,
    eu.a + n(1.3, 3.7, 4) * f + Math.sin(w) * 0.012 * mv + M.pa.p,
    n(0.9, 2.9, 2) * f * 1.2 + Math.sin(w) * 0.014 * mv + M.r.p + M.pr.p,
    'YXZ',
  );
}

const lp = new V();
const ld = new V();

function posLanterna() {
  const w = (eu.passo + (eu.lado > 0 ? 1 : 0)) * Math.PI;
  const mv = clamp(eu.v / 2) * (eu.corre ? 1.8 : 1);
  const a = M.la.p - eu.a;
  const b = M.li.p - eu.i;
  lp.set(0.22 + 0.012 * Math.sin(w) * mv, -0.17 + 0.014 * Math.sin(w * 2) * mv, -0.02)
    .applyQuaternion(cam.quaternion)
    .add(cam.position);
  ld.set(
    -Math.tan(clamp(a, -0.6, 0.6) + 0.018 * Math.sin(w + 0.8) * mv),
    Math.tan(clamp(b, -0.6, 0.6) + 0.022 * Math.sin(w * 2 + 0.5) * mv + 0.03),
    -1,
  )
    .normalize()
    .applyQuaternion(cam.quaternion);
}

function sons(dt) {
  if (!som.pronto) return;
  const acabou = morre?.t > 1.4;
  const v = vulto?.viu ?? 0;
  const pd = vulto?.dist ?? 99;
  const cac = vulto?.state === 'cacando' ? 1 : 0;
  const alvo = acabou
    ? 0
    : clamp(Math.max(cac, v * 0.8, pd < 9 ? (1 - pd / 9) * 0.7 : 0, fuga ? 1 : 0));
  eu.medo += (alvo - eu.medo) * (1 - Math.exp(-dt * (acabou ? 4 : alvo > eu.medo ? 2.2 : 0.5)));

  pulso -= dt;
  if (pulso < 0) {
    pulso = mix(0.98, 0.56, eu.medo);
    if (eu.medo > 0.3 && !acabou) {
      batFx = 1;
      som.toca('coracao', { vol: 0.8 * smoothstep(0.3, 0.9, eu.medo), taxa: mix(1, 1.6, eu.medo) });
    }
  }

  const vx = vulto?.mesh?.position.x ?? 0;
  const vz = vulto?.mesh?.position.z ?? 0;
  amb.anda(dt, eu, {
    gente: [{ x: vx, z: vz }],
    caca: cac || (fuga && !naCabana(eu.x, eu.z)),
    fim: acabou,
  });

  if ((tsom += dt) < 0.04) return;
  tsom = 0;
  const ar = acabou ? 0 : smoothstep(0.12, 0.55, 1 - eu.folego);
  const cor = eu.corre && eu.v > 1.5;
  const somOk = acabou ? 0 : 1;
  L.ofega?.vol(cor ? 0.9 * ar : 0, cor ? 0.35 : 0.2);
  L.folego?.vol(cor ? 0 : 0.8 * ar, 0.3);
  L.medo?.vol(somOk * (1 - ar) * 0.5 * smoothstep(0.3, 0.6, eu.medo), 0.4);
  L.calma?.vol(somOk * (1 - ar) * 0.22 * (1 - smoothstep(0.2, 0.5, eu.medo)), 0.5);

  const dir = new V(0, 0, -1).applyQuaternion(cam.quaternion);
  som.ouvido(cam, dir);
}

function morrendo(dt) {
  morre.t += dt;
  eu.vx = eu.vz = eu.v = 0;
  eu.tremor = 1;
  falha = morre.t < 0.5 ? 1 : 0.35;
  if (morre.t > 0.55) {
    const k = smoothstep(0.55, 1.05, morre.t);
    eu.alt = mix(1.56, 0.16, k * k);
    morre.rol = k * 1.35;
    if (!morre.q) {
      morre.q = 1;
      som.toca('queda', { vol: 1 });
    }
  }
  fecha = 1 - smoothstep(1.5, 2.3, morre.t);
  if (morre.t > 2.5 && !morre.fim) {
    morre.fim = 1;
    tela('morte');
  }
}

function vitoriaAnim(dt) {
  cenaFim += dt;
  eu.v = 0;
  if (marcos.isPortaAberta()) marcos.togglePorta();
  if (cenaFim > 1.2 && !etapas.fimSom) {
    etapas.fimSom = 1;
    som.toca('queda', { vol: 0.6, taxa: 0.9 });
  }
  if (cenaFim > 2.8 && !etapas.fimTela) {
    etapas.fimTela = 1;
    $('fim-h').textContent = 'REFÚGIO ALCANÇADO';
    $('fim-p').textContent = 'Daniel tranca a porta da Cabana Sul. Do lado de fora, os passos param junto à janela e depois somem na neblina. Na fita da câmera estão os sete registros de Helena, Marcos e Tadeu — e a prova de que a mata de Mogi das Cruzes nunca devolve quem entra sem sair antes do amanhecer.';
    $('fim-n').textContent = `OBJETOS // ${coletados.length}/${TOTAL_ITENS}`;
    tela('fim');
  }
}

function capaAnim(dt) {
  const t = J.t;
  eu.x = POND.x + 14 * Math.sin(t * 0.06);
  eu.z = POND.z + 10 + 5 * Math.cos(t * 0.045);
  eu.ang = Math.atan2(POND.x - eu.x, POND.z - eu.z) + 0.12 * Math.sin(t * 0.11);
  eu.inc = 0.02 * Math.sin(t * 0.13);
  eu.a = eu.ang;
  eu.i = eu.inc;
  eu.alt = 1.35;
  eu.luz = false;
  eu.v = 0;
}

function checaVitoria() {
  if (!fuga || J.estado !== 'jogo') return;
  if (Math.abs(eu.x - CABANA.x) < 1.5 && eu.z > CABANA.doorZ + 0.5 && eu.z < CABANA.z + 2.4) {
    J.estado = 'fim';
    cenaFim = 0;
    eu.corre = false;
    eu.vx = eu.vz = 0;
    marcos.update(0, J.t, true);
  }
}

const vultoCb = {
  onStep: (x, z, correndo) => som.toca(correndo ? 'correr' : 'passo', {
    taxa: 0.68 + Math.random() * 0.1,
    p: { x, y: getHeight(x, z) + 0.6, z, perto: 4.5, cai: 1.15 },
  }),
  onSuspect: () => aviso('Algo se moveu entre as árvores…', 4),
  onSpotted: () => {
    golpe = 1;
    eu.tremor = 1;
    falha = Math.max(falha, 0.6);
    aviso('Ele te viu — apague a lanterna e corra!', 5);
    som.toca('baque', { vol: 1, cada: 3 });
    som.toca('susto', { vol: 0.65, eco: 0.35, cada: 3 });
  },
  onLost: () => aviso('Você o despistou… por enquanto', 4),
  onCatch: () => {
    if (morre || J.estado !== 'jogo') return;
    morre = { t: 0 };
    J.estado = 'morte';
    som.toca('baque', { vol: 1 });
    som.toca('susto', { vol: 0.9, eco: 0.3 });
    golpe = 1;
  },
};

function reinicia(novo) {
  fuga = false;
  coletados = [];
  falas = {};
  filaFalas = ['Daniel: O portão atrás de mim está acorrentado. Preciso achar os 7 pertences da equipe.'];
  proximaFala = J.t + 10;
  partida++;
  morre = null;
  cenaFim = 0;
  pertoItem = null;
  eu.pilha = novo ? 100 : Math.max(eu.pilha, 40);
  eu.folego = 1;
  eu.medo = 0;
  Object.assign(eu, {
    x: START.x,
    z: START.z,
    ang: START.ang,
    a: START.ang,
    inc: 0,
    i: 0,
    vx: 0,
    vz: 0,
    baixo: false,
    luz: true,
    lk: 1,
  });
  itens.reset();
  vulto.reset();
  vulto.itensColetados = 0;
  marcos.porta.rotation.y = 0;
  if (marcos.isPortaAberta()) marcos.togglePorta();
  $('obj').textContent = 'Recolher 7 itens';
  atualizaConta();
  fecha = falha = golpe = 0;
  im.zera = true;
  J.estado = 'jogo';
  tela('');
  prende();
  som.c?.resume();
}

async function joga(novo) {
  if (!som.pronto) {
    $('ir').textContent = 'Abrindo…';
    await som.liga();
    L.calma = som.laco('calma', 0);
    L.medo = som.laco('medo', 0);
    L.ofega = som.laco('ofega', 0);
    L.folego = som.laco('folego', 0);
    amb.liga();
    $('ir').textContent = 'Entrar na mata';
  }
  reinicia(!!novo);
  const rodada = partida;
  setTimeout(() => {
    if (rodada === partida && J.estado === 'jogo') aviso(
      toque ? 'Arraste: esquerda andar, direita olhar. Botões à direita.' : 'WASD andar, mouse olhar, F lanterna, C agachar, E pegar', 8,
    );
  }, 1200);
}

let ant = 0;

function quadro(ms) {
  requestAnimationFrame(quadro);
  const real = (ms - ant) / 1000;
  ant = ms;
  const dt = Math.min(0.05, Math.max(0.001, real));
  if (J.estado === 'pausa' || J.estado === 'carrega' || J.estado === 'config') return;

  if (settings.quality === 'auto' && real < 0.2) {
    lento += real;
    if (++ql >= 45 || lento > 0.8) {
      const m = lento / ql;
      ql = lento = 0;
      J.fps = 1 / m;
      if (m > 0.0195) {
        bom = 0;
        if ((++ruim > 1 || m > 0.03) && nv < niveis.length - 1) {
          ruim = 0;
          piso = ++nv;
          tpiso = ms;
          ajusta();
        }
      } else {
        ruim = 0;
        if (
          ++bom > 6 &&
          nv > (ms - tpiso < 90000 ? piso : toque ? 1 : 0)
        ) {
          bom = 0;
          nv--;
          ajusta();
        }
      }
    }
  }

  J.t += dt;
  fecha = Math.min(1, fecha + dt * 0.8);
  falha = Math.max(0, falha - dt * 1.4);
  golpe = Math.max(0, golpe - dt * 1.1);
  batFx *= Math.exp(-dt * 5);
  cacaFx += ((vulto?.state === 'cacando' ? mix(0.55, 1, smoothstep(16, 3, vulto.dist)) : 0) - cacaFx) *
    (1 - Math.exp(-dt * 5));

  if (J.estado === 'jogo') {
    anda(dt);
    const registraFala = (chave, condicao, texto) => {
      if (!falas[chave] && condicao) { falas[chave] = true; filaFalas.push(texto); }
    };
    registraFala('lago', Math.hypot(eu.x - POND.x, eu.z - POND.z) < POND.r + 6, 'O lago... a bússola do Tadeu apontava para cá.');
    registraFala('bonecos', Math.hypot(eu.x - CENA.boneco.x, eu.z - CENA.boneco.z) < 7, 'Bonecos de graveto pendurados na trilha. Isso não foi a equipe.');
    registraFala('cabana', coletados.length < TOTAL_ITENS && naCabana(eu.x, eu.z), 'A Cabana Sul. Helena escreveu que ele não entra aqui — preciso terminar de achar tudo lá fora.');
    if (J.t >= proximaFala && filaFalas.length) {
      aviso(filaFalas.shift(), 7);
      proximaFala = J.t + 8;
    }
    atualizaClaro();
    pertoItem = itens.getNear(eu.x, eu.z, 2.35);
    vulto.update(dt, J.t, estadoMeu(), vultoCb);
    checaVitoria();
  } else if (J.estado === 'capa') capaAnim(dt);
  else if (J.estado === 'morte') morrendo(dt);
  else if (J.estado === 'fim' && !etapas.fimTela) vitoriaAnim(dt);

  camera(dt);
  if (morre?.rol) cam.rotateZ(morre.rol);
  cam.clearViewOffset();

  marcos?.update(dt, J.t, fuga);
  itens?.update(dt, J.t);

  const lant = lanterna(dt);
  posLanterna();
  sons(dt);

  placar();
  comum.T.value = J.t;
  im.sombras(marcos.luzes().filter((l) => l.k > 0.01), []);
  cam.aspect = im.W / im.H;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  mundo.atualiza(cam);
  im.desenha(scene, brilho, cam, {
    dt, lant, lp, ld, susto: [golpe * golpe, cacaFx < 0.004 ? 0 : cacaFx, batFx],
    bar: 1, foco: 0, wb: [1, 1], rola: new THREE.Vector2(),
    fecha, falha, zoom: eu.zoom, fx: settings.cameraFx,
  });
}

on($('ir'), 'click', () => joga(true));
on($('denovo'), 'click', () => joga(false));
on($('denovo2'), 'click', () => {
  J.estado = 'capa';
  tela('capa');
});
on($('outra'), 'click', () => joga(true));
on($('segue'), 'click', () => {
  J.estado = 'jogo';
  tela('');
  prende();
  som.c?.resume();
});
on($('t-le'), 'click', (e) => {
  if (e.target.id === 'le-fechar' || e.target === $('t-le')) fechaLeitura();
});
on($('le-fechar'), 'click', fechaLeitura);
on($('pickup-prompt'), 'click', interagePortaOuItem);

const pausa = () => {
  if (J.estado === 'jogo') {
    galeria();
    som.c?.suspend();
    for (const k in tecla) tecla[k] = 0;
  }
};
on(document, 'pointerlockchange', () => {
  if (!document.pointerLockElement && !J.solto && !toque) pausa();
});
on(window, 'blur', () => {
  if (J.estado === 'jogo') pausa();
});

const acende = () => {
  if (eu.pilha <= 0) return;
  eu.luz = !eu.luz;
  som.toca('galho', { vol: 0.05, taxa: 3 });
};

on(window, 'keydown', (e) => {
  if (J.estado === 'config') {
    if (e.code === 'Escape' && !e.repeat) {
      e.preventDefault();
      voltaConfig();
    }
    return;
  }
  if (J.estado === 'le') {
    if (!e.repeat) {
      e.preventDefault();
      fechaLeitura();
    }
    return;
  }
  if (e.code === 'Tab') {
    e.preventDefault();
    if (J.estado === 'jogo') pausa();
    else if (J.estado === 'pausa') $('segue').click();
    return;
  }
  if (J.estado === 'pausa') return;
  const a = ACAO[e.code];
  if (a) {
    tecla[a] = 1;
    if (a === 'zoom') eu.quer = true;
    e.preventDefault();
  }
  if (e.repeat || J.estado !== 'jogo') return;
  if (e.code === 'KeyF') acende();
  if (e.code === 'KeyE') interagePortaOuItem();
  if (e.code === 'KeyC' || e.code === 'Space') {
    eu.baixo = !eu.baixo;
    e.preventDefault();
  }
  if (e.code === 'Escape' && J.solto) pausa();
});
on(window, 'keyup', (e) => {
  const a = ACAO[e.code];
  if (a) {
    tecla[a] = 0;
    if (a === 'zoom') eu.quer = false;
  }
});

const olha = (dx, dy, k) => {
  if (J.estado !== 'jogo') return;
  const sens = k * settings.mouseSens;
  const s = sens / eu.zoom;
  const ySign = settings.invertY ? 1 : -1;
  eu.ang -= dx * s;
  eu.inc = clamp(eu.inc + ySign * dy * s, -1.35, 1.35);
};
on(window, 'mousemove', (e) => {
  if (document.pointerLockElement || (J.solto && !toque))
    olha(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160), OLHA_BASE);
});
on($('c'), 'mousedown', (e) => {
  if (e.button === 2) eu.quer = true;
  else if (J.estado === 'jogo' && !document.pointerLockElement) prende();
});
on(window, 'mouseup', (e) => {
  if (e.button === 2) eu.quer = false;
});
on(window, 'contextmenu', (e) => e.preventDefault());

{
  let ded = null;
  let ol = null;
  const cnv = $('c');
  on(
    cnv,
    'touchstart',
    (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.clientX < innerWidth * 0.42 && !ded) ded = { id: t.identifier, x: t.clientX, y: t.clientY };
        else if (!ol) ol = { id: t.identifier, x: t.clientX, y: t.clientY };
      }
    },
    { passive: false },
  );
  on(
    cnv,
    'touchmove',
    (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (ded?.id === t.identifier) {
          const x = (t.clientX - ded.x) / 52;
          const y = (ded.y - t.clientY) / 52;
          const n = Math.max(1, Math.hypot(x, y));
          joy.x = x / n;
          joy.y = y / n;
          joy.corre = Math.hypot(x, y) > 1.7;
        }
        if (ol?.id === t.identifier) {
          olha(t.clientX - ol.x, t.clientY - ol.y, TOUCH_OLHA);
          ol.x = t.clientX;
          ol.y = t.clientY;
        }
      }
    },
    { passive: false },
  );
  const solta = (e) => {
    for (const t of e.changedTouches) {
      if (ded?.id === t.identifier) {
        ded = null;
        joy = { x: 0, y: 0 };
      }
      if (ol?.id === t.identifier) ol = null;
    }
  };
  on(cnv, 'touchend', solta);
  on(cnv, 'touchcancel', solta);
  on($('b-luz'), 'click', acende);
  on($('b-baixo'), 'click', () => {
    eu.baixo = !eu.baixo;
  });
  on($('b-zoom'), 'click', () => {
    eu.quer = !eu.quer;
  });
  if (toque) document.body.classList.add('toque');
}

on(window, 'resize', ajusta);
bindSettingsUI();
applySettings(settings);

(async () => {
  try {
    espera(50);
    await abre();
    const bar = setInterval(() => { $('carga').style.transform = `scaleX(${Math.min(0.95, andamento())})`; }, 90);
    await Promise.all([mundo.monta(), som.carrega()]);
    marcos = await buildMarcos(scene, brilho, mundo);
    // O material do lago usa o tempo no fragmento; compartilha o mesmo uniforme do renderer.
    scene.traverse((obj) => {
      const mat = obj.material;
      if (mat?.fragmentShader?.includes('float onda=texture(ruido3') && !/uniform float T\s*;/.test(mat.fragmentShader)) {
        mat.fragmentShader = mat.fragmentShader.replace('uniform vec3 fonte;', 'uniform vec3 fonte; uniform float T;');
        mat.needsUpdate = true;
      }
    });
    itens = await createItens(scene, brilho);
    vulto = createVulto(scene, brilho);
    applySettings(settings);
    clearInterval(bar);
    $('carga').style.transform = 'scaleX(1)';
    setTimeout(() => {
      J.estado = 'capa';
      tela('capa');
      mundo.afina();
    }, 400);
    ajusta();
    requestAnimationFrame(quadro);
  } catch (e) {
    console.error(e);
    $('erro').hidden = false;
    $('erro').textContent = `Não foi possível abrir: ${e.message}`;
  }
})();