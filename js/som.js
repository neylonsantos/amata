// Som espacial 3D: mata, passos, respiração e efeitos pontuais (.mp3 em som/).

const AMB_SFX = new Set([
  'vento',
  'coruja',
  'bicho',
  'folha',
  'fogo',
  'grilo1',
  'grilo2',
  'grilo3',
  'grilo4',
  'grilo5',
]);

async function fetchJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

async function fetchMp3(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.arrayBuffer();
}

function clamp01(v, fallback = 1) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return n < 0 ? 0 : n > 1 ? 1 : n;
}

export class Som {
  constructor() {
    this._vol = { master: 1, amb: 1, sfx: 1 };
  }

  async carrega() {
    this.L = await fetchJson('som/lista.json');
    this.cru = {};
    await Promise.all(
      Object.keys(this.L).map(async (n) => {
        this.cru[n] = await fetchMp3(`som/${n}.mp3`);
      }),
    );
  }

  setVolumes({ master, amb, sfx } = {}) {
    if (master !== undefined) this._vol.master = clamp01(master, this._vol.master);
    if (amb !== undefined) this._vol.amb = clamp01(amb, this._vol.amb);
    if (sfx !== undefined) this._vol.sfx = clamp01(sfx, this._vol.sfx);
    if (!this.c) return;
    this.poe(this.masterGain.gain, this._vol.master, 0.12, 0.002);
    this.poe(this.ambBus.gain, this._vol.amb, 0.12, 0.002);
    this.poe(this.sfxBus.gain, this._vol.sfx, 0.12, 0.002);
  }

  bus(nome) {
    return AMB_SFX.has(nome) ? this.ambBus : this.sfxBus;
  }

  async liga() {
    const c = (this.c = new (window.AudioContext || window.webkitAudioContext)({
      latencyHint: 'balanced',
    }));
    c.resume();
    this.saida = c.createGain();
    const k = c.createDynamicsCompressor();
    k.threshold.value = -20;
    k.knee.value = 18;
    k.ratio.value = 3;
    k.attack.value = 0.012;
    k.release.value = 0.28;
    const q = c.createGain();
    const z = c.createDynamicsCompressor();
    const fim = (this.fim = c.createGain());
    fim.gain.value = 0.86;
    q.gain.value = 0.72;
    z.threshold.value = -5;
    z.knee.value = 2;
    z.ratio.value = 20;
    z.attack.value = 0.001;
    z.release.value = 0.12;

    this.masterGain = c.createGain();
    this.ambBus = c.createGain();
    this.sfxBus = c.createGain();
    this.ambBus.gain.value = this._vol.amb;
    this.sfxBus.gain.value = this._vol.sfx;
    this.masterGain.gain.value = this._vol.master;
    this.ambBus.connect(this.saida);
    this.sfxBus.connect(this.saida);
    this.saida.connect(k).connect(q).connect(z).connect(this.masterGain).connect(fim).connect(c.destination);
    this.quando = {};

    const n = (c.sampleRate * 1.4) | 0;
    const ir = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let y = 0;
      for (let i = 0; i < n; i++) {
        y += 0.35 * (Math.random() * 2 - 1 - y);
        d[i] = y * Math.exp((-i / n) * 7) * (i < 900 ? i / 900 : 1);
      }
    }
    this.eco = c.createConvolver();
    this.eco.buffer = ir;
    const g = c.createGain();
    g.gain.value = 0.55;
    this.eco.connect(g).connect(this.saida);

    this.b = {};
    await Promise.all(
      Object.entries(this.cru).map(async ([kBuf, v]) => {
        this.b[kBuf] = await c.decodeAudioData(v.slice(0));
      }),
    );
    this.pronto = true;
    this.setVolumes(this._vol);
  }

  lugar(p) {
    const a = this.c.createPanner();
    a.panningModel = p.largo ? 'equalpower' : 'HRTF';
    a.distanceModel = 'inverse';
    a.refDistance = p.perto || 2;
    a.rolloffFactor = p.cai || 1.1;
    a.positionX.value = p.x;
    a.positionY.value = p.y;
    a.positionZ.value = p.z;
    return a;
  }

  laco(n, vol = 1, p) {
    const c = this.c;
    const s = c.createBufferSource();
    const l = this.L[n];
    s.buffer = this.b[n];
    s.loop = true;
    s.loopStart = l.ini;
    s.loopEnd = l.ini + l.dur;
    const g = c.createGain();
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 16000;
    g.gain.value = vol;
    s.connect(f).connect(g);
    const bus = this.bus(n);
    let a = null;
    if (p) {
      a = this.lugar(p);
      g.connect(a).connect(bus);
    } else g.connect(bus);
    s.start(0, l.ini + Math.random() * l.dur);
    return {
      vol: (v, t = 0.4) => this.poe(g.gain, v, t, 0.003),
      abafa: (v) => this.poe(f.frequency, v, 0.3, 25),
      vai: (pos) => {
        this.poe(a.positionX, pos.x, 0.05, 0.02);
        this.poe(a.positionY, pos.y, 0.05, 0.05);
        this.poe(a.positionZ, pos.z, 0.05, 0.02);
      },
      para: () => {
        this.poe(g.gain, 0, 0.05, 0);
        s.stop(c.currentTime + 0.4);
      },
    };
  }

  poe(a, v, t, min) {
    if (a.ult !== undefined && Math.abs(v - a.ult) <= min && !(v === 0 && a.ult !== 0)) return;
    a.ult = v;
    a.setTargetAtTime(v, this.c.currentTime, t);
  }

  toca(n, { vol = 1, p, taxa = 1, eco = 0, ini = 0, dur, cada = 0 } = {}) {
    if (!this.pronto) return;
    const c = this.c;
    const t = c.currentTime;
    if (cada && t - (this.quando[n] ?? -99) < cada) return;
    this.quando[n] = t;
    const s = c.createBufferSource();
    const g = c.createGain();
    s.buffer = this.b[n];
    s.playbackRate.value = taxa;
    const d = Math.min(dur ?? 99, s.buffer.duration - ini) / taxa;
    if (ini) {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.004);
    } else g.gain.setValueAtTime(vol, t);
    g.gain.setValueAtTime(vol, t + Math.max(0.005, d - 0.05));
    g.gain.linearRampToValueAtTime(0, t + d);
    s.connect(g);
    const bus = this.bus(n);
    if (p) g.connect(this.lugar(p)).connect(bus);
    else g.connect(bus);
    if (eco) {
      const e = c.createGain();
      e.gain.value = eco;
      g.connect(e).connect(this.eco);
    }
    s.start(t, ini);
    s.stop(t + d + 0.01);
    return {
      cala: () => {
        g.gain.cancelScheduledValues(c.currentTime);
        g.gain.setTargetAtTime(0, c.currentTime, 0.04);
        s.stop(c.currentTime + 0.3);
      },
    };
  }

  foto() {
    const c = this.c;
    if (!c) return;
    for (const [a, d, f] of [
      [0, 0.018, 3200],
      [0.055, 0.03, 1900],
    ]) {
      const n = (c.sampleRate * d) | 0;
      const b = c.createBuffer(1, n, c.sampleRate);
      const x = b.getChannelData(0);
      for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
      const s = c.createBufferSource();
      const q = c.createBiquadFilter();
      const g = c.createGain();
      s.buffer = b;
      q.type = 'bandpass';
      q.frequency.value = f;
      q.Q.value = 0.8;
      g.gain.value = 0.5;
      s.connect(q).connect(g).connect(this.sfxBus);
      s.start(c.currentTime + a);
    }
  }

  passo(tipo, vol) {
    const l = this.L[tipo];
    const u = (this.pes ??= {})[tipo] ??= [];
    let i;
    do i = (Math.random() * l.n) | 0;
    while (u.includes(i));
    u.push(i);
    if (u.length > l.n / 2) u.shift();
    this.toca(tipo, {
      vol,
      taxa: 0.93 + Math.random() * 0.14,
      ini: i * l.passo + 0.03,
      dur: tipo === 'correr' ? 0.44 : 0.55,
    });
  }

  ouvido(cam, f) {
    const L = this.c.listener;
    const p = cam.position;
    if (L.positionX) {
      const q = (a, v, m) => this.poe(a, v, 0.03, m);
      q(L.positionX, p.x, 0.01);
      q(L.positionY, p.y, 0.02);
      q(L.positionZ, p.z, 0.01);
      q(L.forwardX, f.x, 0.01);
      q(L.forwardY, f.y, 0.01);
      q(L.forwardZ, f.z, 0.01);
    } else {
      L.setPosition(p.x, p.y, p.z);
      L.setOrientation(f.x, f.y, f.z, 0, 1, 0);
    }
  }
}