export const DEFAULTS = {
  masterVol: 0.85,
  ambVol: 0.85,
  sfxVol: 0.9,
  quality: 'auto',
  waterReflection: true,
  godRays: true,
  cameraFx: true,
  mouseSens: 1.0,
  invertY: false,
  fov: 68,
};

const STORAGE_KEY = 'a_mata_settings_v1';
const QUALITIES = new Set(['auto', 'low', 'medium', 'high']);

function clamp(n, lo, hi, fallback) {
  const v = Number(n);
  if (!Number.isFinite(v)) return fallback;
  return v < lo ? lo : v > hi ? hi : v;
}

function mergeBool(val, fallback) {
  return typeof val === 'boolean' ? val : fallback;
}

export function loadSettings() {
  let parsed = {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) parsed = {};
  } catch {
    parsed = {};
  }

  const s = { ...DEFAULTS, ...parsed };
  s.masterVol = clamp(s.masterVol, 0, 1, DEFAULTS.masterVol);
  s.ambVol = clamp(s.ambVol, 0, 1, DEFAULTS.ambVol);
  s.sfxVol = clamp(s.sfxVol, 0, 1, DEFAULTS.sfxVol);
  s.mouseSens = clamp(s.mouseSens, 0.2, 3, DEFAULTS.mouseSens);
  s.fov = clamp(s.fov, 55, 90, DEFAULTS.fov);
  s.quality = QUALITIES.has(s.quality) ? s.quality : DEFAULTS.quality;
  s.waterReflection = mergeBool(s.waterReflection, DEFAULTS.waterReflection);
  s.godRays = mergeBool(s.godRays, DEFAULTS.godRays);
  s.cameraFx = mergeBool(s.cameraFx, DEFAULTS.cameraFx);
  s.invertY = mergeBool(s.invertY, DEFAULTS.invertY);
  return s;
}

export function saveSettings(s) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

export function resetSettings() {
  const s = { ...DEFAULTS };
  saveSettings(s);
  return s;
}