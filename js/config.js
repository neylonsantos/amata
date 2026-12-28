// Contratos compartilhados — L0 (terreno, marcos, itens, colisão estática)

export const WORLD_LIMIT = 56;

export const POND = { x: 0, z: -13, r: 8.4, waterY: -0.32 };

export const CABANA = { x: 0, z: 36, doorX: 0, doorZ: 33.2, safeR: 5.5 };

export const POSTE = { x: 2.8, z: 45 };

export const START = { x: 0, z: 47, ang: 0 };

export const ITEM_DEFS = [
  { id: 'bussola', name: 'Bússola Quebrada', color: 0xf0c265, shape: 'disc', note: 'A agulha imóvel aponta para o lago.', lore: 'Na primeira noite, a neblina fechou sobre a trilha. Tadeu anotou que a bússola travou apontando para o lago, mesmo quando ele girou a caixa nas mãos.' },
  { id: 'chave', name: 'Chave Enferrujada', color: 0xd99b52, shape: 'key', note: 'Na etiqueta gasta ainda se lê: Tadeu — refúgio.', lore: 'A chave da Cabana Sul traz a etiqueta “Tadeu — refúgio”. Foi o único lugar onde os três passaram a noite sem serem alcançados.' },
  { id: 'diario', name: 'Diário Rasgado', color: 0xe6dcc8, shape: 'book', note: 'Helena escreveu depressa, com a mão trêmula.', lore: 'Na segunda noite, Helena escreveu que o Vulto caça luz e som. Apagar a lanterna e se esconder no mato pode enganá-lo. Ela também registrou que ele nunca atravessa a soleira da Cabana Sul.' },
  { id: 'foto', name: 'Foto Desbotada', color: 0xd8d0c5, shape: 'photo', note: 'Há alguém alto demais entre as árvores ao fundo.', lore: 'Helena, Marcos e Tadeu posam na entrada da trilha em Mogi das Cruzes, antes de a expedição desaparecer. Entre as árvores ao fundo, uma silhueta alta demais observa os três.' },
  { id: 'radio', name: 'Rádio Portátil', color: 0x7cb8a6, shape: 'radio', note: 'A última gravação quase se perde no chiado.', lore: 'No meio do chiado, a voz de Helena conta os pertences que a equipe largou durante a corrida. Galhos quebram ao redor, cada vez mais perto, antes de a gravação terminar.' },
  { id: 'pilhas', name: 'Pilhas Reservas', color: 0xf2b84b, shape: 'battery', note: 'O kit de emergência ainda tem carga.', lore: 'As pilhas estão presas com fita a um bilhete de Marcos. Ele avisa que o portão sul foi acorrentado por fora e pede que guardem a luz para a volta.' },
  { id: 'medalhao', name: 'Medalhão de Prata', color: 0xc9d9e8, shape: 'locket', note: 'O medalhão de Helena está gelado ao toque.', lore: 'O medalhão de prata de Helena está frio demais para ter ficado ao relento. Dentro, gravada sob uma fotografia desbotada, está a data 14/10/1998.' },
];

export function seedRand(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

export function mix(a, b, t) {
  return a + (b - a) * t;
}

function hash2D(ix, iy, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1274126177);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function valueNoise2D(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);
  return (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy;
}

export function fbm2D(x, y, seed, octaves) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += valueNoise2D(x * freq, y * freq, seed + i * 17) * amp;
    norm += amp;
    freq *= 2.02;
    amp *= 0.5;
  }
  return (val / norm) * 2 - 1;
}

export function getHeight(x, z) {
  const hills = fbm2D(x * 0.032, z * 0.032, 101, 3) * 2.4;
  const bumps = fbm2D(x * 0.14, z * 0.14, 211, 2) * 0.35;
  const raw = hills + bumps;
  const dPond = Math.hypot(x - POND.x, z - POND.z);
  if (dPond < POND.r + 5.5) {
    const k = 1 - smoothstep(POND.r - 1.5, POND.r + 5.5, dPond);
    const basin = POND.waterY - 0.58 * (1 - smoothstep(0, POND.r, dPond));
    return raw * (1 - k) + basin * k;
  }
  return raw;
}

export function getNormal(x, z, e = 0.3) {
  const a = getHeight(x - e, z) - getHeight(x + e, z);
  const b = getHeight(x, z - e) - getHeight(x, z + e);
  const l = Math.hypot(a, 2 * e, b) || 1;
  return [a / l, (2 * e) / l, b / l];
}

export function naCabana(x, z) {
  return Math.hypot(x - CABANA.x, z - CABANA.z) < CABANA.safeR;
}

export function noLago(x, z, pad = 0) {
  return Math.hypot(x - POND.x, z - POND.z) < POND.r + pad;
}

export const OBSTACLES = [];

export function addObstacle(x, z, r) {
  OBSTACLES.push({ x, z, r });
}

export function resolveCollision(pos, r) {
  let hit = null;
  for (const o of OBSTACLES) {
    const dx = pos.x - o.x;
    const dz = pos.z - o.z;
    const d = Math.hypot(dx, dz);
    const minD = o.r + r;
    if (d < minD && d > 1e-4) {
      hit = o;
      const push = (minD - d) / d;
      pos.x += dx * push;
      pos.z += dz * push;
    }
  }
  pos.x = clamp(pos.x, -WORLD_LIMIT, WORLD_LIMIT);
  pos.z = clamp(pos.z, -WORLD_LIMIT, WORLD_LIMIT);
  return hit;
}